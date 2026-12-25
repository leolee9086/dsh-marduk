// src/ui.jsx —— 界面共用的东西:主题令牌、样式表、几个原语、取数据
//
// 对应 s-forge 参考里的 `PersonaSeedPanel.css` 加它那几个共用原语:
// **样式集中在一处,组件只管结构。** 早先这些都长在 client.jsx 里,
// 于是每个组件都顺手写一堆行内覆盖,谁也说不清最终长什么样。

import React from "react";

const h = React.createElement;
const Fragment = React.Fragment;

/** 主题令牌,和产品其它面板保持一致。 */
export const T = {
  ink: "var(--dsw-alias-label-primary, #1f1f1f)",
  dim: "var(--dsw-alias-label-secondary, #757575)",
  border: "var(--dsw-alias-border-secondary, rgba(128,128,128,0.28))",
  hover: "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.10))",
  danger: "var(--dsw-alias-state-danger-primary, #c62828)",
  success: "var(--dsw-alias-state-success-primary, #2e7d32)",
};

export const S = {
  page: { padding: "16px 20px", height: "100%", overflow: "auto", color: T.ink, fontSize: "13px" },
  dim: { color: T.dim, fontSize: "12px" },
  head: { display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "14px" },
  title: { fontSize: "15px", fontWeight: 600, margin: 0 },
  card: {
    border: `1px solid ${T.border}`, borderRadius: "10px", padding: "12px 14px",
    marginBottom: "10px", cursor: "pointer",
  },
  cardHead: { display: "flex", alignItems: "baseline", gap: "8px" },
  name: { fontSize: "14px", fontWeight: 600 },
  tag: {
    border: `1px solid ${T.border}`, borderRadius: "6px", padding: "1px 6px",
    fontSize: "11px", color: T.dim,
  },
  button: {
    height: "28px", padding: "0 12px", borderRadius: "7px", cursor: "pointer",
    border: `1px solid ${T.border}`, background: T.hover, color: T.ink,
    fontFamily: "inherit", fontSize: "12px",
  },
  label: { display: "block", marginBottom: "10px" },
  labelText: { display: "block", color: T.dim, fontSize: "11px", marginBottom: "3px" },
  select: {
    margin: "0 4px", padding: "1px 4px", borderRadius: "5px",
    border: `1px solid ${T.border}`, background: "transparent", color: T.ink,
    fontFamily: "inherit", fontSize: "12px",
  },
  group: { marginBottom: "14px" },
  suggestion: {
    display: "flex", alignItems: "flex-start", gap: "10px",
    border: `1px solid ${T.border}`, borderRadius: "8px",
    padding: "6px 8px", marginBottom: "6px",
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
    width: "24px", height: "22px", padding: 0, borderRadius: "6px", cursor: "pointer",
    border: `1px solid ${T.border}`, background: "transparent", color: T.dim,
    fontFamily: "inherit", fontSize: "12px",
  },
  likertOn: {
    width: "24px", height: "22px", padding: 0, borderRadius: "6px", cursor: "pointer",
    border: `1px solid ${T.ink}`, background: T.hover, color: T.ink,
    fontFamily: "inherit", fontSize: "12px", fontWeight: 600,
  },
  input: {
    width: "100%", boxSizing: "border-box", padding: "5px 8px", borderRadius: "7px",
    border: `1px solid ${T.border}`, background: "transparent", color: T.ink,
    fontFamily: "inherit", fontSize: "13px",
  },
  row: { display: "flex", gap: "10px" },
  section: { marginTop: "22px", borderTop: `1px solid ${T.border}`, paddingTop: "14px" },
  qa: { border: `1px solid ${T.border}`, borderRadius: "10px", padding: "10px 12px", marginBottom: "8px" },
  problem: { color: T.danger, fontSize: "12px", margin: "2px 0" },
};

/** 取 JSON。 */
export async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return await response.json();
}

/** 发 JSON。 */
export async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return await response.json();
}

/** 一个带标题的输入框。 */
export function Field({ title, value, onChange, type }) {
  return (
    <label style={S.label}>
      <span style={S.labelText}>{title}</span>
      <input
        style={S.input}
        type={type ?? "text"}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

/** 侧栏那格图标。只拿到 size 和 active,选中态自己画。 */
export function PersonaIcon({ size, active }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={active ? 2 : 1.6}
      strokeLinecap="round" strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20.5c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  );
}

/**
 * 按某个字段把条目分组。
 *
 * **分组是一种查询,不是一种布局。** 所以这里既不写死"有哪几组",也不写死顺序:
 *   - 组从数据里长出来(遇到什么值就有什么组)——数据里出现新值,界面照样渲染得出来
 *   - 顺序按 `order`(来自宿主的属性描述表);表里没有的值排在后面
 *   - 标签按 `labels` 给;没有就退回原值,不假装认识它
 *
 * 早先这里是 `PERSPECTIVES.map(...)` 加一份界面自己抄的标签常量(「职业我(超我)」之类)。
 * 那等于把数据的形状钉死在界面里:数据一变界面就不认,而且同一个文案两处各写一份、
 * 迟早漂移。**那些文案是对属性值的描述,属于数据,不属于界面。**
 *
 * @param items - 待分组的条目(任意形状)。
 * @param keyOf - 从条目取出分组键。
 * @param order - 组的优先顺序;不在里面的排在后面。
 * @param labels - 组键 → 显示名。
 * @returns `[{ key, label, members }]`。
 */
export function groupBy(items, keyOf, order = [], labels = {}) {
  const groups = new Map();
  for (const entry of items) {
    const key = keyOf(entry) ?? "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  const rank = (key) => {
    const at = order.indexOf(key);
    return at < 0 ? order.length : at;
  };
  return [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || String(a).localeCompare(String(b)))
    .map(([key, members]) => ({
      key,
      label: labels[key] ?? (key === "" ? "(未填)" : key),
      members,
    }));
}

/**
 * 收敛状态的显示名。
 * 认不出的状态原样显示——**不假装认识它**,那样出了问题反而看不出来。
 */
export const CONVERGENCE_STATE_LABELS = {
  idle: "还没跑过",
  generating: "生成中…",
  ready: "有建议待确认",
  applying: "写回中…",
  done: "没有待确认的了",
  error: "出错了",
};

/**
 * 一条建议会做什么——**用数据自己的话说**。
 *
 * 不另编一套术语:看到的是「问卷「杞人忧天」建议 5 分」,而不是 `questionnaire_answer`。
 * @param suggestion - 一条建议。
 * @param perspectiveLabels - 视角 id → 描述(来自宿主的属性描述表)。
 * @returns 一句话。
 */
export function describeSuggestion(suggestion, perspectiveLabels = {}) {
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
