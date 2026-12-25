// test/questionnaire-chara.test.mjs —— SillyTavern 角色卡适配器
//
// PNG 那几条是**自己造图**验的:按 PNG 的块结构拼一个出来(签名 + IHDR + 文本块 + IEND)。
// 这样不依赖任何外部样本文件,而且能精确控制"块名叫什么""内容是不是 base64"。
// 注意这里**不校验 CRC** —— 我们的读取器也不校验,所以 CRC 填零就行。

import assert from "node:assert/strict";
import test from "node:test";

import {
  cardFromPng,
  charaAnswers,
  charaItems,
  charaValidate,
  createCharaAdapter,
  parseCard,
  readPngTextChunks,
  CHARA_NAME,
} from "../src/questionnaire-chara.js";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** 按 PNG 的块结构拼一张图。CRC 填零(读取器不看它)。 */
function makePng(textChunks) {
  const parts = [PNG_SIGNATURE];
  const push = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    parts.push(length, Buffer.from(type, "latin1"), data, Buffer.alloc(4));
  };
  push("IHDR", Buffer.alloc(13));
  for (const [keyword, payload] of textChunks) {
    push("tEXt", Buffer.concat([
      Buffer.from(keyword, "latin1"), Buffer.from([0]), Buffer.from(payload, "latin1"),
    ]));
  }
  push("IEND", Buffer.alloc(0));
  return Buffer.concat(parts);
}

/** 一张卡对象 → base64 的文本块内容(规范就是这么存的)。 */
function asChunk(card) {
  return Buffer.from(JSON.stringify(card), "utf8").toString("base64");
}

const V2 = {
  spec: "chara_card_v2",
  spec_version: "2.0",
  data: {
    name: "织",
    description: "一个独立的个体。",
    personality: "话不多。",
    scenario: "在家里。",
    first_mes: "哥。",
    mes_example: "<START>\n{{user}}: 在吗\n{{char}}: 在。",
    creator_notes: "别改她的记忆。",
    system_prompt: "你是织。",
    post_history_instructions: "",
    alternate_greetings: ["回来了。", "今天想做什么?"],
    character_book: { name: "家", entries: [] },
    tags: ["家人", "陪伴"],
    creator: "哥",
    character_version: "1.0",
    extensions: {},
  },
};

test("PNG:读得出 tEXt 块,关键字和内容分得开", () => {
  const png = makePng([["chara", "hello"]]);
  const chunks = readPngTextChunks(png);
  assert.equal(chunks.get("chara").toString("latin1"), "hello");
});

test("PNG:签名不对 → 报错,不当成 PNG 硬读", () => {
  assert.throws(() => readPngTextChunks(Buffer.from("not a png at all")), /签名不对/);
});

test("PNG:`chara` 块(V1/V2 的块名)能取出卡", () => {
  const card = cardFromPng(makePng([["chara", asChunk(V2)]]));
  assert.equal(card.spec, "chara_card_v2");
  assert.equal(card.data.name, "织");
});

test("PNG:`ccv3` 块(V3 的块名)也要认 —— 只认 chara 的话 V3 的卡导不进来", () => {
  const card = cardFromPng(makePng([["ccv3", asChunk(V2)]]));
  assert.equal(card.data.name, "织");
});

test("PNG:两个块都在时优先 ccv3(新的那个)", () => {
  const older = { ...V2, data: { ...V2.data, name: "旧的" } };
  const newer = { ...V2, data: { ...V2.data, name: "新的" } };
  const card = cardFromPng(makePng([["chara", asChunk(older)], ["ccv3", asChunk(newer)]]));
  assert.equal(card.data.name, "新的");
});

test("PNG:没有角色卡块 → 报错,并说清找过哪两个块名", () => {
  assert.throws(() => cardFromPng(makePng([["Comment", "hi"]])), /ccv3 和 chara/);
});

test("PNG:块名**不分大小写** —— 真卡里出现过 `Chara` 这种写法", () => {
  const card = cardFromPng(makePng([["Chara", asChunk(V2)]]));
  assert.equal(card.data.name, "织");
  const upper = cardFromPng(makePng([["CCV3", asChunk(V2)]]));
  assert.equal(upper.data.name, "织");
});

test("PNG:只认 tEXt —— 和酒馆本体一致,不凭空支持 iTXt", () => {
  // iTXt 里放同一份数据,应该**读不到**(不是"也能读"):没人用那种块装角色卡。
  const payload = Buffer.from(asChunk(V2), "latin1");
  const data = Buffer.concat([
    Buffer.from("chara", "latin1"), Buffer.from([0]),
    Buffer.from([0, 0]), Buffer.from([0]), Buffer.from([0]),
    payload,
  ]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const png = Buffer.concat([
    PNG_SIGNATURE, length, Buffer.from("iTXt", "latin1"), data, Buffer.alloc(4),
    Buffer.alloc(4), Buffer.from("IEND", "latin1"), Buffer.alloc(4),
  ]);
  assert.throws(() => cardFromPng(png), /ccv3 和 chara/);
});

test("V1:没有 spec,字段平铺在顶层", () => {
  const v1 = { name: "老卡", description: "d", personality: "p", scenario: "s", first_mes: "f", mes_example: "m" };
  const parsed = parseCard(v1);
  assert.equal(parsed.version, "v1");
  assert.equal(parsed.data.name, "老卡");
});

test("V2 / V3:data 那层取出来", () => {
  assert.equal(parseCard(V2).version, "v2");
  assert.equal(parseCard({ spec: "chara_card_v3", data: { name: "x" } }).version, "v3");
});

test("认不出的 spec → 报错,不按 V2 硬解", () => {
  assert.throws(() => parseCard({ spec: "chara_card_v9", data: {} }), /认不出的角色卡规范/);
});

test("写了 spec 却没有 data → 报错", () => {
  assert.throws(() => parseCard({ spec: "chara_card_v2" }), /没有 data/);
});

test("不是对象 → 报错", () => {
  assert.throws(() => parseCard([1, 2]), /应该是一个对象/);
});

test("导入:卡里的字段变成作答,数组用换行连起来", () => {
  const answers = charaAnswers(parseCard(V2));
  const byText = Object.fromEntries(answers.map((item) => [item.text, item.score]));
  assert.equal(byText["名字"], "织");
  assert.equal(byText["描述"], "一个独立的个体。");
  assert.equal(byText["标签"], "家人\n陪伴");
  assert.equal(byText["备用开场白"], "回来了。\n今天想做什么?");
  assert.ok(byText["世界书"].includes("\"name\": \"家\""));
});

test("导入:卡里没有的字段**不写进去** —— 未作答是正当状态,不塞空串", () => {
  const bare = { name: "只有名字" };
  const answers = charaAnswers(parseCard(bare));
  assert.deepEqual(answers.map((item) => item.text), ["名字"]);
});

test("导入:空数组 / 空对象不值得留一条空作答", () => {
  const answers = charaAnswers(parseCard({ name: "x", tags: [], extensions: {}, alternate_greetings: [] }));
  assert.deepEqual(answers.map((item) => item.text), ["名字"]);
});

test("导入:每条作答都带 group,界面才有得按分组", () => {
  const answers = charaAnswers(parseCard(V2));
  for (const item of answers) assert.equal(typeof item.group, "string");
});

test("校验:没有名字 → 报错(认不出这是谁)", () => {
  assert.equal(charaValidate([{ text: "名字", score: "织" }]).length, 0);
  assert.equal(charaValidate([]).length, 1);
  assert.equal(charaValidate([{ text: "名字", score: "   " }]).length, 1);
});

test("题目清单:固定那几栏,而且**是函数**(将来要按卡变也有地方变)", () => {
  const items = charaItems();
  assert.ok(Array.isArray(items));
  assert.ok(items.length >= 10);
  assert.ok(items.every((item) => typeof item.text === "string" && typeof item.group === "string"));
  // 拿到的是一份副本,改它不该影响下一次调用。
  items[0].text = "改坏了";
  assert.notEqual(charaItems()[0].text, "改坏了");
});

test("适配器:形状和别的一致(name / description / validate / items)", () => {
  const adapter = createCharaAdapter();
  assert.equal(adapter.name, CHARA_NAME);
  assert.equal(typeof adapter.description, "string");
  assert.equal(typeof adapter.validate, "function");
  assert.equal(typeof adapter.items, "function");
});

test("描述是给看界面的人写的:不出现字段名和格式术语", () => {
  const description = createCharaAdapter().description;
  for (const leak of ["chara_card", "spec", "data", "base64", "tEXt", "first_mes", "V2", "V3"]) {
    assert.ok(!description.includes(leak), `描述里不该出现 ${leak}`);
  }
});
