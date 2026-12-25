// test/convergence-llm.test.mjs —— 提示词与解析(纯函数,不需要真模型)
//
// 这里的重点是**不变量**,不是"输出长什么样":
//   - 存下来的建议里**只有题干,没有行号**(行号只活在一次调用里)
//   - 四道过滤:结构不对/行号越界/重复建议/已经答过 —— 都丢掉那一条,不是报错
//   - q2d **一次只补一个侧面**,不是它要的那个侧面就丢

import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAnsweredText,
  buildD2qUserPrompt,
  buildQuestionListText,
  buildQaText,
  buildQ2dUserPrompt,
  parseD2qContent,
  parseJsonSafely,
  parseQ2dContent,
  resolvePreferredSide,
  stripMarkdownFence,
} from "../src/convergence-llm.js";

/** 一份作答:两条已答、两条未答。 */
function answers() {
  return [
    { text: "杞人忧天", score: 5, domain: "N", facet: 1, keyed: "plus" },
    { text: "平易近人", domain: "E", facet: 1, keyed: "plus" },
    { text: "天马行空", score: 2, domain: "O", facet: 1, keyed: "plus" },
    { text: "条理分明", domain: "C", facet: 2, keyed: "minus" },
  ];
}

// ---- 清洗 ----

test("剥掉模型偶发套上的 ``` 围栏", () => {
  assert.equal(stripMarkdownFence('```json\n{"a":1}\n```'), '{"a":1}');
  assert.equal(stripMarkdownFence('```\n{"a":1}\n```'), '{"a":1}');
  // 单行围栏:语言标签也要去掉——留下 "json" 会让 JSON.parse 失败,白费一次重试。
  // (这一点和 s-forge 不同,是有意的。)
  assert.equal(stripMarkdownFence('```json{"a":1}```'), '{"a":1}');
});

test("没有围栏就原样返回(去空白)", () => {
  assert.equal(stripMarkdownFence('  {"a":1}  '), '{"a":1}');
});

test("非法 JSON 返回 null 而不是抛——模型输出非法 JSON 是常事,不是异常", () => {
  assert.equal(parseJsonSafely("{不是 json"), null);
  assert.deepEqual(parseJsonSafely('{"a":1}'), { a: 1 });
});

// ---- 提示词里要用的上下文文本 ----

test("题目清单带行号,而且**带着属性**——模型才有判断依据", () => {
  const text = buildQuestionListText(answers());
  assert.match(text, /^1\. 杞人忧天 \[N1\/plus\]$/m);
  assert.match(text, /^4\. 条理分明 \[C2\/minus\]$/m);
});

test("已作答只报答过的;一条都没答时是「无」", () => {
  assert.equal(buildAnsweredText(answers()), "杞人忧天:5, 天马行空:2");
  assert.equal(buildAnsweredText([]), "无");
  assert.equal(buildAnsweredText([{ text: "没答的", domain: "N", facet: 1, keyed: "plus" }]), "无");
});

test("问答对文本用**数据里那份视角描述**,不另写一套", () => {
  const text = buildQaText([{ q: "你平时做什么？", a: "写代码。", perspective: "superego" }]);
  // 描述来自 self.js 的 PERSPECTIVE_NOTES,所以这里该出现那几个字,而不是光秃秃的 "superego"
  assert.match(text, /职业我/);
  assert.match(text, /问: 你平时做什么？/);
  assert.match(text, /答: 写代码。/);
});

test("问答对为空时是「(空)」,不是空字符串", () => {
  assert.equal(buildQaText([]), "(空)");
});

test("d2q 的用户提示词把主体、描述、已答、题目清单都带上", () => {
  const text = buildD2qUserPrompt({
    subject: { id: "zhi", name: "织", type: "ai_agent", role: "妹妹" },
    questionnaire: { name: "IPIP-NEO-120", description: "五级量表" },
    statements: { integrated: "我是织。", qa: [] },
    answers: answers(),
  });
  assert.match(text, /id: zhi/);
  assert.match(text, /统合陈述:\n我是织。/);
  assert.match(text, /杞人忧天:5/);
  assert.match(text, /1\. 杞人忧天 \[N1\/plus\]/);
});

// ---- d2q 解析:四道过滤 + 行号翻题干 ----

/** 造一份模型返回。 */
function d2qReply(suggestions) {
  return JSON.stringify({ suggestions });
}

test("**行号当场翻成题干,存下来的建议里没有行号**", () => {
  // 这是整个文件和 s-forge 最要紧的区别:行号只活在一次调用里。
  const parsed = parseD2qContent(d2qReply([{ line: 2, score: 4, confidence: 0.8, reason: "他写自己好相处" }]), answers());
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].payload.text, "平易近人", "存的是题干");
  assert.equal("line" in parsed[0].payload, false, "行号不能留在建议里");
  assert.equal(parsed[0].payload.score, 4);
  assert.equal(parsed[0].payload.onlyWhenUnanswered, true);
  assert.equal(parsed[0].status, "pending");
});

test("过滤①:结构不对(不是对象 / suggestions 不是数组 / 条目不是对象)全丢", () => {
  assert.deepEqual(parseD2qContent("这不是 JSON", answers()), []);
  assert.deepEqual(parseD2qContent(JSON.stringify({ 建议: [] }), answers()), []);
  assert.deepEqual(parseD2qContent(d2qReply(["字符串", null, 42]), answers()), []);
});

test("过滤②:行号越界或不是整数就丢——模型编的行号不能写回", () => {
  const reply = d2qReply([
    { line: 0, score: 3 },
    { line: 99, score: 3 },
    { line: 1.5, score: 3 },
    { line: "二", score: 3 },
  ]);
  assert.deepEqual(parseD2qContent(reply, answers()), []);
});

test("过滤③:同一题重复建议只留第一条", () => {
  const reply = d2qReply([
    { line: 2, score: 4, reason: "第一条" },
    { line: 2, score: 1, reason: "第二条" },
  ]);
  const parsed = parseD2qContent(reply, answers());
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].payload.score, 4);
});

test("过滤④:**已经答过的题不生成覆盖建议**——人写的不该被模型盖掉", () => {
  // 第 1 题和第 3 题已经答过了。
  const reply = d2qReply([
    { line: 1, score: 1 },
    { line: 3, score: 1 },
    { line: 2, score: 4 },
  ]);
  const parsed = parseD2qContent(reply, answers());
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].payload.text, "平易近人");
});

test("分值越界(不是 1~5 的整数)也丢", () => {
  const reply = d2qReply([
    { line: 2, score: 0 },
    { line: 4, score: 6 },
    { line: 2, score: 3.5 },
  ]);
  assert.deepEqual(parseD2qContent(reply, answers()), []);
});

test("置信度夹到 0~1,理由为空时兜底", () => {
  const parsed = parseD2qContent(d2qReply([{ line: 2, score: 4, confidence: 9 }]), answers());
  assert.equal(parsed[0].confidence, 1);
  assert.match(parsed[0].reason, /平易近人/);
});

test("最多要 16 条", () => {
  const many = Array.from({ length: 30 }, (_, index) => ({ line: 2, score: 4, confidence: 0.5 }));
  // 全都是同一行,重复过滤会挡掉——换成一堆不同行号
  const list = Array.from({ length: 30 }, () => ({ text: "题", domain: "N", facet: 1, keyed: "plus" }));
  const reply = JSON.stringify({ suggestions: many });
  assert.ok(parseD2qContent(reply, list).length <= 16);
});

test("带 markdown 围栏也能解析", () => {
  const parsed = parseD2qContent(`\`\`\`json\n${d2qReply([{ line: 2, score: 4 }])}\n\`\`\``, answers());
  assert.equal(parsed.length, 1);
});

// ---- q2d:挑哪一侧 ----

test("挑**写得最少**的那一侧补——最少的那侧最需要补", () => {
  const statements = {
    integrated: "我是织。",
    qa: [
      { q: "问", a: "很长很长的回答在这里", perspective: "superego" },
      { q: "问", a: "中等长度的回答", perspective: "ego" },
    ],
  };
  assert.equal(resolvePreferredSide(statements), "id", "id 一条都没有,最少");
});

test("调用方指定了侧就用它", () => {
  const statements = { integrated: "", qa: [] };
  assert.equal(resolvePreferredSide(statements, "ego"), "ego");
});

test("**统合陈述空着就先补它** —— 哥定的规矩:它空着这份档案就是残的", () => {
  // 以前这里会返回 "superego" —— "最短侧"只在三个视角里挑,`integrated` 从不参与,
  // 所以走"问卷 → 描述建议"这条路,统合陈述**永远填不上**。
  assert.equal(resolvePreferredSide({ integrated: "", qa: [] }), "integrated");
  assert.equal(resolvePreferredSide({ integrated: "   ", qa: [] }), "integrated", "全是空白也算空");
  assert.equal(
    resolvePreferredSide({ integrated: "", qa: [{ q: "问", a: "答", perspective: "superego" }] }),
    "integrated",
    "就算某一侧已经有内容了,统合陈述空着还是先补它",
  );
});

test("统合陈述有了之后,才回到最短侧策略", () => {
  assert.equal(resolvePreferredSide({ integrated: "我是织。", qa: [] }), "superego");
});

test("并列时保留靠前的那个——顺序由 self.js 定,不在这里另定一套", () => {
  assert.equal(resolvePreferredSide({ integrated: "有内容", qa: [] }), "superego");
});

test("用户提示词里**不出现 undefined** —— 属性描述属于数据,提示词只能念数据有的东西", () => {
  // 角色卡的条目上没有 domain / facet / keyed。
  // 以前这里写死 `[${item.domain}${item.facet}/${item.keyed}]`,于是每一行都是
  // `名字 = 林晚 [undefinedundefined/undefined]`,把两个 undefined 当信息喂给模型。
  const text = buildQ2dUserPrompt({
    subject: { name: "林晚" },
    questionnaire: { name: "SillyTavern-Character-Card" },
    statements: { integrated: "", qa: [] },
    answers: [
      { text: "名字", score: "林晚", group: "身份", multiline: true },
      { text: "世界书", score: "{}", group: "附加", multiline: true },
    ],
    preferredSide: "integrated",
  });
  assert.equal(text.includes("undefined"), false, "提示词里不该有 undefined");
  assert.ok(text.includes("名字 = 林晚"));
  assert.ok(text.includes("group=身份"), "条目真有的属性要给模型");
  assert.equal(text.includes("multiline"), false, "渲染用的属性不该进提示词");
});

test("IPIP 那种条目照样带上它的属性", () => {
  const text = buildQ2dUserPrompt({
    subject: { name: "织" },
    questionnaire: { name: "IPIP-NEO-120" },
    statements: { integrated: "我是织。", qa: [] },
    answers: [{ text: "Worry about things.", score: 4, domain: "N", facet: 1, keyed: "plus", min: 1, max: 5 }],
    preferredSide: "superego",
  });
  assert.ok(text.includes("domain=N"));
  assert.ok(text.includes("facet=1"));
  assert.ok(text.includes("keyed=plus"));
});

// ---- q2d 解析 ----

test("视角侧建议变成**一条新问答对**", () => {
  const reply = JSON.stringify({
    suggestion: { side: "id", q: "你最本能地牵挂什么？", a: "让家里人过得好。", confidence: 0.7, reason: "问卷里很突出" },
  });
  const parsed = parseQ2dContent(reply, "id");
  assert.equal(parsed.length, 1);
  assert.deepEqual(parsed[0].payload, {
    kind: "qa_append", perspective: "id", q: "你最本能地牵挂什么？", a: "让家里人过得好。",
  });
  assert.equal(parsed[0].status, "pending");
});

test("**不是本轮要的那一侧就丢**——一次只补一个侧面", () => {
  const reply = JSON.stringify({ suggestion: { side: "ego", q: "问", a: "答", confidence: 0.5 } });
  assert.deepEqual(parseQ2dContent(reply, "id"), []);
});

test("视角侧缺问或缺答都丢——半条问答对没有意义", () => {
  const missingA = JSON.stringify({ suggestion: { side: "id", q: "问", a: "   ", confidence: 0.5 } });
  const missingQ = JSON.stringify({ suggestion: { side: "id", q: "", a: "答", confidence: 0.5 } });
  assert.deepEqual(parseQ2dContent(missingA, "id"), []);
  assert.deepEqual(parseQ2dContent(missingQ, "id"), []);
});

test("integrated 走文本追加,而且空文本不写", () => {
  const ok = JSON.stringify({ suggestion: { side: "integrated", text: "补一段。", confidence: 0.6 } });
  const parsed = parseQ2dContent(ok, "integrated");
  assert.equal(parsed[0].payload.kind, "description_append");
  assert.equal(parsed[0].payload.field, "integrated");

  const blank = JSON.stringify({ suggestion: { side: "integrated", text: "  ", confidence: 0.6 } });
  assert.deepEqual(parseQ2dContent(blank, "integrated"), []);
});

test("认不出的侧直接丢", () => {
  const reply = JSON.stringify({ suggestion: { side: "编的", q: "问", a: "答" } });
  assert.deepEqual(parseQ2dContent(reply, "编的"), []);
});

test("q2d 结构不对时返回空数组,不是抛", () => {
  assert.deepEqual(parseQ2dContent("不是 JSON", "id"), []);
  assert.deepEqual(parseQ2dContent(JSON.stringify({ suggestion: "字符串" }), "id"), []);
});
