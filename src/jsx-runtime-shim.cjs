// src/jsx-runtime-shim.cjs —— 把 `react/jsx-runtime` 接到 `require("react")` 上
//
// 为什么需要它:
//   esbuild 在 `platform: "browser"` 下按 `mainFields: ["browser","module","main"]` 解析,
//   `module` 排在 `main` 前面 —— 所以拿到的是 `@tanstack/react-form` 的 **ESM 构建**,
//   而它用**自动 JSX runtime**,产物里会有一句 `require("react/jsx-runtime")`。
//
//   但 DSH 客户端运行时只保证提供 `react`:
//   工作区别的客户端插件(dsh-better-retry / dsh-context-care / dsh-tool-restart)
//   也都**只 require `react` 一个**,子路径给不给没有任何保证。
//   所以这里自己实现那三个具名导出,依赖面就和大家一样。
//
//   构建里用 esbuild 插件的 onResolve 指到这个文件(见 scripts/build.mjs)。
//   用 `.cjs` 后缀是必须的:package.json 有 "type": "module",写成 .js 会被当 ESM,
//   里面的 `require("react")` 直接报错;而且 .js 还会被宿主拷贝那一步捡走。
//
// 自动 runtime 要的就是这三个:jsx / jsxs / Fragment。
// jsxDEV 是开发版才用的,顺手给上,免得换个构建模式就找不到。

const React = require("react");

exports.Fragment = React.Fragment;

/** 自动 runtime 的入口:jsx(type, props, key)。key 是单独传的,要并回 props 里。 */
exports.jsx = (type, props, key) => React.createElement(
  type,
  key === undefined || key === null ? props : { ...props, key },
);

/** jsxs = 静态子节点版本,对我们没区别。 */
exports.jsxs = exports.jsx;

/** 开发版的入口多几个参数,前三个一样。 */
exports.jsxDEV = exports.jsx;
