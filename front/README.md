# トップと一覧（front/）

Astro で組み立てる、トップ、ゲームのページ、サイトのページ、作り方の記事です。できた物は公開のときに置かれます。ゲームとサイトのフォルダ、URL、セーブには触りません。

## 作品を足す

1. 作品のフォルダ（`games/lab/<ID>/` か `sites/<ID>/`）に `work.json` を置く。
2. `node front/tools/lists.mjs` を実行する。試作室と素のトップの一覧が作り直される。

| 名前 | 中身 |
|---|---|
| `title` `line` `kind` | 題名、何をする作品かの1行（30字くらいまで）、種類 |
| `thumb` | フォルダの中の小さい絵（16:9） |
| `pitch` `stage` `updated` | 紹介、段階、更新日（2026-12-25 の形） |
| `place` | 並ぶ順（なければ新しい順で後ろ） |
| `show` | `"picture"` なら表紙でなく題字のない絵を出す |
| `verb` | ボタンの字（なければ「遊ぶ」「見る」） |
| `changelog` | 更新の記録。新着に出る |

- 表紙は `src/art/cover/<ID>-w.webp`（1600×900）と `<ID>-t.webp`（1080×1350）、題字のない絵は `src/art/pic/<ID>.webp`。なければ `thumb` が出る。
- 作品のフォルダに `shokai/index.html` ができると、「紹介を読む」が自動で付く。
- 作り方の記事は `src/content/articles/` に `.md` を1枚置く。
- 作者名は `src/lib/site.js` の `AUTHOR`。

## 手元で見る

```
cd front && npm ci --ignore-scripts && npm run dev
npm run build                              # リンク切れ、絵の大きさ、作品の抜けも調べる
node --test front/tools/publish.test.mjs   # リポジトリの直下で
```

## 失敗したとき

組み立てに失敗したら、前に公開できた版が出る。それもなければ、リポジトリ直下の `index.html`（前のトップ）が出る。どちらの場合も、GitHub の実行結果が赤くなる。
