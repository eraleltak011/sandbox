# サイトの置き方

`sites/<ID>/` に置く。形は2つある。

- **素のHTML:** `index.html` を置くだけ。そのまま公開される。
- **フレームワーク:** `package.json` と `package-lock.json` を置く。公開のときに組み立てて、できた `dist/` だけが公開される。

どちらも `sites/sites.json` に1件足す。建物は `assets/street/street.js` で付ける。

## フレームワークのサイトの約束

- `npm run build` で `dist/index.html` ができること。種類は問わない（Astro、Vite、Svelteなど）。
- 公開先のURLの頭は、環境変数 `SITE_BASE`（例 `/sandbox/sites/rusunoma/`）で渡る。Astro と Vite なら `base: process.env.SITE_BASE ?? '/'`。
- 部品の版は `package.json` で1つに決める（`^` を付けない）。
- 組み立てでは、部品に付いてくる準備の命令（install script）を動かさない。
- サーバーで動く機能は使えない。
- 見本だと分かる文と、`../../#sites-street` へ戻るリンクを入れる。

## 失敗したとき

組み立てに失敗したサイトは「工事中」のページになる。ゲームとほかのサイトはそのまま公開され、GitHub の実行結果だけが赤くなる。

## 手元で同じことをする

```
node --test sites/tools/publish.test.mjs
node sites/tools/publish.mjs build /tmp/built
node sites/tools/publish.mjs place /tmp/built /tmp/pub/sandbox/sites
```

Node の版は `sites/.node-version`。
