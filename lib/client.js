// 构建产物,别手改 —— 源码在 src/client.jsx,由 scripts/build.mjs 生成。
window.__ModuleLoader__.load({
  id: "dsh-marduk",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    var __create = Object.create;
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames = Object.getOwnPropertyNames;
    var __getProtoOf = Object.getPrototypeOf;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __commonJS = (cb, mod) => function __require() {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    };
    var __export = (target, all) => {
      for (var name in all)
        __defProp(target, name, { get: all[name], enumerable: true });
    };
    var __copyProps = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames(from))
          if (!__hasOwnProp.call(to, key) && key !== except)
            __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
      // If the importer is in node compatibility mode or this is not an ESM
      // file that has been converted to a CommonJS file using a Babel-
      // compatible transform (i.e. "__esModule" has not been set), then set
      // "default" to the CommonJS "module.exports" for node compatibility.
      isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
      mod
    ));
    var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

    // src/jsx-runtime-shim.cjs
    var require_jsx_runtime_shim = __commonJS({
      "src/jsx-runtime-shim.cjs"(exports) {
        var React9 = require("react");
        exports.Fragment = React9.Fragment;
        exports.jsx = (type, props, key) => React9.createElement(
          type,
          key === void 0 || key === null ? props : { ...props, key }
        );
        exports.jsxs = exports.jsx;
        exports.jsxDEV = exports.jsx;
      }
    });

    // node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.development.js
    var require_use_sync_external_store_shim_development = __commonJS({
      "node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.development.js"(exports) {
        "use strict";
        (function() {
          function is(x, y) {
            return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
          }
          function useSyncExternalStore$2(subscribe, getSnapshot) {
            didWarnOld18Alpha || void 0 === React9.startTransition || (didWarnOld18Alpha = true, console.error(
              "You are using an outdated, pre-release alpha of React 18 that does not support useSyncExternalStore. The use-sync-external-store shim will not work correctly. Upgrade to a newer pre-release."
            ));
            var value = getSnapshot();
            if (!didWarnUncachedGetSnapshot) {
              var cachedValue = getSnapshot();
              objectIs(value, cachedValue) || (console.error(
                "The result of getSnapshot should be cached to avoid an infinite loop"
              ), didWarnUncachedGetSnapshot = true);
            }
            cachedValue = useState7({
              inst: { value, getSnapshot }
            });
            var inst = cachedValue[0].inst, forceUpdate = cachedValue[1];
            useLayoutEffect2(
              function() {
                inst.value = value;
                inst.getSnapshot = getSnapshot;
                checkIfSnapshotChanged(inst) && forceUpdate({ inst });
              },
              [subscribe, value, getSnapshot]
            );
            useEffect5(
              function() {
                checkIfSnapshotChanged(inst) && forceUpdate({ inst });
                return subscribe(function() {
                  checkIfSnapshotChanged(inst) && forceUpdate({ inst });
                });
              },
              [subscribe]
            );
            useDebugValue(value);
            return value;
          }
          function checkIfSnapshotChanged(inst) {
            var latestGetSnapshot = inst.getSnapshot;
            inst = inst.value;
            try {
              var nextValue = latestGetSnapshot();
              return !objectIs(inst, nextValue);
            } catch (error) {
              return true;
            }
          }
          function useSyncExternalStore$1(subscribe, getSnapshot) {
            return getSnapshot();
          }
          "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
          var React9 = require("react"), objectIs = "function" === typeof Object.is ? Object.is : is, useState7 = React9.useState, useEffect5 = React9.useEffect, useLayoutEffect2 = React9.useLayoutEffect, useDebugValue = React9.useDebugValue, didWarnOld18Alpha = false, didWarnUncachedGetSnapshot = false, shim = "undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement ? useSyncExternalStore$1 : useSyncExternalStore$2;
          exports.useSyncExternalStore = void 0 !== React9.useSyncExternalStore ? React9.useSyncExternalStore : shim;
          "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
        })();
      }
    });

    // node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/shim/index.js
    var require_shim = __commonJS({
      "node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/shim/index.js"(exports, module2) {
        "use strict";
        if (false) {
          module2.exports = null;
        } else {
          module2.exports = require_use_sync_external_store_shim_development();
        }
      }
    });

    // node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.development.js
    var require_with_selector_development = __commonJS({
      "node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.development.js"(exports) {
        "use strict";
        (function() {
          function is(x, y) {
            return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
          }
          "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
          var React9 = require("react"), shim = require_shim(), objectIs = "function" === typeof Object.is ? Object.is : is, useSyncExternalStore = shim.useSyncExternalStore, useRef4 = React9.useRef, useEffect5 = React9.useEffect, useMemo5 = React9.useMemo, useDebugValue = React9.useDebugValue;
          exports.useSyncExternalStoreWithSelector = function(subscribe, getSnapshot, getServerSnapshot, selector, isEqual) {
            var instRef = useRef4(null);
            if (null === instRef.current) {
              var inst = { hasValue: false, value: null };
              instRef.current = inst;
            } else inst = instRef.current;
            instRef = useMemo5(
              function() {
                function memoizedSelector(nextSnapshot) {
                  if (!hasMemo) {
                    hasMemo = true;
                    memoizedSnapshot = nextSnapshot;
                    nextSnapshot = selector(nextSnapshot);
                    if (void 0 !== isEqual && inst.hasValue) {
                      var currentSelection = inst.value;
                      if (isEqual(currentSelection, nextSnapshot))
                        return memoizedSelection = currentSelection;
                    }
                    return memoizedSelection = nextSnapshot;
                  }
                  currentSelection = memoizedSelection;
                  if (objectIs(memoizedSnapshot, nextSnapshot))
                    return currentSelection;
                  var nextSelection = selector(nextSnapshot);
                  if (void 0 !== isEqual && isEqual(currentSelection, nextSelection))
                    return memoizedSnapshot = nextSnapshot, currentSelection;
                  memoizedSnapshot = nextSnapshot;
                  return memoizedSelection = nextSelection;
                }
                var hasMemo = false, memoizedSnapshot, memoizedSelection, maybeGetServerSnapshot = void 0 === getServerSnapshot ? null : getServerSnapshot;
                return [
                  function() {
                    return memoizedSelector(getSnapshot());
                  },
                  null === maybeGetServerSnapshot ? void 0 : function() {
                    return memoizedSelector(maybeGetServerSnapshot());
                  }
                ];
              },
              [getSnapshot, getServerSnapshot, selector, isEqual]
            );
            var value = useSyncExternalStore(subscribe, instRef[0], instRef[1]);
            useEffect5(
              function() {
                inst.hasValue = true;
                inst.value = value;
              },
              [value]
            );
            useDebugValue(value);
            return value;
          };
          "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
        })();
      }
    });

    // node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/shim/with-selector.js
    var require_with_selector = __commonJS({
      "node_modules/.pnpm/use-sync-external-store@1.7.0_react@19.3.0/node_modules/use-sync-external-store/shim/with-selector.js"(exports, module2) {
        "use strict";
        if (false) {
          module2.exports = null;
        } else {
          module2.exports = require_with_selector_development();
        }
      }
    });

    // src/client.jsx
    var client_exports = {};
    __export(client_exports, {
      default: () => client_default
    });
    module.exports = __toCommonJS(client_exports);
    var import_react13 = __toESM(require("react"));

    // src/components/personas.tsx
    var import_react2 = __toESM(require("react"), 1);

    // src/ui.jsx
    var import_react = __toESM(require("react"), 1);
    var h = import_react.default.createElement;
    var Fragment = import_react.default.Fragment;
    var T = {
      ink: "var(--dsw-alias-label-primary, #1f1f1f)",
      dim: "var(--dsw-alias-label-secondary, #757575)",
      border: "var(--dsw-alias-border-secondary, rgba(128,128,128,0.28))",
      hover: "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.10))",
      danger: "var(--dsw-alias-state-danger-primary, #c62828)",
      success: "var(--dsw-alias-state-success-primary, #2e7d32)"
    };
    var S = {
      page: { padding: "16px 20px", height: "100%", overflow: "auto", color: T.ink, fontSize: "13px" },
      dim: { color: T.dim, fontSize: "12px" },
      head: { display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "14px" },
      title: { fontSize: "15px", fontWeight: 600, margin: 0 },
      card: {
        border: `1px solid ${T.border}`,
        borderRadius: "10px",
        padding: "12px 14px",
        marginBottom: "10px",
        cursor: "pointer"
      },
      cardHead: { display: "flex", alignItems: "baseline", gap: "8px" },
      name: { fontSize: "14px", fontWeight: 600 },
      tag: {
        border: `1px solid ${T.border}`,
        borderRadius: "6px",
        padding: "1px 6px",
        fontSize: "11px",
        color: T.dim
      },
      button: {
        height: "28px",
        padding: "0 12px",
        borderRadius: "7px",
        cursor: "pointer",
        border: `1px solid ${T.border}`,
        background: T.hover,
        color: T.ink,
        fontFamily: "inherit",
        fontSize: "12px"
      },
      label: { display: "block", marginBottom: "10px" },
      labelText: { display: "block", color: T.dim, fontSize: "11px", marginBottom: "3px" },
      select: {
        margin: "0 4px",
        padding: "1px 4px",
        borderRadius: "5px",
        border: `1px solid ${T.border}`,
        background: "transparent",
        color: T.ink,
        fontFamily: "inherit",
        fontSize: "12px"
      },
      group: { marginBottom: "14px" },
      suggestion: {
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        border: `1px solid ${T.border}`,
        borderRadius: "8px",
        padding: "6px 8px",
        marginBottom: "6px"
      },
      // 作答网格:一格一题。**未作答是正当状态**,所以要有两种格。
      // 它的用处是"一眼看出哪里还空着",这也是 s-forge 那个 120 格网格的原意。
      grid: { display: "grid", gridTemplateColumns: "repeat(30, 1fr)", gap: "2px", marginBottom: "10px" },
      cellOn: { height: "12px", borderRadius: "2px", background: T.success, opacity: 0.7, cursor: "pointer" },
      cellOff: { height: "12px", borderRadius: "2px", border: `1px solid ${T.border}`, cursor: "pointer" },
      answerRow: { display: "flex", alignItems: "center", gap: "10px", padding: "2px 4px", borderRadius: "6px" },
      answerRowFocus: { background: T.hover, outline: `1px solid ${T.border}` },
      answerText: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
      likert: { display: "flex", gap: "3px", flex: "none" },
      likertOff: {
        width: "24px",
        height: "22px",
        padding: 0,
        borderRadius: "6px",
        cursor: "pointer",
        border: `1px solid ${T.border}`,
        background: "transparent",
        color: T.dim,
        fontFamily: "inherit",
        fontSize: "12px"
      },
      likertOn: {
        width: "24px",
        height: "22px",
        padding: 0,
        borderRadius: "6px",
        cursor: "pointer",
        border: `1px solid ${T.ink}`,
        background: T.hover,
        color: T.ink,
        fontFamily: "inherit",
        fontSize: "12px",
        fontWeight: 600
      },
      input: {
        width: "100%",
        boxSizing: "border-box",
        padding: "5px 8px",
        borderRadius: "7px",
        border: `1px solid ${T.border}`,
        background: "transparent",
        color: T.ink,
        fontFamily: "inherit",
        fontSize: "13px"
      },
      row: { display: "flex", gap: "10px" },
      section: { marginTop: "22px", borderTop: `1px solid ${T.border}`, paddingTop: "14px" },
      qa: { border: `1px solid ${T.border}`, borderRadius: "10px", padding: "10px 12px", marginBottom: "8px" },
      problem: { color: T.danger, fontSize: "12px", margin: "2px 0" }
    };
    async function getJson(url) {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return await response.json();
    }
    async function postJson(url, body) {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      return await response.json();
    }
    function Field({ title, value, onChange, type }) {
      return /* @__PURE__ */ h("label", { style: S.label }, /* @__PURE__ */ h("span", { style: S.labelText }, title), /* @__PURE__ */ h(
        "input",
        {
          style: S.input,
          type: type ?? "text",
          value: value ?? "",
          onChange: (event) => onChange(event.target.value)
        }
      ));
    }
    function PersonaIcon({ size, active }) {
      return /* @__PURE__ */ h(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: active ? 2 : 1.6,
          strokeLinecap: "round",
          strokeLinejoin: "round"
        },
        /* @__PURE__ */ h("circle", { cx: "12", cy: "8", r: "3.6" }),
        /* @__PURE__ */ h("path", { d: "M5 20.5c0-3.6 3.1-6 7-6s7 2.4 7 6" })
      );
    }
    function groupBy(items, keyOf, order = [], labels = {}) {
      const groups = /* @__PURE__ */ new Map();
      for (const entry of items) {
        const key = keyOf(entry) ?? "";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(entry);
      }
      const rank = (key) => {
        const at = order.indexOf(key);
        return at < 0 ? order.length : at;
      };
      return [...groups.entries()].sort(([a], [b]) => rank(a) - rank(b) || String(a).localeCompare(String(b))).map(([key, members]) => ({
        key,
        label: labels[key] ?? (key === "" ? "(未填)" : key),
        members
      }));
    }
    var CONVERGENCE_STATE_LABELS = {
      idle: "还没跑过",
      generating: "生成中…",
      ready: "有建议待确认",
      applying: "写回中…",
      done: "没有待确认的了",
      error: "出错了"
    };
    function describeSuggestion(suggestion, perspectiveLabels = {}) {
      const payload = suggestion?.payload ?? {};
      if (payload.kind === "questionnaire_answer") {
        return `问卷「${payload.text}」建议 ${payload.score} 分`;
      }
      if (payload.kind === "qa_append") {
        const side = perspectiveLabels[payload.perspective] ?? payload.perspective;
        return `${side} 加一条问答对：${payload.q} → ${payload.a}`;
      }
      if (payload.kind === "description_append") {
        return `统合陈述追加一段：${payload.text}`;
      }
      return "认不出的建议";
    }

    // src/components/personas.tsx
    var h2 = import_react2.default.createElement;
    var Fragment2 = import_react2.default.Fragment;
    var versionName = { follow: "跟随来源", pinned: "冻结版本", text: "独立正文", original: "预设原文" };
    var availabilityName = { cached: "来源异常，沿用上次发布", missing: "等待来源，暂用原文", withdrawn: "已撤回，使用原文" };
    var changed = "marduk:bindings-changed";
    function notifyBindings() {
      window.dispatchEvent(new Event(changed));
    }
    var describe = (s) => {
      const view = s.effective;
      if (s.reason || s.error) return s.reason || s.error;
      if (!view) return "跟随预设 · 原始人格";
      const state = view.availability ? availabilityName[view.availability] : versionName[view.mode];
      return [!s.override && "跟随预设", view.source, state].filter(Boolean).join(" · ");
    };
    function VersionChoice({ value, onChange, disabled }) {
      return /* @__PURE__ */ h2("div", { className: "mdk-version", role: "group", "aria-label": "人格版本" }, ["follow", "pinned"].map((mode) => /* @__PURE__ */ h2(
        "button",
        {
          key: mode,
          type: "button",
          "aria-pressed": value === mode,
          disabled,
          onClick: () => onChange(mode)
        },
        versionName[mode]
      )));
    }
    var bodyUrl = (key) => `/marduk/persona.json?key=${encodeURIComponent(key)}`;
    var note = (e) => e instanceof Error ? e.message : String(e);
    var inputStyle = { width: "100%", boxSizing: "border-box", color: "inherit", background: "transparent", padding: 8, border: "1px solid #8887", borderRadius: 6 };
    var rowStyle = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
    var cardStyle = { padding: 14, margin: "12px 0 16px", borderRadius: 10, border: "1px solid #8885", display: "grid", gap: 10 };
    function PresetBindings({ data, reload }) {
      const { presets, personas, settings } = data;
      const [preset, setPreset] = (0, import_react2.useState)("");
      const display = (id) => data.presetNames?.[id] ? `${data.presetNames[id]} (${id})` : id;
      const [mode, setMode] = (0, import_react2.useState)("follow");
      const [key, select] = (0, import_react2.useState)("");
      const [preview, setPreview] = (0, import_react2.useState)();
      const [status, setStatus] = (0, import_react2.useState)("");
      const [error, setError] = (0, import_react2.useState)("");
      const [busy, lock] = (0, import_react2.useState)(false);
      const [policy, edit] = (0, import_react2.useState)(settings.policy);
      (0, import_react2.useEffect)(() => {
        edit(settings.policy);
      }, [settings.revision]);
      const current = settings.bindings.find((b) => b.preset === preset);
      const item = personas.find((p) => p.key === key);
      const label = (p) => `${p.name} · ${p.source.provider} / ${p.source.format}`;
      async function choose(value, version2 = "follow") {
        setMode(version2);
        select(value);
        setPreview(void 0);
        setStatus("");
        setError("");
        if (!value) return;
        lock(true);
        try {
          const body = await getJson(bodyUrl(value));
          if (body.error) throw new Error(body.error);
          setPreview(body);
        } catch (e) {
          select("");
          setError(note(e));
        } finally {
          lock(false);
        }
      }
      async function save(change, message) {
        lock(true);
        setError("");
        setStatus("");
        try {
          const result = await postJson("/marduk/settings.json", { ...change, revision: settings.revision });
          if (!result.settings) throw new Error(result.error ?? "保存设置失败");
          notifyBindings();
          await reload();
          setStatus(message);
          if (change.action === "bind") {
            select("");
            setPreview(void 0);
          }
        } catch (e) {
          setError(note(e));
        } finally {
          lock(false);
        }
      }
      const fields = [["intervalMs", "发布间隔（秒）"], ["minChars", "变化下限（字）"], ["maxChars", "变化上限（字）"]];
      return /* @__PURE__ */ h2("section", { style: cardStyle, "aria-label": "预设人格绑定" }, /* @__PURE__ */ h2("strong", null, "预设默认人格"), /* @__PURE__ */ h2("small", null, "选择预设和人格后，已跟随该预设的会话从下一轮开始替换原始人格。"), settings.bindings.map((binding) => {
        const source = personas.find((p) => p.key === binding.key);
        const state = binding.availability ? availabilityName[binding.availability] : versionName[binding.mode];
        return /* @__PURE__ */ h2("div", { key: binding.preset, style: rowStyle }, /* @__PURE__ */ h2("span", { style: { flex: 1, overflowWrap: "anywhere" } }, display(binding.preset), " → ", source?.name || binding.source || binding.key, " · ", state), source && !source.error && /* @__PURE__ */ h2("button", { type: "button", disabled: busy, onClick: () => {
          setPreset(binding.preset);
          void choose(binding.key, binding.mode);
        } }, "调整版本"), /* @__PURE__ */ h2("button", { type: "button", disabled: busy, onClick: () => void save({ action: "bind", preset: binding.preset, key: null }, "已解除绑定") }, "解除绑定"));
      }), /* @__PURE__ */ h2("div", { style: rowStyle }, /* @__PURE__ */ h2("select", { style: { ...inputStyle, flex: "1 1 150px" }, "aria-label": "目标预设", value: preset, disabled: busy, onChange: (e) => {
        setPreset(e.target.value);
        setStatus("");
      } }, /* @__PURE__ */ h2("option", { value: "" }, presets.length ? "选择预设" : "暂无可用预设"), presets.map((id) => /* @__PURE__ */ h2("option", { value: id, key: id }, display(id)))), /* @__PURE__ */ h2("select", { style: { ...inputStyle, flex: "2 1 210px" }, "aria-label": "预设人格来源", value: key, disabled: busy, onChange: (e) => void choose(e.target.value) }, /* @__PURE__ */ h2("option", { value: "" }, personas.length ? "选择来源并预览" : "暂无来源，添加后请刷新"), personas.map((p) => /* @__PURE__ */ h2("option", { key: p.key, disabled: !!p.error, value: p.key }, label(p))))), preview && /* @__PURE__ */ h2(Fragment2, null, /* @__PURE__ */ h2(VersionChoice, { value: mode, onChange: setMode, disabled: busy }), preview.published !== void 0 && preview.published !== preview.text && /* @__PURE__ */ h2("small", null, "来源有待发布的更改。下方是已发布版本。"), /* @__PURE__ */ h2("pre", { style: { ...inputStyle, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 220, overflowY: "auto", margin: 0 } }, preview.published ?? preview.text)), /* @__PURE__ */ h2("div", { style: rowStyle }, /* @__PURE__ */ h2(
        "button",
        {
          type: "button",
          disabled: busy || !preset || !item || !!item.error || !preview || current?.key === key && current.mode === mode && mode === "follow",
          onClick: () => void save({ action: "bind", preset, key, mode, text: preview?.published ?? preview?.text }, `已绑定 ${display(preset)}`)
        },
        current ? "更新绑定" : "确认绑定"
      ), item && /* @__PURE__ */ h2("button", { type: "button", disabled: busy, onClick: () => void choose(key) }, "重新预览")), /* @__PURE__ */ h2("details", null, /* @__PURE__ */ h2("summary", null, "发布策略 · 间隔 ", settings.policy.intervalMs / 1e3, " 秒 · ", settings.policy.minChars, "–", settings.policy.maxChars, " 字"), /* @__PURE__ */ h2("div", { style: { ...rowStyle, margin: "10px 0" } }, fields.map(([name, title]) => {
        const scale = name === "intervalMs" ? 1e3 : 1;
        return /* @__PURE__ */ h2("label", { key: name, style: { flex: "1 1 120px" } }, title, /* @__PURE__ */ h2(
          "input",
          {
            style: inputStyle,
            type: "number",
            min: scale === 1 ? 1 : 0,
            step: 1 / scale,
            disabled: busy,
            value: Number.isFinite(policy[name]) ? policy[name] / scale : "",
            onChange: (event) => edit({ ...policy, [name]: event.target.valueAsNumber * scale })
          }
        ));
      })), /* @__PURE__ */ h2("label", null, /* @__PURE__ */ h2("input", { type: "checkbox", checked: policy.enabled, disabled: busy, onChange: (e) => edit({ ...policy, enabled: e.target.checked }) }), " 同时使用档案和来源自带的预设绑定"), /* @__PURE__ */ h2("p", null, "手动绑定始终有效。小改累计，超过上限需确认。间隔控制发布，不控制来源刷新。"), /* @__PURE__ */ h2("button", { type: "button", disabled: busy, onClick: () => void save({ action: "policy", policy }, "已更新发布策略") }, "保存策略")), error && /* @__PURE__ */ h2("span", { role: "alert" }, error), /* @__PURE__ */ h2("small", { role: "status" }, busy ? "处理中…" : status));
    }
    function PersonaText({ item, reload }) {
      const [body, setBody] = (0, import_react2.useState)();
      const [draft, edit] = (0, import_react2.useState)("");
      const [status, report] = (0, import_react2.useState)("");
      const [busy, lock] = (0, import_react2.useState)(false);
      const dirty = body && draft !== body.text;
      async function open() {
        lock(true);
        try {
          const doc = await getJson(bodyUrl(item.key));
          setBody(doc);
          edit(doc.text);
          report(doc.error ?? "");
        } catch (e) {
          report(note(e));
        } finally {
          lock(false);
        }
      }
      (0, import_react2.useEffect)(() => {
        if (!dirty || busy || !body || status || !draft.trim()) return;
        const timer = setTimeout(async () => {
          lock(true);
          try {
            const saved = await postJson("/marduk/persona.json", { key: item.key, revision: body.revision, text: draft });
            if (saved.error) throw new Error(saved.error);
            setBody(saved);
            await reload();
          } catch (e) {
            report(note(e));
          } finally {
            lock(false);
          }
        }, 600);
        return () => clearTimeout(timer);
      }, [body, draft, busy, dirty, item.key, status, reload]);
      return /* @__PURE__ */ h2("details", { style: { marginBottom: 12 }, onToggle: (event) => {
        if (event.currentTarget.open && !body && !busy) void open();
      } }, /* @__PURE__ */ h2("summary", null, item.name, " · ", item.source.provider, " / ", item.source.format, " · ", item.source.writable ? "自动保存" : "只读"), body && /* @__PURE__ */ h2(
        "textarea",
        {
          "aria-label": item.name,
          style: inputStyle,
          rows: 9,
          readOnly: !item.source.writable,
          value: draft,
          onChange: (e) => {
            edit(e.target.value);
            report("");
          }
        }
      ), /* @__PURE__ */ h2("small", { role: "status" }, status || (busy ? "同步中…" : dirty ? "待保存（正文须有内容）" : "")), /* @__PURE__ */ h2("button", { disabled: busy, onClick: () => {
        if (!dirty || window.confirm("放弃草稿并载入最新内容？")) void open();
      } }, "重新载入"));
    }
    function HeroPersona({ sessionId, list }) {
      return sessionId ? /* @__PURE__ */ h2(SessionEditor, { key: sessionId, id: sessionId, list, hero: true }) : null;
    }
    function SessionPersona({ sessionId, list }) {
      return sessionId ? /* @__PURE__ */ h2(SessionEditor, { key: sessionId, id: sessionId, list, hero: false }) : null;
    }
    function IdentityIcon() {
      return /* @__PURE__ */ h2("svg", { width: "16", height: "16", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "1.55", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ h2("circle", { cx: "8.5", cy: "6.4", r: "3.35" }), /* @__PURE__ */ h2("path", { d: "M2.5 16.6c0-3.1 2.7-5 6-5s6 1.9 6 5zM16 3.5v5m-2.5-2.5h5" }));
    }
    var sessionUrl = (id, preset) => `/marduk/session-persona.json?${new URLSearchParams({ id, preset: preset ?? "" })}`;
    function SessionEditor({ id, hero, list }) {
      const subscribe = import_react2.default.useCallback((fn) => list?.subscribe(fn) ?? (() => {
      }), [list]);
      const preset = import_react2.default.useSyncExternalStore(subscribe, () => list?.getSnapshot().byId[id]?.projectionValues?.agentPreset);
      const [current, remember] = (0, import_react2.useState)();
      const [open, show] = (0, import_react2.useState)(false);
      (0, import_react2.useEffect)(() => {
        if (open) return;
        let request = 0;
        const load = () => {
          const token = ++request;
          void getJson(sessionUrl(id, preset)).then((value2) => {
            if (request === token) remember(value2);
          }).catch((error) => {
            if (request === token) remember({ override: null, error: note(error) });
          });
        };
        load();
        window.addEventListener(changed, load);
        return () => {
          request++;
          window.removeEventListener(changed, load);
        };
      }, [id, preset, open]);
      const fixed = current?.override;
      const value = current?.effective;
      const label = value?.mode === "original" || value && !value.text ? "预设原文" : value?.source || (value ? "自定义人格" : "会话人格");
      const title = `会话人格 · ${current ? describe(current) : "读取中"}`;
      return /* @__PURE__ */ h2(Fragment2, null, /* @__PURE__ */ h2(
        "button",
        {
          type: "button",
          className: `mdk-seat ${hero ? "mdk-hero" : "mdk-header"}`,
          "data-fixed": !!fixed,
          title,
          "aria-label": title,
          "aria-haspopup": "dialog",
          "aria-expanded": open,
          onClick: () => show(true)
        },
        /* @__PURE__ */ h2(IdentityIcon, null),
        hero && /* @__PURE__ */ h2(Fragment2, null, /* @__PURE__ */ h2("span", null, label), /* @__PURE__ */ h2("svg", { "aria-hidden": "true", width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.35", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ h2("path", { d: "m4 6 4 4 4-4" })))
      ), open && /* @__PURE__ */ h2(PersonaDialog, { id, preset, hero, onState: remember, dismiss: () => show(false) }));
    }
    function PersonaDialog({ id, preset, hero, onState, dismiss }) {
      const dialog = (0, import_react2.useRef)(null);
      const [data, setData] = (0, import_react2.useState)();
      const [items, list] = (0, import_react2.useState)();
      const [text, edit] = (0, import_react2.useState)("");
      const [key, choose] = (0, import_react2.useState)("");
      const [mode, setMode] = (0, import_react2.useState)("follow");
      const [pending, setPending] = (0, import_react2.useState)(false);
      const [filter, search] = (0, import_react2.useState)("");
      const [loading, preview] = (0, import_react2.useState)(false);
      const [saving, saveMode] = (0, import_react2.useState)(false);
      const [error, report] = (0, import_react2.useState)("");
      const [listError, reportList] = (0, import_react2.useState)("");
      (0, import_react2.useEffect)(() => {
        const el = dialog.current;
        el.showModal();
        let live = true;
        void getJson(sessionUrl(id, preset)).then((state) => {
          if (!live) return;
          setData(state);
          onState(state);
          edit(state.effective?.text ?? "");
          choose(state.override?.key ?? "");
          setMode(state.override?.mode === "pinned" ? "pinned" : "follow");
        }).catch((e) => {
          if (live) report(note(e));
        });
        void getJson("/marduk/selves.json").then((value) => {
          if (live) list(value.personas);
        }).catch((e) => {
          if (live) reportList(note(e));
        });
        return () => {
          live = false;
          el.close();
        };
      }, [id, preset, onState]);
      async function select(item) {
        preview(true);
        report("");
        try {
          const doc = await getJson(bodyUrl(item.key));
          if (doc.error) throw new Error(doc.error);
          edit(doc.published ?? doc.text);
          choose(item.key);
          setMode("follow");
          setPending(doc.published !== void 0 && doc.published !== doc.text);
        } catch (e) {
          report(note(e));
        } finally {
          preview(false);
        }
      }
      async function save(action) {
        saveMode(true);
        report("");
        try {
          const override = action === "reset" ? null : action === "original" ? { mode: "original" } : key ? { key, mode, text } : { mode: "text", text };
          const result = await postJson("/marduk/session-persona.json", { id, preset, override });
          if (result.error) throw new Error(result.error);
          onState(result);
          dismiss();
        } catch (e) {
          report(note(e));
        } finally {
          saveMode(false);
        }
      }
      const busy = !data || loading || saving;
      const matches = items?.filter((item) => `${item.name} ${item.source.provider}`.toLowerCase().includes(filter.trim().toLowerCase()));
      const selected = items?.find((item) => item.key === key);
      const fixed = data?.override;
      const unchanged = fixed?.text === text && (key ? fixed?.key === key && fixed.mode === mode : fixed?.mode === "text");
      const changeVersion = (v) => {
        if (v === "follow" && mode === "pinned" && selected) void select(selected);
        else setMode(v);
      };
      return /* @__PURE__ */ h2(
        "dialog",
        {
          ref: dialog,
          "aria-label": "会话人格",
          className: "mdk-dialog",
          onCancel: (event) => {
            event.preventDefault();
            if (!saving) dismiss();
          },
          onClick: (event) => {
            if (!saving && event.target === event.currentTarget) dismiss();
          }
        },
        /* @__PURE__ */ h2("div", { className: "mdk-sheet" }, /* @__PURE__ */ h2("div", { className: "mdk-heading" }, /* @__PURE__ */ h2("h2", null, "会话人格"), /* @__PURE__ */ h2("button", { type: "button", className: "mdk-close", disabled: saving, onClick: dismiss, "aria-label": "关闭" }, /* @__PURE__ */ h2("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeWidth: "1.5" }, /* @__PURE__ */ h2("path", { d: "m3.5 3.5 9 9m-9 0 9-9" })))), /* @__PURE__ */ h2("div", { className: "mdk-content" }, /* @__PURE__ */ h2("p", { className: "mdk-status" }, data ? describe(data) : error ? "读取会话失败" : "正在读取…"), fixed?.mode !== "original" && /* @__PURE__ */ h2("button", { className: "mdk-original", type: "button", disabled: busy || !!data?.reason, onClick: () => void save("original") }, "使用预设原文"), items && items.length > 5 && /* @__PURE__ */ h2("input", { type: "search", "aria-label": "搜索人格", placeholder: "搜索名称或来源", value: filter, onChange: (e) => search(e.target.value) }), /* @__PURE__ */ h2("div", { className: "mdk-list", role: "group", "aria-label": "选择人格来源" }, matches?.map((item) => /* @__PURE__ */ h2(
          "button",
          {
            key: item.key,
            type: "button",
            title: item.error || item.name,
            "aria-pressed": item.key === key,
            disabled: busy || !!item.error || !!data?.reason,
            onClick: () => void select(item)
          },
          /* @__PURE__ */ h2(IdentityIcon, null),
          /* @__PURE__ */ h2("span", null, item.name),
          /* @__PURE__ */ h2("small", null, item.error ? "不可用" : item.source.provider),
          item.key === key && /* @__PURE__ */ h2("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ h2("path", { d: "m2.5 8.5 3.5 3.5 7.5-8" }))
        )), !matches?.length && /* @__PURE__ */ h2("p", null, listError || (!items ? "正在载入来源…" : items.length ? "没有匹配的人格" : "暂无人格来源，可以在下方直接填写。"))), key && /* @__PURE__ */ h2(VersionChoice, { value: mode, disabled: busy || !!data?.reason || !selected || !!selected.error, onChange: changeVersion }), key && pending && /* @__PURE__ */ h2("p", null, "来源有待发布的更改。下方显示已发布版本。"), /* @__PURE__ */ h2("label", { className: "mdk-editor" }, /* @__PURE__ */ h2("span", null, loading ? "正在载入正文…" : key ? "版本预览 · 编辑后变为独立正文" : "人格描述"), /* @__PURE__ */ h2(
          "textarea",
          {
            "aria-label": "人格描述",
            placeholder: "选择上方的人格，或直接写下这次会话要使用的描述…",
            rows: 6,
            disabled: busy || !!data?.reason,
            value: text,
            onChange: (e) => {
              choose("");
              edit(e.target.value);
              report("");
            }
          }
        )), /* @__PURE__ */ h2("p", null, hero ? "从第一条消息起" : "从下一轮起", "，", key ? mode === "follow" ? "按发布策略跟随来源，离线沿用上次发布的版本。" : "保留所选版本，直到恢复跟随。" : "手写正文仅用于本会话。"), (error || data?.reason) && /* @__PURE__ */ h2("p", { role: "alert" }, error || data?.reason)), /* @__PURE__ */ h2("div", { className: "mdk-actions" }, fixed && /* @__PURE__ */ h2("button", { type: "button", className: "mdk-reset", disabled: busy, onClick: () => void save("reset") }, "恢复跟随预设"), /* @__PURE__ */ h2("button", { type: "button", disabled: saving, onClick: dismiss }, "取消"), /* @__PURE__ */ h2(
          "button",
          {
            type: "button",
            className: "mdk-primary",
            disabled: busy || !!data?.reason || !text.trim() || unchanged || !!key && (!selected || !!selected.error),
            onClick: () => void save("save")
          },
          saving ? "保存中…" : key ? mode === "pinned" ? "冻结此版本" : "跟随此来源" : "保存本会话人格"
        )))
      );
    }

    // src/components/session-persona.css
    var session_persona_default = '/* 工作区和模式选择器同一行；标题栏则与右侧的更多菜单、提醒图标对齐。 */\n.mdk-seat, .mdk-dialog button {\n  appearance: none; display: inline-flex; align-items: center; justify-content: center;\n  box-sizing: border-box; border: 0; font: inherit; color: inherit; background: transparent;\n  border-radius: var(--dsw-radius-sm, 8px); cursor: pointer; -webkit-app-region: no-drag;\n}\n.mdk-seat { position: relative; height: 28px; white-space: nowrap; }\n.mdk-seat svg, .mdk-list svg { flex: none; }\n.mdk-hero {\n  gap: 4px; padding: 0 8px; max-width: min(220px, 32vw); color: var(--dsw-alias-label-primary);\n  font-size: 13px; line-height: 20px; font-weight: 500;\n}\n.mdk-hero span, .mdk-list span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.mdk-hero svg:last-child { color: var(--dsw-alias-label-caption); }\n.mdk-header { flex: none; width: 28px; padding: 0; border-radius: 50%; color: var(--dsw-alias-label-secondary); }\n.mdk-seat[data-fixed="true"] { color: var(--dsw-alias-label-primary); }\n.mdk-header[data-fixed="true"]::after {\n  content: ""; position: absolute; top: 3px; right: 3px; width: 6px; height: 6px; border-radius: 50%;\n  background: var(--dsw-alias-button-primary-fill, currentColor); box-shadow: 0 0 0 1px var(--dsw-alias-bg-base);\n}\n.mdk-seat[aria-expanded="true"], .mdk-list button[aria-pressed="true"] { background: var(--dsw-alias-interactive-bg-active); }\n.mdk-seat:focus-visible, .mdk-dialog :is(button, input, textarea):focus-visible {\n  outline: 2px solid var(--dsw-alias-button-primary-fill, Highlight); outline-offset: -2px;\n}\n@media (hover: hover) {\n  .mdk-seat:hover, .mdk-dialog button:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); }\n  .mdk-dialog .mdk-primary:not(:disabled):hover { background: var(--dsw-alias-button-primary-hover); }\n}\n\n/* 原生模态进入顶层，避免空白页输入框的层叠上下文裁切长正文。 */\n.mdk-dialog {\n  width: min(504px, calc(100vw - 32px)); max-width: none; max-height: none; box-sizing: border-box;\n  margin: auto; padding: 0; overflow: hidden; border: none; border-radius: 18px;\n  background: var(--dsw-alias-bg-base, Canvas); color: var(--dsw-alias-label-primary, CanvasText);\n  box-shadow: var(--dsw-elevation-prominent, 0 12px 48px #0002);\n  font: inherit; font-size: 14px; font-weight: 400; line-height: 1.5; white-space: normal; text-align: start;\n  user-select: text; -webkit-app-region: no-drag;\n}\n.mdk-dialog::backdrop { background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 24%)); }\n.mdk-sheet { display: flex; flex-direction: column; max-height: calc(100dvh - 32px); }\n.mdk-heading, .mdk-actions { display: flex; flex: none; align-items: center; gap: 8px; }\n.mdk-heading { justify-content: space-between; padding: 16px 16px 0 22px; }\n.mdk-heading h2 { margin: 0; font-size: 17px; line-height: 24px; font-weight: 600; }\n.mdk-dialog .mdk-close { padding: 0; width: 28px; height: 28px; border-radius: 50%; color: var(--dsw-alias-label-secondary); }\n.mdk-dialog button:disabled { cursor: not-allowed; opacity: .45; }\n.mdk-content { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 4px 22px 2px; }\n.mdk-content p { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }\n.mdk-content .mdk-status { margin: 0 0 12px; font-size: 13px; }\n.mdk-version { display: flex; gap: 3px; padding: 3px; margin: 10px 0 4px; border-radius: 10px; background: var(--dsw-alias-interactive-bg-hover, #8881); }\n.mdk-version button, .mdk-dialog .mdk-original { flex: 1; cursor: pointer; font: inherit; font-size: 13px; line-height: 28px; color: var(--dsw-alias-label-secondary); padding: 0 10px; border: 0; background: transparent; border-radius: 8px; justify-content: center; }\n.mdk-version button[aria-pressed="true"] { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base, Canvas); box-shadow: 0 1px 4px #0001; }\n.mdk-version button:hover, .mdk-dialog .mdk-original:hover { background: var(--dsw-alias-interactive-bg-active, #8882); }\n.mdk-dialog .mdk-original { margin: 0 0 6px; font-size: 12px; }\n.mdk-content [role="alert"] { color: var(--dsw-alias-label-danger, #d34a42); }\n.mdk-dialog input, .mdk-dialog textarea {\n  box-sizing: border-box; display: block; width: 100%; margin: 6px 0; border-radius: var(--dsw-radius-md, 12px);\n  color: inherit; font: inherit; background: transparent; border: 1px solid var(--dsw-alias-border-l3, #8885);\n  padding: 8px 12px; user-select: text;\n}\n.mdk-list { max-height: min(168px, 25dvh); overflow-y: auto; overscroll-behavior: contain; }\n.mdk-list button { width: 100%; padding: 0 10px; height: 38px; justify-content: start; gap: 9px; }\n.mdk-list small { margin-left: auto; color: var(--dsw-alias-label-caption); font-size: 12px; max-width: 35%; overflow: hidden; text-overflow: ellipsis; }\n.mdk-editor { display: block; margin-top: 16px; font-weight: 500; font-size: 13px; }\n.mdk-dialog textarea { resize: vertical; min-height: 100px; max-height: 50dvh; font-size: 14px; font-weight: 400; line-height: 22px; }\n.mdk-dialog :is(input, textarea)::placeholder { color: var(--dsw-alias-label-caption); }\n.mdk-actions { justify-content: flex-end; flex-wrap: wrap; padding: 16px 22px 20px; }\n.mdk-actions button { height: 36px; padding: 0 14px; border-radius: var(--dsw-radius-md, 12px); }\n.mdk-actions .mdk-reset { margin-right: auto; padding: 0 8px; color: var(--dsw-alias-label-secondary); }\n.mdk-actions .mdk-primary { background: var(--dsw-alias-button-primary-fill, #3574ed); color: var(--dsw-alias-label-primary-foreground, white); font-weight: 500; }\n@container (max-width: 400px) {\n  .mdk-hero { width: 46px; }\n  .mdk-hero span { display: none; }\n}\n@media (max-width: 420px) {\n  .mdk-actions { padding-inline: 12px; gap: 4px; }\n  .mdk-actions button { font-size: 13px; padding-inline: 9px; }\n}\n';

    // node_modules/.pnpm/@tanstack+store@0.11.1/node_modules/@tanstack/store/dist/alien.js
    // @__NO_SIDE_EFFECTS__
    function createReactiveSystem({ update, notify, unwatched }) {
      return {
        link: link2,
        unlink: unlink2,
        propagate: propagate2,
        checkDirty: checkDirty2,
        shallowPropagate: shallowPropagate2
      };
      function link2(dep, sub, version2) {
        const prevDep = sub.depsTail;
        if (prevDep !== void 0 && prevDep.dep === dep) return;
        const nextDep = prevDep !== void 0 ? prevDep.nextDep : sub.deps;
        if (nextDep !== void 0 && nextDep.dep === dep) {
          nextDep.version = version2;
          sub.depsTail = nextDep;
          return;
        }
        const prevSub = dep.subsTail;
        if (prevSub !== void 0 && prevSub.version === version2 && prevSub.sub === sub) return;
        const newLink = sub.depsTail = dep.subsTail = {
          version: version2,
          dep,
          sub,
          prevDep,
          nextDep,
          prevSub,
          nextSub: void 0
        };
        if (nextDep !== void 0) nextDep.prevDep = newLink;
        if (prevDep !== void 0) prevDep.nextDep = newLink;
        else sub.deps = newLink;
        if (prevSub !== void 0) prevSub.nextSub = newLink;
        else dep.subs = newLink;
      }
      function unlink2(link3, sub = link3.sub) {
        const dep = link3.dep;
        const prevDep = link3.prevDep;
        const nextDep = link3.nextDep;
        const nextSub = link3.nextSub;
        const prevSub = link3.prevSub;
        if (nextDep !== void 0) nextDep.prevDep = prevDep;
        else sub.depsTail = prevDep;
        if (prevDep !== void 0) prevDep.nextDep = nextDep;
        else sub.deps = nextDep;
        if (nextSub !== void 0) nextSub.prevSub = prevSub;
        else dep.subsTail = prevSub;
        if (prevSub !== void 0) prevSub.nextSub = nextSub;
        else if ((dep.subs = nextSub) === void 0) unwatched(dep);
        return nextDep;
      }
      function propagate2(link3) {
        let next = link3.nextSub;
        let stack;
        top: do {
          const sub = link3.sub;
          let flags = sub.flags;
          if (!(flags & 60)) sub.flags = flags | 32;
          else if (!(flags & (4 | 8))) flags = 0;
          else if (!(flags & 4)) sub.flags = flags & ~8 | 32;
          else if (!(flags & (16 | 32)) && isValidLink(link3, sub)) {
            sub.flags = flags | (8 | 32);
            flags &= 1;
          } else flags = 0;
          if (flags & 2) notify(sub);
          if (flags & 1) {
            const subSubs = sub.subs;
            if (subSubs !== void 0) {
              const nextSub = (link3 = subSubs).nextSub;
              if (nextSub !== void 0) {
                stack = {
                  value: next,
                  prev: stack
                };
                next = nextSub;
              }
              continue;
            }
          }
          if ((link3 = next) !== void 0) {
            next = link3.nextSub;
            continue;
          }
          while (stack !== void 0) {
            link3 = stack.value;
            stack = stack.prev;
            if (link3 !== void 0) {
              next = link3.nextSub;
              continue top;
            }
          }
          break;
        } while (true);
      }
      function checkDirty2(link3, sub) {
        let stack;
        let checkDepth = 0;
        let dirty = false;
        top: do {
          const dep = link3.dep;
          const flags = dep.flags;
          if (sub.flags & 16) dirty = true;
          else if ((flags & (1 | 16)) === (1 | 16)) {
            if (update(dep)) {
              const subs = dep.subs;
              if (subs.nextSub !== void 0) shallowPropagate2(subs);
              dirty = true;
            }
          } else if ((flags & (1 | 32)) === (1 | 32)) {
            if (link3.nextSub !== void 0 || link3.prevSub !== void 0) stack = {
              value: link3,
              prev: stack
            };
            link3 = dep.deps;
            sub = dep;
            ++checkDepth;
            continue;
          }
          if (!dirty) {
            const nextDep = link3.nextDep;
            if (nextDep !== void 0) {
              link3 = nextDep;
              continue;
            }
          }
          while (checkDepth--) {
            const firstSub = sub.subs;
            const hasMultipleSubs = firstSub.nextSub !== void 0;
            if (hasMultipleSubs) {
              link3 = stack.value;
              stack = stack.prev;
            } else link3 = firstSub;
            if (dirty) {
              if (update(sub)) {
                if (hasMultipleSubs) shallowPropagate2(firstSub);
                sub = link3.sub;
                continue;
              }
              dirty = false;
            } else sub.flags &= ~32;
            sub = link3.sub;
            const nextDep = link3.nextDep;
            if (nextDep !== void 0) {
              link3 = nextDep;
              continue top;
            }
          }
          return dirty;
        } while (true);
      }
      function shallowPropagate2(link3) {
        do {
          const sub = link3.sub;
          const flags = sub.flags;
          if ((flags & (32 | 16)) === 32) {
            sub.flags = flags | 16;
            if ((flags & (2 | 4)) === 2) notify(sub);
          }
        } while ((link3 = link3.nextSub) !== void 0);
      }
      function isValidLink(checkLink, sub) {
        let link3 = sub.depsTail;
        while (link3 !== void 0) {
          if (link3 === checkLink) return true;
          link3 = link3.prevDep;
        }
        return false;
      }
    }

    // node_modules/.pnpm/@tanstack+store@0.11.1/node_modules/@tanstack/store/dist/atom.js
    function toObserver(nextHandler, errorHandler, completionHandler) {
      const isObserver = typeof nextHandler === "object";
      const self = isObserver ? nextHandler : void 0;
      return {
        next: (isObserver ? nextHandler.next : nextHandler)?.bind(self),
        error: (isObserver ? nextHandler.error : errorHandler)?.bind(self),
        complete: (isObserver ? nextHandler.complete : completionHandler)?.bind(self)
      };
    }
    var queuedEffects = [];
    var cycle = 0;
    var { link, unlink, propagate, checkDirty, shallowPropagate } = /* @__PURE__ */ createReactiveSystem({
      update(atom) {
        return atom._update();
      },
      notify(effect2) {
        queuedEffects[queuedEffectsLength++] = effect2;
        effect2.flags &= ~2;
      },
      unwatched(atom) {
        if (atom.depsTail !== void 0) {
          atom.depsTail = void 0;
          atom.flags = 1 | 16;
          purgeDeps(atom);
        }
      }
    });
    var notifyIndex = 0;
    var queuedEffectsLength = 0;
    var activeSub;
    var batchDepth = 0;
    function batch(fn) {
      try {
        ++batchDepth;
        fn();
      } finally {
        if (!--batchDepth) flush();
      }
    }
    function purgeDeps(sub) {
      const depsTail = sub.depsTail;
      let dep = depsTail !== void 0 ? depsTail.nextDep : sub.deps;
      while (dep !== void 0) dep = unlink(dep, sub);
    }
    function flush() {
      if (batchDepth > 0) return;
      while (notifyIndex < queuedEffectsLength) {
        const effect2 = queuedEffects[notifyIndex];
        queuedEffects[notifyIndex++] = void 0;
        effect2.notify();
      }
      notifyIndex = 0;
      queuedEffectsLength = 0;
    }
    function createAtom(valueOrFn, options) {
      const isComputed = typeof valueOrFn === "function";
      const getter = valueOrFn;
      const atom = {
        _snapshot: isComputed ? void 0 : valueOrFn,
        subs: void 0,
        subsTail: void 0,
        deps: void 0,
        depsTail: void 0,
        flags: isComputed ? 0 : 1,
        get() {
          if (activeSub !== void 0) link(atom, activeSub, cycle);
          return atom._snapshot;
        },
        subscribe(observerOrFn) {
          const obs = toObserver(observerOrFn);
          const observed = { current: false };
          const e = effect(() => {
            atom.get();
            if (!observed.current) observed.current = true;
            else obs.next?.(atom._snapshot);
          });
          return { unsubscribe: () => {
            e.stop();
          } };
        },
        _update(getValue) {
          const prevSub = activeSub;
          const compare = options?.compare ?? Object.is;
          if (isComputed) {
            activeSub = atom;
            ++cycle;
            atom.depsTail = void 0;
          } else if (getValue === void 0) return false;
          if (isComputed) atom.flags = 1 | 4;
          try {
            const oldValue = atom._snapshot;
            const newValue = typeof getValue === "function" ? getValue(oldValue) : getValue === void 0 && isComputed ? getter(oldValue) : getValue;
            if (oldValue === void 0 || !compare(oldValue, newValue)) {
              atom._snapshot = newValue;
              return true;
            }
            return false;
          } finally {
            activeSub = prevSub;
            if (isComputed) atom.flags &= ~4;
            purgeDeps(atom);
          }
        }
      };
      if (isComputed) {
        atom.flags = 1 | 16;
        atom.get = function() {
          const flags = atom.flags;
          if (flags & 16 || flags & 32 && checkDirty(atom.deps, atom)) {
            if (atom._update()) {
              const subs = atom.subs;
              if (subs !== void 0) shallowPropagate(subs);
            }
          } else if (flags & 32) atom.flags = flags & ~32;
          if (activeSub !== void 0) link(atom, activeSub, cycle);
          return atom._snapshot;
        };
      } else atom.set = function(valueOrFn2) {
        if (atom._update(valueOrFn2)) {
          const subs = atom.subs;
          if (subs !== void 0) {
            propagate(subs);
            shallowPropagate(subs);
            flush();
          }
        }
      };
      return atom;
    }
    function effect(fn) {
      const run = () => {
        const prevSub = activeSub;
        activeSub = effectObj;
        ++cycle;
        effectObj.depsTail = void 0;
        effectObj.flags = 2 | 4;
        try {
          return fn();
        } finally {
          activeSub = prevSub;
          effectObj.flags &= ~4;
          purgeDeps(effectObj);
        }
      };
      const effectObj = {
        deps: void 0,
        depsTail: void 0,
        subs: void 0,
        subsTail: void 0,
        flags: 2 | 4,
        notify() {
          const flags = this.flags;
          if (flags & 16 || flags & 32 && checkDirty(this.deps, this)) run();
          else this.flags = 2;
        },
        stop() {
          this.flags = 0;
          this.depsTail = void 0;
          purgeDeps(this);
        }
      };
      run();
      return effectObj;
    }

    // node_modules/.pnpm/@tanstack+store@0.11.1/node_modules/@tanstack/store/dist/store.js
    var Store = class {
      constructor(valueOrFn, actionsFactory) {
        this.atom = createAtom(valueOrFn);
        this.get = this.get.bind(this);
        this.setState = this.setState.bind(this);
        this.subscribe = this.subscribe.bind(this);
        if (actionsFactory) this.actions = actionsFactory(this);
      }
      setState(updater) {
        this.atom.set(updater);
      }
      get state() {
        return this.atom.get();
      }
      get() {
        return this.state;
      }
      subscribe(observerOrFn) {
        return this.atom.subscribe(toObserver(observerOrFn));
      }
    };
    var ReadonlyStore = class {
      constructor(valueOrFn) {
        this.atom = createAtom(valueOrFn);
      }
      get state() {
        return this.atom.get();
      }
      get() {
        return this.state;
      }
      subscribe(observerOrFn) {
        return this.atom.subscribe(toObserver(observerOrFn));
      }
    };
    function createStore(valueOrFn, actions) {
      if (typeof valueOrFn === "function") return new ReadonlyStore(valueOrFn);
      if (actions) return new Store(valueOrFn, actions);
      return new Store(valueOrFn);
    }

    // node_modules/.pnpm/@tanstack+pacer-lite@0.1.1/node_modules/@tanstack/pacer-lite/dist/lite-throttler.js
    var LiteThrottler = class {
      constructor(fn, options) {
        this.fn = fn;
        this.options = options;
        this.lastExecutionTime = 0;
        this.isPending = false;
        this.maybeExecute = (...args) => {
          const timeSinceLastExecution = Date.now() - this.lastExecutionTime;
          if (this.options.leading && timeSinceLastExecution >= this.options.wait) this.execute(...args);
          else {
            this.lastArgs = args;
            if (!this.timeoutId && this.options.trailing) {
              const timeoutDuration = this.options.wait - timeSinceLastExecution;
              this.isPending = true;
              this.timeoutId = setTimeout(() => {
                if (this.lastArgs !== void 0) this.execute(...this.lastArgs);
              }, timeoutDuration);
            }
          }
        };
        this.execute = (...args) => {
          this.fn(...args);
          this.options.onExecute?.(args, this);
          this.lastExecutionTime = Date.now();
          this.clearTimeout();
          this.lastArgs = void 0;
          this.isPending = false;
        };
        this.flush = () => {
          if (this.isPending && this.lastArgs) this.execute(...this.lastArgs);
        };
        this.cancel = () => {
          this.clearTimeout();
          this.lastArgs = void 0;
          this.isPending = false;
        };
        this.clearTimeout = () => {
          if (this.timeoutId) {
            clearTimeout(this.timeoutId);
            this.timeoutId = void 0;
          }
        };
        if (this.options.leading === void 0 && this.options.trailing === void 0) {
          this.options.leading = true;
          this.options.trailing = true;
        }
      }
    };
    function liteThrottle(fn, options) {
      return new LiteThrottler(fn, options).maybeExecute;
    }

    // node_modules/.pnpm/@tanstack+devtools-event-client@0.4.4/node_modules/@tanstack/devtools-event-client/dist/esm/plugin.js
    var EventClient = class {
      #enabled = true;
      #pluginId;
      #eventTarget;
      #debug;
      #queuedEvents;
      #connected;
      #connectIntervalId;
      #connectEveryMs;
      #retryCount = 0;
      #maxRetries = 5;
      #connecting = false;
      #failedToConnect = false;
      #internalEventTarget = null;
      #onConnected = () => {
        this.debugLog("Connected to event bus");
        this.#connected = true;
        this.#connecting = false;
        this.debugLog("Emitting queued events", this.#queuedEvents);
        this.#queuedEvents.forEach((event) => this.emitEventToBus(event));
        this.#queuedEvents = [];
        this.stopConnectLoop();
        this.#eventTarget().removeEventListener("tanstack-connect-success", this.#onConnected);
      };
      #retryConnection = () => {
        if (this.#retryCount < this.#maxRetries) {
          this.#retryCount++;
          this.dispatchCustomEvent("tanstack-connect", {});
          return;
        }
        this.#eventTarget().removeEventListener("tanstack-connect", this.#retryConnection);
        this.#failedToConnect = true;
        this.debugLog("Max retries reached, giving up on connection");
        this.stopConnectLoop();
      };
      #connectFunction = () => {
        if (this.#connecting) return;
        this.#connecting = true;
        this.#eventTarget().addEventListener("tanstack-connect-success", this.#onConnected);
        this.#retryConnection();
      };
      constructor({ pluginId, debug = false, enabled = true, reconnectEveryMs = 300 }) {
        this.#pluginId = pluginId;
        this.#enabled = enabled;
        this.#eventTarget = this.getGlobalTarget;
        this.#debug = debug;
        this.debugLog(" Initializing event subscription for plugin", this.#pluginId);
        this.#queuedEvents = [];
        this.#connected = false;
        this.#failedToConnect = false;
        this.#connectIntervalId = null;
        this.#connectEveryMs = reconnectEveryMs;
      }
      startConnectLoop() {
        if (this.#connectIntervalId !== null || this.#connected) return;
        this.debugLog(`Starting connect loop (every ${this.#connectEveryMs}ms)`);
        this.#connectIntervalId = setInterval(this.#retryConnection, this.#connectEveryMs);
      }
      stopConnectLoop() {
        this.#connecting = false;
        if (this.#connectIntervalId === null) return;
        clearInterval(this.#connectIntervalId);
        this.#connectIntervalId = null;
        this.#queuedEvents = [];
        this.debugLog("Stopped connect loop");
      }
      debugLog(...args) {
        if (this.#debug) console.log(`🌴 [tanstack-devtools:${this.#pluginId}-plugin]`, ...args);
      }
      getGlobalTarget() {
        if (typeof globalThis !== "undefined" && globalThis.__TANSTACK_EVENT_TARGET__) {
          this.debugLog("Using global event target");
          return globalThis.__TANSTACK_EVENT_TARGET__;
        }
        if (typeof window !== "undefined" && typeof window.addEventListener !== "undefined") {
          this.debugLog("Using window as event target");
          return window;
        }
        const eventTarget = typeof EventTarget !== "undefined" ? new EventTarget() : void 0;
        if (typeof eventTarget === "undefined" || typeof eventTarget.addEventListener === "undefined") {
          this.debugLog("No event mechanism available, running in non-web environment");
          return {
            addEventListener: () => {
            },
            removeEventListener: () => {
            },
            dispatchEvent: () => false
          };
        }
        this.debugLog("Using new EventTarget as fallback");
        return eventTarget;
      }
      getPluginId() {
        return this.#pluginId;
      }
      dispatchCustomEventShim(eventName, detail) {
        try {
          const event = new Event(eventName, { detail });
          this.#eventTarget().dispatchEvent(event);
        } catch (e) {
          this.debugLog("Failed to dispatch shim event");
        }
      }
      dispatchCustomEvent(eventName, detail) {
        try {
          this.#eventTarget().dispatchEvent(new CustomEvent(eventName, { detail }));
        } catch (e) {
          this.dispatchCustomEventShim(eventName, detail);
        }
      }
      emitEventToBus(event) {
        this.debugLog("Emitting event to client bus", event);
        this.dispatchCustomEvent("tanstack-dispatch-event", event);
      }
      createEventPayload(eventSuffix, payload) {
        return {
          type: `${this.#pluginId}:${eventSuffix}`,
          payload,
          pluginId: this.#pluginId
        };
      }
      emit(eventSuffix, payload) {
        if (!this.#enabled) {
          this.debugLog("Event bus client is disabled, not emitting event", eventSuffix, payload);
          return;
        }
        if (this.#internalEventTarget) {
          this.debugLog("Emitting event to internal event target", eventSuffix, payload);
          this.#internalEventTarget.dispatchEvent(new CustomEvent(`${this.#pluginId}:${eventSuffix}`, { detail: this.createEventPayload(eventSuffix, payload) }));
        }
        if (this.#failedToConnect) {
          this.debugLog("Previously failed to connect, not emitting to bus");
          return;
        }
        if (!this.#connected) {
          this.debugLog("Bus not available, will be pushed as soon as connected");
          this.#queuedEvents.push(this.createEventPayload(eventSuffix, payload));
          if (typeof CustomEvent !== "undefined" && !this.#connecting) {
            this.#connectFunction();
            this.startConnectLoop();
          }
          return;
        }
        return this.emitEventToBus(this.createEventPayload(eventSuffix, payload));
      }
      on(eventSuffix, cb, options) {
        const withEventTarget = options?.withEventTarget ?? false;
        const eventName = `${this.#pluginId}:${eventSuffix}`;
        if (withEventTarget) {
          if (!this.#internalEventTarget) this.#internalEventTarget = new EventTarget();
          this.#internalEventTarget.addEventListener(eventName, (e) => {
            cb(e.detail);
          });
        }
        if (!this.#enabled) {
          this.debugLog("Event bus client is disabled, not registering event", eventName);
          return () => {
          };
        }
        const handler = (e) => {
          this.debugLog("Received event from bus", e.detail);
          cb(e.detail);
        };
        this.#eventTarget().addEventListener(eventName, handler);
        this.debugLog("Registered event to bus", eventName);
        return () => {
          if (withEventTarget) this.#internalEventTarget?.removeEventListener(eventName, handler);
          this.#eventTarget().removeEventListener(eventName, handler);
        };
      }
      onAll(cb) {
        if (!this.#enabled) {
          this.debugLog("Event bus client is disabled, not registering event");
          return () => {
          };
        }
        const handler = (e) => {
          const event = e.detail;
          cb(event);
        };
        this.#eventTarget().addEventListener("tanstack-devtools-global", handler);
        return () => this.#eventTarget().removeEventListener("tanstack-devtools-global", handler);
      }
      onAllPluginEvents(cb) {
        if (!this.#enabled) {
          this.debugLog("Event bus client is disabled, not registering event");
          return () => {
          };
        }
        const handler = (e) => {
          const event = e.detail;
          if (this.#pluginId && event.pluginId !== this.#pluginId) return;
          cb(event);
        };
        this.#eventTarget().addEventListener("tanstack-devtools-global", handler);
        return () => this.#eventTarget().removeEventListener("tanstack-devtools-global", handler);
      }
    };

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/EventClient.js
    var FormEventClient = class extends EventClient {
      constructor() {
        super({
          pluginId: "form-devtools",
          reconnectEveryMs: 1e3
        });
      }
    };
    var formEventClient = new FormEventClient();

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/utils.js
    function functionalUpdate(updater, input) {
      return typeof updater === "function" ? updater(input) : updater;
    }
    function getBy(obj, path) {
      const pathObj = makePathArray(path);
      return pathObj.reduce((current, pathPart) => {
        if (current === null) return null;
        if (typeof current !== "undefined") {
          return current[pathPart];
        }
        return void 0;
      }, obj);
    }
    function setBy(obj, _path, updater) {
      const path = makePathArray(_path);
      function doSet(parent) {
        if (!path.length) {
          return functionalUpdate(updater, parent);
        }
        const key = path.shift();
        if (typeof key === "string" || typeof key === "number" && !Array.isArray(parent)) {
          if (typeof parent === "object") {
            if (parent === null) {
              parent = {};
            }
            return {
              ...parent,
              [key]: doSet(parent[key])
            };
          }
          return {
            [key]: doSet()
          };
        }
        if (Array.isArray(parent) && typeof key === "number") {
          const prefix = parent.slice(0, key);
          return [
            ...prefix.length ? prefix : new Array(key),
            doSet(parent[key]),
            ...parent.slice(key + 1)
          ];
        }
        return [...new Array(key), doSet()];
      }
      return doSet(obj);
    }
    function deleteBy(obj, _path) {
      const path = makePathArray(_path);
      function doDelete(parent) {
        if (!parent) return;
        if (path.length === 1) {
          const finalPath = path[0];
          if (Array.isArray(parent) && typeof finalPath === "number") {
            return parent.filter((_, i) => i !== finalPath);
          }
          const { [finalPath]: remove, ...rest } = parent;
          return rest;
        }
        const key = path.shift();
        if (typeof key === "string" || typeof key === "number" && !Array.isArray(parent)) {
          if (typeof parent === "object") {
            return {
              ...parent,
              [key]: doDelete(parent[key])
            };
          }
        }
        if (typeof key === "number") {
          if (Array.isArray(parent)) {
            if (key >= parent.length) {
              return parent;
            }
            const prefix = parent.slice(0, key);
            return [
              ...prefix.length ? prefix : new Array(key),
              doDelete(parent[key]),
              ...parent.slice(key + 1)
            ];
          }
        }
        throw new Error("It seems we have created an infinite loop in deleteBy. ");
      }
      return doDelete(obj);
    }
    var CC_DOT = 46;
    var CC_OPEN = 91;
    var CC_CLOSE = 93;
    var CC_ZERO = 48;
    var CC_NINE = 57;
    function makePathArray(str) {
      if (Array.isArray(str)) {
        return [...str];
      }
      if (typeof str !== "string") {
        throw new Error("Path must be a string.");
      }
      const len = str.length;
      const result = [];
      let segStart = len > 0 && str.charCodeAt(0) === CC_OPEN ? 1 : 0;
      let allDigits = true;
      let prev = -1;
      for (let i = segStart; i <= len; i++) {
        const char = i < len ? str.charCodeAt(i) : -1;
        if (i === len || char === CC_DOT || char === CC_OPEN || char === CC_CLOSE) {
          const segLen = i - segStart;
          if (segLen > 0) {
            const treatAsNumber = (
              // ...it must contain only digits...
              allDigits && // ...and either be a single '0' or not start with '0'.
              (segLen === 1 || str.charCodeAt(segStart) !== CC_ZERO)
            );
            const seg = str.slice(segStart, i);
            if (treatAsNumber) {
              const num = parseInt(seg, 10);
              if (segLen <= 15 || String(num) === seg) {
                result.push(num);
              } else {
                result.push(seg);
              }
            } else {
              result.push(seg);
            }
          } else if (
            // This branch, which handles empty segments, only exists to preserve
            // the old behavior for malformed input.
            // Push the empty segment unless this is a "phantom boundary" the
            // old regex impl would have absorbed:
            //   1. `]` was always stripped — `prev === ']'` means the real
            //      boundary already happened on the previous iteration.
            //   2. A leading `]` was stripped too (the leading `[` strip
            //      above handles its counterpart for `[`).
            //   3. `..` and `[[` collapse to a single boundary.
            prev !== CC_CLOSE && !(prev === -1 && char === CC_CLOSE) && !(prev === char && (char === CC_DOT || char === CC_OPEN))
          ) {
            result.push("");
          }
          segStart = i + 1;
          allDigits = true;
        } else if (char < CC_ZERO || char > CC_NINE) {
          allDigits = false;
        }
        prev = char;
      }
      if (!result.length) result.push("");
      return result;
    }
    function isNonEmptyArray(obj) {
      return !(Array.isArray(obj) && obj.length === 0);
    }
    function getSyncValidatorArray(cause, options) {
      const runValidation = (props) => {
        return props.validators.filter(Boolean).map((validator) => {
          return {
            cause: validator.cause,
            validate: validator.fn
          };
        });
      };
      return options.validationLogic({
        form: options.form,
        group: options.group,
        validators: options.validators,
        event: { type: cause, fieldName: options.fieldName, async: false },
        runValidation
      });
    }
    function getAsyncValidatorArray(cause, options) {
      const { asyncDebounceMs } = options;
      const {
        onBlurAsyncDebounceMs,
        onChangeAsyncDebounceMs,
        onDynamicAsyncDebounceMs
      } = options.validators || {};
      const defaultDebounceMs = asyncDebounceMs ?? 0;
      const runValidation = (props) => {
        return props.validators.filter(Boolean).map((validator) => {
          const validatorCause = validator?.cause || cause;
          let debounceMs = defaultDebounceMs;
          switch (validatorCause) {
            case "change":
              debounceMs = onChangeAsyncDebounceMs ?? defaultDebounceMs;
              break;
            case "blur":
              debounceMs = onBlurAsyncDebounceMs ?? defaultDebounceMs;
              break;
            case "dynamic":
              debounceMs = onDynamicAsyncDebounceMs ?? defaultDebounceMs;
              break;
            case "submit":
              debounceMs = 0;
              break;
          }
          if (cause === "submit") {
            debounceMs = 0;
          }
          return {
            cause: validatorCause,
            validate: validator.fn,
            debounceMs
          };
        });
      };
      return options.validationLogic({
        form: options.form,
        group: options.group,
        validators: options.validators,
        event: { type: cause, fieldName: options.fieldName, async: true },
        runValidation
      });
    }
    var isGlobalFormValidationError = (error) => {
      return !!error && typeof error === "object" && "fields" in error;
    };
    function evaluate(objA, objB) {
      if (Object.is(objA, objB)) {
        return true;
      }
      if (typeof objA !== "object" || objA === null || typeof objB !== "object" || objB === null) {
        return false;
      }
      if (objA instanceof Date && objB instanceof Date) {
        return objA.getTime() === objB.getTime();
      }
      if (objA instanceof Map && objB instanceof Map) {
        if (objA.size !== objB.size) return false;
        for (const [k, v] of objA) {
          if (!objB.has(k) || !Object.is(v, objB.get(k))) return false;
        }
        return true;
      }
      if (objA instanceof Set && objB instanceof Set) {
        if (objA.size !== objB.size) return false;
        for (const v of objA) {
          if (!objB.has(v)) return false;
        }
        return true;
      }
      const keysA = Object.keys(objA);
      const keysB = Object.keys(objB);
      if (keysA.length !== keysB.length) {
        return false;
      }
      if (keysA.length === 0 && !Array.isArray(objA) && !Array.isArray(objB) && (Object.getPrototypeOf(objA) !== Object.prototype || Object.getPrototypeOf(objB) !== Object.prototype)) {
        return false;
      }
      for (const key of keysA) {
        if (!keysB.includes(key) || !evaluate(objA[key], objB[key])) {
          return false;
        }
      }
      return true;
    }
    var determineFormLevelErrorSourceAndValue = ({
      newFormValidatorError,
      isPreviousErrorFromFormValidator,
      previousErrorValue
    }) => {
      if (newFormValidatorError) {
        return { newErrorValue: newFormValidatorError, newSource: "form" };
      }
      if (isPreviousErrorFromFormValidator) {
        return { newErrorValue: void 0, newSource: void 0 };
      }
      if (previousErrorValue) {
        return { newErrorValue: previousErrorValue, newSource: "field" };
      }
      return { newErrorValue: void 0, newSource: void 0 };
    };
    var determineFieldLevelErrorSourceAndValue = ({
      formLevelError,
      fieldLevelError
    }) => {
      if (fieldLevelError) {
        return { newErrorValue: fieldLevelError, newSource: "field" };
      }
      if (formLevelError) {
        return { newErrorValue: formLevelError, newSource: "form" };
      }
      return { newErrorValue: void 0, newSource: void 0 };
    };
    function mergeOpts(originalOpts, overrides) {
      if (originalOpts === void 0 || originalOpts === null) {
        return overrides;
      }
      return { ...originalOpts, ...overrides };
    }
    var IDX = 256;
    var HEX = [];
    var BUFFER;
    while (IDX--) {
      HEX[IDX] = (IDX + 256).toString(16).substring(1);
    }
    function uuid() {
      let i = 0;
      let num;
      let out = "";
      if (!BUFFER || IDX + 16 > 256) {
        BUFFER = new Array(256);
        i = 256;
        while (i--) {
          BUFFER[i] = 256 * Math.random() | 0;
        }
        i = 0;
        IDX = 0;
      }
      for (; i < 16; i++) {
        num = BUFFER[IDX + i];
        if (i === 6) out += HEX[num & 15 | 64];
        else if (i === 8) out += HEX[num & 63 | 128];
        else out += HEX[num];
        if (i & 1 && i > 1 && i < 11) out += "-";
      }
      IDX++;
      return out;
    }
    var throttleFormState = liteThrottle(
      (form) => formEventClient.emit("form-state", {
        id: form.formId,
        state: form.store.state
      }),
      {
        wait: 300
      }
    );
    function deepCopy(obj) {
      if (obj === null || typeof obj !== "object") {
        return obj;
      }
      if (obj instanceof Date) {
        return new Date(obj.getTime());
      }
      if (Array.isArray(obj)) {
        const arrCopy = [];
        for (let i = 0; i < obj.length; i++) {
          arrCopy[i] = deepCopy(obj[i]);
        }
        return arrCopy;
      }
      if (obj instanceof Map) {
        const mapCopy = /* @__PURE__ */ new Map();
        obj.forEach((value, key) => {
          mapCopy.set(key, deepCopy(value));
        });
        return mapCopy;
      }
      if (obj instanceof Set) {
        const setCopy = /* @__PURE__ */ new Set();
        obj.forEach((value) => {
          setCopy.add(deepCopy(value));
        });
        return setCopy;
      }
      const copy = {};
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          copy[key] = deepCopy(obj[key]);
        }
      }
      return copy;
    }
    function isFieldInGroup(groupName, fieldName) {
      return fieldName === groupName || fieldName.startsWith(`${groupName}.`) || fieldName.startsWith(`${groupName}[`);
    }

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/ValidationLogic.js
    var defaultValidationLogic = (props) => {
      if (!props.validators) {
        return props.runValidation({
          validators: [],
          form: props.form
        });
      }
      const isAsync = props.event.async;
      const onMountValidator = isAsync ? void 0 : { fn: props.validators.onMount, cause: "mount" };
      const onChangeValidator = {
        fn: isAsync ? props.validators.onChangeAsync : props.validators.onChange,
        cause: "change"
      };
      const onBlurValidator = {
        fn: isAsync ? props.validators.onBlurAsync : props.validators.onBlur,
        cause: "blur"
      };
      const onSubmitValidator = {
        fn: isAsync ? props.validators.onSubmitAsync : props.validators.onSubmit,
        cause: "submit"
      };
      const onServerValidator = isAsync ? void 0 : { fn: () => void 0, cause: "server" };
      switch (props.event.type) {
        case "mount": {
          return props.runValidation({
            validators: [onMountValidator],
            form: props.form
          });
        }
        case "submit": {
          return props.runValidation({
            validators: [
              onChangeValidator,
              onBlurValidator,
              onSubmitValidator,
              onServerValidator
            ],
            form: props.form
          });
        }
        case "server": {
          return props.runValidation({
            validators: [],
            form: props.form
          });
        }
        case "blur": {
          return props.runValidation({
            validators: [onBlurValidator, onServerValidator],
            form: props.form
          });
        }
        case "change": {
          return props.runValidation({
            validators: [onChangeValidator, onServerValidator],
            form: props.form
          });
        }
        default: {
          throw new Error(`Unknown validation event type: ${props.event.type}`);
        }
      }
    };

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/standardSchemaValidator.js
    function prefixSchemaToErrors(issues, formValue) {
      const schema = /* @__PURE__ */ new Map();
      for (const issue of issues) {
        const issuePath = issue.path ?? [];
        let currentFormValue = formValue;
        let path = "";
        for (let i = 0; i < issuePath.length; i++) {
          const pathSegment = issuePath[i];
          if (pathSegment === void 0) continue;
          const segment = typeof pathSegment === "object" ? pathSegment.key : pathSegment;
          const segmentAsNumber = Number(segment);
          if (Array.isArray(currentFormValue) && !Number.isNaN(segmentAsNumber)) {
            path += `[${segmentAsNumber}]`;
          } else {
            path += (i > 0 ? "." : "") + String(segment);
          }
          if (typeof currentFormValue === "object" && currentFormValue !== null) {
            currentFormValue = currentFormValue[segment];
          } else {
            currentFormValue = void 0;
          }
        }
        schema.set(path, (schema.get(path) ?? []).concat(issue));
      }
      return Object.fromEntries(schema);
    }
    var transformFormIssues = (issues, formValue) => {
      const schemaErrors = prefixSchemaToErrors(issues, formValue);
      return {
        form: schemaErrors,
        fields: schemaErrors
      };
    };
    var standardSchemaValidators = {
      validate({
        value,
        validationSource
      }, schema) {
        const result = schema["~standard"].validate(value);
        if (result instanceof Promise) {
          throw new Error("async function passed to sync validator");
        }
        if (!result.issues) return;
        if (validationSource === "field") {
          return result.issues;
        }
        return transformFormIssues(result.issues, value);
      },
      async validateAsync({
        value,
        validationSource
      }, schema) {
        const result = await schema["~standard"].validate(value);
        if (!result.issues) return;
        if (validationSource === "field") {
          return result.issues;
        }
        return transformFormIssues(result.issues, value);
      }
    };
    var isStandardSchemaValidator = (validator) => !!validator && "~standard" in validator;

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/metaHelper.js
    var defaultFieldMeta = {
      isValidating: false,
      isTouched: false,
      isBlurred: false,
      isDirty: false,
      isPristine: true,
      isValid: true,
      isDefaultValue: true,
      errors: [],
      errorMap: {},
      errorSourceMap: {},
      _arrayVersion: 0,
      _pendingValidationsCount: 0
    };
    function metaHelper(formApi) {
      function bumpArrayVersion(field) {
        const currentMeta = formApi.getFieldMeta(field) ?? defaultFieldMeta;
        formApi.setFieldMeta(field, {
          ...currentMeta,
          _arrayVersion: (currentMeta._arrayVersion || 0) + 1
        });
      }
      function handleArrayMove(field, fromIndex, toIndex) {
        bumpArrayVersion(field);
        const affectedFields = getAffectedFields(field, fromIndex, "move", toIndex);
        const startIndex = Math.min(fromIndex, toIndex);
        const endIndex = Math.max(fromIndex, toIndex);
        for (let i = startIndex; i <= endIndex; i++) {
          affectedFields.push(getFieldPath(field, i));
        }
        const fromFields = Object.keys(formApi.fieldInfo).reduce(
          (fieldMap, fieldKey) => {
            if (fieldKey.startsWith(getFieldPath(field, fromIndex))) {
              fieldMap.set(
                fieldKey,
                formApi.getFieldMeta(fieldKey)
              );
            }
            return fieldMap;
          },
          /* @__PURE__ */ new Map()
        );
        shiftMeta(affectedFields, fromIndex < toIndex ? "up" : "down");
        Object.keys(formApi.fieldInfo).filter((fieldKey) => fieldKey.startsWith(getFieldPath(field, toIndex))).forEach((fieldKey) => {
          const fromKey = fieldKey.replace(
            getFieldPath(field, toIndex),
            getFieldPath(field, fromIndex)
          );
          const fromMeta = fromFields.get(fromKey);
          if (fromMeta) {
            formApi.setFieldMeta(fieldKey, fromMeta);
          }
        });
      }
      function handleArrayRemove(field, index) {
        bumpArrayVersion(field);
        const affectedFields = getAffectedFields(field, index, "remove");
        shiftMeta(affectedFields, "up");
      }
      function handleArraySwap(field, index, secondIndex) {
        bumpArrayVersion(field);
        const affectedFields = getAffectedFields(field, index, "swap", secondIndex);
        affectedFields.forEach((fieldKey) => {
          if (!fieldKey.toString().startsWith(getFieldPath(field, index))) {
            return;
          }
          const swappedKey = fieldKey.toString().replace(
            getFieldPath(field, index),
            getFieldPath(field, secondIndex)
          );
          const [meta1, meta2] = [
            formApi.getFieldMeta(fieldKey),
            formApi.getFieldMeta(swappedKey)
          ];
          if (meta1) formApi.setFieldMeta(swappedKey, meta1);
          if (meta2) formApi.setFieldMeta(fieldKey, meta2);
        });
      }
      function handleArrayInsert(field, insertIndex) {
        bumpArrayVersion(field);
        const affectedFields = getAffectedFields(field, insertIndex, "insert");
        shiftMeta(affectedFields, "down");
        affectedFields.forEach((fieldKey) => {
          if (fieldKey.toString().startsWith(getFieldPath(field, insertIndex))) {
            formApi.setFieldMeta(fieldKey, getEmptyFieldMeta());
          }
        });
      }
      function getFieldPath(field, index) {
        return `${field}[${index}]`;
      }
      function getAffectedFields(field, index, mode, secondIndex) {
        const affectedFieldKeys = [getFieldPath(field, index)];
        switch (mode) {
          case "swap":
            affectedFieldKeys.push(getFieldPath(field, secondIndex));
            break;
          case "move": {
            const [startIndex, endIndex] = [
              Math.min(index, secondIndex),
              Math.max(index, secondIndex)
            ];
            for (let i = startIndex; i <= endIndex; i++) {
              affectedFieldKeys.push(getFieldPath(field, i));
            }
            break;
          }
          default: {
            const currentValue = formApi.getFieldValue(field);
            const fieldItems = Array.isArray(currentValue) ? currentValue.length : 0;
            for (let i = index + 1; i < fieldItems; i++) {
              affectedFieldKeys.push(getFieldPath(field, i));
            }
            break;
          }
        }
        return Object.keys(formApi.fieldInfo).filter(
          (fieldKey) => affectedFieldKeys.some((key) => fieldKey.startsWith(key))
        );
      }
      function updateIndex(fieldKey, direction) {
        return fieldKey.replace(/\[(\d+)\]/, (_, num) => {
          const currIndex = parseInt(num, 10);
          const newIndex = direction === "up" ? currIndex + 1 : Math.max(0, currIndex - 1);
          return `[${newIndex}]`;
        });
      }
      function shiftMeta(fields, direction) {
        const sortedFields = direction === "up" ? fields : [...fields].reverse();
        sortedFields.forEach((fieldKey) => {
          const nextFieldKey = updateIndex(fieldKey.toString(), direction);
          const nextFieldMeta = formApi.getFieldMeta(nextFieldKey);
          if (nextFieldMeta) {
            formApi.setFieldMeta(fieldKey, nextFieldMeta);
          } else {
            formApi.setFieldMeta(fieldKey, getEmptyFieldMeta());
          }
        });
      }
      const getEmptyFieldMeta = () => defaultFieldMeta;
      return {
        bumpArrayVersion,
        handleArrayMove,
        handleArrayRemove,
        handleArraySwap,
        handleArrayInsert
      };
    }

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/FormApi.js
    function getDefaultFormState(defaultState) {
      return {
        values: defaultState.values ?? {},
        errorMap: defaultState.errorMap ?? {},
        fieldMetaBase: defaultState.fieldMetaBase ?? {},
        formGroupStateBase: defaultState.formGroupStateBase ?? {},
        isSubmitted: defaultState.isSubmitted ?? false,
        isSubmitting: defaultState.isSubmitting ?? false,
        isValidating: defaultState.isValidating ?? false,
        submissionAttempts: defaultState.submissionAttempts ?? 0,
        isSubmitSuccessful: defaultState.isSubmitSuccessful ?? false,
        validationMetaMap: defaultState.validationMetaMap ?? {
          onChange: void 0,
          onBlur: void 0,
          onSubmit: void 0,
          onMount: void 0,
          onServer: void 0,
          onDynamic: void 0
        }
      };
    }
    var FormApi = class {
      /**
       * Constructs a new `FormApi` instance with the given form options.
       */
      constructor(opts) {
        this.options = {};
        this.fieldInfo = {};
        this.formGroupApis = /* @__PURE__ */ new Set();
        this.mount = () => {
          const cleanupDevtoolBroadcast = this.store.subscribe(() => {
            throttleFormState(this);
          });
          const cleanupFormStateListener = formEventClient.on(
            "request-form-state",
            (e) => {
              if (e.payload.id === this._formId) {
                formEventClient.emit("form-api", {
                  id: this._formId,
                  state: this.store.state,
                  options: this.options
                });
              }
            }
          );
          const cleanupFormResetListener = formEventClient.on(
            "request-form-reset",
            (e) => {
              if (e.payload.id === this._formId) {
                this.reset();
              }
            }
          );
          const cleanupFormForceSubmitListener = formEventClient.on(
            "request-form-force-submit",
            (e) => {
              if (e.payload.id === this._formId) {
                this._devtoolsSubmissionOverride = true;
                this.handleSubmit();
                this._devtoolsSubmissionOverride = false;
              }
            }
          );
          const cleanup = () => {
            cleanupFormForceSubmitListener();
            cleanupFormResetListener();
            cleanupFormStateListener();
            cleanupDevtoolBroadcast.unsubscribe();
            formEventClient.emit("form-unmounted", {
              id: this._formId
            });
          };
          this.options.listeners?.onMount?.({ formApi: this });
          const { onMount } = this.options.validators || {};
          formEventClient.emit("form-api", {
            id: this._formId,
            state: this.store.state,
            options: this.options
          });
          if (!onMount) return cleanup;
          this.validateSync("mount");
          return cleanup;
        };
        this.update = (options) => {
          if (!options) return;
          const oldOptions = this.options;
          this.options = options;
          const shouldUpdateValues = options.defaultValues && !evaluate(options.defaultValues, oldOptions.defaultValues) && !this.state.isTouched;
          const shouldUpdateState = !evaluate(options.defaultState, oldOptions.defaultState) && !this.state.isTouched;
          if (!shouldUpdateValues && !shouldUpdateState) return;
          batch(() => {
            this.baseStore.setState(
              () => getDefaultFormState(
                Object.assign(
                  {},
                  this.state,
                  shouldUpdateState ? options.defaultState : {},
                  shouldUpdateValues ? {
                    values: options.defaultValues
                  } : {}
                )
              )
            );
          });
          if (shouldUpdateValues) {
            const helper = metaHelper(this);
            for (const fieldKey of Object.keys(
              this.fieldInfo
            )) {
              if (Array.isArray(this.getFieldValue(fieldKey))) {
                helper.bumpArrayVersion(fieldKey);
              }
            }
          }
          formEventClient.emit("form-api", {
            id: this._formId,
            state: this.store.state,
            options: this.options
          });
        };
        this.reset = (values, opts2) => {
          const { fieldMeta: currentFieldMeta } = this.state;
          const fieldMetaBase = this.resetFieldMeta(currentFieldMeta);
          if (values && !opts2?.keepDefaultValues) {
            this.options = {
              ...this.options,
              defaultValues: values
            };
          }
          this.baseStore.setState(() => {
            let nextValues = values ?? this.options.defaultValues ?? this.options.defaultState?.values;
            if (!values) {
              Object.values(this.fieldInfo).forEach(
                (fieldInfo) => {
                  if (fieldInfo.instance && fieldInfo.instance.options.defaultValue !== void 0) {
                    nextValues = setBy(
                      nextValues,
                      fieldInfo.instance.name,
                      fieldInfo.instance.options.defaultValue
                    );
                  }
                }
              );
            }
            return getDefaultFormState({
              ...this.options.defaultState,
              values: nextValues,
              fieldMetaBase
            });
          });
        };
        this.validateAllFields = async (cause) => {
          const fieldValidationPromises = [];
          batch(() => {
            void Object.values(this.fieldInfo).forEach(
              (field) => {
                if (!field.instance) return;
                const fieldInstance = field.instance;
                fieldValidationPromises.push(
                  // Remember, `validate` is either a sync operation or a promise
                  Promise.resolve().then(
                    () => fieldInstance.validate(cause, {
                      skipFormValidation: true,
                      skipGroupValidation: true
                    })
                  )
                );
                if (!field.instance.store.state.meta.isTouched) {
                  field.instance.setMeta((prev) => ({ ...prev, isTouched: true }));
                }
              }
            );
          });
          const fieldErrorMapMap = await Promise.all(fieldValidationPromises);
          return fieldErrorMapMap.flat();
        };
        this.validateArrayFieldsStartingFrom = async (field, index, cause) => {
          const currentValue = this.getFieldValue(field);
          const lastIndex = Array.isArray(currentValue) ? Math.max(currentValue.length - 1, 0) : null;
          const fieldKeysToValidate = [`${field}[${index}]`];
          for (let i = index + 1; i <= (lastIndex ?? 0); i++) {
            fieldKeysToValidate.push(`${field}[${i}]`);
          }
          const fieldsToValidate = Object.keys(this.fieldInfo).filter(
            (fieldKey) => fieldKeysToValidate.some((key) => fieldKey.startsWith(key))
          );
          const fieldValidationPromises = [];
          batch(() => {
            fieldsToValidate.forEach((nestedField) => {
              fieldValidationPromises.push(
                Promise.resolve().then(() => this.validateField(nestedField, cause))
              );
            });
          });
          const fieldErrorMapMap = await Promise.all(fieldValidationPromises);
          return fieldErrorMapMap.flat();
        };
        this.validateField = (field, cause) => {
          const fieldInstance = this.fieldInfo[field]?.instance;
          if (!fieldInstance) {
            const { hasErrored } = this.validateSync(cause);
            if (hasErrored && !this.options.asyncAlways) {
              return this.getFieldMeta(field)?.errors ?? [];
            }
            return this.validateAsync(cause).then(() => {
              return this.getFieldMeta(field)?.errors ?? [];
            });
          }
          if (!fieldInstance.store.state.meta.isTouched) {
            fieldInstance.setMeta((prev) => ({ ...prev, isTouched: true }));
          }
          return fieldInstance.validate(cause);
        };
        this.validateSync = (cause, validateOpts) => {
          const validates = getSyncValidatorArray(cause, {
            ...this.options,
            form: this,
            group: validateOpts?.group,
            validationLogic: this.options.validationLogic || defaultValidationLogic
          });
          let hasErrored = false;
          const currentValidationErrorMap = {};
          batch(() => {
            for (const validateObj of validates) {
              if (!validateObj.validate) continue;
              const rawError = this.runValidator({
                validate: validateObj.validate,
                value: {
                  value: this.state.values,
                  formApi: this,
                  validationSource: "form"
                },
                type: "validate"
              });
              const { formError, fieldErrors } = normalizeError(rawError);
              const errorMapKey = getErrorMapKey(validateObj.cause);
              let allFieldsToProcess = /* @__PURE__ */ new Set([
                ...Object.keys(this.state.fieldMeta),
                ...Object.keys(fieldErrors || {})
              ]);
              if (validateOpts?.filterFieldNames) {
                allFieldsToProcess = new Set(
                  [...allFieldsToProcess].filter(validateOpts.filterFieldNames)
                );
              }
              for (const field of allFieldsToProcess) {
                if (this.baseStore.state.fieldMetaBase[field] === void 0 && !fieldErrors?.[field]) {
                  continue;
                }
                const fieldMeta = this.getFieldMeta(field) ?? defaultFieldMeta;
                const {
                  errorMap: currentErrorMap,
                  errorSourceMap: currentErrorMapSource
                } = fieldMeta;
                const newFormValidatorError = fieldErrors?.[field];
                const { newErrorValue, newSource } = determineFormLevelErrorSourceAndValue({
                  newFormValidatorError,
                  isPreviousErrorFromFormValidator: (
                    // These conditional checks are required, otherwise we get runtime errors.
                    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                    currentErrorMapSource?.[errorMapKey] === "form"
                  ),
                  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                  previousErrorValue: currentErrorMap?.[errorMapKey]
                });
                if (newSource === "form") {
                  currentValidationErrorMap[field] = {
                    ...currentValidationErrorMap[field],
                    [errorMapKey]: newFormValidatorError
                  };
                }
                if (currentErrorMap?.[errorMapKey] !== newErrorValue) {
                  this.setFieldMeta(field, (prev = defaultFieldMeta) => ({
                    ...prev,
                    errorMap: {
                      ...prev.errorMap,
                      [errorMapKey]: newErrorValue
                    },
                    errorSourceMap: {
                      ...prev.errorSourceMap,
                      [errorMapKey]: newSource
                    }
                  }));
                }
              }
              if (!validateOpts?.dontUpdateFormErrorMap) {
                if (this.state.errorMap?.[errorMapKey] !== formError) {
                  this.baseStore.setState((prev) => ({
                    ...prev,
                    errorMap: {
                      ...prev.errorMap,
                      [errorMapKey]: formError
                    }
                  }));
                }
              }
              if (formError || fieldErrors) {
                hasErrored = true;
              }
            }
            if (validateOpts?.dontUpdateFormErrorMap) {
              return;
            }
            const submitErrKey = getErrorMapKey("submit");
            if (
              // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
              this.state.errorMap?.[submitErrKey] && cause !== "submit" && !hasErrored
            ) {
              this.baseStore.setState((prev) => ({
                ...prev,
                errorMap: {
                  ...prev.errorMap,
                  [submitErrKey]: void 0
                }
              }));
            }
            const serverErrKey = getErrorMapKey("server");
            if (
              // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
              this.state.errorMap?.[serverErrKey] && cause !== "server" && !hasErrored
            ) {
              this.baseStore.setState((prev) => ({
                ...prev,
                errorMap: {
                  ...prev.errorMap,
                  [serverErrKey]: void 0
                }
              }));
            }
          });
          return { hasErrored, fieldsErrorMap: currentValidationErrorMap };
        };
        this.validateAsync = async (cause, validateOpts) => {
          const validates = getAsyncValidatorArray(cause, {
            ...this.options,
            form: this,
            group: validateOpts?.group,
            validationLogic: this.options.validationLogic || defaultValidationLogic
          });
          if (!this.state.isFormValidating) {
            this.baseStore.setState((prev) => ({ ...prev, isFormValidating: true }));
          }
          const promises = [];
          let fieldErrorsFromFormValidators;
          for (const validateObj of validates) {
            if (!validateObj.validate) continue;
            const key = getErrorMapKey(validateObj.cause);
            const fieldValidatorMeta = this.state.validationMetaMap[key];
            fieldValidatorMeta?.lastAbortController.abort();
            const controller = new AbortController();
            this.state.validationMetaMap[key] = {
              lastAbortController: controller
            };
            promises.push(
              new Promise(async (resolve) => {
                let rawError;
                try {
                  rawError = await new Promise((rawResolve, rawReject) => {
                    setTimeout(async () => {
                      if (controller.signal.aborted) return rawResolve(void 0);
                      try {
                        rawResolve(
                          await this.runValidator({
                            validate: validateObj.validate,
                            value: {
                              value: this.state.values,
                              formApi: this,
                              validationSource: "form",
                              signal: controller.signal
                            },
                            type: "validateAsync"
                          })
                        );
                      } catch (e) {
                        rawReject(e);
                      }
                    }, validateObj.debounceMs);
                  });
                } catch (e) {
                  rawError = e;
                }
                const { formError, fieldErrors: fieldErrorsFromNormalizeError } = normalizeError(rawError);
                if (fieldErrorsFromNormalizeError) {
                  fieldErrorsFromFormValidators = fieldErrorsFromFormValidators ? {
                    ...fieldErrorsFromFormValidators,
                    ...fieldErrorsFromNormalizeError
                  } : fieldErrorsFromNormalizeError;
                }
                const errorMapKey = getErrorMapKey(validateObj.cause);
                const allFieldsToProcess = /* @__PURE__ */ new Set([
                  ...Object.keys(this.state.fieldMeta),
                  ...Object.keys(fieldErrorsFromFormValidators || {})
                ]);
                let fields = Array.from(allFieldsToProcess);
                if (validateOpts?.filterFieldNames) {
                  fields = fields.filter(validateOpts.filterFieldNames);
                }
                for (const field of fields) {
                  if (this.baseStore.state.fieldMetaBase[field] === void 0 && !fieldErrorsFromFormValidators?.[field]) {
                    continue;
                  }
                  const fieldMeta = this.getFieldMeta(field) ?? defaultFieldMeta;
                  const {
                    errorMap: currentErrorMap,
                    errorSourceMap: currentErrorMapSource
                  } = fieldMeta;
                  const newFormValidatorError = fieldErrorsFromFormValidators?.[field];
                  const { newErrorValue, newSource } = determineFormLevelErrorSourceAndValue({
                    newFormValidatorError,
                    isPreviousErrorFromFormValidator: (
                      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                      currentErrorMapSource?.[errorMapKey] === "form"
                    ),
                    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                    previousErrorValue: currentErrorMap?.[errorMapKey]
                  });
                  if (currentErrorMap?.[errorMapKey] !== newErrorValue) {
                    this.setFieldMeta(field, (prev = defaultFieldMeta) => ({
                      ...prev,
                      errorMap: {
                        ...prev.errorMap,
                        [errorMapKey]: newErrorValue
                      },
                      errorSourceMap: {
                        ...prev.errorSourceMap,
                        [errorMapKey]: newSource
                      }
                    }));
                  }
                }
                if (!validateOpts?.dontUpdateFormErrorMap) {
                  this.baseStore.setState((prev) => ({
                    ...prev,
                    errorMap: {
                      ...prev.errorMap,
                      [errorMapKey]: formError
                    }
                  }));
                }
                resolve(
                  fieldErrorsFromFormValidators ? { fieldErrors: fieldErrorsFromFormValidators, errorMapKey } : void 0
                );
              })
            );
          }
          let results = [];
          const fieldsErrorMap = {};
          if (promises.length) {
            results = await Promise.all(promises);
            for (const fieldValidationResult of results) {
              if (fieldValidationResult?.fieldErrors) {
                const { errorMapKey } = fieldValidationResult;
                for (const [field, fieldError] of Object.entries(
                  fieldValidationResult.fieldErrors
                )) {
                  const oldErrorMap = fieldsErrorMap[field] || {};
                  const newErrorMap = {
                    ...oldErrorMap,
                    [errorMapKey]: fieldError
                  };
                  fieldsErrorMap[field] = newErrorMap;
                }
              }
            }
          }
          this.baseStore.setState((prev) => ({
            ...prev,
            isFormValidating: false
          }));
          return fieldsErrorMap;
        };
        this.validate = (cause, validateOpts) => {
          const { hasErrored, fieldsErrorMap } = this.validateSync(
            cause,
            validateOpts
          );
          if (hasErrored && !this.options.asyncAlways) {
            return fieldsErrorMap;
          }
          return this.validateAsync(cause, validateOpts);
        };
        this._handleSubmit = async (submitMeta) => {
          this.baseStore.setState((old) => ({
            ...old,
            // Submission attempts mark the form as not submitted
            isSubmitted: false,
            // Count submission attempts
            submissionAttempts: old.submissionAttempts + 1,
            isSubmitSuccessful: false
            // Reset isSubmitSuccessful at the start of submission
          }));
          batch(() => {
            void Object.values(this.fieldInfo).forEach(
              (field) => {
                if (!field.instance) return;
                if (!field.instance.store.state.meta.isTouched) {
                  field.instance.setMeta((prev) => ({ ...prev, isTouched: true }));
                }
              }
            );
          });
          const submitMetaArg = submitMeta ?? this.options.onSubmitMeta;
          if (!this.state.canSubmit && !this._devtoolsSubmissionOverride) {
            if (this.baseStore.state.submissionAttempts <= 1) {
              this.options.onSubmitInvalid?.({
                value: this.state.values,
                formApi: this,
                meta: submitMetaArg
              });
              return;
            }
          }
          this.baseStore.setState((d) => ({ ...d, isSubmitting: true }));
          const done = () => {
            this.baseStore.setState((prev) => ({ ...prev, isSubmitting: false }));
          };
          await this.validateAllFields("submit");
          if (!this.state.isFieldsValid) {
            done();
            this.options.onSubmitInvalid?.({
              value: this.state.values,
              formApi: this,
              meta: submitMetaArg
            });
            formEventClient.emit("form-submission", {
              id: this._formId,
              submissionAttempt: this.state.submissionAttempts,
              successful: false,
              stage: "validateAllFields",
              errors: Object.values(this.state.fieldMeta).map((meta) => meta.errors).flat()
            });
            return;
          }
          await this.validate("submit");
          if (!this.state.isValid) {
            done();
            this.options.onSubmitInvalid?.({
              value: this.state.values,
              formApi: this,
              meta: submitMetaArg
            });
            formEventClient.emit("form-submission", {
              id: this._formId,
              submissionAttempt: this.state.submissionAttempts,
              successful: false,
              stage: "validate",
              errors: this.state.errors
            });
            return;
          }
          batch(() => {
            void Object.values(this.fieldInfo).forEach(
              (field) => {
                field.instance?.triggerOnSubmitListener();
              }
            );
          });
          this.options.listeners?.onSubmit?.({ formApi: this, meta: submitMetaArg });
          try {
            await this.options.onSubmit?.({
              value: this.state.values,
              formApi: this,
              meta: submitMetaArg
            });
            batch(() => {
              this.baseStore.setState((prev) => ({
                ...prev,
                isSubmitted: true,
                isSubmitSuccessful: true
                // Set isSubmitSuccessful to true on successful submission
              }));
              formEventClient.emit("form-submission", {
                id: this._formId,
                submissionAttempt: this.state.submissionAttempts,
                successful: true
              });
              done();
            });
          } catch (err) {
            this.baseStore.setState((prev) => ({
              ...prev,
              isSubmitSuccessful: false
              // Ensure isSubmitSuccessful is false if an error occurs
            }));
            formEventClient.emit("form-submission", {
              id: this._formId,
              submissionAttempt: this.state.submissionAttempts,
              successful: false,
              stage: "inflight",
              onError: err
            });
            done();
            throw err;
          }
        };
        this.getFieldValue = (field) => getBy(this.state.values, field);
        this.getFieldMeta = (field) => {
          return this.state.fieldMeta[field];
        };
        this.getFormGroupMeta = (name) => {
          return this.formGroupMetaDerived.state[name];
        };
        this.getFieldInfo = (field) => {
          return this.fieldInfo[field] ||= {
            instance: null,
            validationMetaMap: {
              onChange: void 0,
              onBlur: void 0,
              onSubmit: void 0,
              onMount: void 0,
              onServer: void 0,
              onDynamic: void 0
            }
          };
        };
        this.setFieldMeta = (field, updater) => {
          this.baseStore.setState((prev) => {
            return {
              ...prev,
              fieldMetaBase: {
                ...prev.fieldMetaBase,
                [field]: functionalUpdate(
                  updater,
                  prev.fieldMetaBase[field]
                )
              }
            };
          });
        };
        this.resetFieldMeta = (fieldMeta) => {
          return Object.keys(fieldMeta).reduce(
            (acc, key) => {
              const fieldKey = key;
              acc[fieldKey] = defaultFieldMeta;
              return acc;
            },
            {}
          );
        };
        this.setFieldValue = (field, updater, opts2) => {
          const dontUpdateMeta = opts2?.dontUpdateMeta ?? false;
          const dontRunListeners = opts2?.dontRunListeners ?? false;
          const dontValidate = opts2?.dontValidate ?? false;
          batch(() => {
            if (!dontUpdateMeta) {
              this.setFieldMeta(field, (prev) => ({
                ...prev,
                isTouched: true,
                isDirty: true,
                errorMap: {
                  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                  ...prev?.errorMap,
                  onMount: void 0
                }
              }));
            }
            this.baseStore.setState((prev) => {
              return {
                ...prev,
                values: setBy(prev.values, field, updater)
              };
            });
          });
          if (!dontRunListeners) {
            this.getFieldInfo(field).instance?.triggerOnChangeListener();
          }
          if (!dontValidate) {
            this.validateField(field, "change");
          }
        };
        this.deleteField = (field) => {
          const subFieldsToDelete = Object.keys(this.fieldInfo).filter((f) => {
            const fieldStr = field.toString();
            return f.startsWith(`${fieldStr}.`) || f.startsWith(`${fieldStr}[`);
          });
          const fieldsToDelete = [...subFieldsToDelete, field];
          this.baseStore.setState((prev) => {
            const newState = { ...prev };
            fieldsToDelete.forEach((f) => {
              newState.values = deleteBy(newState.values, f);
              delete this.fieldInfo[f];
              delete newState.fieldMetaBase[f];
            });
            return newState;
          });
        };
        this.pushFieldValue = (field, value, options) => {
          this.setFieldValue(
            field,
            (prev) => [...Array.isArray(prev) ? prev : [], value],
            options
          );
          metaHelper(this).bumpArrayVersion(field);
        };
        this.insertFieldValue = async (field, index, value, options) => {
          this.setFieldValue(
            field,
            (prev) => {
              return [
                ...prev.slice(0, index),
                value,
                ...prev.slice(index)
              ];
            },
            mergeOpts(options, { dontValidate: true })
          );
          const dontValidate = options?.dontValidate ?? false;
          if (!dontValidate) {
            await this.validateField(field, "change");
          }
          metaHelper(this).handleArrayInsert(field, index);
          if (!dontValidate) {
            await this.validateArrayFieldsStartingFrom(field, index, "change");
          }
        };
        this.replaceFieldValue = async (field, index, value, options) => {
          this.setFieldValue(
            field,
            (prev) => {
              return prev.map(
                (d, i) => i === index ? value : d
              );
            },
            mergeOpts(options, { dontValidate: true })
          );
          metaHelper(this).bumpArrayVersion(field);
          const dontValidate = options?.dontValidate ?? false;
          if (!dontValidate) {
            await this.validateField(field, "change");
            await this.validateArrayFieldsStartingFrom(field, index, "change");
          }
        };
        this.removeFieldValue = async (field, index, options) => {
          const fieldValue = this.getFieldValue(field);
          const lastIndex = Array.isArray(fieldValue) ? Math.max(fieldValue.length - 1, 0) : null;
          this.setFieldValue(
            field,
            (prev) => {
              return prev.filter(
                (_d, i) => i !== index
              );
            },
            mergeOpts(options, { dontValidate: true })
          );
          metaHelper(this).handleArrayRemove(field, index);
          if (lastIndex !== null) {
            const start = `${field}[${lastIndex}]`;
            this.deleteField(start);
          }
          const dontValidate = options?.dontValidate ?? false;
          if (!dontValidate) {
            await this.validateField(field, "change");
            await this.validateArrayFieldsStartingFrom(field, index, "change");
          }
        };
        this.swapFieldValues = (field, index1, index2, options) => {
          this.setFieldValue(
            field,
            (prev) => {
              const prev1 = prev[index1];
              const prev2 = prev[index2];
              return setBy(setBy(prev, `${index1}`, prev2), `${index2}`, prev1);
            },
            mergeOpts(options, { dontValidate: true })
          );
          metaHelper(this).handleArraySwap(field, index1, index2);
          const dontValidate = options?.dontValidate ?? false;
          if (!dontValidate) {
            this.validateField(field, "change");
            this.validateField(`${field}[${index1}]`, "change");
            this.validateField(`${field}[${index2}]`, "change");
          }
        };
        this.moveFieldValues = (field, index1, index2, options) => {
          this.setFieldValue(
            field,
            (prev) => {
              const next = [...prev];
              next.splice(index2, 0, next.splice(index1, 1)[0]);
              return next;
            },
            mergeOpts(options, { dontValidate: true })
          );
          metaHelper(this).handleArrayMove(field, index1, index2);
          const dontValidate = options?.dontValidate ?? false;
          if (!dontValidate) {
            this.validateField(field, "change");
            this.validateField(`${field}[${index1}]`, "change");
            this.validateField(`${field}[${index2}]`, "change");
          }
        };
        this.clearFieldValues = (field, options) => {
          const fieldValue = this.getFieldValue(field);
          const lastIndex = Array.isArray(fieldValue) ? Math.max(fieldValue.length - 1, 0) : null;
          this.setFieldValue(
            field,
            [],
            mergeOpts(options, { dontValidate: true })
          );
          metaHelper(this).bumpArrayVersion(field);
          if (lastIndex !== null) {
            for (let i = 0; i <= lastIndex; i++) {
              const fieldKey = `${field}[${i}]`;
              this.deleteField(fieldKey);
            }
          }
          const dontValidate = options?.dontValidate ?? false;
          if (!dontValidate) {
            this.validateField(field, "change");
          }
        };
        this.resetField = (field) => {
          this.baseStore.setState((prev) => {
            const fieldDefault = this.getFieldInfo(field).instance?.options.defaultValue;
            const formDefault = getBy(this.options.defaultValues, field);
            const targetValue = fieldDefault ?? formDefault;
            return {
              ...prev,
              fieldMetaBase: {
                ...prev.fieldMetaBase,
                [field]: defaultFieldMeta
              },
              values: targetValue !== void 0 ? setBy(prev.values, field, targetValue) : prev.values
            };
          });
        };
        this.setErrorMap = (errorMap) => {
          batch(() => {
            Object.entries(errorMap).forEach(([key, value]) => {
              const errorMapKey = key;
              if (isGlobalFormValidationError(value)) {
                const { formError, fieldErrors } = normalizeError(value);
                for (const fieldName of Object.keys(
                  this.fieldInfo
                )) {
                  const fieldMeta = this.getFieldMeta(fieldName);
                  if (!fieldMeta) continue;
                  this.setFieldMeta(fieldName, (prev) => ({
                    ...prev,
                    errorMap: {
                      ...prev.errorMap,
                      [errorMapKey]: fieldErrors?.[fieldName]
                    },
                    errorSourceMap: {
                      ...prev.errorSourceMap,
                      [errorMapKey]: "form"
                    }
                  }));
                }
                this.baseStore.setState((prev) => ({
                  ...prev,
                  errorMap: {
                    ...prev.errorMap,
                    [errorMapKey]: formError
                  }
                }));
              } else {
                this.baseStore.setState((prev) => ({
                  ...prev,
                  errorMap: {
                    ...prev.errorMap,
                    [errorMapKey]: value
                  }
                }));
              }
            });
          });
        };
        this.getAllErrors = () => {
          return {
            form: {
              errors: this.state.errors,
              errorMap: this.state.errorMap
            },
            fields: Object.entries(this.state.fieldMeta).reduce(
              (acc, [fieldName, fieldMeta]) => {
                if (Object.keys(fieldMeta).length && fieldMeta.errors.length) {
                  acc[fieldName] = {
                    errors: fieldMeta.errors,
                    errorMap: fieldMeta.errorMap
                  };
                }
                return acc;
              },
              {}
            )
          };
        };
        this.parseValuesWithSchema = (schema) => {
          return standardSchemaValidators.validate(
            { value: this.state.values, validationSource: "form" },
            schema
          );
        };
        this.parseValuesWithSchemaAsync = (schema) => {
          return standardSchemaValidators.validateAsync(
            { value: this.state.values, validationSource: "form" },
            schema
          );
        };
        this.timeoutIds = {
          validations: {},
          listeners: {},
          formListeners: {}
        };
        this._formId = opts?.formId ?? uuid();
        this._devtoolsSubmissionOverride = false;
        let baseStoreVal = getDefaultFormState({
          ...opts?.defaultState,
          values: opts?.defaultValues ?? opts?.defaultState?.values
        });
        if (opts?.transform) {
          baseStoreVal = opts.transform({ state: baseStoreVal }).state;
          for (const errKey of Object.keys(baseStoreVal.errorMap)) {
            const errKeyMap = baseStoreVal.errorMap[errKey];
            if (errKeyMap === void 0 || !isGlobalFormValidationError(errKeyMap)) {
              continue;
            }
            for (const fieldName of Object.keys(errKeyMap.fields)) {
              const fieldErr = errKeyMap.fields[fieldName];
              if (fieldErr === void 0) {
                continue;
              }
              const existingFieldMeta = baseStoreVal.fieldMetaBase[fieldName];
              baseStoreVal.fieldMetaBase[fieldName] = {
                isTouched: false,
                isValidating: false,
                isBlurred: false,
                isDirty: false,
                _arrayVersion: 0,
                _pendingValidationsCount: 0,
                ...existingFieldMeta ?? {},
                errorSourceMap: {
                  ...existingFieldMeta?.["errorSourceMap"] ?? {},
                  onChange: "form"
                },
                errorMap: {
                  ...existingFieldMeta?.["errorMap"] ?? {},
                  [errKey]: fieldErr
                }
              };
            }
          }
        }
        this.baseStore = createStore(baseStoreVal);
        let prevBaseStore = void 0;
        this.fieldMetaDerived = createStore(
          (prevVal) => {
            const currBaseStore = this.baseStore.get();
            let originalMetaCount = 0;
            const fieldMeta = {};
            for (const fieldName of Object.keys(
              currBaseStore.fieldMetaBase
            )) {
              const currBaseMeta = currBaseStore.fieldMetaBase[fieldName];
              const prevBaseMeta = prevBaseStore?.fieldMetaBase[fieldName];
              const prevFieldInfo = prevVal?.[fieldName];
              const curFieldVal = getBy(currBaseStore.values, fieldName);
              let fieldErrors = prevFieldInfo?.errors;
              if (!prevBaseMeta || currBaseMeta.errorMap !== prevBaseMeta.errorMap) {
                fieldErrors = Object.values(currBaseMeta.errorMap ?? {}).filter(
                  (val) => val !== void 0
                );
                const fieldInstance = this.getFieldInfo(fieldName)?.instance;
                if (!fieldInstance || !fieldInstance.options.disableErrorFlat) {
                  fieldErrors = fieldErrors.flat(1);
                }
              }
              const isFieldValid = !isNonEmptyArray(fieldErrors);
              const isFieldPristine = !currBaseMeta.isDirty;
              const isDefaultValue = evaluate(
                curFieldVal,
                // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                this.getFieldInfo(fieldName)?.instance?.options.defaultValue ?? getBy(this.options.defaultValues, fieldName)
              );
              if (prevFieldInfo && prevFieldInfo.isPristine === isFieldPristine && prevFieldInfo.isValid === isFieldValid && prevFieldInfo.isDefaultValue === isDefaultValue && prevFieldInfo.errors === fieldErrors && currBaseMeta === prevBaseMeta) {
                fieldMeta[fieldName] = prevFieldInfo;
                originalMetaCount++;
                continue;
              }
              fieldMeta[fieldName] = {
                ...currBaseMeta,
                errors: fieldErrors ?? [],
                isPristine: isFieldPristine,
                isValid: isFieldValid,
                isDefaultValue
              };
            }
            if (!Object.keys(currBaseStore.fieldMetaBase).length) return fieldMeta;
            if (prevVal && originalMetaCount === Object.keys(currBaseStore.fieldMetaBase).length) {
              return prevVal;
            }
            prevBaseStore = this.baseStore.get();
            return fieldMeta;
          }
        );
        this.formGroupMetaDerived = createStore(
          (prevVal) => {
            const currBaseStore = this.baseStore.get();
            const currFieldMeta = this.fieldMetaDerived.get();
            const result = {};
            for (const group of this.formGroupApis) {
              const groupName = group.name;
              const lifecycle = currBaseStore.formGroupStateBase[groupName] ?? {
                isSubmitted: false,
                isSubmitting: false,
                isValidating: false,
                submissionAttempts: 0,
                isSubmitSuccessful: false
              };
              const ownFieldMeta = currFieldMeta[groupName];
              let isFieldsValidating = false;
              let isFieldsValid = true;
              let aggIsTouched = false;
              let aggIsBlurred = false;
              let aggIsDefaultValue = true;
              let aggIsDirty = false;
              for (const fieldName in currFieldMeta) {
                if (fieldName === groupName) continue;
                if (!isFieldInGroup(groupName, fieldName)) continue;
                const m = currFieldMeta[fieldName];
                if (!m) continue;
                if (m.isValidating) isFieldsValidating = true;
                if (!m.isValid) isFieldsValid = false;
                if (m.isTouched) aggIsTouched = true;
                if (m.isBlurred) aggIsBlurred = true;
                if (!m.isDefaultValue) aggIsDefaultValue = false;
                if (m.isDirty) aggIsDirty = true;
              }
              const isPristine = !aggIsDirty;
              const isValidating = !!isFieldsValidating || lifecycle.isValidating;
              const errorMap = ownFieldMeta?.errorMap ?? {};
              const errorSourceMap = ownFieldMeta?.errorSourceMap ?? {};
              const hasOnMountError = Boolean(
                errorMap.onMount || Object.entries(currFieldMeta).some(
                  ([fieldName, field]) => field && fieldName !== groupName && isFieldInGroup(groupName, fieldName) && field.errorMap.onMount
                )
              );
              const prevGroupMeta = prevVal?.[groupName];
              let errors = prevGroupMeta?.errors ?? [];
              if (!prevGroupMeta || prevGroupMeta.__srcErrorMap !== errorMap) {
                errors = Object.values(errorMap).reduce((acc, curr) => {
                  if (curr === void 0) return acc;
                  if (curr && typeof curr === "object" && "fields" in curr) {
                    const groupErr = curr.group;
                    if (groupErr !== void 0) acc.push(groupErr);
                    return acc;
                  }
                  acc.push(curr);
                  return acc;
                }, []);
              }
              const isGroupValid = errors.length === 0;
              const isValid = isFieldsValid && isGroupValid;
              const submitInvalid = group.options.canSubmitWhenInvalid ?? false;
              const canSubmit = lifecycle.submissionAttempts === 0 && !aggIsTouched && !hasOnMountError || !isValidating && !lifecycle.isSubmitting && isValid || submitInvalid;
              if (prevGroupMeta && prevGroupMeta.errorMap === errorMap && prevGroupMeta.errorSourceMap === errorSourceMap && prevGroupMeta.errors === errors && prevGroupMeta.isFieldsValidating === isFieldsValidating && prevGroupMeta.isFieldsValid === isFieldsValid && prevGroupMeta.isGroupValid === isGroupValid && prevGroupMeta.isValid === isValid && prevGroupMeta.canSubmit === canSubmit && prevGroupMeta.isTouched === aggIsTouched && prevGroupMeta.isBlurred === aggIsBlurred && prevGroupMeta.isPristine === isPristine && prevGroupMeta.isDefaultValue === aggIsDefaultValue && prevGroupMeta.isDirty === aggIsDirty && prevGroupMeta.isValidating === isValidating && prevGroupMeta.isSubmitting === lifecycle.isSubmitting && prevGroupMeta.isSubmitted === lifecycle.isSubmitted && prevGroupMeta.submissionAttempts === lifecycle.submissionAttempts && prevGroupMeta.isSubmitSuccessful === lifecycle.isSubmitSuccessful) {
                result[groupName] = prevGroupMeta;
                continue;
              }
              const meta = {
                // Submission lifecycle (spread first; `isValidating` below
                // intentionally overrides `lifecycle.isValidating` with the
                // OR of group-level + descendant-field validating).
                ...lifecycle,
                // Field-meta-base fields (so `setMeta` updates can roundtrip
                // through `state.meta`).
                errorMap,
                errorSourceMap,
                _arrayVersion: ownFieldMeta?._arrayVersion ?? 0,
                // Aggregated descendant booleans (override field-level meaning
                // for groups — a group's "field" itself never receives input).
                isTouched: aggIsTouched,
                isBlurred: aggIsBlurred,
                isDirty: aggIsDirty,
                isPristine,
                isDefaultValue: aggIsDefaultValue,
                // Aggregated validity
                isValid,
                errors,
                isValidating,
                // Group-only flags
                isFieldsValidating,
                isFieldsValid,
                isGroupValid,
                canSubmit
              };
              Object.defineProperty(meta, "__srcErrorMap", {
                value: errorMap,
                enumerable: false,
                configurable: true
              });
              result[groupName] = meta;
            }
            return result;
          }
        );
        let prevBaseStoreForStore = void 0;
        this.store = createStore((prevVal) => {
          const currBaseStore = this.baseStore.get();
          const currFieldMeta = this.fieldMetaDerived.get();
          const fieldMetaValues = Object.values(currFieldMeta).filter(
            Boolean
          );
          const isFieldsValidating = fieldMetaValues.some(
            (field) => field.isValidating
          );
          const isFieldsValid = fieldMetaValues.every((field) => field.isValid);
          const isTouched = fieldMetaValues.some((field) => field.isTouched);
          const isBlurred = fieldMetaValues.some((field) => field.isBlurred);
          const isDefaultValue = fieldMetaValues.every(
            (field) => field.isDefaultValue
          );
          const shouldInvalidateOnMount = (
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            isTouched && currBaseStore.errorMap?.onMount
          );
          const isDirty = fieldMetaValues.some((field) => field.isDirty);
          const isPristine = !isDirty;
          const hasOnMountError = Boolean(
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            currBaseStore.errorMap?.onMount || // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            fieldMetaValues.some((f) => f?.errorMap?.onMount)
          );
          const isValidating = !!isFieldsValidating;
          let errors = prevVal?.errors ?? [];
          if (!prevBaseStoreForStore || currBaseStore.errorMap !== prevBaseStoreForStore.errorMap) {
            errors = Object.values(currBaseStore.errorMap).reduce((prev, curr) => {
              if (curr === void 0) return prev;
              if (curr && isGlobalFormValidationError(curr)) {
                prev.push(curr.form);
                return prev;
              }
              prev.push(curr);
              return prev;
            }, []);
          }
          const isFormValid = errors.length === 0;
          const isValid = isFieldsValid && isFormValid;
          const submitInvalid = this.options.canSubmitWhenInvalid ?? false;
          const canSubmit = currBaseStore.submissionAttempts === 0 && !isTouched && !hasOnMountError || !isValidating && !currBaseStore.isSubmitting && isValid || submitInvalid;
          let errorMap = currBaseStore.errorMap;
          if (shouldInvalidateOnMount) {
            errors = errors.filter((err) => err !== currBaseStore.errorMap.onMount);
            errorMap = Object.assign(errorMap, { onMount: void 0 });
          }
          if (prevVal && prevBaseStoreForStore && prevVal.errorMap === errorMap && prevVal.fieldMeta === this.fieldMetaDerived.state && prevVal.errors === errors && prevVal.isFieldsValidating === isFieldsValidating && prevVal.isFieldsValid === isFieldsValid && prevVal.isFormValid === isFormValid && prevVal.isValid === isValid && prevVal.canSubmit === canSubmit && prevVal.isTouched === isTouched && prevVal.isBlurred === isBlurred && prevVal.isPristine === isPristine && prevVal.isDefaultValue === isDefaultValue && prevVal.isDirty === isDirty && evaluate(prevBaseStoreForStore, currBaseStore)) {
            return prevVal;
          }
          const state = {
            ...currBaseStore,
            errorMap,
            fieldMeta: this.fieldMetaDerived.state,
            errors,
            isFieldsValidating,
            isFieldsValid,
            isFormValid,
            isValid,
            canSubmit,
            isTouched,
            isBlurred,
            isPristine,
            isDefaultValue,
            isDirty
          };
          prevBaseStoreForStore = this.baseStore.get();
          return state;
        });
        this.handleSubmit = this.handleSubmit.bind(this);
        this.update(opts || {});
      }
      get state() {
        return this.store.state;
      }
      get formId() {
        return this._formId;
      }
      /**
       * @private
       */
      runValidator(props) {
        if (isStandardSchemaValidator(props.validate)) {
          return standardSchemaValidators[props.type](
            props.value,
            props.validate
          );
        }
        return props.validate(props.value);
      }
      handleSubmit(submitMeta) {
        return this._handleSubmit(submitMeta);
      }
    };
    function normalizeError(rawError) {
      if (rawError) {
        if (isGlobalFormValidationError(rawError)) {
          const formError = normalizeError(rawError.form).formError;
          const fieldErrors = rawError.fields;
          return { formError, fieldErrors };
        }
        return { formError: rawError };
      }
      return { formError: void 0 };
    }
    function getErrorMapKey(cause) {
      switch (cause) {
        case "submit":
          return "onSubmit";
        case "blur":
          return "onBlur";
        case "mount":
          return "onMount";
        case "server":
          return "onServer";
        case "dynamic":
          return "onDynamic";
        case "change":
        default:
          return "onChange";
      }
    }

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/FieldApi.js
    var FieldApi = class _FieldApi {
      /**
       * Initializes a new `FieldApi` instance.
       */
      constructor(opts) {
        this.options = {};
        this.mount = () => {
          if (this.options.defaultValue !== void 0 && !this.getMeta().isTouched) {
            this.form.setFieldValue(this.name, this.options.defaultValue, {
              dontUpdateMeta: true
            });
          }
          const info = this.getInfo();
          info.instance = this;
          this.update(this.options);
          const { onMount } = this.options.validators || {};
          if (onMount) {
            const error = this.runValidator({
              validate: onMount,
              value: {
                value: this.state.value,
                fieldApi: this,
                validationSource: "field"
              },
              type: "validate"
            });
            if (error) {
              this.setMeta(
                (prev) => ({
                  ...prev,
                  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                  errorMap: { ...prev?.errorMap, onMount: error },
                  errorSourceMap: {
                    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                    ...prev?.errorSourceMap,
                    onMount: "field"
                  }
                })
              );
            }
          }
          this.options.listeners?.onMount?.({
            value: this.state.value,
            fieldApi: this
          });
          return () => {
            for (const [key, timeout] of Object.entries(
              this.timeoutIds.validations
            )) {
              if (timeout) {
                clearTimeout(timeout);
                this.timeoutIds.validations[key] = null;
              }
            }
            for (const [key, timeout] of Object.entries(this.timeoutIds.listeners)) {
              if (timeout) {
                clearTimeout(timeout);
                this.timeoutIds.listeners[key] = null;
              }
            }
            for (const [key, timeout] of Object.entries(
              this.timeoutIds.formListeners
            )) {
              if (timeout) {
                clearTimeout(timeout);
                this.timeoutIds.formListeners[key] = null;
              }
            }
            const fieldInfo = this.form.fieldInfo[this.name];
            if (!fieldInfo) return;
            if (fieldInfo.instance !== this) return;
            for (const [key, validationMeta] of Object.entries(
              fieldInfo.validationMetaMap
            )) {
              validationMeta?.lastAbortController.abort();
              fieldInfo.validationMetaMap[key] = void 0;
            }
            this.form.baseStore.setState((prev) => ({
              // Preserve interaction flags so field-level defaultValue does not
              // reseed user-entered values on remount.
              ...prev,
              fieldMetaBase: {
                ...prev.fieldMetaBase,
                [this.name]: {
                  ...defaultFieldMeta,
                  isTouched: prev.fieldMetaBase[this.name]?.isTouched ?? defaultFieldMeta.isTouched,
                  isBlurred: prev.fieldMetaBase[this.name]?.isBlurred ?? defaultFieldMeta.isBlurred,
                  isDirty: prev.fieldMetaBase[this.name]?.isDirty ?? defaultFieldMeta.isDirty
                }
              }
            }));
            fieldInfo.instance = null;
            this.options.listeners?.onUnmount?.({
              value: this.state.value,
              fieldApi: this
            });
            this.form.options.listeners?.onFieldUnmount?.({
              formApi: this.form,
              fieldApi: this
            });
          };
        };
        this.update = (opts2) => {
          this.options = opts2;
          this.name = opts2.name;
          if (!this.state.meta.isTouched && this.options.defaultValue !== void 0) {
            const formField = this.form.getFieldValue(this.name);
            if (!evaluate(formField, opts2.defaultValue)) {
              this.form.setFieldValue(this.name, opts2.defaultValue, {
                dontUpdateMeta: true,
                dontValidate: true,
                dontRunListeners: true
              });
            }
          }
          if (!this.form.getFieldMeta(this.name)) {
            this.form.setFieldMeta(this.name, this.state.meta);
          }
        };
        this.getValue = () => {
          return this.form.getFieldValue(this.name);
        };
        this.setValue = (updater, options) => {
          this.form.setFieldValue(
            this.name,
            updater,
            mergeOpts(options, { dontRunListeners: true, dontValidate: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
          if (!options?.dontValidate) {
            this.validate("change");
          }
        };
        this.getMeta = () => this.store.state.meta;
        this.setMeta = (updater) => this.form.setFieldMeta(this.name, updater);
        this.getInfo = () => this.form.getFieldInfo(this.name);
        this.pushValue = (value, options) => {
          this.form.pushFieldValue(
            this.name,
            value,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.insertValue = (index, value, options) => {
          this.form.insertFieldValue(
            this.name,
            index,
            value,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.replaceValue = (index, value, options) => {
          this.form.replaceFieldValue(
            this.name,
            index,
            value,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.removeValue = (index, options) => {
          this.form.removeFieldValue(
            this.name,
            index,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.swapValues = (aIndex, bIndex, options) => {
          this.form.swapFieldValues(
            this.name,
            aIndex,
            bIndex,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.moveValue = (aIndex, bIndex, options) => {
          this.form.moveFieldValues(
            this.name,
            aIndex,
            bIndex,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.clearValues = (options) => {
          this.form.clearFieldValues(
            this.name,
            mergeOpts(options, { dontRunListeners: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
        };
        this.getLinkedFields = (cause) => {
          const fields = Object.values(this.form.fieldInfo);
          const linkedFields = [];
          for (const field of fields) {
            if (!field.instance) continue;
            if (!(field.instance instanceof _FieldApi)) {
              continue;
            }
            const { onChangeListenTo, onBlurListenTo } = field.instance.options.validators || {};
            if (cause === "change" && onChangeListenTo?.includes(this.name)) {
              linkedFields.push(field.instance);
            }
            if (cause === "blur" && onBlurListenTo?.includes(this.name)) {
              linkedFields.push(field.instance);
            }
          }
          return linkedFields;
        };
        this.validateSync = (cause, errorFromForm) => {
          const validates = getSyncValidatorArray(cause, {
            ...this.options,
            form: this.form,
            fieldName: this.name,
            validationLogic: this.form.options.validationLogic || defaultValidationLogic
          });
          const linkedFields = this.getLinkedFields(cause);
          const linkedFieldValidates = linkedFields.reduce(
            (acc, field) => {
              const fieldValidates = getSyncValidatorArray(cause, {
                ...field.options,
                form: field.form,
                fieldName: field.name,
                validationLogic: field.form.options.validationLogic || defaultValidationLogic
              });
              fieldValidates.forEach((validate) => {
                validate.field = field;
              });
              return acc.concat(fieldValidates);
            },
            []
          );
          let hasErrored = false;
          batch(() => {
            const validateFieldFn = (field, validateObj) => {
              const errorMapKey = getErrorMapKey2(validateObj.cause);
              const fieldLevelError = validateObj.validate ? normalizeError2(
                field.runValidator({
                  validate: validateObj.validate,
                  value: {
                    value: field.store.state.value,
                    validationSource: "field",
                    fieldApi: field
                  },
                  type: "validate"
                })
              ) : void 0;
              const formLevelError = errorFromForm[errorMapKey];
              const { newErrorValue, newSource } = determineFieldLevelErrorSourceAndValue({
                formLevelError,
                fieldLevelError
              });
              if (field.state.meta.errorMap?.[errorMapKey] !== newErrorValue) {
                field.setMeta((prev) => ({
                  ...prev,
                  errorMap: {
                    ...prev.errorMap,
                    [errorMapKey]: newErrorValue
                  },
                  errorSourceMap: {
                    ...prev.errorSourceMap,
                    [errorMapKey]: newSource
                  }
                }));
              }
              if (newErrorValue) {
                hasErrored = true;
              }
            };
            for (const validateObj of validates) {
              validateFieldFn(this, validateObj);
            }
            for (const fieldValitateObj of linkedFieldValidates) {
              if (!fieldValitateObj.validate) continue;
              validateFieldFn(fieldValitateObj.field, fieldValitateObj);
            }
          });
          const submitErrKey = getErrorMapKey2("submit");
          if (
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            this.state.meta.errorMap?.[submitErrKey] && cause !== "submit" && !hasErrored
          ) {
            this.setMeta((prev) => ({
              ...prev,
              errorMap: {
                ...prev.errorMap,
                [submitErrKey]: void 0
              },
              errorSourceMap: {
                ...prev.errorSourceMap,
                [submitErrKey]: void 0
              }
            }));
          }
          return { hasErrored };
        };
        this.validateAsync = async (cause, formValidationResultPromise) => {
          const validates = getAsyncValidatorArray(cause, {
            ...this.options,
            form: this.form,
            fieldName: this.name,
            validationLogic: this.form.options.validationLogic || defaultValidationLogic
          });
          const asyncFormValidationResults = await formValidationResultPromise;
          const linkedFields = this.getLinkedFields(cause);
          const linkedFieldValidates = linkedFields.reduce(
            (acc, field) => {
              const fieldValidates = getAsyncValidatorArray(cause, {
                ...field.options,
                form: field.form,
                fieldName: field.name,
                validationLogic: field.form.options.validationLogic || defaultValidationLogic
              });
              fieldValidates.forEach((validate) => {
                validate.field = field;
              });
              return acc.concat(fieldValidates);
            },
            []
          );
          const validatesPromises = [];
          const linkedPromises = [];
          const hasAsyncValidators = validates.some((v) => v.validate);
          const linkedFieldsWithAsyncValidators = Array.from(
            new Set(
              linkedFieldValidates.filter((v) => v.validate).map((v) => v.field)
            )
          );
          batch(() => {
            if (hasAsyncValidators) {
              this.startValidation();
            }
            for (const linkedField of linkedFieldsWithAsyncValidators) {
              linkedField.startValidation();
            }
          });
          const validateFieldAsyncFn = (field, validateObj, promises) => {
            const errorMapKey = getErrorMapKey2(validateObj.cause);
            const fieldInfo = field.getInfo();
            const fieldValidatorMeta = fieldInfo.validationMetaMap[errorMapKey];
            fieldValidatorMeta?.lastAbortController.abort();
            const controller = new AbortController();
            fieldInfo.validationMetaMap[errorMapKey] = {
              lastAbortController: controller
            };
            promises.push(
              new Promise(async (resolve) => {
                let rawError;
                try {
                  rawError = await new Promise((rawResolve, rawReject) => {
                    if (field.timeoutIds.validations[validateObj.cause]) {
                      clearTimeout(field.timeoutIds.validations[validateObj.cause]);
                      field.endValidation();
                    }
                    field.timeoutIds.validations[validateObj.cause] = setTimeout(
                      async () => {
                        if (controller.signal.aborted) return rawResolve(void 0);
                        try {
                          rawResolve(
                            await this.runValidator({
                              validate: validateObj.validate,
                              value: {
                                value: field.store.state.value,
                                fieldApi: field,
                                signal: controller.signal,
                                validationSource: "field"
                              },
                              type: "validateAsync"
                            })
                          );
                        } catch (e) {
                          rawReject(e);
                        }
                      },
                      validateObj.debounceMs
                    );
                  });
                } catch (e) {
                  rawError = e;
                }
                if (controller.signal.aborted) return resolve(void 0);
                const fieldLevelError = normalizeError2(rawError);
                const formLevelError = asyncFormValidationResults[field.name]?.[errorMapKey];
                const { newErrorValue, newSource } = determineFieldLevelErrorSourceAndValue({
                  formLevelError,
                  fieldLevelError
                });
                if (field.getInfo().instance !== field) {
                  return resolve(void 0);
                }
                field.setMeta((prev) => {
                  return {
                    ...prev,
                    errorMap: {
                      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                      ...prev?.errorMap,
                      [errorMapKey]: newErrorValue
                    },
                    errorSourceMap: {
                      ...prev.errorSourceMap,
                      [errorMapKey]: newSource
                    }
                  };
                });
                resolve(newErrorValue);
              })
            );
          };
          for (const validateObj of validates) {
            if (!validateObj.validate) continue;
            validateFieldAsyncFn(this, validateObj, validatesPromises);
          }
          for (const fieldValitateObj of linkedFieldValidates) {
            if (!fieldValitateObj.validate) continue;
            validateFieldAsyncFn(
              fieldValitateObj.field,
              fieldValitateObj,
              linkedPromises
            );
          }
          let results = [];
          if (validatesPromises.length || linkedPromises.length) {
            results = await Promise.all(validatesPromises);
            await Promise.all(linkedPromises);
          }
          batch(() => {
            if (hasAsyncValidators) {
              this.endValidation();
            }
            for (const linkedField of linkedFieldsWithAsyncValidators) {
              linkedField.endValidation();
            }
          });
          return results.filter(Boolean);
        };
        this.validate = (cause, opts2) => {
          if (!this.state.meta.isTouched) return [];
          const encompassingGroups = opts2?.skipGroupValidation ? [] : Array.from(this.form.formGroupApis).filter(
            (group) => this.name.startsWith(group.name)
          );
          const formSyncResult = opts2?.skipFormValidation ? { fieldsErrorMap: {} } : this.form.validateSync(cause);
          let fieldsErrorMap = formSyncResult.fieldsErrorMap[this.name] ?? {};
          if (!opts2?.skipFormValidation) {
            for (const group of encompassingGroups) {
              if (group.state.meta.submissionAttempts === 0) continue;
              const { fieldsErrorMap: groupFormErrors } = this.form.validateSync(
                cause,
                {
                  group,
                  dontUpdateFormErrorMap: true,
                  filterFieldNames: (fieldName) => isFieldInGroup(group.name, fieldName)
                }
              );
              fieldsErrorMap = {
                ...fieldsErrorMap,
                ...groupFormErrors[this.name] ?? {}
              };
            }
          }
          const { hasErrored } = this.validateSync(cause, fieldsErrorMap);
          const groupHasErroredWeakMap = /* @__PURE__ */ new WeakMap();
          for (const group of encompassingGroups) {
            const { hasErrored: groupHasErrored } = group.validateSync(
              cause,
              {},
              { skipRelatedFieldValidation: true }
            );
            groupHasErroredWeakMap.set(group, groupHasErrored);
          }
          if (hasErrored && !this.options.asyncAlways) {
            this.getInfo().validationMetaMap[getErrorMapKey2(cause)]?.lastAbortController.abort();
            const groupErrors = [];
            for (const group of encompassingGroups) {
              group.getInfo().validationMetaMap[getErrorMapKey2(cause)]?.lastAbortController.abort();
              groupErrors.push(group.state.meta.errors);
            }
            return [...this.state.meta.errors, ...groupErrors.flat()];
          }
          const formValidationResultPromise = opts2?.skipFormValidation ? Promise.resolve({}) : this.form.validateAsync(cause);
          const fieldAsyncResults = this.validateAsync(
            cause,
            formValidationResultPromise
          );
          const groupAsyncResults = [];
          for (const group of encompassingGroups) {
            if (groupHasErroredWeakMap.get(group) && !group.options.asyncAlways) {
              continue;
            }
            groupAsyncResults.push(
              group.validateAsync(cause, formValidationResultPromise, {
                skipRelatedFieldValidation: true
              })
            );
          }
          if (groupAsyncResults.length === 0) {
            return fieldAsyncResults;
          }
          return Promise.all([fieldAsyncResults, ...groupAsyncResults]).then(
            (results) => results.flat()
          );
        };
        this.handleChange = (updater) => {
          this.setValue(updater);
        };
        this.handleBlur = () => {
          const prevTouched = this.state.meta.isTouched;
          if (!prevTouched) {
            this.setMeta((prev) => ({ ...prev, isTouched: true }));
          }
          if (!this.state.meta.isBlurred) {
            this.setMeta((prev) => ({ ...prev, isBlurred: true }));
          }
          this.validate("blur");
          this.triggerOnBlurListener();
        };
        this.setErrorMap = (errorMap) => {
          this.setMeta((prev) => ({
            ...prev,
            errorMap: {
              ...prev.errorMap,
              ...errorMap
            }
          }));
        };
        this.parseValueWithSchema = (schema) => {
          return standardSchemaValidators.validate(
            { value: this.state.value, validationSource: "field" },
            schema
          );
        };
        this.parseValueWithSchemaAsync = (schema) => {
          return standardSchemaValidators.validateAsync(
            { value: this.state.value, validationSource: "field" },
            schema
          );
        };
        this.triggerOnBlurListener = () => {
          const formDebounceMs = this.form.options.listeners?.onBlurDebounceMs;
          if (formDebounceMs && formDebounceMs > 0) {
            if (this.timeoutIds.formListeners.blur) {
              clearTimeout(this.timeoutIds.formListeners.blur);
            }
            this.timeoutIds.formListeners.blur = setTimeout(() => {
              this.form.options.listeners?.onBlur?.({
                formApi: this.form,
                fieldApi: this
              });
            }, formDebounceMs);
          } else {
            this.form.options.listeners?.onBlur?.({
              formApi: this.form,
              fieldApi: this
            });
          }
          const fieldDebounceMs = this.options.listeners?.onBlurDebounceMs;
          if (fieldDebounceMs && fieldDebounceMs > 0) {
            if (this.timeoutIds.listeners.blur) {
              clearTimeout(this.timeoutIds.listeners.blur);
            }
            this.timeoutIds.listeners.blur = setTimeout(() => {
              this.options.listeners?.onBlur?.({
                value: this.state.value,
                fieldApi: this
              });
            }, fieldDebounceMs);
          } else {
            this.options.listeners?.onBlur?.({
              value: this.state.value,
              fieldApi: this
            });
          }
        };
        this.triggerOnChangeListener = () => {
          const formDebounceMs = this.form.options.listeners?.onChangeDebounceMs;
          if (formDebounceMs && formDebounceMs > 0) {
            if (this.timeoutIds.formListeners.change) {
              clearTimeout(this.timeoutIds.formListeners.change);
            }
            this.timeoutIds.formListeners.change = setTimeout(() => {
              this.form.options.listeners?.onChange?.({
                formApi: this.form,
                fieldApi: this
              });
            }, formDebounceMs);
          } else {
            this.form.options.listeners?.onChange?.({
              formApi: this.form,
              fieldApi: this
            });
          }
          const fieldDebounceMs = this.options.listeners?.onChangeDebounceMs;
          if (fieldDebounceMs && fieldDebounceMs > 0) {
            if (this.timeoutIds.listeners.change) {
              clearTimeout(this.timeoutIds.listeners.change);
            }
            this.timeoutIds.listeners.change = setTimeout(() => {
              this.options.listeners?.onChange?.({
                value: this.state.value,
                fieldApi: this
              });
            }, fieldDebounceMs);
          } else {
            this.options.listeners?.onChange?.({
              value: this.state.value,
              fieldApi: this
            });
          }
          for (const group of this.form.formGroupApis) {
            if (isFieldInGroup(group.name, this.name)) {
              group.triggerOnChangeListener();
            }
          }
        };
        this.triggerOnSubmitListener = () => {
          this.options.listeners?.onSubmit?.({
            value: this.state.value,
            fieldApi: this
          });
        };
        this.form = opts.form;
        this.name = opts.name;
        this.options = opts;
        this.timeoutIds = {
          validations: {},
          listeners: {},
          formListeners: {}
        };
        this.store = createStore(
          (prevVal) => {
            this.form.store.get();
            const meta = this.form.getFieldMeta(this.name) ?? {
              ...defaultFieldMeta,
              ...opts.defaultMeta
            };
            let value = this.form.getFieldValue(this.name);
            if (!meta.isTouched && value === void 0 && this.options.defaultValue !== void 0 && !evaluate(value, this.options.defaultValue)) {
              value = this.options.defaultValue;
            }
            if (prevVal && prevVal.value === value && prevVal.meta === meta) {
              return prevVal;
            }
            return {
              value,
              meta
            };
          }
        );
      }
      /**
       * The current field state.
       */
      get state() {
        return this.store.state;
      }
      /**
       * @private
       */
      runValidator(props) {
        if (isStandardSchemaValidator(props.validate)) {
          return standardSchemaValidators[props.type](
            props.value,
            props.validate
          );
        }
        return props.validate(props.value);
      }
      /**
       * `@private`
       * Starts tracking an async validation, incrementing the counter and setting isValidating if needed.
       */
      startValidation() {
        this.setMeta((prev) => {
          const newCount = prev._pendingValidationsCount + 1;
          return {
            ...prev,
            _pendingValidationsCount: newCount,
            isValidating: newCount > 0 && !prev.isValidating ? true : prev.isValidating
          };
        });
      }
      /**
       * `@private`
       * Ends tracking an async validation, decrementing the counter and clearing isValidating if no validations remain.
       */
      endValidation() {
        this.setMeta((prev) => {
          const newCount = Math.max(0, prev._pendingValidationsCount - 1);
          return {
            ...prev,
            _pendingValidationsCount: newCount,
            isValidating: newCount === 0 && prev.isValidating ? false : prev.isValidating
          };
        });
      }
    };
    function normalizeError2(rawError) {
      if (rawError) {
        return rawError;
      }
      return void 0;
    }
    function getErrorMapKey2(cause) {
      switch (cause) {
        case "submit":
          return "onSubmit";
        case "blur":
          return "onBlur";
        case "mount":
          return "onMount";
        case "server":
          return "onServer";
        case "dynamic":
          return "onDynamic";
        case "change":
        default:
          return "onChange";
      }
    }

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/FormGroupApi.js
    function getDefaultFormGroupState(defaultState) {
      return {
        isSubmitted: defaultState.isSubmitted ?? false,
        isSubmitting: defaultState.isSubmitting ?? false,
        isValidating: defaultState.isValidating ?? false,
        submissionAttempts: defaultState.submissionAttempts ?? 0,
        isSubmitSuccessful: defaultState.isSubmitSuccessful ?? false
      };
    }
    function getDefaultFormGroupMeta(defaultMeta) {
      return {
        ...defaultFieldMeta,
        ...defaultMeta,
        errors: [],
        isPristine: true,
        isValid: true,
        isDefaultValue: true,
        isFieldsValidating: false,
        isFieldsValid: true,
        isGroupValid: true,
        canSubmit: true,
        isSubmitting: false,
        isSubmitted: false,
        isValidating: false,
        submissionAttempts: 0,
        isSubmitSuccessful: false
      };
    }
    var FormGroupApi = class _FormGroupApi {
      constructor(opts) {
        this.options = {};
        this.setFormGroupState = (updater) => {
          this.form.baseStore.setState((prev) => {
            const prevGroupState = prev.formGroupStateBase[this.name] ?? getDefaultFormGroupState({});
            return {
              ...prev,
              formGroupStateBase: {
                ...prev.formGroupStateBase,
                [this.name]: updater(prevGroupState)
              }
            };
          });
        };
        this._lastDistributedFieldNames = {};
        this.update = (opts2) => {
          this.options = opts2;
          this.name = opts2.name;
          if (!this.state.meta.isTouched && this.options.defaultValue !== void 0) {
            const formField = this.form.getFieldValue(this.name);
            if (!evaluate(formField, opts2.defaultValue)) {
              this.form.setFieldValue(this.name, opts2.defaultValue, {
                dontUpdateMeta: true,
                dontValidate: true,
                dontRunListeners: true
              });
            }
          }
          if (!this.form.getFieldMeta(this.name)) {
            this.form.setFieldMeta(this.name, {
              ...defaultFieldMeta,
              ...this.options.defaultMeta
            });
          }
        };
        this.mount = () => {
          this.update(this.options);
          this.form.formGroupApis.add(this);
          this.fieldInfo.instance = this;
          this.form.baseStore.setState((prev) => ({
            ...prev,
            formGroupStateBase: {
              ...prev.formGroupStateBase,
              [this.name]: prev.formGroupStateBase[this.name] ?? getDefaultFormGroupState({
                ...this.options.defaultState
              })
            }
          }));
          const { onMount } = this.options.validators || {};
          if (onMount) {
            const rawError = this.runValidator({
              validate: onMount,
              value: {
                value: this.state.value,
                groupApi: this,
                validationSource: "form"
              },
              type: "validate"
            });
            let groupOwnRawError = rawError;
            let groupFieldErrors = void 0;
            if (isGlobalGroupValidationError(rawError)) {
              groupOwnRawError = rawError.group;
              groupFieldErrors = rawError.fields;
            }
            const error = normalizeError3(groupOwnRawError);
            if (error) {
              this.setMeta(
                (prev) => ({
                  ...prev,
                  errorMap: {
                    ...prev.errorMap,
                    onMount: error
                  },
                  errorSourceMap: {
                    ...prev.errorSourceMap,
                    onMount: "field"
                  }
                })
              );
            }
            this.distributeFieldErrors("onMount", groupFieldErrors);
          }
          this.options.listeners?.onMount?.({
            value: this.state.value,
            groupApi: this
          });
          return () => {
            for (const [key, timeout] of Object.entries(
              this.timeoutIds.validations
            )) {
              if (timeout) {
                clearTimeout(timeout);
                this.timeoutIds.validations[key] = null;
              }
            }
            for (const [key, timeout] of Object.entries(this.timeoutIds.listeners)) {
              if (timeout) {
                clearTimeout(timeout);
                this.timeoutIds.listeners[key] = null;
              }
            }
            for (const [key, timeout] of Object.entries(
              this.timeoutIds.formListeners
            )) {
              if (timeout) {
                clearTimeout(timeout);
                this.timeoutIds.formListeners[key] = null;
              }
            }
            if (this.fieldInfo.instance !== this) return;
            for (const [key, validationMeta] of Object.entries(
              this.fieldInfo.validationMetaMap
            )) {
              validationMeta?.lastAbortController.abort();
              this.fieldInfo.validationMetaMap[key] = void 0;
            }
            this.form.formGroupApis.delete(this);
            this.form.baseStore.setState((prev) => ({
              ...prev,
              formGroupStateBase: {
                ...prev.formGroupStateBase,
                [this.name]: getDefaultFormGroupState({})
              }
            }));
            this.fieldInfo.instance = null;
            this.options.listeners?.onUnmount?.({
              value: this.state.value,
              groupApi: this
            });
          };
        };
        this.setValue = (updater, options) => {
          this.form.setFieldValue(
            this.name,
            updater,
            mergeOpts(options, { dontRunListeners: true, dontValidate: true })
          );
          if (!options?.dontRunListeners) {
            this.triggerOnChangeListener();
          }
          if (!options?.dontValidate) {
            this.validate("change");
          }
        };
        this.getMeta = () => this.store.state.meta;
        this.setMeta = (updater) => this.form.setFieldMeta(this.name, updater);
        this.getInfo = () => this.fieldInfo;
        this.getRelatedFields = () => {
          const fields = Object.values(this.form.fieldInfo);
          const relatedFields = [];
          for (const field of fields) {
            if (!field.instance) continue;
            if (!(field.instance instanceof FieldApi)) continue;
            if (field.instance.name.startsWith(this.name)) {
              relatedFields.push(field.instance);
            }
          }
          return relatedFields;
        };
        this.getRelatedFieldMetasDerived = () => {
          const fields = Object.entries(this.form.fieldMetaDerived.state);
          const relatedFieldMetas = [];
          for (const [fieldName, fieldMeta] of fields) {
            if (fieldName === this.name) continue;
            if (isFieldInGroup(this.name, fieldName)) {
              relatedFieldMetas.push({ ...fieldMeta, name: fieldName });
            }
          }
          return relatedFieldMetas;
        };
        this.buildChildFieldName = (relativeName) => {
          if (relativeName === "") return this.name;
          if (relativeName.startsWith("[")) return `${this.name}${relativeName}`;
          return `${this.name}.${relativeName}`;
        };
        this.distributeFieldErrors = (errorMapKey, fieldErrors) => {
          const previousNames = this._lastDistributedFieldNames[errorMapKey] ?? /* @__PURE__ */ new Set();
          const currentNames = /* @__PURE__ */ new Set();
          if (fieldErrors) {
            for (const [relativeName, err] of Object.entries(fieldErrors)) {
              if (err === void 0 || err === null || err === false) continue;
              currentNames.add(this.buildChildFieldName(relativeName));
            }
          }
          const allNames = /* @__PURE__ */ new Set([...previousNames, ...currentNames]);
          let hasErrored = false;
          for (const fullName of allNames) {
            const relativeName = fullName.startsWith(this.name + "[") ? fullName.slice(this.name.length) : fullName.slice(this.name.length + 1);
            const newFormValidatorError = fieldErrors?.[relativeName];
            const fieldMeta = this.form.getFieldMeta(fullName);
            if (!fieldMeta && !newFormValidatorError) continue;
            const previousErrorValue = fieldMeta?.errorMap[errorMapKey];
            const isPreviousErrorFromFormValidator = fieldMeta?.errorSourceMap[errorMapKey] === "form";
            const { newErrorValue, newSource } = determineFormLevelErrorSourceAndValue({
              newFormValidatorError,
              isPreviousErrorFromFormValidator,
              previousErrorValue
            });
            if (newErrorValue) hasErrored = true;
            if (previousErrorValue === newErrorValue && fieldMeta?.errorSourceMap[errorMapKey] === newSource) {
              continue;
            }
            this.form.setFieldMeta(fullName, (prev = defaultFieldMeta) => ({
              ...prev,
              errorMap: {
                ...prev.errorMap,
                [errorMapKey]: newErrorValue
              },
              errorSourceMap: {
                ...prev.errorSourceMap,
                [errorMapKey]: newSource
              }
            }));
          }
          this._lastDistributedFieldNames[errorMapKey] = currentNames;
          return hasErrored;
        };
        this.validateSync = (cause, errorFromForm, opts2 = {}) => {
          const validates = getSyncValidatorArray(cause, {
            ...this.options,
            form: this.form,
            group: this,
            validationLogic: this.options.validationLogic || this.form.options.validationLogic || defaultValidationLogic
          });
          const relatedFields = opts2.skipRelatedFieldValidation ? [] : this.getRelatedFields();
          const relatedFieldValidates = relatedFields.reduce(
            (acc, field) => {
              const fieldValidates = getSyncValidatorArray(cause, {
                ...field.options,
                form: field.form,
                validationLogic: field.form.options.validationLogic || defaultValidationLogic
              });
              fieldValidates.forEach((validate) => {
                validate.field = field;
              });
              return acc.concat(fieldValidates);
            },
            []
          );
          let hasErrored = false;
          batch(() => {
            const validateFieldOrGroupFn = (fieldOrGroup, validateObj) => {
              const errorMapKey = getErrorMapKey3(validateObj.cause);
              const isGroup = fieldOrGroup === this;
              let rawError = void 0;
              if (validateObj.validate) {
                rawError = fieldOrGroup.runValidator({
                  validate: validateObj.validate,
                  value: {
                    value: fieldOrGroup.store.state.value,
                    // For the group's own validators we want standard schemas to
                    // produce a `{ form, fields }` shape (with relative keys) so
                    // we can fan errors out to children. Field-level validators on
                    // related fields keep the regular field source.
                    validationSource: isGroup ? "form" : "field",
                    ...fieldOrGroup instanceof _FormGroupApi ? {
                      groupApi: fieldOrGroup
                    } : { fieldApi: fieldOrGroup }
                  },
                  type: "validate"
                });
              }
              let groupOwnRawError = rawError;
              let groupFieldErrors = void 0;
              if (isGroup && isGlobalGroupValidationError(rawError)) {
                groupOwnRawError = rawError.group;
                groupFieldErrors = rawError.fields;
              }
              const fieldLevelError = normalizeError3(
                groupOwnRawError
              );
              const formLevelError = errorFromForm[errorMapKey];
              const { newErrorValue, newSource } = determineFieldLevelErrorSourceAndValue({
                formLevelError,
                fieldLevelError
              });
              if (fieldOrGroup.state.meta.errorMap?.[errorMapKey] !== newErrorValue) {
                fieldOrGroup.setMeta((prev) => ({
                  ...prev,
                  errorMap: {
                    ...prev.errorMap,
                    [errorMapKey]: newErrorValue
                  },
                  errorSourceMap: {
                    ...prev.errorSourceMap,
                    [errorMapKey]: newSource
                  }
                }));
              }
              if (newErrorValue) {
                hasErrored = true;
              }
              if (isGroup) {
                const distributedHasErrored = this.distributeFieldErrors(
                  errorMapKey,
                  groupFieldErrors
                );
                if (distributedHasErrored) {
                  hasErrored = true;
                }
              }
            };
            for (const validateObj of validates) {
              validateFieldOrGroupFn(this, validateObj);
            }
            for (const fieldValidateObj of relatedFieldValidates) {
              if (!fieldValidateObj.validate) continue;
              validateFieldOrGroupFn(fieldValidateObj.field, fieldValidateObj);
            }
          });
          const submitErrKey = getErrorMapKey3("submit");
          if (
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            this.state.meta.errorMap?.[submitErrKey] && cause !== "submit" && !hasErrored
          ) {
            this.setMeta((prev) => ({
              ...prev,
              errorMap: {
                ...prev.errorMap,
                [submitErrKey]: void 0
              },
              errorSourceMap: {
                ...prev.errorSourceMap,
                [submitErrKey]: void 0
              }
            }));
          }
          return { hasErrored };
        };
        this.validateAsync = async (cause, formValidationResultPromise, opts2 = {}) => {
          const validates = getAsyncValidatorArray(cause, {
            ...this.options,
            form: this.form,
            group: this,
            validationLogic: this.options.validationLogic || this.form.options.validationLogic || defaultValidationLogic
          });
          const asyncFormValidationResults = await formValidationResultPromise;
          const relatedFields = opts2.skipRelatedFieldValidation ? [] : this.getRelatedFields();
          const relatedFieldValidates = relatedFields.reduce(
            (acc, field) => {
              const fieldValidates = getAsyncValidatorArray(cause, {
                ...field.options,
                form: field.form,
                validationLogic: field.form.options.validationLogic || defaultValidationLogic
              });
              fieldValidates.forEach((validate) => {
                validate.field = field;
              });
              return acc.concat(fieldValidates);
            },
            []
          );
          const validatesPromises = [];
          const linkedPromises = [];
          const hasAsyncValidators = validates.some((v) => v.validate) || relatedFieldValidates.some((v) => v.validate);
          if (hasAsyncValidators) {
            if (!this.state.meta.isValidating) {
              this.setMeta((prev) => ({ ...prev, isValidating: true }));
            }
            for (const linkedField of relatedFields) {
              linkedField.setMeta((prev) => ({ ...prev, isValidating: true }));
            }
          }
          const validateFieldOrGroupAsyncFn = (fieldOrGroup, validateObj, promises) => {
            const errorMapKey = getErrorMapKey3(validateObj.cause);
            const fieldInfo = fieldOrGroup.getInfo();
            const fieldValidatorMeta = fieldInfo.validationMetaMap[errorMapKey];
            fieldValidatorMeta?.lastAbortController.abort();
            const controller = new AbortController();
            fieldInfo.validationMetaMap[errorMapKey] = {
              lastAbortController: controller
            };
            const isGroup = fieldOrGroup === this;
            promises.push(
              new Promise(async (resolve) => {
                let rawError;
                try {
                  rawError = await new Promise((rawResolve, rawReject) => {
                    if (fieldOrGroup.timeoutIds.validations[validateObj.cause]) {
                      clearTimeout(
                        fieldOrGroup.timeoutIds.validations[validateObj.cause]
                      );
                    }
                    fieldOrGroup.timeoutIds.validations[validateObj.cause] = setTimeout(async () => {
                      if (controller.signal.aborted) return rawResolve(void 0);
                      try {
                        rawResolve(
                          await this.runValidator({
                            validate: validateObj.validate,
                            value: {
                              value: fieldOrGroup.store.state.value,
                              signal: controller.signal,
                              // See sync counterpart: produce `{ form, fields }`
                              // from standard schemas attached to the group so we
                              // can fan errors out to children.
                              validationSource: isGroup ? "form" : "field",
                              ...fieldOrGroup instanceof _FormGroupApi ? {
                                groupApi: fieldOrGroup
                              } : { fieldApi: fieldOrGroup }
                            },
                            type: "validateAsync"
                          })
                        );
                      } catch (e) {
                        rawReject(e);
                      }
                    }, validateObj.debounceMs);
                  });
                } catch (e) {
                  rawError = e;
                }
                if (controller.signal.aborted) return resolve(void 0);
                let groupOwnRawError = rawError;
                let groupFieldErrors = void 0;
                if (isGroup && isGlobalGroupValidationError(rawError)) {
                  groupOwnRawError = rawError.group;
                  groupFieldErrors = rawError.fields;
                }
                const fieldLevelError = normalizeError3(groupOwnRawError);
                const formLevelError = asyncFormValidationResults[fieldOrGroup.name]?.[errorMapKey];
                const { newErrorValue, newSource } = determineFieldLevelErrorSourceAndValue({
                  formLevelError,
                  fieldLevelError
                });
                if (fieldOrGroup.getInfo().instance !== fieldOrGroup) {
                  return resolve(void 0);
                }
                fieldOrGroup.setMeta((prev) => {
                  return {
                    ...prev,
                    errorMap: {
                      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
                      ...prev?.errorMap,
                      [errorMapKey]: newErrorValue
                    },
                    errorSourceMap: {
                      ...prev.errorSourceMap,
                      [errorMapKey]: newSource
                    }
                  };
                });
                if (isGroup) {
                  this.distributeFieldErrors(errorMapKey, groupFieldErrors);
                }
                resolve(newErrorValue);
              })
            );
          };
          for (const validateObj of validates) {
            if (!validateObj.validate) continue;
            validateFieldOrGroupAsyncFn(this, validateObj, validatesPromises);
          }
          for (const fieldValitateObj of relatedFieldValidates) {
            if (!fieldValitateObj.validate) continue;
            validateFieldOrGroupAsyncFn(
              fieldValitateObj.field,
              fieldValitateObj,
              linkedPromises
            );
          }
          let results = [];
          if (validatesPromises.length || linkedPromises.length) {
            results = await Promise.all(validatesPromises);
            await Promise.all(linkedPromises);
          }
          if (hasAsyncValidators) {
            this.setMeta((prev) => ({ ...prev, isValidating: false }));
            for (const linkedField of relatedFields) {
              linkedField.setMeta((prev) => ({ ...prev, isValidating: false }));
            }
          }
          return results.filter(Boolean);
        };
        this.validateAllFields = async (cause) => {
          const fieldValidationPromises = [];
          batch(() => {
            void Object.values(this.getRelatedFields()).forEach((fieldInstance) => {
              fieldValidationPromises.push(
                // Remember, `validate` is either a sync operation or a promise
                Promise.resolve().then(
                  () => fieldInstance.validate(cause, {
                    skipFormValidation: true,
                    skipGroupValidation: true
                  })
                )
              );
              if (!fieldInstance.store.state.meta.isTouched) {
                fieldInstance.setMeta((prev) => ({ ...prev, isTouched: true }));
              }
            });
          });
          const fieldErrorMapMap = await Promise.all(fieldValidationPromises);
          return fieldErrorMapMap.flat();
        };
        this.validateArrayFieldsStartingFrom = (field, index, cause) => {
          return this.form.validateArrayFieldsStartingFrom(field, index, cause);
        };
        this.validateField = (field, cause) => {
          return this.form.validateField(field, cause);
        };
        this.getFieldValue = (field) => {
          return this.form.getFieldValue(field);
        };
        this.getFieldMeta = (field) => {
          return this.form.getFieldMeta(field);
        };
        this.setFieldMeta = (field, updater) => {
          return this.form.setFieldMeta(field, updater);
        };
        this.setFieldValue = (field, value) => {
          return this.form.setFieldValue(field, value);
        };
        this.deleteField = (field) => {
          return this.form.deleteField(field);
        };
        this.pushFieldValue = (field, value) => {
          return this.form.pushFieldValue(field, value);
        };
        this.insertFieldValue = (field, index, value) => {
          return this.form.insertFieldValue(field, index, value);
        };
        this.replaceFieldValue = (field, index, value) => {
          return this.form.replaceFieldValue(field, index, value);
        };
        this.swapFieldValues = (field, index1, index2) => {
          return this.form.swapFieldValues(field, index1, index2);
        };
        this.moveFieldValues = (field, fromIndex, toIndex) => {
          return this.form.moveFieldValues(field, fromIndex, toIndex);
        };
        this.clearFieldValues = (field) => {
          return this.form.clearFieldValues(field);
        };
        this.resetField = (field) => {
          return this.form.resetField(field);
        };
        this.removeFieldValue = (field, index) => {
          return this.form.removeFieldValue(field, index);
        };
        this.areRelatedFieldsValid = () => {
          return Object.values(this.getRelatedFields()).every(
            (field) => field.state.meta.isValid
          );
        };
        this.validate = (cause, opts2) => {
          const { fieldsErrorMap } = opts2?.skipFormValidation ? { fieldsErrorMap: {} } : this.form.validateSync(cause, {
            dontUpdateFormErrorMap: true,
            filterFieldNames: (fieldName) => isFieldInGroup(this.name, fieldName)
          });
          const { hasErrored } = this.validateSync(
            cause,
            fieldsErrorMap[this.name] ?? {},
            { skipRelatedFieldValidation: opts2?.skipRelatedFieldValidation }
          );
          if (hasErrored && !this.options.asyncAlways) {
            this.getInfo().validationMetaMap[getErrorMapKey3(cause)]?.lastAbortController.abort();
            return this.state.meta.errors;
          }
          const formValidationResultPromise = opts2?.skipFormValidation ? Promise.resolve({}) : this.form.validateAsync(cause, {
            dontUpdateFormErrorMap: true,
            filterFieldNames: (fieldName) => isFieldInGroup(this.name, fieldName)
          });
          return this.validateAsync(cause, formValidationResultPromise, {
            skipRelatedFieldValidation: opts2?.skipRelatedFieldValidation
          });
        };
        this.triggerOnChangeListener = () => {
          const formDebounceMs = this.form.options.listeners?.onChangeGroupDebounceMs;
          if (formDebounceMs && formDebounceMs > 0) {
            if (this.timeoutIds.formListeners.change) {
              clearTimeout(this.timeoutIds.formListeners.change);
            }
            this.timeoutIds.formListeners.change = setTimeout(() => {
              this.form.options.listeners?.onChangeGroup?.({
                formApi: this.form,
                groupApi: this
              });
            }, formDebounceMs);
          } else {
            this.form.options.listeners?.onChangeGroup?.({
              formApi: this.form,
              groupApi: this
            });
          }
          const fieldDebounceMs = this.options.listeners?.onChangeDebounceMs;
          if (fieldDebounceMs && fieldDebounceMs > 0) {
            if (this.timeoutIds.listeners.change) {
              clearTimeout(this.timeoutIds.listeners.change);
            }
            this.timeoutIds.listeners.change = setTimeout(() => {
              this.options.listeners?.onChange?.({
                value: this.state.value,
                groupApi: this
              });
            }, fieldDebounceMs);
          } else {
            this.options.listeners?.onChange?.({
              value: this.state.value,
              groupApi: this
            });
          }
        };
        this.triggerOnSubmitListener = () => {
          this.options.listeners?.onSubmit?.({
            value: this.state.value,
            groupApi: this
          });
        };
        this._handleSubmit = async (submitMeta) => {
          this.setFormGroupState((old) => ({
            ...old,
            // Submission attempts mark the form as not submitted
            isSubmitted: false,
            // Count submission attempts
            submissionAttempts: old.submissionAttempts + 1,
            isSubmitSuccessful: false
            // Reset isSubmitSuccessful at the start of submission
          }));
          batch(() => {
            void Object.values(this.getRelatedFields()).forEach((field) => {
              if (!field.state.meta.isTouched) {
                field.setMeta((prev) => ({ ...prev, isTouched: true }));
              }
            });
          });
          const submitMetaArg = submitMeta ?? this.options.onSubmitMeta;
          this.setFormGroupState((d) => ({ ...d, isSubmitting: true }));
          const done = () => {
            this.setFormGroupState((prev) => ({ ...prev, isSubmitting: false }));
          };
          await this.validateAllFields("submit");
          if (!this.areRelatedFieldsValid()) {
            done();
            this.options.onGroupSubmitInvalid?.({
              value: this.state.value,
              groupApi: this,
              meta: submitMetaArg
            });
            return;
          }
          await this.validate("submit", {
            // This has already happened in the previous step
            skipRelatedFieldValidation: true
          });
          if (!this.areRelatedFieldsValid() || !this.state.meta.isValid) {
            done();
            this.options.onGroupSubmitInvalid?.({
              value: this.state.value,
              groupApi: this,
              meta: submitMetaArg
            });
            return;
          }
          batch(() => {
            void Object.values(this.getRelatedFields()).forEach((field) => {
              field.options.listeners?.onGroupSubmit?.({
                value: field.state.value,
                fieldApi: field
              });
            });
          });
          this.options.listeners?.onSubmit?.({
            groupApi: this,
            value: this.state.value
          });
          try {
            await this.options.onGroupSubmit?.({
              value: this.state.value,
              groupApi: this,
              meta: submitMetaArg
            });
            batch(() => {
              this.setFormGroupState((prev) => ({
                ...prev,
                isSubmitted: true,
                isSubmitSuccessful: true
                // Set isSubmitSuccessful to true on successful submission
              }));
              done();
            });
          } catch (err) {
            this.setFormGroupState((prev) => ({
              ...prev,
              isSubmitSuccessful: false
              // Ensure isSubmitSuccessful is false if an error occurs
            }));
            done();
            throw err;
          }
        };
        this.form = opts.form;
        this.name = opts.name;
        this.options = opts;
        this.timeoutIds = {
          validations: {},
          listeners: {},
          formListeners: {}
        };
        this.fieldInfo = {
          instance: null,
          validationMetaMap: {
            onChange: void 0,
            onBlur: void 0,
            onSubmit: void 0,
            onMount: void 0,
            onServer: void 0,
            onDynamic: void 0
          }
        };
        this.store = createStore(
          (prevVal) => {
            this.form.formGroupMetaDerived.get();
            this.form.baseStore.get();
            const meta = this.form.getFormGroupMeta(this.name) ?? getDefaultFormGroupMeta(opts.defaultMeta);
            let value = this.form.getFieldValue(this.name);
            if (!meta.isTouched && value === void 0 && this.options.defaultValue !== void 0 && !evaluate(value, this.options.defaultValue)) {
              value = this.options.defaultValue;
            }
            if (prevVal && prevVal.value === value && prevVal.meta === meta) {
              return prevVal;
            }
            return {
              value,
              meta
            };
          }
        );
        this.handleSubmit = this.handleSubmit.bind(this);
      }
      /**
       * The current field state.
       */
      get state() {
        return this.store.state;
      }
      /**
       * @private
       */
      runValidator(props) {
        if (isStandardSchemaValidator(props.validate)) {
          const result = standardSchemaValidators[props.type](
            props.value,
            props.validate
          );
          if (props.type === "validate") {
            return remapStandardSchemaResultForGroup(result);
          }
          return result.then(
            remapStandardSchemaResultForGroup
          );
        }
        return props.validate(
          props.value
        );
      }
      handleSubmit(submitMeta) {
        return this._handleSubmit(submitMeta);
      }
    };
    function normalizeError3(rawError) {
      if (rawError) {
        return rawError;
      }
      return void 0;
    }
    function isGlobalGroupValidationError(error) {
      return !!error && typeof error === "object" && "fields" in error;
    }
    function remapStandardSchemaResultForGroup(result) {
      if (!result || typeof result !== "object") return result;
      if (!("form" in result) && !("fields" in result)) return result;
      const { form, fields, ...rest } = result;
      return { ...rest, group: form, fields };
    }
    function getErrorMapKey3(cause) {
      switch (cause) {
        case "submit":
          return "onSubmit";
        case "blur":
          return "onBlur";
        case "mount":
          return "onMount";
        case "server":
          return "onServer";
        case "dynamic":
          return "onDynamic";
        case "change":
        default:
          return "onChange";
      }
    }

    // node_modules/.pnpm/@tanstack+form-core@1.33.5/node_modules/@tanstack/form-core/dist/esm/transform.js
    function mergeAndUpdate(form, fn) {
      if (!fn) return;
      const newObj = Object.assign({}, form, {
        state: deepCopy(form.state)
      });
      fn(newObj);
      if (newObj.fieldInfo !== form.fieldInfo) {
        form.fieldInfo = newObj.fieldInfo;
      }
      if (newObj.options !== form.options) {
        form.options = newObj.options;
      }
      const baseFormKeys = Object.keys({
        values: null,
        validationMetaMap: null,
        fieldMetaBase: null,
        formGroupStateBase: null,
        isSubmitting: null,
        isSubmitted: null,
        isValidating: null,
        submissionAttempts: null,
        isSubmitSuccessful: null,
        _force_re_eval: null
        // Do not remove this, it ensures that we have all the keys in `BaseFormState`
      });
      const diffedObject = baseFormKeys.reduce((prev, key) => {
        if (form.state[key] !== newObj.state[key]) {
          prev[key] = newObj.state[key];
        }
        return prev;
      }, {});
      batch(() => {
        if (Object.keys(diffedObject).length) {
          form.baseStore.setState((prev) => ({ ...prev, ...diffedObject }));
        }
        if (newObj.state.errorMap !== form.state.errorMap) {
          form.setErrorMap(newObj.state.errorMap);
        }
      });
      return newObj;
    }

    // node_modules/.pnpm/@tanstack+react-store@0.11._24bd51e295017816a0f8da416ed131ab/node_modules/@tanstack/react-store/dist/useSelector.js
    var import_react3 = require("react");
    var import_with_selector = __toESM(require_with_selector(), 1);
    function defaultCompare(a, b) {
      return a === b;
    }
    function useSelector(source, selector = (s) => s, options) {
      const compare = options?.compare ?? defaultCompare;
      const subscribe = (0, import_react3.useCallback)((handleStoreChange) => {
        const { unsubscribe } = source.subscribe(handleStoreChange);
        return unsubscribe;
      }, [source]);
      const getSnapshot = (0, import_react3.useCallback)(() => source.get(), [source]);
      return (0, import_with_selector.useSyncExternalStoreWithSelector)(subscribe, getSnapshot, getSnapshot, selector, compare);
    }

    // node_modules/.pnpm/@tanstack+react-store@0.11._24bd51e295017816a0f8da416ed131ab/node_modules/@tanstack/react-store/dist/useStore.js
    var useStore = (source, selector = (s) => s, compare) => useSelector(source, selector, { compare });

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useForm.js
    var import_jsx_runtime3 = __toESM(require_jsx_runtime_shim(), 1);
    var import_react8 = require("react");

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useField.js
    var import_jsx_runtime = __toESM(require_jsx_runtime_shim(), 1);
    var import_react5 = require("react");

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useIsomorphicLayoutEffect.js
    var import_react4 = require("react");
    var useIsomorphicLayoutEffect = typeof window !== "undefined" ? import_react4.useLayoutEffect : import_react4.useEffect;

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useField.js
    function useField(opts) {
      const [prevOptions, setPrevOptions] = (0, import_react5.useState)(() => ({
        form: opts.form,
        name: opts.name
      }));
      const [fieldApiState, setFieldApi] = (0, import_react5.useState)(() => {
        return new FieldApi({
          ...opts
        });
      });
      let fieldApi = fieldApiState;
      if (prevOptions.form !== opts.form || prevOptions.name !== opts.name) {
        fieldApi = new FieldApi({
          ...opts
        });
        setFieldApi(fieldApi);
        setPrevOptions({ form: opts.form, name: opts.name });
      }
      const reactiveStateValue = useSelector(
        fieldApi.store,
        opts.mode === "array" ? (state) => state.meta._arrayVersion || 0 : (state) => state.value
      );
      const reactiveMetaIsTouched = useSelector(
        fieldApi.store,
        (state) => state.meta.isTouched
      );
      const reactiveMetaIsBlurred = useSelector(
        fieldApi.store,
        (state) => state.meta.isBlurred
      );
      const reactiveMetaIsDirty = useSelector(
        fieldApi.store,
        (state) => state.meta.isDirty
      );
      const reactiveMetaErrorMap = useSelector(
        fieldApi.store,
        (state) => state.meta.errorMap
      );
      const reactiveMetaErrorSourceMap = useSelector(
        fieldApi.store,
        (state) => state.meta.errorSourceMap
      );
      const reactiveMetaIsValidating = useSelector(
        fieldApi.store,
        (state) => state.meta.isValidating
      );
      const extendedFieldApi = (0, import_react5.useMemo)(() => {
        const reactiveFieldApi = {
          ...fieldApi,
          get state() {
            return {
              // For array mode, reactiveStateValue is the length (for reactivity tracking),
              // so we need to get the actual value from fieldApi
              value: opts.mode === "array" ? fieldApi.state.value : reactiveStateValue,
              get meta() {
                return {
                  ...fieldApi.state.meta,
                  isTouched: reactiveMetaIsTouched,
                  isBlurred: reactiveMetaIsBlurred,
                  isDirty: reactiveMetaIsDirty,
                  errorMap: reactiveMetaErrorMap,
                  errorSourceMap: reactiveMetaErrorSourceMap,
                  isValidating: reactiveMetaIsValidating
                };
              }
            };
          }
        };
        const extendedApi = reactiveFieldApi;
        return extendedApi;
      }, [
        fieldApi,
        opts.mode,
        reactiveStateValue,
        reactiveMetaIsTouched,
        reactiveMetaIsBlurred,
        reactiveMetaIsDirty,
        reactiveMetaErrorMap,
        reactiveMetaErrorSourceMap,
        reactiveMetaIsValidating
      ]);
      useIsomorphicLayoutEffect(fieldApi.mount, [fieldApi]);
      useIsomorphicLayoutEffect(() => {
        fieldApi.update(opts);
      });
      return extendedFieldApi;
    }
    var Field2 = (({
      children,
      ...fieldOptions
    }) => {
      const fieldApi = useField(fieldOptions);
      const jsxToDisplay = (0, import_react5.useMemo)(
        () => functionalUpdate(children, fieldApi),
        [children, fieldApi]
      );
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: jsxToDisplay });
    });

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useFormId.js
    var React3 = __toESM(require("react"), 1);

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useUUID.js
    var import_react6 = require("react");
    function useUUID() {
      return (0, import_react6.useState)(() => uuid())[0];
    }

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useFormId.js
    var _React = React3;
    var useFormId = React3.version.split(".")[0] === "17" ? useUUID : _React.useId;

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useFormGroup.js
    var import_jsx_runtime2 = __toESM(require_jsx_runtime_shim(), 1);
    var import_react7 = require("react");
    function useFormGroup(opts) {
      const [prevOptions, setPrevOptions] = (0, import_react7.useState)(() => ({
        form: opts.form,
        name: opts.name
      }));
      const [formGroupApi, setFormGroupApi] = (0, import_react7.useState)(() => {
        return new FormGroupApi({
          ...opts
        });
      });
      if (prevOptions.form !== opts.form || prevOptions.name !== opts.name) {
        setFormGroupApi(
          new FormGroupApi({
            ...opts
          })
        );
        setPrevOptions({ form: opts.form, name: opts.name });
      }
      const reactiveStateValue = useSelector(
        formGroupApi.store,
        (state) => state.value
      );
      const reactiveMetaIsTouched = useSelector(
        formGroupApi.store,
        (state) => state.meta.isTouched
      );
      const reactiveMetaIsBlurred = useSelector(
        formGroupApi.store,
        (state) => state.meta.isBlurred
      );
      const reactiveMetaIsDirty = useSelector(
        formGroupApi.store,
        (state) => state.meta.isDirty
      );
      const reactiveMetaErrorMap = useSelector(
        formGroupApi.store,
        (state) => state.meta.errorMap
      );
      const reactiveMetaErrorSourceMap = useSelector(
        formGroupApi.store,
        (state) => state.meta.errorSourceMap
      );
      const reactiveMetaIsValidating = useSelector(
        formGroupApi.store,
        (state) => state.meta.isValidating
      );
      const reactiveMetaIsSubmitting = useSelector(
        formGroupApi.store,
        (state) => state.meta.isSubmitting
      );
      const reactiveMetaIsSubmitted = useSelector(
        formGroupApi.store,
        (state) => state.meta.isSubmitted
      );
      const reactiveMetaSubmissionAttempts = useSelector(
        formGroupApi.store,
        (state) => state.meta.submissionAttempts
      );
      const reactiveMetaIsSubmitSuccessful = useSelector(
        formGroupApi.store,
        (state) => state.meta.isSubmitSuccessful
      );
      const reactiveMetaCanSubmit = useSelector(
        formGroupApi.store,
        (state) => state.meta.canSubmit
      );
      const reactiveMetaIsValid = useSelector(
        formGroupApi.store,
        (state) => state.meta.isValid
      );
      const reactiveMetaIsFieldsValid = useSelector(
        formGroupApi.store,
        (state) => state.meta.isFieldsValid
      );
      const reactiveMetaIsFieldsValidating = useSelector(
        formGroupApi.store,
        (state) => state.meta.isFieldsValidating
      );
      const reactiveMetaIsGroupValid = useSelector(
        formGroupApi.store,
        (state) => state.meta.isGroupValid
      );
      const extendedFieldApi = (0, import_react7.useMemo)(() => {
        const reactiveFieldApi = {
          ...formGroupApi,
          handleSubmit: ((...props) => {
            return formGroupApi._handleSubmit(...props);
          }),
          get state() {
            return {
              ...formGroupApi.state,
              value: reactiveStateValue,
              get meta() {
                return {
                  ...formGroupApi.state.meta,
                  isTouched: reactiveMetaIsTouched,
                  isBlurred: reactiveMetaIsBlurred,
                  isDirty: reactiveMetaIsDirty,
                  errorMap: reactiveMetaErrorMap,
                  errorSourceMap: reactiveMetaErrorSourceMap,
                  isValidating: reactiveMetaIsValidating,
                  isSubmitting: reactiveMetaIsSubmitting,
                  isSubmitted: reactiveMetaIsSubmitted,
                  submissionAttempts: reactiveMetaSubmissionAttempts,
                  isSubmitSuccessful: reactiveMetaIsSubmitSuccessful,
                  canSubmit: reactiveMetaCanSubmit,
                  isValid: reactiveMetaIsValid,
                  isFieldsValid: reactiveMetaIsFieldsValid,
                  isFieldsValidating: reactiveMetaIsFieldsValidating,
                  isGroupValid: reactiveMetaIsGroupValid
                };
              }
            };
          }
        };
        const extendedApi = reactiveFieldApi;
        return extendedApi;
      }, [
        formGroupApi,
        reactiveStateValue,
        reactiveMetaIsTouched,
        reactiveMetaIsBlurred,
        reactiveMetaIsDirty,
        reactiveMetaErrorMap,
        reactiveMetaErrorSourceMap,
        reactiveMetaIsValidating,
        reactiveMetaIsSubmitting,
        reactiveMetaIsSubmitted,
        reactiveMetaSubmissionAttempts,
        reactiveMetaIsSubmitSuccessful,
        reactiveMetaCanSubmit,
        reactiveMetaIsValid,
        reactiveMetaIsFieldsValid,
        reactiveMetaIsFieldsValidating,
        reactiveMetaIsGroupValid
      ]);
      useIsomorphicLayoutEffect(formGroupApi.mount, [formGroupApi]);
      useIsomorphicLayoutEffect(() => {
        formGroupApi.update(opts);
      });
      return extendedFieldApi;
    }
    var FormGroup = (({
      children,
      ...formGroupOptions
    }) => {
      const formGroupApi = useFormGroup(formGroupOptions);
      const jsxToDisplay = (0, import_react7.useMemo)(
        () => functionalUpdate(children, formGroupApi),
        [children, formGroupApi]
      );
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_jsx_runtime2.Fragment, { children: jsxToDisplay });
    });

    // node_modules/.pnpm/@tanstack+react-form@1.33.5_7c0b848824565bdc86b7127598ec8248/node_modules/@tanstack/react-form/dist/esm/useForm.js
    function LocalSubscribe({
      form,
      selector = (state) => state,
      children
    }) {
      const data = useSelector(form.store, selector);
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children: functionalUpdate(children, data) });
    }
    function useForm(opts) {
      const fallbackFormId = useFormId();
      const [prevFormId, setPrevFormId] = (0, import_react8.useState)(opts?.formId);
      const [formApi, setFormApi] = (0, import_react8.useState)(() => {
        return new FormApi({ ...opts, formId: opts?.formId ?? fallbackFormId });
      });
      if (prevFormId !== opts?.formId) {
        const formId = opts?.formId ?? fallbackFormId;
        setFormApi(new FormApi({ ...opts, formId }));
        setPrevFormId(formId);
      }
      const extendedFormApi = (0, import_react8.useMemo)(() => {
        const extendedApi = {
          ...formApi,
          handleSubmit: ((...props) => {
            return formApi._handleSubmit(...props);
          }),
          // We must add all `get`ters from `core`'s `FormApi` here, as otherwise the spread operator won't catch those
          get formId() {
            return formApi._formId;
          },
          get state() {
            return formApi.store.state;
          }
        };
        extendedApi.Field = function APIField(props) {
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field2, { ...props, form: formApi });
        };
        extendedApi.FormGroup = function APIFormGroup(props) {
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(FormGroup, { ...props, form: formApi });
        };
        extendedApi.Subscribe = function Subscribe(props) {
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            LocalSubscribe,
            {
              form: formApi,
              selector: props.selector,
              children: props.children
            }
          );
        };
        return extendedApi;
      }, [formApi]);
      useIsomorphicLayoutEffect(formApi.mount, []);
      useIsomorphicLayoutEffect(() => {
        formApi.update(opts);
      });
      const hasRan = (0, import_react8.useRef)(false);
      useIsomorphicLayoutEffect(() => {
        if (!hasRan.current) return;
        if (!opts?.transform) return;
        mergeAndUpdate(formApi, opts.transform);
      }, [formApi, opts?.transform]);
      useIsomorphicLayoutEffect(() => {
        hasRan.current = true;
      });
      return extendedFormApi;
    }

    // src/answers-form.js
    function fieldNameOf(text) {
      return `q_${encodeURIComponent(String(text)).replace(/\./g, "%2E")}`;
    }
    function toFormValues(answers) {
      const values = {};
      for (const item of answers ?? []) {
        if (item.score === void 0) continue;
        values[fieldNameOf(item.text)] = item.score;
      }
      return values;
    }
    function applyFormValues(answers, values) {
      return (answers ?? []).map((item) => {
        const raw = values?.[fieldNameOf(item.text)];
        if (raw === void 0 || raw === null || raw === "") {
          const { score: _dropped, ...rest } = item;
          return rest;
        }
        return { ...item, score: raw };
      });
    }

    // src/components/answers-form.jsx
    var import_react9 = __toESM(require("react"), 1);

    // src/answer-widget.js
    var BUTTON_SPAN_LIMIT = 9;
    function answerWidget(item) {
      if (Array.isArray(item?.options)) {
        return { kind: "choice", options: [...item.options] };
      }
      const hasBounds = item?.min !== void 0 || item?.max !== void 0;
      if (hasBounds) {
        const low = Number(item.min ?? item.max);
        const high = Number(item.max ?? item.min);
        if (Number.isFinite(low) && Number.isFinite(high) && high >= low && high - low <= BUTTON_SPAN_LIMIT) {
          const values = [];
          for (let value = low; value <= high; value += 1) values.push(value);
          return { kind: "buttons", values };
        }
        return { kind: "number", min: item.min, max: item.max };
      }
      if (item?.multiline === true) return { kind: "multiline" };
      return { kind: "text" };
    }

    // src/components/answers-form.jsx
    var h3 = import_react9.default.createElement;
    var Fragment6 = import_react9.default.Fragment;
    var { useEffect: useEffect3, useRef: useRef3 } = import_react9.default;
    function GrowingTextarea({ value, onChange }) {
      const ref = useRef3(null);
      useEffect3(() => {
        const element = ref.current;
        if (element === null) return;
        element.style.height = "auto";
        element.style.height = `${element.scrollHeight}px`;
      }, [value]);
      return /* @__PURE__ */ h3(
        "textarea",
        {
          ref,
          rows: 1,
          style: {
            ...S.input,
            width: "420px",
            flex: "none",
            lineHeight: 1.5,
            resize: "none",
            overflow: "hidden"
          },
          value,
          onChange: (event) => onChange(event.target.value === "" ? void 0 : event.target.value)
        }
      );
    }
    function AnswerInput({ item, field, onScore }) {
      const widget = answerWidget(item);
      const value = field.state.value;
      const set = (next) => onScore(item.text, next);
      const shown = value === void 0 || value === null ? "" : value;
      if (widget.kind === "choice") {
        return /* @__PURE__ */ h3(
          "select",
          {
            style: S.select,
            value: String(shown),
            onChange: (event) => set(event.target.value === "" ? void 0 : event.target.value)
          },
          /* @__PURE__ */ h3("option", { value: "" }, "（未填）"),
          widget.options.map((option) => /* @__PURE__ */ h3("option", { key: option, value: option }, option))
        );
      }
      if (widget.kind === "buttons") {
        return /* @__PURE__ */ h3("div", { style: S.likert }, widget.values.map((candidate) => /* @__PURE__ */ h3(
          "button",
          {
            key: candidate,
            style: candidate === value ? S.likertOn : S.likertOff,
            onClick: () => set(candidate)
          },
          candidate
        )), /* @__PURE__ */ h3("button", { style: S.likertOff, title: "退回未填", onClick: () => set(void 0) }, "✕"));
      }
      if (widget.kind === "number") {
        return /* @__PURE__ */ h3(
          "input",
          {
            style: { ...S.input, width: "96px", flex: "none" },
            type: "number",
            min: widget.min,
            max: widget.max,
            value: shown,
            onChange: (event) => set(event.target.value === "" ? void 0 : Number(event.target.value))
          }
        );
      }
      if (widget.kind === "multiline") {
        return /* @__PURE__ */ h3(GrowingTextarea, { value: shown, onChange: set });
      }
      return /* @__PURE__ */ h3(
        "input",
        {
          style: { ...S.input, width: "220px", flex: "none" },
          value: shown,
          onChange: (event) => set(event.target.value === "" ? void 0 : event.target.value)
        }
      );
    }
    function groupKeyOf(item, key) {
      if (Array.isArray(key)) return key.map((one) => item[one] ?? "").join("");
      return item[key];
    }
    function parseGroupField(field) {
      if (field === "") return null;
      const parsed = JSON.parse(field);
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    function AnswersForm({
      questionnaire,
      answers,
      formValues,
      fieldNameOf: fieldNameOf2,
      form,
      catalog,
      newName,
      newLocale,
      newError,
      answerGroupField,
      focusIndex,
      onNewName,
      onNewLocale,
      onCreate,
      onGroupField,
      onFocus,
      onScore
    }) {
      const answered = (item) => formValues[fieldNameOf2(item.text)] !== void 0;
      return /* @__PURE__ */ h3("div", { style: S.section }, /* @__PURE__ */ h3("div", { style: { ...S.dim, marginBottom: "6px" } }, "问卷 · ", questionnaire?.name ?? "（还没做）", answers.length > 0 ? ` · 已答 ${answers.filter(answered).length}/${answers.length}` : ""), questionnaire ? /* @__PURE__ */ h3("div", { style: { ...S.dim, whiteSpace: "pre-wrap", lineHeight: 1.6, marginBottom: "10px" } }, questionnaire.description) : null, answers.length === 0 ? /* @__PURE__ */ h3("div", null, /* @__PURE__ */ h3("p", { style: S.dim }, "这份 self 还没有作答。可以从一份问卷开始——题目由适配器给,抄进来之后就独立了。"), /* @__PURE__ */ h3("div", { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } }, /* @__PURE__ */ h3("select", { style: S.select, value: newName, onChange: (event) => onNewName(event.target.value) }, catalog.length === 0 ? /* @__PURE__ */ h3("option", { value: "" }, "（没有已注册的问卷）") : null, catalog.map((entry) => /* @__PURE__ */ h3("option", { key: entry.name, value: entry.name }, entry.name))), /* @__PURE__ */ h3(
        "input",
        {
          style: { ...S.input, width: "90px" },
          value: newLocale,
          placeholder: "语言",
          onChange: (event) => onNewLocale(event.target.value)
        }
      ), /* @__PURE__ */ h3("button", { style: S.button, disabled: newName === "", onClick: onCreate }, "从这份问卷新建")), newError ? /* @__PURE__ */ h3("p", { style: { ...S.dim, color: T.danger } }, newError) : null) : /* @__PURE__ */ h3(Fragment6, null, /* @__PURE__ */ h3("div", { style: S.grid }, answers.map((item, index) => {
        const value = formValues[fieldNameOf2(item.text)];
        const filled = value !== void 0 && value !== null;
        return /* @__PURE__ */ h3(
          "div",
          {
            key: index,
            title: `${item.text}${filled ? ` = ${value}` : "（未填）"}`,
            style: filled ? S.cellOn : S.cellOff,
            onClick: () => onFocus(index)
          }
        );
      })), /* @__PURE__ */ h3("div", { style: { ...S.dim, marginBottom: "8px" } }, "做题 · 按", /* @__PURE__ */ h3(
        "select",
        {
          style: S.select,
          value: answerGroupField,
          onChange: (event) => onGroupField(event.target.value)
        },
        (questionnaire?.groups ?? []).map((entry) => /* @__PURE__ */ h3("option", { key: entry.label, value: JSON.stringify(entry.key) }, entry.label)),
        /* @__PURE__ */ h3("option", { value: "" }, "不分组")
      ), "分组"), groupBy(
        answers.map((item, index) => ({ item, index })),
        ({ item }) => {
          const keys = parseGroupField(answerGroupField);
          if (keys === null) return "";
          return keys.map((one) => groupKeyOf(item, one)).join(" / ");
        }
      ).map(({ key, label, members }) => /* @__PURE__ */ h3("div", { key, style: S.group }, /* @__PURE__ */ h3("div", { style: { ...S.dim, marginBottom: "4px" } }, label, " · 已答 ", members.filter(({ item }) => answered(item)).length, "/", members.length), members.map(({ item, index }) => /* @__PURE__ */ h3(
        "div",
        {
          key: index,
          id: `marduk-answer-${index}`,
          style: index === focusIndex ? { ...S.answerRow, ...S.answerRowFocus } : S.answerRow
        },
        /* @__PURE__ */ h3("div", { style: S.answerText, title: `${item.domain ?? ""}${item.facet ?? ""}${item.keyed ? ` / ${item.keyed}` : ""}` }, item.text),
        /* @__PURE__ */ h3(
          form.Field,
          {
            name: fieldNameOf2(item.text),
            children: (field) => /* @__PURE__ */ h3(AnswerInput, { item, field, onScore })
          }
        )
      ))))));
    }

    // src/components/convergence-panel.jsx
    var import_react10 = __toESM(require("react"), 1);
    var h4 = import_react10.default.createElement;
    var Fragment7 = import_react10.default.Fragment;
    function ConvergencePanel({
      convergence,
      generating,
      pendingSuggestions,
      perspectiveLabels,
      onRun,
      onAccept,
      onReject
    }) {
      return /* @__PURE__ */ h4("div", { style: S.section }, /* @__PURE__ */ h4("div", { style: { ...S.dim, marginBottom: "8px" } }, "收敛 · ", CONVERGENCE_STATE_LABELS[convergence.state] ?? convergence.state, pendingSuggestions > 0 ? ` · 待确认 ${pendingSuggestions} 条` : ""), /* @__PURE__ */ h4("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" } }, /* @__PURE__ */ h4("button", { style: S.button, disabled: generating, onClick: () => onRun("description_to_questionnaire") }, "描述 → 问卷建议"), /* @__PURE__ */ h4("button", { style: S.button, disabled: generating, onClick: () => onRun("questionnaire_to_description") }, "问卷 → 描述建议")), convergence.errorMessage ? /* @__PURE__ */ h4("p", { style: { ...S.dim, color: T.danger, marginBottom: "8px" } }, convergence.errorMessage) : null, convergence.suggestions.length === 0 ? /* @__PURE__ */ h4("p", { style: S.dim }, "还没有建议。") : convergence.suggestions.map((suggestion) => /* @__PURE__ */ h4("div", { key: suggestion.id, style: S.suggestion }, /* @__PURE__ */ h4("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ h4("div", { style: { wordBreak: "break-word" } }, describeSuggestion(suggestion, perspectiveLabels)), /* @__PURE__ */ h4("div", { style: { ...S.dim, marginTop: "2px" } }, suggestion.reason, ` · 置信度 ${Math.round((suggestion.confidence ?? 0) * 100)}%`, suggestion.status === "pending" ? "" : ` · ${suggestion.status === "accepted" ? "已接受" : "已拒绝"}`)), suggestion.status === "pending" ? /* @__PURE__ */ h4("div", { style: { display: "flex", gap: "4px", flex: "none" } }, /* @__PURE__ */ h4("button", { style: S.button, onClick: () => onAccept(suggestion) }, "接受"), /* @__PURE__ */ h4("button", { style: S.button, onClick: () => onReject(suggestion) }, "拒绝")) : null)));
    }

    // src/components/statements-form.jsx
    var import_react11 = __toESM(require("react"), 1);
    var h5 = import_react11.default.createElement;
    var Fragment8 = import_react11.default.Fragment;
    function StatementsForm({
      integrated,
      qa,
      groupField,
      perspectiveOrder,
      perspectiveLabels,
      onIntegrated,
      onQa,
      onAddQa,
      onRemoveQa,
      onGroupField
    }) {
      return /* @__PURE__ */ h5(Fragment8, null, /* @__PURE__ */ h5("div", { style: S.section }, /* @__PURE__ */ h5("div", { style: { ...S.dim, marginBottom: "6px" } }, "统合陈述", integrated.trim() === "" ? /* @__PURE__ */ h5("span", { style: { color: T.danger } }, " · 还没有,用上面的「问卷 → 描述建议」生成") : null), /* @__PURE__ */ h5(
        "textarea",
        {
          style: { ...S.input, minHeight: "150px", lineHeight: 1.6 },
          value: integrated,
          onChange: (event) => onIntegrated(event.target.value)
        }
      )), /* @__PURE__ */ h5("div", { style: S.section }, /* @__PURE__ */ h5("div", { style: { ...S.dim, marginBottom: "8px" } }, "陈述 · 共 ", qa.length, " 条 · 按", /* @__PURE__ */ h5(
        "select",
        {
          style: S.select,
          value: groupField,
          onChange: (event) => onGroupField(event.target.value)
        },
        /* @__PURE__ */ h5("option", { value: "perspective" }, "视角"),
        /* @__PURE__ */ h5("option", { value: "tag" }, "标签"),
        /* @__PURE__ */ h5("option", { value: "" }, "不分组")
      ), "分组"), groupBy(
        qa.map((item, index) => ({ item, index })),
        groupField === "" ? () => "" : ({ item }) => item[groupField],
        groupField === "perspective" ? perspectiveOrder : [],
        groupField === "perspective" ? perspectiveLabels : {}
      ).map(({ key, label, members }) => /* @__PURE__ */ h5("div", { key, style: S.group }, /* @__PURE__ */ h5("div", { style: { ...S.dim, marginBottom: "8px" } }, label, " · ", members.length, " 条", /* @__PURE__ */ h5(
        "button",
        {
          style: { ...S.button, marginLeft: "10px" },
          onClick: () => onAddQa(groupField, key)
        },
        "+ 加一条"
      )), members.map(({ item, index }) => /* @__PURE__ */ h5("div", { key: index, style: S.qa }, /* @__PURE__ */ h5(Field, { title: "问", value: item.q, onChange: (v) => onQa(index, { q: v }) }), /* @__PURE__ */ h5(Field, { title: "答", value: item.a, onChange: (v) => onQa(index, { a: v }) }), /* @__PURE__ */ h5("div", { style: S.row }, /* @__PURE__ */ h5("div", { style: { flex: 1 } }, /* @__PURE__ */ h5(Field, { title: "标签（可选）", value: item.tag, onChange: (v) => onQa(index, { tag: v }) })), /* @__PURE__ */ h5("div", { style: { flex: 1 } }, /* @__PURE__ */ h5(Field, { title: "失效条件（可选）", value: item.expires, onChange: (v) => onQa(index, { expires: v }) })), /* @__PURE__ */ h5("div", { style: { alignSelf: "flex-end", paddingBottom: "10px" } }, /* @__PURE__ */ h5("button", { style: S.button, onClick: () => onRemoveQa(index) }, "删除")))))))));
    }

    // src/components/subject-form.jsx
    var import_react12 = __toESM(require("react"), 1);
    var h6 = import_react12.default.createElement;
    var Fragment9 = import_react12.default.Fragment;
    function SubjectForm({ subject, stances, onSubject, onStances }) {
      return /* @__PURE__ */ h6(Fragment9, null, /* @__PURE__ */ h6("div", { style: S.row }, /* @__PURE__ */ h6("div", { style: { flex: 1 } }, /* @__PURE__ */ h6(Field, { title: "名字", value: subject.name, onChange: (v) => onSubject({ name: v }) })), /* @__PURE__ */ h6("div", { style: { width: "90px" } }, /* @__PURE__ */ h6(Field, { title: "年龄", type: "number", value: subject.age, onChange: (v) => onSubject({ age: Number(v) }) })), /* @__PURE__ */ h6("div", { style: { width: "90px" } }, /* @__PURE__ */ h6(Field, { title: "性别", value: subject.gender, onChange: (v) => onSubject({ gender: v }) }))), /* @__PURE__ */ h6("div", { style: S.row }, /* @__PURE__ */ h6("div", { style: { flex: 1 } }, /* @__PURE__ */ h6(Field, { title: "所属", value: subject.organization, onChange: (v) => onSubject({ organization: v }) })), /* @__PURE__ */ h6("div", { style: { flex: 1 } }, /* @__PURE__ */ h6(Field, { title: "角色", value: subject.role, onChange: (v) => onSubject({ role: v }) }))), /* @__PURE__ */ h6(Field, { title: "目标", value: subject.careerGoal, onChange: (v) => onSubject({ careerGoal: v }) }), /* @__PURE__ */ h6("div", { style: S.row }, /* @__PURE__ */ h6("div", { style: { flex: 1 } }, /* @__PURE__ */ h6(Field, { title: "职业", value: stances.profession, onChange: (v) => onStances({ profession: v }) })), /* @__PURE__ */ h6("div", { style: { flex: 1 } }, /* @__PURE__ */ h6(Field, { title: "主要社会关系", value: stances.primarySocialRelation, onChange: (v) => onStances({ primarySocialRelation: v }) })), /* @__PURE__ */ h6("div", { style: { flex: 1 } }, /* @__PURE__ */ h6(Field, { title: "自称", value: stances.selfName, onChange: (v) => onStances({ selfName: v }) }))));
    }

    // src/convergence.js
    var SUGGESTION_SOURCES = ["description_to_questionnaire", "questionnaire_to_description"];
    var SUGGESTION_STATUSES = ["pending", "accepted", "rejected"];
    var PERSPECTIVE_VALUES = ["superego", "ego", "id"];
    var ALLOWED_TRANSITIONS = {
      idle: ["generating", "ready", "error"],
      generating: ["ready", "error"],
      ready: ["applying", "done", "error"],
      applying: ["ready", "done", "error"],
      done: ["generating", "ready", "idle", "error"],
      error: ["idle", "generating", "ready"]
    };
    var DEFAULT_SEPARATOR = "\n\n";
    function timestamp(now) {
      return (now ?? /* @__PURE__ */ new Date()).toISOString();
    }
    function createEmptySession(now) {
      return { state: "idle", suggestions: [], updatedAt: timestamp(now) };
    }
    function restoreSession(raw, now) {
      const fallback = createEmptySession(now);
      if (raw === null || typeof raw !== "object") return fallback;
      const state = ALLOWED_TRANSITIONS[raw.state] === void 0 ? "idle" : raw.state;
      const suggestions = [];
      if (Array.isArray(raw.suggestions)) {
        for (const entry of raw.suggestions) {
          if (entry === null || typeof entry !== "object") continue;
          if (typeof entry.id !== "string" || entry.id === "") continue;
          if (!SUGGESTION_SOURCES.includes(entry.source)) continue;
          if (!SUGGESTION_STATUSES.includes(entry.status)) continue;
          if (entry.payload === null || typeof entry.payload !== "object") continue;
          suggestions.push({
            id: entry.id,
            source: entry.source,
            status: entry.status,
            confidence: Number.isFinite(entry.confidence) ? entry.confidence : 0,
            reason: typeof entry.reason === "string" ? entry.reason : "",
            payload: entry.payload,
            createdAt: typeof entry.createdAt === "string" ? entry.createdAt : timestamp(now)
          });
        }
      }
      const session = {
        state,
        suggestions,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : timestamp(now)
      };
      if (typeof raw.errorMessage === "string" && raw.errorMessage !== "") {
        session.errorMessage = raw.errorMessage;
      }
      return session;
    }
    function withState(session, state, errorMessage, now) {
      return { ...session, state, updatedAt: timestamp(now), errorMessage };
    }
    function transition(session, next, errorMessage, now) {
      const allowList = ALLOWED_TRANSITIONS[session.state];
      if (allowList === void 0 || !allowList.includes(next)) {
        return withState(session, "error", `非法状态迁移: ${session.state} -> ${next}`, now);
      }
      return withState(session, next, errorMessage, now);
    }
    function setSuggestions(session, suggestions, now) {
      return {
        ...session,
        state: suggestions.length > 0 ? "ready" : "done",
        suggestions,
        updatedAt: timestamp(now),
        errorMessage: void 0
      };
    }
    function updateSuggestionStatus(session, id, status, now) {
      return {
        ...session,
        suggestions: session.suggestions.map((entry) => entry.id === id ? { ...entry, status } : entry),
        updatedAt: timestamp(now)
      };
    }
    function countByStatus(session, status) {
      return session.suggestions.filter((entry) => entry.status === status).length;
    }
    function applySuggestionToAnswers(answers, suggestion) {
      const list = Array.isArray(answers) ? answers : [];
      if (suggestion?.payload?.kind !== "questionnaire_answer") return list.map((item) => ({ ...item }));
      const { text, score, onlyWhenUnanswered } = suggestion.payload;
      const index = list.findIndex((item) => item.text === text);
      if (index < 0) return list.map((item) => ({ ...item }));
      const current = list[index];
      if (onlyWhenUnanswered !== false && current.score !== void 0) {
        return list.map((item) => ({ ...item }));
      }
      const next = list.map((item) => ({ ...item }));
      const { score: _drop, ...rest } = current;
      next[index] = score === void 0 ? rest : { ...rest, score };
      return next;
    }
    function applySuggestionToStatements(statements, suggestion) {
      const current = statements ?? { integrated: "", qa: [] };
      const qa = Array.isArray(current.qa) ? current.qa : [];
      const payload = suggestion?.payload;
      if (payload === null || typeof payload !== "object") {
        return { ...current, qa: qa.map((item) => ({ ...item })) };
      }
      if (payload.kind === "description_append") {
        if (payload.field !== "integrated") return { ...current, qa: qa.map((item) => ({ ...item })) };
        const text = typeof payload.text === "string" ? payload.text.trim() : "";
        if (text === "") return { ...current, qa: qa.map((item) => ({ ...item })) };
        const existing = typeof current.integrated === "string" ? current.integrated.trim() : "";
        if (existing.includes(text)) return { ...current, qa: qa.map((item) => ({ ...item })) };
        const separator = typeof payload.separator === "string" ? payload.separator : DEFAULT_SEPARATOR;
        return {
          ...current,
          integrated: existing === "" ? text : `${existing}${separator}${text}`,
          qa: qa.map((item) => ({ ...item }))
        };
      }
      if (payload.kind === "qa_append") {
        const question = typeof payload.q === "string" ? payload.q.trim() : "";
        const answer = typeof payload.a === "string" ? payload.a.trim() : "";
        const perspective = payload.perspective;
        if (question === "" || answer === "" || !PERSPECTIVE_VALUES.includes(perspective)) {
          return { ...current, qa: qa.map((item) => ({ ...item })) };
        }
        const duplicated = qa.some((item) => item.perspective === perspective && item.q === question && item.a === answer);
        if (duplicated) return { ...current, qa: qa.map((item) => ({ ...item })) };
        return { ...current, integrated: current.integrated, qa: [...qa, { q: question, a: answer, perspective }] };
      }
      return { ...current, qa: qa.map((item) => ({ ...item })) };
    }
    function dismissPendingForAnswer(session, answerText, now) {
      let touched = 0;
      const suggestions = session.suggestions.map((entry) => {
        if (entry.status !== "pending") return entry;
        if (entry.payload?.kind !== "questionnaire_answer") return entry;
        if (entry.payload.text !== answerText) return entry;
        touched += 1;
        return { ...entry, status: "rejected" };
      });
      if (touched === 0) return session;
      const dismissed = { ...session, suggestions, updatedAt: timestamp(now) };
      const next = dismissed.suggestions.some((entry) => entry.status === "pending") ? "ready" : "done";
      const applying = transition(dismissed, "applying", void 0, now);
      return transition(applying, next, void 0, now);
    }

    // src/client.jsx
    var h7 = import_react13.default.createElement;
    var Fragment10 = import_react13.default.Fragment;
    var { useCallback: useCallback2, useEffect: useEffect4, useMemo: useMemo4, useState: useState6 } = import_react13.default;
    function timeOfDay(at) {
      return `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
    }
    var BASE = "/marduk";
    var CONVERGENCE_DRAFT_PREFIX = "dsh-marduk.convergence.";
    function readConvergenceDraft(selfId) {
      try {
        const raw = window.localStorage.getItem(CONVERGENCE_DRAFT_PREFIX + selfId);
        return raw === null ? null : JSON.parse(raw);
      } catch {
        return null;
      }
    }
    function writeConvergenceDraft(selfId, session) {
      try {
        window.localStorage.setItem(CONVERGENCE_DRAFT_PREFIX + selfId, JSON.stringify(session));
      } catch {
      }
    }
    function SelfList({ data, onOpen, onCreate, onRefresh, onPublish, reload }) {
      return /* @__PURE__ */ h7("div", { style: S.page }, /* @__PURE__ */ h7("div", { style: S.head }, /* @__PURE__ */ h7("h3", { style: S.title }, "人格预设"), /* @__PURE__ */ h7("span", { style: S.dim }, data.personas.length, " 份描述 · ", data.selves.length, " 个主体"), /* @__PURE__ */ h7("span", { style: { flex: 1 } }), /* @__PURE__ */ h7("button", { style: S.button, onClick: onRefresh }, "刷新来源"), /* @__PURE__ */ h7("button", { style: S.button, onClick: onCreate }, "+ 新建")), /* @__PURE__ */ h7(PresetBindings, { data, reload }), data.personas.filter((item) => item.source.format !== "DSH-SELF-v1").map((item) => /* @__PURE__ */ h7(PersonaText, { key: item.key, item, reload })), data.injection?.filter((item) => item.delta > 0).map((item) => /* @__PURE__ */ h7("details", { key: item.key, style: S.card }, /* @__PURE__ */ h7("summary", null, item.name, " · ", item.presets.join("、") || "会话来源", " · 变化跨度 ", item.delta, " 字 · ", item.state === "review" ? "超过上限，待确认" : item.state === "accumulating" ? "等待累积" : item.state === "ready" ? "下一轮生效" : item.state === "error" ? "发布快照写入失败" : `等待至 ${new Date(item.nextAt).toLocaleString()}`), /* @__PURE__ */ h7("pre", { style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } }, item.candidate), /* @__PURE__ */ h7("button", { style: S.button, onClick: () => onPublish(item) }, "确认发布此版本"))), data.rejected?.map((item, i) => /* @__PURE__ */ h7("p", { key: i, style: S.problem }, item.selfId, "：", item.message)), data.selves.map((self) => /* @__PURE__ */ h7("div", { key: self.id, style: S.card, onClick: () => onOpen(self.id) }, /* @__PURE__ */ h7("div", { style: S.cardHead }, /* @__PURE__ */ h7("span", { style: S.name }, self.name), /* @__PURE__ */ h7("span", { style: S.tag }, self.id), /* @__PURE__ */ h7("span", { style: S.tag }, self.type), self.source && /* @__PURE__ */ h7("span", { style: S.tag }, self.source.provider, " · ", self.source.writable ? "可编辑" : "只读"), self.role ? /* @__PURE__ */ h7("span", { style: S.tag }, self.role) : null), /* @__PURE__ */ h7("div", { style: { ...S.dim, marginTop: "6px" } }, "绑定的 preset：", self.bindings.length === 0 ? "（还没有）" : self.bindings.map((binding) => binding.filter === void 0 ? binding.preset : `${binding.preset}[${(binding.filter.perspectives ?? []).join("/")}]`).join("、")))), data.personas.length === 0 ? /* @__PURE__ */ h7("p", { style: S.dim }, "可以新建本地主体，或从已注册的人格来源添加正文。") : null, data.problems.length > 0 ? /* @__PURE__ */ h7("div", { style: S.section }, /* @__PURE__ */ h7("div", { style: { ...S.dim, marginBottom: "6px" } }, "来源异常"), data.problems.map((item, index) => /* @__PURE__ */ h7("p", { key: index, style: S.problem }, item.selfId ?? "(根目录)", " ", item.field, ": ", item.message))) : null);
    }
    function SelfEditor({ selfId, onBack, onSaved }) {
      const [doc, setDoc] = useState6(null);
      const [error, setError] = useState6("");
      useEffect4(() => {
        getJson(`${BASE}/self.json?id=${encodeURIComponent(selfId)}`).then(setDoc, (e) => setError(e.message));
      }, [selfId]);
      if (error) return /* @__PURE__ */ h7("div", { style: S.page }, /* @__PURE__ */ h7("button", { style: S.button, onClick: onBack }, "← 列表"), error);
      if (doc === null) return /* @__PURE__ */ h7("div", { style: S.page }, /* @__PURE__ */ h7("p", { style: S.dim }, "载入中…"));
      if (doc.source && !doc.source.writable) return /* @__PURE__ */ h7("div", { style: S.page }, /* @__PURE__ */ h7("button", { style: S.button, onClick: onBack }, "← 列表"), " ", doc.source.provider, " · 只读档案", /* @__PURE__ */ h7("pre", { style: { whiteSpace: "pre-wrap" } }, JSON.stringify(doc, null, 2)));
      return /* @__PURE__ */ h7(SelfForm, { selfId, doc, setDoc, onBack, onSaved });
    }
    function SelfForm({ selfId, doc, setDoc, onBack, onSaved }) {
      const [problems, setProblems] = useState6([]);
      const [schema, setSchema] = useState6(null);
      const [groupField, setGroupField] = useState6("perspective");
      const [answerGroupField, setAnswerGroupField] = useState6(
        () => doc.questionnaire?.groups?.[0] === void 0 ? "" : JSON.stringify(doc.questionnaire.groups[0].key)
      );
      const [focusIndex, setFocusIndex] = useState6(null);
      const [catalog, setCatalog] = useState6([]);
      const [newName, setNewName] = useState6("");
      const [newLocale, setNewLocale] = useState6("en");
      const [newError, setNewError] = useState6("");
      const [convergence, setConvergence] = useState6(() => restoreSession(readConvergenceDraft(selfId)));
      const form = useForm({ defaultValues: toFormValues(doc.answers ?? []) });
      const formValues = useStore(form.store, (state) => state.values);
      useEffect4(() => {
        getJson(`${BASE}/schema.json`).then(setSchema).catch(() => setSchema(null));
      }, []);
      useEffect4(() => {
        getJson(`${BASE}/questionnaires.json`).then((payload) => {
          const list = payload.questionnaires ?? [];
          setCatalog(list);
          setNewName((current) => current || list[0]?.name || "");
        }).catch(() => setCatalog([]));
      }, []);
      useEffect4(() => {
        writeConvergenceDraft(selfId, convergence);
      }, [selfId, convergence]);
      const setSubject = useCallback2((patch) => {
        setDoc((current) => ({ ...current, subject: { ...current.subject, ...patch } }));
      }, []);
      const setStances = useCallback2((patch) => {
        setDoc((current) => ({
          ...current,
          subject: { ...current.subject, cognitiveStances: { ...current.subject.cognitiveStances, ...patch } }
        }));
      }, []);
      const setIntegrated = useCallback2((text) => {
        setDoc((current) => ({ ...current, statements: { ...current.statements, integrated: text } }));
      }, []);
      const setAnswerScore = useCallback2((itemText, score) => {
        const name = fieldNameOf(itemText);
        if (score === void 0) form.deleteField(name);
        else form.setFieldValue(name, score);
        if (score !== void 0) {
          setConvergence((current) => dismissPendingForAnswer(current, itemText));
        }
      }, [form]);
      const setQa = useCallback2((index, patch) => {
        setDoc((current) => {
          const qa = current.statements.qa.map((item, at) => at === index ? { ...item, ...patch } : item);
          return { ...current, statements: { ...current.statements, qa } };
        });
      }, []);
      const addQa = useCallback2((field, value) => {
        setDoc((current) => ({
          ...current,
          statements: {
            ...current.statements,
            qa: [...current.statements.qa, { q: "", a: "", ...field ? { [field]: value } : {} }]
          }
        }));
      }, []);
      const removeQa = useCallback2((index) => {
        setDoc((current) => ({
          ...current,
          statements: { ...current.statements, qa: current.statements.qa.filter((_, at) => at !== index) }
        }));
      }, []);
      const createQuestionnaire = useCallback2(async () => {
        setNewError("");
        const outcome = await postJson(`${BASE}/questionnaire-items.json`, {
          name: newName,
          locale: newLocale
        });
        if (!Array.isArray(outcome.items)) {
          setNewError(outcome.error ?? "拿不到题目清单");
          return;
        }
        setDoc((current) => ({
          ...current,
          questionnaire: { name: outcome.name, description: outcome.description ?? "", groups: outcome.groups },
          answers: outcome.items.map(({ text, ...attributes }) => ({ text, ...attributes }))
        }));
        setFocusIndex(null);
      }, [newName, newLocale]);
      const runConvergence = useCallback2(async (direction) => {
        setConvergence((current) => transition(current, "generating"));
        const outcome = await postJson(`${BASE}/converge.json`, { id: selfId, direction });
        setConvergence((current) => {
          if (!Array.isArray(outcome.suggestions)) {
            const back = transition(current, "ready");
            return transition(back, "error", outcome.error ?? "没拿到建议");
          }
          return setSuggestions(current, outcome.suggestions);
        });
      }, [selfId]);
      const acceptSuggestion = useCallback2((suggestion) => {
        if (suggestion.payload?.kind === "questionnaire_answer") {
          form.setFieldValue(fieldNameOf(suggestion.payload.text), suggestion.payload.score);
        }
        setDoc((current) => suggestion.payload?.kind === "questionnaire_answer" ? { ...current, answers: applySuggestionToAnswers(current.answers ?? [], suggestion) } : { ...current, statements: applySuggestionToStatements(current.statements, suggestion) });
        setConvergence((current) => updateSuggestionStatus(current, suggestion.id, "accepted"));
      }, [form]);
      const rejectSuggestion = useCallback2((suggestion) => {
        setConvergence((current) => updateSuggestionStatus(current, suggestion.id, "rejected"));
      }, []);
      const SAVE_DEBOUNCE_MS = 600;
      const [saveState, setSaveState] = useState6("saved");
      const [savedAt, setSavedAt] = useState6(null);
      const pending = useMemo4(
        () => doc.answers === void 0 ? doc : { ...doc, answers: applyFormValues(doc.answers, formValues) },
        [doc, formValues]
      );
      const revision = import_react13.default.useRef(doc.revision);
      const saves = import_react13.default.useRef(Promise.resolve());
      const initial = JSON.stringify(pending);
      const queued = import_react13.default.useRef(initial);
      const settled = import_react13.default.useRef(initial);
      const desired = import_react13.default.useRef(queued.current);
      useEffect4(() => {
        const key = initial;
        desired.current = key;
        if (key === queued.current) {
          if (key === settled.current) setSaveState("saved");
          return;
        }
        setSaveState("saving");
        const timer = setTimeout(() => {
          queued.current = key;
          settled.current = null;
          saves.current = saves.current.then(async () => {
            setSaveState("saving");
            let outcome;
            try {
              outcome = await postJson(`${BASE}/self.json`, { id: selfId, self: pending, revision: revision.current });
            } catch (error) {
              setProblems([{ field: "保存", message: `请求没成功:${error?.message ?? error}` }]);
              setSaveState("failed");
              return;
            }
            if (outcome?.ok !== true) {
              const listed = Array.isArray(outcome?.problems) ? outcome.problems : [];
              setProblems(listed.length > 0 ? listed : [{ field: "保存", message: outcome?.error ?? `宿主没接受:${JSON.stringify(outcome)}` }]);
              setSaveState("failed");
              return;
            }
            revision.current = outcome.revision;
            if (key === queued.current) settled.current = key;
            if (key !== desired.current) return;
            setProblems([]);
            setSaveState("saved");
            setSavedAt(/* @__PURE__ */ new Date());
            onSaved();
          });
        }, SAVE_DEBOUNCE_MS);
        return () => clearTimeout(timer);
      }, [initial, pending, selfId, onSaved]);
      const stances = doc.subject.cognitiveStances ?? {};
      const answers = doc.answers ?? [];
      const perspectiveLabels = Object.fromEntries(
        (schema?.perspectives ?? []).map((entry) => [entry.id, entry.description])
      );
      const pendingSuggestions = countByStatus(convergence, "pending");
      const generating = convergence.state === "generating" || convergence.state === "applying";
      return /* @__PURE__ */ h7("div", { style: S.page }, /* @__PURE__ */ h7("div", { style: S.head }, /* @__PURE__ */ h7("button", { style: S.button, disabled: saveState === "saving", onClick: onBack }, "← 列表"), doc.source && /* @__PURE__ */ h7("span", { style: S.dim }, doc.source.provider, " · ", doc.source.id), /* @__PURE__ */ h7("h3", { style: S.title }, doc.subject.name), /* @__PURE__ */ h7("span", { style: S.dim }, selfId, " · ", doc.subject.type), /* @__PURE__ */ h7("span", { style: { flex: 1 } }), /* @__PURE__ */ h7("span", { style: saveState === "saved" ? { ...S.dim, color: T.success } : S.dim }, saveState === "saving" ? "保存中…" : saveState === "failed" ? "没存上" : savedAt === null ? "" : `已保存 · ${timeOfDay(savedAt)}`)), problems.map((item, index) => /* @__PURE__ */ h7("p", { key: index, style: S.problem }, item.field, ": ", item.message)), /* @__PURE__ */ h7(
        SubjectForm,
        {
          subject: doc.subject,
          stances,
          onSubject: setSubject,
          onStances: setStances
        }
      ), /* @__PURE__ */ h7(
        AnswersForm,
        {
          questionnaire: doc.questionnaire,
          answers,
          formValues,
          fieldNameOf,
          form,
          catalog,
          newName,
          newLocale,
          newError,
          answerGroupField,
          focusIndex,
          onNewName: setNewName,
          onNewLocale: setNewLocale,
          onCreate: createQuestionnaire,
          onGroupField: setAnswerGroupField,
          onFocus: (index) => {
            setFocusIndex(index);
            document.getElementById(`marduk-answer-${index}`)?.scrollIntoView({ block: "center" });
          },
          onScore: setAnswerScore
        }
      ), /* @__PURE__ */ h7(
        ConvergencePanel,
        {
          convergence,
          generating,
          pendingSuggestions,
          perspectiveLabels,
          onRun: runConvergence,
          onAccept: acceptSuggestion,
          onReject: rejectSuggestion
        }
      ), /* @__PURE__ */ h7(
        StatementsForm,
        {
          integrated: doc.statements.integrated,
          qa: doc.statements.qa,
          groupField,
          perspectiveOrder: schema?.perspectiveOrder ?? [],
          perspectiveLabels: Object.fromEntries(
            (schema?.perspectives ?? []).map((entry) => [entry.id, entry.description])
          ),
          onIntegrated: setIntegrated,
          onQa: setQa,
          onAddQa: addQa,
          onRemoveQa: removeQa,
          onGroupField: setGroupField
        }
      ));
    }
    function PersonaPanel() {
      const [data, setData] = useState6(null);
      const [opened, setOpened] = useState6(null);
      const reload = useCallback2(async () => {
        setData(await getJson(`${BASE}/selves.json`));
      }, []);
      const sync = async (action, body = {}) => {
        try {
          const result = await postJson(`${BASE}/${action}.json`, body);
          if (!Array.isArray(result.selves)) throw new Error(result.error ?? "未取得档案");
          setData(result);
          notifyBindings();
        } catch (error) {
          window.alert(error.message);
        }
      };
      useEffect4(() => {
        reload();
      }, [reload]);
      const create = useCallback2(async () => {
        const input = window.prompt("新 self 的 id\n(小写字母、数字、连字符)");
        if (input === null) return;
        const id = input.trim();
        if (id === "") return;
        const outcome = await postJson(`${BASE}/self.json`, {
          id,
          self: {
            schemaVersion: "DSH-SELF-v1",
            subject: { id, name: id, type: "ai_agent" },
            statements: { integrated: "", qa: [] }
          }
        });
        if (!outcome.ok) {
          window.alert(`建不了:
    ${(outcome.problems ?? []).map((item) => `${item.field}: ${item.message}`).join("\n")}`);
          return;
        }
        await reload();
        setOpened(id);
      }, [reload]);
      if (opened !== null) {
        return /* @__PURE__ */ h7(SelfEditor, { selfId: opened, onBack: () => setOpened(null), onSaved: reload });
      }
      if (data === null) return /* @__PURE__ */ h7("div", { style: S.page }, /* @__PURE__ */ h7("p", { style: S.dim }, "载入中…"));
      return /* @__PURE__ */ h7(
        SelfList,
        {
          data,
          reload,
          onOpen: setOpened,
          onCreate: create,
          onRefresh: () => sync("refresh"),
          onPublish: ({ preset, candidate, key }) => sync("publish", { preset, candidate, channel: key })
        }
      );
    }
    var client_default = {
      name: "dsh-marduk-client",
      inject: ["slots", "sessions"],
      apply(ctx) {
        ctx.effect(() => {
          const style = document.createElement("style");
          style.textContent = session_persona_default;
          document.head.append(style);
          return () => style.remove();
        }, "dsh-marduk: session persona styles");
        ctx.effect(() => ctx.slots.inject("conversation.hero.options", () => ctx.slots.register(
          { name: "conversation.hero.options", id: "marduk-hero-persona", order: 52 },
          (props) => HeroPersona({ ...props, list: ctx.sessions?.list })
        )));
        ctx.effect(() => ctx.slots.inject("conversation.session.header.utilities", () => ctx.slots.register(
          { name: "conversation.session.header.utilities", id: "marduk-session-persona", order: 52 },
          (props) => SessionPersona({ ...props, list: ctx.sessions?.list })
        )));
        ctx.effect(() => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register(
          { name: "sidebar.panellist", id: "persona", order: 10, label: () => "人格预设" },
          PersonaIcon
        )));
        ctx.effect(() => ctx.slots.inject("main", () => ctx.slots.register(
          { name: "main", key: "persona" },
          PersonaPanel
        )));
      }
    };
    /*! Bundled license information:

    use-sync-external-store/cjs/use-sync-external-store-shim.development.js:
      (**
       * @license React
       * use-sync-external-store-shim.development.js
       *
       * Copyright (c) Meta Platforms, Inc. and affiliates.
       *
       * This source code is licensed under the MIT license found in the
       * LICENSE file in the root directory of this source tree.
       *)

    use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.development.js:
      (**
       * @license React
       * use-sync-external-store-shim/with-selector.development.js
       *
       * Copyright (c) Meta Platforms, Inc. and affiliates.
       *
       * This source code is licensed under the MIT license found in the
       * LICENSE file in the root directory of this source tree.
       *)
    */

    // 入口是 ESM(export default),打包成 CJS 之后插件挂在 .default 上。
    // 这不是兜底,是 ESM 与 CJS 之间必要的那一步互操作 —— 不拆的话加载器拿不到 apply。
    var mod = module.exports;
    return mod && mod.default !== undefined ? mod.default : mod;
  },
});
