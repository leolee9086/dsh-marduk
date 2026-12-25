// lib/answer-widget.js —— 一道题该用什么控件填
//
// **由条目自己的属性决定,不认题干、不认问卷名。**
//
// 抽成单独一个纯函数不是为了好看,是为了**能被测**:界面里写死 `[1,2,3,4,5]` 的时候,
// 「DND 角色卡渲染不出来」这件事只有拿眼睛看才发现得了。抽出来之后,
// 一份角色卡的 47 个字段能直接过一遍,断言三种形态都长出来了。
//
// 四种形态:
//   `options: [...]`   单选——**存的是选项文本本身**,不是下标(下标是位置不是身份)
//   `min` / `max`      数值;取值少(≤10 个)摆成按钮,多了给输入框
//   `multiline: true`  **多行文字**
//   都没有             单行文字
//
// 单行 / 多行是**分类**,不是长度:"名字"和"描述"本来就不是同一种东西,
// 这个区别**数据知道**(角色卡自己清楚哪一栏是一段话)。
//
// ⚠️ 但**不要声明"要几行"**。我试过加 `lines: 8`,被哥问倒了:
// "随便一个问答题就不可能知道答案最终有多长的。"
// 行数是**长度**,数据不知道 —— 描述可能三行也可能三十行。
// 所以高度归**渲染那边**管:框跟着内容自动长高(见 `components/answers-form.jsx`)。
//
// 唯一"替数据做的决定"是"取值少就用按钮"——那是对**取值范围**的正常界面判断,
// 不是对"这份问卷是五级量表"的假设。取值范围数据知道,行数不知道。

/** 取值个数不超过这个数就摆按钮,超了给输入框。 */
export const BUTTON_SPAN_LIMIT = 9;

/**
 * 看一道题该怎么填。
 *
 * @param item - 一条作答(或一份空白题目)。只看它自己的属性。
 * @returns 下列之一:
 *   `{ kind: "choice", options }` —— 下拉单选
 *   `{ kind: "buttons", values }` —— 一排按钮
 *   `{ kind: "number", min, max }` —— 数字输入框
 *   `{ kind: "multiline" }` —— 多行文字(高度由渲染那边跟着内容给)
 *   `{ kind: "text" }` —— 单行文字
 */
export function answerWidget(item) {
  if (Array.isArray(item?.options)) {
    return { kind: "choice", options: [...item.options] };
  }

  const hasBounds = item?.min !== undefined || item?.max !== undefined;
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
