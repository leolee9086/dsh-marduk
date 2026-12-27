// lib/host.js —— dsh-marduk 的宿主入口
// 人格来源由提供者注册；主体身份、预设注入与会话覆盖互相独立。
import { homedir } from "node:os";
import { join } from "node:path";
import { PERSPECTIVES, PERSPECTIVE_NOTES, identityOf, toSelfDocument, validateSelf } from "./self.js";
import { createRegistry, SELF } from "./providers.ts";
import { sessionPersonas } from "./session-persona.ts";
import { personaSettings } from "./persona-settings.ts";
import { listQuestionnaires, questionnaireItems, registerQuestionnaire, scoreQuestionnaire } from "./questionnaires.js";
import { BASE_PATH, createMardukRoutes } from "./routes.js";
import { createConvergenceRunner } from "./convergence-run.js";
import { createCharaAdapter } from "./questionnaire-chara.js";
import { createDndAdapter } from "./questionnaire-dnd.js";

export const name = "dsh-marduk";

/**
 * 本插件对 agentPresets 是**可选**依赖,而且它可能比本插件更晚加载——
 * 所以不写进 inject,改用 ctx.inject 延迟取得(写进 inject 会让本插件一直停在
 * PENDING,拿不到就整个不工作;而拿不到花名册时本插件仍然能回答
 * "preset → self",只是没法说"哪些 preset 还没有 self")。
 *
 * 注意:下面的 ctx.inject 回调**绝不能有返回值**。Cordis 把插件回调的返回值
 * 当成 Effect 处理,返回一个非函数非对象的值会抛 TypeError("Invalid effect"),
 * 让这个 fiber 加载失败、并把已经挂上的东西一起回滚掉。
 * (同一个坑 2026-09-19 在 dsh-better-session-query 上踩过一次,插件日志里一个字都不留。)
 */
export const inject = [];

/** 默认的 selves 根目录名,放在 DSH home 下,与 .agent-presets 平级。 */
const DEFAULT_ROOT_DIRECTORY = ".selves";

/**
 * 算出 selves 根目录。
 * @param config - 插件配置。
 * @returns 绝对路径。
 */
function resolveRoot(config) {
  const configured = typeof config?.root === "string" ? config.root.trim() : "";
  if (configured !== "") return configured;
  // DSH home 的契约就是环境变量 `${DSH_HOME:-$HOME/.dsh}`。
  //
  // ⚠️ 别用 `ctx.get("dshHomePath")` —— 那个服务是个**函数**(方法表就是 Function.prototype
  //    的 apply/bind/call/toString),不是字符串。按字符串用它,类型检查会静默失败、
  //    退回 process.cwd(),于是根目录变成检出目录 `D:\dev\deepseek-harness\.selves`,
  //    而真正的 self 在 `~/.dsh/.selves`。现象是"列表是空的、单个 404",看不出所以然。
  //    (2026-09-20 踩过。)
  const home = typeof process.env.DSH_HOME === "string" ? process.env.DSH_HOME.trim() : "";
  return join(home !== "" ? home : join(homedir(), ".dsh"), DEFAULT_ROOT_DIRECTORY);
}


/**
 * 装载插件。
 * @param ctx - 插件上下文。
 * @param config - `{ root }`。
 */
export async function apply(ctx, config = {}) {
  const root = resolveRoot(config);
  const overrides = await sessionPersonas(root);
  const publication = await personaSettings(root, config.injection, overrides.values);
  const lifetime = new AbortController();
  const requestSignal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(15000)]);
  // 同一进程的刷新和表单保存串行，防止旧读取晚到覆盖刚保存的版本。
  let queue = Promise.resolve();
  function exclusive(fn) {
    const run = queue.then(() => { lifetime.signal.throwIfAborted(); return fn(); });
    queue = run.catch(() => {});
    return run;
  }
  registerQuestionnaire(createDndAdapter());
  registerQuestionnaire(createCharaAdapter());
  let loaded;
  const refreshing = new Set();
  const registry = createRegistry(root, id => {
    if (refreshing.has(id) || lifetime.signal.aborted) return;
    refreshing.add(id);
    void exclusive(async () => { refreshing.delete(id); await refresh(id); })
      .catch(error => ctx.logger?.warn?.(`人格来源 ${id}：${error.message}`));
  });
  async function refresh(only) {
    const next = await registry.load(requestSignal(), only);
    lifetime.signal.throwIfAborted();
    publication.update(next);
    loaded = next;
  }
  /** preset 花名册;agentPresets 到位之前是 undefined。 */
  let roster;
  const presetIds = () => (roster ?? []).filter(row => !row.broken).map(row => row.id).sort();
  async function listPresets() {
    const presets = ctx.get("agentPresets");
    if (presets) roster = await presets.list();
    return presetIds();
  }

  /** 把装载结果压成给外面看的形状——不把内部的 Map 直接漏出去。 */
  const summary = () => ({
    root, providers: registry.capabilities(),
    personas: [...loaded.personas].map(([key, { name, source, error }]) => ({ key, name, source, error })),
    injection: publication.status(), settings: publication.describe(), presets: presetIds(),
    presetNames: Object.fromEntries((roster ?? []).filter(p => p.name).map(p => [p.id, p.name])),
    selves: [...loaded.selves.values()].map((self) => ({
      id: self.subject.id,
      name: self.subject.name,
      type: self.subject.type,
      bindings: self.bindings.map((binding) => ({
        preset: binding.preset,
        ...binding.filter === undefined ? {} : { filter: binding.filter },
      })),
      directory: self.directory, source: self.source,
    })),
    problems: [...loaded.problems],
    rejected: [...loaded.rejected],
  });

  const service = {
    registerPersonaProvider: registry.register,
    async panel() { await listPresets(); return summary(); },
    configure(input) {
      return exclusive(async () => {
        await publication.change(input, loaded, await listPresets());
        return summary();
      });
    },
    persona(key) {
      const item = loaded.personas.get(key);
      if (!item) throw new Error("人格来源不可用");
      return { ...item, published: publication.preview(key) };
    },
    writePersona(key, text, revision) {
      return exclusive(async () => {
        const { source } = service.persona(key);
        if (source.format === SELF) throw new Error("请用档案表单编辑结构化人格");
        await registry.write(source, text, revision, requestSignal());
        await refresh("local");
        return service.persona(key);
      });
    },
    sessionPersona(id, preset) {
      // 客户端传来的预设仅用于预览；实际组装始终读宿主的会话投影。
      const { override, reason } = overrides.state(id);
      const effective = publication.resolve(override, preset);
      return { override: override ? effective : null, effective, reason };
    },
    setSessionPersona(id, input, preset) {
      return exclusive(async () => {
        const ref = input === null ? null : input?.mode === "original" ? { mode: "original" }
          : input?.key ? publication.select(input) : { mode: "text", text: input?.text };
        await overrides.set(id, ref);
        publication.update(loaded);
        return service.sessionPersona(id, preset);
      });
    },
    /** selves 根目录。 */
    get root() {
      return root;
    },

    /**
     * 所有装载成功的 self(摘要)。
     * @returns `{ root, selves, problems }`。
     */
    snapshot() {
      return summary();
    },

    /**
     * 一个 self 的完整内容(含大五样本与三相统合陈述)。
     * @param selfId - 主体 id。
     * @returns self,或 undefined。
     */
    get(selfId) {
      return loaded.selves.get(String(selfId));
    },

    /**
     * 一个 self 的主体身份。
     * @param selfId - 主体 id。
     * @returns `{ id, name, type }`,或 undefined。
     */
    identity(selfId) {
      const self = loaded.selves.get(String(selfId));
      return self === undefined ? undefined : identityOf(self);
    },

    /**
     * 某个 preset 取的是哪个**侧面**:哪个 self,加它那一份过滤条件。
     * 三贤人就是同一个 self 的三个侧面——换 filter 就是一个新侧面,不用新建 self。
     * @param presetId - agent preset 的 id。
     * @returns `{ selfId, filter }`(filter 为 undefined 表示全相),或 undefined。
     */
    facetForPreset(presetId) {
      const binding = loaded.byPreset.get(String(presetId));
      return binding === undefined ? undefined : { selfId: binding.selfId, filter: binding.filter };
    },

    /**
     * 某个 preset 跑的是哪个 self。**这是记忆库盖所有者戳记要用的那一个。**
     * 认不出来就返回 undefined——调用方必须朝闭(最窄可见范围),不许编一个默认主体。
     * @param presetId - agent preset 的 id。
     * @returns 主体 id,或 undefined。
     */
    selfForPreset(presetId) {
      const binding = loaded.byPreset.get(String(presetId));
      return binding === undefined ? undefined : binding.selfId;
    },

    /**
     * 某个 preset 的主体身份。
     * @param presetId - agent preset 的 id。
     * @returns `{ id, name, type }`,或 undefined。
     */
    identityForPreset(presetId) {
      const binding = loaded.byPreset.get(String(presetId));
      return binding === undefined ? undefined : service.identity(binding.selfId);
    },

    /**
     * 装载与校验的错误清单。坏掉的 self 不在 selves 里,只在这里。
     * @returns 错误数组。
     */
    problems() {
      return [...loaded.problems];
    },

    /**
     * 绑定级错误:身份装进来了,只是那几条 preset 绑定不生效
     * (那几个 preset 因此认不出主体,只能朝闭)。
     * 和 problems() 分开,是因为"self 坏了"和"某条绑定坏了"后果完全不同。
     * @returns 错误数组。
     */
    rejected() {
      return [...loaded.rejected];
    },

    /**
     * 当前的花名册里、还没有任何 self 声明的 preset。
     * agentPresets 还没到位时返回空数组——"还不知道"不是"都没有"。
     * @returns preset id 数组。
     */
    unclaimed() {
      if (roster === undefined) return [];
      const claimed = new Set(loaded.byPreset.keys());
      return roster.map((preset) => preset.id).filter((id) => !claimed.has(id)).sort();
    },

    /**
     * 重新装载(改完 self.yaml 之后用)。
     * @returns 新的摘要。
     */
    refresh() {
      return exclusive(async () => { await refresh(); await listPresets(); return summary(); });
    },
    publish(preset, candidate, channel) {
      return exclusive(async () => {
        await refresh();
        publication.publish(loaded, preset, candidate, channel);
        return summary();
      });
    },

    /**
     * 已注册的问卷清单。
     * @returns `[{ name, description }]`。
     */
    questionnaires() {
      return listQuestionnaires();
    },

    /**
     * 属性描述表——界面拿它渲染分组标签,**不自己抄一份常量**。
     *
     * 为什么必须由宿主给:像「职业我(超我,Melchior)」这种文案是**对属性值的描述**,
     * 它属于数据,不属于界面布局。界面自己抄一份的后果是两边会各自漂移,
     * 而且界面只认得它抄过的那几个值——数据里出现新值就渲染不出来。
     *
     * 每条给 `id` 和 `description`;界面按 `id` 分组、用 `description` 当标签,
     * 遇到表里没有的值就退回原样显示(所以加新值不会把界面卡住)。
     *
     * @returns `{ perspectives: [{ id, description }], perspectiveOrder: string[] }`。
     */
    schema() {
      return {
        perspectives: PERSPECTIVES.map((id) => ({ id, description: PERSPECTIVE_NOTES[id] ?? id })),
        // 顺序也是一种属性描述:界面按它排分组,不自己定死。
        perspectiveOrder: [...PERSPECTIVES],
      };
    },

    /**
     * 给一份问卷注册适配器(实质校验 + 可选计分)。
     *
     * **这是给别的插件用的口子。** 谁家有自己的问卷(别的量表、角色卡、任何东西),
     * 谁自己写适配器注册进来,不用改 dsh-marduk。
     * 没注册的问卷只做形式校验(形状对就行),不会被 IPIP 的形状卡住。
     *
     * @param adapter - `{ name, description?, validate(answers, questionnaire), score?(answers) }`。
     * @returns 注册之后的问卷清单。
     */
    registerQuestionnaire(adapter) {
      registerQuestionnaire(adapter);
      return service.questionnaires();
    },

    /**
     * 用某份问卷的适配器算分。
     *
     * 适配器的 `score` **只吃 answers**——不查表、不碰题号。所以调用方只要把
     * 自描述的答案数组给它,任何时候都能算出同一个结果。
     *
     * @param name - 问卷名。
     * @param answers - 自描述的答案数组。
     * @returns 算出来的结果;没注册适配器或它没声明 score 时返回 undefined。
     */
    scoreQuestionnaire(name, answers) {
      return scoreQuestionnaire(name, answers);
    },

    /**
     * 向某份问卷要一份题目清单——**只给"新建一份空白问卷"用**。
     *
     * 这是"授权"路径:调用方拿到题干和属性,**抄进**新的作答条目;
     * 抄完之后那份作答就是自描述的,校验和计分再也不会碰适配器。
     *
     * @param name - 问卷名。
     * @param request - `{ questionnaire, subject?, locale? }`,见 QuestionnaireItemsRequest。
     * @returns 条目数组;没注册适配器或它没声明 items 时返回 undefined。
     */
    async questionnaireItems(name, request) {
      return questionnaireItems(name, request);
    },

    /**
     * 保存一份 self。**先校验,过了才落盘**——半个坏的 self 写进去比不写更糟。
     *
     * ⚠️ 落盘是 `yaml.dump`,所以文件里手写的注释会丢。初步实现先这样;
     * 要保住注释得自己写序列化,那是后面的事。
     *
     * @param selfId - 目录名(必须等于 `subject.id`)。
     * @param raw - 界面送来的文档。
     * @returns `{ ok: true }` 或 `{ ok: false, problems, rejected }`。
     */
    async save(selfId, raw, revision) {
      const result = validateSelf(raw);
      if (!result.ok || result.rejected.length) return { ok: false, problems: [...(result.problems ?? []), ...result.rejected], rejected: result.rejected };
      // 目录名和 subject.id 必须一致——不然就是同一个 self 有两个身份。
      if (result.self.subject.id !== selfId) {
        return {
          ok: false,
          rejected: result.rejected,
          problems: [{
            field: "subject.id",
            message: `目录名是 ${JSON.stringify(selfId)},subject.id 是 ${JSON.stringify(result.self.subject.id)}——两者必须一致`,
          }],
        };
      }
      return exclusive(async () => {
        const remote = loaded.selves.get(selfId)?.source;
        if (!remote && revision) throw new Error("来源已卸载，请重新打开档案");
        const source = remote ?? { provider: "local", id: selfId, format: SELF };
        const rev = await registry.write(source, toSelfDocument(result.self), revision ?? "", requestSignal());
        await refresh("local");
        return { ok: true, revision: remote ? rev : undefined };
      });
    },

    /**
     * 跑一轮双向收敛,**只产出待确认建议,绝不写回**。
     *
     * 写回是人的事:界面拿到建议后由人一条条接受,`accept` 那条路才动数据。
     *
     * @param input - `{ self, direction, preferredSide?, allowIntegrated? }`。
     * @returns 待确认建议数组。
     * @throws 拿不到模型/调用失败/两次都没给出可用建议时。
     */
    async converge(input) {
      return convergenceRunner.run(input);
    },
  };

  // 先校验问卷和来源，再对其他插件公开索引。
  await refresh();
  ctx.provide("marduk", service);
  ctx.effect(() => () => lifetime.abort(), "dsh-marduk.sources");
  ctx.inject(["systemPrompt"], scope => {
    // 预设和会话在同一处替换人格段，避免旧预设与新来源并存。
    const resolve = ({ session }, override) => {
      const projected = ctx.get("sessionProjections")?.stateOf(session, "agentPreset");
      const preset = projected === undefined ? session.header.agentPreset : projected;
      return publication.resolve(override, preset, true)?.text ?? null;
    };
    scope.on("system-prompt/assemble", (input, context, next) =>
      overrides.assemble(input, context, next, resolve));
  });

  // 收敛要发模型请求,所以执行器得拿 ctx。同一个 self 同时只跑一个。
  const convergenceRunner = createConvergenceRunner(ctx, (line) => ctx.logger?.info?.(line));

  // 卸载时把在途的模型请求停掉并等它们结算——不能留着它们跑完再往一个已经没了的插件里写。
  ctx.effect(() => () => { void convergenceRunner.dispose(); }, "dsh-marduk.convergence");

  // 界面数据面:客户端半部读不到宿主的 Cordis 服务,self 的数据得从 HTTP 出来。
  //
  // 这里踩过三个坑,都写在下面:
  //   1) webServer 可能比本插件**更晚**加载,所以急切 ctx.get('webServer') 会拿到 undefined
  //      —— 必须用 ctx.inject 让它等,服务到了再挂。
  //   2) 这个回调**绝不能有返回值**。Cordis 把插件回调的返回值当 Effect 处理,
  //      返回一个非函数非对象的值会抛 TypeError("Invalid effect"),让这个 fiber 加载失败、
  //      并把已经挂上的路由一起回滚掉——而且插件日志里一个字都不留。
  //      (2026-09-19 在 dsh-better-session-query 上踩过,查了很久。)
  //   3) `createMardukRoutes` 返回的是**一个** `{ kind, path, handler }`,不是数组
  //      —— 别写成 `for (const route of ...)`。抛的 TypeError 会被 Cordis 吞掉,
  //      现象是"服务注册了、路由 404",看不出所以然。(2026-09-20 踩过。)
  ctx.inject(["webServer"], (webCtx) => {
    const webServer = webCtx.get("webServer");
    if (webServer === undefined || typeof webServer.register !== "function") {
      ctx.logger?.warn?.("dsh-marduk: 拿不到 webServer,界面数据面没有挂载");
      return;
    }
    const log = (line) => ctx.logger?.warn?.(line);
    ctx.effect(() => webServer.register(createMardukRoutes({ service, log })), "dsh-marduk.routes");
    ctx.logger?.info?.(`dsh-marduk: 界面数据面已挂载 ${BASE_PATH}`);
  });

  ctx.inject(["agentPresets"], (childCtx) => {    // 严格读全局服务表(ctx.get),不用拓扑敏感的属性代理。
    const presets = childCtx.get("agentPresets");
    if (presets === undefined || typeof presets.list !== "function") return;
    roster = undefined;
    Promise.resolve()
      .then(() => presets.list())
      .then((list) => {
        roster = Array.isArray(list) ? list : [];
      })
      .catch((error) => {
        ctx.logger?.warn?.(`dsh-marduk: 取不到 preset 花名册:${error && error.message ? error.message : String(error)}`);
      });
  });

  // 装载期的问题要立刻可见,不能等人来问才说。
  for (const item of loaded.problems) {
    ctx.logger?.warn?.(`dsh-marduk: ${item.selfId ?? "(根目录)"} ${item.field}: ${item.message}`);
  }
  ctx.logger?.info?.(`dsh-marduk: ${loaded.selves.size} 个 self,根目录 ${root}`);
}
