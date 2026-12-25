// test/convergence-run.test.mjs —— 收敛的 IO 层(用假的 llm.stream 跑真流程)
//
// 这里能测到纯函数测不到的东西:**chunk 各变体怎么拼**、重试、同目标去重、取消。
// 全部不需要真模型。

import assert from "node:assert/strict";
import test from "node:test";

import { createConvergenceRunner } from "../src/convergence-run.js";

/** 一份 self:描述有内容、四道题里两道已答。 */
function self() {
  return {
    subject: { id: "zhi", name: "织", type: "ai_agent", role: "妹妹" },
    questionnaire: { name: "IPIP-NEO-120", description: "五级量表" },
    statements: { integrated: "我是织。", qa: [{ q: "你平时做什么？", a: "写代码。", perspective: "superego" }] },
    answers: [
      { text: "杞人忧天", score: 5, domain: "N", facet: 1, keyed: "plus" },
      { text: "平易近人", domain: "E", facet: 1, keyed: "plus" },
      { text: "天马行空", domain: "O", facet: 1, keyed: "plus" },
      { text: "条理分明", domain: "C", facet: 2, keyed: "minus" },
    ],
  };
}

/** 造一个只认服务名、别的什么都不做的 ctx。 */
function fakeCtx(makeStream) {
  const calls = [];
  return {
    calls,
    ctx: {
      get(name) {
        if (name === "agentDefaultModel") return { currentSelection: () => ({ provider: "p", model: "m" }) };
        if (name === "llm") {
          return {
            stream(options) {
              calls.push(options);
              return makeStream(calls.length, options);
            },
          };
        }
        return undefined;
      },
    },
  };
}

/** 把一串 chunk 变成异步迭代器。 */
async function* chunks(...list) {
  for (const chunk of list) yield chunk;
}

/** 一段正常的文本流。 */
function textStream(text) {
  return async function* () {
    yield { type: "block-start", index: 0, blockType: "text" };
    yield { type: "text-delta", index: 0, text };
    yield { type: "block-end", index: 0, block: { type: "text", text } };
    yield { type: "finish", reason: { kind: "stop" } };
  };
}

/** 一份合法的 d2q 返回:建议第 2 行(平易近人,未作答)。 */
const GOOD_D2Q = JSON.stringify({ suggestions: [{ line: 2, score: 4, confidence: 0.8, reason: "好相处" }] });

test("正常路径:模型返回 → 解析出建议,而且建议里是**题干不是行号**", async () => {
  const fake = fakeCtx(textStream(GOOD_D2Q));
  const runner = createConvergenceRunner(fake.ctx);
  const suggestions = await runner.run({ self: self(), direction: "description_to_questionnaire" });

  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].payload.text, "平易近人");
  assert.equal("line" in suggestions[0].payload, false);
  assert.equal(fake.calls.length, 1, "只发了一次");
  assert.equal(fake.calls[0].provider, "p");
  assert.equal(fake.calls[0].temperature, 0.2, "d2q 用低温");
  assert.ok(Array.isArray(fake.calls[0].messages) && fake.calls[0].messages[0].role === "user");
  assert.equal(fake.calls[0].messages[0].content[0].type, "text");
});

test("**`block-end` 是覆盖不是追加**——否则会和 text-delta 重复算一遍", async () => {
  // 先 delta 拼出 "半段",结束时块里给的是完整文本。结果必须是块里那份。
  const stream = async function* () {
    yield { type: "block-start", index: 0, blockType: "text" };
    yield { type: "text-delta", index: 0, text: "半段" };
    yield { type: "block-end", index: 0, block: { type: "text", text: GOOD_D2Q } };
    yield { type: "finish", reason: { kind: "stop" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  const suggestions = await runner.run({ self: self(), direction: "description_to_questionnaire" });
  assert.equal(suggestions.length, 1, "拼出来的必须是完整 JSON,不是重复拼接的垃圾");
});

test("**`reasoning-delta` 被忽略**——推理内容不是结果", async () => {
  const stream = async function* () {
    yield { type: "reasoning-delta", index: 0, text: "让我想想……{\"suggestions\":[{\"line\":9" };
    yield { type: "text-delta", index: 0, text: GOOD_D2Q };
    yield { type: "finish", reason: { kind: "stop" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  const suggestions = await runner.run({ self: self(), direction: "description_to_questionnaire" });
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].payload.text, "平易近人", "推理里的假片段没有混进正文");
});

test("多个文本块按下标拼起来", async () => {
  const stream = async function* () {
    yield { type: "text-delta", index: 0, text: GOOD_D2Q.slice(0, 20) };
    yield { type: "text-delta", index: 1, text: "忽略我" };
    yield { type: "text-delta", index: 0, text: GOOD_D2Q.slice(20) };
    yield { type: "finish", reason: { kind: "stop" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  // index 1 会拼到后面去,JSON 就废了——正好验证它确实按下标分块而不是简单相加
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /模型没有给出可用的建议|没有可用建议/,
  );
});

test("模型想调工具 → **直接报错**,不当没看见", async () => {
  const stream = async function* () {
    yield { type: "block-start", index: 0, blockType: "tool-call" };
    yield { type: "finish", reason: { kind: "stop" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /尝试调用工具/,
  );
});

test("流以错误结束 → 报错,带上原因和代码", async () => {
  const stream = async function* () {
    yield { type: "finish", reason: { kind: "error", failure: { message: "上游 500", code: "SERVER" } } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /上游 500.*SERVER/,
  );
});

test("被 token 预算截断 → 专门报错(提示调大 maxTokens)", async () => {
  const stream = async function* () {
    yield { type: "text-delta", index: 0, text: "{\"suggestions\":" };
    yield { type: "finish", reason: { kind: "max-tokens" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /token 预算截断/,
  );
});

test("`usage` 块是 StreamChunk 的正式成员 —— 要认,不能当未知类型抛", async () => {
  // `StreamChunk` 是**闭合**联合,七个成员一个都不能漏。漏了就会掉进 default 被当异常,
  // 整次收敛 502,界面上只显示一句「认不出的流式块类型:"usage"」(2026-09-21 真踩过)。
  // 这条用例的作用就是:以后上游再加成员,漏掉的那个会被这里抓到。
  const stream = async function* () {
    yield { type: "text-delta", index: 0, text: GOOD_D2Q.slice(0, 10) };
    yield { type: "usage", usage: { inputTokens: 12, outputTokens: 34 } };
    yield { type: "text-delta", index: 0, text: GOOD_D2Q.slice(10) };
    yield { type: "finish", reason: { kind: "stop" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  const suggestions = await runner.run({ self: self(), direction: "description_to_questionnaire" });
  assert.ok(Array.isArray(suggestions), "usage 块不该打断这次收敛");
});

test("认不出的块类型 → 报错,不静默跳过(跳过可能正好丢掉正文)", async () => {
  const stream = async function* () {
    yield { type: "未来才有的新块", index: 0 };
    yield { type: "finish", reason: { kind: "stop" } };
  };
  const fake = fakeCtx(() => stream());
  const runner = createConvergenceRunner(fake.ctx);
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /认不出的流式块类型/,
  );
});

test("第一次返回垃圾、第二次好 → 重试一次就成", async () => {
  const fake = fakeCtx((call) => (call === 1 ? textStream("这不是 JSON")() : textStream(GOOD_D2Q)()));
  const runner = createConvergenceRunner(fake.ctx);
  const suggestions = await runner.run({ self: self(), direction: "description_to_questionnaire" });
  assert.equal(suggestions.length, 1);
  assert.equal(fake.calls.length, 2);
});

test("两次都不行 → 把最后一次的错报出来", async () => {
  const fake = fakeCtx(() => textStream("还是不是 JSON")());
  const runner = createConvergenceRunner(fake.ctx);
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /没有可用建议/,
  );
  assert.equal(fake.calls.length, 2, "只重试一次,不是无限");
});

test("**没有可依据的东西时不发请求**——白花一次钱还必然没用", async () => {
  const empty = self();
  empty.statements = { integrated: "", qa: [] };
  const fake = fakeCtx(textStream(GOOD_D2Q));
  const runner = createConvergenceRunner(fake.ctx);
  assert.deepEqual(await runner.run({ self: empty, direction: "description_to_questionnaire" }), []);
  assert.equal(fake.calls.length, 0, "一次都没发");

  const noAnswers = self();
  noAnswers.answers = noAnswers.answers.map(({ score, ...rest }) => rest);
  assert.deepEqual(await runner.run({ self: noAnswers, direction: "questionnaire_to_description" }), []);
  assert.equal(fake.calls.length, 0);
});

test("q2d 走的是另一套提示词和温度,建议落成 qa_append", async () => {
  const reply = JSON.stringify({
    suggestion: { side: "id", q: "你最本能地牵挂什么？", a: "让家里人过得好。", confidence: 0.7 },
  });
  const fake = fakeCtx(textStream(reply));
  const runner = createConvergenceRunner(fake.ctx);
  // 明确要 id 这一侧——不指定的话是按"写得最少的那侧"挑的。
  const suggestions = await runner.run({
    self: self(), direction: "questionnaire_to_description", preferredSide: "id",
  });
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].payload.kind, "qa_append");
  assert.equal(suggestions[0].payload.perspective, "id");
  assert.equal(fake.calls[0].temperature, 0.3, "q2d 用略高的温度");
});

test("认不出的方向直接报错", async () => {
  const fake = fakeCtx(textStream(GOOD_D2Q));
  const runner = createConvergenceRunner(fake.ctx);
  await assert.rejects(() => runner.run({ self: self(), direction: "编的方向" }), /认不出的收敛方向/);
});

test("拿不到模型时**不猜一个默认值**——那会用用户没选过的模型花他的钱", async () => {
  const ctx = { get: (name) => (name === "llm" ? { stream: () => chunks() } : undefined) };
  const runner = createConvergenceRunner(ctx);
  await assert.rejects(
    () => runner.run({ self: self(), direction: "description_to_questionnaire" }),
    /拿不到当前模型/,
  );
});

/** 一个会一直等下去的流,但**听 signal**:被 abort 就抛。真适配器就是这么做的。 */
function untilAborted(signal) {
  return async function* () {
    await new Promise((_resolve, reject) => {
      const onAbort = () => reject(new Error("aborted by signal"));
      if (signal?.aborted === true) { onAbort(); return; }
      signal?.addEventListener?.("abort", onAbort, { once: true });
    });
  };
}

test("**同一份 self 同时只跑一个**:新的来了把旧的取消掉", async () => {
  let releaseFirst;
  const firstGate = new Promise((resolve) => { releaseFirst = resolve; });
  const firstStarted = { done: false };

  const fake = fakeCtx((call) => (call === 1
    ? (async function* () {
      firstStarted.done = true;
      await firstGate;
      yield { type: "text-delta", index: 0, text: GOOD_D2Q };
      yield { type: "finish", reason: { kind: "stop" } };
    })()
    : textStream(GOOD_D2Q)()));

  const runner = createConvergenceRunner(fake.ctx);
  const first = runner.run({ self: self(), direction: "description_to_questionnaire" });
  // 等第一次真的进到流里,再发第二次。
  while (!firstStarted.done) await new Promise((resolve) => setTimeout(resolve, 1));
  const second = runner.run({ self: self(), direction: "description_to_questionnaire" });

  // 放行第一次:它的流会正常跑完,但**这次生成本身已经被顶掉了**,
  // 所以照样不能把结果交上去——两次结果互相覆盖就是这么来的。
  releaseFirst();
  await assert.rejects(() => first, /取消/);
  assert.equal((await second).length, 1);
});

test("dispose 把在途的都停掉", async () => {
  const fake = fakeCtx((_call, options) => untilAborted(options.signal)());
  const runner = createConvergenceRunner(fake.ctx);
  const pending = runner.run({ self: self(), direction: "description_to_questionnaire" });
  await runner.dispose();
  await assert.rejects(() => pending, /取消/);
});
