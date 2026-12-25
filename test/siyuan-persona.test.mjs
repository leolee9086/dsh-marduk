import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import yaml from "js-yaml";
import { apply } from "../src/host.js";
import { sourceMap, readSource } from "../src/siyuan.js";
import { changedSpan, createPublication } from "../src/publication.js";

const source = { kernelId: "my-kernel", blockId: "20261216000000-abc1234", selfId: "a", presets: ["dev"] };
const make = integrated => ({
  schemaVersion: "DSH-SELF-v1", subject: { id: "a", name: "测试", type: "ai_agent" },
  statements: { integrated, qa: [
    { perspective: "ego", tag: "x", q: "q", a: "visible" },
    { perspective: "id", tag: "x", q: "q", a: "hidden-id" },
    { perspective: "ego", tag: "y", q: "q2", a: "hidden-tag" },
  ] },
  presets: [{ preset: "dev", filter: { perspectives: ["ego"], tags: ["x"] } }],
});
function kernel() {
  return {
    set(doc) { this.body = "```yaml\n" + yaml.dump(doc) + "```"; },
    writes: 0,
    async invoke(name, args) {
      assert.equal(args.id, source.blockId);
      assert.equal(args.kernelId, source.kernelId);
      if (this.offline) throw new Error("offline");
      if (name === "siyuan_update") {
        assert.equal(args.action, "block");
        this.writes++;
        if (!this.ignored) this.body = args.data;
        return { summary: "{}" };
      }
      assert.equal(name, "siyuan_query");
      const id = args.id;
      const kramdown = this.body + `\n{: id="${this.innerId ?? id}" updated="20261216000000"}`;
      return { summary: JSON.stringify({ id, kramdown }) };
    },
  };
}
async function fixture(t, root, api, override = {}) {
  const effects = [];
  const services = { siyuan: api, systemPrompt: { section(spec) { services.spec = spec; } },
    webServer: { register({ handler }) { services.handler = handler; } },
    sessionProjections: { stateOf() { return services.selected; } },
  };
  const ctx = { get: k => services[k], provide(k, v) { services[k] = v; },
    effect(start) { effects.push(start()); },
    inject(keys, use) { if (keys.every(k => services[k])) use(ctx); } };
  t.after(() => { for (const stop of effects.reverse()) stop?.(); });
  await apply(ctx, { root, siyuan: [source], injection: { enabled: true, intervalMs: 0, maxChars: 5 }, ...override });
  services.prompt = signal => services.spec.text({ agent: { session: { header: { agentPreset: "dev" } } }, signal });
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
  const api = kernel(); api.set(make("版一"));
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
  const dir = await temporary(t), api = kernel(); api.set(make("初稿"));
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

test("拒绝文档根、越界绑定和重复块", async () => {
  const api = kernel(), src = sourceMap([source]).get("a"); api.set(make("A"));
  api.innerId = "20261216000000-yyyyyyy";
  await assert.rejects(readSource(api, src), /代码块/);
  delete api.innerId; api.set({ ...make("A"), presets: ["admin"] });
  await assert.rejects(readSource(api, src), /未获准/);
  assert.throws(() => sourceMap([source, source]), /重复/);
});

test("纯本地档案默认不注入，表单往返不丢侧面", async t => {
  const app = await fixture(t, await temporary(t), undefined, { siyuan: [], injection: {} });
  assert.equal(app.spec, undefined);
  assert.ok((await app.marduk.save("a", make("本地"))).ok);
  const self = await app.request("self.json?id=a");
  assert.ok((await app.request("self.json", { id: "a", self })).ok);
  assert.equal(app.marduk.selfForPreset("dev"), "a");
});
