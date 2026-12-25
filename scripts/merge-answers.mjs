// scripts/merge-answers.mjs —— 把一份**自描述**的答案并进 self.yaml
//
// 一份 self.yaml 是**完整**的:主体、大五、描述、作答都在里面。
// s-forge 那边拆成 sample(原始)+ profile(算出来的)两个文件,这里合成一个。
//
// ## 答案条目是自描述的
//
//   { text, score, domain, facet, keyed }
//
// **没有题号。** 这是有意的:
//   - 题号是「位置」不是「身份」。`q: 3` 的完整含义是"那份列表里的第 3 项",
//     指向的动作发生在别处(题库文件 + 顺序约定),所以这条数据**不自足**。
//   - 它**不增加信息量**:条目真正携带的是题干 + 分值 + 属性;题号只是复述"这是第几个"。
//   - 最要命的是它会**悄悄错**:题库一变(增删/重排/换版本),`3` 就指向了别的东西,
//     而没有任何迹象——`3` 在两边都合法,分值也在范围内,文件照样装载,照样算出一个数。
//     崩溃你会知道,这个你不会。
//   - 属性直接写在条目上之后,**计分不再需要查任何表**:`domain` 定归属、`keyed` 定方向、
//     `score` 是分值。所以这份作答任何时候拿出来都能算出同一个结果——
//     哪怕以后题库变成动态生成的。
//
// 答案来源应该是 `dsh-seraph/scripts/make-self-answers.mjs` 的产物:
// 它负责把 s-forge 那种 `{q, text, score}` 的**旧样本**转成上面这个形状
// (题库在那一步出现,那是**授权**,不是解码;产物从此不依赖它)。
//
// ## 用法
//   node scripts/merge-answers.mjs <self.yaml 路径> <自描述答案.json 路径>
// 例:
//   node scripts/merge-answers.mjs "%USERPROFILE%\.dsh\.selves\zhi\self.yaml" ^
//     "D:\dev\dsh-marduk\answers-zhi.json"
//
// **可重跑**:文件里已有 questionnaire: / answers: 块时整块替换,不是跳过。

import { readFile, writeFile } from "node:fs/promises";

const [, , selfPath, answersPath] = process.argv;
if (!selfPath || !answersPath) {
  console.error("用法:node scripts/merge-answers.mjs <self.yaml> <自描述答案.json>");
  process.exit(1);
}

const selfText = await readFile(selfPath, "utf8");
const parsed = JSON.parse(await readFile(answersPath, "utf8"));
const raw = Array.isArray(parsed.answers) ? parsed.answers : [];

// 合并之前先核对来源,不能"看起来对了"就写进去。
// 这些核对**只依赖条目自己**,不查题库——所以在这里能过,在任何时候也能过。
const problems = [];
if (raw.length !== 120) problems.push(`答案文件里是 ${raw.length} 条,应为 120`);

const DOMAINS = ["O", "C", "E", "A", "N"];
const KEYED = ["plus", "minus"];
const domainCount = {};
const facetCount = {};
const textSeen = new Map();
let reverse = 0;

for (const [index, entry] of raw.entries()) {
  const where = `answers[${index}]`;
  if (entry === null || typeof entry !== "object") {
    problems.push(`${where} 不是对象`);
    continue;
  }
  // 题干是这条作答的**身份**——同一份问卷里两道题干相同的题就是同一道题。
  const itemText = typeof entry.text === "string" ? entry.text.trim() : "";
  if (itemText === "") {
    problems.push(`${where} 没有题干——答案必须能独立读懂`);
    continue;
  }
  const previous = textSeen.get(itemText);
  if (previous !== undefined) {
    problems.push(`题干重复(${previous} 和 ${where}):${JSON.stringify(itemText)}`);
    continue;
  }
  textSeen.set(itemText, where);

  const score = Number(entry.score);
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    problems.push(`${where} 的分值非法:${JSON.stringify(entry.score)}`);
    continue;
  }
  if (!DOMAINS.includes(entry.domain)) {
    problems.push(`${where}.domain 非法:${JSON.stringify(entry.domain)}`);
    continue;
  }
  if (!Number.isInteger(entry.facet) || entry.facet < 1 || entry.facet > 6) {
    problems.push(`${where}.facet 非法:${JSON.stringify(entry.facet)}`);
    continue;
  }
  if (!KEYED.includes(entry.keyed)) {
    problems.push(`${where}.keyed 非法:${JSON.stringify(entry.keyed)}`);
    continue;
  }

  domainCount[entry.domain] = (domainCount[entry.domain] ?? 0) + 1;
  const facetKey = `${entry.domain}${entry.facet}`;
  facetCount[facetKey] = (facetCount[facetKey] ?? 0) + 1;
  if (entry.keyed === "minus") reverse += 1;
}

if (problems.length === 0) {
  for (const domain of DOMAINS) {
    const count = domainCount[domain] ?? 0;
    if (count !== 24) problems.push(`维度 ${domain} 有 ${count} 题,应为 24`);
  }
  if (Object.keys(facetCount).length !== 30) problems.push(`子维度只有 ${Object.keys(facetCount).length} 个,应为 30`);
  for (const [key, count] of Object.entries(facetCount)) {
    if (count !== 4) problems.push(`子维度 ${key} 有 ${count} 题,应为 4`);
  }
  if (reverse !== 55) problems.push(`反向计分 ${reverse} 题,应为 55`);
}

if (problems.length > 0) {
  console.error("合并中止:");
  for (const line of problems) console.error(`  - ${line}`);
  process.exit(1);
}

const block = [
  "questionnaire:",
  "  # 读这份问卷的是 LLM(生成提示词、做收敛建议),不是写死的解析器。",
  "  # 所以「这是哪一份问卷、它问什么、怎么读」必须写在这里,不能藏在插件的常量里。",
  "  name: IPIP-NEO-120",
  "  description: |",
  "    五级 Likert 自评量表(1=非常不符合,2=不符合,3=不确定,4=符合,5=非常符合)。",
  "    120 题,测大五人格(OCEAN)的 5 个维度,每维度 6 个子维度、每子维度 4 题;",
  "    其中 55 题反向计分(1↔5、2↔4,3 不变)。",
  "    每条作答自带三个属性:domain 是 O/C/E/A/N 之一;facet 是 1~6;",
  "    keyed 是 plus(正向)或 minus(反向)。",
  "answers:",
  `  # ${raw.length} 条原始作答`,
  `  # 来源:${answersPath.split(/[\\/]/).pop()}`,
  "  # 每条自带题干和属性,所以**不存题号**——这份作答要能独立读懂、独立算分,",
  "  # 不能靠拿题号去某个题库里反查(题库一变,题号会悄悄指向别的东西)。",
  ...raw.map((entry) =>
    `  - { text: ${JSON.stringify(entry.text.trim())}, score: ${Number(entry.score)}, `
    + `domain: ${entry.domain}, facet: ${Number(entry.facet)}, keyed: ${entry.keyed} }`),
  "",
].join("\n");

// 先摘掉已有的 questionnaire: / answers: 块(从键行到下一个顶格非空行为止),再插新的。
// 顶格 = 第 0 列有非空白字符,也就是下一个顶层键。
const stripBlock = (text, key) => {
  const match = new RegExp(`^${key}:[ \\t]*\\r?\\n(?:[ \\t].*\\r?\\n|\\r?\\n)*`, "m").exec(text);
  return match === null ? text : text.slice(0, match.index) + text.slice(match.index + match[0].length);
};
const hadExisting = /^answers:/m.test(selfText);
const body = stripBlock(stripBlock(selfText, "questionnaire"), "answers");

// 插在 presets: 之前(没有 presets: 就追加到末尾)。
const anchor = body.indexOf("\npresets:");
const next = anchor < 0
  ? `${body.replace(/\s*$/, "")}\n\n${block}`
  : `${body.slice(0, anchor + 1)}${block}${body.slice(anchor + 1)}`;

await writeFile(selfPath, next, "utf8");
console.log(`${hadExisting ? "替换" : "并入"} ${raw.length} 条自描述答案 → ${selfPath}`);
console.log(`  维度 ${DOMAINS.map((d) => `${d}=${domainCount[d]}`).join(" ")};`
  + ` 子维度 ${Object.keys(facetCount).length} 个;反向 ${reverse} 题;无题号`);
