# TAMA調査隊 デモ版 〜TIBに眠る多摩の謎を解け〜

TIB PITCH 二次審査（2026/12/2）ブース用デモ。ブラウザだけで動く、完全オフライン対応の静的Webアプリ（Vite + React + TypeScript + three.js）。

## 動かし方

```bash
npm install
npm run dev        # 開発（http://localhost:5173/ 。JSONを保存すると即反映）
npm run build      # 本番ビルド → dist/
npm run preview    # ビルド結果の確認（http://localhost:4173/）
```

- ポスター：`/posters/`（例 `http://localhost:5173/posters/`）を開いて「PDFに印刷」（A3・余白なし・背景を印刷）
- 当日の手順：[`docs/OPERATION.md`](docs/OPERATION.md)

## 中身の差し替え（コードを触らずに）

| ファイル | 内容 |
|---|---|
| `content/puzzles/1F.json` | 1Fの謎（問題文・画像・答え・ヒント・解説）。`answerType` は `text` / `choice` |
| `content/puzzles/2F.json` `3F.json` | `"locked": true` で未解放。謎を作ったら `false` にして中身を入れる |
| `content/story.json` | 指令書の文章、ボタン名、各画面の見出し、アンケート文 |
| `content/facts.json` | 発見画面の3つの事実（数字・出典）。`countTo` で数字がカウントアップ |
| `content/goal.json` | ゴールの調査地・行き方・特典・会場モードの文言 |
| `content/floors.json` | フロアマップの施設名・調査ポイント |
| `content/sample_metrics.json` | 運営画面の「本番想定」値 |
| `content/config.json` | 放置秒数・会場モード初期値・音・ポスターQRの公開URL |
| `content/posters.json` | ポスターの文言 |
| `assets/puzzles/` | 謎の画像（SVG推奨。PNG/JPGも可）。JSONの `image` にパスを書く |

答えの判定は、全角半角・ひらがなカタカナ・前後の空白・英字の大小を吸収します（`タマ` `たま` `ﾀﾏ` ` タマ ` はすべて同じ扱い）。漢字など別表記は `answers` に並べてください。

JSON・画像を変えたら `npm run build` し直して、`dist/` を置き直してください（devサーバーなら保存した瞬間に反映）。

## URLパラメータ

| パラメータ | 動作 |
|---|---|
| `?spot=1F` | 謎へ直接（ポスターQRの読み先。QR読み取りとして計測） |
| `?admin=1` | 運営ダッシュボード |
| `?venue=hachioji` | 会場モードON（`?venue=off` でOFF）。設定は端末に保存される |
| `?reset=1` | 計測記録を初期化 |

運営画面は待機画面の右上の隅を3秒長押しでも開けます。

## 計測ログ

`localStorage` の `tama-demo:log` に `{type, spot, timestamp, value, session}` を追記（個人情報なし）。`type`：`start` / `qr_scan` / `puzzle_solved`（value=解答秒数）/ `hint_used` / `answer_revealed` / `complete` / `survey`（value=1〜5）。運営画面からCSVで書き出せます。

## 構成

```
src/            画面とロジック（App.tsx が画面遷移、screens/ が各画面）
src/scene/      3Dワールド（three.js：TIBの3フロア基地・23区のビル群・多摩の丘陵・多摩川・中央線・つながりの光）
content/        文章・数字・謎のJSON
assets/         謎の画像
posters/        A3ポスター（3Dワールドから図版を自動生成し、QRを埋め込む）
docs/           当日の運用手順書
public/         PWAアイコン
```

フォント（Noto Sans JP）は `@fontsource/noto-sans-jp` から同梱、効果音は WebAudio で合成しているため外部ファイル・通信は不要です。

## claude.ai で触って確認する（Artifact版）

```bash
npm run build:artifact   # → artifact/tama-demo.html（JS/CSSを1ファイルに。フォントはGoogle Fonts）
```

Artifact上ではURLのクエリが使えないため、`#admin`（運営画面）・`#spot-1F`（謎へ直接）・`#venue` / `#venue-off`（会場モード）・`#reset`（記録の初期化）で同じ操作ができます。Artifact版はオフライン動作（PWA）とCSV書き出しが使えません。本番のiPadには通常の `npm run build` 版を使ってください。

## AR記録再生（1F・試作）

`ar/` は、1Fのポスターにスマホやタブレットのカメラを向けると「2年前の結」がホログラムで現れ、この場所で起きたことを演じる試作ページです。

- 開き方：公開URLの末尾に `ar/` を付ける。ゲームでは1Fの「発見」画面にボタンがあります
- モード：「ポスターにかざして再生」（AR）／「ポスターなしでカメラに映す」／「カメラを使わずに見る」
- ポスターが手元にないときは、`public/ar/poster-1F.jpg` をパソコンの画面に表示して、そこにカメラを向ければ試せます
- セリフ・表情・小道具：`content/ar/1F.json`
- 結の立ち絵を画像に差し替える：PNGを `public/ar/chara/` に置き、`content/ar/1F.json` の `characterImages` に書く
- ポスターのデザインを変えたら、認識用データ `public/ar/targets-1F.mind` を作り直す（MindAR の画像ターゲット）
- カメラを使うため https で公開する必要があります（GitHub Pages は https）

## GitHub Pages での公開

`.github/workflows/pages.yml` が、`main` ブランチに push するたびにビルドして公開します。初回だけ、GitHub のリポジトリ設定 → Pages → Source を「GitHub Actions」にしてください。

## 絵の差し替え（ChatGPTなどで作った画像を入れる）

| 差し替えるもの | 置き場所 | 設定するファイル |
| --- | --- | --- |
| 本部長（表情ごと） | `assets/chara/chief-normal.png` など（背景透過PNG） | `content/story.json` の `characters.chief.images`（`normal`・`serious`・`smile`・`sad`） |
| 結（ARの立ち絵） | `public/ar/chara/yui-normal.webp` など（背景透過、縦2:3） | `content/ar/1F.json`〜`3F.json` の `characterImages`（口を開けた版は `normal-open` など） |
| 各フロアの謎の図 | `assets/puzzles/1F_main.svg` など（PNGでも可） | `content/puzzles/1F.json` などの `image` |
| ポスター | `posters/` で生成。デザインを変えたら、ARの認識用データ（`public/ar/targets-1F.mind` など）を作り直す | `content/posters.json` |

AIで作った画像には、画面の隅に小さく「イメージ」と表示します（ARは自動で表示）。

## AR記録再生（3フロア）

- `ar/?floor=1F`・`ar/?floor=2F`・`ar/?floor=3F`。本編の各フロアの「発見」画面にボタンがあります
- 台詞・表情・小道具・窓に映る景色（`hills`／`factory`／`town`）：`content/ar/1F.json`〜`3F.json`
- 再生が終わると「調査記録へ」で本編に戻ります（`../#record`）

## 看板AR謎（TIB異変調査隊 デモ）

`sign-ar/` は、Open Innovation Field TAMA の看板にスマホのカメラを向けると、看板の文字に色がぴったり重なって付く謎のデモです。コーラル＝NODE、緑＝POINT、黄＝答え（IDEA）。

- 開き方：公開URLの末尾に `sign-ar/` を付ける。黒い画面の「カメラを起動する」から始まり、正解すると施設紹介、最後に「トップに戻る」
- カメラ画面の右上のボタンで、色文字が重なった状態の写真を撮れる。確認画面の「写真を保存する」で共有メニュー（スマホ）またはダウンロードから保存。写真は端末の外には送らない
- 謎（別紙）：`sign-ar/sheet.html` が印刷用の2枚（1枚目＝見出し「AR謎解きにチャレンジ！」・謎・サイトのURLとQR、2枚目＝カメラを向ける看板の写真。A4横。「PDFに印刷」で余白なし・背景を印刷）。書き出したものが `booth/09_看板AR_印刷用_別紙と看板.pdf`。色ごとの数字（赤 2143・緑 21534・黄 2314）は「同じ色の文字の、左から何個目か」で、NODE・POINT が例、黄色（IDEA）が答え。スマホの画面には数字を出さない。`GROUPS` を変えたら別紙の数字も直す
- 位置合わせ：カメラの絵で「文字の内側が明るく、外側が暗い」ことを確かめ、小さなずれは色文字のほうを動かして直す。大きく外れたときは色を消して認識をやり直す（`index.html` の `makeAligner`）。重なりを確かめてから色を出すが、6秒ほど確かめられない端末では確かめずに出す
- カメラが使えないときは、看板の画像の上で同じ表示に切り替わる（`sign-ar/?demo` でも出せる）
- ビルドを通さない静的ページで、`public/sign-ar/` がそのまま配信される。謎の設定は `index.html` の `ANSWER` と `GROUPS`
- `assets/sign-front.jpg` が看板を正面から撮った画像（2000×273）。`assets/targets.mind`（MindAR の認識データ）と `assets/letter-mask.png`（R＝文字番号＋1、G＝文字の濃さ）はこの画像から作っている。画像を変えたら両方作り直す
- 施設紹介のカード写真は `assets/info-point.jpg`・`info-node.jpg`・`info-idea.jpg`（3:2）。今は入口写真 `sign.jpg` の切り抜きなので、館内の写真に差し替える
- `lib/` は MindAR 1.2.5 と three.js 0.160.0 を同梱（本編の three とは別。MindAR が古いAPIを使うため 0.161 以下にすること）
