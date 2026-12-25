// src/questionnaire-chara.js —— SillyTavern 角色卡,当一份问卷用
//
// ## 格式的出处与致谢
//
// 这个格式**不是我们定的**,是社区定的。**行为的准绳是酒馆本体**:
//
//   - **SillyTavern**(AGPL-3.0)—— https://github.com/SillyTavern/SillyTavern
//     读卡在 `src/character-card-parser.js`,校验在 `src/validator/TavernCardValidator.js`。
//     这份实现是照着它的**行为**写的(不是抄代码):
//       · 只认 `tEXt` 块,块名比对**不分大小写**
//       · `ccv3`(V3)优先于 `chara`(V1/V2)
//       · 块里是 **base64** 的 JSON
//       · 导出时两个块都写,所以一张新卡里两份数据并存
//   - 格式的规范文本另有一份社区文档(`malfoyslastname/character-card-spec-v2`),
//     但**那个仓库没有许可证** —— 所以这里以酒馆本体的实现为准,不去引它。
//
// 没有抄任何一份实现的代码,所以马杜克仍然是 MIT。
//
// ## 三种形态,判据是 `spec` 字段
//
//   V1   **没有 `spec`**,六个字段平铺在顶层:
//        name / description / personality / scenario / first_mes / mes_example
//   V2   { spec: "chara_card_v2", spec_version: "2.0", data: { ...上面六个 + 更多 } }
//   V3   { spec: "chara_card_v3", ... };PNG 里的块名是 `ccv3`
//
// ## 两种容器
//
//   .json —— 就是那份对象
//   .png  —— **同一份 JSON,base64 之后塞在 PNG 的 `tEXt` 文本块里**
//
// ## 和量表、和 DND 卡的区别
//
// 角色卡是**一份现成的文档**,一次导入,不是一道道答出来的。
// 所以这里的形状和 `questionnaire-dnd.js` 一样:题目清单是固定的那几栏,
// 值从文件里读出来。

/** 这份问卷的名字——self.yaml 的 `questionnaire.name` 要用这个。 */
export const CHARA_NAME = "SillyTavern-Character-Card";

/** PNG 的八字节签名。 */
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * 角色卡的字段表。
 *
 * 和 DND 那份一样:`group` 只是**给界面分组用的一个属性**,界面按它分组、不写死分组。
 * 每项**不带序号**:题目就是题干。
 *
 * `multiline` 是**分类**:这一栏是一段话,还是几个字。
 * 角色卡里大半字段是整段文字(描述、开场白、对话示例),给它们单行框没法读也没法改。
 * 但**不写"要几行"** —— 条目不知道答案会有多长,那是长度不是分类。
 *
 * 顺序按"读一张卡的人会怎么读":先知道是谁,再读人设,再读对话,最后是附加数据。
 */
export const CHARA_FIELDS = [
  { text: "名字", group: "身份" },
  { text: "创作者", group: "身份" },
  { text: "角色版本", group: "身份" },
  { text: "标签", group: "身份", multiline: true },
  { text: "创作者笔记", group: "身份", multiline: true },

  { text: "描述", group: "人设", multiline: true },
  { text: "性格", group: "人设", multiline: true },
  { text: "场景", group: "人设", multiline: true },

  { text: "开场白", group: "对话", multiline: true },
  { text: "备用开场白", group: "对话", multiline: true },
  { text: "对话示例", group: "对话", multiline: true },

  { text: "系统提示词", group: "提示词", multiline: true },
  { text: "历史后指令", group: "提示词", multiline: true },

  // 这两个是 JSON,现在先用多行框凑合;专门的 JSON 编辑器晚点再说。
  { text: "世界书", group: "附加", multiline: true },
  { text: "扩展字段", group: "附加", multiline: true },
];

/** 题目清单。固定那几栏,不需要额外参数。 */
export function charaItems() {
  return CHARA_FIELDS.map((field) => ({ ...field }));
}

/**
 * 读 PNG 里的文本块。
 *
 * PNG 是一串块:每块 `长度(4) + 类型(4) + 数据 + CRC(4)`,全是大端。
 * 角色卡藏在 `tEXt` 块里,块名(keyword)是 `chara`(V1/V2)或 `ccv3`(V3)。
 *
 * **只认 `tEXt`**,和酒馆本体一致 —— 它也只读这一种。`iTXt` 理论上也能放文本,
 * 但没有人用它装角色卡,多写一条就是凭空造一个没人走的岔路。
 *
 * 块名**统一转小写**再存:真卡里出现过 `Chara` 这种写法,大小写敏感就会漏读。
 *
 * @param buffer - 整个 PNG 文件的字节。
 * @returns `Map<小写块名, 数据字节>`。
 */
export function readPngTextChunks(buffer) {
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("这不是 PNG:文件签名不对");
  }
  const chunks = new Map();
  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("latin1", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);

    if (type === "tEXt") {
      // tEXt 的数据是 `关键字\0正文`,两者都是 Latin-1。
      const nul = data.indexOf(0);
      if (nul < 0) throw new Error("tEXt 块里没有分隔符,不是合法的 PNG");
      chunks.set(data.toString("latin1", 0, nul).toLowerCase(), data.subarray(nul + 1));
    }

    offset += 12 + length;
    if (type === "IEND") break;
  }
  return chunks;
}

/**
 * 从一份 PNG 里取出角色卡对象。
 *
 * `ccv3` 优先于 `chara` —— 酒馆导出时**两个块都写**(V2 一份、V3 一份),
 * 读的时候要拿新的那份。
 *
 * @param buffer - 整个 PNG 文件的字节。
 * @returns 解析后的对象(还没规整成 V2 的形状)。
 */
export function cardFromPng(buffer) {
  const chunks = readPngTextChunks(buffer);
  for (const keyword of ["ccv3", "chara"]) {
    const raw = chunks.get(keyword);
    if (raw === undefined) continue;
    // 块里是 **base64** 的 JSON,不是明文。
    return JSON.parse(Buffer.from(raw.toString("latin1"), "base64").toString("utf8"));
  }
  throw new Error("PNG 里没有角色卡数据(找过 ccv3 和 chara 两个块)");
}

/**
 * 把 V1 / V2 / V3 规整成同一个形状。
 *
 * 判据是 `spec` 字段:没有它就是 V1,字段平铺在顶层。
 *
 * @param raw - 解析出来的对象。
 * @returns `{ version, data }`;`data` 一律是 V2 那层 `data` 的内容。
 */
export function parseCard(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("角色卡应该是一个对象");
  }
  if (raw.spec === undefined) return { version: "v1", data: raw };
  if (typeof raw.data !== "object" || raw.data === null) {
    throw new Error(`角色卡写了 spec=${raw.spec} 但没有 data`);
  }
  if (raw.spec === "chara_card_v2") return { version: "v2", data: raw.data };
  if (raw.spec === "chara_card_v3") return { version: "v3", data: raw.data };
  throw new Error(`认不出的角色卡规范:${JSON.stringify(raw.spec)}`);
}

/** 一个值该变成什么文本。数组用换行连起来,对象留 JSON,别的原样转字符串。 */
function asText(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.join("\n");
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}

/**
 * 把一张卡变成**作答数组**——就是导入。
 *
 * 卡里没有的字段**不写进去**(不是写空串):"未作答"是正当状态,
 * 写一堆空串反而把"这张卡本来就没有这一栏"这件事盖掉了。
 *
 * @param card - `parseCard()` 的结果。
 * @returns 自描述的作答数组。
 */
export function charaAnswers(card) {
  const d = card.data;
  const mapping = [
    ["名字", d.name],
    ["创作者", d.creator],
    ["角色版本", d.character_version],
    ["标签", d.tags],
    ["创作者笔记", d.creator_notes],
    ["描述", d.description],
    ["性格", d.personality],
    ["场景", d.scenario],
    ["开场白", d.first_mes],
    ["备用开场白", d.alternate_greetings],
    ["对话示例", d.mes_example],
    ["系统提示词", d.system_prompt],
    ["历史后指令", d.post_history_instructions],
    ["世界书", d.character_book],
    ["扩展字段", d.extensions],
  ];

  const answers = [];
  for (const [text, value] of mapping) {
    const asString = asText(value);
    if (asString === undefined) continue;
    // 空数组 / 空对象不值得留一条空作答。
    if (asString === "" || asString === "[]" || asString === "{}") continue;
    const field = CHARA_FIELDS.find((entry) => entry.text === text);
    // **整条字段抄进去**,不是只抄题干和分组 —— 条目自带的属性(`lines` 这些)
    // 是界面渲染的依据,漏掉它们界面就只能猜。
    answers.push({ ...field, score: asString });
  }
  return answers;
}

/**
 * 实质校验:一张卡至少得说清自己是谁。
 *
 * @param answers - 已解析的作答数组。
 * @returns 问题清单;空数组表示通过。
 */
export function charaValidate(answers) {
  const problems = [];
  const name = answers.find((item) => item.text === "名字");
  if (name === undefined || String(name.score).trim() === "") {
    problems.push({ field: "answers", message: "角色卡没有名字——认不出这是谁" });
  }
  return problems;
}

/**
 * 造一个可以直接注册进 marduk 的适配器。
 * @returns `{ name, description, validate, items }`。
 */
export function createCharaAdapter() {
  return {
    name: CHARA_NAME,
    // 这一段会**原样显示在界面上**,所以只写"这份问卷是什么"。
    // 格式细节、字段名、V1/V2/V3 的差别都写在上面那些注释里,不上界面。
    description: "SillyTavern 角色卡。一份现成的角色设定:人设描述、性格、场景、"
      + "开场白与对话示例,以及可选的系统提示词和世界书。",
    groups: [{ key: "group", label: "分组" }],
    validate: charaValidate,
    items: charaItems,
  };
}
