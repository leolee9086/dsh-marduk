// src/components/convergence-panel.jsx —— 双向收敛那一节
//
// 对应 s-forge 参考里的 `PersonaSeedConvergencePanel.vue` + `PersonaSeedSuggestionList.vue`。
//
// 收敛**只产出待确认的建议,绝不写回** —— 写回是人一条条点接受的事。
// 所以这里的形状是:一个状态、两个按钮、一串建议,每条两个按钮。

import React from "react";

import { CONVERGENCE_STATE_LABELS, describeSuggestion, S, T } from "../ui.jsx";

const h = React.createElement;
// 这个文件目前没有用 `<>`,但规矩是**每个有 JSX 的文件都绑上这两个名字** ——
// 靠"这个文件用不用得着"来判断,迟早会漏。
const Fragment = React.Fragment;

/**
 * @param convergence - 收敛会话:`{ state, suggestions, errorMessage }`。
 * @param generating - 正在生成中(两个按钮都要禁掉)。
 * @param pendingSuggestions - 还没处理的条数。
 * @param perspectiveLabels - 视角 id → 描述,来自宿主的属性描述表。
 * @param onRun - `(方向)`;方向见 `convergence-run.js` 的 `DIRECTIONS`。
 * @param onAccept / onReject - 接受 / 拒绝一条建议。
 */
export function ConvergencePanel({
  convergence, generating, pendingSuggestions, perspectiveLabels, onRun, onAccept, onReject,
}) {
  return (
    <div style={S.section}>
      <div style={{ ...S.dim, marginBottom: "8px" }}>
        收敛 · {CONVERGENCE_STATE_LABELS[convergence.state] ?? convergence.state}
        {pendingSuggestions > 0 ? ` · 待确认 ${pendingSuggestions} 条` : ""}
      </div>

      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" }}>
        <button style={S.button} disabled={generating} onClick={() => onRun("description_to_questionnaire")}>
          描述 → 问卷建议
        </button>
        <button style={S.button} disabled={generating} onClick={() => onRun("questionnaire_to_description")}>
          问卷 → 描述建议
        </button>
      </div>

      {convergence.errorMessage ? (
        <p style={{ ...S.dim, color: T.danger, marginBottom: "8px" }}>{convergence.errorMessage}</p>
      ) : null}

      {convergence.suggestions.length === 0 ? (
        <p style={S.dim}>还没有建议。</p>
      ) : (
        convergence.suggestions.map((suggestion) => (
          <div key={suggestion.id} style={S.suggestion}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ wordBreak: "break-word" }}>{describeSuggestion(suggestion, perspectiveLabels)}</div>
              <div style={{ ...S.dim, marginTop: "2px" }}>
                {suggestion.reason}
                {` · 置信度 ${Math.round((suggestion.confidence ?? 0) * 100)}%`}
                {suggestion.status === "pending"
                  ? ""
                  : ` · ${suggestion.status === "accepted" ? "已接受" : "已拒绝"}`}
              </div>
            </div>
            {suggestion.status === "pending" ? (
              <div style={{ display: "flex", gap: "4px", flex: "none" }}>
                <button style={S.button} onClick={() => onAccept(suggestion)}>接受</button>
                <button style={S.button} onClick={() => onReject(suggestion)}>拒绝</button>
              </div>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}
