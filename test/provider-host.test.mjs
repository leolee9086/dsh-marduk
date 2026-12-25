import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { apply } from "../src/host.js";
import { changedSpan, createPublication } from "../src/publication.js";

const make = integrated => ({
  schemaVersion: "DSH-SELF-v1", subject: { id: "a", name: "测试", type: "ai_agent" },
  statements: { integrated, qa: [
    { perspective: "ego", tag: "x", q: "q", a: "visible" },
    { perspective: "id", tag: "x", q: "q", a: "hidden-id" },
    { perspective: "ego", tag: "y", q: "q2", a: "hidden-tag" },
  ] },
  presets: [{ preset: "dev", filter: { perspectives: ["ego"], tags: ["x"] } }],
});
function provider() {
  return {
    id: "profiles", formats: { read: ["DSH-SELF-v1"], write: ["DSH-SELF-v1"] },
    list: () => [{ id: "entry", selfId: "a", format: "DSH-SELF-v1", presets: ["dev"] }],
    writes: 0, revision: 0,
    set(content) { this.content = content; this.revision++; },
    async read() {
      if (this.offline) throw new Error("offline");
      return { content: this.content, revision: String(this.revision) };
    },
    async write(id, input) {
      if (input.revision !== String(this.revision)) throw new Error("来源已改变");
      this.writes++;
      if (this.ignored) throw new Error("读回不匹配");
      this.set(input.content); return this.read();
    },
  };
}
async function fixture(t, root, api, override = {}) {
  const effects = [];
  const services = { systemPrompt: { section(spec) { services.spec = spec; } },
    agentPresets: { async list() { return [{ id: "dev" }]; } },
    webServer: { register({ handler }) { services.handler = handler; } },
    sessionProjections: { stateOf() { return services.selected; } },
  };
  const ctx = { get: k => services[k], provide(k, v) { services[k] = v; },
    on(name, listener) { assert.equal(name, "system-prompt/assemble"); services.assemble = listener; },
    effect(start) { effects.push(start()); },
    inject(keys, use) { if (keys.every(k => services[k])) use(ctx); } };
  t.after(() => { for (const stop of effects.reverse()) stop?.(); });
  await apply(ctx, { root, injection: { enabled: true, intervalMs: 0, maxChars: 5 }, ...override });
  if (api) { services.unregister = services.marduk.registerPersonaProvider(api); await services.marduk.refresh(); }
  services.prompt = signal => services.spec.text({ session: { id: "s1", header: { agentPreset: "dev" } }, signal });
  services.request = async (url, body) => {
    const req = Object.assign(Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []), {
      url: "/marduk/" + url, method: body ? "POST" : "GET", socket: { remoteAddress: "127.0.0.1" },
      headers: { "content-type": "application/json" },
    });
    let result;
    await services.handler(req, { writeHead() {}, end(payload) { result = JSON.parse(payload); } });
    return result;
  };
  return services;
}
async function temporary(t) {
  const dir = await mkdtemp(join(tmpdir(), "marduk-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test("双向编辑：保留预设与过滤器、同轮稳定、外部修改冲突、写后复核", async t => {
  const api = provider(); api.set(make("版一"));
  const app = await fixture(t, await temporary(t), api);
  const signal = new AbortController().signal;
  assert.equal(app.spec.interpolate, false);
  const original = app.prompt(signal);
  assert.match(original, /版一/); assert.match(original, /visible/); assert.doesNotMatch(original, /hidden/);
  const self = await app.request("self.json?id=a");
  assert.deepEqual(self.presets, make("").presets);
  self.statements.integrated = "版二";
  const save = revision => app.request("self.json", { id: "a", self, revision });
  const saved = await save(self.revision);
  assert.equal(saved.ok, true, JSON.stringify(saved));
  assert.notEqual(saved.revision, self.revision);
  assert.equal(app.prompt(signal), original); assert.match(app.prompt(), /版二/);
  assert.equal(app.marduk.selfForPreset("dev"), "a");
  api.set(make("外改"));
  assert.match((await save(saved.revision)).error, /改变/); assert.equal(api.writes, 1);
  await app.marduk.refresh(); assert.match(app.prompt(), /外改/);
  api.ignored = true;
  assert.match((await save(app.marduk.get("a").revision)).error, /读回/);
  api.offline = true; await app.marduk.refresh();
  assert.match(app.prompt(), /外改/); assert.match(app.marduk.problems()[0].message, /offline/);
  app.selected = null; assert.equal(app.prompt(), "");
});

test("超过上限重启仍不发布，确认必须对应最新版本，撤销后不复用快照", async t => {
  const dir = await temporary(t), api = provider(); api.set(make("初稿"));
  const first = await fixture(t, dir, api);
  api.set(make("大改版本一共很多字")); await first.marduk.refresh();
  const old = first.marduk.snapshot().injection[0]; assert.equal(old.state, "review");
  api.set(make("新的大改版本二也很多字"));
  const app = await fixture(t, dir, api);
  assert.match(app.prompt(), /初稿/);
  await assert.rejects(app.marduk.publish("dev", old.candidate), /改变/);
  const item = app.marduk.snapshot().injection[0];
  await app.marduk.publish("dev", item.candidate);
  assert.match(app.prompt(), /版本二/);
  api.set({ ...make("无绑定"), presets: [] }); await app.marduk.refresh(); assert.equal(app.prompt(), "");
});

test("跨度、间隔和累计以已发布文本为基准，不以最后一次编辑为基准", () => {
  assert.equal(changedSpan("a😄b", "a新b"), 1);
  assert.equal(changedSpan("abcde", "zbcdf"), 5);
  let time = 0;
  const pub = createPublication({ enabled: true, intervalMs: 10, minChars: 2, maxChars: 3 }, () => time);
  const set = s => pub.update({ selves: new Map([["a", make(s)]]), byPreset: new Map([["dev", { selfId: "a" }]]) });
  set("0"); set("01"); assert.equal(pub.status()[0].state, "accumulating");
  set("012"); time = 9; assert.equal(pub.status()[0].state, "waiting");
  time = 10; assert.match(pub.text("dev"), /012/);
  set("012345"); time = 20; assert.match(pub.text("dev"), /012345/);
  assert.throws(() => createPublication({ minChars: 6, maxChars: 2 }));
});

test("纯本地档案默认不注入，表单往返不丢侧面", async t => {
  const app = await fixture(t, await temporary(t), undefined, { injection: {} });
  assert.equal(app.prompt(), "");
  assert.ok((await app.marduk.save("a", make("本地"))).ok);
  const self = await app.request("self.json?id=a");
  assert.ok((await app.request("self.json", { id: "a", self })).ok);
  assert.equal(app.marduk.selfForPreset("dev"), "a");
});

const textProvider = { id: "notes", formats: { read: ["markdown", "text"], write: ["text"] },
  list: () => [{ id: "a", format: "markdown", presets: ["dev"] }, { id: "b", format: "text" }],
  async read(id) { return { content: `原文 ${id}`, revision: "v1" }; },
  async write(id, doc) { return { ...doc, revision: "v2" }; },
};

test("多制式来源只写声明允许的条目；正文绑定不更改主体身份", async t => {
  const app = await fixture(t, await temporary(t), textProvider);
  assert.equal(app.prompt(), "原文 a");
  assert.equal(app.marduk.selfForPreset("dev"), undefined);
  const [a, b] = app.marduk.snapshot().personas;
  await assert.rejects(app.marduk.writePersona(a.key, "改", "v1"), /只读/);
  assert.equal((await app.marduk.writePersona(b.key, "改", "v1")).text, "改");
  assert.throws(() => app.marduk.registerPersonaProvider({ ...textProvider, id: "bad", formats: { read: ["other"] } }));
  app.unregister(); await app.marduk.refresh(); assert.equal(app.prompt(), "");
});

test("会话只覆盖人格、同轮固定、重启恢复、切换预设及来源卸载后仍能清除", async t => {
  const dir = await temporary(t);
  const app = await fixture(t, dir, textProvider);
  const [item] = app.marduk.snapshot().personas;
  const route = "session-persona.json";
  const set = override => app.request(route, { id: "s1", override });
  const fixed = await set({ key: item.key, text: "原文 a" });
  assert.equal(fixed.override.text, "原文 a");
  assert.equal(app.prompt(), "");
  const assembly = { sections: ["deployment:persona-prefix", "deployment:persona-suffix", "marduk:persona", "tools"].map((name, order) => ({ name, text: "old", order })) };
  const run = async (host, id, origin, signal) => (await host.assemble(assembly, { session: { id, header: { origin } }, signal }, async () => assembly)).sections.map(s => s.text);
  const signal = new AbortController().signal;
  assert.deepEqual(await run(app, "s1", undefined, signal), ["原文 a", "", "", "old"]);
  await set({ text: "手写 ${literal}" });
  assert.equal((await run(app, "s1", undefined, signal))[0], "原文 a");
  assert.equal((await run(app, "s1", "subagent"))[0], "old");
  assert.equal((await run(app, "s2"))[0], "old");
  const second = await fixture(t, dir, undefined, { injection: {} });
  assert.equal((await run(second, "s1"))[0], "手写 ${literal}");
  await second.request(route, { id: "s1", override: null });
  assert.equal((await run(second, "s1"))[0], "old");
});

test("面板绑定独立于自动绑定，版本锁阻止旧预览，重启可恢复并能解绑", async t => {
  const root = await temporary(t);
  const app = await fixture(t, root, textProvider, { injection: {} });
  const panel = await app.request("selves.json");
  assert.deepEqual(panel.presets, ["dev"]);
  const { key } = panel.personas[1];
  const change = { action: "bind", preset: "dev", key, revision: panel.settings.revision };
  assert.equal(app.prompt(), "");
  assert.match((await app.request("settings.json", { ...change, text: "旧版" })).error, /重新预览/);
  const saved = await app.request("settings.json", { ...change, text: "原文 b" });
  assert.equal(app.prompt(), "原文 b");
  assert.match((await app.request("settings.json", { ...change, key: null })).error, /设置已变化/);
  const policy = { ...saved.settings.policy, intervalMs: 0 };
  const value = await app.request("settings.json", { action: "policy", revision: saved.settings.revision, policy });
  const second = await fixture(t, root, textProvider, { injection: {} });
  assert.equal(second.prompt(), "原文 b");
  assert.equal(second.marduk.snapshot().settings.policy.intervalMs, 0);
  second.unregister(); await second.marduk.refresh(); assert.equal(second.prompt(), "");
  const cleared = await second.request("settings.json", { ...change, key: null, revision: value.settings.revision });
  assert.deepEqual(cleared.settings.bindings, []);
});
