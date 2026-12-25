// lib/selves.js —— 从 selves 根目录把 self 装载起来(文件系统当参数注入,便于测试)
//
// 目录约定(与 DSH 的 .agent-presets 平级,因为它是另一个维度):
//   <root>/<selfId>/self.yaml
//
// 为什么绑定写在 self 这一侧:
//   一个 preset 目录属于 DSH,里面的 preset.yml 只承载显示文本,DSH 重写它时
//   会把自定义键丢掉(见 @deepseek-ai/dsh-agent-presets 的 renderPresetMetadata)。
//   把 self 的引用塞进别人的文件里,等于把身份挂在一个随时会被抹掉的地方。
//   反过来,self 声明自己服务哪些 preset,既保住了"不同 preset 共用同一个 self"
//   这个语义,也让 marduk 永远不用去写 preset 目录。

import { join } from "node:path";
import { validateSelf } from "./self.js";

/** self 文档的文件名。 */
export const SELF_FILE = "self.yaml";

/**
 * 造一条装载错误。
 * @param selfId - 出问题的 self(认不出目录名时给 undefined)。
 * @param field - 字段路径。
 * @param message - 人话说明。
 * @returns `{ selfId, field, message }`。
 */
function problem(selfId, field, message) {
  return { selfId, field, message };
}

/** 目录项里像 self 目录的那些(跳过点开头的、跳过不是目录的)。 */
function selfDirectories(entries) {
  const out = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    const name = typeof entry === "string" ? entry : entry?.name;
    if (typeof name !== "string" || name === "" || name.startsWith(".")) continue;
    if (typeof entry === "object" && entry !== null && entry.isDirectory?.() === false) continue;
    out.push(name);
  }
  return out.sort();
}

/**
 * 读一个 self 文档并解析。
 * @param directory - self 目录。
 * @param readFile - `async (path) => string`。
 * @param parseYaml - `(text) => unknown`。
 * @returns `{ raw }` 或 `{ error }`。
 */
async function readSelfDocument(directory, readFile, parseYaml) {
  let text;
  try {
    text = await readFile(join(directory, SELF_FILE), "utf8");
  } catch (error) {
    return { error: `读不到 ${SELF_FILE}:${error && error.message ? error.message : String(error)}` };
  }
  try {
    return { raw: parseYaml(text) };
  } catch (error) {
    // 解析不了就是解析不了,不要退回"空文档"——那会变成"没有身份的 self 被当成有身份"。
    return { error: `${SELF_FILE} 不是合法的 YAML:${error && error.message ? error.message : String(error)}` };
  }
}

/**
 * 装载整个 selves 根目录。
 *
 * 单个 self 坏掉不影响其它 self:错误进 problems,那个 self 就是**没有身份**
 * (它不会出现在 selves 里),调用方因此拿不到它、只能朝闭。这不是"容错",
 * 是"认不出来的东西不许冒充认得出来"。
 *
 * @param options - `{ root, readFile, readdir, parseYaml }`。
 * @returns `{ root, selves, byPreset, problems, rejected }`;
 *   `selves` 是 `Map<selfId, self>`;`byPreset` 是 `Map<presetId, { selfId, filter }>`,
 *   `filter` 为 undefined 表示这个 preset 取的是全相。
 *   `problems` 是 self 级错误(那个 self 没装进来),`rejected` 是绑定级错误
 *   (身份在,只是那几条 preset 绑定不生效)。两者别混着读。
 */
export async function loadSelves(options) {
  const { root, readFile, readdir, parseYaml } = options;
  const selves = new Map();
  const byPreset = new Map();
  const problems = []; // self 级:这个 self 整个没装进来
  const rejected = []; // 绑定级:身份装进来了,只是这几条 preset 绑定不生效

  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    // 根目录不存在是**正常状态**:还没立过任何 self。不算问题。
    if (error && (error.code === "ENOENT" || error.code === "ENOTDIR")) {
      return { root, selves, byPreset, problems, rejected };
    }
    problems.push(problem(undefined, "root", `读不了 selves 根目录 ${root}:${error && error.message ? error.message : String(error)}`));
    return { root, selves, byPreset, problems, rejected };
  }

  for (const name of selfDirectories(entries)) {
    // 明确绑定到思源的主体不从旧本地副本回退。
    if (options.reserved?.has(name)) continue;
    const directory = join(root, name);
    const document = await readSelfDocument(directory, readFile, parseYaml);
    if (document.error !== undefined) {
      problems.push(problem(name, SELF_FILE, document.error));
      continue;
    }
    const result = validateSelf(document.raw);
    if (!result.ok) {
      for (const item of result.problems) problems.push(problem(name, item.field, item.message));
      continue;
    }
    const self = result.self;
    // 绑定级错误:身份是好的,只是那几条 preset 绑定被丢掉了。
    for (const item of result.rejected) rejected.push(problem(name, item.field, item.message));
    // 目录名和 subject.id 必须一致。允许它们不一致就等于允许两个身份,
    // 而"这个 self 是谁"必须只有一个答案。
    if (self.subject.id !== name) {
      problems.push(problem(name, "subject.id",
        `目录名是 ${JSON.stringify(name)},subject.id 是 ${JSON.stringify(self.subject.id)}——两者必须一致`));
      continue;
    }
    indexSelf({ selves, byPreset, rejected }, { ...self, directory });
  }

  return { root, selves, byPreset, problems, rejected };
}

export function indexSelf({ selves, byPreset, rejected }, self) {
  const name = self.subject.id;
  selves.set(name, self);
  for (const binding of self.bindings) {
    const claimed = byPreset.get(binding.preset);
    if (claimed !== undefined) {
      // 两个 self 抢同一个 preset 是配置错误,不能靠"谁后扫到谁赢"糊过去:
      // 那会让同一个 preset 的主体身份随扫描顺序变化。
      rejected.push(problem(name, "presets",
        `preset ${JSON.stringify(binding.preset)} 已经被 self ${JSON.stringify(claimed.selfId)} 声明了`));
      continue;
    }
    // 存的是"哪个 self + 取哪个侧面",不只是 selfId——
    // 消费者要的是那个侧面,不是"有个 self 存在"这个事实。
    byPreset.set(binding.preset, { selfId: name, filter: binding.filter });
  }
}
