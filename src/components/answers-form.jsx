// src/components/answers-form.jsx —— 问卷作答那一节
//
// 对应 s-forge 参考里的 `CompositeRating.vue`(问卷作答)。
//
// 这里有三件事,它们是一件事的三个层次:
//   ① 问卷是什么(名字 + 描述)—— 描述来自 self 里抄下来的那份,不是现问适配器要
//   ② 一眼看出哪里还空着(网格,一格一题)
//   ③ 逐题作答 —— **控件由 `answerWidget()` 从条目属性推出来**,不是写死的
//
// 值**从表单引擎的 field 上来**,不从 doc 上来:引擎才是值的活来源。

import React from "react";

import { answerWidget } from "../answer-widget.js";
import { groupBy, S, T } from "../ui.jsx";

const h = React.createElement;
const Fragment = React.Fragment;
const { useEffect, useRef } = React;

/**
 * 多行文字。**高度跟着内容走** —— 短的时候就是一行,长了它自己撑开。
 *
 * 为什么不让条目声明"要几行":条目不知道答案会有多长(描述可能三行也可能三十行)。
 * 那是**长度**,不是分类。分类(单行/多行)由条目说,高度由这里算。
 */
function GrowingTextarea({ value, onChange }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    // 先收成 auto 再读 scrollHeight,否则只会越撑越大。
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      style={{
        ...S.input, width: "420px", flex: "none",
        lineHeight: 1.5, resize: "none", overflow: "hidden",
      }}
      value={value}
      onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}
    />
  );
}

/**
 * 一道题该用什么控件。
 *
 * 判断在 `answerWidget()` 里,是个**能测的纯函数**。早先这里写死 `[1,2,3,4,5]`,
 * 于是 DND 角色卡(阵营 / 3~18 的属性 / 姓名)根本渲染不出来。抽出去之后,
 * "一份角色卡会长出三种形态"这件事可以直接断言,不用靠谁拿眼睛看。
 *
 * @param item - 一条作答(带 text 和它自己的属性)。
 * @param field - 表单引擎给这个字段的 field。
 * @param onScore - `(题干, 值)`;值给 `undefined` 表示退回未填。
 */
function AnswerInput({ item, field, onScore }) {
  const widget = answerWidget(item);
  const value = field.state.value;
  const set = (next) => onScore(item.text, next);
  // 引擎里"没有这个值"是 undefined;界面上的空位统一按空串渲染。
  const shown = value === undefined || value === null ? "" : value;

  if (widget.kind === "choice") {
    return (
      <select
        style={S.select}
        value={String(shown)}
        onChange={(event) => set(event.target.value === "" ? undefined : event.target.value)}
      >
        <option value="">（未填）</option>
        {widget.options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    );
  }

  if (widget.kind === "buttons") {
    return (
      <div style={S.likert}>
        {widget.values.map((candidate) => (
          <button
            key={candidate}
            style={candidate === value ? S.likertOn : S.likertOff}
            onClick={() => set(candidate)}
          >
            {candidate}
          </button>
        ))}
        {/* 退回未填。未填是正当状态,所以要能改回去。 */}
        <button style={S.likertOff} title="退回未填" onClick={() => set(undefined)}>
          ✕
        </button>
      </div>
    );
  }

  if (widget.kind === "number") {
    return (
      <input
        style={{ ...S.input, width: "96px", flex: "none" }}
        type="number"
        min={widget.min}
        max={widget.max}
        value={shown}
        onChange={(event) => set(event.target.value === "" ? undefined : Number(event.target.value))}
      />
    );
  }

  if (widget.kind === "multiline") {
    return <GrowingTextarea value={shown} onChange={set} />;
  }

  return (
    <input
      style={{ ...S.input, width: "220px", flex: "none" }}
      value={shown}
      onChange={(event) => set(event.target.value === "" ? undefined : event.target.value)}
    />
  );
}

/**
 * 一个分组维度怎么从条目上取键。
 *
 * 声明里的 `key` 可能是**一个属性名**,也可能是**一串**(拼成一个键)。
 * 后者是给 IPIP 那种情况用的:`facet` 是 1~6 的数字、跨维度重号,
 * 所以子维度的键要 `["domain", "facet"]` 拼成 `N1`。
 * **这个规则来自声明,界面不特判某个键名叫 facet。**
 */
function groupKeyOf(item, key) {
  if (Array.isArray(key)) return key.map((one) => item[one] ?? "").join("");
  return item[key];
}

/** 选择器里那个值是序列化过的键(可能是字符串,也可能是数组)。 */
function parseGroupField(field) {
  if (field === "") return null;
  const parsed = JSON.parse(field);
  return Array.isArray(parsed) ? parsed : [parsed];
}

/**
 * @param questionnaire - `{ name, description, groups }`;没有就是还没做问卷。
 * @param answers - 条目清单(自带属性,抄进来之后就独立了)。
 * @param formValues - 表单引擎里当前的值,`{ 字段名: 值 }`。
 * @param fieldNameOf - 题干 → 字段名。
 * @param form - 表单引擎实例,用来挂 `form.Field`。
 * @param catalog - 已注册的问卷清单(从宿主来,不写死)。
 * @param newName / newLocale / newError - 新建问卷那三个输入和出错信息。
 * @param answerGroupField - 按哪个属性分组。
 * @param focusIndex - 网格点中的那一格。
 * @param onNewName / onNewLocale / onCreate - 新建问卷。
 * @param onGroupField / onFocus / onScore - 换分组 / 跳题 / 改一道题的分。
 */
export function AnswersForm({
  questionnaire, answers, formValues, fieldNameOf, form, catalog,
  newName, newLocale, newError, answerGroupField, focusIndex,
  onNewName, onNewLocale, onCreate, onGroupField, onFocus, onScore,
}) {
  const answered = (item) => formValues[fieldNameOf(item.text)] !== undefined;

  return (
    <div style={S.section}>
      <div style={{ ...S.dim, marginBottom: "6px" }}>
        问卷 · {questionnaire?.name ?? "（还没做）"}
        {answers.length > 0 ? ` · 已答 ${answers.filter(answered).length}/${answers.length}` : ""}
      </div>

      {questionnaire ? (
        <div style={{ ...S.dim, whiteSpace: "pre-wrap", lineHeight: 1.6, marginBottom: "10px" }}>
          {questionnaire.description}
        </div>
      ) : null}

      {answers.length === 0 ? (
        <div>
          <p style={S.dim}>这份 self 还没有作答。可以从一份问卷开始——题目由适配器给,抄进来之后就独立了。</p>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            <select style={S.select} value={newName} onChange={(event) => onNewName(event.target.value)}>
              {catalog.length === 0 ? <option value="">（没有已注册的问卷）</option> : null}
              {catalog.map((entry) => <option key={entry.name} value={entry.name}>{entry.name}</option>)}
            </select>
            <input
              style={{ ...S.input, width: "90px" }}
              value={newLocale}
              placeholder="语言"
              onChange={(event) => onNewLocale(event.target.value)}
            />
            <button style={S.button} disabled={newName === ""} onClick={onCreate}>
              从这份问卷新建
            </button>
          </div>
          {newError ? <p style={{ ...S.dim, color: T.danger }}>{newError}</p> : null}
        </div>
      ) : (
        <>
          {/* 一格一题。绿=已答,空=未作答。点一格跳到那一题。 */}
          <div style={S.grid}>
            {answers.map((item, index) => {
              const value = formValues[fieldNameOf(item.text)];
              const filled = value !== undefined && value !== null;
              return (
                <div
                  key={index}
                  title={`${item.text}${filled ? ` = ${value}` : "（未填）"}`}
                  style={filled ? S.cellOn : S.cellOff}
                  onClick={() => onFocus(index)}
                />
              );
            })}
          </div>

          <div style={{ ...S.dim, marginBottom: "8px" }}>
            做题 · 按
            <select
              style={S.select}
              value={answerGroupField}
              onChange={(event) => onGroupField(event.target.value)}
            >
              {/* 可选项**从声明长出来** —— 界面不知道"可以按维度分组",那是这份问卷的知识。 */}
              {(questionnaire?.groups ?? []).map((entry) => (
                <option key={entry.label} value={JSON.stringify(entry.key)}>{entry.label}</option>
              ))}
              <option value="">不分组</option>
            </select>
            分组
          </div>

          {groupBy(
            answers.map((item, index) => ({ item, index })),
            ({ item }) => {
              const keys = parseGroupField(answerGroupField);
              if (keys === null) return "";
              return keys.map((one) => groupKeyOf(item, one)).join(" / ");
            },
          ).map(({ key, label, members }) => (
            <div key={key} style={S.group}>
              <div style={{ ...S.dim, marginBottom: "4px" }}>
                {label} · 已答 {members.filter(({ item }) => answered(item)).length}/{members.length}
              </div>
              {members.map(({ item, index }) => (
                <div
                  key={index}
                  id={`marduk-answer-${index}`}
                  style={index === focusIndex ? { ...S.answerRow, ...S.answerRowFocus } : S.answerRow}
                >
                  <div style={S.answerText} title={`${item.domain ?? ""}${item.facet ?? ""}${item.keyed ? ` / ${item.keyed}` : ""}`}>
                    {item.text}
                  </div>
                  {/* 每道题挂一个字段。控件仍然由 answerWidget() 决定——引擎不管长什么样。 */}
                  <form.Field
                    name={fieldNameOf(item.text)}
                    children={(field) => <AnswerInput item={item} field={field} onScore={onScore} />}
                  />
                </div>
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
