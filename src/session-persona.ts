import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { parseRef, type Selection } from "./persona-settings.ts";

interface Session { id: string; header: { origin?: string; agentPreset?: string } }
interface AssemblyContext { session?: Session; signal?: AbortSignal }
interface Section { name: string; text: string; order: number; complete?: boolean; interpolate?: boolean; retire?: boolean }
interface Presentation { sections: Section[] }
type Resolve = (context: AssemblyContext, override: Selection | null) => string | null;
const PREFIX = "deployment:persona-prefix";
const SUFFIX = "deployment:persona-suffix";
const OWN = "marduk:persona";
const valid = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;
function checkId(id: string) {
  if (!valid(id)) throw new Error("需要明确的会话 ID");
}

// 0.1.2 的旧快照只有标题和正文，按独立正文保留。标题无法可靠标识来源。
function parse(value: unknown): Selection {
  if (typeof value !== "object" || value === null) throw new Error("会话人格记录格式错误");
  if ("mode" in value && value.mode === "original") return { mode: "original" };
  if ("key" in value) return parseRef(value);
  if (!("text" in value) || !valid(value.text)) throw new Error("请填写人格正文");
  const source = "source" in value && valid(value.source) ? value.source : undefined;
  return { mode: "text", text: value.text, source };
}
export async function sessionPersonas(root: string) {
  const path = join(root, ".marduk-overrides.json");
  let records = new Map<string, Selection>();
  try {
    const rows: unknown = JSON.parse(await readFile(path, "utf8"));
    if (!Array.isArray(rows)) throw new Error("会话人格记录格式错误");
    for (const row of rows) {
      if (!Array.isArray(row) || !valid(row[0])) throw new Error("会话人格内容无效");
      records.set(row[0], parse(row[1]));
    }
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  const blocked = new Map<string, string>();
  // 缓存解析后的正文（包括恢复原文），而非引用；刷新来源、切换策略都只影响下一轮。
  const turns = new WeakMap<AbortSignal, Map<string, string | null>>();
  function active(context: AssemblyContext, resolve: Resolve) {
    const { session, signal } = context;
    if (!session) return null;
    const read = () => resolve(context, records.get(session.id) ?? null);
    if (!signal) return read();
    let turn = turns.get(signal);
    if (!turn) { turn = new Map(); turns.set(signal, turn); }
    if (!turn.has(session.id)) turn.set(session.id, read());
    return turn.get(session.id);
  }
  return {
    values: () => records.values(),
    state(id: string) {
      checkId(id);
      const value = records.get(id);
      return { override: value ? { ...value } : null, reason: blocked.get(id) };
    },
    async set(id: string, value: Selection | { text: string } | null) {
      checkId(id);
      if (value !== null && blocked.has(id)) throw new Error(blocked.get(id));
      const next = new Map(records);
      if (value === null) next.delete(id); else next.set(id, parse(value));
      await mkdir(root, { recursive: true });
      const tmp = path + "." + randomUUID();
      try {
        await writeFile(tmp, JSON.stringify([...next]), { flag: "wx", mode: 0o600 });
        await rename(tmp, path);
        records = next;
      } finally { await rm(tmp, { force: true }); }
    },
    async assemble(_input: Presentation, context: AssemblyContext, next: () => Promise<Presentation>,
      resolve: Resolve = (_, value) => value && "text" in value ? value.text ?? null : null) {
      const presentation = await next();
      const { session } = context;
      if (!session) return presentation;
      if (session.header.origin && session.header.origin !== "rewind") return presentation;
      if (presentation.sections.some(s => s.complete)) {
        blocked.set(session.id, "该会话由 complete 系统提示接管，宿主锁定了人格段");
        return presentation;
      }
      blocked.delete(session.id);
      const text = active(context, resolve);
      if (!text) return presentation;
      // 保留原段名，宿主据此发出替换通知；仅更改人格，其他系统段和工具照常保留。
      const sections = presentation.sections.map(section => {
        if (section.name === PREFIX) return { name: PREFIX, order: section.order, text, interpolate: false };
        if (section.name === SUFFIX || section.name === OWN) return { name: section.name, order: section.order, text: "", interpolate: false };
        return section;
      });
      if (!sections.some(s => s.name === PREFIX)) sections.push({ name: PREFIX, order: 0, text, interpolate: false });
      return { ...presentation, sections };
    },
  };
}
