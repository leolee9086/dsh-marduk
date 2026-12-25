// scripts/probe-form.mjs —— 探针:表单引擎的放值/取值那一步到底通不通
//
// 为什么要有它:`@tanstack/form-core` 是**框架无关**的,所以这一步能在 Node 里跑,
// 不用等浏览器。界面出问题的时候,先在这里排除掉"值根本没进引擎"这一层,
// 剩下的才可能是渲染层的事。
//
// 用完可以删;留着的话,改引擎版本之后跑一遍也值。

import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { fieldNameOf, toFormValues } from "../src/answers-form.js";

// `@tanstack/form-core` 是 `@tanstack/react-form` 的**传递**依赖,pnpm 不会把它提到顶层,
// 直接 `import "@tanstack/form-core"` 会 ERR_MODULE_NOT_FOUND。
// 从 react-form 自己那条依赖边去解析最稳 —— 不写死 store 里的版本号路径。
const require = createRequire(import.meta.url);
const reactFormDir = dirname(require.resolve("@tanstack/react-form/package.json"));
const formCoreDir = dirname(createRequire(join(reactFormDir, "index.cjs")).resolve("@tanstack/form-core/package.json"));

// ⚠️ **必须测浏览器实际拿到的那份构建。**
// esbuild 在 `platform: "browser"` 下按 `mainFields: ["browser","module","main"]` 解析,
// `module` 排在 `main` 前面 —— 所以产物里是 **ESM** 那份(`dist/esm`)。
// 而 `require.resolve` 给的是 `main`(**CJS** 那份)。两份是**不同的代码**,
// 第一版探针测的是 CJS,却拿来给浏览器里的现象下结论 —— 那是无效证据。
const esmEntry = join(formCoreDir, "dist", "esm", "index.js");
const { FormApi } = await import(pathToFileURL(esmEntry).href);
console.log(`被测的是:${esmEntry}`);

// 拿一个真 self 的 answers(默认 talos —— 那张 DND 角色卡有 47 条,值都是可读的文本/数字)。
const selfPath = process.argv[2] ?? "C:\\Users\\al765\\.dsh\\.selves\\talos\\self.yaml";
const yaml = await readFile(selfPath, "utf8");

// 只需要 answers 一段,不引 YAML 解析器:按 `- text:` / `score:` 扫一遍。
// 缩进**不写死** —— 写死过一次,结果一条都没扫到,而探针还报了"通过"(0/0 的空洞通过)。
const answers = [];
let current = null;
for (const line of yaml.split(/\r?\n/)) {
  const textMatch = /^\s*- text:\s*(.*)$/.exec(line);
  if (textMatch) {
    if (current) answers.push(current);
    current = { text: textMatch[1].trim() };
    continue;
  }
  if (current === null) continue;
  const scoreMatch = /^\s*score:\s*(.*)$/.exec(line);
  if (scoreMatch) current.score = scoreMatch[1].trim();
}
if (current) answers.push(current);

console.log(`从 ${selfPath} 读到 ${answers.length} 条作答`);
console.log(`其中带值的:${answers.filter((item) => item.score !== undefined).length}`);

// 扫不到东西就是探针自己坏了,**不能报通过** —— 空集合上的"全过"没有意义。
if (answers.length === 0) {
  console.error("一条作答都没扫到:探针的解析写错了,不是被测对象的问题");
  process.exit(1);
}

const values = toFormValues(answers);
console.log(`toFormValues 产出的键:${Object.keys(values).length} 个`);
console.log(`样例:${JSON.stringify(Object.entries(values).slice(0, 2))}`);

// ---- 真正要验的那一步 ----
//
// ⚠️ 分两种跑:**挂载过** 和 **没挂载**。
// 界面那边我从来没显式调过 `mount()`(以为 `useForm` 会代劳),
// 所以"没挂载时 reset 到底写不写 store"这件事必须单独验一次 ——
// 这正是第一次探针漏掉的差别。
for (const mounted of [true, false]) {
  const form = new FormApi({ defaultValues: {} });
  if (mounted) form.mount();
  form.reset(values);

  let hit = 0;
  const misses = [];
  for (const item of answers) {
    if (form.getFieldValue(fieldNameOf(item.text)) === undefined) misses.push(item.text);
    else hit += 1;
  }

  const label = mounted ? "挂载后" : "没挂载";
  console.log(`\n[${label}] reset 之后 getFieldValue 命中 ${hit}/${answers.length}`);
  if (misses.length > 0) {
    console.log(`  取不到的:${misses.slice(0, 5).join(" / ")}${misses.length > 5 ? " …" : ""}`);
    // 挂载过还取不到才是被测对象的问题;没挂载取不到只是说明 mount 是必需的。
    if (mounted) process.exitCode = 1;
  }
}
