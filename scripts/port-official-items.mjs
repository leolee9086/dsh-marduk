// scripts/port-official-items.mjs —— 从 IPIP 官方题目页生成 120 题
//
// **不手抄。** 手抄 120 条属性一定会错,而且错了看不出来。
//
// 输入是官方页面的纯文本(用 pwsh 取下来、剥掉标签之后的样子):
//   https://ipip.ori.org/30FacetNEO-PI-RItems.htm
//   Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model
//   with a 120-item public domain inventory: Development of the IPIP-NEO-120.
//
// 页面结构:
//   N1: ANXIETY(Alpha = .78)
//   + keyed
//   Worry about things.
//   ...
//   - keyed
//   Am not easily annoyed.
//
// 生成之前**自带结构核对**:120 题 / 每维 24 / 每子维度 4 /
// 逐子维度正反向组成要和 `IPIP_KEYING_BY_FACET` 完全一致 / 反向合计 55。
// 任何一条对不上就不生成——宁可没有,不要一份错的数据。
//
// 用法:
//   node scripts/port-official-items.mjs <官方页面纯文本> [输出路径]
// 例:
//   node scripts/port-official-items.mjs D:\dev\dsh-seraph\ipip-official-items.txt

import { readFile, writeFile } from "node:fs/promises";
import { IPIP_DOMAINS, IPIP_FACETS, IPIP_KEYING_BY_FACET, buildFacetKey } from "../src/questionnaires.js";

const [, , sourcePath, outPath = "src/ipip-items.js"] = process.argv;
if (!sourcePath) {
  console.error("用法:node scripts/port-official-items.mjs <官方页面纯文本> [输出路径]");
  process.exit(1);
}

const lines = (await readFile(sourcePath, "utf8")).split(/\r?\n/).map((line) => line.trim());

/** 子维度标题行:`N1: ANXIETY(Alpha = .78)` 或 `N2: ANGER (.87)`。 */
const FACET_HEADER = /^([A-Z])([1-6]):\s/;

const items = [];
const problems = [];
let domain = null;
let facet = null;
let keyed = null;

for (const [index, line] of lines.entries()) {
  if (line === "") continue;

  const header = FACET_HEADER.exec(line);
  if (header !== null) {
    domain = header[1];
    facet = Number(header[2]);
    keyed = null;
    continue;
  }
  if (line === "+ keyed") { keyed = "plus"; continue; }
  if (line === "- keyed") { keyed = "minus"; continue; }

  // 还没进入任何子维度时,前面是标题、后面是引用——都不是题目。
  if (domain === null) continue;
  // 引用那一行以作者名开头,而且出现在最后一个子维度之后。
  if (/^Johnson, J\. A\./.test(line) || /^Alphas based on/.test(line) || /^Return to/.test(line)) {
    domain = null;
    continue;
  }
  if (keyed === null) {
    problems.push(`第 ${index + 1} 行有题目但前面没有 "+ keyed" / "- keyed":${line}`);
    continue;
  }
  items.push({ text: line, domain, facet, keyed });
}

// ---- 结构核对:对不上就不生成 ----
if (items.length !== 120) problems.push(`题目总数 ${items.length},应为 120`);

const domainCount = {};
const facetKeyed = {};
for (const item of items) {
  domainCount[item.domain] = (domainCount[item.domain] ?? 0) + 1;
  const short = `${item.domain}${item.facet}`;
  facetKeyed[short] = facetKeyed[short] ?? { plus: 0, minus: 0 };
  facetKeyed[short][item.keyed] += 1;
}
for (const domain of IPIP_DOMAINS) {
  const count = domainCount[domain] ?? 0;
  if (count !== 24) problems.push(`维度 ${domain} 有 ${count} 题,应为 24`);
}
for (const domain of IPIP_DOMAINS) {
  for (const facet of IPIP_FACETS) {
    const short = `${domain}${facet}`;
    const actual = facetKeyed[short];
    const expected = IPIP_KEYING_BY_FACET[short];
    if (actual === undefined) { problems.push(`子维度 ${short} 一题都没有`); continue; }
    const total = actual.plus + actual.minus;
    if (total !== 4) problems.push(`子维度 ${short} 有 ${total} 题,应为 4`);
    if (expected !== undefined && (actual.plus !== expected[0] || actual.minus !== expected[1])) {
      problems.push(`子维度 ${short} 的正反向组成是 ${actual.plus}/${actual.minus},`
        + `官方表是 ${expected[0]}/${expected[1]}`);
    }
  }
}
const reverse = items.filter((item) => item.keyed === "minus").length;
if (reverse !== 55) problems.push(`反向题 ${reverse} 道,应为 55`);

const texts = new Set(items.map((item) => item.text));
if (texts.size !== items.length) problems.push("有重复题干——题干是条目的身份,不能重复");

if (problems.length > 0) {
  console.error("生成中止(结构核对没过):");
  for (const line of problems) console.error(`  - ${line}`);
  process.exit(1);
}

const body = [
  "// lib/ipip-items.js —— IPIP-NEO-120 的 120 道题(**生成产物,不要手改**)",
  "//",
  "// 由 scripts/port-official-items.mjs 从 IPIP 官方题目页生成:",
  "//   https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
  "//   Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model",
  "//   with a 120-item public domain inventory: Development of the IPIP-NEO-120.",
  "// 改源头再跑脚本;手改会在下次生成时被覆盖。",
  "//",
  "// 用途只有一个:**新建一份空白问卷时把题干和属性抄进条目**(授权)。",
  "// 已存作答的校验和计分**从不**查这里——那是「数据自描述」的意义所在。",
  "//",
  "// ⚠️ 每条都带 `min`/`max`:那是**这道题怎么填**的说明,是条目的属性,不是界面的常识。",
  "// 不带的话界面只能猜,而「猜」就是当初把五级按钮写死的老路——",
  "// DND 角色卡的阵营、3~18 的力量,那样都渲染不出来。",
  "// 语言:这套是官方英文原文。题目文本就是条目的身份,所以中文版是**另一套条目**;",
  "// 要中文题目就在适配器的 items() 里按 locale 另给一份,不要混着存。",
  "",
  "export const IPIP_OFFICIAL_ITEMS = [",
  ...items.map((item) =>
    `  { text: ${JSON.stringify(item.text)}, domain: "${item.domain}", `
    + `facet: ${item.facet}, keyed: "${item.keyed}", min: 1, max: 5 },`),
  "];",
  "",
].join("\n");

await writeFile(outPath, body, "utf8");
console.log(`生成 ${items.length} 题 → ${outPath}`);
console.log(`  维度 ${IPIP_DOMAINS.map((d) => `${d}=${domainCount[d]}`).join(" ")};`
  + ` 反向 ${reverse} 题;逐子维度组成与官方表一致`);
console.log(`  例:${buildFacetKey("N", 1)} 第一条 = ${JSON.stringify(items[0].text)}`);
