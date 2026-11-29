# 焼きたて障害ミステリー

パン屋の注文サイトで起きた障害を、助手ロボ「トレース」と一緒に、New Relicに残った証拠から解く謎解きゲームです。

**パン屋と障害は架空です。** 証拠のグラフと数字は、この架空のパン屋を実際に動かし、本物のNew Relicに送った記録から取っています。

## 遊ぶ

GitHub Pages で遊べます（`docs/` がそのまま公開されます）。

1. 事件ファイルを選ぶ（通報の一文が届きます）
2. トレースに聞き込みをする。証拠（グラフ、要点、使ったNRQL）がコルクボードに貼られます
3. 容疑者を1つと、決め手の証拠カードを1枚選んで告発する
4. 答え合わせ。New Relicの画面ではどこを見ればよいかも出ます

聞き込みのしかたは2つあります。

| | 聞き込み | 要るもの |
|---|---|---|
| キーなし | 用意された質問から選ぶ | なし |
| Claudeのキーを入れる | 自由な言葉で聞く。トレースが証拠を選んで答える | 自分のAnthropic APIキー（料金は自分のキーにかかります） |

Claudeのキーは、ブラウザのそのタブの中（sessionStorage）にだけ置き、Anthropicにだけ送ります。このサイトにはサーバーがありません。

## 中身

| フォルダ | 中身 |
|---|---|
| `docs/` | ゲームの画面（静的なファイルだけ）と、事件ごとの証拠（`data/case*.json`） |
| `bakery/app.js` | 被害者役のパン屋の注文サイト（Express＋New Relicのエージェント） |
| `bakery/customers.js` | 注文を出し続けるお客ボット |
| `bakery/culprit.js` | 事件ごとの障害をパン屋に仕込む犯人スクリプト |
| `bakery/evidence.js` | 聞き込みの種類と、New Relicへの問い合わせ（NRQL） |
| `bakery/capture.js` | 事件の時間帯にNRQLを流して、証拠を `docs/data` に保存する |

## 自分のNew Relicで事件を起こす

Node.js 24 と、New Relicのアカウント（無料の枠で動きます）が要ります。

```bash
cd bakery
npm install
cp .env.example .env     # NEW_RELIC_LICENSE_KEY（INGEST - LICENSE）を入れる
node --env-file=.env app.js          # パン屋
node customers.js                    # お客ボット（別のターミナル）
node culprit.js 6 30                 # 事件6を30分仕込む
# .env に NEW_RELIC_USER_KEY を入れると、事件3のデプロイが「変更の追跡（Change Tracking）」に記録されます
# 証拠を取り直すときは NEW_RELIC_ACCOUNT_ID も入れて
node --env-file=.env capture.js 6
```

証拠を公開する前に、ホスト名やアカウントIDの列は `capture.js` が消します。New RelicのキーはGitに入れないでください（`.env` は `.gitignore` に入れてあります）。

## ライセンス

MIT License
