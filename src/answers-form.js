// lib/answers-form.js —— 作答 ↔ 表单引擎之间的那一层
//
// ## 为什么需要这一层
//
// 表单引擎按**字段名**存值:`{ 字段名: 值 }`。而我们的作答是一条条自描述的条目
// (`{ text, score, domain, ... }`)。两边要能来回换,换的规矩就在这儿。
//
// ## 字段名是**线格式**
//
// 表单引擎把 `name` 里的 `.` 当**路径分隔符**(`getBy` / `makePathArray` 就是这么解析的)。
// 而 IPIP 的英文题干**每条都以句点结尾** ——
// 拿题干直接当字段名,`"Worry about things."` 会被解析成一条根本不存在的路径。
// 所以字段名要编码成路径安全的形状。
//
// 但它**只在这一次渲染里用**:不落盘、不出这个表单、不跨文件。
// 存下去的仍然是题干 —— 题干是条目的身份。
//
// ## 空值
//
// 没填 = **整个 `score` 键不写**。不写 0、不写 null、不写空串 ——
// 「未作答」是一个正当状态,不是某个默认值。

/**
 * 一条作答在表单里的字段名。
 *
 * @param text - 题干(条目的身份)。
 * @returns 路径安全的字段名;同一个题干永远得到同一个名字。
 */
export function fieldNameOf(text) {
  // encodeURIComponent 是单射,所以不同题干不会撞名;
  // 它唯独不转义 `.`,那正是这里要挡的东西,所以补一步。
  return `q_${encodeURIComponent(String(text)).replace(/\./g, "%2E")}`;
}

/**
 * 把作答摊成表单的初始值。
 *
 * @param answers - 自描述的作答数组。
 * @returns `{ 字段名: 值 }`;**没填的题不出现在里面**(在表单里它就是"还没填")。
 */
export function toFormValues(answers) {
  const values = {};
  for (const item of answers ?? []) {
    if (item.score === undefined) continue;
    values[fieldNameOf(item.text)] = item.score;
  }
  return values;
}

/**
 * 把表单里的值写回作答。
 *
 * 条目的其它属性(题干、维度、取值范围……)**原样保留** —— 这一层只管值。
 *
 * @param answers - 原来的作答数组(属性的来源)。
 * @param values - 表单当前的 `{ 字段名: 值 }`。
 * @returns 新的作答数组。空值对应答就是**没有 `score` 这个键**。
 */
export function applyFormValues(answers, values) {
  return (answers ?? []).map((item) => {
    const raw = values?.[fieldNameOf(item.text)];
    // 空:没填。整个键拿掉——`0` 和 `null` 都会把"未作答"变成一个具体的值。
    if (raw === undefined || raw === null || raw === "") {
      const { score: _dropped, ...rest } = item;
      return rest;
    }
    return { ...item, score: raw };
  });
}
