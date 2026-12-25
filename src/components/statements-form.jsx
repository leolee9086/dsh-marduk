// src/components/statements-form.jsx —— 自述:一段统合陈述 + 一堆问答对
//
// 对应 s-forge 参考里的 `PersonaSeedDescriptionsForm.vue`。
// (参考那边是"三轨描述 + 统合描述"四段文字;马杜克把前三轨拆成了问答对,
//  所以这里是一段文字 + 按视角分组的问答对。)
//
// 分组**是一种查询,不是布局**:按哪个字段分组是上面选出来的,组从数据里长出来。

import React from "react";

import { Field, groupBy, S, T } from "../ui.jsx";

const h = React.createElement;
// 用了 `<>` 就必须绑它 —— esbuild 生成的是裸的 `Fragment(...)` 引用,
// 少绑的后果不是编译报错,是**打开这张卡片界面直接空白**。
const Fragment = React.Fragment;

/**
 * @param integrated - 统合陈述那一段文字。
 * @param qa - 问答对数组,每条自带 perspective。
 * @param groupField - 按哪个字段分组:`perspective` / `tag` / `""`(不分组)。
 * @param perspectiveOrder - 视角的优先顺序,来自宿主的属性描述表。
 * @param perspectiveLabels - 视角 id → 描述,同样来自宿主。
 * @param onIntegrated - 改统合陈述。
 * @param onQa - 改第 index 条的某些字段。
 * @param onAddQa - 在某个分组下加一条。
 * @param onRemoveQa - 删第 index 条。
 * @param onGroupField - 换分组字段。
 */
export function StatementsForm({
  integrated, qa, groupField, perspectiveOrder, perspectiveLabels,
  onIntegrated, onQa, onAddQa, onRemoveQa, onGroupField,
}) {
  return (
    <>
      <div style={S.section}>
        <div style={{ ...S.dim, marginBottom: "6px" }}>
          统合陈述
          {/*
            空着的时候要说出来。哥的规矩:「如果统合描述空缺,那么就需要首先填写」——
            三视角问答对是碎片,统合陈述把它们收拢成一个人;它空着,这份档案就是残的。
            提示只写"现在什么状态"和"去哪儿做",不解释为什么。
          */}
          {integrated.trim() === ""
            ? <span style={{ color: T.danger }}> · 还没有,用上面的「问卷 → 描述建议」生成</span>
            : null}
        </div>
        <textarea
          style={{ ...S.input, minHeight: "150px", lineHeight: 1.6 }}
          value={integrated}
          onChange={(event) => onIntegrated(event.target.value)}
        />
      </div>

      <div style={S.section}>
        <div style={{ ...S.dim, marginBottom: "8px" }}>
          陈述 · 共 {qa.length} 条 · 按
          <select
            style={S.select}
            value={groupField}
            onChange={(event) => onGroupField(event.target.value)}
          >
            <option value="perspective">视角</option>
            <option value="tag">标签</option>
            <option value="">不分组</option>
          </select>
          分组
        </div>

        {groupBy(
          qa.map((item, index) => ({ item, index })),
          groupField === "" ? () => "" : ({ item }) => item[groupField],
          groupField === "perspective" ? perspectiveOrder : [],
          groupField === "perspective" ? perspectiveLabels : {},
        ).map(({ key, label, members }) => (
          <div key={key} style={S.group}>
            <div style={{ ...S.dim, marginBottom: "8px" }}>
              {label} · {members.length} 条
              <button
                style={{ ...S.button, marginLeft: "10px" }}
                onClick={() => onAddQa(groupField, key)}
              >
                + 加一条
              </button>
            </div>
            {members.map(({ item, index }) => (
              <div key={index} style={S.qa}>
                <Field title="问" value={item.q} onChange={(v) => onQa(index, { q: v })} />
                <Field title="答" value={item.a} onChange={(v) => onQa(index, { a: v })} />
                <div style={S.row}>
                  <div style={{ flex: 1 }}>
                    <Field title="标签（可选）" value={item.tag} onChange={(v) => onQa(index, { tag: v })} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <Field title="失效条件（可选）" value={item.expires} onChange={(v) => onQa(index, { expires: v })} />
                  </div>
                  <div style={{ alignSelf: "flex-end", paddingBottom: "10px" }}>
                    <button style={S.button} onClick={() => onRemoveQa(index)}>删除</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
