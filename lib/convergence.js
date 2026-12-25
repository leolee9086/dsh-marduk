// lib/convergence.js —— 双向收敛的纯逻辑
//
// 移植自 s-forge 的 `app/src/magi/data/convergence/`(d2q 在根、q2d 在 q2d/)。
// 那边是权威;这边逐条对齐,有出入以那边为准。
//
// ## 双向收敛是什么
//
// 一份 self 有两样东西:**描述**(统合陈述 + 三视角问答对)和**问卷作答**。
// 它们本该讲同一个人,但人是分开填的,所以一定对不上。收敛就是让两边互相逼近:
//
//   d2q(描述 → 问卷):看这个人是怎么写自己的,推测他会怎么答问卷上的题
//   q2d(问卷 → 描述):看这份作答,补一段他还没写到的描述
//
// **两个方向都只产出「建议」,绝不自动写。** 人一条条看,接受或拒绝。
//
// ## 三条性质,以及它们各自靠什么落实
//
//   1. **AI 只建议,绝不自动写** —— 生成只产出 `pending`;写回只发生在 `apply*` 里,
//      而 `apply*` 只在人点「接受」时被调用。
//   2. **接受是追加,不是覆盖,而且幂等** —— 描述类建议追加到末尾;已经包含同样内容
//      就跳过。重复应用同一条建议不会产生第二份。
//   3. **手动作答作废该题的待确认建议** —— 人都自己答了,那条推测就没有意义了,
//      自动标成 `rejected`(见 `dismissPendingForAnswer`)。
//
// 外加一条:**状态机显式**。转移表写在 `ALLOWED_TRANSITIONS` 里,非法跳转进 `error`,
// 不是抛异常也不是静默忽略——面板要能显示"出问题了"。
//
// ## 和 s-forge 的一处**必须**不同
//
// s-forge 的问卷建议用 `q`(题号)指认是哪道题。**DSH 没有题号**——题号是位置不是身份,
// 题库一变它就悄悄指向别的东西(见 `数据必须自描述-序号不是身份.md`)。
// 所以这里**用题干指认**:`payload.text` 就是那道题的题干,也就是它的身份。
//
// ---
//
// 时间戳:一律 ISO 串。允许调用方传 `now` 是为了测试能固定时间,不是为了别的。

/** 建议的来源方向。 */
export const SUGGESTION_SOURCES = ["description_to_questionnaire", "questionnaire_to_description"];

/** 建议在确认流程中的状态。 */
export const SUGGESTION_STATUSES = ["pending", "accepted", "rejected"];

/** 一份 self 的问答对可以带哪些视角。 */
export const PERSPECTIVE_VALUES = ["superego", "ego", "id"];

/**
 * 收敛会话的运行状态,以及**允许的转移**。
 *
 * 写成显式转移表而不是散落的 if:流程能一眼看完,而且非法跳转会留下痕迹。
 * `done` 能回到 `generating`(再跑一轮)和 `ready`(还有建议没处理完);
 * `error` 能回 `idle`/`generating`/`ready`(重试)。
 */
export const ALLOWED_TRANSITIONS = {
  idle: ["generating", "ready", "error"],
  generating: ["ready", "error"],
  ready: ["applying", "done", "error"],
  applying: ["ready", "done", "error"],
  done: ["generating", "ready", "idle", "error"],
  error: ["idle", "generating", "ready"],
};

/** 描述类建议追加时的默认分隔符。 */
export const DEFAULT_SEPARATOR = "\n\n";

/** 造一条时间戳。 */
function timestamp(now) {
  return (now ?? new Date()).toISOString();
}

/** 空的收敛会话。 */
export function createEmptySession(now) {
  return { state: "idle", suggestions: [], updatedAt: timestamp(now) };
}

/**
 * 从草稿里恢复一个会话。
 *
 * **宽松恢复**:草稿是本地缓存,脏了不该让整个面板起不来。认不出的部分丢掉,
 * 认得出的留下——但**不编造**建议(编出来的建议会被人当成真的)。
 *
 * @param raw - 任何东西。
 * @param now - 可选的时间。
 * @returns 一个可用的会话。
 */
export function restoreSession(raw, now) {
  const fallback = createEmptySession(now);
  if (raw === null || typeof raw !== "object") return fallback;

  const state = ALLOWED_TRANSITIONS[raw.state] === undefined ? "idle" : raw.state;
  const suggestions = [];
  if (Array.isArray(raw.suggestions)) {
    for (const entry of raw.suggestions) {
      if (entry === null || typeof entry !== "object") continue;
      if (typeof entry.id !== "string" || entry.id === "") continue;
      if (!SUGGESTION_SOURCES.includes(entry.source)) continue;
      if (!SUGGESTION_STATUSES.includes(entry.status)) continue;
      if (entry.payload === null || typeof entry.payload !== "object") continue;
      suggestions.push({
        id: entry.id,
        source: entry.source,
        status: entry.status,
        confidence: Number.isFinite(entry.confidence) ? entry.confidence : 0,
        reason: typeof entry.reason === "string" ? entry.reason : "",
        payload: entry.payload,
        createdAt: typeof entry.createdAt === "string" ? entry.createdAt : timestamp(now),
      });
    }
  }
  const session = {
    state,
    suggestions,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : timestamp(now),
  };
  if (typeof raw.errorMessage === "string" && raw.errorMessage !== "") {
    session.errorMessage = raw.errorMessage;
  }
  return session;
}

/** 把状态换掉,顺带更新时间与错误信息。 */
function withState(session, state, errorMessage, now) {
  return { ...session, state, updatedAt: timestamp(now), errorMessage };
}

/**
 * 状态迁移。
 * @param session - 当前会话。
 * @param next - 想去的状态。
 * @param errorMessage - 转 `error` 时带上原因。
 * @returns 新会话;**非法跳转转成 `error`**,并在消息里写清是从哪跳到哪。
 */
export function transition(session, next, errorMessage, now) {
  const allowList = ALLOWED_TRANSITIONS[session.state];
  // 认不出的目标状态也算非法——打错字不该悄悄生效。
  if (allowList === undefined || !allowList.includes(next)) {
    return withState(session, "error", `非法状态迁移: ${session.state} -> ${next}`, now);
  }
  return withState(session, next, errorMessage, now);
}

/**
 * 造一条待确认建议。
 *
 * 置信度会被夹到 0~1:它直接决定列表里的排序和显示,越界的值会污染两者。
 */
export function createPendingSuggestion(suggestion, now) {
  let confidence = Number(suggestion.confidence);
  if (!Number.isFinite(confidence)) confidence = 0;
  if (confidence < 0) confidence = 0;
  if (confidence > 1) confidence = 1;
  return {
    ...suggestion,
    status: "pending",
    confidence,
    createdAt: timestamp(now),
  };
}

/**
 * 整批换掉建议列表。
 *
 * 状态由**数量**决定:有建议 → `ready`,没有 → `done`。
 * 状态是结果不是输入,所以不单独传。
 */
export function setSuggestions(session, suggestions, now) {
  return {
    ...session,
    state: suggestions.length > 0 ? "ready" : "done",
    suggestions,
    updatedAt: timestamp(now),
    errorMessage: undefined,
  };
}

/** 逐条改状态。 */
export function updateSuggestionStatus(session, id, status, now) {
  return {
    ...session,
    suggestions: session.suggestions.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
    updatedAt: timestamp(now),
  };
}

/** 数某个状态有几条。 */
export function countByStatus(session, status) {
  return session.suggestions.filter((entry) => entry.status === status).length;
}

/**
 * 把一条**问卷**建议写进作答。
 *
 * 按**题干**找题——题干是条目的身份(DSH 没有题号)。
 * - `onlyWhenUnanswered: true` 时,那道题已经有分值就不覆盖(尊重人已经答了的)
 * - 找不到那道题时**不新增**:建议写不回一份它不属于的问卷里
 *
 * `score === undefined` 表示把分退回"未作答"——未作答是正当状态。
 *
 * @returns 新的答案数组;建议不该写回时返回**原样副本**。
 */
export function applySuggestionToAnswers(answers, suggestion) {
  const list = Array.isArray(answers) ? answers : [];
  if (suggestion?.payload?.kind !== "questionnaire_answer") return list.map((item) => ({ ...item }));

  const { text, score, onlyWhenUnanswered } = suggestion.payload;
  const index = list.findIndex((item) => item.text === text);
  if (index < 0) return list.map((item) => ({ ...item }));

  const current = list[index];
  if (onlyWhenUnanswered !== false && current.score !== undefined) {
    return list.map((item) => ({ ...item }));
  }

  const next = list.map((item) => ({ ...item }));
  const { score: _drop, ...rest } = current;
  next[index] = score === undefined ? rest : { ...rest, score };
  return next;
}

/**
 * 把一条**描述**建议写进陈述。
 *
 * 两种落点,因为 DSH 的陈述有两种形状:
 * - `integrated`(统合陈述)**只有一段** → 追加一段文本
 * - `qa`(三视角问答对)是**问答对** → 加一条新问答对,不是往哪一条里塞文字
 *   (往问答对里追加一段自由文本是错的:那会毁掉"这是一个人问自己的一个问题"的形状)
 *
 * **追加不是覆盖**,而且已经包含同样内容就跳过——重复应用同一条建议不会产生第二份。
 *
 * @returns 新的 `statements`;建议不该写回时返回原样副本。
 */
export function applySuggestionToStatements(statements, suggestion) {
  const current = statements ?? { integrated: "", qa: [] };
  const qa = Array.isArray(current.qa) ? current.qa : [];
  const payload = suggestion?.payload;
  if (payload === null || typeof payload !== "object") {
    return { ...current, qa: qa.map((item) => ({ ...item })) };
  }

  if (payload.kind === "description_append") {
    if (payload.field !== "integrated") return { ...current, qa: qa.map((item) => ({ ...item })) };
    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    if (text === "") return { ...current, qa: qa.map((item) => ({ ...item })) };
    const existing = typeof current.integrated === "string" ? current.integrated.trim() : "";
    // 已经包含同样内容 → 幂等,不再追加。
    if (existing.includes(text)) return { ...current, qa: qa.map((item) => ({ ...item })) };
    const separator = typeof payload.separator === "string" ? payload.separator : DEFAULT_SEPARATOR;
    return {
      ...current,
      integrated: existing === "" ? text : `${existing}${separator}${text}`,
      qa: qa.map((item) => ({ ...item })),
    };
  }

  if (payload.kind === "qa_append") {
    const question = typeof payload.q === "string" ? payload.q.trim() : "";
    const answer = typeof payload.a === "string" ? payload.a.trim() : "";
    const perspective = payload.perspective;
    if (question === "" || answer === "" || !PERSPECTIVE_VALUES.includes(perspective)) {
      return { ...current, qa: qa.map((item) => ({ ...item })) };
    }
    // 同视角 + 同问 + 同答 = 同一条,已经有了就不再加。
    const duplicated = qa.some((item) =>
      item.perspective === perspective && item.q === question && item.a === answer);
    if (duplicated) return { ...current, qa: qa.map((item) => ({ ...item })) };
    return { ...current, integrated: current.integrated, qa: [...qa, { q: question, a: answer, perspective }] };
  }

  return { ...current, qa: qa.map((item) => ({ ...item })) };
}

/**
 * 人自己答了一道题 → 把针对那道题的待确认建议**作废**。
 *
 * 为什么必须这样:那条建议是在猜"他会怎么答",而他现在自己答了。留着它,
 * 面板上就会出现一条和事实冲突的"建议",接受它反而会覆盖人刚写的。
 *
 * 只动 `pending` 的、问卷类的、题干对得上的那些;返回被作废的条数。
 */
export function dismissPendingForAnswer(session, answerText, now) {
  let touched = 0;
  const suggestions = session.suggestions.map((entry) => {
    if (entry.status !== "pending") return entry;
    if (entry.payload?.kind !== "questionnaire_answer") return entry;
    if (entry.payload.text !== answerText) return entry;
    touched += 1;
    return { ...entry, status: "rejected" };
  });
  if (touched === 0) return session;
  const dismissed = { ...session, suggestions, updatedAt: timestamp(now) };
  // 处理完一轮之后状态跟着变:还有待确认的就回 ready,没有了就是 done。
  const next = dismissed.suggestions.some((entry) => entry.status === "pending") ? "ready" : "done";
  const applying = transition(dismissed, "applying", undefined, now);
  return transition(applying, next, undefined, now);
}
