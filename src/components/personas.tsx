import React, { useEffect, useRef, useState } from "react";
import { getJson, postJson } from "../ui.jsx";
import type { Format } from "../providers.ts";
const h = React.createElement;
const Fragment = React.Fragment;

interface Item { key: string; name: string; source: { provider: string; format: Format; writable: boolean }; error?: string }
interface Body { text: string; revision: string; error?: string }
interface State { override: { text: string; source?: string } | null; reason?: string; error?: string }
const bodyUrl = (key: string) => `/marduk/persona.json?key=${encodeURIComponent(key)}`;
const note = (e: unknown) => e instanceof Error ? e.message : String(e);
const inputStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", color: "inherit", background: "transparent", padding: 8, border: "1px solid #8887", borderRadius: 6 };

interface Policy { enabled: boolean; intervalMs: number; minChars: number; maxChars: number }
interface PanelData {
  presets: string[]; personas: Item[];
  settings: { revision: string; bindings: { preset: string; key: string }[]; policy: Policy };
}
const rowStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
const cardStyle: React.CSSProperties = { padding: 14, margin: "12px 0 16px", borderRadius: 10, border: "1px solid #8885", display: "grid", gap: 10 };

// 来源和预设按稳定 ID 选择；只有预览过的正文能通过服务端的版本检查。
export function PresetBindings({ data, reload }: { data: PanelData; reload: () => Promise<void> }) {
  const { presets, personas, settings } = data;
  const [preset, setPreset] = useState("");
  const [key, select] = useState("");
  const [preview, setPreview] = useState<Body>();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, lock] = useState(false);
  const [policy, edit] = useState(settings.policy);
  useEffect(() => { edit(settings.policy); }, [settings.revision]);
  const current = settings.bindings.find(b => b.preset === preset);
  const item = personas.find(p => p.key === key);
  const label = (p: Item) => `${p.name} · ${p.source.provider} / ${p.source.format}`;
  async function choose(value: string) {
    select(value); setPreview(undefined); setStatus(""); setError("");
    if (!value) return;
    lock(true);
    try {
      const body: Body = await getJson(bodyUrl(value));
      if (body.error) throw new Error(body.error);
      setPreview(body);
    } catch (e) { select(""); setError(note(e)); } finally { lock(false); }
  }
  async function save(change: { action: "bind"; preset: string; key: string | null; text?: string } | { action: "policy"; policy: Policy }, message: string) {
    lock(true); setError(""); setStatus("");
    try {
      const result: { error?: string; settings?: PanelData["settings"] } = await postJson("/marduk/settings.json", { ...change, revision: settings.revision });
      if (!result.settings) throw new Error(result.error ?? "保存设置失败");
      await reload(); setStatus(message);
      if (change.action === "bind") { select(""); setPreview(undefined); }
    } catch (e) { setError(note(e)); } finally { lock(false); }
  }
  const fields = [["intervalMs", "发布间隔（秒）"], ["minChars", "变化下限（字）"], ["maxChars", "变化上限（字）"]] as const;
  return <section style={cardStyle} aria-label="预设人格绑定">
    <strong>预设人格绑定</strong>
    {settings.bindings.map(binding => {
      const source = personas.find(p => p.key === binding.key);
      return <div key={binding.preset} style={rowStyle}>
        <span style={{ flex: 1, overflowWrap: "anywhere" }}>{binding.preset} → {source ? label(source) : "来源已撤回"}{source?.error ? "（离线）" : ""}</span>
        <button type="button" disabled={busy} onClick={() => void save({ action: "bind", preset: binding.preset, key: null }, "已解除绑定")}>解除绑定</button>
      </div>;
    })}
    <small>按预设选择会持续更新的描述。仅想固定当前会话，请用标题栏的「会话人格」。</small>
    <div style={rowStyle}>
      <select style={{ ...inputStyle, flex: "1 1 150px" }} aria-label="目标预设" value={preset} disabled={busy} onChange={e => { setPreset(e.target.value); setStatus(""); }}>
        <option value="">{presets.length ? "选择预设" : "暂无可用预设"}</option>
        {presets.map(id => <option value={id} key={id}>{id}</option>)}
      </select>
      <select style={{ ...inputStyle, flex: "2 1 210px" }} aria-label="预设人格来源" value={key} disabled={busy} onChange={e => void choose(e.target.value)}>
        <option value="">{personas.length ? "选择来源并预览" : "暂无来源，添加后请刷新"}</option>
        {personas.map(p => <option key={p.key} disabled={!!p.error} value={p.key}>{label(p)}</option>)}
      </select>
    </div>
    {preview && <pre style={{ ...inputStyle, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 220, overflowY: "auto", margin: 0 }}>{preview.text}</pre>}
    <div style={rowStyle}>
      <button type="button" disabled={busy || !preset || !item || !!item.error || !preview || current?.key === key}
        onClick={() => void save({ action: "bind", preset, key, text: preview?.text }, `已绑定 ${preset}`)}>{current ? "替换绑定" : "确认绑定"}</button>
      {item && <button type="button" disabled={busy} onClick={() => void choose(key)}>重新预览</button>}
    </div>
    <details>
      <summary>发布策略 · 间隔 {settings.policy.intervalMs / 1000} 秒 · {settings.policy.minChars}–{settings.policy.maxChars} 字</summary>
      <div style={{ ...rowStyle, margin: "10px 0" }}>
        {fields.map(([name, title]) => {
          const scale = name === "intervalMs" ? 1000 : 1;
          return <label key={name} style={{ flex: "1 1 120px" }}>{title}
            <input style={inputStyle} type="number" min={scale === 1 ? 1 : 0} step={1 / scale} disabled={busy}
              value={Number.isFinite(policy[name]) ? policy[name] / scale : ""}
              onChange={event => edit({ ...policy, [name]: event.target.valueAsNumber * scale })} />
          </label>;
        })}
      </div>
      <label><input type="checkbox" checked={policy.enabled} disabled={busy} onChange={e => edit({ ...policy, enabled: e.target.checked })} /> 同时使用档案和来源自带的预设绑定</label>
      <p>手动绑定始终有效。小改累计，超过上限需确认。间隔控制发布，不控制来源刷新。</p>
      <button type="button" disabled={busy} onClick={() => void save({ action: "policy", policy }, "已更新发布策略")}>保存策略</button>
    </details>
    {error && <span role="alert">{error}</span>}
    <small role="status">{busy ? "处理中…" : status}</small>
  </section>;
}

export function PersonaText({ item, reload }: { item: Item; reload: () => Promise<void> }) {
  const [body, setBody] = useState<Body>();
  const [draft, edit] = useState("");
  const [status, report] = useState("");
  const [busy, lock] = useState(false);
  const dirty = body && draft !== body.text;
  async function open() {
    lock(true);
    try {
      const doc: Body = await getJson(bodyUrl(item.key));
      setBody(doc); edit(doc.text); report(doc.error ?? "");
    } catch (e) { report(note(e)); } finally { lock(false); }
  }
  useEffect(() => {
    if (!dirty || busy || !body || status || !draft.trim()) return;
    const timer = setTimeout(async () => {
      lock(true);
      try {
        const saved: Body = await postJson("/marduk/persona.json", { key: item.key, revision: body.revision, text: draft });
        if (saved.error) throw new Error(saved.error);
        setBody(saved); await reload();
      } catch (e) { report(note(e)); } finally { lock(false); }
    }, 600);
    return () => clearTimeout(timer);
  }, [body, draft, busy, dirty, item.key, status, reload]);
  return <details style={{ marginBottom: 12 }} onToggle={event => { if (event.currentTarget.open && !body && !busy) void open(); }}>
    <summary>{item.name} · {item.source.provider} / {item.source.format} · {item.source.writable ? "自动保存" : "只读"}</summary>
    {body && <textarea aria-label={item.name} style={inputStyle} rows={9} readOnly={!item.source.writable}
      value={draft} onChange={e => { edit(e.target.value); report(""); }} />}
    <small role="status">{status || (busy ? "同步中…" : dirty ? "待保存（正文须有内容）" : "")}</small>
    <button disabled={busy} onClick={() => { if (!dirty || window.confirm("放弃草稿并载入最新内容？")) void open(); }}>重新载入</button>
  </details>;
}

export function SessionPersona({ sessionId }: { sessionId: string }) {
  return <SessionEditor key={sessionId} id={sessionId} />;
}
function SessionEditor({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<State>();
  const [items, list] = useState<Item[]>([]);
  const [text, edit] = useState("");
  const [key, choose] = useState("");
  const [busy, lock] = useState(false);
  const [error, report] = useState("");
  async function run(work: () => Promise<void>) {
    lock(true); report("");
    try { await work(); } catch (e) { report(note(e)); } finally { lock(false); }
  }
  function open() {
    dialog.current?.showModal(); setData(undefined); choose(""); edit("");
    void run(async () => {
      const state: State = await getJson(`/marduk/session-persona.json?id=${encodeURIComponent(id)}`);
      setData(state); edit(state.override?.text ?? "");
      const options: { personas: Item[] } = await getJson("/marduk/selves.json");
      list(options.personas);
    });
  }
  function select(value: string) {
    choose("");
    if (value) void run(async () => {
      const doc: Body = await getJson(bodyUrl(value));
      if (doc.error) throw new Error(doc.error);
      edit(doc.text); choose(value);
    });
  }
  function save(clear: boolean) {
    void run(async () => {
      const result: State = await postJson("/marduk/session-persona.json", { id, override: clear ? null : { key, text } });
      if (result.error) throw new Error(result.error);
      setData(result); dialog.current?.close();
    });
  }
  return <>
    <button type="button" title="覆盖当前会话的人格描述" onClick={open} disabled={busy}>会话人格{data?.override ? " · 已固定" : ""}</button>
    <dialog ref={dialog} aria-label="当前会话人格" style={{ width: "min(540px, 85vw)", color: "CanvasText", background: "Canvas", border: "1px solid #8887", borderRadius: 12 }}>
      <h3>当前会话人格</h3>
      <p>{data?.reason ?? (data?.override ? `已固定：${data.override.source ?? "自定义正文"}` : "当前跟随预设")} · {id}</p>
      <select aria-label="选择人格来源" style={inputStyle} value={key} onChange={e => select(e.target.value)} disabled={busy}>
        <option value="">自定义正文</option>
        {items.map(item => <option key={item.key} disabled={!!item.error} value={item.key}>{item.name} · {item.source.provider} / {item.source.format}</option>)}
      </select>
      <textarea rows={12} style={{ ...inputStyle, marginTop: 10 }} aria-label="人格描述" value={text}
        disabled={busy} onChange={e => { choose(""); edit(e.target.value); }} />
      <p>确认后从下一轮固定这段文字。原始档案、会话主体和工具权限保持原样。</p>
      {error && <p role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 8, justifyContent: "end" }}>
        <button disabled={busy || !data?.override} onClick={() => save(true)}>恢复跟随预设</button>
        <button onClick={() => dialog.current?.close()}>取消</button>
        <button disabled={busy || !data || !!data.reason || !text.trim()} onClick={() => save(false)}>固定到本会话</button>
      </div>
    </dialog>
  </>;
}
