// lib/convergence-llm.js —— 双向收敛的提示词与解析(**纯函数**)
//
// 移植自 s-forge 的 `persona-seed-convergence-llm.ts` / `-llm-parser.ts`
// 和 `q2d/persona-seed-convergence-q2d-llm.ts` / `q2d-llm-parser.ts`。
// 提示词和过滤器逐条对齐那边;改了要一起看。
//
// **这个文件里没有 IO。** 怎么拼提示词、怎么解析模型返回,都是纯函数,所以能直接测,
// 不需要真模型。真正发请求的那**一次**调用在 `host.js` 里(走 `ctx.get('llm').stream`)。
//
// ## 和 s-forge 必须不同的一处:题目怎么指认
//
// s-forge 的题库带题号,所以它让模型直接输出 `q`。
// **DSH 没有题号**——题号是位置不是身份,题库一变(增删/重排/换版本)它就悄悄指向别的东西,
// 不报错、只是错(见 `数据必须自描述-序号不是身份.md`)。
//
// 这里让模型输出**行号**。但要说清它是什么:
// **行号是一次调用内部的临时引用**——我们把题目列成带行号的清单,模型选第 N 行,
// 我们**当场**把 N 翻成那道题的题干;存下来的建议里**只有题干**。
// 行号不落盘、不跨文件、不出这一次调用,两端看的是同一份清单,所以它不会漂。
//
// **序号当"线格式"可以,当"身份"不行。** 这两件事的区别就是这张纸和档案的区别。
//
// ## 温度与 token
//
// 沿用 s-forge:d2q 温度 0.2(要稳)、q2d 温度 0.3(要一点文采);
// maxTokens 1600 / 1200——规矩是**给足**,推理模型会先花 token 思考,
// 给几百可能全耗在推理上、正文一个字都拿不到。

import { PERSPECTIVE_NOTES, PERSPECTIVES } from "./self.js";

/** 一次最多要几条建议——控制界面负载。 */
export const MAX_SUGGESTIONS = 16;

/** d2q:描述 → 问卷。要稳,所以温度低。 */
export const D2Q_TEMPERATURE = 0.2;
export const D2Q_MAX_TOKENS = 1600;

/** q2d:问卷 → 描述。要一点文采,所以温度略高。 */
export const Q2D_TEMPERATURE = 0.3;
export const Q2D_MAX_TOKENS = 1200;

/** 两个方向都重试一次——模型偶发抽风不该直接让人看到失败。 */
export const MAX_ATTEMPTS = 2;

// ---------------------------------------------------------------------------
// 共用的清洗:剥离 markdown 围栏、按 JSON 解析
// ---------------------------------------------------------------------------

/**
 * 剥掉模型偶发套上的 ``` 围栏。
 * @param content - 模型返回的正文。
 * @returns 去掉围栏后的文本。
 */
export function stripMarkdownFence(content) {
  const trimmed = String(content ?? "").trim();
  if (!trimmed.startsWith("```")) return trimmed;
  const firstBreak = trimmed.indexOf("\n");
  // 只有一行 fence 的情况(```json{...}```),没有换行可切。
  //
  // ⚠️ 这里**和 s-forge 不同,是有意的**:那边只把反引号去掉,于是留下一个孤零零的
  // `json`,JSON.parse 必然失败,白费一次重试。语言标签也一起去掉。
  // (JSON 只可能以 `{` `[` `"` 数字或字面量开头,所以开头的连续字母只可能是语言标签。)
  if (firstBreak < 0) return trimmed.replace(/```/g, "").replace(/^[A-Za-z]+/, "").trim();
  const body = trimmed.slice(firstBreak + 1);
  const lastFence = body.lastIndexOf("```");
  return (lastFence < 0 ? body : body.slice(0, lastFence)).trim();
}

/**
 * 安全 JSON 解析。
 *
 * 解析失败返回 `null` 而不是抛——模型输出非法 JSON 是**常事**,不是异常,
 * 调用方靠"没解析出东西"走重试,不该被一个 try/catch 淹掉。
 *
 * @param content - 已经去过围栏的文本。
 * @returns 解析结果;失败时 `null`。
 */
export function parseJsonSafely(content) {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/** 是不是一个普通对象(不是数组、不是 null)。 */
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// ---------------------------------------------------------------------------
// 提示词里要用的上下文文本
// ---------------------------------------------------------------------------

/**
 * 把题目清单列成**带行号**的文本。
 *
 * 行号只在这一次调用里有意义(见文件头)。题干带着属性一起给,模型才有判断依据。
 * @param answers - 自描述的作答数组(没答的也在,它们正是要被建议的)。
 * @returns 每行 `N. 题干 [N1/plus]`。
 */
export function buildQuestionListText(answers) {
  return (Array.isArray(answers) ? answers : [])
    .map((item, index) => `${index + 1}. ${item.text} [${item.domain}${item.facet}/${item.keyed}]`)
    .join("\n");
}

/**
 * 已作答的部分——`题干:分值`,给模型当"别重复建议"的上下文。
 * @param answers - 自描述的作答数组。
 * @returns 文本;一条都没答时是 `无`。
 */
export function buildAnsweredText(answers) {
  const answered = (Array.isArray(answers) ? answers : []).filter((item) => item.score !== undefined);
  if (answered.length === 0) return "无";
  return answered.map((item) => `${item.text}:${item.score}`).join(", ");
}

/**
 * 把三视角问答对摊成模型读得懂的文本。
 *
 * 视角名用 `self.js` 里那份描述——**提示词里也不该有第二份属性描述**。
 * @param qa - `statements.qa`。
 * @returns 文本;一条都没有时是 `(空)`。
 */
export function buildQaText(qa) {
  const list = Array.isArray(qa) ? qa : [];
  if (list.length === 0) return "(空)";
  return list
    .map((item) => {
      const label = PERSPECTIVE_NOTES[item.perspective] ?? item.perspective;
      return `[${label}]\n问: ${item.q}\n答: ${item.a}`;
    })
    .join("\n");
}

/**
 * 把主体信息摊成文本。
 * @param subject - `self.subject`。
 * @returns 多行文本。
 */
export function buildSubjectText(subject) {
  const entry = subject ?? {};
  return [
    `id: ${entry.id ?? ""}`,
    `name: ${entry.name ?? ""}`,
    `type: ${entry.type ?? ""}`,
    `role: ${entry.role ?? ""}`,
  ].join("\n");
}

// ---------------------------------------------------------------------------
// d2q:描述 → 问卷
// ---------------------------------------------------------------------------

/** d2q 的系统提示词。 */
export function buildD2qSystemPrompt() {
  return `你是人格测评问卷建议助手。
任务：基于这个人的自我描述，为「问卷」生成“建议作答”。
输出必须是 JSON 对象，格式为：
{"suggestions":[{"line":题号行号,"score":1-5整数,"confidence":0-1浮点,"reason":"简短理由"}]}
限制：suggestions 最多 ${MAX_SUGGESTIONS} 条，reason 不超过 30 字。
禁止输出 markdown、解释文本或多余字段。`;
}

/**
 * d2q 的用户提示词。
 * @param input - `{ subject, questionnaire, statements, answers }`。
 * @returns 用户提示词。
 */
export function buildD2qUserPrompt(input) {
  const statements = input.statements ?? { integrated: "", qa: [] };
  return `主体信息:
${buildSubjectText(input.subject)}

问卷: ${input.questionnaire?.name ?? "(未声明)"}
${input.questionnaire?.description ?? ""}

统合陈述:
${statements.integrated?.trim() ? statements.integrated.trim() : "(空)"}

三视角问答对:
${buildQaText(statements.qa)}

已作答的题(题干:分值):
${buildAnsweredText(input.answers)}

题目清单(每行一个行号，建议时用行号指代):
${buildQuestionListText(input.answers)}

请输出最多 ${MAX_SUGGESTIONS} 条建议。**优先建议还没作答的题。**`;
}

/**
 * 解析 d2q 的返回。
 *
 * 四道过滤,和 s-forge 一致——**任何一道不过就丢掉那一条,不是报错**:
 *   1. 结构不对(不是对象、`suggestions` 不是数组、条目字段类型不对)
 *   2. 行号越界(模型编了个不存在的行号)
 *   3. 同一题重复建议(只留第一条)
 *   4. 那题**已经答过了**(不生成覆盖建议——人答过的不该被模型盖掉)
 *
 * @param content - 模型返回的正文。
 * @param answers - 当时的作答数组(定行号、查是否已答)。
 * @param now - 可选时间,给测试用。
 * @returns 待确认建议数组,可能为空。
 */
export function parseD2qContent(content, answers, now) {
  const parsed = parseJsonSafely(stripMarkdownFence(content));
  if (!isRecord(parsed) || !Array.isArray(parsed.suggestions)) return [];

  const list = Array.isArray(answers) ? answers : [];
  const usedLines = new Set();
  const suggestions = [];

  for (const entry of parsed.suggestions) {
    if (!isRecord(entry)) continue;
    const line = Number(entry.line);
    if (!Number.isInteger(line) || line < 1 || line > list.length) continue;
    if (usedLines.has(line)) continue;
    const item = list[line - 1];
    // 已经答过的题不生成覆盖建议——尊重人自己写的。
    if (item.score !== undefined) continue;
    const score = Number(entry.score);
    if (!Number.isInteger(score) || score < 1 || score > 5) continue;

    usedLines.add(line);
    suggestions.push({
      id: `d2q_${line}_${suggestions.length + 1}`,
      source: "description_to_questionnaire",
      status: "pending",
      confidence: entry.confidence,
      reason: normalizeReason(entry.reason, `「${item.text}」`),
      payload: {
        kind: "questionnaire_answer",
        // ⚠️ 这里存的是**题干**,不是行号。行号到这一步就作废了。
        text: item.text,
        score,
        onlyWhenUnanswered: true,
      },
      createdAt: (now ?? new Date()).toISOString(),
    });
    if (suggestions.length >= MAX_SUGGESTIONS) break;
  }
  return suggestions.map((entry) => ({
    ...entry,
    confidence: clampConfidence(entry.confidence),
  }));
}

/** 理由为空时兜个底,免得界面上是一片空白。 */
function normalizeReason(reason, what) {
  const trimmed = typeof reason === "string" ? reason.trim() : "";
  return trimmed === "" ? `由描述推断${what}的建议分值` : trimmed;
}

/** 置信度夹到 0~1——它决定排序和显示。 */
function clampConfidence(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(1, Math.max(0, number));
}

// ---------------------------------------------------------------------------
// q2d:问卷 → 描述
// ---------------------------------------------------------------------------

/**
 * 挑这一轮该补哪一侧。
 *
 * **统合陈述空着的时候,先补它。** 这是哥定的规矩:
 * 「如果统合描述空缺,那么就需要首先填写」。
 * 道理:三视角问答对是碎片,统合陈述把它们收拢成一个人 —— 它空着,这份档案就是残的。
 * (这条以前是缺的:下面的"最短侧"只在三个视角里挑,`integrated` 从不参与,
 *  所以走"问卷 → 描述建议"这条路,**统合陈述永远填不上**。)
 *
 * 统合陈述有了之后,沿用 s-forge 的"最短侧"策略:哪一侧写下的字最少就补哪一侧——
 * 最少的那一侧最需要补。**不是随机挑,也不是固定顺序。**
 *
 * @param statements - `self.statements`。
 * @param preferred - 调用方指定的侧;给了就用它。
 * @returns 视角 id,或 `"integrated"`。
 */
export function resolvePreferredSide(statements, preferred) {
  if (typeof preferred === "string" && preferred !== "") return preferred;
  if (String(statements?.integrated ?? "").trim() === "") return "integrated";
  const qa = Array.isArray(statements?.qa) ? statements.qa : [];
  const weight = {};
  for (const id of PERSPECTIVES) weight[id] = 0;
  for (const item of qa) {
    if (weight[item.perspective] === undefined) continue;
    weight[item.perspective] += String(item.q ?? "").trim().length + String(item.a ?? "").trim().length;
  }
  let best = PERSPECTIVES[0];
  for (const id of PERSPECTIVES) {
    // 并列时保留靠前的那个——顺序由 self.js 定,不在这里另定一套。
    if (weight[id] < weight[best]) best = id;
  }
  return best;
}

/**
 * q2d 的系统提示词。
 * @param preferredSide - 本轮必须命中的那一侧。
 * @returns 系统提示词。
 */
export function buildQ2dSystemPrompt(preferredSide) {
  const sides = [...PERSPECTIVES, "integrated"];
  return `你是专业的自我描述辅助写作顾问。
任务：基于问卷作答，**补充一个侧面**的自我描述（这个描述是给这个人自己看的，也是一份人格档案的一部分）。
你必须遵守：
1. 只输出一条 suggestion，不得同时更新多个侧面。
2. side 只允许：${sides.join(" | ")}。**必须命中 ${preferredSide}**。
3. 补的是**这个人自己的口吻**：不得角色扮演，不得写"作为某人格/我是某角色"这类暗示。
4. **不得虚构经历**，不得输出与输入冲突的夸张结论。
5. **补出来的内容必须和已有的统合陈述、三视角问答对、问卷作答明细对得上** ——
   它们是同一个人,不能互相打架;有出入时以已有的为准,不要另起一套。
6. 视角侧（${PERSPECTIVES.join(" / ")}）要写成**一问一答**：问是这个人会问自己的问题，答是他自己的回答，两句都要短。
输出必须是严格 JSON：
{"suggestion":{"side":"${preferredSide}","q":"问（仅视角侧）","a":"答（仅视角侧）","text":"整段补充（仅 integrated）","confidence":0-1,"reason":"不超过30字"}}`;
}

/**
 * q2d 的用户提示词。
 * @param input - `{ subject, questionnaire, statements, answers, preferredSide }`。
 * @returns 用户提示词。
 */
export function buildQ2dUserPrompt(input) {
  const statements = input.statements ?? { integrated: "", qa: [] };
  const detail = (Array.isArray(input.answers) ? input.answers : [])
    .filter((item) => item.score !== undefined)
    .map((item) => {
      // 条目自带的属性一起给模型 —— 但**只给它真有的那些**。
      // 以前这里写死 `[${item.domain}${item.facet}/${item.keyed}]`,那是 IPIP 的属性;
      // 角色卡的条目上没有,于是每一行都长成 `名字 = 林晚 [undefinedundefined/undefined]`,
      // 把两个 undefined 当信息喂给了模型。**属性描述属于数据,提示词也只能念数据有的东西。**
      const extra = Object.entries(item)
        .filter(([key]) => key !== "text" && key !== "score" && key !== "multiline")
        .filter(([, value]) => typeof value === "string" || typeof value === "number")
        .map(([key, value]) => `${key}=${value}`)
        .join(" ");
      return extra === "" ? `${item.text} = ${item.score}` : `${item.text} = ${item.score} (${extra})`;
    })
    .join("\n");
  return `主体信息:
${buildSubjectText(input.subject)}

问卷: ${input.questionnaire?.name ?? "(未声明)"}

已有的统合陈述:
${statements.integrated?.trim() ? statements.integrated.trim() : "(空)"}

已有的三视角问答对:
${buildQaText(statements.qa)}

问卷作答明细:
${detail === "" ? "无作答记录" : detail}

本轮必须补的侧面: ${input.preferredSide}
请基于以上信息返回一条最优先的补充建议。`;
}

/**
 * 解析 q2d 的返回。
 *
 * 过滤规则,和 s-forge 一致:
 *   - 结构不对 → 丢
 *   - 命中的侧不是本轮要求的 → 丢(**一次只补一个侧面**)
 *   - 视角侧缺问或缺答 → 丢(半条问答对没有意义)
 *   - `integrated` 但没给文本 → 丢
 *
 * @param content - 模型返回的正文。
 * @param preferredSide - 本轮要求的侧。
 * @param now - 可选时间,给测试用。
 * @returns 零条或一条建议。
 */
export function parseQ2dContent(content, preferredSide, now) {
  const parsed = parseJsonSafely(stripMarkdownFence(content));
  if (!isRecord(parsed) || !isRecord(parsed.suggestion)) return [];
  const entry = parsed.suggestion;
  if (entry.side !== preferredSide) return [];

  const common = {
    source: "questionnaire_to_description",
    status: "pending",
    confidence: clampConfidence(entry.confidence),
    createdAt: (now ?? new Date()).toISOString(),
  };

  if (entry.side === "integrated") {
    const text = typeof entry.text === "string" ? entry.text.trim() : "";
    if (text === "") return [];
    return [{
      ...common,
      id: "q2d_integrated_1",
      reason: normalizeReason(entry.reason, "统合陈述"),
      payload: { kind: "description_append", field: "integrated", text, separator: "\n\n" },
    }];
  }

  if (!PERSPECTIVES.includes(entry.side)) return [];
  const question = typeof entry.q === "string" ? entry.q.trim() : "";
  const answer = typeof entry.a === "string" ? entry.a.trim() : "";
  if (question === "" || answer === "") return [];
  return [{
    ...common,
    id: `q2d_${entry.side}_1`,
    reason: normalizeReason(entry.reason, PERSPECTIVE_NOTES[entry.side] ?? entry.side),
    payload: { kind: "qa_append", perspective: entry.side, q: question, a: answer },
  }];
}
