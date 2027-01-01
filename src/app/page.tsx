import Link from "next/link";
import { auth, signOut } from "@/auth";
import { LoopThread, Wordmark } from "@/components/loop";
import { externalServiceEnabled } from "@/lib/service-policy";

export default async function Home() {
  const session = await auth();
  // 本番でログインメールを止めている間は、完了できないログインへ誘導しない（開発環境は開発ログインを使える）
  const loginAvailable = process.env.NODE_ENV !== "production" || externalServiceEnabled("email");

  return (
    <div className="flex min-h-screen flex-col">
      {/* ヘッダー */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <Wordmark />
        {session?.user ? (
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">
              {session.user.email ?? session.user.name}
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button type="submit" className="btn btn-ghost">
                ログアウト
              </button>
            </form>
          </div>
        ) : loginAvailable ? (
          <Link href="/signin" className="btn btn-ghost">
            ログイン
          </Link>
        ) : null}
      </header>

      {/* ヒーロー：主役は「AIの問い返し」そのもの */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-14 px-6 py-16 md:flex-row md:items-center md:gap-8 md:py-24">
        <div className="flex-1 space-y-7">
          <p className="eyebrow">AI Retrospective</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl md:text-[3.4rem]">
            その改善策、
            <br />
            <span className="text-iris">本当に効いてる？</span>
          </h1>
          <p className="max-w-md text-base leading-relaxed text-muted">
            RetroLoop は付箋を整理するだけのAIじゃない。「気をつける」で終わりそうな改善案に
            <span className="text-ink">問い返し</span>、自分が次にやる
            <span className="text-ink">具体的な行動</span>を決めるところまで手伝う。
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {session?.user ? (
              <Link href="/teams" className="btn btn-primary">
                チームへ進む →
              </Link>
            ) : loginAvailable ? (
              <>
                <Link href="/signin" className="btn btn-primary">
                  はじめる →
                </Link>
                <span className="text-sm text-muted">メールでログインするだけ</span>
              </>
            ) : (
              <>
                <a href="https://github.com/ay5399/retro-loop" className="btn btn-primary">
                  GitHubで見る →
                </a>
                <span className="text-sm text-muted">開発中のため、公開環境でのログインは停止しています</span>
              </>
            )}
          </div>
        </div>

        {/* 署名要素：閉じかけたループ */}
        <div className="flex flex-1 items-center justify-center">
          <div className="relative">
            <LoopThread size={300} className="drop-shadow-sm" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="max-w-[8rem] text-center font-display text-sm font-medium leading-snug text-muted">
                曖昧な改善案を、
                <br />
                具体的な一歩に
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* 3本柱 */}
      <section className="mx-auto grid w-full max-w-5xl gap-4 px-6 pb-24 sm:grid-cols-3">
        {[
          {
            n: "問い返す",
            d: "「気をつける」だけの改善案に、「具体的に何をする？」と先輩スクラムマスターのように聞き返す。",
          },
          {
            n: "前回と比べる",
            d: "過去のふりかえりの Try や Problem を今回と見比べる。その後の状況が分からなければ、あなたに尋ねる。",
          },
          {
            n: "自分で決めて残す",
            d: "実行する行動と日付は自分で入力する。内容を確認してから、Try 付箋として保存する。",
          },
        ].map((f, i) => (
          <div key={f.n} className="card p-5">
            <p className="eyebrow">0{i + 1}</p>
            <h3 className="mt-2 font-display text-lg font-semibold">{f.n}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
