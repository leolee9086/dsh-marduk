// lib/questionnaire-dnd.js —— D&D 5e 人物角色卡,当一份问卷用
//
// ## 它为什么存在
//
// 它是**适配器范式的证明**:一份问卷不一定是心理量表。
// 角色卡一样是"一堆字段等你填",填完一样能变成描述一个人格的提示词。
// 这个文件就是那个反例——如果适配器只能装 IPIP,那它就不是适配器,是一个写死的分支。
//
// 它**故意**用满三种输入形态,把界面的通用性逼出来:
//   - 文本(角色名、背景)
//   - 单选(阵营、种族、职业)
//   - 数值(属性 3~18、技能调整值、生命值)
// 界面**不许**假设某个问卷是五级量表。
//
// ## 字段怎么描述自己
//
// 每个字段自带它要怎么填:
//   `options: [...]`  单选,存的是**选项文本本身**(不是下标——下标是位置不是身份)
//   `min` / `max`     数值范围
//   都没有            文本
// 这就是"属性描述属于数据"那条规矩的落点:界面照着渲染,不自己认字段名。
//
// ## 导入
//
// `readSheet(text)` 吃一份**经典的角色卡文本**(`字段名: 值`,一行一个字段),
// 吐出自描述的作答数组。认不出的字段名**直接报错**,不猜——
// 猜错的话,一张卡会静悄悄变成另一张卡。
//
// 参考:D&D 5e 玩家手册(角色卡与技能表)。

/** 这份问卷的名字——self.yaml 的 `questionnaire.name` 要用这个。 */
export const DND_NAME = "DND5E-Character-Sheet";

/** 九阵营。顺序按 5e 玩家手册的排法。 */
const ALIGNMENTS = [
  "守序善良", "中立善良", "混乱善良",
  "守序中立", "绝对中立", "混乱中立",
  "守序邪恶", "中立邪恶", "混乱邪恶",
];

const RACES = ["矮人", "精灵", "半身人", "人类", "龙裔", "侏儒", "半精灵", "半兽人", "提夫林"];

const CLASSES = [
  "野蛮人", "吟游诗人", "牧师", "德鲁伊", "战士", "武僧",
  "圣武士", "游侠", "盗贼", "术士", "邪术师", "法师",
];

/** 六属性。5e 的典型区间是 3~18(种族加值可到 20)。 */
const ABILITIES = ["力量", "敏捷", "体质", "智力", "感知", "魅力"];

/** 十八项技能,按 5e 的关联属性分组。 */
const SKILLS = [
  "运动", "杂技", "巧手", "隐匿",
  "奥秘", "历史", "调查", "自然", "宗教",
  "驯兽", "洞悉", "医药", "察觉", "生存",
  "欺瞒", "威吓", "表演", "说服",
];

/**
 * 角色卡的字段表。
 *
 * `group` 只是**给界面分组用的一个属性**——界面按它分组,不写死分组。
 * 每项**不带序号**:题目就是题干。
 */
export const DND_FIELDS = [
  { text: "角色名", group: "身份" },
  { text: "玩家", group: "身份" },
  { text: "种族", group: "身份", options: RACES },
  { text: "职业", group: "身份", options: CLASSES },
  { text: "等级", group: "身份", min: 1, max: 20 },
  { text: "背景", group: "身份" },
  { text: "阵营", group: "身份", options: ALIGNMENTS },
  { text: "经验值", group: "身份", min: 0, max: 355000 },

  ...ABILITIES.map((text) => ({ text, group: "属性", min: 1, max: 30 })),
  ...SKILLS.map((text) => ({ text, group: "技能", min: -5, max: 20 })),

  { text: "熟练加值", group: "战斗", min: 2, max: 6 },
  { text: "护甲等级", group: "战斗", min: 0, max: 40 },
  { text: "先攻", group: "战斗", min: -5, max: 20 },
  { text: "速度", group: "战斗", min: 0, max: 200 },
  { text: "生命值上限", group: "战斗", min: 0, max: 999 },
  { text: "当前生命", group: "战斗", min: -99, max: 999 },
  { text: "临时生命", group: "战斗", min: 0, max: 999 },
  { text: "被动感知", group: "战斗", min: 0, max: 40 },
  { text: "特性与专长", group: "描述" },
  { text: "装备", group: "描述" },
  { text: "外貌", group: "描述" },
  { text: "性格", group: "描述" },
  { text: "理想", group: "描述" },
  { text: "羁绊", group: "描述" },
  { text: "弱点", group: "描述" },
];

/** 字段名 → 定义,给导入用。 */
const BY_TEXT = new Map(DND_FIELDS.map((field) => [field.text, field]));

/**
 * 数值字段的边界——列表里没写 `min`/`max` 的文本字段不受检。
 * @param field - 字段定义。
 * @returns 人话,或 `""`。
 */
function describeBounds(field) {
  if (Array.isArray(field.options)) return `可选:${field.options.join(" / ")}`;
  if (field.min !== undefined || field.max !== undefined) {
    return `范围 ${field.min ?? "?"}~${field.max ?? "?"}`;
  }
  return "文本";
}

/**
 * 造一份**空白**角色卡(题目清单)。
 *
 * 返回条目只带题干和"怎么填"的说明,**没有值**——这就是一份新问卷的样子。
 *
 * @param request - `{ locale }`;语言必填,不支持就抛(题目文本就是身份)。
 * @returns 条目数组。
 * @throws 没给 locale、或那个语言没有这道卡时。
 */
export function dndItems(request = {}) {
  const locale = typeof request.locale === "string" ? request.locale.trim().toLowerCase() : "";
  if (locale === "") {
    throw new Error("要新建一份 DND 角色卡,必须说明要哪种语言(条目文本就是它的身份)");
  }
  if (!locale.startsWith("zh")) {
    throw new Error(`DND5E-Character-Sheet 目前只有中文卡(zh);收到了 locale=${JSON.stringify(request.locale)}`);
  }
  // 拷一份给出去——别让调用方拿到的对象和模块里那份共享引用。
  return DND_FIELDS.map((field) => {
    const entry = { text: field.text, group: field.group };
    if (Array.isArray(field.options)) entry.options = [...field.options];
    if (field.min !== undefined) entry.min = field.min;
    if (field.max !== undefined) entry.max = field.max;
    return entry;
  });
}

/**
 * 校验一份角色卡。
 *
 * 只查**这份卡自己的规矩**:认得出的字段、值与它的填法对得上、必填项在。
 * **不查"填得多不多"**——一张填了一半的卡是"没完成",不是"不合法"。
 *
 * @param answers - 自描述的作答数组。
 * @returns 问题数组;没问题就是空数组。
 */
export function dndValidate(answers) {
  const problems = [];
  if (!Array.isArray(answers)) {
    return [{ field: "answers", message: "必须是数组" }];
  }
  const seen = new Set();
  for (const [index, answer] of answers.entries()) {
    const field = `answers[${index}]`;
    const known = BY_TEXT.get(answer?.text);
    if (known === undefined) {
      problems.push({ field: `${field}.text`, message: `不是这张卡上的字段:${JSON.stringify(answer?.text)}(认不出的字段不猜)` });
      continue;
    }
    if (seen.has(answer.text)) {
      problems.push({ field: `${field}.text`, message: `字段「${answer.text}」重复了` });
      continue;
    }
    seen.add(answer.text);
    // 没填是"没完成",放过。
    if (answer.score === undefined) continue;
    if (Array.isArray(known.options)) {
      if (!known.options.includes(answer.score)) {
        problems.push({ field: `${field}.score`, message: `「${answer.text}」只能是 ${describeBounds(known)};实际 ${JSON.stringify(answer.score)}` });
      }
      continue;
    }
    if (known.min !== undefined || known.max !== undefined) {
      if (typeof answer.score !== "number" || !Number.isFinite(answer.score)) {
        problems.push({ field: `${field}.score`, message: `「${answer.text}」要一个数(${describeBounds(known)});实际 ${JSON.stringify(answer.score)}` });
      } else if ((known.min !== undefined && answer.score < known.min) || (known.max !== undefined && answer.score > known.max)) {
        problems.push({ field: `${field}.score`, message: `「${answer.text}」${describeBounds(known)};实际 ${answer.score}` });
      }
      continue;
    }
    // 文本字段只要是标量就行。
    if (typeof answer.score === "object" && answer.score !== null) {
      problems.push({ field: `${field}.score`, message: `「${answer.text}」是文本字段,不能是对象或数组` });
    }
  }
  return problems;
}

/**
 * 从一份**经典角色卡文本**读出一张卡。
 *
 * 格式就是角色卡本来的样子,一行一个字段:
 *
 * ```
 * 角色名: 塔洛斯·夜风
 * 阵营: 中立善良
 * 力量: 16
 * ```
 *
 * 规则:
 *   - 认不出的字段名 → **报错**(`problems` 里带行号)。猜的话,一张卡会静悄悄变成另一张卡。
 *   - 值怎么解释由字段自己说:有 `options` 的按选项文本,有 `min`/`max` 的转成数,其余当文本。
 *   - 没写的字段**照样在**,只是没有值——"没填"是没完成,不是不合法。
 *   - 卡上没有的字段、卡上重复的字段都报出来。
 *
 * @param text - 角色卡文本。
 * @returns `{ answers, problems }`;`problems` 非空时 `answers` 不可信,别用。
 */
export function readSheet(text) {
  const problems = [];
  const lines = String(text ?? "").split(/\r?\n/);
  const filled = new Map();

  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#")) continue;
    const at = line.indexOf(":");
    if (at < 0) {
      problems.push({ field: `第 ${index + 1} 行`, message: `应该是「字段名: 值」:${line}` });
      continue;
    }
    const name = line.slice(0, at).trim();
    const value = line.slice(at + 1).trim();
    const known = BY_TEXT.get(name);
    if (known === undefined) {
      problems.push({ field: `第 ${index + 1} 行`, message: `不是这张卡上的字段:${JSON.stringify(name)}(认不出的字段不猜)` });
      continue;
    }
    if (filled.has(name)) {
      problems.push({ field: `第 ${index + 1} 行`, message: `字段「${name}」出现了两次` });
      continue;
    }
    if (value === "") {
      problems.push({ field: `第 ${index + 1} 行`, message: `字段「${name}」是空的(不想填就整行不写)` });
      continue;
    }
    filled.set(name, value);
  }

  // 从字段表长出来,不是从文件长出来——所以顺序稳定,**没填的字段也在**。
  const answers = DND_FIELDS.map((field) => {
    const entry = { text: field.text, group: field.group };
    if (Array.isArray(field.options)) entry.options = [...field.options];
    if (field.min !== undefined) entry.min = field.min;
    if (field.max !== undefined) entry.max = field.max;
    const raw = filled.get(field.text);
    if (raw === undefined) return entry;

    if (Array.isArray(field.options)) {
      if (!field.options.includes(raw)) {
        problems.push({ field: `字段「${field.text}」`, message: `只能是 ${describeBounds(field)};实际 ${JSON.stringify(raw)}` });
        return entry;
      }
      entry.score = raw;
      return entry;
    }
    if (field.min !== undefined || field.max !== undefined) {
      const number = Number(raw);
      if (!Number.isFinite(number)) {
        problems.push({ field: `字段「${field.text}」`, message: `要一个数(${describeBounds(field)});实际 ${JSON.stringify(raw)}` });
        return entry;
      }
      if ((field.min !== undefined && number < field.min) || (field.max !== undefined && number > field.max)) {
        problems.push({ field: `字段「${field.text}」`, message: `${describeBounds(field)};实际 ${number}` });
        return entry;
      }
      entry.score = number;
      return entry;
    }
    entry.score = raw;
    return entry;
  });

  return { answers, problems };
}

/**
 * 造一个可以直接注册进 marduk 的适配器。
 * @returns `{ name, description, validate, items }`。
 */
export function createDndAdapter() {
  // ⚠️ `description` 会**原样显示在界面上**,所以它只写"这份问卷是什么"。
  // "它证明了适配器不只为心理量表服务"是**代码注释**,写在下面这段里,不上界面。
  //
  // 为什么留着 DND 这个适配器:它证明适配器的形状不只为心理量表服务 ——
  // 任何「填一堆字段来描述一个人」的东西(角色卡、档案、星座)都能当问卷,
  // 而 `answerWidget()` 会按条目自带的属性自己长出下拉框 / 数字框 / 文本框。
  return {
    name: DND_NAME,
    description: "D&D 5e 人物角色卡。身份、六属性、十八项技能、战斗数据,"
      + "以及外貌 / 性格 / 理想 / 羁绊 / 弱点。",
    groups: [{ key: "group", label: "分组" }],
    validate: dndValidate,
    items: dndItems,
  };
}
