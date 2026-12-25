// test/persona-prompt.test.mjs —— self → 提示词
//
// 这一层的要点:
//   ① 极值阈值只放**显著**的进来,高分低分都算特征
//   ② 没有测量数据的 self(DND 角色卡那种)**不写那两节**,而不是编内容
//   ③ 问答对要进提示词(哥:问答对是提示词的补充),按视角分组、组内保持原序
//   ④ 视角标签来自 schema,不写死在代码里

import assert from "node:assert/strict";
import test from "node:test";

import { buildPersonaPrompt, EXTREME_HIGH, EXTREME_LOW, filterExtremeFacets } from "../src/persona-prompt.js";

/** 一份最小的 self —— 内容中性,不夹带真实人格。 */
function makeSelf(overrides = {}) {
  return {
    subject: { id: "t1", name: "测试主体", age: 30, gender: "未知", organization: "某处", role: "某职" },
    personaBase: {
      traits: { O: 0.5, C: 0.8020833333333333, E: 0.625, A: 0.75, N: 0.39583333333333337 },
      facets: { N1_Anxiety: 0.625, N2_Anger: 0.25, E1_Friendliness: 0.75, O5_Imagination: 0.9 },
    },
    statements: {
      integrated: "我是测试主体。",
      qa: [
        { perspective: "superego", q: "遇到难题?", a: "先拆开。" },
        { perspective: "superego", q: "做决定?", a: "看证据。" },
        { perspective: "ego", q: "和人相处?", a: "先听后说。" },
      ],
    },
    ...overrides,
  };
}

test("极值阈值:只用严格大于 / 严格小于,边界值**不算**", () => {
  const facets = { a: EXTREME_HIGH, b: EXTREME_LOW, c: 0.9, d: 0.1, e: 0.5 };
  const keys = filterExtremeFacets(facets).map((item) => item.key);
  // a 和 b 正好压在阈值上,不是"显著"极值。
  assert.deepEqual(keys, ["c", "d"]);
});

test("**高分和低分都算特征** —— 低分不是「没有」", () => {
  const out = filterExtremeFacets({ hi: 0.9, lo: 0.1 });
  assert.deepEqual(out.map((item) => item.polarity), ["high", "low"]);
  assert.deepEqual(out.map((item) => item.key), ["hi", "lo"]);
});

test("极值结果按 key 排序,顺序可预测", () => {
  const out = filterExtremeFacets({ z: 0.9, a: 0.9, m: 0.9 });
  assert.deepEqual(out.map((item) => item.key), ["a", "m", "z"]);
});

test("非数值的 facet 直接跳过,不当成 0", () => {
  // 当成 0 的话,一个缺失值会被渲染成"极低" —— 那是编出来的特征。
  const out = filterExtremeFacets({ good: 0.9, bad: "不是数字", alsoBad: null });
  assert.deepEqual(out.map((item) => item.key), ["good"]);
});

test("提示词里有客观简历、大五主维度、显著极值", () => {
  const text = buildPersonaPrompt(makeSelf());
  assert.match(text, /【客观简历】/);
  assert.match(text, /姓名: 测试主体/);
  assert.match(text, /【大五主维度】/);
  assert.match(text, /C: 0\.802 \(80%\)/);
  assert.match(text, /【显著极值子维度】/);
  assert.match(text, /O5_Imagination: 0\.900 \(90%\) \(极高\)/);
  // 中间地带的不出现。
  assert.doesNotMatch(text, /N1_Anxiety/);
});

test("**没有测量结果的 self 不写那两节**,也不编内容", () => {
  // DND 角色卡就是这种:self 有人,但没做过人格问卷。
  const text = buildPersonaPrompt(makeSelf({ personaBase: undefined }));
  assert.doesNotMatch(text, /【大五主维度】/);
  assert.doesNotMatch(text, /【显著极值子维度】/);
  assert.match(text, /姓名: 测试主体/, "人还在");
  // 没有占位文字。
  assert.doesNotMatch(text, /没有主维度数据/);
});

test("问答对进提示词,按视角分组,组内保持原序", () => {
  const text = buildPersonaPrompt(makeSelf());
  assert.match(text, /【自我陈述】/);
  assert.match(text, /### superego/);
  assert.match(text, /### ego/);
  const first = text.indexOf("问: 遇到难题?");
  const second = text.indexOf("问: 做决定?");
  assert.ok(first > 0 && second > first, "组内顺序应当是写下来的顺序");
});

test("视角标签来自调用方;**没给标签就用 id**,不写死文案", () => {
  const self = makeSelf();
  const withLabels = buildPersonaPrompt(self, {
    perspectiveLabels: { superego: "职业我(超我)", ego: "关系我(自我)" },
  });
  assert.match(withLabels, /### 职业我\(超我\)/);
  assert.match(withLabels, /### 关系我\(自我\)/);

  const without = buildPersonaPrompt(self);
  assert.match(without, /### superego/, "没给标签时 id 本身就是标识");
  assert.doesNotMatch(without, /职业我/, "标签不该写死在代码里");
});

test("空的部分整节不出现", () => {
  const empty = buildPersonaPrompt(makeSelf({
    statements: { integrated: "   ", qa: [] },
    personaBase: undefined,
  }));
  assert.doesNotMatch(empty, /【统合自述】/);
  assert.doesNotMatch(empty, /【自我陈述】/);
  assert.match(empty, /【客观简历】/, "简历总在");
});

test("主体信息缺项写「未知」,不留空", () => {
  const text = buildPersonaPrompt(makeSelf({ subject: { id: "x", name: "无名" } }));
  assert.match(text, /年龄: 未知/);
  assert.match(text, /职责: 未知/);
});
