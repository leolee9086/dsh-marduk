import { mkdir, readFile, readdir, writeFile, rename, rm } from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { join } from "node:path";
import yaml from "js-yaml";
import { SELF_FILE, loadSelves, indexSelf } from "./selves.js";
import { validateSelf } from "./self.js";
import { render } from "./publication.js";
export const SELF = "DSH-SELF-v1";
const formats = /* @__PURE__ */ new Set([SELF, "text", "markdown"]);
const message = (e) => e instanceof Error ? e.message : String(e);
const valid = (value) => typeof value === "string" && !!value.trim();
const keyOf = (provider, id) => JSON.stringify([provider, id]);
function decode(descriptor, body) {
  if (!valid(body.revision)) throw new Error("\u6765\u6E90\u672A\u63D0\u4F9B\u7248\u672C");
  if (descriptor.format !== SELF) {
    if (!valid(body.content)) throw new Error("\u6765\u6E90\u7F3A\u5C11\u6B63\u6587");
    return { text: body.content };
  }
  const result = validateSelf(body.content);
  const problem = result.problems?.[0] ?? result.rejected?.[0];
  if (problem) throw new Error(`${problem.field}: ${problem.message}`);
  const self = result.self;
  if (self.subject.id !== descriptor.selfId) throw new Error("\u6765\u6E90\u58F0\u660E\u4E0E\u6863\u6848\u4E3B\u4F53\u4E0D\u540C");
  if (self.bindings.some((b) => !descriptor.presets?.includes(b.preset))) throw new Error("\u6863\u6848\u5305\u542B\u672A\u6388\u6743\u7684\u9884\u8BBE");
  return { self, text: render(self) };
}
function localProvider(root) {
  const load = async () => await loadSelves({ root, readFile, readdir, parseYaml: (text) => yaml.load(text) });
  const path = (id) => join(root, id, SELF_FILE);
  const read = async (id) => {
    const text = await readFile(path(id), "utf8");
    const content = yaml.load(text);
    if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("\u672C\u5730\u6863\u6848\u683C\u5F0F\u9519\u8BEF");
    return { content, revision: createHash("sha256").update(text).digest("hex") };
  };
  return {
    id: "local",
    formats: { read: [SELF], write: [SELF] },
    load,
    read,
    async list() {
      const { selves } = await load();
      return [...selves].map(([id, self]) => ({
        id,
        selfId: id,
        name: self.subject.name,
        format: SELF,
        presets: self.bindings.map((b) => b.preset)
      }));
    },
    async write(id, { content, revision }) {
      const dir = join(root, id);
      await mkdir(dir, { recursive: true });
      if (revision && (await read(id)).revision !== revision) throw new Error("\u672C\u5730\u6863\u6848\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
      const tmp = path(id) + "." + randomUUID();
      try {
        await writeFile(tmp, yaml.dump(content, { lineWidth: -1, noRefs: true }), { flag: "wx", mode: 384 });
        await rename(tmp, path(id));
      } finally {
        await rm(tmp, { force: true });
      }
      return read(id);
    }
  };
}
export function createRegistry(root, invalidate) {
  const local = localProvider(root);
  const providers = /* @__PURE__ */ new Map([[local.id, local]]);
  const cache = /* @__PURE__ */ new Map();
  const online = /* @__PURE__ */ new Set();
  function register(provider) {
    const { id, formats: caps } = provider;
    if (!valid(id) || providers.has(id)) throw new Error(`\u6765\u6E90\u540D\u79F0\u65E0\u6548\u6216\u91CD\u590D\uFF1A${id}`);
    if (!Array.isArray(caps?.read) || !caps.read.length || !caps.read.every((f) => formats.has(f)) || !Array.isArray(caps.write ?? []) || (caps.write ?? []).some((f) => !caps.read.includes(f)) || caps.write?.length && typeof provider.write !== "function" || typeof provider.read !== "function" || typeof provider.list !== "function") {
      throw new Error(`\u6765\u6E90 ${id} \u7684\u7F16\u7801\u80FD\u529B\u58F0\u660E\u65E0\u6548`);
    }
    const stop = provider.subscribe?.(() => invalidate(id));
    providers.set(id, provider);
    invalidate(id);
    return () => {
      if (providers.get(id) !== provider) return;
      online.delete(id);
      providers.delete(id);
      cache.delete(id);
      invalidate(id);
      stop?.();
    };
  }
  async function scan(provider, signal) {
    const previous = cache.get(provider.id);
    const entries = /* @__PURE__ */ new Map();
    const list = await provider.list(signal);
    for (const d of list) {
      if (!valid(d.id) || entries.has(d.id) || !provider.formats.read.includes(d.format) || !Array.isArray(d.presets ?? []) || ![...d.presets ?? []].every(valid)) {
        throw new Error(`\u65E0\u6548\u6216\u91CD\u590D\u7684\u6765\u6E90\u6761\u76EE\uFF1A${d.id}`);
      }
      const source = {
        provider: provider.id,
        id: d.id,
        format: d.format,
        writable: !!provider.formats.write?.includes(d.format) && d.writable !== false
      };
      const signature = JSON.stringify([source, d.selfId, d.presets]);
      try {
        const body = await provider.read(d.id, signal);
        const decoded = decode(d, body);
        entries.set(d.id, { ...decoded, source, signature, descriptor: d, revision: body.revision });
      } catch (error) {
        const old = previous?.get(d.id);
        entries.set(d.id, { ...old?.signature === signature ? old : { source, descriptor: d }, error: message(error) });
      }
    }
    if (providers.get(provider.id) === provider) {
      cache.set(provider.id, entries);
      online.add(provider.id);
    }
  }
  async function load(signal, only) {
    const next = {
      ...await local.load(),
      personas: /* @__PURE__ */ new Map(),
      scanned: /* @__PURE__ */ new Set([local.id]),
      failed: /* @__PURE__ */ new Set(),
      textPresets: /* @__PURE__ */ new Map()
    };
    for (const problem of next.problems) {
      if (problem.selfId) next.failed.add(keyOf(local.id, problem.selfId));
    }
    for (const [id, self] of next.selves) {
      const source = { provider: local.id, id, format: SELF, writable: true };
      next.personas.set(keyOf(local.id, id), { source, name: self.subject.name, text: render(self) });
    }
    for (const [id, provider] of providers) {
      if (provider === local) continue;
      if (only === void 0 || only === id) {
        try {
          await scan(provider, signal);
        } catch (error) {
          online.delete(id);
          const reason = message(error);
          next.problems.push({ selfId: id, field: "provider", message: reason });
          for (const entry of cache.get(id)?.values() ?? []) entry.error = reason;
        }
      }
      if (online.has(id)) next.scanned.add(id);
      for (const item of cache.get(id)?.values() ?? []) {
        const { source, descriptor: d, self, revision, text } = item;
        const key = keyOf(id, d.id);
        if (item.error) {
          next.failed.add(key);
          next.problems.push({ selfId: key, field: "provider", message: item.error });
        }
        if (!text) continue;
        next.personas.set(key, { source, name: d.name || self?.subject.name || d.id, text, revision, error: item.error });
        if (self) {
          if (next.selves.has(self.subject.id)) {
            next.rejected.push({ selfId: key, field: "subject.id", message: `\u4E3B\u4F53 ${d.selfId} \u5DF2\u6709\u6765\u6E90` });
          } else indexSelf(next, { ...self, source, revision });
        } else for (const preset of d.presets ?? []) {
          if (next.textPresets.has(preset)) next.rejected.push({ selfId: key, field: "presets", message: `${preset} \u5DF2\u7ED1\u5B9A\u6B63\u6587` });
          else next.textPresets.set(preset, { text, source });
        }
      }
    }
    return next;
  }
  async function write(source, content, revision, signal) {
    const provider = providers.get(source.provider);
    if (!provider?.write) throw new Error("\u6765\u6E90\u53EA\u8BFB\u6216\u5DF2\u5378\u8F7D");
    if (provider !== local) {
      const item = cache.get(provider.id)?.get(source.id);
      if (!item?.source.writable || item.source.format !== source.format) throw new Error("\u6765\u6E90\u53EA\u8BFB\u6216\u5236\u5F0F\u5DF2\u53D8\u5316");
      if (item.error) throw new Error("\u6765\u6E90\u4E0D\u53EF\u7528\uFF0C\u8BF7\u5237\u65B0\u540E\u4FDD\u5B58");
      if (!revision || revision !== item.revision) throw new Error("\u5185\u5BB9\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u8F7D\u5165");
      decode(item.descriptor, { content, revision });
    }
    const result = await provider.write(source.id, { content, revision, format: source.format }, signal);
    if (provider !== local) {
      const item = cache.get(source.provider)?.get(source.id);
      if (!item || providers.get(source.provider) !== provider) throw new Error("\u4FDD\u5B58\u671F\u95F4\u6765\u6E90\u5DF2\u5378\u8F7D");
      const decoded = decode(item.descriptor, result);
      Object.assign(item, decoded, { revision: result.revision, error: void 0 });
    }
    return result.revision;
  }
  return { register, load, write, capabilities: () => [...providers.values()].map(({ id, formats: formats2 }) => ({ id, formats: formats2 })) };
}
