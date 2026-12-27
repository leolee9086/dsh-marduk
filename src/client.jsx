// src/client.jsx —— 人格预设界面(浏览器侧)
//
// 它是**主区面板**,不是侧栏页签:点侧栏顶部那格 `persona`,右侧整个换成本界面
// (和点「插件」的后果一样)。机制是 sidebar.panellist 的 id 直接对应 main 的 key。
//
// ⚠️ 这个文件是**普通 ESM 模块**:顶层 import、export default 一个 Cordis 插件。
// **`window.__ModuleLoader__.load({...})` 那层外壳由 scripts/build.mjs 加上去**,
// 这里不能自己写。理由(2026-09-21 踩过,代价是整个前端崩溃):
//
//   ① 自己写外壳的话,`factory: (require) => …` 会把 `require` 遮蔽成一个普通参数 ——
//      esbuild 于是把 `require("x")` 当成普通函数调用,**什么都不打包**(实测 __commonJS 0 处)。
//   ② 顶层 import 让 esbuild 按 ESM 处理,依赖初始化被放到**脚本顶层**执行,
//      而那里没有 `require` → 一抛错,加载器那一批 import 整体失败,
//      日志里几十个客户端插件**全部**报 import failed,元凶只有一个。
//
//   正确顺序是**先打包、再套外壳**:顶层 import 让 esbuild 能摇树,
//   构建最后把整个产物塞进 factory 里 —— 那时依赖初始化就在 `require` 的作用域内了。
//   参考实现:`dsh-context-care/lib/client.js`(先打包后套壳的产物)。

import React from "react";
import { HeroPersona, notifyBindings, PersonaText, PresetBindings, SessionPersona } from "./components/personas.tsx";
import personaStyles from "./components/session-persona.css";
import { useForm, useStore } from "@tanstack/react-form";
import { applyFormValues, fieldNameOf, toFormValues } from "./answers-form.js";
import { AnswersForm } from "./components/answers-form.jsx";
import { ConvergencePanel } from "./components/convergence-panel.jsx";
import { StatementsForm } from "./components/statements-form.jsx";
import { SubjectForm } from "./components/subject-form.jsx";
import {
  applySuggestionToAnswers,
  applySuggestionToStatements,
  countByStatus,
  createEmptySession,
  dismissPendingForAnswer,
  restoreSession,
  setSuggestions,
  transition,
  updateSuggestionStatus,
} from "./convergence.js";
// 样式、共用原语、取数据都在 ui.jsx —— 对应 s-forge 参考里那个 PersonaSeedPanel.css。
// **样式集中一处,组件只管结构。** 早先这些长在本文件里,于是每块都顺手写行内覆盖。
import { getJson, PersonaIcon, postJson, S, T } from "./ui.jsx";

// JSX 的两个运行时名字,必须**都**绑上:
//   `h`        ← jsxFactory:  "h"
//   `Fragment` ← jsxFragment: "Fragment"
// 少绑 Fragment 的后果不是编译报错,是**点开一张卡片界面直接空白** ——
// esbuild 生成的是裸的 `Fragment(...)` 调用,要跑到渲染才炸(2026-09-21 真踩过)。
const h = React.createElement;
const Fragment = React.Fragment;
const { useCallback, useEffect, useMemo, useState } = React;

/** 把时间显示成 `14:07`。只给时分 —— "刚存的"这件事上说日期没有信息量。 */
function timeOfDay(at) {
  return `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
}

const BASE = "/marduk";

/** 收敛草稿的 localStorage 键前缀。 */
const CONVERGENCE_DRAFT_PREFIX = "dsh-marduk.convergence.";

/**
 * 读一份收敛草稿。
 * @param selfId - 哪一份 self。
 * @returns 原始草稿(可能是任何东西,交给 restoreSession 判);没有时 `null`。
 */
function readConvergenceDraft(selfId) {
  try {
    const raw = window.localStorage.getItem(CONVERGENCE_DRAFT_PREFIX + selfId);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    // 读不出来就当没有草稿:草稿是缓存,坏了不该挡着人用界面。
    // (解析失败在这里是正常的——localStorage 里的东西可能被别的东西写脏。)
    return null;
  }
}

/**
 * 写一份收敛草稿。
 * @param selfId - 哪一份 self。
 * @param session - 收敛会话。
 */
function writeConvergenceDraft(selfId, session) {
  try {
    window.localStorage.setItem(CONVERGENCE_DRAFT_PREFIX + selfId, JSON.stringify(session));
  } catch {
    // 存不下(隐私模式、配额满)就算了——草稿丢了不影响当前这一屏继续用。
  }
}

/** 列表视图:有哪些 self。 */

/** 列表视图:有哪些 self。 */
function SelfList({ data, onOpen, onCreate, onRefresh, onPublish, reload }) {
  return (
    <div style={S.page}>
      <div style={S.head}>
        <h3 style={S.title}>人格预设</h3>
        <span style={S.dim}>
          {data.personas.length} 份描述 · {data.selves.length} 个主体
        </span>
        <span style={{ flex: 1 }} />
        <button style={S.button} onClick={onRefresh}>刷新来源</button>
        <button style={S.button} onClick={onCreate}>+ 新建</button>
      </div>

      <PresetBindings data={data} reload={reload} />
      {data.personas.filter(item => item.source.format !== "DSH-SELF-v1").map(item =>
        <PersonaText key={item.key} item={item} reload={reload} />)}
      {data.injection?.filter(item => item.delta > 0).map(item => (
        <details key={item.key} style={S.card}>
          <summary>{item.name} · {item.presets.join("、") || "会话来源"} · 变化跨度 {item.delta} 字 · {item.state === "review"
            ? "超过上限，待确认" : item.state === "accumulating" ? "等待累积"
              : item.state === "ready" ? "下一轮生效" : item.state === "error" ? "发布快照写入失败"
              : `等待至 ${new Date(item.nextAt).toLocaleString()}`}</summary>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{item.candidate}</pre>
          <button style={S.button} onClick={() => onPublish(item)}>确认发布此版本</button>
        </details>
      ))}
      {data.rejected?.map((item, i) => <p key={i} style={S.problem}>{item.selfId}：{item.message}</p>)}
      {data.selves.map((self) => (
        <div key={self.id} style={S.card} onClick={() => onOpen(self.id)}>
          <div style={S.cardHead}>
            <span style={S.name}>{self.name}</span>
            <span style={S.tag}>{self.id}</span>
            <span style={S.tag}>{self.type}</span>
            {self.source && <span style={S.tag}>{self.source.provider} · {self.source.writable ? "可编辑" : "只读"}</span>}
            {self.role ? <span style={S.tag}>{self.role}</span> : null}
          </div>
          <div style={{ ...S.dim, marginTop: "6px" }}>
            绑定的 preset：{self.bindings.length === 0
              ? "（还没有）"
              : self.bindings.map((binding) =>
                binding.filter === undefined
                  ? binding.preset
                  : `${binding.preset}[${(binding.filter.perspectives ?? []).join("/")}]`).join("、")}
          </div>
        </div>
      ))}

      {data.personas.length === 0 ? (
        <p style={S.dim}>可以新建本地主体，或从已注册的人格来源添加正文。</p>
      ) : null}

      {data.problems.length > 0 ? (
        <div style={S.section}>
          <div style={{ ...S.dim, marginBottom: "6px" }}>来源异常</div>
          {data.problems.map((item, index) => (
            <p key={index} style={S.problem}>{item.selfId ?? "(根目录)"} {item.field}: {item.message}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * 编辑视图:改一个 self.yaml。
 *
 * ⚠️ 这一层**只负责载入** —— 载入完把 doc 交给下面的 `SelfForm` 去渲染。
 *
 * 为什么非拆不可:表单引擎的 `useForm` **只在创建那一刻**读 `defaultValues`,
 * 之后想往里灌值只有 `form.reset` —— 而那个方法在 React 这一侧**根本不存在**:
 * `useForm` 返回的是 `{ ...formApi }` 展开出来的包装对象,`reset` 是原型上的方法,
 * 展开带不过来。于是 `form.reset(...)` 抛 TypeError、被 `.then()` 吞成未处理的拒绝,
 * 症状是**卡片渲染出来但每个值都是空的**(2026-09-21 真踩过,查了很久)。
 *
 * 拆成两层之后,表单创建时 doc 已经在手上,一上来就是真值,不需要 reset。
 */
function SelfEditor({ selfId, onBack, onSaved }) {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getJson(`${BASE}/self.json?id=${encodeURIComponent(selfId)}`).then(setDoc, e => setError(e.message));
  }, [selfId]);
  if (error) return <div style={S.page}><button style={S.button} onClick={onBack}>← 列表</button>{error}</div>;
  if (doc === null) return <div style={S.page}><p style={S.dim}>载入中…</p></div>;
  if (doc.source && !doc.source.writable) return <div style={S.page}>
    <button style={S.button} onClick={onBack}>← 列表</button> {doc.source.provider} · 只读档案
    <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(doc, null, 2)}</pre></div>;
  return <SelfForm selfId={selfId} doc={doc} setDoc={setDoc} onBack={onBack} onSaved={onSaved} />;
}

/** 真正的编辑器。**只在 doc 到手之后才挂载**,所以 `useForm` 一创建就带着真值。 */
function SelfForm({ selfId, doc, setDoc, onBack, onSaved }) {
  const [problems, setProblems] = useState([]);
  // 属性描述表——标签和顺序都从宿主来,界面不自己抄一份常量。
  const [schema, setSchema] = useState(null);
  // 当前按哪个字段分组。**这是个查询条件,不是布局**:换一个字段就换一种看法。
  const [groupField, setGroupField] = useState("perspective");
  // 作答那一节自己也有一个分组条件(默认按大五维度)。
  // 默认按**声明里的第一个**分组维度;这份问卷没声明就不分组。
  // 以前这里写死 "domain" —— 那是 IPIP 的属性,角色卡上没有,于是分组标题拼出 `undefinedundefined`。
  const [answerGroupField, setAnswerGroupField] = useState(
    () => (doc.questionnaire?.groups?.[0] === undefined
      ? ""
      : JSON.stringify(doc.questionnaire.groups[0].key)),
  );
  // 网格点中哪一格——只是界面上的定位,不落盘,所以用下标没关系。
  const [focusIndex, setFocusIndex] = useState(null);
  // 新建问卷用:已注册的问卷清单(从宿主来,不写死)、选中的名字、语言、出错信息。
  const [catalog, setCatalog] = useState([]);
  const [newName, setNewName] = useState("");
  // 语言默认填 `en`,但**填在可见可改的输入框里**——不是藏起来的兜底。
  // 题目文本就是条目的身份,语言给错等于给了一份**不同的问卷**,所以必须摆在明面上。
  const [newLocale, setNewLocale] = useState("en");
  const [newError, setNewError] = useState("");
  /**
   * 收敛会话:状态机 + 待确认建议。
   *
   * **建议是从草稿里恢复的**,不是凭空建的——生成一次要花钱,刷新一下就没太亏。
   * 恢复是宽松的(认不出的丢掉),而且**绝不编造建议**。
   */
  const [convergence, setConvergence] = useState(() => restoreSession(readConvergenceDraft(selfId)));

  /**
   * 答题录入的表单引擎。
   *
   * **引擎管状态与校验,界面还是我们自己的** —— 这就是"无头"的意思:
   * 它不渲染任何 DOM,控件仍然由 `answerWidget()` 从条目属性推出来。
   *
   * 初值**直接就是 doc 里的作答**(这个组件只在 doc 到手后才挂载)。
   * 之后这个 form 就是**值的活来源**;`doc.answers` 里存的是题目属性和上次保存的值。
   */
  const form = useForm({ defaultValues: toFormValues(doc.answers ?? []) });

  /**
   * 值的**活来源**。
   *
   * 必须用 `useStore` 订阅:直接读 `form.state.values` 拿到的是快照,
   * 值变了界面**不会重渲染**——症状是"点了按钮没反应",而且只在某些位置出现。
   */
  const formValues = useStore(form.store, (state) => state.values);

  useEffect(() => {
    // 取不到也不挡事:分组照做,标签退回原值。
    getJson(`${BASE}/schema.json`).then(setSchema).catch(() => setSchema(null));
  }, []);

  useEffect(() => {
    // 有哪些问卷可建,由注册表说了算——界面不写死清单。
    getJson(`${BASE}/questionnaires.json`)
      .then((payload) => {
        const list = payload.questionnaires ?? [];
        setCatalog(list);
        setNewName((current) => current || list[0]?.name || "");
      })
      .catch(() => setCatalog([]));
  }, []);

  useEffect(() => {
    // 生成一次要花钱,刷新一下就没太亏——所以落一份草稿。
    writeConvergenceDraft(selfId, convergence);
  }, [selfId, convergence]);

  const setSubject = useCallback((patch) => {
    setDoc((current) => ({ ...current, subject: { ...current.subject, ...patch } }));
  }, []);

  const setStances = useCallback((patch) => {
    setDoc((current) => ({
      ...current,
      subject: { ...current.subject, cognitiveStances: { ...current.subject.cognitiveStances, ...patch } },
    }));
  }, []);

  const setIntegrated = useCallback((text) => {
    setDoc((current) => ({ ...current, statements: { ...current.statements, integrated: text } }));
  }, []);

  /**
   * 改一道题的值。`score === undefined` 表示**退回未填**——
   * 未填不是错误,是一个正当状态,所以要能改回去,不能只进不退。
   *
   * 值走**表单引擎**,不走 doc:`form` 才是分数的活来源。
   * 清空用 `deleteField`(把这个字段从表单里删掉),不是塞一个 `undefined` ——
   * "没有这个值"和"值是 undefined"是两回事。
   *
   * **人自己答了这道题,针对它的待确认建议就作废**(`text` 就是那道题的题干)。
   * 那条建议是在猜他会怎么答,而他现在自己答了;留着它,面板上就会出现一条
   * 和事实冲突的"建议",接受它反而会覆盖人刚写的。
   */
  const setAnswerScore = useCallback((itemText, score) => {
    const name = fieldNameOf(itemText);
    if (score === undefined) form.deleteField(name);
    else form.setFieldValue(name, score);
    // 只有"答了"才作废;退回未填不算答了。
    if (score !== undefined) {
      setConvergence((current) => dismissPendingForAnswer(current, itemText));
    }
  }, [form]);

  const setQa = useCallback((index, patch) => {
    setDoc((current) => {
      const qa = current.statements.qa.map((item, at) => (at === index ? { ...item, ...patch } : item));
      return { ...current, statements: { ...current.statements, qa } };
    });
  }, []);

  /**
   * 加一条陈述。`field` / `value` 是**分组条件**——在哪一组里点"加一条",
   * 新条目的那个字段就填什么。所以换一个分组字段加,新条目就带那个字段的值,
   * 不需要为每种分组各写一份"加一条"。
   */
  const addQa = useCallback((field, value) => {
    setDoc((current) => ({
      ...current,
      statements: {
        ...current.statements,
        qa: [...current.statements.qa, { q: "", a: "", ...(field ? { [field]: value } : {}) }],
      },
    }));
  }, []);

  const removeQa = useCallback((index) => {
    setDoc((current) => ({
      ...current,
      statements: { ...current.statements, qa: current.statements.qa.filter((_, at) => at !== index) },
    }));
  }, []);

  /**
   * 新建一份空白问卷。
   *
   * 这是一次**授权**:向适配器要一份题目清单(`items()`),
   * 把题干和属性**抄进**新的作答条目。抄完之后这份作答就是自描述的,
   * 校验和计分再也不会回头看适配器——所以以后题库怎么变都不影响它。
   *
   * 抄进来的条目**没有分值**:新问卷当然是没答的。
   * (未作答是正当状态,不是错误——所以这份空问卷存得下来。)
   */
  const createQuestionnaire = useCallback(async () => {
    setNewError("");
    const outcome = await postJson(`${BASE}/questionnaire-items.json`, {
      name: newName,
      locale: newLocale,
    });
    if (!Array.isArray(outcome.items)) {
      setNewError(outcome.error ?? "拿不到题目清单");
      return;
    }
    setDoc((current) => ({
      ...current,
      questionnaire: { name: outcome.name, description: outcome.description ?? "", groups: outcome.groups },
      answers: outcome.items.map(({ text, ...attributes }) => ({ text, ...attributes })),
    }));
    setFocusIndex(null);
  }, [newName, newLocale]);

  /**
   * 跑一轮收敛。
   *
   * **这里只拿建议,不写任何东西。** 写回是人在下面一条条点"接受"的事——
   * 面板能自动改数据的话,人就没机会判断模型猜得对不对了。
   */
  const runConvergence = useCallback(async (direction) => {
    setConvergence((current) => transition(current, "generating"));
    const outcome = await postJson(`${BASE}/converge.json`, { id: selfId, direction });
    setConvergence((current) => {
      if (!Array.isArray(outcome.suggestions)) {
        // 先回 ready 再进 error——转移表不允许 generating 直接到 error 之外的乱跳,
        // 而"这次没生成出来"不该把上一轮的建议一起弄丢。
        const back = transition(current, "ready");
        return transition(back, "error", outcome.error ?? "没拿到建议");
      }
      return setSuggestions(current, outcome.suggestions);
    });
  }, [selfId]);

  /** 接受一条建议:写回数据,并把这条标成已接受。 */
  const acceptSuggestion = useCallback((suggestion) => {
    // 问卷建议要**同时**写进表单引擎——它才是分数的活来源,
    // 只改 doc 的话界面上还是旧值,人得刷新一次才看得见。
    if (suggestion.payload?.kind === "questionnaire_answer") {
      form.setFieldValue(fieldNameOf(suggestion.payload.text), suggestion.payload.score);
    }
    setDoc((current) => (suggestion.payload?.kind === "questionnaire_answer"
      ? { ...current, answers: applySuggestionToAnswers(current.answers ?? [], suggestion) }
      : { ...current, statements: applySuggestionToStatements(current.statements, suggestion) }));
    setConvergence((current) => updateSuggestionStatus(current, suggestion.id, "accepted"));
  }, [form]);

  /** 拒绝一条建议:只改状态,不动数据。 */
  const rejectSuggestion = useCallback((suggestion) => {
    setConvergence((current) => updateSuggestionStatus(current, suggestion.id, "rejected"));
  }, []);

  // ---- 自动落盘 ----------------------------------------------------------
  //
  // **没有保存按钮。** 哥的原话:「不要弄保存按钮,尤其你那个按钮根本就不显眼,
  // 这样没有意义。」他说得对:"改完还得记得去按某个东西"这件事本身就不该存在 ——
  // 尤其按钮还在一个长页面的顶上,而你要改的东西在下面。
  //
  // 所以改成:任何改动都自动存,界面上只留一个**状态**
  // (保存中… / 已保存 / 没存上),那是"它现在什么状态",不是让人操作的东西。
  //
  // 打字停下来再存,不然一个字一个请求。
  const SAVE_DEBOUNCE_MS = 600;
  const [saveState, setSaveState] = useState("saved");
  // 上一次存进去是几点。没存过就是 null —— 不显示一个假的"刚刚"。
  const [savedAt, setSavedAt] = useState(null);

  // doc + 表单里的作答 = 当前这份文档。useMemo 是为了让它**在没变的时候保持同一个对象**,
  // 否则下面那个 effect 每次渲染都会重跑(新对象永远不等于旧对象)。
  const pending = useMemo(
    () => doc.answers === undefined ? doc : { ...doc, answers: applyFormValues(doc.answers, formValues) },
    [doc, formValues],
  );

  // 首次打开绝不回写。连续自动保存按顺序接力，后一笔必须使用前一笔读回的版本。
  const revision = React.useRef(doc.revision);
  const saves = React.useRef(Promise.resolve());
  const initial = JSON.stringify(pending);
  const queued = React.useRef(initial);
  const settled = React.useRef(initial);
  const desired = React.useRef(queued.current);
  useEffect(() => {
    const key = initial;
    desired.current = key;
    if (key === queued.current) {
      if (key === settled.current) setSaveState("saved");
      return;
    }
    setSaveState("saving");
    const timer = setTimeout(() => {
      queued.current = key;
      settled.current = null;
      saves.current = saves.current.then(async () => {
        setSaveState("saving");
        // ⚠️ 这一段**必须**接住错误。不接的话,请求一失败(网络、超时、服务端没应答、
        // 应答不是 JSON)就是一个没人处理的拒绝:界面上**什么都不显示**,
        // 看起来就是"改的东西没保存",而真正的原因一个字都看不到。
        let outcome;
        try {
          outcome = await postJson(`${BASE}/self.json`, { id: selfId, self: pending, revision: revision.current });
        } catch (error) {
          setProblems([{ field: "保存", message: `请求没成功:${error?.message ?? error}` }]);
          setSaveState("failed");
          return;
        }

        if (outcome?.ok !== true) {
          const listed = Array.isArray(outcome?.problems) ? outcome.problems : [];
          setProblems(listed.length > 0
            ? listed
            : [{ field: "保存", message: outcome?.error ?? `宿主没接受:${JSON.stringify(outcome)}` }]);
          setSaveState("failed");
          return;
        }

        revision.current = outcome.revision;
        if (key === queued.current) settled.current = key;
        if (key !== desired.current) return;
        setProblems([]);
        setSaveState("saved");
        setSavedAt(new Date());
        onSaved();
      });
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [initial, pending, selfId, onSaved]);

  /**
   * 一道题该用什么控件——**这段搬到 `components/answers-form.jsx` 里去了**,
   * 因为控件是作答那一节自己的事,不该长在编排层里。
   *
   * 判断仍然在 `answerWidget()` 里,是个**能测的纯函数**。
   */

  const stances = doc.subject.cognitiveStances ?? {};
  const answers = doc.answers ?? [];
  // 视角 id → 描述,给收敛建议的文案用(还是那份属性描述表,不另写一套)。
  const perspectiveLabels = Object.fromEntries(
    (schema?.perspectives ?? []).map((entry) => [entry.id, entry.description]),
  );
  const pendingSuggestions = countByStatus(convergence, "pending");
  const generating = convergence.state === "generating" || convergence.state === "applying";

  return (
    <div style={S.page}>
      <div style={S.head}>
        <button style={S.button} disabled={saveState === "saving"} onClick={onBack}>← 列表</button>
        {doc.source && <span style={S.dim}>{doc.source.provider} · {doc.source.id}</span>}
        <h3 style={S.title}>{doc.subject.name}</h3>
        <span style={S.dim}>{selfId} · {doc.subject.type}</span>
        <span style={{ flex: 1 }} />
        <span style={saveState === "saved" ? { ...S.dim, color: T.success } : S.dim}>
          {saveState === "saving"
            ? "保存中…"
            : saveState === "failed"
              ? "没存上"
              : savedAt === null ? "" : `已保存 · ${timeOfDay(savedAt)}`}
        </span>
      </div>

      {problems.map((item, index) => (
        <p key={index} style={S.problem}>{item.field}: {item.message}</p>
      ))}

      <SubjectForm
        subject={doc.subject}
        stances={stances}
        onSubject={setSubject}
        onStances={setStances}
      />

      <AnswersForm
        questionnaire={doc.questionnaire}
        answers={answers}
        formValues={formValues}
        fieldNameOf={fieldNameOf}
        form={form}
        catalog={catalog}
        newName={newName}
        newLocale={newLocale}
        newError={newError}
        answerGroupField={answerGroupField}
        focusIndex={focusIndex}
        onNewName={setNewName}
        onNewLocale={setNewLocale}
        onCreate={createQuestionnaire}
        onGroupField={setAnswerGroupField}
        onFocus={(index) => {
          setFocusIndex(index);
          document.getElementById(`marduk-answer-${index}`)?.scrollIntoView({ block: "center" });
        }}
        onScore={setAnswerScore}
      />

      <ConvergencePanel
        convergence={convergence}
        generating={generating}
        pendingSuggestions={pendingSuggestions}
        perspectiveLabels={perspectiveLabels}
        onRun={runConvergence}
        onAccept={acceptSuggestion}
        onReject={rejectSuggestion}
      />

      <StatementsForm
        integrated={doc.statements.integrated}
        qa={doc.statements.qa}
        groupField={groupField}
        perspectiveOrder={schema?.perspectiveOrder ?? []}
        perspectiveLabels={Object.fromEntries(
          (schema?.perspectives ?? []).map((entry) => [entry.id, entry.description]),
        )}
        onIntegrated={setIntegrated}
        onQa={setQa}
        onAddQa={addQa}
        onRemoveQa={removeQa}
        onGroupField={setGroupField}
      />
    </div>
  );
}

/** 主面板:列表 ↔ 编辑。 */
function PersonaPanel() {
  const [data, setData] = useState(null);
  const [opened, setOpened] = useState(null);

  const reload = useCallback(async () => {
    setData(await getJson(`${BASE}/selves.json`));
  }, []);

  const sync = async (action, body = {}) => {
    try {
      const result = await postJson(`${BASE}/${action}.json`, body);
      if (!Array.isArray(result.selves)) throw new Error(result.error ?? "未取得档案");
      setData(result); notifyBindings();
    } catch (error) { window.alert(error.message); }
  };
  useEffect(() => { reload(); }, [reload]);

  // 新建:先建一份最小的(只有身份),再进编辑界面把内容填上。
  // 校验只要求"形状对"——所以一份只有 subject 的 self 是合法的。
  const create = useCallback(async () => {
    // 括号里只留**填的人必须遵守的规则**。它同时是目录名这件事是实现,不写在这里。
    const input = window.prompt("新 self 的 id\n(小写字母、数字、连字符)");
    if (input === null) return;
    const id = input.trim();
    if (id === "") return;
    const outcome = await postJson(`${BASE}/self.json`, {
      id,
      self: {
        schemaVersion: "DSH-SELF-v1",
        subject: { id, name: id, type: "ai_agent" },
        statements: { integrated: "", qa: [] },
      },
    });
    if (!outcome.ok) {
      window.alert(`建不了:\n${(outcome.problems ?? []).map((item) => `${item.field}: ${item.message}`).join("\n")}`);
      return;
    }
    await reload();
    setOpened(id);
  }, [reload]);

  if (opened !== null) {
    return <SelfEditor selfId={opened} onBack={() => setOpened(null)} onSaved={reload} />;
  }
  if (data === null) return <div style={S.page}><p style={S.dim}>载入中…</p></div>;
  return <SelfList data={data} reload={reload} onOpen={setOpened} onCreate={create} onRefresh={() => sync("refresh")}
    onPublish={({ preset, candidate, key }) => sync("publish", { preset, candidate, channel: key })} />;
}

export default {
  name: "dsh-marduk-client",
  inject: ["slots", "sessions"],
  apply(ctx) {
    // DSH 为已选工作区的空白会话提供独立 options 位，agentPreset 位留给内置模式选择。
    // 两个入口都从插槽拿真实 sessionId，切换工作区时不会把草稿带给别的会话。
    ctx.effect(() => {
      const style = document.createElement("style");
      style.textContent = personaStyles;
      document.head.append(style);
      return () => style.remove();
    }, "dsh-marduk: session persona styles");
    ctx.effect(() => ctx.slots.inject("conversation.hero.options", () => ctx.slots.register(
      { name: "conversation.hero.options", id: "marduk-hero-persona", order: 52 }, props => HeroPersona({ ...props, list: ctx.sessions?.list }))));
    ctx.effect(() => ctx.slots.inject("conversation.session.header.utilities", () => ctx.slots.register(
      { name: "conversation.session.header.utilities", id: "marduk-session-persona", order: 52 }, props => SessionPersona({ ...props, list: ctx.sessions?.list }))));
    // 侧栏顶部那一格。id 就是 main 面板的 key——这是这套机制的全部约定。
    ctx.effect(() => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register(
      { name: "sidebar.panellist", id: "persona", order: 10, label: () => "人格预设" },
      PersonaIcon)));

    // 点那一格时右侧显示的内容。
    ctx.effect(() => ctx.slots.inject("main", () => ctx.slots.register(
      { name: "main", key: "persona" },
      PersonaPanel)));
  },
};
