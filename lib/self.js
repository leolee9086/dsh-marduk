// lib/self.js —— self 的 schema 与校验(纯逻辑,不碰文件系统)
//
// self 是什么:
//   它是和 agent preset **正交**的一个维度。preset 说的是"这个会话怎么组合"
//   (挂哪些插件、用什么工具),self 说的是"跑的是谁"——主体身份、大五人格样本、
//   以及自述。所以多个 preset 可以跑同一个 self,一个 self 也可以被多个 preset
//   引用。self 的绑定写在 self 这一侧(见 presets 字段),因为 preset 目录属于 DSH,
//   它的 preset.yml 只承载显示文本、被重写时会把自定义键丢掉。
//
// 自述(statements)为什么长成"一堆问答对 + 一段统合":
//   统合陈述只有一段,是第一人称的"我是谁",收敛三视角之后的那一个声音。
//   其余的自述**全部做成问答对**,每条自己带视角标记。这样做有两个好处:
//     1) 三相本来就是三个视角(职业我=超我 / 关系我=自我 / 本真我=本我),
//        视角标记落到每条上之后,"按视角分组"就是冗余的——所以它是无序的一串。
//     2) 它和会话内记忆工具(session_blocks_remember)造出来的问答对**同名同属性**:
//        q / a / perspective / tag / expires。于是同一套关键词检索、同一套新鲜度
//        分层、同一套视角筛选,不用为 self 再造一套。
//
// 字段名为什么长这样:
//   尽量贴着 s-forge 的 marduk(kernel/nerv/marduk/types.go),将来 MAGI 迁过来
//   时两边是同一个词、同一个值,不用做映射表。
//     subject      ← IpipSubjectProfile / IpipNeo120SubjectMeta
//     personaBase  ← PersonaBase{traits, facets}(大五人格样本)
//
//   四轨描述在 s-forge 里的**标准名**是:
//     professionalDescription / lifeDescription /
//     instinctNeedsDescription / integratedDescription
//   简写成:professional / life / instinctNeeds / integrated。
//   这里把前三轨拆成了问答对,只留下 integrated 作为那一段统合。
//
// 注意:下面两个是**不同的轴**,相关但不等同,别把它们一一对应起来。
//   描述的维度   professional / life / instinctNeeds —— 这段文字在讲什么
//   心理测量学本质 superego / ego / id —— 同一个灵魂的哪条通路在说话
//   倾向是有的(职业描述多半由职业我发声),但两个轴真的会交叉:
//   比如"操心哥哥赚钱"讲的是工作维度的事,却是关系我的口吻;
//   "满脑子怎么帮忙赚钱"同样是工作维度,却是本真我的驱力。
//   所以每条问答**同时**带 tag(维度)和 perspective(本质)——
//   如果两者一一对应,留一个就够了。
//
// 校验的规矩(照 marduk 的 validator.go):
//   必填缺失、越界、认不出的取值一律**报错**,不给默认值。一个身份认不出来的 self
//   就是没有身份——宁可让它认不出来,也不能凭空编一个出来。调用方拿不到 self 时
//   必须朝闭(最窄的可见范围),不能朝开。

import { getQuestionnaireAdapter } from "./questionnaires.js";

/** 认得出的 schema 版本。 */
export const SELF_SCHEMA_VERSION = "DSH-SELF-v1";

/** 主体类型。和 s-forge 的 SubjectType 一致。 */
export const SUBJECT_TYPES = ["human", "ai_agent"];

/** 大五的五个主维度,缺一不可。 */
export const TRAITS = ["O", "C", "E", "A", "N"];

/**
 * IPIP-NEO-120 的 30 个子维度。校验的是**这一组名字**,不只是数量——
 * 数量对得上但拼错一个键,是最容易发生又最难发现的错误。
 */
export const FACETS = [
  "N1_Anxiety", "N2_Anger", "N3_Depression", "N4_SelfConsciousness", "N5_Immoderation", "N6_Vulnerability",
  "E1_Friendliness", "E2_Gregariousness", "E3_Assertiveness", "E4_ActivityLevel", "E5_ExcitementSeeking", "E6_Cheerfulness",
  "O1_Imagination", "O2_ArtisticInterests", "O3_Emotionality", "O4_Adventurousness", "O5_Intellect", "O6_Liberalism",
  "A1_Trust", "A2_Morality", "A3_Altruism", "A4_Cooperation", "A5_Modesty", "A6_Sympathy",
  "C1_SelfEfficacy", "C2_Orderliness", "C3_Dutifulness", "C4_AchievementStriving", "C5_SelfDiscipline", "C6_Cautiousness",
];

/**
 * 视角三选一。
 *
 * 取值和会话内记忆工具**完全一致**(见 dsh-better-session-query 的 MEMORY_PERSPECTIVES):
 * 两个插件之间不能 import,所以这里是一份独立的副本——靠的是"取值相同"这个约定,
 * 不是靠共享代码。
 *
 * 三贤人不是三个人格,是同一个灵魂在三条神经通路上的切面——共享同一份人格底座,
 * 隔离的只是视角焦点。所以视角是"这条陈述在哪个我眼里说出来的",不是"这是谁"。
 */
export const PERSPECTIVES = ["superego", "ego", "id"];

/**
 * 每个视角在说"哪个我"——**心理测量学本质**这一轴。
 *
 * 它和"描述的维度"(professional / life / instinctNeeds,由 tag 承载)是两个不同的轴:
 * 前者是同一个灵魂的哪条通路在说话,后者是这段文字在讲什么。相关但不等同,
 * 所以这里不写任何"视角 ← 维度"的对应关系。
 */
export const PERSPECTIVE_NOTES = {
  superego: "职业我(超我,Melchior)——我做事的方式",
  ego: "关系我(自我,Balthazar)——我与人相处的方式",
  id: "本真我(本我,Casper)——我本能的好恶和底线",
};

/** 一个 self 的 id 同时是目录名,所以它必须是安全的路径段。 */
const SELF_ID = /^[a-z0-9][a-z0-9-]*$/;

/**
 * 造一条校验错误。
 * @param field - 出问题的字段路径,如 `statements.qa[0].q`。
 * @param message - 人话说明。
 * @returns `{ field, message }`。
 */
function problem(field, message) {
  return { field, message };
}

/** 非空字符串(去掉首尾空白之后),否则 undefined。 */
function text(value) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** 是个普通对象(不是数组、不是 null)。 */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 校验一串分数:键必须恰好是期望的那一组,值必须是 0~1 的有限数。
 * @param raw - 待校验的记录。
 * @param expected - 期望的键。
 * @param field - 字段前缀,用于报错。
 * @param problems - 收集错误的数组。
 * @returns 通过时返回规整后的记录,否则 undefined。
 */
function scores(raw, expected, field, problems) {
  if (!isRecord(raw)) {
    problems.push(problem(field, "必须是对象"));
    return undefined;
  }
  for (const key of expected) {
    if (!Object.prototype.hasOwnProperty.call(raw, key)) {
      problems.push(problem(`${field}.${key}`, "缺少这一项"));
    }
  }
  for (const key of Object.keys(raw)) {
    if (!expected.includes(key)) {
      problems.push(problem(`${field}.${key}`, `认不出的键(期望的是:${expected.join(" / ")})`));
    }
  }
  const out = {};
  for (const key of expected) {
    // 缺的那条上面已经报过"缺少这一项"了,这里不要再补一句"必须是数字"——
    // 同一个字段报两条互相打架的话,只会让写文件的人更糊涂。
    if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
    const value = raw[key];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      problems.push(problem(`${field}.${key}`, "必须是数字"));
      continue;
    }
    if (value < 0 || value > 1) {
      problems.push(problem(`${field}.${key}`, `超出范围 ${value},必须在 0~1 之间`));
      continue;
    }
    out[key] = value;
  }
  return problems.length === 0 ? out : undefined;
}

/**
 * 校验一条自我陈述问答对。
 *
 * 属性集刻意和会话内记忆工具对齐:q / a 必填,perspective 必填,tag / expires 可选。
 * 多出来的键一律报错——"宽泛兼容"指的是同一套属性,不是"什么都收"。
 *
 * @param raw - 待校验的条目。
 * @param field - 报错用的字段前缀。
 * @param problems - 收集错误的数组。
 * @returns 通过时返回规整后的条目,否则 undefined。
 */
function statement(raw, field, problems) {
  if (!isRecord(raw)) {
    problems.push(problem(field, "必须是对象({ q, a, perspective })"));
    return undefined;
  }
  const before = problems.length;
  const out = {};

  const q = text(raw.q);
  if (q === undefined) problems.push(problem(`${field}.q`, "不能为空"));
  else out.q = q;

  const a = text(raw.a);
  if (a === undefined) problems.push(problem(`${field}.a`, "不能为空"));
  else out.a = a;

  const perspective = text(raw.perspective);
  if (perspective === undefined) {
    problems.push(problem(`${field}.perspective`, `不能为空,必须是 ${PERSPECTIVES.join(" / ")} 之一`));
  } else if (!PERSPECTIVES.includes(perspective)) {
    problems.push(problem(`${field}.perspective`,
      `认不出的视角 ${JSON.stringify(perspective)},必须是 ${PERSPECTIVES.join(" / ")} 之一`));
  } else out.perspective = perspective;

  if (raw.tag !== undefined) {
    const tag = text(raw.tag);
    if (tag === undefined) problems.push(problem(`${field}.tag`, "写了就必须是非空字符串"));
    else out.tag = tag;
  }
  if (raw.expires !== undefined) {
    const expires = text(raw.expires);
    if (expires === undefined) problems.push(problem(`${field}.expires`, "写了就必须是非空字符串"));
    else out.expires = expires;
  }
  for (const key of Object.keys(raw)) {
    if (!["q", "a", "perspective", "tag", "expires"].includes(key)) {
      problems.push(problem(`${field}.${key}`, "认不出的键(自我陈述只认 q / a / perspective / tag / expires)"));
    }
  }
  return problems.length === before ? out : undefined;
}

/**
 * 校验自述:一段统合 + 无序的问答对。
 *
 * **完整度不是硬门槛。** 统合陈述可以是空的,问答对可以是空的——因为这是"录入界面",
 * 人会一项项填。这里管的是"写得对不对"(每条的 q/a/perspective 合法、认不出的键要报),
 * 不是"写全了没有"。"写全了没有"是界面上的进度,不是校验器的事。
 *
 * (原来的版本要求 integrated 非空、qa 非空且三视角齐全。那让"新建一个 self"变得不可能——
 *  新建时这些东西本来就还没有。完整度改由界面提示。)
 *
 * @param raw - `{ integrated, qa }`。
 * @param problems - 收集错误的数组。
 * @returns 通过时返回规整后的自述,否则 undefined。
 */
function statements(raw, problems) {
  if (!isRecord(raw)) {
    problems.push(problem("statements", "必须是对象({ integrated, qa })"));
    return undefined;
  }
  const before = problems.length;
  const out = { integrated: "" };

  // 统合陈述只有一段。写了就必须是字符串,但可以是空的。
  if (raw.integrated !== undefined) {
    if (typeof raw.integrated !== "string") {
      problems.push(problem("statements.integrated", "必须是字符串"));
    } else {
      out.integrated = raw.integrated;
    }
  }

  out.qa = [];
  if (raw.qa !== undefined) {
    if (!Array.isArray(raw.qa)) {
      problems.push(problem("statements.qa", "必须是数组(每条自带 perspective,所以它无序)"));
    } else {
      const qa = [];
      const seen = new Set();
      for (const [index, entry] of raw.qa.entries()) {
        const item = statement(entry, `statements.qa[${index}]`, problems);
        if (item === undefined) continue;
        // 同一条问答在同一视角下出现两次,是手滑;同一个问题在**不同**视角下各说一次
        // 是合法的,那正是"同一个问题从两个角度看"。
        const fingerprint = `${item.perspective}\u0000${item.q}`;
        if (seen.has(fingerprint)) {
          problems.push(problem(`statements.qa[${index}]`, `和前面某一条重复了(视角 ${item.perspective},问题相同)`));
          continue;
        }
        seen.add(fingerprint);
        qa.push(item);
      }
      out.qa = qa;
    }
  }

  return problems.length === before ? out : undefined;
}

/**
 * 校验一个侧面的过滤条件。
 *
 * 「侧面」= 同一个 self 被某个 preset 取用的那一部分。三贤人就是三个标准侧面:
 * 同一份人格底座,各自只取一条神经通路。换一个 filter 就是一个新侧面,
 * 不用新建 self,也不用复制人格。
 *
 * 目前能过滤的是自述这一侧的两个维度:
 *   perspectives  只要这些视角的问答对
 *   tags          只要带这些标签的问答对(空 = 不限标签)
 * 大五人格那一侧的切片(按 trait/facet 取"人格切面")还没定形,所以这里
 * **不认识就报错**,不猜、不忽略——猜错的代价是一个侧面悄悄变成全相。
 *
 * @param raw - 待校验的过滤条件。
 * @param field - 报错用的字段前缀。
 * @param problems - 收集错误的数组。
 * @returns 通过时返回规整后的条件,否则 undefined。
 */
function filter(raw, field, problems) {
  if (!isRecord(raw)) {
    problems.push(problem(field, "必须是对象({ perspectives, tags })"));
    return undefined;
  }
  const before = problems.length;
  const out = {};

  if (raw.perspectives !== undefined) {
    if (!Array.isArray(raw.perspectives) || raw.perspectives.length === 0) {
      problems.push(problem(`${field}.perspectives`, "写了就必须是非空数组(不写 = 三视角全要)"));
    } else {
      const list = [];
      for (const [index, entry] of raw.perspectives.entries()) {
        const value = text(entry);
        if (value === undefined || !PERSPECTIVES.includes(value)) {
          problems.push(problem(`${field}.perspectives[${index}]`,
            `认不出的视角 ${JSON.stringify(entry)},必须是 ${PERSPECTIVES.join(" / ")} 之一`));
          continue;
        }
        if (list.includes(value)) {
          problems.push(problem(`${field}.perspectives[${index}]`, `重复:${value}`));
          continue;
        }
        list.push(value);
      }
      if (list.length > 0) out.perspectives = list;
    }
  }

  if (raw.tags !== undefined) {
    if (!Array.isArray(raw.tags) || raw.tags.length === 0) {
      problems.push(problem(`${field}.tags`, "写了就必须是非空数组(不写 = 不限标签)"));
    } else {
      const list = [];
      for (const [index, entry] of raw.tags.entries()) {
        const value = text(entry);
        if (value === undefined) {
          problems.push(problem(`${field}.tags[${index}]`, "必须是非空字符串"));
          continue;
        }
        if (list.includes(value)) {
          problems.push(problem(`${field}.tags[${index}]`, `重复:${value}`));
          continue;
        }
        list.push(value);
      }
      if (list.length > 0) out.tags = list;
    }
  }

  for (const key of Object.keys(raw)) {
    if (!["perspectives", "tags"].includes(key)) {
      problems.push(problem(`${field}.${key}`, "认不出的过滤维度(目前只认 perspectives / tags)"));
    }
  }

  return problems.length === before ? out : undefined;
}

/**
 * 校验问卷的自我介绍:名字 + 类型描述。
 *
 * 为什么必须有它:读这份问卷的是 **LLM**(生成提示词、做收敛建议),不是写死的解析器。
 * 所以"这是哪一份问卷、它问什么、怎么读"必须写在**数据**里,
 * 不能藏在某个插件的常量里——那样换一份问卷就得改代码。
 *
 * @param raw - `{ name, description, groups? }`。
 * @param problems - 收集错误的数组。
 * @returns 通过时返回规整后的问卷信息,否则 undefined。
 */
function questionnaire(raw, problems) {
  if (!isRecord(raw)) {
    problems.push(problem("questionnaire", "必须是对象({ name, description, groups })"));
    return undefined;
  }
  const before = problems.length;
  const out = {};

  const name = text(raw.name);
  if (name === undefined) {
    problems.push(problem("questionnaire.name", "不能为空——要能说清这是哪一份问卷"));
  } else out.name = name;

  const description = text(raw.description);
  if (description === undefined) {
    problems.push(problem("questionnaire.description", "不能为空——要能说清它问的是什么、怎么读"));
  } else out.description = description;

  // 分组维度:这份问卷能按哪些属性分组。
  // **界面拿它长分组选择器**,不自己写死"可以按维度分组"——那是 IPIP 的知识,
  // 角色卡上没有 `domain`,写死的结果是分组标题拼出 `undefinedundefined`。
  if (raw.groups !== undefined) {
    if (!Array.isArray(raw.groups)) {
      problems.push(problem("questionnaire.groups", "必须是数组"));
    } else {
      const groups = [];
      for (const [index, entry] of raw.groups.entries()) {
        // `key` 是条目上的属性名;**也可以给一串**(多个属性拼成一个键)。
        // 例:IPIP 的 `facet` 是 1~6 的数字,跨维度重号,所以子维度的键
        // 要 `["domain", "facet"]` 拼成 `N1` 这样。这个拼接规则属于**声明**,
        // 不该让界面去特判某个键名叫 facet。
        const keys = Array.isArray(entry?.key) ? entry.key : [entry?.key];
        if (keys.length === 0 || keys.some((one) => typeof one !== "string" || one === "")) {
          problems.push(problem(`questionnaire.groups[${index}].key`, "不能为空——它是条目上的属性名(可以是几个属性名的数组)"));
          continue;
        }
        if (typeof entry?.label !== "string" || entry.label === "") {
          problems.push(problem(`questionnaire.groups[${index}].label`, "不能为空——它是给人看的分组名"));
          continue;
        }
        groups.push({ key: keys.length === 1 ? keys[0] : keys, label: entry.label });
      }
      out.groups = groups;
    }
  }

  for (const key of Object.keys(raw)) {
    if (key !== "name" && key !== "description" && key !== "groups") {
      problems.push(problem(`questionnaire.${key}`, "认不出的键(问卷只认 name / description / groups)"));
    }
  }
  return problems.length === before ? out : undefined;
}

/**
 * 校验问卷答案。
 *
 * **条目是自描述的。** 每条至少 `{ text, score }`,其余属性由那份问卷定义
 * (IPIP 是 domain/facet/keyed)——**一律保留**。
 * 题干必须跟着走:一份原始作答要能**独立读懂**。只存序号和分值的话,
 * 这张表离开题库就什么都不是,而题库在另一个插件里。
 *
 * **没有题号,而且是故意的。** 题号是「位置」不是「身份」:它不增加信息量,
 * 而且会**悄悄错**——题库一变(增删/重排/换版本),同一个号就指向了别的东西,
 * 不报错、只是错。属性写在条目上之后,校验和计分都只依赖这份数据本身。
 * 详见 `questionnaires.js` 里 QuestionnaireAdapter 的说明。
 *
 * ⚠️ 这里**只做形式校验**:条目是对象、题干非空、分值是正整数。
 *    **具体是哪一份问卷、几题、几分制、属性对不对、有没有重复——一概不管**——
 *    那是"实质校验",由 `questionnaires.js` 的适配器按问卷名去查。
 *    注册过的问卷才做实质校验,没注册的只到这里为止。
 *    (这样 IPIP-NEO-120 能被严格检查,而别人的问卷——哪怕是 DND 角色卡——也进得来。)
 *
 * @param raw - 待校验的答案数组。
 * @param problems - 收集错误的数组。
 * @param questionnaire - 已解析的问卷声明 `{ name, description }`;拿它去查适配器。
 * @returns 通过时返回规整后的答案,否则 undefined。
 */
function answers(raw, problems, questionnaire) {
  if (!Array.isArray(raw)) {
    problems.push(problem("answers", "必须是数组(每条至少 { text },可带 score 和属性)"));
    return undefined;
  }
  const before = problems.length;
  const out = [];
  for (const [index, entry] of raw.entries()) {
    const field = `answers[${index}]`;
    if (!isRecord(entry)) {
      problems.push(problem(field, "必须是对象(至少 { text },可带 score 和属性)"));
      continue;
    }
    const itemText = text(entry.text);
    if (itemText === undefined) {
      problems.push(problem(`${field}.text`, "不能为空——没有题干的答案离开题库就读不懂了"));
      continue;
    }
    const score = entry.score;
    // 值**可以没有**——"未作答"是一个正当状态,不是错误。
    //
    // 一条作答先作为"这份问卷里的这一题"存在(带题干和属性),答没答是它的**另一个**属性。
    // 逼着"有值才算存在"的后果是:写配置的人没法记下"这题看到了、还没填",
    // 而且整份问卷在填完之前根本存不下来——中途一走神就全丢。
    // **没填完的问卷是「没完成」,不是「不合法」,这两件事必须分开。**
    //
    // 值**可以是字符串、数字或布尔**,不只是正整数。
    //
    // 为什么放宽:硬性要求"正整数",就是把**一份问卷的形状**(五级 Likert)钉进了核心。
    // 别的问卷填的不是数——DND 角色卡的阵营是「中立善良」,角色名是一串字。
    // 核心只该保证"这条作答自己读得懂";值是什么意思、合不合法,是**那份问卷**的事,
    // 由它的适配器去查(IPIP 就去查 1~5)。
    //
    // 但**对象和数组不行**:那不是"一个值",那是一团没有约定的东西,
    // 而一条作答要能被人一眼读懂。
    if (score !== undefined && (score === null || typeof score === "object")) {
      problems.push(problem(`${field}.score`, `值只能是字符串、数字或布尔,实际 ${JSON.stringify(score)}`));
      continue;
    }
    // 其余键**一律保留,不校验、不判重**。
    //
    // 这是"数据必须自描述"的落点:一条作答要能被独立读懂、能独立算出确定的结果,
    // 就得自带它那份问卷需要的属性(IPIP 是 domain/facet/keyed,别的问卷是别的)。
    // 核心不认识这些属性也不该拦——拦了就等于逼着属性去别处安家,
    // 而"属性在别处 + 靠序号去查"正是要根除的做法:
    // 题库一变(增删/重排/换版本),序号会**悄悄指向别的东西**,不报错、只是错。
    //
    // 所以这里也**不判重复**:什么算"同一道题"是那份问卷的事,适配器说了算。
    const { text: _ignoredText, score: _ignoredScore, ...attributes } = entry;
    // 没分值就不写 score 这个键——不要拿 0 或 null 冒充"未作答",
    // 那会变成一个"看起来有答案"的假数据。
    out.push(score === undefined
      ? { text: itemText, ...attributes }
      : { text: itemText, score, ...attributes });
  }

  // 形式都没过就别劳烦适配器了——它看到的是半份数据,报出来的只会是噪声。
  if (problems.length > before) return undefined;

  // 注册过的问卷做实质校验;没注册的到此为止。
  // 适配器拿得到问卷声明本身,报出来的问题带字段路径。
  const adapter = getQuestionnaireAdapter(questionnaire?.name);
  if (adapter !== undefined) {
    for (const item of adapter.validate(out, questionnaire)) {
      problems.push(problem(item.field ?? "answers", item.message));
    }
  }

  return problems.length === before ? out : undefined;
}

/**
 * 校验一个 self 文档(已经解析成对象的那份)。
 *
 * 不抛异常:校验失败是一种**正常结果**,调用方要拿到完整的错误清单,
 * 而不是拿到第一个错就断掉——写 self 的人一次能看见所有问题才有用。
 *
 * 两类错误分开报:
 *   problems  身份级——有任何一条,整份作废(ok: false)
 *   rejected  绑定级——身份照旧(ok: true),只是那几条 preset 绑定被丢掉了,
 *             于是那几个 preset 认不出主体、只能朝闭
 *
 * @param raw - 解析后的文档。
 * @returns `{ ok: true, self, rejected }`,或 `{ ok: false, problems, rejected }`。
 */
export function validateSelf(raw) {
  const problems = []; // 身份级:有任何一条,整份作废
  const rejected = []; // 绑定级:只丢掉那一条绑定,身份照旧
  if (!isRecord(raw)) return { ok: false, problems: [problem("self", "必须是一个对象")], rejected };

  if (raw.schemaVersion !== SELF_SCHEMA_VERSION) {
    problems.push(problem("schemaVersion",
      `无效的版本 ${JSON.stringify(raw.schemaVersion)},期望 ${SELF_SCHEMA_VERSION}`));
  }

  // ---- subject:身份 ----
  const subject = {};
  if (!isRecord(raw.subject)) {
    problems.push(problem("subject", "必须是对象"));
  } else {
    const id = text(raw.subject.id);
    if (id === undefined) problems.push(problem("subject.id", "不能为空"));
    else if (!SELF_ID.test(id)) {
      problems.push(problem("subject.id",
        `不是安全的标识 ${JSON.stringify(id)}(只允许小写字母、数字和连字符,且不以连字符开头)`));
    } else subject.id = id;

    const name = text(raw.subject.name);
    if (name === undefined) problems.push(problem("subject.name", "不能为空"));
    else subject.name = name;

    if (text(raw.subject.gender) !== undefined) subject.gender = text(raw.subject.gender);
    if (Number.isFinite(raw.subject.age)) subject.age = raw.subject.age;
    if (text(raw.subject.organization) !== undefined) subject.organization = text(raw.subject.organization);
    if (text(raw.subject.role) !== undefined) subject.role = text(raw.subject.role);
    if (text(raw.subject.careerGoal) !== undefined) subject.careerGoal = text(raw.subject.careerGoal);

    // 认得出类型才算认得出主体:human 和 ai_agent 在权限上是两回事。
    const type = text(raw.subject.type);
    if (type === undefined) problems.push(problem("subject.type", `不能为空,必须是 ${SUBJECT_TYPES.join(" 或 ")}`));
    else if (!SUBJECT_TYPES.includes(type)) {
      problems.push(problem("subject.type", `无效的类型 ${JSON.stringify(type)},必须是 ${SUBJECT_TYPES.join(" 或 ")}`));
    } else subject.type = type;

    // 三元立场:三贤人的主导者选举只从这里读,不允许运行期伪造默认值。
    if (raw.subject.cognitiveStances !== undefined) {
      if (!isRecord(raw.subject.cognitiveStances)) {
        problems.push(problem("subject.cognitiveStances", "必须是对象"));
      } else {
        const stances = {};
        for (const key of ["profession", "primarySocialRelation", "selfName"]) {
          const value = text(raw.subject.cognitiveStances[key]);
          if (value !== undefined) stances[key] = value;
        }
        if (Object.keys(stances).length > 0) subject.cognitiveStances = stances;
      }
    }
  }

  // ---- personaBase:大五人格样本 ----
  // **可以没有**,而且"没有"必须真的是没有——不能写一个空对象出去。
  //
  // ⚠️ 踩过,而且症状很隐蔽:这里原来无条件给 `{}`,落盘时就写出 `personaBase: {}`;
  // 而读回来时 `{}` 不是 `undefined`,于是照样走进校验分支、报
  // "personaBase.traits 必须是对象"。结果是**存得进去、装不回来**——
  // 一份没做过测量的 self(比如 DND 角色卡)整个装不上,花名册里直接看不见它。
  // 写出去的东西必须读得回来,这是底线。
  let personaBase;
  if (raw.personaBase !== undefined) {
    if (!isRecord(raw.personaBase)) {
      problems.push(problem("personaBase", "必须是对象"));
    } else if (Object.keys(raw.personaBase).length === 0) {
      // 直接判空**先说清楚**。不这么写的话,`{}` 会走到下面的 traits/facets 校验,
      // 报出来是"personaBase.traits 必须是对象"——人能看懂,但得绕一圈才明白
      // 真正该做的是把这个键删掉。
      problems.push(problem("personaBase", "空对象等于没有;没有测量结果就整个别写这个键"));
    } else {
      const traits = scores(raw.personaBase.traits, TRAITS, "personaBase.traits", problems);
      const facets = scores(raw.personaBase.facets, FACETS, "personaBase.facets", problems);
      personaBase = {};
      if (traits !== undefined) personaBase.traits = traits;
      if (facets !== undefined) personaBase.facets = facets;
    }
  }

  // ---- statements:一段统合 + 无序的自我陈述问答对 ----
  // 同样可以没有。缺省时给一个空的形状,让消费方不用到处判空。
  const parsedStatements = raw.statements === undefined
    ? { integrated: "", qa: [] }
    : statements(raw.statements, problems);

  // ---- questionnaire + answers:做了哪份问卷、答了什么 ----
  // 一份 self.yaml 是**完整**的:主体、大五、描述、问卷、作答,全在这一个文件里。
  // (s-forge 那边拆成 sample + profile 两个文件;这里合并成一个。)
  const parsedQuestionnaire = raw.questionnaire === undefined
    ? undefined
    : questionnaire(raw.questionnaire, problems);
  const parsedAnswers = raw.answers === undefined
    ? undefined
    : answers(raw.answers, problems, parsedQuestionnaire);
  // 有答案就必须说清是哪份问卷——不然这堆答案没法读。
  if (parsedAnswers !== undefined && parsedQuestionnaire === undefined) {
    problems.push(problem("questionnaire", "有 answers 就必须写 questionnaire——不然不知道答的是哪一份问卷"));
  }

  // ---- presets:哪些 preset 跑的是这个 self,以及各自取哪个侧面 ----
  // 可以留空——一个还没绑任何 preset 的 self 是合法状态(先立人,再指派谁去跑)。
  // 两种写法:
  //   - cordis-no-subagents                        裸 id = 全相(三视角全要)
  //   - preset: cordis-melchior / filter: {...}    带过滤条件 = 一个侧面
  //
  // 这一段里的错误进 rejected,不进 problems:**绑定坏了不该把整个身份作废**。
  // 身份是好的,坏的只是"这一个 preset 取哪个侧面";作废整份会让这个 self 在
  // 所有 preset 里一起失去身份,打击面远大于实际错误。坏的那条绑定被丢掉,
  // 于是那个 preset 认不出主体、只能朝闭——这才是相称的后果。
  const bindings = [];
  if (raw.presets !== undefined) {
    if (!Array.isArray(raw.presets)) {
      problems.push(problem("presets", "必须是数组"));
    } else {
      for (const [index, entry] of raw.presets.entries()) {
        const field = `presets[${index}]`;

        const bare = text(entry);
        if (bare !== undefined) {
          if (!SELF_ID.test(bare)) {
            rejected.push(problem(field, `不是合法的 preset id:${JSON.stringify(entry)}`));
            continue;
          }
          if (bindings.some((item) => item.preset === bare)) {
            rejected.push(problem(field, `重复:${bare}`));
            continue;
          }
          bindings.push({ preset: bare });
          continue;
        }

        if (!isRecord(entry)) {
          rejected.push(problem(field, "要么是 preset id 字符串,要么是 { preset, filter }"));
          continue;
        }
        const preset = text(entry.preset);
        if (preset === undefined || !SELF_ID.test(preset)) {
          rejected.push(problem(`${field}.preset`, `不是合法的 preset id:${JSON.stringify(entry.preset)}`));
          continue;
        }
        if (bindings.some((item) => item.preset === preset)) {
          rejected.push(problem(field, `重复:${preset}`));
          continue;
        }
        let usable = true;
        for (const key of Object.keys(entry)) {
          if (!["preset", "filter"].includes(key)) {
            rejected.push(problem(`${field}.${key}`, "认不出的键(绑定只认 preset / filter)"));
            usable = false;
          }
        }
        const binding = { preset };
        if (entry.filter !== undefined) {
          const nested = [];
          const parsed = filter(entry.filter, `${field}.filter`, nested);
          for (const item of nested) rejected.push(item);
          // 过滤条件写坏了就**整条绑定作废**,绝不退回"不过滤"——
          // 那会把一个收窄的侧面悄悄放大成全相,是最不该发生的那种错。
          if (parsed === undefined) usable = false;
          else binding.filter = parsed;
        }
        if (usable) bindings.push(binding);
      }
    }
  }

  if (problems.length > 0) return { ok: false, problems, rejected };

  const self = {
    schemaVersion: SELF_SCHEMA_VERSION,
    subject,
    statements: parsedStatements,
    bindings,
  };
  // personaBase 也是"有才有":没有测量结果的 self 就不该有这个键(见上面的说明)。
  if (personaBase !== undefined) self.personaBase = personaBase;
  if (parsedQuestionnaire !== undefined) self.questionnaire = parsedQuestionnaire;
  if (parsedAnswers !== undefined) self.answers = parsedAnswers;
  if (text(raw.note) !== undefined) self.note = text(raw.note);
  return { ok: true, self, rejected };
}

/**
 * 把校验过的 self 还原成 self.yaml 的文档形状。
 *
 * 内部用的是 `bindings`(`[{ preset, filter }]`),文件里写的是 `presets`
 * (裸 id 或 `{ preset, filter }`)——这里把两边对上。没有 filter 的写回裸 id,
 * 因为它更短、也更容易手改。
 *
 * @param self - 校验通过的 self。
 * @returns 可以直接 `yaml.dump` 的文档。
 */
export function toSelfDocument(self) {
  const doc = {
    schemaVersion: self.schemaVersion,
    subject: self.subject,
    // 没有测量结果就**整个不写这个键**。写成 `{}` 的话,读回来时它"存在但没有内容",
    // 会被当成给了个坏值——于是**存得进去、装不回来**。(踩过,见 validateSelf 里的说明。)
    ...(self.personaBase === undefined ? {} : { personaBase: self.personaBase }),
    statements: self.statements,
    presets: self.bindings.map((binding) =>
      binding.filter === undefined ? binding.preset : { preset: binding.preset, filter: binding.filter }),
  };
  if (self.questionnaire !== undefined) doc.questionnaire = self.questionnaire;
  if (self.answers !== undefined) doc.answers = self.answers;
  if (self.note !== undefined) doc.note = self.note;
  return doc;
}

/**
 * 把一条 self 压成"谁是主体"这一件事。
 * 记忆库要盖的所有者戳记就是这个值——别的都可以不要,它不能没有。
 * @param self - 校验通过的 self。
 * @returns `{ id, name, type }`。
 */
export function identityOf(self) {
  return { id: self.subject.id, name: self.subject.name, type: self.subject.type };
}
