import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createPublication } from "./publication.js";
import { publishedStore } from "./published-store.js";

interface Policy { enabled: boolean; intervalMs: number; minChars: number; maxChars: number }
interface Settings { revision: string; policy: Policy; bindings: Map<string, string> }
interface Item { text: string; source: { provider: string; id: string }; error?: string }
interface Index {
  personas: Map<string, Item>;
  textPresets: Map<string, Item>;
  byPreset: Map<string, { selfId: string; filter?: object }>;
  selves: Map<string, { source?: Item["source"] } >;
}
const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const valid = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const defaults: Policy = { enabled: false, intervalMs: 3600000, minChars: 1, maxChars: 512 };

function policyOf(value: unknown): Policy {
  if (!object(value)) throw new Error("需要注入策略");
  const { enabled, intervalMs, minChars, maxChars } = value;
  if (typeof enabled !== "boolean" || typeof intervalMs !== "number" || typeof minChars !== "number" || typeof maxChars !== "number") {
    throw new Error("请填写完整的发布间隔与变化范围");
  }
  return { enabled, intervalMs, minChars, maxChars };
}

async function load(path: string, config: Partial<Policy>): Promise<Settings> {
  let raw: unknown;
  try { raw = JSON.parse(await readFile(path, "utf8")); }
  catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    return { revision: "initial", policy: policyOf({ ...defaults, ...config }), bindings: new Map() };
  }
  if (!object(raw) || !valid(raw.revision) || !Array.isArray(raw.bindings)) throw new Error("人格设置格式错误");
  const bindings = new Map<string, string>();
  for (const pair of raw.bindings) {
    if (!Array.isArray(pair) || !valid(pair[0]) || !valid(pair[1])) throw new Error("预设绑定格式错误");
    bindings.set(pair[0], pair[1]);
  }
  return { revision: raw.revision, policy: policyOf(raw.policy), bindings };
}

// 来源目录属于 Provider。这里仅保存使用者明确选中的 (预设, 来源键) 和发布策略。
// 显式绑定即授权这个预设使用所选正文；其余档案声明仍受自动注入开关约束。
export async function personaSettings(root: string, config: Partial<Policy> = {}) {
  const path = join(root, ".marduk-settings.json");
  const store = await publishedStore(root);
  let settings = await load(path, config);
  const make = (policy: Policy) => createPublication({ ...policy, enabled: true }, Date.now, store);
  let publication = make(settings.policy);

  function project(index: Index, value: Settings) {
    const textPresets = value.policy.enabled ? new Map(index.textPresets) : new Map<string, Item>();
    const byPreset = new Map(index.byPreset);
    if (!value.policy.enabled) byPreset.clear();
    for (const [preset, key] of value.bindings) {
      const item = index.personas.get(key);
      // 来源撤销后留着可解除的绑定，但不把同名的其他人格自动递补进来。
      if (item) textPresets.set(preset, item);
      else { textPresets.delete(preset); byPreset.delete(preset); }
    }
    return { selves: index.selves, byPreset, textPresets };
  }
  return {
    update(index: Index) { publication.update(project(index, settings)); },
    text(id: string | null, signal?: AbortSignal) { return publication.text(id, signal); },
    status() { return publication.status(); },
    describe() {
      return { revision: settings.revision, policy: { ...settings.policy },
        bindings: [...settings.bindings].map(([preset, key]) => ({ preset, key })) };
    },
    publish(index: Index, preset: string, candidate: string) {
      const view = project(index, settings);
      const binding = view.byPreset.get(preset);
      const source = view.textPresets.get(preset)?.source ?? (binding && index.selves.get(binding.selfId)?.source);
      if (source && index.personas.get(JSON.stringify([source.provider, source.id]))?.error) throw new Error("来源不可用，请刷新后确认");
      publication.publish(preset, candidate);
    },
    // 调用者与来源刷新共享串行队列。版本锁避免两个窗口互相覆盖设置。
    async change(input: unknown, index: Index, roster: readonly string[]) {
      if (!object(input) || input.revision !== settings.revision) throw new Error("设置已变化，请刷新后重试");
      const bindings = new Map(settings.bindings);
      let policy = settings.policy;
      if (input.action === "policy") policy = policyOf(input.policy);
      else if (input.action === "bind" && valid(input.preset)) {
        if (input.key === null) bindings.delete(input.preset);
        else {
          if (!roster.includes(input.preset)) throw new Error("预设不存在，请刷新列表");
          if (!valid(input.key)) throw new Error("请选择人格");
          const item = index.personas.get(input.key);
          if (!item || item.error || !valid(item.text) || item.text !== input.text) throw new Error("来源已变化或不可用，请重新预览");
          bindings.set(input.preset, input.key);
        }
      } else throw new Error("需要明确的绑定或策略操作");
      const next = { revision: randomUUID(), policy, bindings };
      const updated = make(policy); // 发布器统一校验间隔、变化下限和上限。
      updated.update(project(index, next));
      await mkdir(root, { recursive: true });
      const tmp = path + "." + next.revision;
      try {
        await writeFile(tmp, JSON.stringify({ ...next, bindings: [...bindings] }), { flag: "wx", mode: 0o600 });
        await rename(tmp, path);
        settings = next; publication = updated;
      } finally { await rm(tmp, { force: true }); }
    },
  };
}
