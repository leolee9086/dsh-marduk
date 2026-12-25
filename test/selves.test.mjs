// test/selves.test.mjs —— 从根目录装载 self
//
// 文件系统是**注入**进来的,所以这里不碰真实磁盘:测的是装载逻辑本身,
// 不是 node:fs 好不好用。

import assert from "node:assert/strict";
import test from "node:test";
import yaml from "js-yaml";

import { FACETS, PERSPECTIVES, TRAITS } from "../src/self.js";
import { loadSelves } from "../src/selves.js";

/** 造一份合法 self 文档的文本。 */
function selfText(id, extra = {}) {
  const traits = {};
  for (const key of TRAITS) traits[key] = 0.5;
  const facets = {};
  for (const key of FACETS) facets[key] = 0.5;
  const qa = PERSPECTIVES.map((perspective) => ({
    q: `${perspective} 会怎么问`,
    a: `${perspective} 会怎么答`,
    perspective,
  }));
  return yaml.dump({
    schemaVersion: "DSH-SELF-v1",
    subject: { id, name: id, type: "ai_agent" },
    personaBase: { traits, facets },
    statements: { integrated: "我是我。", qa },
    ...extra,
  });
}

/**
 * 造一套假的文件系统。
 * @param tree - `{ "<selfId>": "<self.yaml 内容>" | null }`;null 表示读不出来。
 * @param options - `{ missingRoot }`。
 */
function fakeFs(tree, options = {}) {
  return {
    async readdir(directory) {
      if (options.missingRoot) {
        const error = new Error("no such directory");
        error.code = "ENOENT";
        throw error;
      }
      return Object.keys(tree).map((name) => ({ name, isDirectory: () => true }));
    },
    async readFile(path) {
      const name = path.split(/[\\/]/).filter(Boolean).at(-2);
      const content = tree[name];
      if (content === null || content === undefined) {
        const error = new Error("no such file");
        error.code = "ENOENT";
        throw error;
      }
      return content;
    },
  };
}

async function load(tree, options) {
  const fs = fakeFs(tree, options);
  return await loadSelves({
    root: "/selves",
    readFile: fs.readFile,
    readdir: fs.readdir,
    parseYaml: (text) => yaml.load(text),
  });
}

test("装载成功时,self 进 selves,声明的 preset 进 byPreset", async () => {
  const result = await load({
    zhi: selfText("zhi", { presets: ["cordis-no-subagents"] }),
    other: selfText("other"),
  });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.rejected, []);
  assert.deepEqual([...result.selves.keys()], ["other", "zhi"]);
  assert.equal(result.byPreset.get("cordis-no-subagents").selfId, "zhi");
  // 裸 id = 全相,所以没有 filter。
  assert.equal(result.byPreset.get("cordis-no-subagents").filter, undefined);
  assert.match(result.selves.get("zhi").directory, /zhi$/);
});

test("多个 preset 可以跑同一个 self,各自取自己的侧面", async () => {
  const result = await load({
    zhi: selfText("zhi", {
      presets: [
        "cordis-no-subagents",
        { preset: "cordis-melchior", filter: { perspectives: ["superego"] } },
      ],
    }),
  });
  assert.deepEqual(result.problems, []);
  assert.equal(result.byPreset.get("cordis-no-subagents").selfId, "zhi");
  assert.equal(result.byPreset.get("cordis-no-subagents").filter, undefined);
  assert.equal(result.byPreset.get("cordis-melchior").selfId, "zhi");
  assert.deepEqual(result.byPreset.get("cordis-melchior").filter, { perspectives: ["superego"] });
});

test("根目录不存在是正常状态(还没立过 self),不是错误", async () => {
  const result = await load({}, { missingRoot: true });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.rejected, []);
  assert.equal(result.selves.size, 0);
});

test("YAML 坏了:报错,并且那个 self 就是没有身份", async () => {
  const result = await load({ zhi: "这不是: 合法的: yaml: [" });
  assert.equal(result.selves.size, 0);
  assert.equal(result.problems.length, 1);
  assert.equal(result.problems[0].selfId, "zhi");
  assert.match(result.problems[0].message, /不是合法的 YAML/);
});

test("self.yaml 读不出来时也是报错,不退回空文档", async () => {
  const result = await load({ zhi: null });
  assert.equal(result.selves.size, 0);
  assert.match(result.problems[0].message, /读不到 self\.yaml/);
});

test("目录名和 subject.id 不一致要拒绝——'这个 self 是谁'只能有一个答案", async () => {
  const result = await load({ zhi: selfText("someone-else") });
  assert.equal(result.selves.size, 0);
  assert.equal(result.problems[0].field, "subject.id");
  assert.match(result.problems[0].message, /必须一致/);
});

test("校验失败时错误带上 selfId,并且那个 self 不进 selves", async () => {
  const broken = yaml.dump({
    schemaVersion: "DSH-SELF-v1",
    subject: { id: "zhi", name: "织", type: "ai_agent" },
    personaBase: { traits: { O: 0.5 }, facets: {} },
    statements: { integrated: "我是我。", qa: [] },
  });
  const result = await load({ zhi: broken });
  assert.equal(result.selves.size, 0);
  assert.ok(result.problems.length > 0);
  assert.ok(result.problems.every((item) => item.selfId === "zhi"));
});

test("绑定写坏了:身份照样装进来,坏的只是那一条绑定", async () => {
  const result = await load({
    zhi: selfText("zhi", {
      presets: [
        { preset: "cordis-melchior", filter: { perspectives: ["melchior"] } }, // 视角名不对
        "cordis-no-subagents",
      ],
    }),
  });
  // 身份在。
  assert.deepEqual([...result.selves.keys()], ["zhi"]);
  // 好的那条绑定照常生效。
  assert.equal(result.byPreset.get("cordis-no-subagents").selfId, "zhi");
  // 坏的那条不生效——它必须朝闭,绝不能退回全相。
  assert.equal(result.byPreset.has("cordis-melchior"), false);
  assert.equal(result.problems.length, 0, "身份级错误不该有");
  assert.equal(result.rejected.length, 1);
  assert.equal(result.rejected[0].selfId, "zhi");
  assert.match(result.rejected[0].message, /认不出的视角/);
});

test("两个 self 抢同一个 preset 是配置错误,不许'谁后扫到谁赢'", async () => {
  const result = await load({
    alpha: selfText("alpha", { presets: ["shared"] }),
    beta: selfText("beta", { presets: ["shared"] }),
  });
  // 目录按名字排序,alpha 先到;beta 的第二次声明被拒。
  assert.equal(result.byPreset.get("shared").selfId, "alpha");
  assert.equal(result.rejected.length, 1);
  assert.equal(result.rejected[0].selfId, "beta");
  assert.match(result.rejected[0].message, /已经被 self "alpha" 声明/);
  // 两个 self 自己都好好的。
  assert.deepEqual([...result.selves.keys()], ["alpha", "beta"]);
});

test("坏掉一个 self 不影响别的 self", async () => {
  const result = await load({
    broken: "不是: 合法: yaml: [",
    zhi: selfText("zhi", { presets: ["p"] }),
  });
  assert.deepEqual([...result.selves.keys()], ["zhi"]);
  assert.equal(result.byPreset.get("p").selfId, "zhi");
  assert.equal(result.problems.length, 1);
});

test("点开头的目录不当成 self 目录", async () => {
  const result = await load({ ".hidden": selfText(".hidden"), zhi: selfText("zhi") });
  assert.deepEqual([...result.selves.keys()], ["zhi"]);
});
