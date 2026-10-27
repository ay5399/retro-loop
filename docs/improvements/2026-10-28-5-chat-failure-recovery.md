# 相談失敗復帰の修復（2026-10-28）

## 観測と選択

添付4画面ではProblem選択と相談欄を確認した。通信失敗の実行証拠はない。旧実装は送信直後に入力を消し、エラーを通知しなかった。引き継いだ変更は全文復元・明示再送・失敗ターン置換を追加していたが、E2Eに禁止された環境変数分岐と早期終了があり、finishなし終端を検出できない経路もあった。今回はこの一件だけを修復する。

|候補|優先シナリオと利用者価値|実現性・判断|
|---|---|---|
|担当・日付の確認カードと保存|本人の具体的アクション保存に直接つながる|保護対象DBを含む専用作業が必要。今回対象外|
|相談失敗の通知と全文復元|Problemから具体化する途中の入力を失わせない|クライアント内で可逆的。前回未完了のこの改善を完成させる|

相談の中断を減らす効果は仮説。利用者インタビュー、失敗頻度、離脱率の実測はない。競合機能との一致自体は目標ではない。

## 調査資料と限界

前段で確認されたアクセス日2026-10-28の調査を引き継ぐ。今回の実装では外部への再アクセスをしていない。

- https://support.retrium.com/articles/how-do-action-items-work-in-retrium/ — Retrium公式。議論からアクションを作成し、ambassador・目標日・完了を管理する。機能の証拠であり効果の実証ではない。
- https://www.parabol.co/support-categories/managing-teams-tasks/ — Parabol公式。会議後のタスクをTasksで追跡するヘルプ導線。カテゴリページであり、失敗復帰の操作比較ではない。
- https://www.scrum.org/resources/blog/ditch-unfinished-action-items — Stefan Wolpersの実務記事。担当・期日・前回アクション確認の不足を指摘する。実務家の見解でありRetroLoop利用者の観測ではない。
- https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat — メッセージ置換と完了コールバックの仕様。
- https://ai-sdk.dev/docs/ai-sdk-ui/chatbot — エラー通知は内部例外を露出しない一般的な表示を推奨。
- https://nextjs.org/docs/app/guides/testing/playwright — ブラウザー検証の参考。

今回、インストール済みNextの `node_modules/next/dist/docs/01-app/02-guides/testing/playwright.md` と、ai 7.0.22 / @ai-sdk/react 4.0.23の静的資料・ソース型を実装前に確認した。前回記録の「SDK型未配置」は誤りだった。`ai/src/ui/chat.ts`、`default-chat-transport.ts`、`process-ui-message-stream.ts`、`@ai-sdk/react/src/use-chat.ts`、同梱chatbot/use-chat資料を確認。messageId指定の送信は当該ユーザーターン以後を置換する。isDisconnectは特定の通信例外で立ち、正常EOFの不完全応答を保証しない。finishReasonは省略可能なので、その欠落だけを異常と判定しない。

## 変更前後と再発防止

変更前は相談文が入力欄から消え、失敗通知がない。変更後は空白・改行を含めた入力全文を復元し、本人が編集して明示再送できる。送信時だけ前後の空白・改行をtrimし、従来の送信内容の扱いを維持する（内部の改行は維持）。再失敗では最新編集全文を復元する。以前の完了会話を残し、再送では失敗ユーザーターンと不完全応答を置換する。途中応答には未完了表示を付け、生例外を表示しない。送信中は入力・送信を無効化し、同期ガードで重複操作を防ぐ。

今回の修復はSDK標準デコード後のストリームを検査し、finishイベントなしの終端をエラーとして復帰させる。finishReasonなしの有効なfinishイベントは受理する。禁止された環境分岐・早期終了・旧SHAへの改訂テスト適用手順を除いた。すべて同じ期待値で実行することで、未完了応答の成功扱いと検証の抜け道を防ぐ。

## controllerでの検証予定（成功未確認）

ホストでアプリ・ビルド・テスト・実AIは実行していない。静的な読み取り・編集・差分確認のみ。controllerの使い捨てrunner、ダミーDB、モックAIで以下を検証する。

既存E2Eの503、SSEエラー、finishなし終端の3ケースで、本人のProblemから空白・改行付き相談を作成する。先行完了会話を保持したまま、全文復元、編集可能、自動再送なし、内部例外非表示、途中応答の未完了表示を確認する。503は編集後も再失敗させ、最新全文復元を確認する。明示再送のteamId・retroId・編集全文、履歴の重複なし、不完全応答の除去、送信中無効化、成功後の通知解消を検証する。成功モックはfinishReasonを省略し、有効なfinishイベントを受理する回帰確認も兼ねる。

新規ケースの全チャットPOSTは同一アプリのブラウザー内固定SSEで完結し、外部AIへ転送しない。既存の開発ログインを使い、キー・マジックリンクファイルの参照を追加しない。既存の正常送信・401・403テストを維持する。

503ケースでテストが作成するPNG:

- `e2e/__screens__/chat-failure-recovery-ready.png` — 改訂版の送信操作前。
- `e2e/__screens__/chat-failure-recovery-restored.png` — 改訂版の失敗復元後。

これらは同じ版の操作前後であり、旧実装との比較証拠ではない。旧版の証拠はcontrollerが別途管理する。PNGの生成・テスト成功は未確認。

## レビュー・承認境界・残る制約

前回の自動承認レビューは「New external calls or runtime credential access require owner approval」として拒否した。対象行の情報がなく根本原因は確定できない。今回、外部呼び出し・認証情報読取・保護制御の変更は追加していない。再拒否なら対象行を要する未解決インフラ課題として報告し、迂回しない。

独立Claudeレビュー（対象SHA `34d9eb68b27ab9b36cdae62e3c7fea2aad29fc2d`）はrevise。以下を対応した。今回の修正後SHAの承認はcontrollerで再取得する。

1. アラートの曖昧な指定：Nextのroute announcerもrole=alertを持つため、エラーに`data-chat-error`を追加し、3失敗ケースの全アサーションを専用属性に限定した。失敗前0件・失敗後1件・成功後0件を検証する。アナウンサーの存在に左右されない指定で再発を防ぐ。
2. 型・実行証拠：固定版`ai/src/ui/default-chat-transport.ts`のprotectedメソッドの引数は`ReadableStream<Uint8Array<ArrayBufferLike>>`、戻り値は`ReadableStream<UIMessageChunk>`であり、今回のoverrideと静的に一致する。これは型検査成功の証拠ではない。型検査・3ケース・正常送信・401・403・PNG生成はcontrollerの実行待ちで、ホストでは実行していない。
3. ログイン：既存`e2e/helpers.ts`の`loginAsDev`はexport済み。`/signin`のダミーメール欄入力、開発ログインボタン操作、画面遷移待ちだけを行う。関数内にファイル・資格情報の読み取りはない。同ファイルの別関数`loginViaMagicLink`は既存のファイル読み取りを含むが、新規失敗ケースは呼ばない。ログイン実装や保護設定の変更はない。ただし前回承認拒否の対象行は提供されておらず、その原因との関係は断定できない。
4. 空白の扱い：送信のみtrimに戻し、復元は元の入力全文を保持する。初回・編集再送のペイロードがtrim済みであり、初回失敗・連続失敗で前後空白を含む全文が復元される期待値を追加した。
5. Plus検証：独立レビュー後SHAの限定Plus実AI検証は、今回の明示的な実AI禁止に従い未実施。固定応答の成功だけではAI品質合格にしない。接続検証やUIから保存までの実AI検証も完了していない。

controller診断の「Claude did not approve this exact commit」は上記reviseと整合するが、アプリ実行の失敗ログではない。CI成功・画像生成・再承認は現時点では主張しない。未実施の実行証拠を作るためにホスト実行や外部呼び出しを追加せず、controllerが新しい正確なSHAで実施した結果を追記する必要がある。

API・LLM指示・認証・DB・依存・自動化設定は変更しない。会話の再読み込み後保持と専用アクション保存は対象外。週次では復帰導線の価値・実際の失敗状況と、担当・日付の確認と保存への着手を判断する。

## 最終修正とcontroller診断（2026-10-28）

独立ClaudeレビューはSHA `84bc02205449812fcfba8d4de4888c91d5ea52e2`をapproveとした。ただし型検査・E2E・PNG・実AIは未確認という条件付きの安全性承認であり、今回の差分後SHAには再レビューが必要。

残件4点への対応:

1. 失敗通知に`text-red-700`を追加し、文章とrole=alertに加えて視覚的に識別できるようにした。
2. 2回目の503応答をブラウザー内Promiseで待機させる。通知0件・入力無効化を確認してから必ずfinallyで応答を解放し、通知1件・最新全文復元を確認する。クリック直後に古い通知・入力値で成功する競合を除いた。実行成功は未確認。
3. 再送文を元の相談と無関係な文章へ全面的に書き換えても、失敗したユーザーターンを置換する。新しい会話として追加する判定は行わない。以前の完了会話は保持する。これは現在の再送仕様であり、会話の再読み込み後保持とともに残る制約。
4. 固定版`ai/src/types/language-model.ts`のFinishReasonと`ai/src/ui-message-stream/ui-message-chunks.ts`のスキーマはstop / length / content-filter / tool-calls / error / otherのみを許容する。`interrupted`比較は誤りで、型検査で非重複比較になり得るため削除した。中断はisAbort / isDisconnect / isErrorとfinish欠落検査で扱う。SDK型・同梱use-chat/chatbot資料とNextのPlaywrightガイドを静的に再確認した。

提供された`normal-recovery-live-ai-2.log`は上記SHAの画面バンドル時に`@ai-sdk/react`と`ai`を解決できず終了している。transcriptsは空で、推論・画面操作・保存の成功証拠はない。今回の読み取りでも両package.jsonの公開エントリーは`./dist/index.js`であり、両ファイルが存在しないことを確認した。SDKソース・資料が存在することと、実行可能な配布物が揃うことは別である。これはログに対応する直接の停止原因であり、配布物が欠けた経緯までは不明。

この停止原因は検証環境の依存配布物不足として未解決。許可された3ファイルでは修復できず、依存・package・自動化設定の変更、SDK内部ソースへのimport切替、SDKの偽物への置換、ホストでのインストールやビルドで迂回しない。controller側で固定済み依存の正規配布物を用意したうえで、新しい正確なSHAを再レビュー・検証する必要がある。MODULE_TYPELESS_PACKAGE_JSON警告はこの2件の解決失敗とは別であり、保護対象package.jsonは変更しない。

今回もホスト実行・実AI・外部通信・資格情報参照は行っていない。実施済みは静的確認と差分確認のみ。controllerの型検査、3失敗ケース、既存正常/401/403、PNG生成、限定Plus画面検証の結果は未提供であり品質合格とはしない。週次判断には、この環境停止の解消と再検証結果も含める。
