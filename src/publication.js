import { buildPersonaPrompt } from "./persona-prompt.js";
import { PERSPECTIVE_NOTES } from "./self.js";

// 比较最终提示而非 YAML。去掉共同首尾，取剩余两段的较长者；按 Unicode 码点计数。
// 分散改动之间的区间也算在内，避免把首尾改写误认为微小的长度变化。
export function changedSpan(previous, next) {
  const a = Array.from(previous), b = Array.from(next);
  const limit = Math.min(a.length, b.length);
  let start = 0, end = 0;
  while (start < limit && a[start] === b[start]) start++;
  while (end < limit - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return Math.max(a.length, b.length) - start - end;
}

export function render(self, filter = undefined) {
  const statements = self.statements;
  const qa = statements.qa.filter(item =>
    (!filter?.perspectives || filter.perspectives.includes(item.perspective)) &&
    (!filter?.tags || filter.tags.includes(item.tag)));
  return buildPersonaPrompt({ ...self, statements: { ...statements, qa } },
    { perspectiveLabels: PERSPECTIVE_NOTES });
}

export function createPublication(options = {}, now = Date.now, store) {
  const { enabled = false, intervalMs = 3600000, minChars = 1, maxChars = 512 } = options;
  if (typeof enabled !== "boolean" || ![intervalMs, minChars, maxChars].every(Number.isSafeInteger)
    || intervalMs < 0 || minChars < 1 || minChars > maxChars) {
    throw new Error("injection 配置应满足 intervalMs ≥ 0，1 ≤ minChars ≤ maxChars，且为安全整数");
  }
  const slots = new Map();
  const turns = new WeakMap();
  function decide(slot, force = false, preview = false) {
    if (!slot.delta) return "current";
    const at = now();
    if (!force && slot.delta > maxChars) return "review";
    if (!force && slot.delta < minChars) return "accumulating";
    if (!force && at - slot.at < intervalMs) return "waiting";
    if (preview) return "ready";
    try { store?.put(slot.key, slot.candidate, at); }
    catch (error) {
      if (force) throw error;
      slot.error = error.message;
      return "error";
    }
    delete slot.error;
    slot.text = slot.candidate;
    slot.at = at;
    slot.delta = 0;
    return "current";
  }
  // 完整来源以 channel 为发布单位；带 filter 的档案仍按原有侧面隔离。
  return {
    enabled,
    // 绑定或过滤范围改变时不能沿用旧身份、旧视角。撤销绑定立即失效。
    update({ selves, byPreset, textPresets = new Map() }) {
      if (!enabled) return;
      const presets = new Set([...byPreset.keys(), ...textPresets.keys()]);
      for (const id of slots.keys()) if (!presets.has(id)) slots.delete(id);
      for (const id of presets) {
        const { selfId, filter } = byPreset.get(id) ?? {};
        const self = selves.get(selfId);
        const direct = textPresets.get(id);
        const key = direct?.channel ?? JSON.stringify([id, selfId, direct?.source ?? self?.source, filter]);
        const candidate = direct?.text ?? render(self, filter);
        const old = slots.get(id);
        if (old?.key !== key) {
          const saved = store?.get(key) ?? (direct?.legacyKey && store?.get(direct.legacyKey));
          const at = saved?.at ?? now();
          const text = saved?.text ?? candidate;
          if (!saved || saved.withdrawn || !store?.get(key)) store?.put(key, text, at);
          slots.set(id, { key, selfId, text, candidate, at, delta: changedSpan(text, candidate) });
        } else if (old.candidate !== candidate) {
          delete old.error;
          old.candidate = candidate;
          old.delta = changedSpan(old.text, candidate);
        }
      }
    },
    // 展示预览只读已发布版本。只有实际组装或人工确认才推进发布时钟。
    peek(id) { return slots.get(id)?.text; },
    text(id, signal) {
      const slot = slots.get(id);
      if (!slot) return "";
      // 同一轮多步请求共享同一份快照。切换预设/撤销后不复用。
      const pinned = signal && turns.get(signal);
      if (pinned?.slot === slot) return pinned.text;
      decide(slot);
      if (signal) turns.set(signal, { slot, text: slot.text });
      return slot.text;
    },
    status() {
      return [...slots].map(([preset, slot]) => {
        const state = slot.error ? "error" : decide(slot, false, true);
        return { preset, selfId: slot.selfId, state, delta: slot.delta, nextAt: slot.at + intervalMs,
          ...(slot.delta ? { candidate: slot.candidate } : {}) };
      });
    },
    publish(preset, expected) {
      const slot = slots.get(preset);
      if (!slot || slot.candidate !== expected) throw new Error("候选版本已改变，请刷新并重新确认");
      decide(slot, true);
    },
  };
}
