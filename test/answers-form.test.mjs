// test/answers-form.test.mjs —— 作答 ↔ 表单引擎之间那一层
//
// 这一层最容易出的两类错:
//   1. 字段名不够路径安全 —— IPIP 的英文题干每条都以句点结尾,直接拿来当 name 会被当路径
//   2. "没填"被写成 0 / null / 空串 —— 于是「未作答」变成了一个具体的值

import assert from "node:assert/strict";
import test from "node:test";

import { applyFormValues, fieldNameOf, toFormValues } from "../src/answers-form.js";
import { IPIP_OFFICIAL_ITEMS } from "../src/ipip-items.js";

/** 一条典型作答:题干 + 值 + 它自己的属性。 */
function answer(text, score, extra = {}) {
  return { text, score, domain: "N", facet: 1, keyed: "plus", ...extra };
}

test("字段名**不含句点**——引擎把 `.` 当路径分隔符", () => {
  // 这不是假设:`getBy` / `makePathArray` 就是把 name 当路径解析的。
  for (const item of IPIP_OFFICIAL_ITEMS) {
    assert.equal(fieldNameOf(item.text).includes("."), false,
      `「${item.text}」的字段名里还有句点`);
  }
  assert.equal(fieldNameOf("Worry about things.").includes("."), false);
});

// ---- 文本作答(角色卡、DND 卡)--------------------------------------------
//
// 上面那些都是"一条量表题 = 一个分数"。角色卡的作答是**整段文字**,
// 走的是同一条路,但一直没测过。

test("文本作答:值原样带过去", () => {
  const answers = [{ text: "描述", group: "人设", multiline: true, score: "一个旧书店店主。" }];
  const values = toFormValues(answers);
  assert.equal(values[fieldNameOf("描述")], "一个旧书店店主。");
  assert.equal(applyFormValues(answers, values)[0].score, "一个旧书店店主。");
});

test("文本作答:改完之后其它属性还在 —— 它们是界面渲染的依据", () => {
  const answers = [{ text: "描述", group: "人设", multiline: true, score: "旧" }];
  const back = applyFormValues(answers, { [fieldNameOf("描述")]: "新的一段。" });
  assert.deepEqual(back[0], { text: "描述", group: "人设", multiline: true, score: "新的一段。" });
});

test("文本作答:清空 = 整条没有 score,不是空串", () => {
  const answers = [{ text: "描述", group: "人设", score: "旧" }];
  const back = applyFormValues(answers, { [fieldNameOf("描述")]: "" });
  assert.equal("score" in back[0], false);
  assert.equal(back[0].text, "描述");
});

test("一份 self 里混着文本和数字作答,各归各的", () => {
  const answers = [
    { text: "描述", group: "人设", score: "一段话" },
    { text: "力量", group: "属性", min: 1, max: 30, score: 12 },
  ];
  const values = { [fieldNameOf("描述")]: "改过的一段话", [fieldNameOf("力量")]: 15 };
  const back = applyFormValues(answers, values);
  assert.equal(back[0].score, "改过的一段话");
  assert.equal(back[1].score, 15);
  assert.equal(back[1].min, 1);
});

test("字段名**是单射**——不同题干不会撞名", () => {
  const names = new Set(IPIP_OFFICIAL_ITEMS.map((item) => fieldNameOf(item.text)));
  assert.equal(names.size, IPIP_OFFICIAL_ITEMS.length, "120 条题目应当得到 120 个不同的字段名");
});

test("同一个题干永远得到同一个字段名(稳定)", () => {
  assert.equal(fieldNameOf("杞人忧天"), fieldNameOf("杞人忧天"));
  assert.notEqual(fieldNameOf("杞人忧天"), fieldNameOf("杞人忧地"));
});

test("**没填的题不进表单初始值**——它在表单里就是「还没填」", () => {
  const values = toFormValues([
    answer("杞人忧天", 3),
    { text: "担心将来", domain: "N", facet: 1, keyed: "plus" },
  ]);
  assert.deepEqual(Object.keys(values), [fieldNameOf("杞人忧天")]);
  assert.equal(values[fieldNameOf("担心将来")], undefined);
});

test("表单调回作答:值写进去,**其它属性原样保留**", () => {
  const before = [answer("杞人忧天", 3)];
  const after = applyFormValues(before, { [fieldNameOf("杞人忧天")]: 5 });
  assert.equal(after[0].score, 5);
  assert.equal(after[0].domain, "N");
  assert.equal(after[0].facet, 1);
  assert.equal(after[0].keyed, "plus");
  assert.equal(after[0].text, "杞人忧天");
});

test("清空 → **整个 score 键消失**,不是 0、不是 null", () => {
  for (const cleared of [undefined, null, ""]) {
    const after = applyFormValues([answer("杞人忧天", 3)], { [fieldNameOf("杞人忧天")]: cleared });
    assert.equal("score" in after[0], false, `清成 ${JSON.stringify(cleared)} 之后不该还留着 score`);
    assert.equal(after[0].text, "杞人忧天", "清空值不该把题目也清掉");
  }
});

test("本来就填成 0 的值**不算空**(0 是一个值,不是「没填」)", () => {
  // DND 的「临时生命」下限是 0;技能调整值可以是负数。把它们当成空就错了。
  const after = applyFormValues([{ text: "临时生命", min: 0, max: 999 }], { [fieldNameOf("临时生命")]: 0 });
  assert.equal(after[0].score, 0);
});

test("字符串和布尔值照原样过(核心允许它们)", () => {
  const answers = [{ text: "阵营", options: ["中立善良"] }, { text: "是否熟练" }];
  const after = applyFormValues(answers, {
    [fieldNameOf("阵营")]: "中立善良",
    [fieldNameOf("是否熟练")]: true,
  });
  assert.equal(after[0].score, "中立善良");
  assert.equal(after[1].score, true);
});

test("往返一趟不变形", () => {
  const before = [answer("杞人忧天", 3), { text: "担心将来", domain: "N", facet: 1, keyed: "plus" }];
  const after = applyFormValues(before, toFormValues(before));
  assert.deepEqual(after, before);
});

test("空数组、缺省参数都不炸", () => {
  assert.deepEqual(toFormValues([]), {});
  assert.deepEqual(applyFormValues([], {}), []);
  assert.deepEqual(applyFormValues(undefined, undefined), []);
  assert.deepEqual(toFormValues(undefined), {});
});
