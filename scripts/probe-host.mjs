// scripts/probe-host.mjs —— 用假 ctx 把宿主的接线走通一遍
//
// 为什么要有它:2026-09-20 踩过一个坑 —— `createMardukRoutes` 返回的是**一个**路由对象,
// 而 host.js 里写成了 `for (const route of ...)`。抛的 TypeError 被 Cordis 吞掉了,
// 现象只是"服务注册了、路由 404",查了半天。
//
// 这个探针就是让那类错**当场现形**:它真的调 apply、真的让 ctx.inject 回调、
// 真的把假请求喂进注册上来的路由。跑一次几百毫秒,比重启一轮便宜得多。
//
// ⚠️ **它验的是 `lib/` 里的代码,不是正在跑的那个 harness。**
// 探针在自己进程里起一个假宿主,所以宿主侧的改动**探针通过 ≠ 线上生效** ——
// 静态插件没有热更新,还是得重启。(2026-09-21 真栽过:探针报 prompt.json 200,
// 我去线上问却是「认不出的请求」,因为那台机器还在跑旧的。)
// 想验线上的话,直接用 HTTP 打 /marduk/... 看应答。
//
// 用法:node scripts/probe-host.mjs

import { readdir, readFile } from "node:fs/promises";

import * as plugin from "../lib/host.js";

const problems = [];

// ---- 假的服务表 ----
const registered = [];
const services = {
  dshHomePath: "C:/Users/al765/.dsh",
  webServer: {
    port: 3080,
    register(route) {
      registered.push(route);
      return () => {};
    },
  },
};

const log = [];
const ctx = {
  get: (name) => services[name],
  provide: (name, value) => {
    services[name] = value;
    return () => {};
  },
  // 关键:依赖齐了就**真的回调**,不齐就不调(和 Cordis 的语义一致)。
  inject: (deps, callback) => {
    const missing = deps.filter((dep) => services[dep] === undefined);
    if (missing.length > 0) {
      log.push(`[inject] 等 ${deps.join(",")}(缺 ${missing.join(",")})`);
      return;
    }
    callback({ get: (name) => services[name] });
  },
  effect: (fn) => fn(),
  logger: { info: (m) => log.push(`[info] ${m}`), warn: (m) => log.push(`[warn] ${m}`) },
};

// ---- 跑真实的 apply ----
try {
  await plugin.apply(ctx, {});
} catch (error) {
  problems.push(`apply 抛了:${error && error.message ? error.message : String(error)}`);
}

if (services.marduk === undefined) {
  problems.push("没有 provide 出 marduk 服务");
}

// ---- 路由注册上来了吗 ----
if (registered.length !== 1) {
  problems.push(`注册了 ${registered.length} 条路由,应该是 1 条`);
} else {
  const route = registered[0];
  if (route.kind !== "prefix") problems.push(`route.kind 是 ${JSON.stringify(route.kind)},应该是 "prefix"`);
  if (route.path !== "/marduk") problems.push(`route.path 是 ${JSON.stringify(route.path)},应该是 "/marduk"`);
  if (typeof route.handler !== "function") problems.push("route.handler 不是函数");
}

// ---- 喂假请求进去,看它响不响应 ----
function fakeRequest(url, method = "GET", body = undefined) {
  const chunks = body === undefined ? [] : [Buffer.from(JSON.stringify(body), "utf8")];
  return {
    url,
    method,
    socket: { remoteAddress: "127.0.0.1" },
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk;
    },
  };
}

function fakeResponse() {
  const out = { status: 0, body: "" };
  return {
    out,
    writeHead(status) { out.status = status; },
    end(body) { out.body = body; },
  };
}

async function hit(url, method, body) {
  const res = fakeResponse();
  await registered[0].handler(fakeRequest(url, method, body), res);
  return res.out;
}

if (registered.length === 1 && typeof registered[0].handler === "function") {
  const list = await hit("/marduk/selves.json");
  if (list.status !== 200) problems.push(`/marduk/selves.json 返回 ${list.status},应该是 200`);
  else {
    const payload = JSON.parse(list.body);
    if (!Array.isArray(payload.selves)) problems.push("列表里没有 selves 数组");
    else log.push(`[路由] selves.json 200,${payload.selves.length} 个 self:${payload.selves.map((s) => s.id).join(", ")}`);
  }

  // 属性描述表:界面靠它渲染分组标签和顺序,不能自己抄一份常量。
  const schema = await hit("/marduk/schema.json");
  if (schema.status !== 200) problems.push(`/marduk/schema.json 返回 ${schema.status},应该是 200`);
  else {
    const shape = JSON.parse(schema.body);
    if (!Array.isArray(shape.perspectives) || shape.perspectives.length === 0) {
      problems.push("schema 里没有 perspectives——界面就没法按视角分组了");
    } else if (shape.perspectives.some((entry) => typeof entry.id !== "string" || typeof entry.description !== "string")) {
      problems.push("schema 的 perspectives 每条都要有 id 和 description");
    } else if (!Array.isArray(shape.perspectiveOrder) || shape.perspectiveOrder.length !== shape.perspectives.length) {
      problems.push("schema 的 perspectiveOrder 要和 perspectives 一一对应(顺序也是属性描述)");
    } else {
      log.push(`[路由] schema.json 200,${shape.perspectives.length} 个视角:${shape.perspectiveOrder.join("/")}`);
    }
  }

  const one = await hit("/marduk/self.json?id=zhi");
  if (one.status !== 200) problems.push(`/marduk/self.json?id=zhi 返回 ${one.status},应该是 200`);
  else {
    const self = JSON.parse(one.body);
    if (self.subject?.id !== "zhi") problems.push("取回来的不是织");
    else log.push(`[路由] self.json 200,${self.subject.name},问答对 ${self.statements.qa.length} 条,答案 ${self.answers?.length ?? 0} 条`);
  }

  const missing = await hit("/marduk/self.json?id=不存在");
  if (missing.status !== 404) problems.push(`不存在的 id 返回 ${missing.status},应该是 404`);

  // **提示词** —— 马杜克的主产出。别的插件要用的就是这一段文本,
  // 所以它必须能从 HTTP 拿到,不能只长在界面里。
  const prompt = await hit("/marduk/prompt.json?id=zhi");
  if (prompt.status !== 200) problems.push(`/marduk/prompt.json?id=zhi 返回 ${prompt.status},应该是 200`);
  else {
    const payload = JSON.parse(prompt.body);
    // 不只是"非空":几节该在的都得在,不然可能是模板悄悄少渲染了一块。
    const wants = ["【客观简历】", "【统合自述】", "【自我陈述】"];
    const absent = wants.filter((mark) => !payload.prompt?.includes(mark));
    if (absent.length > 0) problems.push(`prompt.json 少了这几节:${absent.join(" / ")}`);
    else log.push(`[路由] prompt.json 200,${payload.prompt.length} 字,${wants.length} 节齐全`);
  }
  const promptMissing = await hit("/marduk/prompt.json?id=不存在");
  if (promptMissing.status !== 404) problems.push(`prompt.json 对不存在的 id 返回 ${promptMissing.status},应该是 404`);

  // 题目清单(**授权**路径):界面靠它新建一份空白问卷。
  const items = await hit("/marduk/questionnaire-items.json", "POST", { name: "IPIP-NEO-120", locale: "en" });
  if (items.status !== 200) problems.push(`questionnaire-items.json 返回 ${items.status},应该是 200`);
  else {
    const payload = JSON.parse(items.body);
    if (!Array.isArray(payload.items) || payload.items.length !== 120) {
      problems.push(`题目清单给了 ${payload.items?.length} 条,应该是 120`);
    } else if (payload.items.some((entry) => typeof entry.text !== "string" || !entry.text.trim())) {
      problems.push("题目清单里有没题干的条目——题干是条目的身份");
    } else if (payload.items.some((entry) => "q" in entry || "score" in entry)) {
      problems.push("题目清单里不该有题号或分值——它只出题干和属性");
    } else {
      log.push(`[路由] questionnaire-items.json 200,${payload.items.length} 条题目,`
        + `带描述 ${payload.description ? "是" : "否"}`);
    }
  }

  // 语言不对要**明确报错**,不能静默给英文(那是另一份问卷)。
  const wrongLocale = await hit("/marduk/questionnaire-items.json", "POST", { name: "IPIP-NEO-120", locale: "zh-CN" });
  if (wrongLocale.status !== 400) problems.push(`要一个没有的语言返回 ${wrongLocale.status},应该是 400`);

  // **适配器不只装得下心理量表**:同一条路由,要一份 DND 角色卡的空白卡。
  // 这条是"适配器范式"的证明——角色卡跟量表毫无关系,走的是同一个口子。
  const dnd = await hit("/marduk/questionnaire-items.json", "POST", { name: "DND5E-Character-Sheet", locale: "zh-CN" });
  if (dnd.status !== 200) {
    problems.push(`DND 角色卡返回 ${dnd.status},应该是 200(它没注册上?)`);
  } else {
    const list = JSON.parse(dnd.body).items ?? [];
    const choices = list.filter((item) => Array.isArray(item.options)).length;
    const numeric = list.filter((item) => !Array.isArray(item.options) && item.max !== undefined).length;
    const text = list.filter((item) => !Array.isArray(item.options) && item.max === undefined).length;
    // 三种形态都得有,否则证明不了界面是通用的(写死五级按钮就渲染不出来)。
    if (choices === 0 || numeric === 0 || text === 0) {
      problems.push(`DND 角色卡没覆盖三种输入形态:单选 ${choices} / 数值 ${numeric} / 文本 ${text}`);
    } else if (list.some((item) => "score" in item || "q" in item)) {
      problems.push("空白角色卡里不该有已填的值或题号");
    } else {
      log.push(`[路由] DND 角色卡 ${list.length} 个字段:单选 ${choices} / 数值 ${numeric} / 文本 ${text}`);
    }
  }

  // 收敛:方向不对是调用方的错。
  const badDirection = await hit("/marduk/converge.json", "POST", { id: "zhi", direction: "编的方向" });
  if (badDirection.status !== 400) problems.push(`认不出的收敛方向返回 ${badDirection.status},应该是 400`);

  // 收敛:方向对、self 也在,但探针这个假 ctx **没有 llm / agentDefaultModel**。
  // 应该如实报"拿不到",而不是硬编一个模型去花他的钱。这条同时证明接线是通的。
  const noModel = await hit("/marduk/converge.json", "POST", { id: "zhi", direction: "description_to_questionnaire" });
  if (noModel.status !== 502) {
    problems.push(`没有模型服务时收敛返回 ${noModel.status},应该是 502`);
  } else {
    log.push(`[路由] converge.json 502(预期):${JSON.parse(noModel.body).error}`);
  }

  const noSelf = await hit("/marduk/converge.json", "POST", { id: "不存在", direction: "description_to_questionnaire" });
  if (noSelf.status !== 404) problems.push(`收敛一个不存在的 self 返回 ${noSelf.status},应该是 404`);

  const unknown = await hit("/marduk/whatever.json");
  if (unknown.status !== 404) problems.push(`认不出的路径返回 ${unknown.status},应该是 404`);
}

// ---- 报告 ----
for (const line of log) console.log(line);
if (problems.length > 0) {
  console.error(`\n探针失败(${problems.length} 处):`);
  for (const line of problems) console.error(`  - ${line}`);
  process.exit(1);
}
console.log("\n探针通过:服务、路由、响应都通了。");
