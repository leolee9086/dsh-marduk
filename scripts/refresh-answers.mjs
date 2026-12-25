// scripts/refresh-answers.mjs —— 把题目**新加的属性**补进已存的作答里
//
// 什么时候用:问卷的题目定义变了(比如 IPIP 的条目后来才加上 `min`/`max`)，
// 而已经存下来的作答里没有这些属性。
//
// **按题干对上**,不是按序号——题干是条目的身份(见 `数据必须自描述-序号不是身份.md`)。
//
// 两条底线:
//   1. **只补缺的,绝不覆盖已有属性**,更不碰 `score`——人填的值不是这道工序的事。
//   2. 对不上的作答**留着不动,并报出来**——不悄悄删,也不硬塞一个属性进去。
//
// 用法:
//   node scripts/refresh-answers.mjs <selfId> <问卷名> [locale]
// 例:
//   node scripts/refresh-answers.mjs zhi IPIP-NEO-120

import { questionnaireItems } from "../src/questionnaires.js";
import { createDndAdapter } from "../src/questionnaire-dnd.js";
import { registerQuestionnaire } from "../src/questionnaires.js";

const [, , selfId, name, locale = "zh-CN"] = process.argv;
if (!selfId || !name) {
  console.error("用法:node scripts/refresh-answers.mjs <selfId> <问卷名> [locale]");
  process.exit(1);
}

const base = process.env.MARDUK_BASE ?? "http://127.0.0.1:3080/marduk";

// DND 的适配器要现注册一份(它不是核心自带的)。IPIP 是自带的,不用管。
registerQuestionnaire(createDndAdapter());

const self = await (await fetch(`${base}/self.json?id=${encodeURIComponent(selfId)}`)).json();
if (self.error !== undefined) {
  console.error(`读不到 self:${self.error}`);
  process.exit(1);
}
if (self.questionnaire?.name !== name) {
  console.error(`这份 self 的问卷是 ${JSON.stringify(self.questionnaire?.name)},不是 ${JSON.stringify(name)}`);
  process.exit(1);
}

const items = await questionnaireItems(name, { questionnaire: self.questionnaire, locale });
if (items === undefined) {
  console.error(`${name} 没有注册题目清单,没法刷新`);
  process.exit(1);
}

const itemByText = new Map(items.map((item) => [item.text, item]));
const unmatched = [];
let touched = 0;

const answers = (self.answers ?? []).map((answer) => {
  const item = itemByText.get(answer.text);
  if (item === undefined) {
    unmatched.push(answer.text);
    return answer;
  }
  const added = {};
  for (const [key, value] of Object.entries(item)) {
    if (key === "text" || key === "score") continue;
    // 只补缺的。已经有了就不动——人可能手改过。
    if (key in answer) continue;
    added[key] = value;
  }
  if (Object.keys(added).length === 0) return answer;
  touched += 1;
  return { ...answer, ...added };
});

if (unmatched.length > 0) {
  console.error(`有 ${unmatched.length} 条作答在题目清单里找不到对应的题干,它们**没被动过**:`);
  for (const text of unmatched.slice(0, 5)) console.error(`  - ${text}`);
  process.exit(1);
}

if (touched === 0) {
  console.log("不用改:所有作答都已经带着题目现在的属性了。");
  process.exit(0);
}

const response = await fetch(`${base}/self.json`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ id: selfId, self: { ...self, answers } }),
});
const outcome = await response.json();
if (!response.ok || outcome.ok !== true) {
  console.error(`保存失败(${response.status}):`);
  for (const item of outcome.problems ?? []) console.error(`  - ${item.field} ${item.message}`);
  process.exit(1);
}
console.log(`刷新完成:${touched}/${answers.length} 条作答补上了题目新加的属性(按题干对上,没碰分值)。`);
