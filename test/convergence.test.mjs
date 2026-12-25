// test/convergence.test.mjs —— 双向收敛的纯逻辑
//
// 这里测的是**行为和规则**,不是"有哪些字段":
// 三条产品性质(只建议不自动写、追加且幂等、手动作答作废建议)、
// 状态机、以及"按题干指认题目"这条和 s-forge 不同的地方。

import assert from "node:assert/strict";
import test from "node:test";

import {
  applySuggestionToAnswers,
  applySuggestionToStatements,
  countByStatus,
  createEmptySession,
  createPendingSuggestion,
  dismissPendingForAnswer,
  restoreSession,
  setSuggestions,
  transition,
  updateSuggestionStatus,
} from "../src/convergence.js";

/** 一条问卷建议:按**题干**指认题目(DSH 没有题号)。 */
function answerSuggestion(overrides = {}) {
  return createPendingSuggestion({
    id: "d2q_1",
    source: "description_to_questionnaire",
    confidence: 0.7,
    reason: "他写自己总是担心",
    payload: { kind: "questionnaire_answer", text: "杞人忧天", score: 5, onlyWhenUnanswered: true },
    ...overrides,
  });
}

/** 一份作答:自描述,分值可以没有(未作答)。「杞人忧天」故意留空,给写回用。 */
function answers() {
  return [
    { text: "杞人忧天", domain: "N", facet: 1, keyed: "plus" },
    { text: "平易近人", domain: "E", facet: 1, keyed: "plus" },
    { text: "天马行空", score: 4, domain: "O", facet: 1, keyed: "plus" },
  ];
}

// ---- 状态机 ----

test("空会话是 idle,没有建议也没有错误", () => {
  const session = createEmptySession();
  assert.equal(session.state, "idle");
  assert.deepEqual(session.suggestions, []);
  assert.equal(session.errorMessage, undefined);
});

test("合法迁移按转移表走", () => {
  const ready = transition(createEmptySession(), "generating");
  assert.equal(ready.state, "generating");
  assert.equal(transition(ready, "ready").state, "ready");
});

test("**非法迁移转成 error,而且写清是从哪跳到哪**——不是抛异常也不是静默忽略", () => {
  const session = createEmptySession();
  const broken = transition(session, "applying");
  assert.equal(broken.state, "error");
  assert.match(broken.errorMessage, /非法状态迁移: idle -> applying/);

  // 认不出的目标状态也算非法——打错字不该悄悄生效。
  const typo = transition(session, "redy");
  assert.equal(typo.state, "error");
});

test("转 error 时能带上原因", () => {
  const failed = transition(createEmptySession(), "generating");
  const errored = transition(failed, "error", "LLM 请求失败: 500");
  assert.equal(errored.errorMessage, "LLM 请求失败: 500");
});

// ---- 建议 ----

test("置信度夹到 0~1——它决定排序和显示,越界的值会污染两者", () => {
  assert.equal(answerSuggestion({ confidence: 2.5 }).confidence, 1);
  assert.equal(answerSuggestion({ confidence: -3 }).confidence, 0);
  assert.equal(answerSuggestion({ confidence: "高" }).confidence, 0);
});

test("建议一律从 pending 开始——**生成绝不等于写入**", () => {
  assert.equal(answerSuggestion().status, "pending");
});

test("状态由建议数量决定:有建议 ready,没有 done", () => {
  const withOne = setSuggestions(createEmptySession(), [answerSuggestion()]);
  assert.equal(withOne.state, "ready");
  const withNone = setSuggestions(withOne, []);
  assert.equal(withNone.state, "done");
});

test("逐条改状态只动目标那条", () => {
  const a = answerSuggestion({ id: "a" });
  const b = answerSuggestion({ id: "b" });
  const session = setSuggestions(createEmptySession(), [a, b]);
  const after = updateSuggestionStatus(session, "a", "accepted");
  assert.equal(countByStatus(after, "pending"), 1);
  assert.equal(countByStatus(after, "accepted"), 1);
  assert.equal(after.suggestions[0].status, "accepted");
  assert.equal(after.suggestions[1].status, "pending");
});

// ---- 草稿恢复 ----

test("草稿恢复是宽松的:认得出的留下,认不出的丢掉", () => {
  const restored = restoreSession({
    state: "ready",
    suggestions: [
      { id: "good", source: "questionnaire_to_description", status: "pending", confidence: 0.5, reason: "", payload: { kind: "qa_append" }, createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "", source: "questionnaire_to_description", status: "pending", payload: {} },
      { id: "bad-source", source: "编的", status: "pending", payload: {} },
      null,
    ],
  });
  assert.equal(restored.suggestions.length, 1);
  assert.equal(restored.suggestions[0].id, "good");
});

test("草稿彻底坏掉时不编造建议——编出来的会被人当成真的", () => {
  const restored = restoreSession("这不是草稿");
  assert.equal(restored.state, "idle");
  assert.deepEqual(restored.suggestions, []);
});

test("草稿里认不出的状态退回 idle,不硬塞", () => {
  assert.equal(restoreSession({ state: "编的状态" }).state, "idle");
});

// ---- 写回答卷:按题干指认 ----

test("问卷建议**按题干**写回——DSH 没有题号,题干就是题目的身份", () => {
  const next = applySuggestionToAnswers(answers(), answerSuggestion());
  assert.equal(next[0].text, "杞人忧天");
  assert.equal(next[0].score, 5, "该写进去");
  assert.equal(next[1].text, "平易近人");
  assert.equal("score" in next[1], false, "没动的那条还是未作答");
  assert.equal(next[2].score, 4, "别的题不受影响");
});

test("**onlyWhenUnanswered 尊重人已经答了的**:已经答过就不覆盖", () => {
  // 人自己给「杞人忧天」打了 3 分,而建议是 5 分。**不动他写的。**
  const answered = answers();
  answered[0] = { ...answered[0], score: 3 };
  const next = applySuggestionToAnswers(answered, answerSuggestion());
  assert.equal(next[0].score, 3, "人答过的分不能被建议盖掉");
});

test("允许覆盖时(onlyWhenUnanswered: false)才覆盖已答的题", () => {
  const answered = answers();
  answered[0] = { ...answered[0], score: 3 };
  const forced = answerSuggestion({
    payload: { kind: "questionnaire_answer", text: "杞人忧天", score: 1, onlyWhenUnanswered: false },
  });
  assert.equal(applySuggestionToAnswers(answered, forced)[0].score, 1);
});

test("找不到那道题就**不新增**——建议写不回一份它不属于的问卷", () => {
  const stranger = answerSuggestion({
    payload: { kind: "questionnaire_answer", text: "这道题不在问卷里", score: 5, onlyWhenUnanswered: true },
  });
  const next = applySuggestionToAnswers(answers(), stranger);
  assert.equal(next.length, 3);
});

test("分值给 undefined 表示退回未作答——未作答是正当状态", () => {
  const clear = answerSuggestion({
    payload: { kind: "questionnaire_answer", text: "天马行空", score: undefined, onlyWhenUnanswered: false },
  });
  const next = applySuggestionToAnswers(answers(), clear);
  assert.equal("score" in next[2], false, "不是 0,是这个键根本不在了");
});

test("写回不改原数组(纯函数)", () => {
  const before = answers();
  const snapshot = JSON.stringify(before);
  applySuggestionToAnswers(before, answerSuggestion());
  assert.equal(JSON.stringify(before), snapshot);
});

// ---- 写回陈述:两种落点 ----

test("统合陈述只有一段 → 追加一段,**不是覆盖**", () => {
  const statements = { integrated: "我是织。", qa: [] };
  const suggestion = createPendingSuggestion({
    id: "q2d_1",
    source: "questionnaire_to_description",
    confidence: 0.6,
    reason: "",
    payload: { kind: "description_append", field: "integrated", text: "我做事很谨慎。" },
  });
  const next = applySuggestionToStatements(statements, suggestion);
  assert.equal(next.integrated, "我是织。\n\n我做事很谨慎。");
});

test("**重复接受同一条建议不会产生第二份**(幂等)", () => {
  const statements = { integrated: "我是织。", qa: [] };
  const suggestion = createPendingSuggestion({
    id: "q2d_1",
    source: "questionnaire_to_description",
    confidence: 0.6,
    reason: "",
    payload: { kind: "description_append", field: "integrated", text: "我做事很谨慎。" },
  });
  const once = applySuggestionToStatements(statements, suggestion);
  const twice = applySuggestionToStatements(once, suggestion);
  assert.equal(twice.integrated, once.integrated);
});

test("空文本不写进去——免得留一行空行噪音", () => {
  const statements = { integrated: "我是织。", qa: [] };
  const blank = createPendingSuggestion({
    id: "x", source: "questionnaire_to_description", confidence: 0.5, reason: "",
    payload: { kind: "description_append", field: "integrated", text: "   " },
  });
  assert.equal(applySuggestionToStatements(statements, blank).integrated, "我是织。");
});

test("三视角是**问答对** → 加一条新问答对,不是往哪一条里塞文字", () => {
  const statements = { integrated: "我是织。", qa: [{ q: "你平时做什么？", a: "写代码。", perspective: "superego" }] };
  const suggestion = createPendingSuggestion({
    id: "q2d_2",
    source: "questionnaire_to_description",
    confidence: 0.6,
    reason: "",
    payload: { kind: "qa_append", perspective: "id", q: "你最本能地牵挂什么？", a: "让家里人过得好。" },
  });
  const next = applySuggestionToStatements(statements, suggestion);
  assert.equal(next.qa.length, 2);
  assert.deepEqual(next.qa[1], { q: "你最本能地牵挂什么？", a: "让家里人过得好。", perspective: "id" });
  assert.equal(next.integrated, "我是织。", "统合陈述没被动");
});

test("问答对去重:同视角同问同答已经有了就不再加", () => {
  const pair = { q: "你平时做什么？", a: "写代码。", perspective: "superego" };
  const statements = { integrated: "", qa: [pair] };
  const suggestion = createPendingSuggestion({
    id: "q2d_3", source: "questionnaire_to_description", confidence: 0.6, reason: "",
    payload: { kind: "qa_append", perspective: "superego", q: "你平时做什么？", a: "写代码。" },
  });
  assert.equal(applySuggestionToStatements(statements, suggestion).qa.length, 1);
});

test("视角认不出来就不写——别往三视角里塞一个第四种东西", () => {
  const statements = { integrated: "", qa: [] };
  const suggestion = createPendingSuggestion({
    id: "q2d_4", source: "questionnaire_to_description", confidence: 0.6, reason: "",
    payload: { kind: "qa_append", perspective: "编的视角", q: "问", a: "答" },
  });
  assert.equal(applySuggestionToStatements(statements, suggestion).qa.length, 0);
});

test("问答对缺问或缺答都不写——半条问答对没有意义", () => {
  const statements = { integrated: "", qa: [] };
  const suggestion = createPendingSuggestion({
    id: "q2d_5", source: "questionnaire_to_description", confidence: 0.6, reason: "",
    payload: { kind: "qa_append", perspective: "ego", q: "问", a: "   " },
  });
  assert.equal(applySuggestionToStatements(statements, suggestion).qa.length, 0);
});

// ---- 手动作答作废建议 ----

test("**人自己答了那道题,针对它的待确认建议就作废**", () => {
  // 那条建议是在猜"他会怎么答",而他现在自己答了。留着它,面板上就会出现
  // 一条和事实冲突的"建议",接受它反而会覆盖人刚写的。
  const aimed = answerSuggestion({ id: "aimed" });
  const other = answerSuggestion({
    id: "other",
    payload: { kind: "questionnaire_answer", text: "平易近人", score: 5, onlyWhenUnanswered: true },
  });
  const session = setSuggestions(createEmptySession(), [aimed, other]);

  const after = dismissPendingForAnswer(session, "杞人忧天");
  const byId = Object.fromEntries(after.suggestions.map((entry) => [entry.id, entry.status]));
  assert.equal(byId.aimed, "rejected");
  assert.equal(byId.other, "pending", "别的题的建议不动");
  assert.equal(after.state, "ready", "还剩一条待确认,所以回 ready");
});

test("作废完最后一条时状态变成 done", () => {
  const session = setSuggestions(createEmptySession(), [answerSuggestion()]);
  assert.equal(dismissPendingForAnswer(session, "杞人忧天").state, "done");
});

test("没有对应建议时原样返回,不白跑一次状态迁移", () => {
  const session = setSuggestions(createEmptySession(), [answerSuggestion()]);
  const after = dismissPendingForAnswer(session, "问卷里没有这道题");
  assert.equal(after, session);
});

test("已经接受/拒绝过的不再被作废", () => {
  const session = setSuggestions(createEmptySession(), [answerSuggestion({ id: "done" })]);
  const accepted = updateSuggestionStatus(session, "done", "accepted");
  const after = dismissPendingForAnswer(accepted, "杞人忧天");
  assert.equal(after.suggestions[0].status, "accepted", "已经处理过的保持原样");
});

test("描述类建议不受手动作答影响", () => {
  const described = createPendingSuggestion({
    id: "q2d", source: "questionnaire_to_description", confidence: 0.6, reason: "",
    payload: { kind: "description_append", field: "integrated", text: "补一段" },
  });
  const session = setSuggestions(createEmptySession(), [described]);
  assert.equal(dismissPendingForAnswer(session, "杞人忧天").suggestions[0].status, "pending");
});
