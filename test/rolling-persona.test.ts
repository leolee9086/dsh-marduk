import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sessionPersonas } from "../src/session-persona.ts";
import { personaSettings } from "../src/persona-settings.ts";

const source = { provider: "notes", id: "doc" };
const key = JSON.stringify([source.provider, source.id]);
const policy = { enabled: false, intervalMs: 0, minChars: 1, maxChars: 4 };
const index = (text: string) => ({
  personas: new Map([[key, { source, name: "灯塔", text }]]),
  scanned: new Set([source.provider]), failed: new Set<string>(),
  textPresets: new Map(), byPreset: new Map(), selves: new Map(),
});
async function temporary(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "marduk-rolling-"));
  t.after(() => rm(root, { recursive: true }));
  return root;
}

test("升级：同名旧会话保留独立正文，旧预设继承发布基准而非待审大改", async t => {
  const root = await temporary(t);
  const save = (suffix: string, data: object) => writeFile(join(root, `.marduk-${suffix}.json`), JSON.stringify(data));
  const previous = JSON.stringify(["dev", null, source, null]);
  await save("overrides", [["s1", { text: "会话旧快照", source: "灯塔" }]]);
  await save("settings", { revision: "old", bindings: [["dev", key]], policy });
  await save("published", [[previous, { text: "已发布", at: 10 }]]);
  const sessions = await sessionPersonas(root);
  const publication = await personaSettings(root, policy, sessions.values);
  publication.update(index("来源已改成另一篇文章"));
  const original = sessions.state("s1").override;
  assert.equal(original?.mode, "text");
  assert.equal(publication.resolve(original, "dev", true)?.text, "会话旧快照");
  assert.equal(publication.resolve(null, "dev", true)?.text, "已发布");
  assert.equal(publication.status()[0].state, "review");
});

test("预设冻结与会话跟随相互独立，恢复后共享最后发布版本", async t => {
  const root = await temporary(t);
  const sessions = await sessionPersonas(root);
  const initial = index("甲版");
  const pub = await personaSettings(root, policy, sessions.values);
  pub.update(initial);
  const pin = { action: "bind", preset: "dev", mode: "pinned", key, text: "甲版", revision: "initial" };
  await pub.change(pin, initial, ["dev"]);
  const ref = pub.select({ key, text: "甲版" });
  await sessions.set("s", ref);
  pub.update(initial);
  const changed = index("乙版");
  pub.update(changed);
  assert.equal(pub.resolve(ref, "dev")?.text, "甲版", "仅读取面板时保持旧版本");
  assert.equal(pub.resolve(ref, "dev", true)?.text, "乙版");
  const reopened = await personaSettings(root, policy, sessions.values);
  reopened.update(changed);
  assert.equal(reopened.resolve(null, "dev", true)?.text, "甲版");
  await reopened.change({ ...pin, revision: reopened.describe().revision, mode: "follow", text: "乙版" }, changed, ["dev"]);
  assert.equal(reopened.resolve(null, "dev", true)?.text, "乙版");
});
