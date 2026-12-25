import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import yaml from "js-yaml";
import { validateSelf, toSelfDocument } from "./self.js";

// 只信任管理员显式指定的核心、单个代码块和预设范围。不按标签扫描整库。
export function sourceMap(entries = []) {
  if (!Array.isArray(entries)) throw new Error("siyuan 必须是来源数组");
  const sources = new Map();
  const blocks = new Set();
  for (const entry of entries) {
    const { selfId, kernelId, blockId, presets } = entry ?? {};
    if (typeof selfId !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(selfId)
      || typeof kernelId !== "string" || !kernelId.trim()
      || typeof blockId !== "string" || !/^\d{14}-[a-z0-9]{7}$/.test(blockId)
      || !Array.isArray(presets) || !presets.every(id => typeof id === "string" && id.trim())) {
      throw new Error("思源来源需要 selfId、kernelId、代码块 blockId 和允许的 presets 数组");
    }
    const key = JSON.stringify([kernelId, blockId]);
    if (sources.has(selfId) || blocks.has(key)) throw new Error(`思源主体或块重复：${selfId}`);
    blocks.add(key);
    sources.set(selfId, { selfId, kernelId, blockId, presets: new Set(presets) });
  }
  return sources;
}

export function checkBindings(source, self) {
  if (self.subject.id !== source.selfId) throw new Error("思源主体与指定的 selfId 不同");
  for (const { preset } of self.bindings) {
    if (!source.presets.has(preset)) throw new Error(`思源来源未获准绑定预设 ${preset}`);
  }
}

// 必须是一个 YAML 代码块。拒绝传文档 id，哪怕整篇文档恰好只有一个代码块。
export async function readSource(api, source, signal) {
  const { kernelId, blockId: id } = source;
  if (!api) throw new Error("思源服务尚未就绪");
  const { summary } = await api.invoke("siyuan_query", { kernelId, action: "read", id }, { signal });
  const block = JSON.parse(summary);
  const text = block.kramdown?.replace(/\r\n/g, "\n").trimEnd();
  const match = /^(`{3,})[ \t]*ya?ml[ \t]*\n([\s\S]*?)\n\1\n\{:[^\n]*?\sid="([^"\n]+)"[^\n]*\}$/i.exec(text);
  if (block.id !== id || !match || match[3] !== id || /^`{3,}/m.test(match[2])) {
    throw new Error("请指定单个 YAML 代码块的块 ID，不是文档 ID");
  }
  let raw;
  try { raw = yaml.load(match[2], { schema: yaml.JSON_SCHEMA }); }
  catch (error) { throw new Error(`人格 YAML 解析失败，检查第 ${(error.mark?.line ?? 0) + 1} 行`); }
  const result = validateSelf(raw);
  const problem = result.problems?.[0] ?? result.rejected[0];
  if (problem) throw new Error(`${problem.field}: ${problem.message}`);
  checkBindings(source, result.self);
  const revision = createHash("sha256").update(text).digest("hex");
  return { raw, revision, self: result.self };
}

export async function writeSource(api, source, self, revision, signal) {
  checkBindings(source, self);
  const before = await readSource(api, source, signal);
  if (before.revision !== revision) throw new Error("思源内容已改变，请保留草稿并重新打开后合并");
  const doc = toSelfDocument(self);
  if (isDeepStrictEqual(doc, toSelfDocument(before.self))) return before;
  const body = yaml.dump(doc, { lineWidth: -1, noRefs: true, schema: yaml.JSON_SCHEMA });
  const data = "```yaml\n" + body + "```";
  await api.invoke("siyuan_update", { kernelId: source.kernelId, action: "block",
    id: source.blockId, dataType: "markdown", data }, { signal });
  // 思源接受请求不等于写入成功；不在结果未知时自动重试写操作。
  const after = await readSource(api, source, signal);
  if (!isDeepStrictEqual(toSelfDocument(after.self), doc)) throw new Error("写后读回不一致，请检查思源原块");
  return after;
}
