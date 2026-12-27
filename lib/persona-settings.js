import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { renameSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createPublication } from "./publication.js";
import { publishedStore } from "./published-store.js";
const object = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const valid = (v) => typeof v === "string" && v.trim().length > 0;
const defaults = { enabled: false, intervalMs: 36e5, minChars: 1, maxChars: 512 };
function owner(key) {
  const pair = JSON.parse(key);
  if (!Array.isArray(pair) || pair.length !== 2 || !valid(pair[0]) || !valid(pair[1])) throw new Error("\u4EBA\u683C\u6765\u6E90\u952E\u65E0\u6548");
  return pair[0];
}
export function parseRef(raw) {
  if (!object(raw) || !valid(raw.key) || raw.mode !== "follow" && raw.mode !== "pinned") throw new Error("\u4EBA\u683C\u5F15\u7528\u65E0\u6548");
  owner(raw.key);
  const source = valid(raw.source) ? raw.source : void 0;
  if (raw.mode === "follow") return { key: raw.key, source, mode: "follow" };
  if (!valid(raw.text)) throw new Error("\u56FA\u5B9A\u7248\u672C\u7F3A\u5C11\u6B63\u6587");
  return { key: raw.key, source, mode: "pinned", text: raw.text };
}
function policyOf(value) {
  if (!object(value)) throw new Error("\u9700\u8981\u6CE8\u5165\u7B56\u7565");
  const { enabled, intervalMs, minChars, maxChars } = value;
  if (typeof enabled !== "boolean" || typeof intervalMs !== "number" || typeof minChars !== "number" || typeof maxChars !== "number") {
    throw new Error("\u8BF7\u586B\u5199\u5B8C\u6574\u7684\u53D1\u5E03\u95F4\u9694\u4E0E\u53D8\u5316\u8303\u56F4");
  }
  return { enabled, intervalMs, minChars, maxChars };
}
async function load(path, config) {
  let raw;
  try {
    raw = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    return { revision: "initial", policy: policyOf({ ...defaults, ...config }), bindings: /* @__PURE__ */ new Map() };
  }
  if (!object(raw) || !valid(raw.revision) || !Array.isArray(raw.bindings)) throw new Error("\u4EBA\u683C\u8BBE\u7F6E\u683C\u5F0F\u9519\u8BEF");
  const bindings = /* @__PURE__ */ new Map();
  for (const pair of raw.bindings) {
    if (!Array.isArray(pair) || !valid(pair[0])) throw new Error("\u9884\u8BBE\u7ED1\u5B9A\u683C\u5F0F\u9519\u8BEF");
    bindings.set(pair[0], parseRef(valid(pair[1]) ? { key: pair[1], mode: "follow" } : pair[1]));
  }
  return { revision: raw.revision, policy: policyOf(raw.policy), bindings };
}
export async function personaSettings(root, config = {}, sessions = () => []) {
  const path = join(root, ".marduk-settings.json");
  const store = await publishedStore(root);
  let settings = await load(path, config);
  const make = (policy) => createPublication({ ...policy, enabled: true }, Date.now, store);
  let publication = make(settings.policy);
  let latest;
  let targets = /* @__PURE__ */ new Map();
  let channels = /* @__PURE__ */ new Map();
  function project(index, value) {
    const targets2 = new Map(value.bindings);
    const channels2 = /* @__PURE__ */ new Map();
    const byPreset = /* @__PURE__ */ new Map();
    const textPresets = /* @__PURE__ */ new Map();
    if (value.policy.enabled) {
      for (const [preset, item] of index.textPresets) {
        if (targets2.has(preset)) continue;
        const key = JSON.stringify([item.source.provider, item.source.id]);
        targets2.set(preset, { key, mode: "follow" });
      }
      for (const [preset, spec] of index.byPreset) {
        if (targets2.has(preset)) continue;
        const self = index.selves.get(spec.selfId);
        const source = self?.source ?? { provider: "local", id: spec.selfId };
        const key = JSON.stringify([source.provider, source.id]);
        if (!spec.filter) {
          targets2.set(preset, { key, mode: "follow" });
          continue;
        }
        targets2.set(preset, { key, mode: "follow", source: self?.subject?.name });
        byPreset.set(preset, spec);
        channels2.set(preset, preset);
      }
    }
    const include = (ref, preset) => {
      if (ref.mode !== "follow" || preset && byPreset.has(preset)) return;
      const { key } = ref;
      if (preset) channels2.set(preset, key);
      if (textPresets.has(key)) return;
      const item = index.personas.get(key);
      if (item && !item.error && valid(item.text)) {
        const legacy = preset && index.byPreset.get(preset);
        const legacyKey = preset ? JSON.stringify([preset, legacy && legacy.selfId, item.source, legacy && legacy.filter]) : void 0;
        textPresets.set(key, { ...item, channel: key, legacyKey });
      } else if (!item && index.scanned.has(owner(key)) && !index.failed.has(key)) {
        const old = store.get(key);
        if (old && !old.withdrawn) store.put(key, old.text, old.at, true);
      }
    };
    for (const [preset, ref] of targets2) include(ref, preset);
    for (const ref of sessions()) include(ref);
    return { targets: targets2, channels: channels2, projection: { selves: index.selves, byPreset, textPresets } };
  }
  function update(index) {
    const view = project(index, settings);
    publication.update(view.projection);
    targets = view.targets;
    channels = view.channels;
    latest = index;
  }
  function preview(key) {
    const item = latest.personas.get(key);
    const saved = store.get(key);
    return publication.peek(key) ?? saved?.text ?? item?.text;
  }
  function select(input) {
    if (!object(input) || !valid(input.key)) throw new Error("\u8BF7\u9009\u62E9\u4EBA\u683C");
    const item = latest.personas.get(input.key);
    const text = preview(input.key);
    if (!item || item.error || !valid(text) || input.text !== text) throw new Error("\u6765\u6E90\u5DF2\u53D8\u5316\u6216\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
    if (input.mode !== void 0 && input.mode !== "follow" && input.mode !== "pinned") throw new Error("\u8BF7\u9009\u62E9\u8DDF\u968F\u6216\u51BB\u7ED3");
    return input.mode === "pinned" ? { key: input.key, source: item.name, mode: "pinned", text } : { key: input.key, source: item.name, mode: "follow" };
  }
  function resolve(override, preset, advance = false) {
    const ref = override ?? (preset && targets.get(preset));
    if (!ref) return null;
    if (ref.mode === "original") return { mode: "original", text: "" };
    if (ref.mode !== "follow") return { ...ref, text: ref.text ?? "" };
    const key = ref.key;
    const id = (!override && preset ? channels.get(preset) : key) ?? key;
    const item = latest.personas.get(key);
    const base = { ...ref, source: item?.name ?? ref.source ?? key };
    if (!item || item.error || !valid(item.text)) {
      const saved = id === key ? store.get(key) : void 0;
      if (saved?.withdrawn || !item && latest.scanned.has(owner(key)) && !latest.failed.has(key))
        return { ...base, text: "", availability: "withdrawn" };
      const text2 = saved?.text ?? publication.peek(id) ?? "";
      return { ...base, text: text2, availability: text2 ? "cached" : "missing" };
    }
    const text = advance ? publication.text(id) : publication.peek(id);
    return { ...base, text: text ?? "" };
  }
  return {
    update,
    resolve,
    select,
    preview,
    status() {
      return publication.status().map((item) => {
        const key = item.preset;
        const presets = [...channels].filter(([, id]) => id === key).map(([preset]) => preset);
        return { ...item, key, preset: presets[0], presets, name: latest.personas.get(key)?.name ?? presets[0] ?? key };
      });
    },
    describe() {
      return {
        revision: settings.revision,
        policy: { ...settings.policy },
        bindings: [...settings.bindings].map(([preset, ref]) => {
          const view = resolve(ref);
          return { preset, key: ref.key, source: view?.source, mode: ref.mode, availability: view?.availability };
        })
      };
    },
    publish(index, preset, candidate, channel) {
      const id = channel ?? channels.get(preset);
      const key = id && (targets.get(id)?.key ?? id);
      if (!id || !key || preset && channels.get(preset) !== id) throw new Error("\u7ED1\u5B9A\u5DF2\u6539\u53D8\uFF0C\u8BF7\u5237\u65B0\u540E\u786E\u8BA4");
      const item = index.personas.get(key);
      if (!item || item.error) throw new Error("\u6765\u6E90\u4E0D\u53EF\u7528\uFF0C\u8BF7\u5237\u65B0\u540E\u786E\u8BA4");
      publication.publish(id, candidate);
    },
    // 调用者与来源刷新共享串行队列。版本锁避免两个窗口互相覆盖设置。
    async change(input, index, roster) {
      if (!object(input) || input.revision !== settings.revision) throw new Error("\u8BBE\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
      const bindings = new Map(settings.bindings);
      let policy = settings.policy;
      if (input.action === "policy") policy = policyOf(input.policy);
      else if (input.action === "bind" && valid(input.preset)) {
        if (input.key === null) bindings.delete(input.preset);
        else {
          if (!roster.includes(input.preset)) throw new Error("\u9884\u8BBE\u4E0D\u5B58\u5728\uFF0C\u8BF7\u5237\u65B0\u5217\u8868");
          bindings.set(input.preset, select(input));
        }
      } else throw new Error("\u9700\u8981\u660E\u786E\u7684\u7ED1\u5B9A\u6216\u7B56\u7565\u64CD\u4F5C");
      const next = { revision: randomUUID(), policy, bindings };
      const updated = make(policy);
      const view = project(index, next);
      await mkdir(root, { recursive: true });
      const tmp = path + "." + next.revision;
      try {
        await writeFile(tmp, JSON.stringify({ ...next, bindings: [...bindings] }), { flag: "wx", mode: 384 });
        updated.update(view.projection);
        renameSync(tmp, path);
        settings = next;
        publication = updated;
        targets = view.targets;
        channels = view.channels;
      } finally {
        await rm(tmp, { force: true });
      }
    }
  };
}
