import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { renameSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createPublication } from "./publication.js";
import { publishedStore } from "./published-store.js";

interface Policy { enabled: boolean; intervalMs: number; minChars: number; maxChars: number }
// 预设和会话共用同一种来源引用。只有主动冻结才把正文放入绑定本身。
export type Ref = { key: string; source?: string } & (
  | { mode: "follow" }
  | { mode: "pinned"; text: string }
);
export type Selection = Ref | { mode: "text"; text: string; source?: string } | { mode: "original" };
interface Settings { revision: string; policy: Policy; bindings: Map<string, Ref> }
interface Item { name?: string; text: string; source: { provider: string; id: string }; error?: string }
interface Index {
  personas: Map<string, Item>;
  textPresets: Map<string, Item>;
  byPreset: Map<string, { selfId: string; filter?: object }>;
  selves: Map<string, { source?: Item["source"]; subject?: { name: string } }>;
  scanned: Set<string>; failed: Set<string>;
}
const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const valid = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const defaults: Policy = { enabled: false, intervalMs: 3600000, minChars: 1, maxChars: 512 };

function owner(key: string): string {
  const pair: unknown = JSON.parse(key);
  if (!Array.isArray(pair) || pair.length !== 2 || !valid(pair[0]) || !valid(pair[1])) throw new Error("人格来源键无效");
  return pair[0];
}

export function parseRef(raw: unknown): Ref {
  if (!object(raw) || !valid(raw.key) || (raw.mode !== "follow" && raw.mode !== "pinned")) throw new Error("人格引用无效");
  owner(raw.key);
  const source = valid(raw.source) ? raw.source : undefined;
  if (raw.mode === "follow") return { key: raw.key, source, mode: "follow" };
  if (!valid(raw.text)) throw new Error("固定版本缺少正文");
  return { key: raw.key, source, mode: "pinned", text: raw.text };
}

interface View {
  mode: "follow" | "pinned" | "text" | "original"; key?: string; source?: string; text: string;
  availability?: "cached" | "withdrawn" | "missing";
}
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
  const bindings = new Map<string, Ref>();
  for (const pair of raw.bindings) {
    if (!Array.isArray(pair) || !valid(pair[0])) throw new Error("预设绑定格式错误");
    // 0.1.2 的手动预设绑定只有复合 ID，语义与跟随来源一致。
    bindings.set(pair[0], parseRef(valid(pair[1]) ? { key: pair[1], mode: "follow" } : pair[1]));
  }
  return { revision: raw.revision, policy: policyOf(raw.policy), bindings };
}

// 来源目录属于 Provider。这里仅保存使用者明确选中的 (预设, 来源键) 和发布策略。
// 显式绑定即授权这个预设使用所选正文；其余档案声明仍受自动注入开关约束。
export async function personaSettings(root: string, config: Partial<Policy> = {},
  sessions: () => Iterable<Selection> = () => []) {
  const path = join(root, ".marduk-settings.json");
  const store = await publishedStore(root);
  let settings = await load(path, config);
  const make = (policy: Policy) => createPublication({ ...policy, enabled: true }, Date.now, store);
  let publication = make(settings.policy);

  let latest: Index;
  let targets = new Map<string, Ref>();
  let channels = new Map<string, string>();
  type Direct = Item & { channel?: string; legacyKey?: string };

  // 一个来源只设一个发布时钟。只给实际跟随的条目建档，浏览目录不会发布整本笔记。
  function project(index: Index, value: Settings) {
    const targets = new Map(value.bindings);
    const channels = new Map<string, string>();
    const byPreset = new Map<string, { selfId: string; filter?: object }>();
    const textPresets = new Map<string, Direct>();
    if (value.policy.enabled) {
      for (const [preset, item] of index.textPresets) {
        if (targets.has(preset)) continue;
        const key = JSON.stringify([item.source.provider, item.source.id]);
        targets.set(preset, { key, mode: "follow" });
      }
      for (const [preset, spec] of index.byPreset) {
        if (targets.has(preset)) continue;
        const self = index.selves.get(spec.selfId);
        const source = self?.source ?? { provider: "local", id: spec.selfId };
        const key = JSON.stringify([source.provider, source.id]);
        if (!spec.filter) { targets.set(preset, { key, mode: "follow" }); continue; }
        // 显式筛选的侧面保持原发布域，避免将完整人格误投到受限视角。
        targets.set(preset, { key, mode: "follow", source: self?.subject?.name });
        byPreset.set(preset, spec);
        channels.set(preset, preset);
      }
    }
    const include = (ref: Selection, preset?: string) => {
      if (ref.mode !== "follow" || (preset && byPreset.has(preset))) return;
      const { key } = ref;
      if (preset) channels.set(preset, key);
      if (textPresets.has(key)) return;
      const item = index.personas.get(key);
      if (item && !item.error && valid(item.text)) {
        const legacy = preset && index.byPreset.get(preset);
        const legacyKey = preset ? JSON.stringify([preset, legacy && legacy.selfId, item.source, legacy && legacy.filter]) : undefined;
        textPresets.set(key, { ...item, channel: key, legacyKey });
      } else if (!item && index.scanned.has(owner(key)) && !index.failed.has(key)) {
        // 成功扫描后消失与连接失败是两种状态。撤回标记也要经得起离线重启。
        const old = store.get(key);
        if (old && !old.withdrawn) store.put(key, old.text, old.at, true);
      }
    };
    for (const [preset, ref] of targets) include(ref, preset);
    for (const ref of sessions()) include(ref);
    return { targets, channels, projection: { selves: index.selves, byPreset, textPresets } };
  }

  function update(index: Index) {
    const view = project(index, settings);
    publication.update(view.projection);
    targets = view.targets; channels = view.channels; latest = index;
  }

  // 预览、冻结、正常跟随都从同一已发布基准出发，候选只留给发布面板。
  function preview(key: string) {
    const item = latest.personas.get(key);
    const saved = store.get(key);
    return publication.peek(key) ?? saved?.text ?? item?.text;
  }
  function select(input: unknown): Ref {
    if (!object(input) || !valid(input.key)) throw new Error("请选择人格");
    const item = latest.personas.get(input.key);
    const text = preview(input.key);
    if (!item || item.error || !valid(text) || input.text !== text) throw new Error("来源已变化或不可用，请重新预览");
    if (input.mode !== undefined && input.mode !== "follow" && input.mode !== "pinned") throw new Error("请选择跟随或冻结");
    return input.mode === "pinned" ? { key: input.key, source: item.name, mode: "pinned", text }
      : { key: input.key, source: item.name, mode: "follow" };
  }

  function resolve(override: Selection | null, preset?: string | null, advance = false): View | null {
    const ref = override ?? (preset && targets.get(preset));
    if (!ref) return null;
    if (ref.mode === "original") return { mode: "original", text: "" };
    if (ref.mode !== "follow") return { ...ref, text: ref.text ?? "" };
    const key = ref.key;
    const id = (!override && preset ? channels.get(preset) : key) ?? key;
    const item = latest.personas.get(key);
    const base = { ...ref, source: item?.name ?? ref.source ?? key };
    if (!item || item.error || !valid(item.text)) {
      const saved = id === key ? store.get(key) : undefined;
      if (saved?.withdrawn || (!item && latest.scanned.has(owner(key)) && !latest.failed.has(key)))
        return { ...base, text: "", availability: "withdrawn" };
      const text = saved?.text ?? publication.peek(id) ?? "";
      return { ...base, text, availability: text ? "cached" : "missing" };
    }
    const text = advance ? publication.text(id) : publication.peek(id);
    return { ...base, text: text ?? "" };
  }

  return {
    update, resolve, select, preview,
    status() {
      return publication.status().map(item => {
        const key = item.preset;
        const presets = [...channels].filter(([, id]) => id === key).map(([preset]) => preset);
        return { ...item, key, preset: presets[0], presets, name: latest.personas.get(key)?.name ?? presets[0] ?? key };
      });
    },
    describe() {
      return { revision: settings.revision, policy: { ...settings.policy },
        bindings: [...settings.bindings].map(([preset, ref]) => {
          const view = resolve(ref);
          return { preset, key: ref.key, source: view?.source, mode: ref.mode, availability: view?.availability };
        }) };
    },
    publish(index: Index, preset: string, candidate: string, channel?: string) {
      const id = channel ?? channels.get(preset);
      const key = id && (targets.get(id)?.key ?? id);
      if (!id || !key || (preset && channels.get(preset) !== id)) throw new Error("绑定已改变，请刷新后确认");
      const item = index.personas.get(key);
      if (!item || item.error) throw new Error("来源不可用，请刷新后确认");
      publication.publish(id, candidate);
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
          bindings.set(input.preset, select(input));
        }
      } else throw new Error("需要明确的绑定或策略操作");
      const next = { revision: randomUUID(), policy, bindings };
      const updated = make(policy); // 发布器统一校验间隔、变化下限和上限。
      const view = project(index, next);
      await mkdir(root, { recursive: true });
      const tmp = path + "." + next.revision;
      try {
        await writeFile(tmp, JSON.stringify({ ...next, bindings: [...bindings] }), { flag: "wx", mode: 0o600 });
        // 与同步的提示组装共享版本基准。在最后一次 await 之后才取基准，
        // 将重建、原子改名和切换放在同一个事件循环内，避免把刚发布的版本换回旧版。
        updated.update(view.projection);
        renameSync(tmp, path);
        settings = next; publication = updated;
        targets = view.targets; channels = view.channels;
      } finally { await rm(tmp, { force: true }); }
    },
  };
}
