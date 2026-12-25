# 公開のしくみ

`main` に入ると `.github/workflows/pages.yml` が動き、GitHub Pages に出る（Source は GitHub Actions。`.nojekyll` は足さない）。

1. `package.json` のあるサイトを組み立てる（`sites/tools/publish.mjs build`）
2. トップと一覧（`front/`）を組み立てる（`front/tools/publish.mjs build`）
3. ゲームとサイトを並べる。`tests/`、`tools/`、`README.md`、`*.test.*` は除く
4. 試作室と前のトップが読む一覧を `work.json` から作り、2でできたトップを置く（`front/tools/publish.mjs place`）

## 失敗したとき

| こわれた所 | 公開される物 |
|---|---|
| サイト1軒の組み立て | そのサイトだけ「工事中」。ほかはそのまま |
| トップの組み立て（`work.json` の書きまちがいも） | 前に公開できたトップ。それもなければ前の町のトップ |
| `work.json` の書きまちがい | その作品だけ試作室の一覧から抜ける。作品のページは残る |

どれも公開は止まらず、GitHub の実行結果が赤くなる。

## 手元で確かめる

```
node tools/check.mjs                 # 記録、表紙、しくみの検査。部品の準備は要らない
python3 -m http.server 8000          # 直下で。http://localhost:8000/games/lab/<ID>/ でゲームを見る
node front/tools/lists.mjs           # 試作室と前のトップを手元で見るときだけ。一覧の2つを作る（リポジトリには入らない）
cd front && npm ci --ignore-scripts && npm run dev   # 新しいトップと一覧
```

公開と同じ形に組み立てる（サイトの組み立て、トップのリンク切れの調べ物も）:

```
node sites/tools/publish.mjs build /tmp/built && node sites/tools/publish.mjs place /tmp/built /tmp/pub/sandbox/sites
node front/tools/publish.mjs build /tmp/front
```

Node の版は `sites/.node-version`。プルリクエストでは `.github/workflows/sites-check.yml` が同じことをする。
