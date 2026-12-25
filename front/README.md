# トップと一覧（front/）

Astro で組み立てる、トップ、ゲームのページ、サイトのページです。できた物は公開のときに置かれます。ゲームとサイトのフォルダ、URL、セーブには触りません。

作品の題、色、表紙、並び順は、各作品の `work.json` と `cover/` から読む。作品を足すときに、ここを変えることはない（[docs/add.md](../docs/add.md)）。

- 記録を集める所は `src/lib/works.mjs`、並べ方と新着は `src/lib/site.js`、絵は `src/lib/art.js`、帯の色は `src/lib/obi.js`。
- 作者名は `src/lib/site.js` の `AUTHOR`。

## 背景の切りかえ

トップの右上で、絵を端まで、白い紙（`paper`）、印刷した青（`print`）から選べる。選んだ物は `localStorage` の `top-bg` に入り、`<html data-bg>` で見た目が変わる。絵、看板、作品の並びは3つとも同じ物なので、作品を足すときに背景ごとの直しはいらない。背景を足すときは、`src/components/Ground.astro`、`src/lib/ground.js`、`src/layouts/Site.astro` の先頭の1行、`src/style.css` の「背景の切りかえ」を直す。

## 手元で見る

```
cd front && npm ci --ignore-scripts && npm run dev
npm run build                              # リンク切れ、絵の大きさ、作品の抜けも調べる
node --test front/tools/publish.test.mjs   # リポジトリの直下で
```

失敗したときに出る物は [docs/publish.md](../docs/publish.md)。
