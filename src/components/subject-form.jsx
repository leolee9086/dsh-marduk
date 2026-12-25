// src/components/subject-form.jsx —— 主体那几栏:这个人是谁
//
// 对应 s-forge 参考里的 `PersonaSeedSubjectForm.vue`。
// 只管**字段和布局**,不知道数据从哪来、往哪存 —— 那是上层的事。

import React from "react";

import { Field, S } from "../ui.jsx";

const h = React.createElement;
// 用了 `<>` 就必须绑它 —— esbuild 生成的是裸的 `Fragment(...)` 引用,
// 少绑的后果不是编译报错,是**打开这张卡片界面直接空白**。
const Fragment = React.Fragment;

/**
 * @param subject - `{ name, age, gender, organization, role, careerGoal }`。
 * @param stances - `{ profession, primarySocialRelation, selfName }`。
 * @param onSubject - 改 subject 上某个键。
 * @param onStances - 改 stances 上某个键。
 */
export function SubjectForm({ subject, stances, onSubject, onStances }) {
  return (
    <>
      <div style={S.row}>
        <div style={{ flex: 1 }}>
          <Field title="名字" value={subject.name} onChange={(v) => onSubject({ name: v })} />
        </div>
        <div style={{ width: "90px" }}>
          <Field title="年龄" type="number" value={subject.age} onChange={(v) => onSubject({ age: Number(v) })} />
        </div>
        <div style={{ width: "90px" }}>
          <Field title="性别" value={subject.gender} onChange={(v) => onSubject({ gender: v })} />
        </div>
      </div>

      <div style={S.row}>
        <div style={{ flex: 1 }}>
          <Field title="所属" value={subject.organization} onChange={(v) => onSubject({ organization: v })} />
        </div>
        <div style={{ flex: 1 }}>
          <Field title="角色" value={subject.role} onChange={(v) => onSubject({ role: v })} />
        </div>
      </div>

      <Field title="目标" value={subject.careerGoal} onChange={(v) => onSubject({ careerGoal: v })} />

      <div style={S.row}>
        <div style={{ flex: 1 }}>
          <Field title="职业" value={stances.profession} onChange={(v) => onStances({ profession: v })} />
        </div>
        <div style={{ flex: 1 }}>
          <Field title="主要社会关系" value={stances.primarySocialRelation} onChange={(v) => onStances({ primarySocialRelation: v })} />
        </div>
        <div style={{ flex: 1 }}>
          <Field title="自称" value={stances.selfName} onChange={(v) => onStances({ selfName: v })} />
        </div>
      </div>
    </>
  );
}
