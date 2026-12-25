// scripts/import-dnd-sheet.mjs —— 把一张 DND 角色卡导入成一份 self
//
// 这就是"适配器能导入角色卡"那一步:读卡 → 适配器校验 → 落成一份 marduk 的 self。
//
// 走的是**和界面同一条** POST /marduk/self.json,所以核心校验一视同仁——
// 不是"脚本能塞进去就行"的后门。
//
// 用法:
//   node scripts/import-dnd-sheet.mjs <卡文件> [selfId] [名字]
// 例:
//   node scripts/import-dnd-sheet.mjs examples/dnd-sheet.txt talos "塔洛斯·夜风"

import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { DND_NAME, createDndAdapter, readSheet } from "../src/questionnaire-dnd.js";
import { registerQuestionnaire } from "../src/questionnaires.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sheetPath = process.argv[2] ?? join(root, "examples", "dnd-sheet.txt");
const selfId = process.argv[3] ?? "talos";
const displayName = process.argv[4] ?? "塔洛斯·夜风";
const base = process.env.MARDUK_BASE ?? "http://127.0.0.1:3080/marduk";

const adapter = createDndAdapter();
registerQuestionnaire(adapter);

const { answers, problems } = readSheet(await readFile(sheetPath, "utf8"));
if (problems.length > 0) {
  console.error("卡本身有问题,先修卡:");
  for (const item of problems) console.error(`  - ${item.field} ${item.message}`);
  process.exit(1);
}

const self = {
  schemaVersion: "DSH-SELF-v1",
  subject: { id: selfId, name: displayName, type: "ai_agent", role: "冒险者" },
  questionnaire: { name: DND_NAME, description: adapter.description, groups: adapter.groups },
  // 陈述先留空——**那正是双向收敛的活儿**:由问卷反向补出描述。
  statements: { integrated: "", qa: [] },
  answers,
};

const response = await fetch(`${base}/self.json`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ id: selfId, self }),
});
const outcome = await response.json();

if (!response.ok || outcome.ok !== true) {
  console.error(`保存失败(${response.status}):`);
  for (const item of outcome.problems ?? []) console.error(`  - ${item.field} ${item.message}`);
  if (outcome.error !== undefined) console.error(`  - ${outcome.error}`);
  process.exit(1);
}

const filled = answers.filter((item) => item.score !== undefined).length;
console.log(`导入成功:${selfId}(${displayName})`);
console.log(`  ${answers.length} 个字段,已填 ${filled} 个`);
console.log(`  问卷:${DND_NAME}`);
console.log(`  陈述留空——等双向收敛来补`);
