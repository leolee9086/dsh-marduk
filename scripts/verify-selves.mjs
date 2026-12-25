// scripts/verify-selves.mjs —— 拿真实的 selves 根目录跑一遍装载,把结果打出来。
//
// 用途:写完/改完 self.yaml 之后当场验证。它不做任何修改,只看。
//   node scripts/verify-selves.mjs [root]
//
// root 缺省是 <DSH_HOME>/.selves。

import { readFile, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import yaml from "js-yaml";

import { loadSelves } from "../src/selves.js";

const root = process.argv[2] ?? join(process.env.DSH_HOME ?? join(homedir(), ".dsh"), ".selves");
const result = await loadSelves({
  root,
  readFile,
  readdir,
  parseYaml: (text) => yaml.load(text),
});

console.log(`root: ${result.root}`);
console.log(`selves: ${[...result.selves.keys()].join(", ") || "(无)"}`);
console.log("byPreset:");
for (const [preset, binding] of result.byPreset) {
  const filter = binding.filter === undefined ? "全相" : JSON.stringify(binding.filter);
  console.log(`  ${preset} -> ${binding.selfId}  ${filter}`);
}

console.log(`problems (${result.problems.length}) —— 这些 self 整个没装进来:`);
for (const item of result.problems) console.log(`  - ${item.selfId ?? "(根目录)"} ${item.field}: ${item.message}`);
console.log(`rejected (${result.rejected.length}) —— 身份在,只是这几条绑定不生效:`);
for (const item of result.rejected) console.log(`  - ${item.selfId ?? "(根目录)"} ${item.field}: ${item.message}`);

for (const [id, self] of result.selves) {
  console.log(`\n=== ${id} (${self.subject.name}) ===`);
  console.log(`  ${self.subject.type} / ${self.subject.role ?? "-"} @ ${self.subject.organization ?? "-"}`);
  console.log(`  traits ${Object.keys(self.personaBase.traits).length} 项, facets ${Object.keys(self.personaBase.facets).length} 项`);
  console.log(`  统合陈述 ${self.statements.integrated.length} 字`);
  const byPerspective = {};
  for (const item of self.statements.qa) (byPerspective[item.perspective] ??= []).push(item);
  console.log(`  问答对 ${self.statements.qa.length} 条:`);
  for (const [perspective, list] of Object.entries(byPerspective)) {
    const tags = [...new Set(list.map((item) => item.tag).filter(Boolean))];
    console.log(`    ${perspective}: ${list.length} 条  tags=[${tags.join(", ")}]`);
  }
  // 两个轴是不是真的交叉了:同一个 tag 底下有没有多个视角。
  const byTag = {};
  for (const item of self.statements.qa) (byTag[item.tag ?? "(无)"] ??= new Set()).add(item.perspective);
  const crossed = Object.entries(byTag).filter(([, set]) => set.size > 1);
  console.log(`  描述维度与视角交叉的 tag: ${crossed.length === 0 ? "(无)" : crossed.map(([tag, set]) => `${tag}=[${[...set].join(",")}]`).join("  ")}`);
}
