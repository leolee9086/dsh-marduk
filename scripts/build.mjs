// scripts/build.mjs —— 构建 lib/
//
// 两条路:
//   宿主半部 src/*.js    校验(能真的 import 起来)后**逐字节拷贝**
//   客户端半部 src/client.jsx  用 esbuild **打包**成 lib/client.js
//
// 为什么客户端要编译:界面是列表 + 表单 + 问答对编辑器,手写 createElement 会难读难改。
// 能不能用 JSX **取决于构建流程,不取决于 DSH**——web server 只要求"原样下发的那份
// 文件是能跑的经典脚本",它是不是编译产物,它不管。
//
// 为什么客户端要**打包**而不是只编译:界面需要收敛的写回规则(接受一条建议要往哪儿写、
// 怎么写才幂等)。那是**数据逻辑**,只有一份,在 `src/convergence.js` 里。
// 不打包的话界面就只能自己抄一份——**第二份真相**,迟早和宿主那份对不上。
// 打包之后界面直接 `import` 那一份就行。
//
// 输出是 IIFE:**全部包进函数作用域,一个全局都不漏**。
// 早先用 `format: "cjs"` 踩过大坑 —— esbuild 会把 `var __create`/`var __defProp`
// 这类助手声明在**全局作用域**,等于往页面上撒全局变量;而带外部依赖的包还会在
// **脚本顶层**调 `require`,那里根本没有 `require` —— 一抛错整批客户端插件全挂。
// (详见 client.jsx 里 factory 开头那段注释。)
//
// `react` 由运行时的 require 提供,所以列进 external,别打进来。
//
// 规矩不变:**全部校验通过之后**才删掉重建 lib/。构建失败时磁盘上留着的是上一份能用的。

import { readFileSync } from "node:fs";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

import { build, transform } from "esbuild";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const src = join(root, "src");
const lib = join(root, "lib");

const CLIENT_SOURCE = "client.jsx";
const CLIENT_TARGET = "client.js";

/** 递归列出 src 下所有 .js(不含客户端源,它是 .jsx,单独走)。 */
async function listHostSources(directory) {
  const out = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) out.push(...await listHostSources(full));
    else if (entry.isFile() && /[.][jt]s$/.test(entry.name)) out.push(relative(src, full));
  }
  return out.sort();
}

const hostFiles = await listHostSources(src);
if (hostFiles.length === 0) {
  console.error("构建中止:src/ 下没有找到任何 .js");
  process.exit(1);
}

// ---- 1. 校验宿主侧 ----
const failures = [];
for (const file of hostFiles) {
  const text = await readFile(join(src, file), "utf8");
  if (text.trim() === "") {
    failures.push(`${file}: 是空文件`);
    continue;
  }
  try {
    await import(pathToFileURL(join(src, file)).href);
  } catch (error) {
    failures.push(`${file}: ${error && error.message ? error.message : String(error)}`);
  }
}

// ---- 2. 打包客户端 ----
let clientCode = "";
try {
  const source = await readFile(join(src, CLIENT_SOURCE), "utf8");
  const result = await build({
    stdin: { contents: source, resolveDir: src, loader: "jsx", sourcefile: CLIENT_SOURCE },
    bundle: true,
    format: "cjs",
    platform: "browser",
    // 样式跟随客户端插件装卸，不依赖宿主提供静态资源目录。
    loader: { ".css": "text" },
    // react 由 DSH 客户端运行时提供,不打进来。
    //
    // ⚠️ 用插件逐条接管,而不是 `external: ["react"]`。原因:
    //   ① `external` 会把**子路径**一起放行,于是 `react/jsx-runtime` 被留在产物里 ——
    //      而加载器只保证给 `react`。工作区别的客户端插件也都只 require `react` 一个。
    //   ② esbuild 在 `platform: "browser"` 下按 mainFields 解析(module 在 main 前),
    //      拿到的是引擎的 **ESM 构建**,它用自动 JSX runtime,所以子路径一定会出现。
    //      `conditions` 改不了这件事(实测过),别在那儿白费劲。
    plugins: [{
      name: "react-external-and-jsx-shim",
      setup(buildApi) {
        buildApi.onResolve({ filter: /^react$/ }, () => ({ path: "react", external: true }));
        buildApi.onResolve({ filter: /^react\/jsx-runtime$/ }, () => ({
          path: join(src, "jsx-runtime-shim.cjs"),
        }));
      },
    }],
    // ⚠️ **不要设 `conditions` 去优先挑 ESM 构建。** 实测买到的是零:
    //   已经拿到 ESM 构建了(见上),而 form-core(133KB)是一个大模块,
    //   `useForm` 一拉整个 FormApi 全进来,**没有可丢的独立导出**。
    //   引擎源码合计约 163KB,产物 236KB —— 树摇一个字节都没摇掉。
    //
    //   用 h 而不是 React.createElement:和现有插件的写法一致,少一层前缀。
    jsxFactory: "h",
    jsxFragment: "Fragment",
    target: "es2022",
    charset: "utf8",
    write: false,
    // 要它列出**这次打包实际吃进去的源文件**,下面那道闸要逐个查。
    metafile: true,
  });
  clientCode = result.outputFiles[0].text;

  // ⚠️ **整个打包产物塞进 factory 里** —— 这是这套东西能不能跑的关键。
  //
  // 为什么(2026-09-21 整个前端崩过一次):
  //   DSH 的 `require` **只是 `factory(require)` 的参数**,不是全局。
  //   而引擎的依赖树里有 CJS 模块(`use-sync-external-store`),它在初始化时调 `require("react")`。
  //   如果那些初始化跑在**脚本顶层**,`require` 根本不存在 → 一抛错,
  //   加载器那一批 import 整体失败,日志里 49 个客户端插件**全部**报 import failed。
  //   塞进 factory 之后,初始化就落在 `require` 的作用域里 ✓。
  //
  // `module` / `exports` 也要在这里造:打包产物是 CJS,它要往 `module.exports` 上挂东西。
  // 形状照抄 `dsh-context-care/lib/client.js`(一个能用的、先打包后套壳的产物)。
  const indented = clientCode.replace(/^(?!$)/gm, "    ");
  clientCode = `// 构建产物,别手改 —— 源码在 src/client.jsx,由 scripts/build.mjs 生成。
window.__ModuleLoader__.load({
  id: "dsh-marduk",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
${indented}
    // 入口是 ESM(export default),打包成 CJS 之后插件挂在 .default 上。
    // 这不是兜底,是 ESM 与 CJS 之间必要的那一步互操作 —— 不拆的话加载器拿不到 apply。
    var mod = module.exports;
    return mod && mod.default !== undefined ? mod.default : mod;
  },
});
`;

  // ⚠️ **真的把产物跑一遍**:顶层不许碰 `require`,而且必须完成注册。
  //
  // 2026-09-21 踩过的大坑:打包进来的引擎依赖树里有 CJS 模块,它们在**脚本求值阶段**
  // 调 `require("react")` —— 而 DSH 的 `require` 只是 `factory(require)` 的参数,
  // 顶层根本没有它。一抛错,加载器那一批 import 整体失败:
  // 日志里 49 个客户端插件**全部**报 import failed,真正的元凶只有一个。
  //
  // 所以这里放一个"一被调用就抛"的 require 桩:顶层只要碰它一次,构建当场中止。
  // 不调 factory,所以 factory 里那句 `require("@tanstack/react-form")` 不会被执行。
  let registered = null;
  const sandbox = {
    window: { __ModuleLoader__: { load: (entry) => { registered = entry; } } },
    require: () => { throw new Error("顶层调用了 require —— 那会把整个界面带崩"); },
    console,
  };
  vm.createContext(sandbox);
  new vm.Script(clientCode, { filename: CLIENT_TARGET }).runInContext(sandbox);

  if (registered === null) {
    failures.push(`${CLIENT_SOURCE}: 产物跑完了却没向 __ModuleLoader__ 注册`);
  } else if (registered.id !== "dsh-marduk") {
    failures.push(`${CLIENT_SOURCE}: 注册的 id 是 ${JSON.stringify(registered.id)},应该是 "dsh-marduk"`);
  } else if (typeof registered.factory !== "function") {
    failures.push(`${CLIENT_SOURCE}: 注册的 factory 不是函数`);
  } else {
    // ⚠️ **factory 也要真的跑一遍。**
    //
    // 光验"注册成功"是不够的 —— 崩掉那次,错恰恰抛在 factory 运行时(依赖初始化调 require)。
    // 这里给它一个假的 react 和一个假的加载器 require,一直调到返回为止。
    //
    // 引擎的模块初始化是最容易出事的环节,这一步跑得完,浏览器里就大概率跑得完。
    // (假 react 是**测试替身**,不是产品代码里的兜底 —— 任何属性拿到都是一个空函数。)
    // (假 react 是**测试替身**,不是产品代码里的兜底。
    //  用**普通对象**而不是 Proxy:互操作代码靠 `hasOwnProperty` 判断 default 在不在,
    //  Proxy 的陷阱很容易把这件事答错 —— 我在这上面连栽两次,干脆不玩花样。
    //  version 要字符串,引擎会读它做 split。)
    const fakeReact = { version: "19.0.0", Fragment: Symbol.for("react.fragment") };
    for (const key of [
      "createElement", "cloneElement", "isValidElement", "Children",
      "Component", "PureComponent", "memo", "forwardRef", "createContext",
      "useState", "useEffect", "useLayoutEffect", "useInsertionEffect", "useRef",
      "useMemo", "useCallback", "useDebugValue", "useSyncExternalStore", "useId",
      "useReducer", "useContext", "useTransition", "useDeferredValue", "startTransition",
      "StrictMode", "Suspense",
    ]) {
      fakeReact[key] = () => null;
    }
      fakeReact.createElement = (type, props) => ({ type, props });
    try {
      const plugin = registered.factory((name) => {
        if (name === "react") return fakeReact;
        throw new Error(`factory 里 require 了没预料的模块:${name}`);
      });
      if (plugin === null || typeof plugin !== "object" || typeof plugin.apply !== "function") {
        failures.push(`${CLIENT_SOURCE}: factory 返回的东西没有 apply —— 不是一个 Cordis 插件`);
      } else {
        // 只验证会话标题栏会漏掉首条消息。让真实入口执行注册，检查两个会话域。
        const seats = new Map();
        const dispose = [];
        sandbox.document = { createElement: () => ({ remove() {} }), head: { append() {} } };
        plugin.apply({
          effect: start => { dispose.push(start()); },
          slots: {
            inject: (_name, start) => start(),
            register: ({ name }, view) => { seats.set(name, view); return () => seats.delete(name); },
          },
        });
        for (const name of ["conversation.hero.options", "conversation.session.header.utilities"]) {
          const render = seats.get(name);
          const entry = render?.({ sessionId: "blank-1" });
          if (entry?.props?.id !== "blank-1" || entry.props.key !== "blank-1" || render({}) !== null) {
            failures.push(`${name}: 人格入口必须绑定到插槽给出的会话，且不能写入未分配的会话`);
          }
        }
        for (const stop of dispose.reverse()) stop?.();
      }
    } catch (error) {
      // 构建失败时 lib/ 保持原样(不落半成品),所以把这一份写到临时文件供诊断。
      const debugPath = join(process.env.TEMP ?? ".", "marduk-client-debug.js");
      await writeFile(debugPath, clientCode, "utf8");
      failures.push(`${CLIENT_SOURCE}: factory 跑不起来(${error && error.message ? error.message : String(error)})\n    诊断产物: ${debugPath}\n${error && error.stack ? error.stack.split("\n").slice(1, 6).join("\n") : ""}`);
    }
  }
  // 打包漏了 react 的话,界面会在浏览器里才炸;这里当场拦住。
  if (!/require\d*\("react"\)/.test(clientCode)) {
    failures.push(`${CLIENT_SOURCE}: 产物里没有 require("react")——react 被误打进包里了`);
  }

  // ⚠️ **JSX 的两个运行时名字,每个用了 JSX 的源文件都要自己绑。**
  //
  // esbuild 按 `jsxFactory` / `jsxFragment` 生成的是**裸标识符引用** ——
  // 片段 `<>...</>` 会被编译成引用 `Fragment`,不是 `React.Fragment`。
  // 少绑一个不会编译报错,要跑到**渲染那一刻**才抛 `X is not defined`。
  //
  // 2026-09-21 踩了**两次**:
  //   ① 第一次在 client.jsx,点开卡片界面直接空白;
  //   ② 修好之后拆组件,新文件又漏绑 —— 而那时的闸**只看入口文件**,
  //      又在整个产物里找 `Fragment` 的绑定,入口绑了它就放行,于是三个组件坏着上线。
  //
  // 所以判据改成:**遍历这次打包吃进去的每一个源文件**,各自查各自绑没绑。
  // 名字允许带数字后缀:esbuild 撞名时会重命名(`require` → `require2`),改名是一致改的。
  const inputs = Object.keys(result.metafile?.inputs ?? {});
  if (inputs.length === 0) {
    failures.push("拿不到打包的输入文件清单(metafile 没开?)——JSX 绑定这道闸没法查");
  }
  for (const file of inputs) {
    // 只查我们自己的源码;node_modules 里的依赖不归我们管。
    if (file.includes("node_modules")) continue;
    if (!/[.][jt]sx?$/.test(file)) continue;

    const text = readFileSync(file, "utf8");
    for (const [name, needed] of [["h", /<[A-Za-z/>]/.test(text)], ["Fragment", text.includes("<>")]]) {
      if (!needed) continue;
      if (!new RegExp(`(?:var|let|const)\\s+${name}\\d*\\s*[=;]`).test(text)) {
        failures.push(`${file}: 用了 JSX${name === "Fragment" ? " 片段" : ""},但这个文件没绑 ${name} —— 渲染时会抛 "${name} is not defined"`);
      }
    }
  }
} catch (error) {
  failures.push(`${CLIENT_SOURCE}: ${error && error.message ? error.message : String(error)}`);
}

if (failures.length > 0) {
  console.error(`构建中止:${failures.length} 处没通过(lib/ 保持原样)`);
  for (const line of failures) console.error(`  - ${line}`);
  process.exit(1);
}

// ---- 3. 重建 ----
await rm(lib, { recursive: true, force: true });
await mkdir(lib, { recursive: true });
for (const file of hostFiles) {
  const target = join(lib, file.replace(/[.]ts$/, ".js"));
  await mkdir(dirname(target), { recursive: true });
  // Node 22 直接加载源码，发布包只含 ESM JavaScript。
  if (file.endsWith(".ts") || file === "host.js") {
    const code = await readFile(join(src, file), "utf8");
    const js = file.endsWith(".ts") ? (await transform(code, { loader: "ts", target: "node22" })).code : code;
    await writeFile(target, js.replaceAll('.ts"', '.js"'));
  } else await cp(join(src, file), target);
}
await writeFile(join(lib, CLIENT_TARGET), clientCode, "utf8");

console.log(`构建完成：${hostFiles.length} 个宿主文件 + ${CLIENT_TARGET} → lib/`);
for (const file of hostFiles) console.log(`  ${file}`);
console.log(`  ${CLIENT_SOURCE} → ${CLIENT_TARGET}  (${clientCode.length} 字节)`);
