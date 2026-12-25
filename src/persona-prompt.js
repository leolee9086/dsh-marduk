// src/persona-prompt.js —— 从一份 self 生成**提示词**
//
// 这是马杜克机关真正的产出。哥对它的定位是:
//   「输入问卷 -> 生产提示词」「马杜克机关的作用只是挑选合适的人格(生成合格的提示词)」
//   「提示词怎么被怎么使用是别的插件的事情」
// 所以这个文件**只负责把一份 self 渲染成一段提示词**,不管它被谁用、怎么用。
//
// 算法**移植自** s-forge 的 `app/src/magi/prompts/personaPromptBuilder.ts`(五层提示词)。
// 有意不同的地方都标了「与 s-forge 不同」,方便将来对照。
//
// 和 s-forge 的主要差异:
//   ① s-forge 一次生成**四个视角**的提示词(melchior / balthazar / casper / trinity),
//      因为那是 MAGI 运行时要按视角分身。马杜克这里是**一个人格一份提示词** ——
//      对应 s-forge 的 `trinity`(完整自我)那一支。
//   ② s-forge 的四份提示词共享同一段"客观简历";这里没有共享的必要,就一份。
//   ③ s-forge 的模板里**没有问答对**。哥说过「问答对是提示词的补充」,
//      所以这里把 `statements.qa` 按视角分组渲染进去 —— 它是这段提示词的一部分。
//   ④ 视角的名字不写死在这里:标签是**属性描述**,由 schema 给(和界面同一份来源)。
//      没给标签就用 id 本身 —— id 是有意义的标识,不是兜底值。

/** 极值阈值的**默认值**。和 s-forge 一致。 */
export const EXTREME_HIGH = 0.75;
export const EXTREME_LOW = 0.25;

/**
 * 挑出显著极值的子维度。
 *
 * 高分和低分**都算特征** —— 一个人"极度不焦虑"和"极度焦虑"同样是他的一部分。
 * 中间地带的信息量低,不进提示词。
 *
 * (移植自 s-forge 的 `filterExtremeFacets`;它按英文键排序保证结果稳定,这里照做。)
 *
 * @param facets - `{ 子维度名: 0~1 的数 }`。
 * @param high - 高阈值,**严格大于**才算。
 * @param low - 低阈值,**严格小于**才算。
 * @returns `[{ key, score, polarity }]`,按 key 排序。
 */
export function filterExtremeFacets(facets, high = EXTREME_HIGH, low = EXTREME_LOW) {
  const out = [];
  for (const [key, score] of Object.entries(facets ?? {}).sort(([a], [b]) => a.localeCompare(b, "en-US"))) {
    if (typeof score !== "number") continue;
    // 高的一头:显著高强度,是"尖锐特征"。
    if (score > high) out.push({ key, score, polarity: "high" });
    // 低的一头同样是特征。中间地带不进提示词。
    else if (score < low) out.push({ key, score, polarity: "low" });
  }
  return out;
}

/** 把 0~1 的数写成 `0.625 (63%)`。s-forge 用的是 `toFixed(3)` + 百分比,这里保持一致。 */
function percent(value) {
  return `${value.toFixed(3)} (${Math.round(value * 100)}%)`;
}

/**
 * 客观简历:这个主体**是谁**、测出来**是什么样**。
 *
 * (移植自 s-forge 的 `buildSharedResume`。
 *  与 s-forge 不同:s-forge 的模板里带 `schema_version` / `生成时间` —— 那是它导出文件的元数据,
 *  对"扮演这个人"没有用,这里不写。)
 *
 * @param self - 一份解析过的 self。
 * @returns 这一段文本;主体信息缺哪项就写"未知"。
 */
export function buildResume(self) {
  const subject = self.subject ?? {};
  const base = self.personaBase;

  const lines = [
    "【客观简历】",
    `主体ID: ${subject.id ?? "未知"}`,
    `姓名: ${subject.name ?? "未知"}`,
    `年龄: ${subject.age ?? "未知"}`,
    `性别: ${subject.gender ?? "未知"}`,
    `所属组织: ${subject.organization ?? "未知"}`,
    `职责: ${subject.role ?? "未知"}`,
  ];

  // 没有测量结果的 self(personaBase 整个缺省)就**不写这一节** ——
  // 空一节比编一节好;DND 角色卡那种 self 本来就没人格测量数据。
  if (base === undefined) return lines.join("\n");

  const traits = base.traits ?? {};
  const traitLines = Object.keys(traits).length === 0
    ? "- (没有主维度数据)"
    : Object.entries(traits).map(([key, value]) => `- ${key}: ${percent(value)}`).join("\n");

  const extreme = filterExtremeFacets(base.facets);
  const extremeLines = extreme.length === 0
    ? "- 无显著极值子维度"
    : extreme.map((item) => `- ${item.key}: ${percent(item.score)} (${item.polarity === "high" ? "极高" : "极低"})`).join("\n");

  return `${lines.join("\n")}

【大五主维度】
${traitLines}

【显著极值子维度】
${extremeLines}`;
}

/**
 * 自我陈述:统合自述 + 按视角分组的问答对。
 *
 * 问答对是**提示词的补充** —— 统合自述说"我是谁",问答对补的是具体情境下"我会怎么想"。
 *
 * (与 s-forge 不同:s-forge 没有问答对这一块,它是把三轨各自的描述段落直接拼进去的。
 *  马杜克把前三轨拆成了问答对,所以这里要按视角分组渲染。组内**保持原序** ——
 *  条目自带视角,顺序就是写下来的顺序。)
 *
 * @param statements - `{ integrated, qa }`。
 * @param perspectiveLabels - `{ 视角id: 标签 }`,来自 schema。缺哪个就用 id 本身。
 */
export function buildStatements(statements, perspectiveLabels = {}) {
  const integrated = (statements?.integrated ?? "").trim();
  const qa = statements?.qa ?? [];

  const sections = [];
  if (integrated !== "") sections.push(`【统合自述】\n${integrated}`);

  if (qa.length > 0) {
    // 按视角分组。用 Map 而不是对象:要的正是**插入顺序**。
    const byPerspective = new Map();
    for (const item of qa) {
      const key = item.perspective;
      if (!byPerspective.has(key)) byPerspective.set(key, []);
      byPerspective.get(key).push(item);
    }

    const groups = [];
    for (const [perspective, items] of byPerspective) {
      const label = perspectiveLabels[perspective] ?? perspective;
      const pairs = items.map((item) => `问: ${item.q}\n答: ${item.a}`).join("\n\n");
      groups.push(`### ${label}\n\n${pairs}`);
    }
    sections.push(`【自我陈述】\n\n${groups.join("\n\n")}`);
  }

  return sections.join("\n\n");
}

/**
 * 把一份 self 渲染成提示词。
 *
 * **这是马杜克的主产出。** 空的部分整节不出现,不编占位内容。
 *
 * @param self - 一份解析过的 self(见 src/self.js)。
 * @param options.perspectiveLabels - 视角标签,由调用方从 schema 取(界面用的是同一份)。
 * @returns 提示词文本。
 */
export function buildPersonaPrompt(self, { perspectiveLabels = {} } = {}) {
  const parts = [buildResume(self), buildStatements(self.statements, perspectiveLabels)];
  return parts.filter((part) => part !== "").join("\n\n");
}
