import { useRef, useState } from "react";
import { addNote } from "./actions";

export function ActionConfirmation({ teamId, retroId, problem, currentUserLabel, busy, onSavingChange }: {
  teamId: string;
  retroId: string;
  problem: { id: string; content: string };
  currentUserLabel: string;
  busy: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  return (
    <section className="space-y-3" aria-label="自分のアクションの確認">
      <p className="text-sm whitespace-pre-wrap">相談元のProblem：{problem.content}</p>
      {!open ? (
        <button type="button" className="btn btn-ghost" disabled={busy}
          onClick={() => setOpen(true)}>自分のアクションを確認</button>
      ) : saved ? (
        <p role="status">Tryに保存しました。ボードで確認できます。</p>
      ) : (
        <form className="space-y-3" onSubmit={async (event) => {
          event.preventDefault();
          if (pending.current || busy || !action.trim() || !date) return;
          pending.current = true;
          setSaving(true);
          onSavingChange(true);
          setError("");
          const data = new FormData();
          data.set("content", `行動：${action.trim()}\n担当：${currentUserLabel}（本人）\n日付：${date}\n元Problem：${problem.content}`);
          try {
            await addNote(teamId, retroId, "TRY", data);
            setSaved(true);
          } catch {
            setError("保存できませんでした。入力内容を確認して、もう一度保存してください。");
          } finally {
            pending.current = false;
            setSaving(false);
            onSavingChange(false);
          }
        }}>
          <p className="text-sm">担当：{currentUserLabel}（ログイン中の本人）</p>
          <p className="text-sm text-muted">対話で決めた内容を入力し、確認してください。AIの応答から自動入力はしません。</p>
          <label className="block">自分がする行動
            <textarea className="field w-full" required value={action} disabled={saving}
              onChange={(e) => setAction(e.target.value)} />
          </label>
          <label className="block">実行する日付
            <input className="field" type="date" required value={date} disabled={saving}
              onChange={(e) => setDate(e.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit"
            disabled={saving || busy || !action.trim() || !date}>
            {saving ? "保存中…" : "確認してTryに保存"}
          </button>
        </form>
      )}
    </section>
  );
}
