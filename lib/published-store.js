import { mkdirSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// 只保存已发布版本。不能让重启把待确认的大改当作“首次装载”。
// 已撤回标记与正文一起保存，防止重启后在来源恢复前重新启用已撤回的人格。
export async function publishedStore(root) {
  const path = join(root, ".marduk-published.json");
  let records = new Map();
  try {
    const values = JSON.parse(await readFile(path, "utf8"));
    if (!Array.isArray(values) || values.some(row => !Array.isArray(row) || typeof row[0] !== "string"
      || typeof row[1]?.text !== "string" || !Number.isSafeInteger(row[1]?.at))) {
      throw new Error("人格发布记录格式错误，请修复后重新加载");
    }
    records = new Map(values);
  } catch (error) { if (error.code !== "ENOENT") throw error; }
  return {
    get(key) { return records.get(key); },
    // 系统提示回调为同步接口，仅在版本真正改变时原子替换文件，普通请求不读写磁盘。
    put(key, text, at, withdrawn = false) {
      const next = new Map(records).set(key, { text, at, withdrawn });
      mkdirSync(root, { recursive: true });
      const temp = path + "." + randomUUID();
      try {
        writeFileSync(temp, JSON.stringify([...next]), { flag: "wx", mode: 0o600 });
        renameSync(temp, path);
        records = next;
      } finally { rmSync(temp, { force: true }); }
    },
  };
}
