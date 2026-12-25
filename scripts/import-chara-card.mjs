// scripts/import-chara-card.mjs —— 把一张 SillyTavern 角色卡导入成一份 self
//
// 和 `import-dnd-sheet.mjs` 是一对:那张是纸面角色卡(文本),这张是社区角色卡
// (JSON 或 PNG,PNG 里的卡藏在 `tEXt` 块里、内容是 base64)。
//
// 走的是**和界面同一条** POST /marduk/self.json,所以核心校验一视同仁——
// 不是"脚本能塞进去就行"的后门。
//
// 用法:
//   node scripts/import-chara-card.mjs <卡文件> [selfId] [名字]
// 例:
//   node scripts/import-chara-card.mjs examples/card.png zhi-card "织"

import { readFile } from "node:fs/promises";

import { CHARA_NAME, cardFromPng, charaAnswers, createCharaAdapter, parseCard } from "../src/questionnaire-chara.js";
import { registerQuestionnaire } from "../src/questionnaires.js";

const cardPath = process.argv[2];
if (cardPath === undefined) {
  console.error("要给我一张卡:node scripts/import-chara-card.mjs <卡文件> [selfId] [名字]");
  process.exit(1);
}

const buffer = await readFile(cardPath);

// 认容器靠**文件本身的签名**,不靠扩展名:PNG 有固定的八字节签名,别的一律当 JSON。
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const raw = buffer.subarray(0, 8).equals(PNG_SIGNATURE)
  ? cardFromPng(buffer)
  : JSON.parse(buffer.toString("utf8"));

const card = parseCard(raw);
const answers = charaAnswers(card);

const adapter = createCharaAdapter();
registerQuestionnaire(adapter);

const problems = adapter.validate(answers);
if (problems.length > 0) {
  console.error("卡本身有问题,先修卡:");
  for (const item of problems) console.error(`  - ${item.field} ${item.message}`);
  process.exit(1);
}

const selfId = process.argv[3] ?? String(card.data.name ?? "").trim().toLowerCase().replace(/\s+/g, "-");
const displayName = process.argv[4] ?? String(card.data.name ?? "").trim();
const base = process.env.MARDUK_BASE ?? "http://127.0.0.1:3080/marduk";

const self = {
  schemaVersion: "DSH-SELF-v1",
  subject: { id: selfId, name: displayName, type: "ai_agent" },
  questionnaire: { name: CHARA_NAME, description: adapter.description, groups: adapter.groups },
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

console.log(`导入成功:${selfId}(${displayName})`);
console.log(`  规范:${card.version}   字段:${answers.length} 条`);
for (const item of answers) {
  const one = String(item.score).replace(/\s+/g, " ").slice(0, 40);
  console.log(`  ${item.text}:${one}${String(item.score).length > 40 ? " …" : ""}`);
}
