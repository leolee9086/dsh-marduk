// lib/convergence-run.js —— 收敛的**唯一一次 IO**
//
// 纯逻辑在别处:`convergence.js`(状态机与写回)、`convergence-llm.js`(提示词与解析)。
// 这个文件只做三件事:**挑模型、发一次流式请求、把 chunk 拼成文本**。
//
// ## 为什么单独一个文件
//
// 因为它是唯一需要 `ctx` 的地方。把它圈起来,另外两个文件就能在没有运行时、没有网络的情况下测。
//
// ## 消息为什么是手搓的
//
// DSH 插件**不许 import 任何 `@deepseek-ai/*` 包**(那会把插件焊死在某个 DSH 版本上),
// 所以用不了 `createUserMessage` 这些工厂。好在工厂做的就是
// `{ id: randomUUID(), role, content, source }` 再加个冻结,运行时的形状就是这个——
// 这里照着搓一份,不是猜的。
//
// ## 模型怎么选
//
// 手册给的优先级是:会话待使用的模型 → 最近一次请求的模型 → 默认。
// **前两级这里用不上**:这个面板是全局的,不属于任何一次会话,也就没有"这次对话的模型"。
// 所以走 `agentDefaultModel.currentSelection()`。
//
// ## chunk 怎么处理
//
// 照抄手册那张表。两条最容易错:
//   - `reasoning-delta` **要忽略**——推理模型的思考内容不是结果
//   - `block-end` 对文本块要**覆盖**而不是接着累加,否则和 `text-delta` 重复算一遍

import { randomUUID } from "node:crypto";

import {
  D2Q_MAX_TOKENS,
  D2Q_TEMPERATURE,
  MAX_ATTEMPTS,
  Q2D_MAX_TOKENS,
  Q2D_TEMPERATURE,
  buildD2qSystemPrompt,
  buildD2qUserPrompt,
  buildQ2dSystemPrompt,
  buildQ2dUserPrompt,
  parseD2qContent,
  parseQ2dContent,
  resolvePreferredSide,
} from "./convergence-llm.js";

/** 两个方向。 */
export const DIRECTIONS = ["description_to_questionnaire", "questionnaire_to_description"];

/**
 * 挑这次调用用哪个模型。
 * @param ctx - 插件上下文。
 * @returns `{ provider, model }`。
 * @throws 拿不到时——**不猜一个默认值**,那会用一个用户没选过的模型去花他的钱。
 */
function resolveRoute(ctx) {
  const selection = ctx.get("agentDefaultModel")?.currentSelection?.();
  if (selection?.provider === undefined || selection?.model === undefined) {
    throw new Error("拿不到当前模型(agentDefaultModel 没给出 provider/model),无法发起收敛");
  }
  return selection;
}

/**
 * 把一次流式返回拼成文本。
 *
 * @param stream - `llm.stream(...)` 的返回。
 * @returns 拼好的正文。
 * @throws 模型想调工具、返回为空、超出 token 预算、或流以错误结束时。
 */
async function collectText(stream) {
  /** 按块下标累加——一次返回可能有多个文本块。 */
  const byIndex = new Map();
  let failure;

  for await (const chunk of stream) {
    switch (chunk?.type) {
      case "block-start":
        // 纯文本任务不该调工具。真调了说明提示词或模型不对,不能当没看见。
        if (chunk.blockType === "tool-call") throw new Error("模型尝试调用工具,但这次任务不该有工具");
        break;
      case "text-delta":
        byIndex.set(chunk.index, (byIndex.get(chunk.index) ?? "") + chunk.text);
        break;
      case "reasoning-delta":
        // 推理内容**不是结果**,丢掉。
        break;
      case "block-end":
        // 以块为准**覆盖**,不然会和 text-delta 重复累加一遍。
        if (chunk.block?.type === "text") byIndex.set(chunk.index, chunk.block.text ?? "");
        break;
      case "usage":
        // 这一路不需要 token 计量:结果就是拼出来的那段正文。
        // `StreamChunk` 是**闭合**联合,七个成员一个都不能漏 ——
        // 漏了就会掉进下面的 default 被当成"认不出的类型"抛出来(2026-09-21 真踩过,
        // 症状是收敛整个 502、界面上只显示一句「认不出的流式块类型:"usage"」)。
        break;
      case "tool-call-delta":
        throw new Error("模型尝试调用工具,但这次任务不该有工具");
      case "finish":
        if (chunk.reason?.kind === "error" || chunk.reason?.kind === "aborted") {
          failure = chunk.reason.failure ?? {};
        } else if (chunk.reason?.kind === "max-tokens") {
          throw new Error("模型输出被 token 预算截断了,拿不到完整建议(把 maxTokens 调大)");
        } else if (chunk.reason?.kind !== "stop") {
          throw new Error(`模型返回以 ${JSON.stringify(chunk.reason?.kind)} 结束,不是正常收尾`);
        }
        break;
      default:
        // 认不出的块类型**直接报错**,不静默跳过——跳过可能正好丢掉正文。
        // `StreamChunk` 是闭合联合,所以这里理应永不发生;真发生了说明上游加了新成员,
        // 那时该做的是**把它补进上面那份清单**,而不是在这儿放行。
        throw new Error(`认不出的流式块类型:${JSON.stringify(chunk?.type)}`);
    }
  }

  if (failure !== undefined) {
    throw new Error(`模型调用失败:${failure.message ?? "未知原因"}`
      + (failure.code === undefined ? "" : `(${failure.code})`));
  }

  const ordered = [...byIndex.entries()].sort(([a], [b]) => a - b).map(([, text]) => text).join("");
  if (ordered.trim() === "") throw new Error("模型返回为空");
  return ordered;
}

/**
 * 造一个收敛执行器。
 *
 * **同一个 self 同时只跑一个**:新的请求来了就把上一个 `abort()` 掉
 * (旧的以 `superseded` 结束)。不这样做的话,两次生成的结果会互相覆盖,
 * 而用户看到的是随机的哪一个先回来。
 *
 * @param ctx - 插件上下文(要有 `llm`;`agentDefaultModel` 用来选模型)。
 * @param log - 可选,记一行日志。
 * @returns `{ run, dispose }`。
 */
export function createConvergenceRunner(ctx, log) {
  /** selfId → { controller }。 */
  const inFlight = new Map();

  async function run(input) {
    const direction = input?.direction;
    if (!DIRECTIONS.includes(direction)) {
      throw new Error(`认不出的收敛方向:${JSON.stringify(direction)}`);
    }
    const self = input.self;
    if (self === undefined) throw new Error("要收敛就必须给一份 self");

    // 同目标去重:这一份 self 上还在跑的那次,让它停下来。
    const previous = inFlight.get(self.subject?.id);
    if (previous !== undefined) previous.controller.abort("superseded");

    const controller = new AbortController();
    inFlight.set(self.subject?.id, { controller });

    try {
      return await generate(ctx, self, direction, input, controller.signal, log);
    } finally {
      // 只有自己还是"当前那一次"时才清掉——否则会把后来者的登记抹掉。
      if (inFlight.get(self.subject?.id)?.controller === controller) {
        inFlight.delete(self.subject?.id);
      }
    }
  }

  return {
    run,
    /** 卸载时把在途的请求都停掉并等它们结算。 */
    async dispose() {
      const pending = [...inFlight.values()];
      for (const entry of pending) entry.controller.abort("disposed");
      inFlight.clear();
    },
  };
}

/**
 * 真发一次请求,失败就重试(最多 `MAX_ATTEMPTS` 次)。
 *
 * 重试的理由和 s-forge 一样:模型偶发输出非法 JSON 或空内容,再问一次通常就好——
 * 直接把人晾在一个失败上不值得。
 */
async function generate(ctx, self, direction, input, signal, log) {
  const statements = self.statements ?? { integrated: "", qa: [] };
  const answers = Array.isArray(self.answers) ? self.answers : [];
  const questionnaire = self.questionnaire;

  // 没有可依据的东西时不发请求——白花一次钱,还必然拿不到有用的建议。
  if (direction === "description_to_questionnaire") {
    const hasAny = (statements.integrated ?? "").trim() !== ""
      || (Array.isArray(statements.qa) && statements.qa.length > 0);
    if (!hasAny) return [];
  } else if (answers.filter((item) => item.score !== undefined).length === 0) {
    return [];
  }

  const route = resolveRoute(ctx);
  const llm = ctx.get("llm");
  if (llm === undefined) throw new Error("拿不到 llm 服务,无法发起收敛");

  let lastError = "模型没有给出可用的建议";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const preferredSide = direction === "questionnaire_to_description"
      ? resolvePreferredSide(statements, input.preferredSide)
      : undefined;
    const system = direction === "description_to_questionnaire"
      ? buildD2qSystemPrompt()
      : buildQ2dSystemPrompt(preferredSide);
    const user = direction === "description_to_questionnaire"
      ? buildD2qUserPrompt({ subject: self.subject, questionnaire, statements, answers })
      : buildQ2dUserPrompt({ subject: self.subject, questionnaire, statements, answers, preferredSide });
    const temperature = direction === "description_to_questionnaire" ? D2Q_TEMPERATURE : Q2D_TEMPERATURE;
    const maxTokens = direction === "description_to_questionnaire" ? D2Q_MAX_TOKENS : Q2D_MAX_TOKENS;

    // 自己发起的模型调用要留痕:出问题时能查到当时到底问了什么。
    log?.(`dsh-marduk: 收敛 ${direction} ${route.provider}/${route.model}`
      + ` 第 ${attempt}/${MAX_ATTEMPTS} 次,${system.length + user.length} 字`);

    try {
      const stream = llm.stream({
        provider: route.provider,
        model: route.model,
        system,
        messages: [{
          id: randomUUID(),
          role: "user",
          content: [{ type: "text", text: user }],
          source: { kind: "user" },
        }],
        temperature,
        maxTokens,
        signal,
      });
      const content = await collectText(stream);
      // **显式确认一次取消**。适配器通常会按 signal 抛错,但不能指望它:
      // 流要是正常跑完了,后面照样会把结果当成"这次生成的答案"交上去,
      // 而这次生成其实早被顶掉了——两次结果互相覆盖就是这么来的。
      if (signal?.aborted === true) throw new Error("这次生成已被取消");
      const suggestions = direction === "description_to_questionnaire"
        ? parseD2qContent(content, answers)
        : parseQ2dContent(content, preferredSide);
      if (suggestions.length > 0) return suggestions;
      lastError = "模型返回结构有效但没有可用建议";
    } catch (error) {
      // 用户主动取消(换了一次生成、或插件卸载)不该被当成失败重试。
      if (signal?.aborted === true) throw new Error("这次生成已被取消");
      lastError = error && error.message ? error.message : String(error);
    }
  }
  throw new Error(lastError);
}
