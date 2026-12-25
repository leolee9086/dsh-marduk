import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
const PREFIX = "deployment:persona-prefix";
const SUFFIX = "deployment:persona-suffix";
const OWN = "marduk:persona";
const valid = (s) => typeof s === "string" && s.trim().length > 0;
function checkId(id) {
  if (!valid(id)) throw new Error("\u9700\u8981\u660E\u786E\u7684\u4F1A\u8BDD ID");
}
export async function sessionPersonas(root) {
  const path = join(root, ".marduk-overrides.json");
  let records = /* @__PURE__ */ new Map();
  try {
    const rows = JSON.parse(await readFile(path, "utf8"));
    if (!Array.isArray(rows)) throw new Error("\u4F1A\u8BDD\u4EBA\u683C\u8BB0\u5F55\u683C\u5F0F\u9519\u8BEF");
    for (const row of rows) {
      if (!Array.isArray(row) || !valid(row[0]) || !valid(row[1]?.text)) throw new Error("\u4F1A\u8BDD\u4EBA\u683C\u5185\u5BB9\u65E0\u6548");
      records.set(row[0], { text: row[1].text, source: row[1].source });
    }
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  const blocked = /* @__PURE__ */ new Map();
  const turns = /* @__PURE__ */ new WeakMap();
  function active({ session, signal }) {
    if (!session || session.header.origin && session.header.origin !== "rewind") return null;
    if (!signal) return records.get(session.id) ?? null;
    let turn = turns.get(signal);
    if (!turn) {
      turn = /* @__PURE__ */ new Map();
      turns.set(signal, turn);
    }
    if (!turn.has(session.id)) turn.set(session.id, records.get(session.id) ?? null);
    return turn.get(session.id);
  }
  return {
    active,
    state(id) {
      checkId(id);
      return { override: records.get(id) ?? null, reason: blocked.get(id) };
    },
    async set(id, value) {
      checkId(id);
      if (value !== null && (!valid(value?.text) || blocked.has(id))) throw new Error(blocked.get(id) ?? "\u8BF7\u586B\u5199\u4EBA\u683C\u6B63\u6587");
      const next = new Map(records);
      if (value === null) next.delete(id);
      else next.set(id, { ...value });
      await mkdir(root, { recursive: true });
      const tmp = path + "." + randomUUID();
      try {
        await writeFile(tmp, JSON.stringify([...next]), { flag: "wx", mode: 384 });
        await rename(tmp, path);
        records = next;
      } finally {
        await rm(tmp, { force: true });
      }
    },
    async assemble(_input, context, next) {
      const value = active(context);
      const presentation = await next();
      const { session } = context;
      if (!session) return presentation;
      if (session.header.origin && session.header.origin !== "rewind") return presentation;
      if (presentation.sections.some((s) => s.complete)) {
        blocked.set(session.id, "\u8BE5\u4F1A\u8BDD\u7531 complete \u7CFB\u7EDF\u63D0\u793A\u63A5\u7BA1\uFF0C\u5BBF\u4E3B\u9501\u5B9A\u4E86\u4EBA\u683C\u6BB5");
        return presentation;
      }
      blocked.delete(session.id);
      if (!value) return presentation;
      const sections = presentation.sections.map((section) => {
        if (section.name === PREFIX) return { name: PREFIX, order: section.order, text: value.text, interpolate: false };
        if (section.name === SUFFIX || section.name === OWN) return { name: section.name, order: section.order, text: "", interpolate: false };
        return section;
      });
      if (!sections.some((s) => s.name === PREFIX)) sections.push({ name: PREFIX, order: 0, text: value.text, interpolate: false });
      return { ...presentation, sections };
    }
  };
}
