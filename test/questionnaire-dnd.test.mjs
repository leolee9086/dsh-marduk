// test/questionnaire-dnd.test.mjs —— DND 角色卡当问卷用
//
// 它是"适配器范式"的证据:一份跟心理量表毫无关系的东西,照样有自己的
// 字段、自己的校验、自己的题目清单,走的是和 IPIP 完全相同的口子。

import assert from "node:assert/strict";
import test from "node:test";

import { DND_NAME, createDndAdapter, dndItems, dndValidate, readSheet } from "../src/questionnaire-dnd.js";

test("空白卡的字段**不带值**——那正是「还没填」的样子", () => {
  const items = dndItems({ locale: "zh-CN" });
  assert.ok(items.length > 30, "一张完整角色卡该有几十个字段");
  assert.equal(items.some((item) => "score" in item), false, "空白卡不该有已填的值");
  assert.equal(items.some((item) => "q" in item), false, "不该有题号——题目就是题干");
});

test("**三种输入形态都长出来了**——不然界面写死五级按钮就渲染不出来", () => {
  const items = dndItems({ locale: "zh-CN" });
  const choices = items.filter((item) => Array.isArray(item.options));
  const numbers = items.filter((item) => !Array.isArray(item.options) && item.max !== undefined);
  const text = items.filter((item) => !Array.isArray(item.options) && item.max === undefined);
  assert.ok(choices.length > 0, "要有选择题(阵营)");
  assert.ok(numbers.length > 0, "要有数值题(属性 3~18)");
  assert.ok(text.length > 0, "要有文本题(角色名)");
  // 数值题的跨度要真的超过五级——否则证明不了"界面不假设五级"
  assert.ok(numbers.some((item) => item.max - item.min > 9), "属性这种 1~30 的跨度必须存在");
});

test("语言必填,不支持就抛——题目文本就是身份", () => {
  assert.throws(() => dndItems({}), /必须说明要哪种语言/);
  assert.throws(() => dndItems({ locale: "en" }), /只有中文卡/);
});

test("改一份拿到的字段不会影响模块里那份", () => {
  const first = dndItems({ locale: "zh-CN" });
  first[0].text = "改过了";
  assert.notEqual(dndItems({ locale: "zh-CN" })[0].text, "改过了");
});

// ---- 导入 ----

test("读一份经典角色卡:字段填上值,没写的**照样在**只是没值", () => {
  const { answers, problems } = readSheet("角色名: 塔洛斯\n力量: 16\n");
  assert.deepEqual(problems, []);
  const byText = new Map(answers.map((item) => [item.text, item]));
  assert.equal(byText.get("角色名").score, "塔洛斯");
  assert.equal(byText.get("力量").score, 16, "数值字段要转成数,不是字符串");
  assert.equal("score" in byText.get("敏捷"), false, "没写的字段照样在,只是没值");
  assert.equal(answers.length, dndItems({ locale: "zh-CN" }).length, "字段表多长就是多长");
});

test("**认不出的字段必须报错**——静默丢掉的话,一张卡会悄悄变成另一张卡", () => {
  const { problems } = readSheet("角色名: 谁\n运气值: 99\n");
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /不是这张卡上的字段/);
});

test("重复字段、空值、没有冒号的行都报出来", () => {
  assert.match(readSheet("力量: 16\n力量: 17\n").problems[0].message, /出现了两次/);
  assert.match(readSheet("角色名:\n").problems[0].message, /是空的/);
  assert.match(readSheet("角色名 塔洛斯\n").problems[0].message, /应该是「字段名: 值」/);
});

test("选项字段的值不在选项里 → 报错并列出可选值", () => {
  const { problems } = readSheet("阵营: 非常善良\n");
  assert.match(problems[0].message, /可选:/);
});

test("数值越界 → 报错并说明范围", () => {
  assert.match(readSheet("力量: 99\n").problems[0].message, /范围 1~30/);
  assert.match(readSheet("力量: 很强\n").problems[0].message, /要一个数/);
});

test("注释和空行不算字段", () => {
  const { problems } = readSheet("# 这是注释\n\n角色名: 塔洛斯\n");
  assert.deepEqual(problems, []);
});

// ---- 校验 ----

test("填了一半的卡**合法**——没填完是「没完成」,不是「不合法」", () => {
  /** 按字段自己的形态给一个合法值——不然测的就不是"没填完",而是"填错了"。 */
  const sampleValue = (item) => {
    if (Array.isArray(item.options)) return item.options[0];
    if (item.max !== undefined) return item.min ?? 0;
    return "示例文本";
  };
  const half = dndItems({ locale: "zh-CN" }).map((item, index) =>
    (index % 2 === 0 ? { ...item, score: sampleValue(item) } : item));
  assert.deepEqual(dndValidate(half), []);
});

test("校验只查这份卡自己的规矩:认得出的字段、值对得上填法", () => {
  assert.match(dndValidate([{ text: "运气值", score: 99 }])[0].message, /不是这张卡上的字段/);
  assert.match(dndValidate([{ text: "阵营", score: "非常善良" }])[0].message, /只能是/);
  assert.match(dndValidate([{ text: "力量", score: 99 }])[0].message, /范围 1~30/);
  assert.match(dndValidate([{ text: "力量", score: "很强" }])[0].message, /要一个数/);
  assert.deepEqual(dndValidate([{ text: "角色名", score: "塔洛斯" }]), []);
});

test("适配器能被注册表接受", () => {
  const adapter = createDndAdapter();
  assert.equal(adapter.name, DND_NAME);
  assert.equal(typeof adapter.validate, "function");
  assert.equal(typeof adapter.items, "function");
});
