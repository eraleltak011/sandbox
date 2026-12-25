# トップと一覧（front/）

Astro で組み立てる、トップ、ゲームのページ、サイトのページです。できた物は公開のときに置かれます。ゲームとサイトのフォルダ、URL、セーブには触りません。

## 作品を足す

1. 作品のフォルダ（`games/lab/<ID>/` か `sites/<ID>/`）に `work.json` を置く。
2. `node front/tools/lists.mjs` を実行する。試作室と素のトップの一覧が作り直される。

| 名前 | 中身 |
|---|---|
| `title` `line` `kind` | 題名、何をする作品かの1行（30字くらいまで）、種類 |
| `thumb` | フォルダの中の小さい絵（16:9） |
| `pitch` `stage` `updated` | 紹介、段階、更新日（2026-12-25 の形） |
| `place` | 並ぶ順（なければ新しい順で後ろ） |
| `verb` | ボタンの字（なければ「遊ぶ」「見る」） |
| `changelog` | 更新の記録（新しい物が上）。いちばん上の1つが新着に出る。`say` に、遊ぶ人向けの一言（25字くらいまで）を書く。なければ `line` が出る |
| `news` | 更新の記録がまだない作品の、新着の一言 |

- 表紙は `src/art/cover/<ID>-w.webp`（1600×900）と `<ID>-t.webp`（1080×1350）、どちらもなければ `thumb` が出る。横いっぱいに見せる作品は、題字 `src/art/title-<ID>.svg` と絵 `src/art/pic/<ID>.webp` も置く。
- 作品のフォルダに `shokai/index.html` ができると、「紹介を読む」が自動で付く。
- 作者名は `src/lib/site.js` の `AUTHOR`。

## 背景の切りかえ

トップの右上で、絵を端まで、白い紙（`paper`）、印刷した青（`print`）から選べる。選んだ物は `localStorage` の `top-bg` に入り、`<html data-bg>` で見た目が変わる。絵、看板、作品の並びは3つとも同じ物なので、作品を足すときに背景ごとの直しはいらない。背景を足すときは、`src/components/Ground.astro`、`src/lib/ground.js`、`src/layouts/Site.astro` の先頭の1行、`src/style.css` の「背景の切りかえ」を直す。

## 手元で見る

```
cd front && npm ci --ignore-scripts && npm run dev
npm run build                              # リンク切れ、絵の大きさ、作品の抜けも調べる
node --test front/tools/publish.test.mjs   # リポジトリの直下で
```

## 失敗したとき

組み立てに失敗したら、前に公開できた版が出る。それもなければ、リポジトリ直下の `index.html`（前のトップ）が出る。どちらの場合も、GitHub の実行結果が赤くなる。
