"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { addNote } from "./actions";

// Limited prototype: human-entered plain text in the existing shared Try board.
export function ConfirmedTry({ teamId, retroId, problem, ownerLabel, ownTries, busy, ready, onReset }: {
  teamId: string; retroId: string; problem: string; ownerLabel: string;
  ownTries: { id: string; content: string }[];
  busy: boolean; ready: boolean; onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("");
  const [date, setDate] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const [pendingSave, setPendingSave] = useState<{ content: string; previousIds: string[] } | null>(null);
  // addNote returns void. Only server-rendered evidence of a NEW matching note
  // confirms persistence; an old identical Try must not count as this save.
  useEffect(() => {
    if (!pendingSave) return;
    if (ownTries.some((note) => note.content === pendingSave.content && !pendingSave.previousIds.includes(note.id))) {
      setSaved(true);
      setSaving(false);
      setPendingSave(null);
      inFlight.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setError("保存を確認できませんでした。入力は保持しています。Tryに追加されていないか確認してから再試行してください。");
      setSaving(false);
      setPendingSave(null);
      inFlight.current = false;
    }, 15_000);
    return () => clearTimeout(timer);
  }, [ownTries, pendingSave]);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number(date.slice(0, 4)) > 0 &&
    !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

  const content = `行動：${action.trim()}\n担当（本人）：${ownerLabel}\n日付：${date}\n元Problem：${problem}`;

  // Prototype cap includes the source Problem and metadata, below the 1MB action body limit.
  const tooLong = content.length > 20_000;
  const valid = action.trim().length > 0 && validDate && !tooLong;

  return <section className="space-y-3 rounded-xl border border-line p-4" data-confirmed-try>
    <p className="text-sm">確認してTryへ保存（試作）</p>
    <p className="text-sm whitespace-pre-wrap">元Problem：{problem}</p>
    {!open ? <button type="button" className="btn btn-ghost" disabled={busy || !ready}
      onClick={() => setOpen(true)}>自分のアクションを確認</button> : <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      if (!valid || !confirmed || busy || !ready || inFlight.current || saved) return;
      inFlight.current = true;
      setSaving(true);
      setError("");
      const previousIds = ownTries.map((note) => note.id);
      startTransition(async () => {
      try {
        const data = new FormData();
        data.set("content", content);
        await addNote(teamId, retroId, "TRY", data);
        setPendingSave({ content, previousIds });
      } catch {
        setError("保存を確認できませんでした。入力は保持しています。Tryに追加されていないか確認してから再試行してください。");
        inFlight.current = false;
        setSaving(false);
      }
      });
    }}>
      <p className="text-xs text-muted">AI回答からは補完しません。自分が実行する内容を入力してください。保存先はチーム全員に見えるTryです。</p>
      <p className="text-sm">担当（本人）：{ownerLabel}</p>
      <label className="block">実行する行動<textarea className="field w-full" value={action} required
        disabled={saving || saved} onChange={(e) => { setAction(e.target.value); setConfirmed(false); }} /></label>
      <label className="block">実行する日付<input className="field" type="date" required value={date}
        disabled={saving || saved} onChange={(e) => { setDate(e.target.value); setConfirmed(false); }} /></label>
      <p className="whitespace-pre-wrap text-sm" data-try-preview>{content}</p>
      {tooLong && <p role="alert">元Problem・担当・日付を含めて20,000文字以内にしてください。長いProblemはボードで短くしてから選び直してください。</p>}
      <label className="block text-sm"><input type="checkbox" checked={confirmed} disabled={!valid || saving || saved}
        onChange={(e) => setConfirmed(e.target.checked)} />この行動を自分がこの日付に実行し、共有Tryへ保存することを確認しました</label>
      <button className="btn btn-primary" disabled={!valid || !confirmed || busy || !ready || saving || saved}>
        {saving ? "保存中…" : saved ? "保存済み" : "確認したTryを保存"}</button>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">共有Tryに保存しました。ボードで確認できます。</p>}
    </form>}
    <button type="button" className="btn btn-ghost btn-sm" disabled={saving || busy} onClick={onReset}>
      {saved ? "別のProblemを選ぶ" : "この確認を閉じてProblemを選び直す"}</button>
  </section>;
}
