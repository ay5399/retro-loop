# 本人が決めた行動・日付を確認し、Try付箋として保存する

## 観測と選択

添付のai-chat、board-color、board-group、board-vote画面と既存AiChatでは、本人Problemを相談文に追加できるが、相談後の確認・保存操作がない。LIVE_AI_VERIFICATION.mdにもTryへの手動転記が残る。開発用Issue表示のみで実行障害とは判定していない。

候補Aは担当・期限・元Problem・完了状態を専用Actionに構造化する案。優先シナリオ全体への効果は大きいが、保護対象DBを含む専用作業が必要。候補Bは本人入力の行動・日付を確認し既存Tryへ保存する案。全体の完成には届かないが、DB変更なしで確認・保存・再表示をつなげられるため、承認済みのBのみ実装した。転記負担の軽減は仮説であり成果未測定。

## 外部調査（2026-10-30閲覧）

- https://help.teamretro.com/article/166-retrospective-review-step : アクションの確認、担当・期限、元アイデアの表示を案内。
- https://www.goretro.ai/help-articles/create-follow-up-on-action-items : カードからアクションを作りフォローする導線を案内。
- https://www.scrum.org/resources/blog/ditch-unfinished-action-items : 実践者の記事。未完了アクションの蓄積、明確な担当と少数の行動、進捗確認の必要性を指摘。
- https://docs.pagerduty.com/ops-guides/retrospectives/after : 実務ガイド。次回会議での進捗確認、未進捗時の原因確認・行動の明確化を推奨。

前二者は競合の機能説明、後二者は実践知であり、RetroLoop利用者の観測結果や効果の証明ではない。機能同等化自体を目的にしない。

## 変更内容と技術確認

AiChat末尾に独立した確認フォームを配置。行動・日付は空欄から本人が入力し、担当はログイン本人と明示する。AI応答を抽出・補完しない。確認段階で未保存と表示し、修正へ戻れる。明示保存で既存addNoteのTRYを利用し、行動・担当本人・絶対日付を本文に残す。authorIdと権限は既存Server Actionが設定・検証する。保存中は同期refとdisabledで再操作を抑止し、成功応答後のみ保存案内を表示する。失敗時は内容を保持し、保存未確認とTry欄確認を案内する。

インストール済みNextのforms.md・use-client.md、aiのuseChat資料、@ai-sdk/reactのuse-chat.tsとdist/index.d.tsを静的確認。Server Action内部の認証・認可を再利用し、既存チャットの入力・transport・失敗復元は変更しない。

## 回帰防止と検証状態

独立ファイルe2e/own-try-confirm.spec.tsを追加。既存E2E本文・アサーションは変更していない。架空ユーザー本人Problem→モック相談→空欄・空白拒否→確認時未保存→修正→送信前通信失敗時の入力保持→保存待機時の重複操作抑止→一件のみ保存・authorId・本文一致→再読み込み表示を検証するシナリオ。

改修版テストが確認時にe2e/__screens__/own-try-confirm-before.png、再読み込み後にe2e/__screens__/own-try-confirm-after.pngを生成する。旧SHAの画像ではない。通信失敗テストは送信前の失敗を対象とし、サーバー保存後の応答喪失での再試行を一意にする仕組みは今回追加していない。

ホスト上でアプリ・SDK・ビルド・テストを実行していない。モックCI結果はcontroller待ち。Claude独立レビューは未実施で、指摘・対応は未取得。独立レビュー後SHAのPlus実AI一時画面検証（最大3往復）も別工程で未実施。モデル差・応答・遅延・未完了範囲の記録が必要。接続確認のみをUI保存検証の完了とは扱わない。

## 残る制約と週次判断

Try本文への保存であり、構造化期限、元Problemとの関連、未着手／完了管理は提供しない。Issue #15の完成ではない。担当の本文表示は「自分（付箋の作成者）」であり、人物特定は既存authorIdに依存する。週次では暫定導線の有用性、専用Actionとの重複、再試行時の制約を判断する。実利用インタビュー・利用指標はない。
