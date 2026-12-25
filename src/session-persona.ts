import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";

interface Session { id: string; header: { origin?: string; agentPreset?: string } }
interface AssemblyContext { session?: Session; signal?: AbortSignal }
interface Section { name: string; text: string; order: number; complete?: boolean; interpolate?: boolean; retire?: boolean }
interface Presentation { sections: Section[] }
interface Override { text: string; source?: string }
const PREFIX = "deployment:persona-prefix";
const SUFFIX = "deployment:persona-suffix";
const OWN = "marduk:persona";
const valid = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;
function checkId(id: string) {
  if (!valid(id)) throw new Error("需要明确的会话 ID");
}

// 选择来源时复制明确确认的已渲染正文。该会话保持固定，直到再次选择或恢复预设。
export async function sessionPersonas(root: string) {
  const path = join(root, ".marduk-overrides.json");
  let records = new Map<string, Override>();
  try {
    const rows: unknown = JSON.parse(await readFile(path, "utf8"));
    if (!Array.isArray(rows)) throw new Error("会话人格记录格式错误");
    for (const row of rows) {
      if (!Array.isArray(row) || !valid(row[0]) || !valid(row[1]?.text)) throw new Error("会话人格内容无效");
      records.set(row[0], { text: row[1].text, source: row[1].source });
    }
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  const blocked = new Map<string, string>();
  const turns = new WeakMap<AbortSignal, Map<string, Override | null>>();
  function active({ session, signal }: AssemblyContext) {
    if (!session || (session.header.origin && session.header.origin !== "rewind")) return null;
    if (!signal) return records.get(session.id) ?? null;
    let turn = turns.get(signal);
    if (!turn) { turn = new Map(); turns.set(signal, turn); }
    if (!turn.has(session.id)) turn.set(session.id, records.get(session.id) ?? null);
    return turn.get(session.id);
  }
  return {
    active,
    state(id: string) {
      checkId(id);
      return { override: records.get(id) ?? null, reason: blocked.get(id) };
    },
    async set(id: string, value: Override | null) {
      checkId(id);
      if (value !== null && (!valid(value?.text) || blocked.has(id))) throw new Error(blocked.get(id) ?? "请填写人格正文");
      const next = new Map(records);
      if (value === null) next.delete(id); else next.set(id, { ...value });
      await mkdir(root, { recursive: true });
      const tmp = path + "." + randomUUID();
      try {
        await writeFile(tmp, JSON.stringify([...next]), { flag: "wx", mode: 0o600 });
        await rename(tmp, path);
        records = next;
      } finally { await rm(tmp, { force: true }); }
    },
    async assemble(_input: Presentation, context: AssemblyContext, next: () => Promise<Presentation>) {
      const value = active(context);
      const presentation = await next();
      const { session } = context;
      if (!session) return presentation;
      if (session.header.origin && session.header.origin !== "rewind") return presentation;
      if (presentation.sections.some(s => s.complete)) {
        blocked.set(session.id, "该会话由 complete 系统提示接管，宿主锁定了人格段");
        return presentation;
      }
      blocked.delete(session.id);
      if (!value) return presentation;
      // 保留原段名，宿主据此发出替换通知；仅更改人格，其他系统段和工具照常保留。
      const sections = presentation.sections.map(section => {
        if (section.name === PREFIX) return { name: PREFIX, order: section.order, text: value.text, interpolate: false };
        if (section.name === SUFFIX || section.name === OWN) return { name: section.name, order: section.order, text: "", interpolate: false };
        return section;
      });
      if (!sections.some(s => s.name === PREFIX)) sections.push({ name: PREFIX, order: 0, text: value.text, interpolate: false });
      return { ...presentation, sections };
    },
  };
}
