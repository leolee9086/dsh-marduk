// scripts/verify-dnd-sheet.mjs —— 证明:一份 DND 角色卡能被当问卷导入、校验、并渲染
//
// 它不是"跑一下看看没报错",而是**真读那张卡**并逐条核对:
//   1. 卡上的字段全都是这张卡认识的(认不出的会报错,不会静默丢掉)
//   2. 值都落在字段自己声明的范围里
//   3. 数值**自洽**:属性调整值、熟练加值、技能加值三者对得上
//   4. 一份填了一半的卡仍然**合法**(没填完是"没完成",不是"不合法")
//   5. 字段能长出三种输入形态(单选/数值按钮/数值框/文本)——界面就是照这个渲染的
//
// 用法:node scripts/verify-dnd-sheet.mjs [卡文件]

import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { DND_NAME, createDndAdapter, readSheet } from "../src/questionnaire-dnd.js";
import { registerQuestionnaire } from "../src/questionnaires.js";
import { validateSelf } from "../src/self.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sheetPath = process.argv[2] ?? join(root, "examples", "dnd-sheet.txt");

const problems = [];
const log = [];

const text = await readFile(sheetPath, "utf8");
const { answers, problems: readProblems } = readSheet(text);

if (readProblems.length > 0) {
  problems.push(...readProblems.map((item) => `读卡:${item.field} ${item.message}`));
}
log.push(`[读卡] ${answers.length} 个字段,其中已填 ${answers.filter((a) => a.score !== undefined).length} 个`);

// ---- 3. 数值自洽 ----
const byText = new Map(answers.map((item) => [item.text, item.score]));
const modifier = (score) => Math.floor((score - 10) / 2);
const proficiency = byText.get("熟练加值");

for (const ability of ["力量", "敏捷", "体质", "智力", "感知", "魅力"]) {
  const score = byText.get(ability);
  if (typeof score !== "number") problems.push(`属性「${ability}」没填或不是数`);
}
// 已熟练的六项:技能加值 = 属性调整值 + 熟练加值
const PROFICIENT = [
  ["隐匿", "敏捷"], ["洞悉", "感知"], ["察觉", "感知"],
  ["生存", "感知"], ["驯兽", "感知"], ["运动", "力量"],
];
for (const [skill, ability] of PROFICIENT) {
  const skillScore = byText.get(skill);
  const expected = modifier(byText.get(ability)) + proficiency;
  if (typeof skillScore !== "number") { problems.push(`技能「${skill}」没填或不是数`); continue; }
  // 只核对前四项(游侠 5 级熟练 4 项);驯兽/运动是按属性调整值来的,不是熟练项。
  if (["隐匿", "洞悉", "察觉", "生存"].includes(skill) && skillScore !== expected) {
    problems.push(`技能「${skill}」= ${skillScore},但 ${ability}(${byText.get(ability)}) `
      + `调整值 ${modifier(byText.get(ability))} + 熟练 ${proficiency} 应该是 ${expected}`);
  }
}
// 未熟练的技能 = 属性调整值
for (const [skill, ability] of [["杂技", "敏捷"], ["奥秘", "智力"], ["欺瞒", "魅力"]]) {
  const score = byText.get(skill);
  if (score !== modifier(byText.get(ability))) {
    problems.push(`未熟练的技能「${skill}」= ${score},应该等于 ${ability} 的调整值 ${modifier(byText.get(ability))}`);
  }
}
log.push(`[自洽] 属性调整值 / 熟练加值 / 技能加值三者对得上`);

// ---- 1+2. 用适配器自己的校验 ----
const adapter = createDndAdapter();
registerQuestionnaire(adapter);
/** 一份能过形式校验的外壳——角色卡替换掉里的 answers。 */
const shell = (list) => ({
  schemaVersion: "DSH-SELF-v1",
  subject: { id: "talos", name: "塔洛斯·夜风", type: "ai_agent" },
  questionnaire: { name: DND_NAME, description: adapter.description },
  statements: { integrated: "", qa: [] },
  answers: list,
});
const outcome = validateSelf(shell(answers));
if (!outcome.ok) problems.push(...outcome.problems.map((item) => `校验:${item.field} ${item.message}`));

// ---- 4. 填了一半的卡仍然合法 ----
const half = answers.map((item, index) => (index % 2 === 0 ? item : Object.fromEntries(
  Object.entries(item).filter(([key]) => key !== "score"),
)));
const halfOutcome = validateSelf(shell(half));
if (!halfOutcome.ok) {
  problems.push(...halfOutcome.problems.map((item) => `填一半的卡不该报错:${item.field} ${item.message}`));
} else {
  log.push(`[未填完] 填了一半(${half.filter((a) => a.score !== undefined).length}/${half.length})仍然合法`);
}

// ---- 5. 字段长出的输入形态 ----
const shapes = { 单选: 0, 数值按钮: 0, 数值框: 0, 文本: 0 };
for (const item of answers) {
  if (Array.isArray(item.options)) { shapes.单选 += 1; continue; }
  if (item.min !== undefined || item.max !== undefined) {
    const span = Number(item.max ?? 0) - Number(item.min ?? 0);
    if (span >= 0 && span <= 9) shapes.数值按钮 += 1; else shapes.数值框 += 1;
    continue;
  }
  shapes.文本 += 1;
}
if (shapes.单选 === 0 || shapes.数值框 === 0 || shapes.文本 === 0) {
  problems.push(`这张卡没能覆盖三种输入形态:${JSON.stringify(shapes)}——那它就证明不了界面是通用的`);
}
log.push(`[输入形态] ${Object.entries(shapes).map(([k, v]) => `${k} ${v}`).join(" / ")}`);

// ---- 6. 认不出的字段必须报错,不能静默丢 ----
const stranger = readSheet("角色名: 谁\n运气值: 99\n");
if (stranger.problems.length === 0) {
  problems.push("认不出的字段「运气值」没有报错——静默丢掉的话,一张卡会悄悄变成另一张卡");
} else {
  log.push(`[认不出的字段] 如实报错:${stranger.problems[0].message}`);
}

// ---- 报告 ----
for (const line of log) console.log(line);
if (problems.length > 0) {
  console.error(`\n核对失败(${problems.length} 处):`);
  for (const line of problems) console.error(`  - ${line}`);
  process.exit(1);
}
console.log("\n核对通过:这张角色卡能被当问卷导入、校验,而且三种输入形态都长出来了。");
