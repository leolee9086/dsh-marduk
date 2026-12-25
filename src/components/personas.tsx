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

// 两个插槽都属于 session 域，首次可发送之前，空白会话已经有自己的 ID。
interface SessionProps { sessionId: string }
export function HeroPersona({ sessionId }: SessionProps) {
  return sessionId ? <SessionEditor key={sessionId} id={sessionId} hero /> : null;
}
export function SessionPersona({ sessionId }: SessionProps) {
  return sessionId ? <SessionEditor key={sessionId} id={sessionId} hero={false} /> : null;
}

function IdentityIcon() {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8.5" cy="6.4" r="3.35" />
    <path d="M2.5 16.6c0-3.1 2.7-5 6-5s6 1.9 6 5zM16 3.5v5m-2.5-2.5h5" />
  </svg>;
}

const sessionUrl = (id: string) => `/marduk/session-persona.json?id=${encodeURIComponent(id)}`;
function SessionEditor({ id, hero }: { id: string; hero: boolean }) {
  const [current, remember] = useState<State>();
  const [open, show] = useState(false);
  // 标题栏在发送第一条消息时重新挂载，只取这条会话的固定状态，不扫描来源。
  useEffect(() => {
    if (open || current) return;
    let live = true;
    void getJson(sessionUrl(id)).then((value: State) => { if (live) remember(value); })
      .catch((error: unknown) => { if (live) remember({ override: null, error: note(error) }); });
    return () => { live = false; };
  }, [id, open, current]);
  const fixed = current?.override;
  const label = fixed ? fixed.source || "自定义人格" : "会话人格";
  const title = current?.error ? "会话人格 · 状态读取失败，点击重试"
    : fixed ? `会话人格 · 已固定：${label}` : "会话人格 · 跟随预设";
  return <>
    <button type="button" className={`mdk-seat ${hero ? "mdk-hero" : "mdk-header"}`} data-fixed={!!fixed}
      title={title} aria-label={title} aria-haspopup="dialog" aria-expanded={open} onClick={() => show(true)}>
      <IdentityIcon />
      {hero && <>
        <span>{label}</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4" /></svg>
      </>}
    </button>
    {open && <PersonaDialog id={id} hero={hero} onState={remember} dismiss={() => show(false)} />}
  </>;
}

// 草稿只活在对话框内。取消、换会话或卸载后，旧请求没有机会覆盖下一次打开的内容。
function PersonaDialog({ id, hero, onState, dismiss }: {
  id: string; hero: boolean; onState: (state: State) => void; dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<State>();
  const [items, list] = useState<Item[]>();
  const [text, edit] = useState("");
  const [key, choose] = useState("");
  const [filter, search] = useState("");
  const [loading, preview] = useState(false);
  const [saving, saveMode] = useState(false);
  const [error, report] = useState("");
  const [listError, reportList] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let live = true;
    void getJson(sessionUrl(id)).then((state: State) => {
      if (!live) return;
      setData(state); onState(state); edit(state.override?.text ?? "");
    }).catch((e: unknown) => { if (live) report(note(e)); });
    // 来源故障不能挡住手写、查看已有的固定快照或恢复预设。
    void getJson("/marduk/selves.json").then((value: { personas: Item[] }) => {
      if (live) list(value.personas);
    }).catch((e: unknown) => { if (live) reportList(note(e)); });
    return () => { live = false; el.close(); };
  }, [id, onState]);

  async function select(item: Item) {
    preview(true); report("");
    try {
      const doc: Body = await getJson(bodyUrl(item.key));
      if (doc.error) throw new Error(doc.error);
      edit(doc.text); choose(item.key);
    } catch (e) { report(note(e)); } finally { preview(false); }
  }
  async function save(clear: boolean) {
    saveMode(true); report("");
    try {
      // 保持模态直到服务端落盘；不会让首轮抢在确认请求前发出去。
      const result: State = await postJson("/marduk/session-persona.json", { id, override: clear ? null : { key, text } });
      if (result.error) throw new Error(result.error);
      onState(result); dismiss();
    } catch (e) { report(note(e)); } finally { saveMode(false); }
  }
  const busy = !data || loading || saving;
  const matches = items?.filter(item => `${item.name} ${item.source.provider}`.toLowerCase().includes(filter.trim().toLowerCase()));
  const selected = items?.find(item => item.key === key);
  const fixed = data?.override;
  const unchanged = !key && fixed?.text === text;
  return <dialog ref={dialog} aria-label="会话人格" className="mdk-dialog"
    onCancel={event => { event.preventDefault(); if (!saving) dismiss(); }}
    onClick={event => { if (!saving && event.target === event.currentTarget) dismiss(); }}>
    <div className="mdk-sheet">
      <div className="mdk-heading">
        <h2>会话人格</h2>
        <button type="button" className="mdk-close" disabled={saving} onClick={dismiss} aria-label="关闭">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5"><path d="m3.5 3.5 9 9m-9 0 9-9" /></svg>
        </button>
      </div>
      <div className="mdk-content">
        <p className="mdk-status">{!data ? (error ? "读取会话失败" : "正在读取…") : fixed ? `已固定 · ${fixed.source || "自定义人格"}` : "当前跟随预设"}</p>
        {items && items.length > 5 && <input type="search" aria-label="搜索人格" placeholder="搜索名称或来源" value={filter} onChange={e => search(e.target.value)} />}
        <div className="mdk-list" role="group" aria-label="选择人格来源">
          {matches?.map(item => <button key={item.key} type="button" title={item.error || item.name}
            aria-pressed={item.key === key} disabled={busy || !!item.error || !!data?.reason} onClick={() => void select(item)}>
            <IdentityIcon /><span>{item.name}</span><small>{item.error ? "不可用" : item.source.provider}</small>
            {item.key === key && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m2.5 8.5 3.5 3.5 7.5-8" /></svg>}
          </button>)}
          {!matches?.length && <p>{listError || (!items ? "正在载入来源…" : items.length ? "没有匹配的人格" : "暂无人格来源，可以在下方直接填写。")}</p>}
        </div>
        <label className="mdk-editor">
          <span>{loading ? "正在载入正文…" : selected ? "预览与编辑" : "人格描述"}</span>
          <textarea aria-label="人格描述" placeholder="选择上方的人格，或直接写下这次会话要使用的描述…" rows={6}
            disabled={busy || !!data?.reason} value={text} onChange={e => { choose(""); edit(e.target.value); report(""); }} />
        </label>
        <p>{hero ? "从第一条消息起" : "从下一轮起"}，仅本会话使用这段文字。编辑不会改动原文。</p>
        {(error || data?.reason) && <p role="alert">{error || data?.reason}</p>}
      </div>
      <div className="mdk-actions">
        {fixed && <button type="button" className="mdk-reset" disabled={busy} onClick={() => void save(true)}>恢复跟随预设</button>}
        <button type="button" disabled={saving} onClick={dismiss}>取消</button>
        <button type="button" className="mdk-primary" disabled={busy || !!data?.reason || !text.trim() || unchanged} onClick={() => void save(false)}>{saving ? "保存中…" : "固定到本会话"}</button>
      </div>
    </div>
  </dialog>;
}
