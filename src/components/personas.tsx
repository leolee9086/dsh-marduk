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
