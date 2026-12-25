// test/self.test.mjs —— self 的 schema 与校验
//
// 这里测的是**纯逻辑**:给一份文档,该通过就通过,该报错就报错,报错要报到点子上。
// 不碰文件系统、不仿真 Cordis 时序。

import assert from "node:assert/strict";
import test from "node:test";

import { FACETS, PERSPECTIVES, TRAITS, toSelfDocument, validateSelf } from "../src/self.js";
import { IPIP_KEYING_BY_FACET, registerQuestionnaire, scoreQuestionnaire } from "../src/questionnaires.js";

/** 一条合法问答对。 */
function pair(perspective, overrides = {}) {
  return { q: `${perspective} 会怎么问`, a: `${perspective} 会怎么答`, perspective, ...overrides };
}

/** 三相各一条。 */
function threePairs() {
  return PERSPECTIVES.map((perspective) => pair(perspective));
}

/** 一份最小的合法文档。改哪一项就覆盖哪一项。 */
function document(overrides = {}) {
  const traits = {};
  for (const key of TRAITS) traits[key] = 0.5;
  const facets = {};
  for (const key of FACETS) facets[key] = 0.5;
  return {
    schemaVersion: "DSH-SELF-v1",
    subject: { id: "zhi", name: "织", type: "ai_agent" },
    personaBase: { traits, facets },
    statements: { integrated: "我是织。", qa: threePairs() },
    ...overrides,
  };
}

/** 把 problems 压成 "field: message" 便于断言。 */
function messages(result) {
  return result.problems.map((item) => `${item.field}: ${item.message}`);
}

test("**写出去的东西必须读得回来**——存得进、装不回是最坏的一类 bug", () => {
  // 这条抓的是一整类错:落盘时写出了"读回来会被判非法"的东西。
  //
  // 实例(真踩过):`personaBase` 原来无条件写成 `{}`。读回来时 `{}` 不是 undefined,
  // 于是照样走进校验分支报"traits 必须是对象"——**存得进去、整个装不回来**。
  // 症状是一份没做过测量的 self(DND 角色卡)在花名册里直接看不见,
  // 而保存那一步还高高兴兴报成功。**保存和装载必须对同一份数据得出同一个结论。**
  const cases = [
    ["什么都没测过的", document({ personaBase: undefined })],
    ["只有问卷和作答的", document({ personaBase: undefined, questionnaire: IPIP, answers: fullAnswers() })],
    ["有测量结果的", document({})],
  ];
  for (const [name, doc] of cases) {
    const first = validateSelf(doc);
    assert.equal(first.ok, true, `${name}:应该先存得进去`);
    const second = validateSelf(toSelfDocument(first.self));
    // 断言消息是**无条件求值**的,所以这里不能直接调 messages(second)——
    // 通过时 second.problems 是 undefined,会先把测试自己搞崩。
    assert.equal(second.ok, true, `${name}:写出去之后必须还能读回来;实际 ${JSON.stringify(second.problems ?? [])}`);
  }
});

test("没测量结果时**整个不写 personaBase 这个键**,不是写个空对象", () => {
  const result = validateSelf(document({ personaBase: undefined }));
  assert.equal(result.ok, true);
  assert.equal("personaBase" in result.self, false);
  assert.equal("personaBase" in toSelfDocument(result.self), false);
});

test("给了空的 personaBase 要报错,而不是替它当成没有", () => {
  // 替它兜底的话,一个本该被发现的错就被藏起来了。
  // 而且**要直接说"空对象等于没有"**:走到 traits/facets 那条路上报的话,
  // 人会去修 traits,而真正该做的是把这个键整个删掉。
  const result = validateSelf(document({ personaBase: {} }));
  assert.equal(result.ok, false);
  assert.match(messages(result).join("\n"), /空对象等于没有/);
});

/** 把 rejected(绑定级错误)压成 "field: message" 便于断言。 */
function rejections(result) {
  return result.rejected.map((item) => `${item.field}: ${item.message}`);
}

test("一份完整的文档应当通过,而且校验是「看」不是「改」", () => {
  const result = validateSelf(document({ presets: ["cordis-no-subagents"], note: "给读的人看的一句话" }));
  assert.equal(result.ok, true);
  // 校验不该顺手丢掉或改写东西——交出去的要和写进去的一样。
  assert.deepEqual(result.self.subject, { id: "zhi", name: "织", type: "ai_agent" });
  assert.equal(result.self.statements.integrated, "我是织。");
  assert.equal(result.self.statements.qa.length, 3);
  assert.deepEqual(result.self.bindings, [{ preset: "cordis-no-subagents" }]);
  assert.equal(result.self.note, "给读的人看的一句话");
});

test("presets 可以不写:先立人、再指派谁去跑,是合法状态", () => {
  assert.equal(validateSelf(document()).ok, true);
});

test("问答对是**无序**的:打乱顺序照样通过,而且内容一字不差", () => {
  const straight = validateSelf(document());
  const shuffled = validateSelf(document({
    statements: { integrated: "我是织。", qa: [pair("id"), pair("superego"), pair("ego")] },
  }));
  assert.equal(shuffled.ok, true);
  const key = (item) => `${item.perspective}:${item.q}:${item.a}`;
  assert.deepEqual(
    [...straight.self.statements.qa].map(key).sort(),
    [...shuffled.self.statements.qa].map(key).sort(),
  );
});

test("schemaVersion 不对就拒绝,并且说清期望的是什么", () => {
  const result = validateSelf(document({ schemaVersion: "IPIP-NEO-120-v1" }));
  assert.equal(result.ok, false);
  assert.match(messages(result)[0], /schemaVersion.*DSH-SELF-v1/);
});

test("subject 的 id / name / type 缺一不可", () => {
  const result = validateSelf(document({ subject: { id: "zhi", name: "织" } }));
  assert.equal(result.ok, false);
  assert.deepEqual(messages(result), ["subject.type: 不能为空,必须是 human 或 ai_agent"]);
});

test("subject.type 认不出来的取值要拒绝——human 和 ai_agent 在权限上是两回事", () => {
  const result = validateSelf(document({ subject: { id: "zhi", name: "织", type: "robot" } }));
  assert.equal(result.ok, false);
  assert.match(messages(result)[0], /subject\.type.*robot/);
});

test("subject.id 必须是安全的路径段(它同时是目录名)", () => {
  for (const bad of ["../escape", "Zhi", "有中文", "-leading"]) {
    const result = validateSelf(document({ subject: { id: bad, name: "织", type: "ai_agent" } }));
    assert.equal(result.ok, false, `${bad} 不该通过`);
    assert.match(messages(result).join("\n"), /subject\.id/);
  }
});

test("traits 少一个就报缺哪个,多一个就报认不出", () => {
  const facets = document().personaBase.facets;
  const missing = validateSelf(document({ personaBase: { traits: { O: 0.5, C: 0.5, E: 0.5, A: 0.5 }, facets } }));
  assert.equal(missing.ok, false);
  assert.deepEqual(messages(missing), ["personaBase.traits.N: 缺少这一项"]);

  const extra = validateSelf(document({
    personaBase: { traits: { ...document().personaBase.traits, X: 0.5 }, facets },
  }));
  assert.equal(extra.ok, false);
  assert.match(messages(extra)[0], /personaBase\.traits\.X.*认不出的键/);
});

test("facets 拼错一个键要被抓到——数量对得上也照样抓", () => {
  const facets = { ...document().personaBase.facets };
  delete facets.N1_Anxiety;
  facets.N1_Anxienty = 0.5; // 手滑
  const result = validateSelf(document({ personaBase: { traits: document().personaBase.traits, facets } }));
  assert.equal(result.ok, false);
  const text = messages(result).join("\n");
  assert.match(text, /personaBase\.facets\.N1_Anxiety: 缺少这一项/);
  assert.match(text, /personaBase\.facets\.N1_Anxienty: 认不出的键/);
});

test("分数越界和非数字都拒绝,并且指出是哪个键", () => {
  const facets = document().personaBase.facets;
  const over = validateSelf(document({
    personaBase: { traits: { ...document().personaBase.traits, O: 1.5 }, facets },
  }));
  assert.equal(over.ok, false);
  assert.match(messages(over)[0], /personaBase\.traits\.O.*超出范围/);

  const wrong = validateSelf(document({
    personaBase: { traits: { ...document().personaBase.traits, C: "0.8" }, facets },
  }));
  assert.equal(wrong.ok, false);
  assert.match(messages(wrong)[0], /personaBase\.traits\.C: 必须是数字/);
});

test("统合陈述写了就必须是字符串,但可以是空的", () => {
  const notString = validateSelf(document({ statements: { integrated: 123, qa: threePairs() } }));
  assert.equal(notString.ok, false);
  assert.deepEqual(messages(notString), ["statements.integrated: 必须是字符串"]);

  assert.equal(validateSelf(document({ statements: { integrated: "", qa: threePairs() } })).ok, true);
});

test("自述可以整个空着——新建一个 self 时它本来就还没有", () => {
  assert.equal(validateSelf(document({ statements: { integrated: "", qa: [] } })).ok, true);
  assert.equal(validateSelf(document({ statements: {} })).ok, true);
  assert.equal(validateSelf(document({ statements: undefined })).ok, true);
});

test("每条问答对都必须带视角,而且视角只能是那三个", () => {
  const missing = validateSelf(document({
    statements: { integrated: "我是织。", qa: [{ q: "问", a: "答" }] },
  }));
  assert.equal(missing.ok, false);
  assert.match(messages(missing).join("\n"), /statements\.qa\[0\]\.perspective: 不能为空/);

  const wrong = validateSelf(document({
    statements: { integrated: "我是织。", qa: [pair("superego"), pair("ego"), pair("casper")] },
  }));
  assert.equal(wrong.ok, false);
  assert.match(messages(wrong).join("\n"), /statements\.qa\[2\]\.perspective.*casper/);
});

test("三视角不齐**不算错**——完整度是界面的事,不是校验器的事", () => {
  const only = validateSelf(document({
    statements: { integrated: "我是织。", qa: [pair("superego")] },
  }));
  assert.equal(only.ok, true, "只写了一个视角也该存得下来,不然录入界面没法一项项填");
  assert.equal(only.self.statements.qa.length, 1);
});

test("同一个问题在不同视角下各说一次是合法的,同一视角下重复是手滑", () => {
  const acrossViews = validateSelf(document({
    statements: {
      integrated: "我是织。",
      qa: [
        { q: "我是谁", a: "从职业看……", perspective: "superego" },
        { q: "我是谁", a: "从关系看……", perspective: "ego" },
        pair("id"),
      ],
    },
  }));
  assert.equal(acrossViews.ok, true, "同一个问题从两个角度看,应该通过");

  const duplicated = validateSelf(document({
    statements: { integrated: "我是织。", qa: [...threePairs(), pair("ego")] },
  }));
  assert.equal(duplicated.ok, false);
  assert.match(messages(duplicated).join("\n"), /statements\.qa\[3\].*重复/);
});

test("问答对只认 q / a / perspective / tag / expires 这五个键", () => {
  const result = validateSelf(document({
    statements: {
      integrated: "我是织。",
      qa: [...PERSPECTIVES.map((p) => pair(p)), { ...pair("ego", { q: "带多余键的" }), weight: 0.5 }],
    },
  }));
  assert.equal(result.ok, false);
  assert.match(messages(result).join("\n"), /statements\.qa\[3\]\.weight: 认不出的键/);
});

test("tag / expires 可选;写了就不能是空串", () => {
  const ok = validateSelf(document({
    statements: {
      integrated: "我是织。",
      qa: [pair("superego", { tag: "工作", expires: "换项目就作废" }), pair("ego"), pair("id")],
    },
  }));
  assert.equal(ok.ok, true);
  assert.equal(ok.self.statements.qa[0].tag, "工作");
  assert.equal(ok.self.statements.qa[0].expires, "换项目就作废");

  const empty = validateSelf(document({
    statements: { integrated: "我是织。", qa: [pair("superego", { tag: "" }), pair("ego"), pair("id")] },
  }));
  assert.equal(empty.ok, false);
  assert.match(messages(empty).join("\n"), /statements\.qa\[0\]\.tag: 写了就必须是非空字符串/);
});

test("报错是一次给全的,不是遇到第一个就停", () => {
  const result = validateSelf({
    schemaVersion: "wrong",
    subject: {},
    personaBase: {},
    statements: { integrated: 123, qa: "不是数组" },
    // 再多坏两处:数量门槛要由**真的错**撑着,不能靠某一处多报一条凑数。
    presets: "不是数组",
    answers: "不是数组",
  });
  assert.equal(result.ok, false);
  const fields = result.problems.map((item) => item.field);
  // 四个区段都要说话,而不是报完第一个就返回。
  // 注意按**区段名**找,不能只按 `personaBase.` 这种前缀——
  // 「空对象」那种错报的是区段本身(`personaBase`),没有点。
  for (const section of ["schemaVersion", "subject", "personaBase", "statements"]) {
    assert.ok(fields.some((field) => field === section || field.startsWith(`${section}.`)),
      `${section} 那一段没报出来`);
  }
  assert.ok(result.problems.length >= 8, `只报了 ${result.problems.length} 条,太少了`);
});

test("preset 绑定有两种写法:裸 id 是全相,带 filter 的是一个侧面", () => {
  const bare = validateSelf(document({ presets: ["cordis-no-subagents"] }));
  assert.equal(bare.ok, true);
  assert.deepEqual(bare.self.bindings, [{ preset: "cordis-no-subagents" }]);

  const faceted = validateSelf(document({
    presets: [
      "cordis-no-subagents",
      { preset: "cordis-melchior", filter: { perspectives: ["superego"], tags: ["工作"] } },
    ],
  }));
  assert.equal(faceted.ok, true);
  assert.deepEqual(faceted.self.bindings, [
    { preset: "cordis-no-subagents" },
    { preset: "cordis-melchior", filter: { perspectives: ["superego"], tags: ["工作"] } },
  ]);
});

test("filter 只认 perspectives / tags,认不出的维度要报错而不是忽略", () => {
  const result = validateSelf(document({
    presets: [{ preset: "p", filter: { traits: ["C"] } }],
  }));
  // 身份不受影响——坏的只是那一条绑定。
  assert.equal(result.ok, true);
  assert.deepEqual(result.self.bindings, []);
  assert.deepEqual(rejections(result), [
    "presets[0].filter.traits: 认不出的过滤维度(目前只认 perspectives / tags)",
  ]);
});

test("filter 写坏了,那条绑定作废——**绝不退回全相**", () => {
  const result = validateSelf(document({
    presets: [
      { preset: "cordis-melchior", filter: { perspectives: ["melchior"] } }, // 视角名不对
      { preset: "cordis-casper", filter: { perspectives: [] } },             // 空数组
      { preset: "cordis-balthazar", filter: { tags: [""] } },                // 空标签
    ],
  }));
  assert.equal(result.ok, true, "身份是好的");
  assert.deepEqual(result.self.bindings, [], "三条绑定全都该作废,一条都不能变成全相");
  assert.equal(rejections(result).length, 3);
  assert.match(rejections(result)[0], /presets\[0\]\.filter\.perspectives\[0\].*melchior/);
  assert.match(rejections(result)[1], /presets\[1\]\.filter\.perspectives: 写了就必须是非空数组/);
  assert.match(rejections(result)[2], /presets\[2\]\.filter\.tags\[0\]: 必须是非空字符串/);
});

test("绑定里认不出的键也要报错,并且丢掉那一条", () => {
  const result = validateSelf(document({
    presets: [{ preset: "p", filter: { perspectives: ["id"] }, note: "顺手写的" }],
  }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.self.bindings, []);
  assert.match(rejections(result)[0], /presets\[0\]\.note: 认不出的键/);
});

test("绑定的 preset 字段必填、必须是合法 id、不能重复", () => {
  const missing = validateSelf(document({ presets: [{ filter: { perspectives: ["id"] } }] }));
  assert.equal(missing.ok, true);
  assert.deepEqual(missing.self.bindings, []);
  assert.match(rejections(missing)[0], /presets\[0\]\.preset: 不是合法的 preset id/);

  const bad = validateSelf(document({ presets: ["Not Valid"] }));
  assert.equal(bad.ok, true);
  assert.deepEqual(bad.self.bindings, []);
  assert.match(rejections(bad)[0], /presets\[0\]: 不是合法的 preset id/);

  const dup = validateSelf(document({ presets: ["a", { preset: "a", filter: { perspectives: ["id"] } }] }));
  assert.equal(dup.ok, true);
  assert.deepEqual(dup.self.bindings, [{ preset: "a" }]);
  assert.match(rejections(dup)[0], /presets\[1\]: 重复:a/);
});

test("presets 本身不是数组时,那是身份级错误", () => {
  const result = validateSelf(document({ presets: "cordis-no-subagents" }));
  assert.equal(result.ok, false);
  assert.deepEqual(messages(result), ["presets: 必须是数组"]);
});

/** 一份问卷的自我介绍。读它的是 LLM,所以名字和描述都得有。 */
const IPIP = { name: "IPIP-NEO-120", description: "五级 Likert 自评量表,120 题,测大五人格。" };

/** 大五五个维度,顺序固定。 */
const DOMAINS = ["O", "C", "E", "A", "N"];

/**
 * 120 条合法的 IPIP 答案——**自描述**,没有题号。
 *
 * 形状照抄 IPIP 官方公布的题目表:每个子维度 4 题,正反向组成逐个子维度对齐
 * (`IPIP_KEYING_BY_FACET`)。**不能图省事用"前 55 条反向"这种均匀图案**——
 * 那样总数虽然也是 55,但每个子维度的方向是错的,适配器就该把它拦下来。
 */
function fullAnswers() {
  const list = [];
  for (const [short, [plus, minus]] of Object.entries(IPIP_KEYING_BY_FACET)) {
    const domain = short[0];
    const facet = Number(short[1]);
    for (let i = 0; i < plus; i += 1) {
      list.push({ text: `${short} 正向第 ${i + 1} 题`, score: ((i + facet) % 5) + 1, domain, facet, keyed: "plus" });
    }
    for (let i = 0; i < minus; i += 1) {
      list.push({ text: `${short} 反向第 ${i + 1} 题`, score: ((i + facet) % 5) + 1, domain, facet, keyed: "minus" });
    }
  }
  return list;
}

test("问卷和答案都可以不写(还没做),写了就要成对", () => {
  assert.equal(validateSelf(document()).ok, true);
  assert.equal(validateSelf(document({ questionnaire: IPIP })).ok, true);
  assert.equal(validateSelf(document({ questionnaire: IPIP, answers: fullAnswers() })).ok, true);
});

test("有答案就必须说清是哪一份问卷——不然这堆答案没法读", () => {
  const result = validateSelf(document({ answers: fullAnswers() }));
  assert.equal(result.ok, false);
  assert.deepEqual(messages(result),
    ["questionnaire: 有 answers 就必须写 questionnaire——不然不知道答的是哪一份问卷"]);
});

test("问卷名和类型描述都必填——读它的是 LLM,不是写死的解析器", () => {
  assert.match(messages(validateSelf(document({ questionnaire: { description: "什么什么量表" } }))).join("\n"),
    /questionnaire\.name: 不能为空/);
  assert.match(messages(validateSelf(document({ questionnaire: { name: "某问卷" } }))).join("\n"),
    /questionnaire\.description: 不能为空/);
});

test("答案必须带题干——离开题库还能读懂", () => {
  const noText = fullAnswers();
  delete noText[0].text;
  const result = validateSelf(document({ questionnaire: IPIP, answers: noText }));
  assert.equal(result.ok, false);
  assert.match(messages(result).join("\n"), /answers\[0\]\.text: 不能为空/);
});

test("条目自带的属性一律保留——核心不认识它们也不该拦", () => {
  // 这是"数据必须自描述"的落点:一条作答要能独立读懂、独立算分,就得自带
  // 它那份问卷需要的属性。核心要是把不认识的键拦掉,就等于逼着属性去别处安家,
  // 而"属性在别处 + 靠序号去查"正是要根除的做法。
  const withExtra = fullAnswers();
  withExtra[1] = { ...withExtra[1], weight: 0.5 };
  const result = validateSelf(document({ questionnaire: IPIP, answers: withExtra }));
  assert.equal(result.ok, true, "不认识的多余属性不该被拒");
  assert.equal(result.self.answers[1].weight, 0.5, "属性要原样留着");
});

// ---- 形式校验:对所有问卷都一样 ----

test("形式校验:题干非空;值只能是字符串、数字或布尔", () => {
  // 对象和数组不行——那不是"一个值",那是一团没有约定的东西,
  // 而一条作答要能被人一眼读懂。
  const objectValue = fullAnswers();
  objectValue[11] = { ...objectValue[11], score: { 分: 4 } };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: objectValue }))).join("\n"),
    /answers\[11\]\.score: 值只能是字符串、数字或布尔/);

  const arrayValue = fullAnswers();
  arrayValue[7] = { ...arrayValue[7], score: [4] };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: arrayValue }))).join("\n"),
    /answers\[7\]\.score: 值只能是字符串、数字或布尔/);
});

test("**核心不要求值是正整数**——要求了就等于把五级量表钉进了核心", () => {
  // DND 角色卡的阵营填的是「中立善良」,角色名是一串字,力量是 16。
  // 核心只该保证"这条作答自己读得懂";值是什么意思、合不合法,是**那份问卷**的事。
  // 这里用一份**没有适配器**的问卷,单看核心的形式规则。
  const mixed = [
    { text: "角色名", score: "塔洛斯·夜风" },
    { text: "阵营", score: "中立善良" },
    { text: "力量", score: 16 },
    { text: "是否熟练", score: true },
    { text: "还没填的" },
  ];
  const result = validateSelf(document({
    questionnaire: { name: "没有适配器的问卷", description: "测试用" },
    answers: mixed,
  }));
  assert.equal(result.ok, true);
  assert.equal(result.self.answers[3].score, true, "布尔也是标量,照原样留下");
  assert.equal("score" in result.self.answers[4], false, "没填就不留 score 这个键");
});

test("**IPIP 自己会拦住非 1~5 的值**——形式放宽不等于实质放宽", () => {
  const wrong = fullAnswers();
  wrong[3] = { ...wrong[3], score: "中立善良" };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: wrong }))).join("\n"),
    /超出 1~5/);
});

test("**未作答是正当状态,不是错误**——一份没答完的问卷照样存得下来", () => {
  // 哥纠正过的:一开始织把 score 写成必填,于是"这题我看到了、还没答"根本表达不出来,
  // 整份问卷在答完之前存不下来——中途一走神就全丢。
  // 没答完是「没完成」,不是「不合法」,这两件事必须分开。
  const half = fullAnswers();
  for (let i = 0; i < 60; i += 1) delete half[i].score;

  const result = validateSelf(document({ questionnaire: IPIP, answers: half }));
  assert.equal(result.ok, true, "填了一半的问卷,结构仍然合法");
  assert.equal(result.self.answers.length, 120, "没答的题**依然在**——条目在就说明这题属于这份问卷");
  assert.equal("score" in result.self.answers[0], false, "没分就不该留 score 这个键,不能拿 0 冒充");
  assert.equal(result.self.answers[119].score, half[119].score, "答了的题分值原样保留");
});

test("answers 不是数组时是身份级错误", () => {
  const result = validateSelf(document({ questionnaire: IPIP, answers: "一堆答案" }));
  assert.equal(result.ok, false);
  assert.deepEqual(messages(result), ["answers: 必须是数组(每条至少 { text },可带 score 和属性)"]);
});

// ---- 实质校验:按问卷名查适配器 ----

test("注册过的问卷做实质校验:IPIP-NEO-120 查题数、分值、条目属性", () => {
  const short = fullAnswers().slice(0, 119);
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: short }))).join("\n"),
    /answers: IPIP-NEO-120 应该是 120 题,实际 119 题/);

  const over = fullAnswers();
  over[9] = { ...over[9], score: 6 };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: over }))).join("\n"),
    /answers\[9\]\.score: .*的分值 6 超出 1~5/);

  const badDomain = fullAnswers();
  badDomain[3] = { ...badDomain[3], domain: "X" };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: badDomain }))).join("\n"),
    /answers\[3\]\.domain: domain 必须是 O\/C\/E\/A\/N 之一/);

  const badFacet = fullAnswers();
  badFacet[4] = { ...badFacet[4], facet: 9 };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: badFacet }))).join("\n"),
    /answers\[4\]\.facet: facet 必须是 1~6/);

  const badKeyed = fullAnswers();
  badKeyed[5] = { ...badKeyed[5], keyed: "maybe" };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: badKeyed }))).join("\n"),
    /answers\[5\]\.keyed: keyed 必须是 plus 或 minus/);
});

test("**分布核对从条目属性数出来,不需要题库**——这就是自描述换来的", () => {
  // 把一条从 N1 挪到 N2:N1 少一条、N2 多一条,分布就该报出来。
  // 以前这条查不了(要对照题库),现在能查——因为属性就在条目上。
  const moved = fullAnswers();
  const one = moved.find((item) => item.domain === "N" && item.facet === 1);
  one.facet = 2;
  const text = messages(validateSelf(document({ questionnaire: IPIP, answers: moved }))).join("\n");
  assert.match(text, /子维度 N1_Anxiety 应该有 4 题,实际 3 题/);
  assert.match(text, /子维度 N2_Anger 应该有 4 题,实际 5 题/);

  // 反向题数同理——以前只能"计分的时候自然会核对"。
  const flipped = fullAnswers();
  const minusAt = flipped.findIndex((item) => item.keyed === "minus");
  flipped[minusAt] = { ...flipped[minusAt], keyed: "plus" };
  assert.match(messages(validateSelf(document({ questionnaire: IPIP, answers: flipped }))).join("\n"),
    /反向计分的题应该有 55 道,实际 54 道/);
});

test("**逐子维度的正反向组成要对照 IPIP 官方题目表**——只查总数抓不出结构错", () => {
  // 把 N1(官方 4 正 0 反)和 A2(官方 0 正 4 反)各挪一道:N1 变 3/1、A2 变 1/3。
  // 反向总数**仍然是 55**,每个子维度的题数**仍然是 4**——只有逐子维度的组成变了。
  // 这正是"只查总数"抓不出来的那类错:每个子维度的方向都错了,分数随之全错,
  // 而文件照样装载、数字看着正常。
  const moved = fullAnswers();
  moved.find((item) => item.domain === "N" && item.facet === 1).keyed = "minus";
  moved.find((item) => item.domain === "A" && item.facet === 2).keyed = "plus";
  const text = messages(validateSelf(document({ questionnaire: IPIP, answers: moved }))).join("\n");
  assert.match(text, /子维度 N1_Anxiety 的正反向组成应该是 4 正向 \/ 0 反向,实际 3 正向 \/ 1 反向/);
  assert.match(text, /子维度 A2_Morality 的正反向组成应该是 0 正向 \/ 4 反向,实际 1 正向 \/ 3 反向/);
  // 总数那条**不该**报——它确实还是 55。这就是"总数对、结构错"的要害。
  assert.doesNotMatch(text, /反向计分的题应该有/);
});

test("适配器的 score 只吃答案:不看题号、不查题库,同一输入永远同一输出", () => {
  const answers = fullAnswers();
  const result = scoreQuestionnaire("IPIP-NEO-120", answers);
  assert.ok(result, "IPIP-NEO-120 应该能算分");
  assert.deepEqual(Object.keys(result.traits).sort(), ["A", "C", "E", "N", "O"]);
  assert.equal(Object.keys(result.facets).length, 30);
  for (const value of Object.values(result.traits)) {
    assert.ok(value >= 0 && value <= 1, `trait 应在 0~1,实际 ${value}`);
  }

  // **题干改了不影响分**——判据是属性,不是"第几条"。
  // 这条正是"不靠序号"的回归:只要属性在,叫什么名字都算得出同一个结果。
  const renamed = answers.map((item) => ({ ...item, text: `换个说法:${item.text}` }));
  assert.deepEqual(scoreQuestionnaire("IPIP-NEO-120", renamed), result);

  // 顺序打乱也一样。
  const shuffled = [...answers].reverse();
  assert.deepEqual(scoreQuestionnaire("IPIP-NEO-120", shuffled), result);
});

test("答案不够时 score 直接抛,不给一个能用的错数", () => {
  // 归一化除的是固定题数,所以少几条**不会报错、只会悄悄算出偏小的分**。
  // 那是最难发现的一类错:文件照样装载,数字看着正常。
  assert.throws(
    () => scoreQuestionnaire("IPIP-NEO-120", fullAnswers().slice(0, 119)),
    /算不出可靠的分/,
  );
});

test("**没答完**和**结构不对**报出来的是两件事,不能混", () => {
  // 写配置的人看到"算不出分"会以为是数据坏了;其实是自己还没填完。
  // 这两句话必须分得开,否则他就要去查一个根本不存在的问题。
  const half = fullAnswers();
  for (let i = 0; i < 60; i += 1) delete half[i].score;
  assert.throws(
    () => scoreQuestionnaire("IPIP-NEO-120", half),
    /还有 60 题没作答,算不出分/,
  );
  // 而没答完的问卷**结构本身是对的**——校验不该报错。
  assert.equal(validateSelf(document({ questionnaire: IPIP, answers: half })).ok, true);
});

test("没注册适配器的问卷没有 score,不会假装能算", () => {
  assert.equal(scoreQuestionnaire("没人注册过的问卷", fullAnswers()), undefined);
});

test("**没注册过的问卷只做形式校验**——别人的问卷不该被 IPIP 的形状卡住", () => {
  // 六级的、只有 3 条的、甚至不是人格量表的——都该进得来。
  // 用一个永远没人注册的名字,免得和下面那条注册用例互相影响。
  const dnd = { name: "某个还没人写适配器的问卷", description: "六级量表(1~6),三条。" };
  const answers = [
    { text: "力量", score: 6 },
    { text: "敏捷", score: 1 },
    { text: "体质", score: 4 },
  ];
  const result = validateSelf(document({ questionnaire: dnd, answers }));
  assert.equal(result.ok, true, "3 条、分值到 6——形式校验照样放行");
  assert.equal(result.self.answers.length, 3);

  // 但形式还是要管:题干不能空。
  const broken = validateSelf(document({ questionnaire: dnd, answers: [{ score: 3 }] }));
  assert.equal(broken.ok, false);
  assert.match(messages(broken).join("\n"), /answers\[0\]\.text: 不能为空/);
});

test("适配器能从外面注册进来——这才是「适配器」而不是换了件衣服的硬编码", () => {
  registerQuestionnaire({
    name: "DND-5E-角色卡",
    description: "六级量表(1~6)的六项属性。",
    validate(answers) {
      const problems = [];
      if (answers.length !== 6) {
        problems.push({ field: "answers", message: `角色卡应该是 6 项属性,实际 ${answers.length} 项` });
      }
      for (const [index, answer] of answers.entries()) {
        if (answer.score > 6) {
          problems.push({ field: `answers[${index}].score`, message: `${answer.text} 超出 1~6` });
        }
      }
      return problems;
    },
  });

  const dnd = { name: "DND-5E-角色卡", description: "六级量表(1~6)的六项属性。" };
  const six = [
    { text: "力量", score: 6 }, { text: "敏捷", score: 1 },
    { text: "体质", score: 4 }, { text: "智力", score: 2 },
    { text: "感知", score: 3 }, { text: "魅力", score: 5 },
  ];
  assert.equal(validateSelf(document({ questionnaire: dnd, answers: six })).ok, true);

  // 注册之后就能报出**这份问卷的**规则,而且落到具体字段上。
  const few = six.slice(0, 5);
  assert.match(messages(validateSelf(document({ questionnaire: dnd, answers: few }))).join("\n"),
    /answers: 角色卡应该是 6 项属性,实际 5 项/);

  const tooHigh = six.map((item, index) => (index === 4 ? { ...item, score: 7 } : item));
  assert.match(messages(validateSelf(document({ questionnaire: dnd, answers: tooHigh }))).join("\n"),
    /answers\[4\]\.score: 感知 超出 1~6/);
});
