// lib/questionnaires.js —— 问卷校验适配器注册表
//
// 范式:**声明了校验规则的问卷类型就做实质校验,没声明的只做形式校验。**
//
// 为什么不能写死:五级 Likert 是一个相当标准化的范式,大五只是它的一个实例。
// 别人的问卷可能是别的量表、别的题数、别的计分方式——甚至是 DND 角色卡。
// 用"IPIP-NEO-120 的形状"去卡所有问卷,就是把一个实例当成了范式。
//
// 分两层:
//   形式校验(在 self.js 里,对所有问卷都一样):每条至少是 { text, score },
//     题干非空、分值是正整数;其余键**一律保留**。
//   实质校验(在这里,按问卷名查适配器):题数、分值范围、条目属性、分布
//     ——只有注册过的问卷才查。
//
// **条目是自描述的。** 答案条目自带它那份问卷需要的属性(IPIP 是 domain/facet/keyed),
// 所以校验和计分都只依赖这份数据本身,**不查题库、不用题号**。
// 为什么这条不能破见下面 QuestionnaireAdapter 的说明。
//
// **适配器是可以从外面加的。** 注册表通过 marduk 服务暴露
// (`marduk.registerQuestionnaire(...)` / `marduk.questionnaires()` /
// `marduk.scoreQuestionnaire(...)` / `marduk.questionnaireItems(...)`),
// 别的插件给自己那套问卷写一个适配器注册进来就行,不用改这个文件。

// 官方 120 题(生成产物,见 scripts/port-official-items.mjs)。
// **只在新建空白问卷时用**(授权);已存作答的校验和计分从不查它。
import { IPIP_OFFICIAL_ITEMS } from "./ipip-items.js";

/**
 * 一条实质校验报出来的问题。
 * @typedef {object} QuestionnaireProblem
 * @property {string} [field] - 落到哪个字段上,如 `answers[3].score`;省略时归到 `answers`。
 * @property {string} message - 人话说明。
 */

/**
 * 向适配器要一份题目清单时给的请求。
 *
 * **为什么是函数而不是一份数据。**
 * 数据是死的:它只能表达"这份问卷永远是这 120 条"。
 * 而题目清单可能要**按情况变**——换语言、换版本长短、按被试挑题、从更大的池子里抽题、
 * 甚至现场合成题目。这些用数据表达不了,用函数一行就够了。
 * (而且这正好接上"动态题库":题目会变,所以**存下来的作答必须自描述**,
 *  不能回头再来查题库——见下面 validate/score 的说明。)
 *
 * **三个输入是各自独立的理由,不是凑数:**
 *
 * @typedef {object} QuestionnaireItemsRequest
 * @property {object} questionnaire - 这份问卷在 self.yaml 里的声明本身。
 *   题目清单如果需要参数(题数、版本、子量表…),**就写在声明里**,由这份问卷自己定义字段名。
 *   不在这里另开参数通道——否则注册表就要认识每一种问卷的参数,那是把实例当范式。
 * @property {object} [subject] - 这份问卷是给谁做的(主体 id/name/type/role…)。
 *   按被试挑题、按人群选常模、区分给人做还是给 AI 做,都要它。
 * @property {string} [locale] - 题目要哪种语言(BCP 47,如 `"zh-CN"` / `"en"`)。
 *   **这不是可有可无的**:条目文本就是它的身份(题干是身份,属性是含义),
 *   所以同一个量表的中文版和英文版**是两套不同的条目**,不能混着存。
 *
 * @property {Array<object>|Promise<Array<object>>} [returns] 条目数组。
 *   每条**至少** `{ text }`;其余属性(IPIP 是 domain/facet/keyed,别的问卷是别的)
 *   由这份问卷自己定义。**条目里没有序号**——序号是位置不是身份。
 *   允许返回 Promise,因为动态题库可能要现算或现取。
 */

/**
 * 一份问卷的适配器。
 *
 * **适配器只依赖问卷数据本身。** `validate` 和 `score` 都只吃 `answers`,
 * 不查任何外部表、不碰题号——因为答案条目是**自描述**的(自带那份问卷需要的属性),
 * 所以计分是这份数据的**纯函数**。
 *
 * 为什么这条不能破:如果适配器需要"另一份题库 + 一条顺序约定"才能算,
 * 那么**动态题库**(按需生成/自适应选题/用户自建/版本漂移)下就不是算不出来,
 * 而是**算错**——同一份已存作答,不同时刻用不同题库去解会得到不同的分,
 * 而每一次都"合法"、都不报错。那份作答就**永久失去确定含义**了。
 *
 * `items` 是唯一会碰"题目清单"的地方,而它的用途只有一个:
 * **授权**——把题干和属性**抄进**一条新的作答里。抄完之后的作答不再依赖它。
 * 解码路径(`validate` / `score`)永远不碰题目清单。
 *
 * @typedef {object} QuestionnaireAdapter
 * @property {string} name - 问卷名,要和 self.yaml 里 `questionnaire.name` 对上。
 * @property {string} [description] - 这份问卷是什么、怎么读。给人看、给界面预填用;
 *   注意 self.yaml 里的描述才是权威——文件要能独立读懂,不能依赖注册表。
 * @property {(answers: Array<object>, questionnaire: object) => QuestionnaireProblem[]} validate
 *   实质校验。拿得到解析后的答案和问卷声明本身。没问题就返回空数组。
 * @property {(answers: Array<object>) => unknown} [score]
 *   计分。**必须是 `answers` 的纯函数**——不查表、不依赖题号、不依赖注册表以外的状态。
 *   没声明就表示这份问卷没有可导出的测量结果。
 * @property {(request: QuestionnaireItemsRequest) => Array<object>|Promise<Array<object>>} [items]
 *   题目清单,**只给"新建一份空白问卷"用**(授权)。见 `QuestionnaireItemsRequest`。
 *   没声明就表示这份问卷得手写题目。
 */

/** 问卷名 → 适配器。 */
const ADAPTERS = new Map();

/**
 * 注册一份问卷的适配器。
 *
 * **同名重复注册会整体替换**(不是合并)。这条是有意的:一份问卷的适配器应该只有一处来源,
 * 否则"校验规则"和"计分规则"可能来自两份互不同步的代码。
 *
 * @param {QuestionnaireAdapter} adapter - 见上。
 * @throws 名字为空、validate 不是函数、或 score / items 给了但不是函数时——
 *   注册表坏了比不注册更糟。
 */
export function registerQuestionnaire(adapter) {  const name = typeof adapter?.name === "string" ? adapter.name.trim() : "";
  if (name === "") throw new Error("registerQuestionnaire:name 不能为空");
  if (typeof adapter.validate !== "function") throw new Error(`registerQuestionnaire:${name} 的 validate 必须是函数`);
  if (adapter.score !== undefined && typeof adapter.score !== "function") {
    throw new Error(`registerQuestionnaire:${name} 的 score 给了就必须是函数`);
  }
  if (adapter.items !== undefined && typeof adapter.items !== "function") {
    throw new Error(`registerQuestionnaire:${name} 的 items 给了就必须是函数`
      + `(不能直接给一份数组——题目清单要能按情况变,见 QuestionnaireItemsRequest)`);
  }
  if (adapter.groups !== undefined && !Array.isArray(adapter.groups)) {
    throw new Error(`registerQuestionnaire:${name} 的 groups 给了就必须是数组`);
  }
  ADAPTERS.set(name, {
    name,
    description: adapter.description,
    // 分组维度:**这份问卷知道的事**。界面拿它长分组选择器,不自己写死
    // "可以按维度分组"——那是 IPIP 的知识,角色卡上没有。
    groups: adapter.groups,
    validate: adapter.validate,
    score: adapter.score,
    items: adapter.items,
  });
}

/**
 * 向某份问卷要一份题目清单(新建空白问卷用)。
 *
 * @param name - 问卷名。
 * @param request - 见 `QuestionnaireItemsRequest`。
 * @returns 条目数组;没注册适配器或它没声明 items 时返回 undefined。
 *   同步和异步的 items 都支持——这里 await 一下就好。
 */
export async function questionnaireItems(name, request = {}) {
  const adapter = getQuestionnaireAdapter(name);
  if (adapter === undefined || typeof adapter.items !== "function") return undefined;
  return adapter.items(request);
}

/**
 * 用某份问卷的适配器算分。
 * @param name - 问卷名。
 * @param answers - 自描述的答案数组。
 * @returns 适配器算出来的结果;没注册适配器或它没声明 score 时返回 undefined。
 */
export function scoreQuestionnaire(name, answers) {
  const adapter = getQuestionnaireAdapter(name);
  if (adapter === undefined || typeof adapter.score !== "function") return undefined;
  return adapter.score(answers);
}

/**
 * 取一份问卷的适配器。
 * @param name - 问卷名。
 * @returns 适配器,或 undefined(没注册过 = 只做形式校验)。
 */
export function getQuestionnaireAdapter(name) {
  return typeof name === "string" ? ADAPTERS.get(name) : undefined;
}

/**
 * 已经注册了实质校验的问卷清单。
 * @returns `[{ name, description }]`。
 */
export function listQuestionnaires() {
  // `groups` 要一起带出去 —— 界面新建问卷时拿它填声明。
  // 只给 name / description 的话,界面就得自己编分组维度,那是第二份真相。
  return [...ADAPTERS.values()].map((adapter) => ({
    name: adapter.name,
    description: adapter.description,
    groups: adapter.groups,
  }));
}

// ---------------------------------------------------------------------------
// 内置:IPIP-NEO-120
// ---------------------------------------------------------------------------

/** IPIP-NEO-120 的名字——self.yaml 的 `questionnaire.name` 要用这个。 */
export const IPIP_NEO_120 = "IPIP-NEO-120";

/** 大五维度,按固定顺序。 */
export const IPIP_DOMAINS = ["O", "C", "E", "A", "N"];
/** 每个维度 6 个子维度,编号 1~6。 */
export const IPIP_FACETS = [1, 2, 3, 4, 5, 6];
/** 子维度的英文名。facet 键是 `${domain}${facet}_${英文名}`。 */
export const IPIP_FACET_NAMES = {
  N: { 1: "Anxiety", 2: "Anger", 3: "Depression", 4: "SelfConsciousness", 5: "Immoderation", 6: "Vulnerability" },
  E: { 1: "Friendliness", 2: "Gregariousness", 3: "Assertiveness", 4: "ActivityLevel", 5: "ExcitementSeeking", 6: "Cheerfulness" },
  O: { 1: "Imagination", 2: "ArtisticInterests", 3: "Emotionality", 4: "Adventurousness", 5: "Intellect", 6: "Liberalism" },
  A: { 1: "Trust", 2: "Morality", 3: "Altruism", 4: "Cooperation", 5: "Modesty", 6: "Sympathy" },
  C: { 1: "SelfEfficacy", 2: "Orderliness", 3: "Dutifulness", 4: "AchievementStriving", 5: "SelfDiscipline", 6: "Cautiousness" },
};
/** 计分方向:正向照算,反向 1↔5、2↔4、3 不变。 */
export const IPIP_KEYED = ["plus", "minus"];

/**
 * 每个子维度的**正反向组成** `[plus 题数, minus 题数]`。
 *
 * **来源:IPIP 官方公布的题目表,不是推导出来的。**
 * https://ipip.ori.org/30FacetNEO-PI-RItems.htm
 * (Johnson, J. A., 2014, Measuring thirty facets of the Five Factor Model
 *  with a 120-item public domain inventory: Development of the IPIP-NEO-120)
 *
 * 为什么要这张表:只查"反向总共 55 道"是**不够**的——把 keyed 在子维度之间挪一挪,
 * 总数照样是 55,但每个子维度的方向就错了,分数随之全错,而且**看不出任何异常**。
 * 结构对不上就是错数据,得当场拦住。
 *
 * 官方原文里每个子维度是分成 "+ keyed" 和 "- keyed" 两组的,这张表就是那两组的大小。
 * 反向合计 7+6+12+17+13 = 55,和已知总数吻合。
 */
export const IPIP_KEYING_BY_FACET = {
  N1: [4, 0], N2: [3, 1], N3: [3, 1], N4: [3, 1], N5: [1, 3], N6: [3, 1],
  E1: [2, 2], E2: [2, 2], E3: [3, 1], E4: [3, 1], E5: [4, 0], E6: [4, 0],
  O1: [4, 0], O2: [2, 2], O3: [2, 2], O4: [1, 3], O5: [1, 3], O6: [2, 2],
  A1: [3, 1], A2: [0, 4], A3: [2, 2], A4: [0, 4], A5: [0, 4], A6: [2, 2],
  C1: [4, 0], C2: [1, 3], C3: [2, 2], C4: [2, 2], C5: [2, 2], C6: [0, 4],
};

const IPIP_ITEM_COUNT = 120;
const IPIP_DOMAIN_ITEM_COUNT = 24;
const IPIP_FACET_ITEM_COUNT = 4;
const IPIP_REVERSE_COUNT = 55;
const IPIP_SCORE_MIN = 1;
const IPIP_SCORE_MAX = 5;

/**
 * 拼 facet 键,如 `N1_Anxiety`。
 * @param domain - 大五维度之一。
 * @param facet - 1~6。
 * @returns facet 键。
 */
export function buildFacetKey(domain, facet) {
  return `${domain}${facet}_${IPIP_FACET_NAMES[domain]?.[facet] ?? ""}`;
}

/**
 * 1~5 分归一化到 0~1。
 * @param scoreOnOneToFive - 平均分。
 * @returns 0~1 的分值。
 */
export function toNormalizedScore(scoreOnOneToFive) {
  return (scoreOnOneToFive - 1) / 4;
}

registerQuestionnaire({
  name: IPIP_NEO_120,
  // ⚠️ `description` 会**原样显示在界面上**,所以它只写"这份问卷是什么"。
  // 2026-09-21 踩过:我原先把"每条作答自带 domain / facet / keyed,分别是什么意思"
  // 也塞进了这一段 —— 那是给**读 self.yaml 的人**看的说明,不是给看界面的人看的,
  // 结果界面上出现了一段数据格式笔记。
  description: "五级 Likert 自评量表(1=非常不符合 … 5=非常符合)。"
    + "120 题,测大五人格(OCEAN)的 5 个维度,每维度 6 个子维度、每子维度 4 题;"
    + "其中 55 题反向计分(1↔5、2↔4,3 不变)。",
  // 这份问卷能按什么分组 —— 由它自己声明,界面照着长选择器。
  // `key` 给一串属性名时,是把它们拼成一个键(见 `self.js` 里那段说明)。
  groups: [
    { key: "domain", label: "维度" },
    { key: ["domain", "facet"], label: "子维度" },
    { key: "keyed", label: "计分方向" },
  ],
  //
  // 条目上那三个属性的含义(留在这里,因为它是**读文件**才需要的):
  //   domain —— O/C/E/A/N 之一,所属大五维度。
  //   facet  —— 1~6,该维度下的第几个子维度;英文名见 ipip-items.js 的 facet 键,如 N1_Anxiety。
  //   keyed  —— plus(正向)或 minus(反向);反向题计分时要翻过来(1↔5、2↔4、3 不变)。

  validate(answers) {
    const problems = [];

    if (answers.length !== IPIP_ITEM_COUNT) {
      problems.push({
        field: "answers",
        message: `IPIP-NEO-120 应该是 ${IPIP_ITEM_COUNT} 题,实际 ${answers.length} 题`,
      });
      // 题数就不对时,下面的分布核对只会刷屏,没意义。
      return problems;
    }

    const domainCount = {};
    const facetCount = {};
    const facetKeyed = {};
    let reverseCount = 0;
    let itemProblems = 0;

    for (const [index, answer] of answers.entries()) {
      const field = `answers[${index}]`;
      if (!IPIP_DOMAINS.includes(answer.domain)) {
        problems.push({ field: `${field}.domain`, message: `domain 必须是 ${IPIP_DOMAINS.join("/")} 之一,实际 ${JSON.stringify(answer.domain)}` });
        itemProblems += 1;
        continue;
      }
      if (!IPIP_FACETS.includes(answer.facet)) {
        problems.push({ field: `${field}.facet`, message: `facet 必须是 1~6,实际 ${JSON.stringify(answer.facet)}` });
        itemProblems += 1;
        continue;
      }
      if (!IPIP_KEYED.includes(answer.keyed)) {
        problems.push({ field: `${field}.keyed`, message: `keyed 必须是 plus 或 minus,实际 ${JSON.stringify(answer.keyed)}` });
        itemProblems += 1;
        continue;
      }
      // 没答的题**也照样算进分布**——条目在,就说明这道题属于这份问卷;
      // 答没答是另一回事。把"没答"排除在外的话,一份填了一半的问卷会被报成
      // "结构不对",那是拿「没完成」冒充「不合法」。
      //
      // ⚠️ 必须先看类型再比大小。`"中立善良" < 1` 和 `"中立善良" > 5` **都是 false**,
      // 所以只写数值比较的话,字符串会被**静默放过**——核心现在允许字符串了
      // (别的问卷填的不是数),这条缝就真的能漏过去。
      if (answer.score !== undefined
        && (typeof answer.score !== "number"
          || !Number.isInteger(answer.score)
          || answer.score < IPIP_SCORE_MIN
          || answer.score > IPIP_SCORE_MAX)) {
        problems.push({ field: `${field}.score`, message: `「${answer.text}」的分值 ${JSON.stringify(answer.score)} 超出 ${IPIP_SCORE_MIN}~${IPIP_SCORE_MAX}` });
        itemProblems += 1;
        continue;
      }
      domainCount[answer.domain] = (domainCount[answer.domain] ?? 0) + 1;
      const key = buildFacetKey(answer.domain, answer.facet);
      facetCount[key] = (facetCount[key] ?? 0) + 1;
      // 每个子维度单独数正反向——光看总数是抓不出结构错的。
      const short = `${answer.domain}${answer.facet}`;
      facetKeyed[short] = facetKeyed[short] ?? { plus: 0, minus: 0 };
      facetKeyed[short][answer.keyed] += 1;
      if (answer.keyed === "minus") reverseCount += 1;
    }

    // 逐条都读不出属性时,分布核对也只是噪声。
    if (itemProblems > 0) return problems;

    // 分布核对——**全部从属性数出来,不需要题库**。
    // 这正是"条目自描述"换来的:以前这几条查不了(要对照题库),现在能查。
    for (const domain of IPIP_DOMAINS) {
      const count = domainCount[domain] ?? 0;
      if (count !== IPIP_DOMAIN_ITEM_COUNT) {
        problems.push({ field: "answers", message: `维度 ${domain} 应该有 ${IPIP_DOMAIN_ITEM_COUNT} 题,实际 ${count} 题` });
      }
    }
    for (const domain of IPIP_DOMAINS) {
      for (const facet of IPIP_FACETS) {
        const key = buildFacetKey(domain, facet);
        const count = facetCount[key] ?? 0;
        if (count !== IPIP_FACET_ITEM_COUNT) {
          problems.push({ field: "answers", message: `子维度 ${key} 应该有 ${IPIP_FACET_ITEM_COUNT} 题,实际 ${count} 题` });
        }
      }
    }
    // **每个子维度的正反向组成**——这张表来自 IPIP 官方公布的题目表。
    //
    // 只查"反向总共 55 道"是不够的:把 keyed 在子维度之间挪一挪,总数照样是 55,
    // 但每个子维度的方向就错了,分数随之全错,**而且看不出任何异常**。
    // 结构对不上就是错数据,当场拦住。
    for (const domain of IPIP_DOMAINS) {
      for (const facet of IPIP_FACETS) {
        const short = `${domain}${facet}`;
        const expected = IPIP_KEYING_BY_FACET[short];
        if (expected === undefined) continue;
        const actual = facetKeyed[short] ?? { plus: 0, minus: 0 };
        if (actual.plus !== expected[0] || actual.minus !== expected[1]) {
          problems.push({
            field: "answers",
            message: `子维度 ${buildFacetKey(domain, facet)} 的正反向组成应该是 `
              + `${expected[0]} 正向 / ${expected[1]} 反向,实际 ${actual.plus} 正向 / ${actual.minus} 反向`
              + `(依据 IPIP 官方题目表)`,
          });
        }
      }
    }
    if (reverseCount !== IPIP_REVERSE_COUNT) {
      problems.push({ field: "answers", message: `反向计分的题应该有 ${IPIP_REVERSE_COUNT} 道,实际 ${reverseCount} 道` });
    }

    return problems;
  },

  /**
   * 计分。**只吃 answers**——不查题库、不碰题号。
   * 每条自带 domain/facet/keyed,所以这就是这份数据的纯函数。
   *
   * ⚠️ 先核对分布再算。为什么不能省:归一化除的是**固定**题数
   * (`IPIP_DOMAIN_ITEM_COUNT` / `IPIP_FACET_ITEM_COUNT`),所以少几条答案
   * 不会报错,只会**悄悄算出一个偏小的分**——看起来完全正常,但是错的。
   * 宁可抛,不给一个能用的错数。
   *
   * @param answers - 自描述的答案数组。
   * @returns `{ traits: {O,C,E,A,N}, facets: { 30 个键 } }`,都是 0~1。
   * @throws 分布不对时。
   */
  score(answers) {
    // **先把两件事分开:没答完 vs 结构不对。**
    // 没答完是"还没完成",结构不对是"这份数据本身错了"——报出来的话不能混,
    // 否则写配置的人看到"算不出分"会以为是数据坏了,其实是自己还没填完。
    const unanswered = answers.filter((answer) => answer.score === undefined);
    if (unanswered.length > 0) {
      throw new Error(`还有 ${unanswered.length} 题没作答,算不出分`
        + `(例如「${unanswered[0].text}」)`);
    }

    // 值不是 1~5 的整数,说明**这份数据不是 IPIP 的作答**——核心现在允许字符串和布尔
    // (因为别的问卷填的不是数)。这里不猜、不转换、不把字符串硬掰成数,直接说清是什么情况。
    const stranger = answers.find((answer) => typeof answer.score !== "number"
      || !Number.isInteger(answer.score)
      || answer.score < IPIP_SCORE_MIN
      || answer.score > IPIP_SCORE_MAX);
    if (stranger !== undefined) {
      throw new Error(`「${stranger.text}」的值 ${JSON.stringify(stranger.score)} 不是 `
        + `${IPIP_SCORE_MIN}~${IPIP_SCORE_MAX} 的整数——这份数据不是 IPIP-NEO-120 的作答`);
    }

    const domainSum = {};
    const facetSum = {};
    const domainCount = {};
    const facetCount = {};
    for (const domain of IPIP_DOMAINS) {
      domainSum[domain] = 0;
      domainCount[domain] = 0;
    }

    for (const answer of answers) {
      const directional = answer.keyed === "minus" ? 6 - answer.score : answer.score;
      domainSum[answer.domain] = (domainSum[answer.domain] ?? 0) + directional;
      domainCount[answer.domain] = (domainCount[answer.domain] ?? 0) + 1;
      const key = buildFacetKey(answer.domain, answer.facet);
      facetSum[key] = (facetSum[key] ?? 0) + directional;
      facetCount[key] = (facetCount[key] ?? 0) + 1;
    }

    // 分布不对就抛——**不给一个能用的错数**。
    for (const domain of IPIP_DOMAINS) {
      if (domainCount[domain] !== IPIP_DOMAIN_ITEM_COUNT) {
        throw new Error(`维度 ${domain} 有 ${domainCount[domain] ?? 0} 条作答,算不出可靠的分`
          + `(需要 ${IPIP_DOMAIN_ITEM_COUNT} 条)`);
      }
      for (const facet of IPIP_FACETS) {
        const key = buildFacetKey(domain, facet);
        if ((facetCount[key] ?? 0) !== IPIP_FACET_ITEM_COUNT) {
          throw new Error(`子维度 ${key} 有 ${facetCount[key] ?? 0} 条作答,算不出可靠的分`
            + `(需要 ${IPIP_FACET_ITEM_COUNT} 条)`);
        }
      }
    }

    const traits = {};
    for (const domain of IPIP_DOMAINS) {
      traits[domain] = toNormalizedScore(domainSum[domain] / IPIP_DOMAIN_ITEM_COUNT);
    }
    const facets = {};
    for (const domain of IPIP_DOMAINS) {
      for (const facet of IPIP_FACETS) {
        const key = buildFacetKey(domain, facet);
        facets[key] = toNormalizedScore(facetSum[key] / IPIP_FACET_ITEM_COUNT);
      }
    }
    return { traits, facets };
  },

  /**
   * 题目清单——**只给"新建一份空白问卷"用**。
   *
   * 它是"授权"路径:调用方拿到这里的题干和属性,**抄进**新的作答条目。
   * 抄完之后那份作答就是自描述的了,校验和计分**再也不碰这里**。
   *
   * 语言(`request.locale`)是**必填**的,而且不支持就抛。
   * 为什么不给个默认值:题目文本就是条目的身份,语言不对等于给了一份**不同的问卷**——
   * 静默给英文,用户会拿着一份不是自己要的东西往下做,而且看不出来。
   *
   * @param {object} request - 见 `QuestionnaireItemsRequest`。
   * @returns 120 条 `{ text, domain, facet, keyed }`。
   * @throws 没给 locale、或那个语言没有题目时。
   */
  items(request = {}) {
    const locale = typeof request.locale === "string" ? request.locale.trim().toLowerCase() : "";
    if (locale === "") {
      throw new Error("要新建一份 IPIP-NEO-120 问卷,必须说明要哪种语言的题目"
        + "(条目文本就是它的身份,语言不同就是不同的条目)");
    }
    if (!locale.startsWith("en")) {
      throw new Error(`IPIP-NEO-120 目前只有英文题目(en);收到了 locale=${JSON.stringify(request.locale)}。`
        + `中文题目在 dsh-seraph 的题库里,还没以适配器的形式注册进来`);
    }
    // 拷一份给出去——别让调用方拿到的数组和模块里那份共享引用。
    return IPIP_OFFICIAL_ITEMS.map((item) => ({ ...item }));
  },
});
