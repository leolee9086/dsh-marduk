import { mkdir, readFile, readdir, writeFile, rename, rm } from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { join } from "node:path";
import yaml from "js-yaml";
import { SELF_FILE, loadSelves, indexSelf } from "./selves.js";
import { validateSelf } from "./self.js";
import { render } from "./publication.js";

export const SELF = "DSH-SELF-v1";
const formats = new Set([SELF, "text", "markdown"]);
export type Format = typeof SELF | "text" | "markdown";
export interface Descriptor {
  id: string; name?: string; format: Format; selfId?: string; presets?: readonly string[]; writable?: boolean;
}
export interface Document { content: string | Record<string, unknown>; revision: string }
export interface Provider {
  id: string;
  formats: { read: readonly Format[]; write?: readonly Format[] };
  list(signal: AbortSignal): readonly Descriptor[] | Promise<readonly Descriptor[]>;
  read(id: string, signal: AbortSignal): Promise<Document>;
  write?(id: string, body: Document & { format: Format }, signal: AbortSignal): Promise<Document>;
  subscribe?(invalidate: () => void): () => void;
}
interface Source { provider: string; id: string; format: Format; writable: boolean }
interface Self { subject: { id: string; name: string }; bindings: { preset: string }[] }
interface Entry { source: Source; descriptor: Descriptor; signature?: string; error?: string;
  self?: Self; text?: string; revision?: string }
interface Persona { source: Source; name: string; text: string; revision?: string; error?: string }
interface Issue { selfId?: string; field: string; message: string }
interface Index { root: string; selves: Map<string, Self>; byPreset: Map<string, { selfId: string; filter?: object }>; problems: Issue[]; rejected: Issue[] }
const message = (e: unknown) => e instanceof Error ? e.message : String(e);
const valid = (value: unknown): value is string => typeof value === "string" && !!value.trim();
const keyOf = (provider: string, id: string) => JSON.stringify([provider, id]);

// 载体由提供者负责，编码和侧面解释由 Marduk 负责。列表里的授权范围独立于正文。
function decode(descriptor: Descriptor, body: Document) {
  if (!valid(body.revision)) throw new Error("来源未提供版本");
  if (descriptor.format !== SELF) {
    if (!valid(body.content)) throw new Error("来源缺少正文");
    return { text: body.content };
  }
  const result = validateSelf(body.content);
  const problem = result.problems?.[0] ?? result.rejected?.[0];
  if (problem) throw new Error(`${problem.field}: ${problem.message}`);
  const self = result.self as Self;
  if (self.subject.id !== descriptor.selfId) throw new Error("来源声明与档案主体不同");
  if (self.bindings.some(b => !descriptor.presets?.includes(b.preset))) throw new Error("档案包含未授权的预设");
  return { self, text: render(self) };
}

// 本地目录延续原有的逐档校验及部分绑定拒绝语义。新建只面向本地。
function localProvider(root: string): Provider & { load(): Promise<Index> } {
  const load = async () => await loadSelves({ root, readFile, readdir, parseYaml: (text: string) => yaml.load(text) }) as Index;
  const path = (id: string) => join(root, id, SELF_FILE);
  const read = async (id: string): Promise<Document> => {
    const text = await readFile(path(id), "utf8");
    const content = yaml.load(text);
    if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("本地档案格式错误");
    return { content: content as Record<string, unknown>, revision: createHash("sha256").update(text).digest("hex") };
  };
  return {
    id: "local", formats: { read: [SELF], write: [SELF] }, load, read,
    async list() {
      const { selves } = await load();
      return [...selves].map(([id, self]) => ({ id, selfId: id, name: self.subject.name, format: SELF,
        presets: self.bindings.map(b => b.preset) }));
    },
    async write(id, { content, revision }) {
      const dir = join(root, id);
      await mkdir(dir, { recursive: true });
      if (revision && (await read(id)).revision !== revision) throw new Error("本地档案已改变，请重新打开");
      const tmp = path(id) + "." + randomUUID();
      try {
        await writeFile(tmp, yaml.dump(content, { lineWidth: -1, noRefs: true }), { flag: "wx", mode: 0o600 });
        await rename(tmp, path(id));
      } finally { await rm(tmp, { force: true }); }
      return read(id);
    },
  };
}

export function createRegistry(root: string, invalidate: (id: string) => void) {
  const local = localProvider(root);
  const providers = new Map<string, Provider>([[local.id, local]]);
  const cache = new Map<string, Map<string, Entry>>();
  // 只有成功的目录扫描能证明条目已撤回。首次装载或断线时，目录状态是未知。
  const online = new Set<string>();
  function register(provider: Provider) {
    const { id, formats: caps } = provider;
    if (!valid(id) || providers.has(id)) throw new Error(`来源名称无效或重复：${id}`);
    if (!Array.isArray(caps?.read) || !caps.read.length || !caps.read.every(f => formats.has(f))
      || !Array.isArray(caps.write ?? []) || (caps.write ?? []).some(f => !caps.read.includes(f))
      || (caps.write?.length && typeof provider.write !== "function")
      || typeof provider.read !== "function" || typeof provider.list !== "function") {
      throw new Error(`来源 ${id} 的编码能力声明无效`);
    }
    const stop = provider.subscribe?.(() => invalidate(id));
    providers.set(id, provider);
    invalidate(id);
    return () => {
      if (providers.get(id) !== provider) return;
      online.delete(id);
      providers.delete(id); cache.delete(id); invalidate(id); stop?.();
    };
  }

  async function scan(provider: Provider, signal: AbortSignal) {
    const previous = cache.get(provider.id);
    const entries = new Map<string, Entry>();
    const list = await provider.list(signal);
    for (const d of list) {
      if (!valid(d.id) || entries.has(d.id) || !provider.formats.read.includes(d.format)
        || !Array.isArray(d.presets ?? []) || ![...(d.presets ?? [])].every(valid)) {
        throw new Error(`无效或重复的来源条目：${d.id}`);
      }
      const source = { provider: provider.id, id: d.id, format: d.format,
        writable: !!provider.formats.write?.includes(d.format) && d.writable !== false };
      const signature = JSON.stringify([source, d.selfId, d.presets]);
      try {
        const body = await provider.read(d.id, signal);
        const decoded = decode(d, body);
        entries.set(d.id, { ...decoded, source, signature, descriptor: d, revision: body.revision });
      } catch (error) {
        const old = previous?.get(d.id);
        entries.set(d.id, { ...(old?.signature === signature ? old : { source, descriptor: d }), error: message(error) });
      }
    }
    if (providers.get(provider.id) === provider) {
      cache.set(provider.id, entries);
      online.add(provider.id);
    }
  }

  async function load(signal: AbortSignal, only?: string) {
    const next = { ...await local.load(), personas: new Map<string, Persona>(),
      scanned: new Set([local.id]), failed: new Set<string>(),
      textPresets: new Map<string, { text: string; source: Source }>() };
    for (const problem of next.problems) {
      if (problem.selfId) next.failed.add(keyOf(local.id, problem.selfId));
    }
    for (const [id, self] of next.selves) {
      const source: Source = { provider: local.id, id, format: SELF, writable: true };
      next.personas.set(keyOf(local.id, id), { source, name: self.subject.name, text: render(self) });
    }
    for (const [id, provider] of providers) {
      if (provider === local) continue;
      if (only === undefined || only === id) {
        try { await scan(provider, signal); }
        catch (error) {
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
            next.rejected.push({ selfId: key, field: "subject.id", message: `主体 ${d.selfId} 已有来源` });
          } else indexSelf(next, { ...self, source, revision });
        } else for (const preset of d.presets ?? []) {
          if (next.textPresets.has(preset)) next.rejected.push({ selfId: key, field: "presets", message: `${preset} 已绑定正文` });
          else next.textPresets.set(preset, { text, source });
        }
      }
    }
    return next;
  }

  async function write(source: Source, content: Document["content"], revision: string, signal: AbortSignal) {
    const provider = providers.get(source.provider);
    if (!provider?.write) throw new Error("来源只读或已卸载");
    if (provider !== local) {
      const item = cache.get(provider.id)?.get(source.id);
      if (!item?.source.writable || item.source.format !== source.format) throw new Error("来源只读或制式已变化");
      if (item.error) throw new Error("来源不可用，请刷新后保存");
      if (!revision || revision !== item.revision) throw new Error("内容已改变，请重新载入");
      decode(item.descriptor, { content, revision });
    }
    const result = await provider.write(source.id, { content, revision, format: source.format }, signal);
    if (provider !== local) {
      const item = cache.get(source.provider)?.get(source.id);
      if (!item || providers.get(source.provider) !== provider) throw new Error("保存期间来源已卸载");
      const decoded = decode(item.descriptor, result);
      Object.assign(item, decoded, { revision: result.revision, error: undefined });
    }
    return result.revision;
  }
  return { register, load, write, capabilities: () => [...providers.values()].map(({ id, formats }) => ({ id, formats })) };
}
