# RetroLoop

**問い返して、改善が根付くまで追う AI ふりかえりツール。**

ふりかえり（レトロスペクティブ）SaaS の多くは「付箋を要約・グルーピングする」＝過去の整理までしかやらない。
RetroLoop はそこを一歩進めて、**AI が先輩スクラムマスターのように問い返し**、出したアクションが
**次スプリントで本当に効いたかを追跡して改善ループを閉じる**ことを目指している。
実装済みの範囲は[ステータス](#ステータス)を参照。

これは AI 駆動開発（Claude Code / Cursor）で個人開発しているプロダクトであり、
設計意図・意思決定・進め方を `docs/` に残しながら育てている。

---

## 差別化（なぜ作るか）

1. **問い返す AI** — 「そのアクション、本当に再発防止になってる？形骸化してない？」と問い返す
2. **効果追跡ループを閉じる**（未実装） — ふりかえり → アクション → 次スプリントで効果検証
3. 日本のアジャイル現場文脈に寄せる（補助的）

詳細な企画は [`docs/BRIEF.md`](docs/BRIEF.md)、技術・設計の意思決定は [`docs/DECISIONS.md`](docs/DECISIONS.md) を参照。

## 技術スタック

| 領域 | 採用 |
|---|---|
| フロント/サーバ | Next.js (App Router) + TypeScript + Tailwind CSS |
| DB | PostgreSQL (Neon) |
| ORM | Prisma |
| 認証 | Auth.js (NextAuth v5)・メールのマジックリンク |
| LLM | Google Gemini API（Vercel AI SDK でストリーミング応答・ツール呼び出し） |
| デプロイ | Vercel + Neon |
| テスト / CI | Playwright / GitHub Actions |

技術選定の理由（学習 × プロダクトの2軸での比較）は [`docs/DECISIONS.md`](docs/DECISIONS.md) にまとめている。

## セットアップ

```bash
# 1. 依存インストール
npm install

# 2. 環境変数
cp .env.example .env
#   DATABASE_URL と DIRECT_URL（Neon）, AUTH_SECRET（npx auth secret）を設定
#   AI は LLM_PROVIDER=mock なら固定応答で動く（APIキー不要）
#   実際の AI を使う場合は LLM_PROVIDER=gemini, GEMINI_API_KEY, ALLOW_LIVE_LLM=true を設定

# 3. DB スキーマを反映（開発）
npm run db:push

# 4. 開発サーバ
npm run dev   # http://localhost:3000
```

## スクリプト

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ起動 |
| `npm run check` | ESLint + TypeScript型検査 |
| `npm run build` | `prisma generate` + 本番ビルド |
| `npm run test:e2e` | Playwright E2Eテスト |
| `npm run db:push` | スキーマを DB に反映（マイグレーション無し・開発向け） |
| `npm run db:migrate` | マイグレーション作成・適用 |
| `npm run db:studio` | Prisma Studio でデータ閲覧 |

## 開発プロセスと計測

毎日5時・13時・21時の自律改善と、3日に1度の承認制実験の運用は [`docs/AUTONOMOUS_IMPROVEMENT.md`](docs/AUTONOMOUS_IMPROVEMENT.md) を参照してください。実行には費用監査の記録が必要で、追加従量課金は無効です。

Issue → Pull Request → CI → deploy の履歴を揃え、Apache DevLakeで開発フローを分析できるようにしています。作業規約は [`CONTRIBUTING.md`](CONTRIBUTING.md)、DevLakeとGitHubの初期設定・ラベル規約は [`docs/DEVLAKE.md`](docs/DEVLAKE.md) を参照してください。

## ステータス

🚧 開発中。

**実装済み**

- メールのマジックリンクによるログイン
- チームの作成、参加リンクと承認制の参加申請
- ふりかえりの作成と、前回のふりかえりとの紐づけ
- KPT ボード（付箋の追加・編集・削除・並べ替え・色分け・グループ化・投票）
- AI チャット（曖昧な改善案への問い返し、今回の総括、過去のふりかえりとの比較）
- 自分で決めた行動と日付を、確認してから Try 付箋として保存

**未実装**

- アクションの完了管理と、次のふりかえりでの効果検証（データモデルのみ定義済み）

**公開環境の制限**

意図しない課金を防ぐため、公開環境では AI とログインメールの送信を無効にしている。ログイン後の機能はローカル環境で確認できる。

優先順位と今後の方針は [`docs/PRODUCT_DIRECTION.md`](docs/PRODUCT_DIRECTION.md)、当初の企画は [`docs/BRIEF.md`](docs/BRIEF.md) を参照。
