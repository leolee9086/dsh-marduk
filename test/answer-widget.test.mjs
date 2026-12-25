// test/answer-widget.test.mjs —— 一道题该用什么控件
//
// **这是"为角色卡生成合适的问卷界面"的证明。**
// 界面里写死 `[1,2,3,4,5]` 的时候,这件事只有拿眼睛看才发现得了;
// 抽成纯函数之后,一份角色卡的 47 个字段可以直接过一遍并断言。

import assert from "node:assert/strict";
import test from "node:test";

import { answerWidget } from "../src/answer-widget.js";
import { IPIP_OFFICIAL_ITEMS } from "../src/ipip-items.js";
import { dndItems } from "../src/questionnaire-dnd.js";

test("有 options → 下拉单选,而且直接拿选项文本当值", () => {
  const widget = answerWidget({ text: "阵营", options: ["守序善良", "中立善良"] });
  assert.equal(widget.kind, "choice");
  assert.deepEqual(widget.options, ["守序善良", "中立善良"]);
});

test("取值少 → 摆按钮(IPIP 的五级就是这种)", () => {
  const widget = answerWidget({ text: "杞人忧天", min: 1, max: 5 });
  assert.equal(widget.kind, "buttons");
  assert.deepEqual(widget.values, [1, 2, 3, 4, 5]);
});

test("取值多 → 数字输入框(DND 的属性 1~30 摆不下按钮)", () => {
  const widget = answerWidget({ text: "力量", min: 1, max: 30 });
  assert.equal(widget.kind, "number");
  assert.equal(widget.min, 1);
  assert.equal(widget.max, 30);
});

test("负数的区间也一样", () => {
  assert.equal(answerWidget({ text: "技能", min: -5, max: 20 }).kind, "number");
  // -5~5 是 11 个取值,超过按钮上限
  assert.equal(answerWidget({ text: "调整值", min: -5, max: 5 }).kind, "number");
  assert.equal(answerWidget({ text: "小调整值", min: -2, max: 3 }).kind, "buttons");
});

test("多行文字:条目说是多行,就给多行框", () => {
  assert.equal(answerWidget({ text: "描述", multiline: true }).kind, "multiline");
});

test("多行文字:没说就是单行 —— 「名字」不该长成一段话", () => {
  assert.equal(answerWidget({ text: "名字" }).kind, "text");
});

test("分类之间是有先后的:能选就不该让人手打", () => {
  assert.equal(answerWidget({ text: "阵营", options: ["守序善良"], multiline: true }).kind, "choice");
});

test("数值优先于多行:取值范围是数据知道的,而行数不是", () => {
  assert.equal(answerWidget({ text: "力量", min: 1, max: 30, multiline: true }).kind, "number");
});

test("不认 lines 这种「要几行」的声明 —— 条目不知道答案会有多长", () => {
  const widget = answerWidget({ text: "描述", lines: 8 });
  assert.equal(widget.kind, "text");
  assert.equal(widget.lines, undefined);
});

test("什么都没有 → 文本", () => {
  assert.equal(answerWidget({ text: "角色名" }).kind, "text");
});

test("**边界要卡准**:跨度 9 摆按钮,10 就给输入框", () => {
  assert.equal(answerWidget({ min: 1, max: 10 }).kind, "buttons", "1~10 是 10 个值,还摆得下");
  assert.equal(answerWidget({ min: 1, max: 11 }).kind, "number", "1~11 是 11 个值,超了");
});

test("只有一边有界时按另一边兜底,不崩", () => {
  // min 和 max 都给同一个数 → 只有一个取值 → 一个按钮。
  assert.equal(answerWidget({ min: 3 }).kind, "buttons");
  assert.deepEqual(answerWidget({ min: 3 }).values, [3]);
});

test("坏数据不崩:min/max 不是数时退回输入框", () => {
  assert.equal(answerWidget({ min: "一", max: "五" }).kind, "number");
  assert.equal(answerWidget({ min: 10, max: 1 }).kind, "number", "上下界反了也不崩");
});

// ---- 两份真问卷的整体核对 ----

test("**IPIP 的 120 题全部渲染成五级按钮**——不能因为加了通用性就把原有的弄丢", () => {
  assert.equal(IPIP_OFFICIAL_ITEMS.length, 120);
  const kinds = new Set(IPIP_OFFICIAL_ITEMS.map((item) => answerWidget(item).kind));
  assert.deepEqual([...kinds], ["buttons"], "IPIP 全部是五级按钮");
  for (const item of IPIP_OFFICIAL_ITEMS) {
    assert.deepEqual(answerWidget(item).values, [1, 2, 3, 4, 5]);
  }
});

test("**DND 角色卡长出三种形态**——阵营下拉、属性数字框、姓名文本框", () => {
  const items = dndItems({ locale: "zh-CN" });
  const byKind = { choice: [], buttons: [], number: [], text: [] };
  for (const item of items) byKind[answerWidget(item).kind].push(item.text);

  assert.ok(byKind.choice.length > 0, "要有下拉:阵营");
  assert.ok(byKind.choice.includes("阵营"), "阵营必须是下拉");
  assert.ok(byKind.number.length > 0, "要有数字框:1~30 的属性");
  assert.ok(byKind.number.includes("力量"), "力量必须是数字框");
  assert.ok(byKind.text.length > 0, "要有文本框:角色名");
  assert.ok(byKind.text.includes("角色名"), "角色名必须是文本框");

  // 关键的一条:**凡是按钮,都必须自己声明过一个小的取值范围**。
  // 按钮本身不是问题(熟练加值 2~6 摆按钮天经地义),问题是不声明就摆——
  // 那正是当初把 `[1,2,3,4,5]` 写死的老路:界面在猜,而猜出来的东西
  // 碰上阵营和 1~30 的力量就整个塌掉。
  for (const text of byKind.buttons) {
    const item = items.find((entry) => entry.text === text);
    assert.ok(item.min !== undefined && item.max !== undefined,
      `「${text}」被渲染成按钮,但它没声明取值范围——那就是界面在猜`);
    assert.ok(item.max - item.min <= 9,
      `「${text}」的取值跨了 ${item.max - item.min},不该摆按钮`);
  }
});
