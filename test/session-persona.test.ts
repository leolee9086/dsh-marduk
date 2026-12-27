import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sessionPersonas } from "../src/session-persona.ts";
import { createRegistry, type Provider } from "../src/providers.ts";

test("完整系统段由宿主锁定；临时覆盖不影响其他会话或上下文", async t => {
  const root = await mkdtemp(join(tmpdir(), "session-persona-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const sessions = await sessionPersonas(root);
  const context = { session: { id: "a", header: {} } };
  const input = { sections: [{ name: "system", complete: true, order: 1, text: "locked" }] };
  assert.equal(await sessions.assemble(input, context, async () => input), input);
  await assert.rejects(sessions.set("a", { text: "new" }), /complete/);
  await sessions.set("b", { text: "new" });
  const value = sessions.state("b").override;
  assert.equal(value?.mode === "text" && value.text, "new");
});

test("多来源相同条目 ID 独立；非法绑定无法抢占预设", async t => {
  const root = await mkdtemp(join(tmpdir(), "persona-registry-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const registry = createRegistry(root, () => {});
  const base: Provider = { id: "one", formats: { read: ["text"] }, list: () => [{ id: "a", format: "text" }],
    async read() { return { content: "正文", revision: "1" }; } };
  registry.register(base); registry.register({ ...base, id: "two" });
  registry.register({ id: "three", formats: { read: ["DSH-SELF-v1"] },
    list: () => [{ id: "a", selfId: "demo", format: "DSH-SELF-v1" }],
    async read() { return { content: { schemaVersion: "DSH-SELF-v1", subject: { id: "demo", name: "主体", type: "ai_agent" }, presets: ["dev"] }, revision: "1" }; },
  });
  const result = await registry.load(new AbortController().signal);
  assert.equal(result.personas.size, 2); assert.equal(result.byPreset.size, 0);
  assert.match(result.problems[0].message, /未授权/);
});
