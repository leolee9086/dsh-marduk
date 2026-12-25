import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createPublication } from "./publication.js";
import { publishedStore } from "./published-store.js";
const object = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const valid = (v) => typeof v === "string" && v.trim().length > 0;
const defaults = { enabled: false, intervalMs: 36e5, minChars: 1, maxChars: 512 };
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
    if (!Array.isArray(pair) || !valid(pair[0]) || !valid(pair[1])) throw new Error("\u9884\u8BBE\u7ED1\u5B9A\u683C\u5F0F\u9519\u8BEF");
    bindings.set(pair[0], pair[1]);
  }
  return { revision: raw.revision, policy: policyOf(raw.policy), bindings };
}
export async function personaSettings(root, config = {}) {
  const path = join(root, ".marduk-settings.json");
  const store = await publishedStore(root);
  let settings = await load(path, config);
  const make = (policy) => createPublication({ ...policy, enabled: true }, Date.now, store);
  let publication = make(settings.policy);
  function project(index, value) {
    const textPresets = value.policy.enabled ? new Map(index.textPresets) : /* @__PURE__ */ new Map();
    const byPreset = new Map(index.byPreset);
    if (!value.policy.enabled) byPreset.clear();
    for (const [preset, key] of value.bindings) {
      const item = index.personas.get(key);
      if (item) textPresets.set(preset, item);
      else {
        textPresets.delete(preset);
        byPreset.delete(preset);
      }
    }
    return { selves: index.selves, byPreset, textPresets };
  }
  return {
    update(index) {
      publication.update(project(index, settings));
    },
    text(id, signal) {
      return publication.text(id, signal);
    },
    status() {
      return publication.status();
    },
    describe() {
      return {
        revision: settings.revision,
        policy: { ...settings.policy },
        bindings: [...settings.bindings].map(([preset, key]) => ({ preset, key }))
      };
    },
    publish(index, preset, candidate) {
      const view = project(index, settings);
      const binding = view.byPreset.get(preset);
      const source = view.textPresets.get(preset)?.source ?? (binding && index.selves.get(binding.selfId)?.source);
      if (source && index.personas.get(JSON.stringify([source.provider, source.id]))?.error) throw new Error("\u6765\u6E90\u4E0D\u53EF\u7528\uFF0C\u8BF7\u5237\u65B0\u540E\u786E\u8BA4");
      publication.publish(preset, candidate);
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
          if (!valid(input.key)) throw new Error("\u8BF7\u9009\u62E9\u4EBA\u683C");
          const item = index.personas.get(input.key);
          if (!item || item.error || !valid(item.text) || item.text !== input.text) throw new Error("\u6765\u6E90\u5DF2\u53D8\u5316\u6216\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
          bindings.set(input.preset, input.key);
        }
      } else throw new Error("\u9700\u8981\u660E\u786E\u7684\u7ED1\u5B9A\u6216\u7B56\u7565\u64CD\u4F5C");
      const next = { revision: randomUUID(), policy, bindings };
      const updated = make(policy);
      updated.update(project(index, next));
      await mkdir(root, { recursive: true });
      const tmp = path + "." + next.revision;
      try {
        await writeFile(tmp, JSON.stringify({ ...next, bindings: [...bindings] }), { flag: "wx", mode: 384 });
        await rename(tmp, path);
        settings = next;
        publication = updated;
      } finally {
        await rm(tmp, { force: true });
      }
    }
  };
}
