// lib/routes.js —— 给界面半边用的 HTTP 路由
//
// 为什么要有这一层:客户端半部**不能**直接调宿主的 Cordis 服务(两个世界),
// 所以 self 的数据得从 HTTP 出来。做法照 dsh-better-session-query 的监控数据面。
//
// 路由:
//   GET  /marduk/selves.json          列表(摘要 + problems + rejected)
//   GET  /marduk/schema.json          属性描述表(视角等),界面渲染分组标签用
//   GET  /marduk/questionnaires.json  已注册实质校验的问卷清单
//   GET  /marduk/self.json?id=zhi     单个 self 的完整内容
//   POST /marduk/self.json            保存({ id, self })——先校验,过了才落盘
//   GET  /marduk/prompt.json?id=zhi   **这个 self 的提示词**(马杜克的主产出)
//   POST /marduk/converge.json        跑一轮双向收敛({ id, direction, preferredSide? })
//                                     ——**只产出待确认建议,不写回**
//
// 安全:非本机请求自己写 403。webServer 不会替你挡。
//
// ⚠️ handler 就是普通的 `async (req, res)`,**不要**写成柯里化。
//    写成 `(connection) => async (req, res)` 的话,webServer 调它只会拿回一个
//    没被执行的函数,响应永远不发,请求卡到超时——踩过,现象是"路由挂了但服务在"。

import { DIRECTIONS } from "./convergence-run.js";
import { isLoopback } from "./loopback.js";
import { buildPersonaPrompt } from "./persona-prompt.js";
import { toSelfDocument } from "./self.js";

/** 路由前缀。 */
export const BASE_PATH = "/marduk";

/**
 * 造 dsh-marduk 的路由。
 * @param options - `{ service, log }`;`service` 是 host.js 里提供的 marduk 服务。
 * @returns `{ kind, path, handler }`,直接交给 `webServer.register`。
 */
export function createMardukRoutes({ service, log }) {
  const prefix = BASE_PATH.replace(/\/+$/, "");

  const json = (res, status, payload) => {
    res.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify(payload));
  };

  /** 读一个 JSON 请求体。 */
  const readJsonBody = async (req) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  };

  return {
    kind: "prefix",
    path: prefix,
    handler: async (req, res) => {
      if (!isLoopback(req)) {
        json(res, 403, { error: "loopback only" });
        return;
      }
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      const route = url.pathname.slice(prefix.length) || "/";

      try {
        if (req.method === "POST" && !/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "")) {
          json(res, 415, { error: "需要 JSON 请求" });
          return;
        }
        if (route === "/persona.json" && req.method === "GET") {
          json(res, 200, service.persona(url.searchParams.get("key"))); return;
        }
        if (route === "/persona.json" && req.method === "POST") {
          const { key, text, revision } = await readJsonBody(req);
          json(res, 200, await service.writePersona(key, text, revision)); return;
        }
        if (route === "/session-persona.json" && req.method === "GET") {
          json(res, 200, service.sessionPersona(url.searchParams.get("id"), url.searchParams.get("preset"))); return;
        }
        if (route === "/session-persona.json" && req.method === "POST") {
          const { id, override, preset } = await readJsonBody(req);
          json(res, 200, await service.setSessionPersona(id, override, preset)); return;
        }
        if (route === "/settings.json" && req.method === "POST") {
          json(res, 200, await service.configure(await readJsonBody(req))); return;
        }
        if (route === "/refresh.json" && req.method === "POST") {
          json(res, 200, await service.refresh());
          return;
        }
        if (route === "/publish.json" && req.method === "POST") {
          const { preset, candidate, channel } = await readJsonBody(req);
          json(res, 200, await service.publish(preset, candidate, channel));
          return;
        }
        if (route === "/selves.json" && req.method === "GET") {
          json(res, 200, await service.panel());
          return;
        }

        // 属性描述表:界面拿它渲染分组标签,不自己抄一份常量。
        if (route === "/schema.json" && req.method === "GET") {
          json(res, 200, service.schema());
          return;
        }

        if (route === "/questionnaires.json" && req.method === "GET") {
          json(res, 200, { questionnaires: service.questionnaires() });
          return;
        }

        // 要一份题目清单(新建空白问卷用)。**这是"授权"路径**:
        // 拿到的题干和属性会被**抄进**新条目,之后那份作答不再依赖适配器。
        // 用 POST 是因为要多带参数(问卷声明本身、被试、语言)。
        if (route === "/questionnaire-items.json" && req.method === "POST") {
          const body = await readJsonBody(req);
          let items;
          try {
            items = await service.questionnaireItems(body.name, {
              questionnaire: body.questionnaire ?? { name: body.name },
              subject: body.subject,
              locale: body.locale,
            });
          } catch (error) {
            // 参数不对是**调用方的错**(比如要了一份不存在的语言),不是服务崩了。
            // 报 500 会让人去查服务端,而他该查的是自己发的那份请求。
            json(res, 400, { error: error && error.message ? error.message : String(error) });
            return;
          }
          if (items === undefined) {
            json(res, 404, { error: `没有为 ${JSON.stringify(body.name)} 注册题目清单(它得手写题目)` });
            return;
          }
          // 顺带把注册表里那份声明带回去——界面新建问卷时要用它填声明,
          // 不然界面就得自己编一段,那是第二份真相。分组维度同理:
          // 界面拿它长选择器,不自己写死"可以按维度分组"。
          const declared = service.questionnaires().find((entry) => entry.name === body.name);
          json(res, 200, {
            name: body.name,
            description: declared?.description,
            groups: declared?.groups,
            items,
          });
          return;
        }

        // 跑一轮双向收敛。**只产出待确认建议,绝不写回**——
        // 写回是人在界面上一条条接受的事。
        if (route === "/converge.json" && req.method === "POST") {
          const body = await readJsonBody(req);
          if (!DIRECTIONS.includes(body.direction)) {
            json(res, 400, { error: `认不出的收敛方向:${JSON.stringify(body.direction)}` });
            return;
          }
          const self = service.get(body.id);
          if (self === undefined) {
            json(res, 404, { error: `没有这个 self:${JSON.stringify(body.id)}` });
            return;
          }
          try {
            const suggestions = await service.converge({
              self,
              direction: body.direction,
              preferredSide: body.preferredSide,
            });
            json(res, 200, { suggestions });
          } catch (error) {
            // 到这一步就不是参数问题了(方向上面已经校验过),是模型那边的事——
            // 报 502 让人知道"上游不配合",而不是去查自己的请求。
            json(res, 502, { error: error && error.message ? error.message : String(error) });
          }
          return;
        }

        // **这个 self 的提示词** —— 马杜克机关的主产出。
        //
        // 为什么要有这个接口:哥对马杜克的定位是「输入问卷 -> 生产提示词」,
        // 而「提示词怎么被怎么使用是别的插件的事情」。所以它得能从外面拿到,
        // 不能只长在界面里 —— 别的插件要用的就是这个东西。
        //
        // 视角标签从 schema 取,和界面用的是**同一份来源**,不另抄一套。
        if (route === "/prompt.json" && req.method === "GET") {
          const id = url.searchParams.get("id");
          const self = service.get(id);
          if (self === undefined) {
            json(res, 404, { error: `没有这个 self:${id}` });
            return;
          }
          const labels = Object.fromEntries(
            (service.schema()?.perspectives ?? []).map((entry) => [entry.id, entry.description]),
          );
          json(res, 200, { id: self.subject?.id, name: self.subject?.name, prompt: buildPersonaPrompt(self, { perspectiveLabels: labels }) });
          return;
        }

        if (route === "/self.json" && req.method === "GET") {
          const id = url.searchParams.get("id");
          const self = service.get(id);
          if (self === undefined) {
            json(res, 404, { error: `没有这个 self:${id}` });
            return;
          }
          // 兼容旧读取者的 bindings；表单写回需要的是文档中的 presets。
          json(res, 200, { ...toSelfDocument(self), bindings: self.bindings, revision: self.revision, source: self.source });
          return;
        }

        if (route === "/self.json" && req.method === "POST") {
          const body = await readJsonBody(req);
          const outcome = await service.save(body.id, body.self, body.revision);
          json(res, outcome.ok ? 200 : 400, outcome);
          return;
        }

        json(res, 404, { error: `认不出的请求:${req.method} ${url.pathname}` });
      } catch (error) {
        const message = error && error.message ? error.message : String(error);
        log?.(`dsh-marduk: 处理 ${req.method} ${url.pathname} 出错:${message}`);
        json(res, 500, { error: message });
      }
    },
  };
}
