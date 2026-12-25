# 作品を足す

さわるのは、自分の作品のフォルダだけ。

1. フォルダを作る: `node tools/new.mjs game <ID> "題名"`（サイトなら `site`）。IDは英字の小文字で、そのままURLになる。
2. その中で作る。絵も音も部品も、外から読まずに中へ置く。
3. `work.json` の空の所を埋め、小さい絵 `assets/thumb.webp`（960×540）を置く。表紙があれば `cover/` に置く。
4. `node tools/check.mjs <ID>` で抜けを調べる。最後に `node tools/check.mjs`。

これで、一覧、番号、新着、試作室に自動で出る。

## ゲーム（`games/lab/<ID>/`）

- `index.html` を開けば、組み立てなしで動く形にする。
- 保存の鍵はIDで始める（`<ID>`、`<ID>.mute` など）。公開したあとは変えない。
- 戻るリンクは `../../../#games-street`。

## サイト（`sites/<ID>/`）

- 架空の見本だと分かる言葉と、戻るリンク `../../#sites-street` を入れる。
- 何も送らない。電話、メール、よその物の読みこみもなし。
- **素のHTML:** `index.html` を置くだけ。
- **フレームワーク:** `package.json`、`package-lock.json`、`tools/check.mjs`（できたページの調べ物）を置く。`npm run build` で `dist/index.html` ができること。
  - URLの頭は環境変数 `SITE_BASE` で渡る。Astro と Vite なら `base: process.env.SITE_BASE ?? '/'`。
  - 部品の版は1つに決める（`^` なし）。部品の準備の命令（install script）とサーバーの機能は使えない。
  - `thumb` のファイルは `public/` の中に置く（`work.json` には `public/` を書かない）。

## work.json

| 名前 | 中身 |
|---|---|
| `title` `line` `kind` | 題名、何をする作品かの1行（30字くらいまで）、種類（「さがす」「服の店」など） |
| `pitch` | 紹介。1〜2文 |
| `thumb` | 小さい絵の場所（16:9） |
| `stage` | ゲーム: さわり心地、遊べる形、仕上げ。サイト: 下書き、見られる形、仕上げ |
| `opened` | 足した日時（`2026-12-25 14:30`）。あとで変えない |
| `updated` | 更新日（`2026-12-25`） |
| `changelog` | 更新の記録。新しい物が上。`date`、`text`（作った側の記録）、`say`（新着に出る、見る人への一言。25字くらい）。最初の1つの `text` は「最初の公開」で始める |

なくてもよい物:

| 名前 | 中身 | ないとき |
|---|---|---|
| `obi` | 帯の色 `["#地", "#字"]` | 控えの色が付く |
| `place` | ページに並ぶ順。`1.5` のように間にも入れられる | うしろに、新しい順 |
| `verb` | ボタンの字 | 「遊ぶ」「見る」 |
| `news` | `changelog` がない作品の、新着の一言 | `line` が出る |
| `questions` `learned` `skills` `video` | 試作室に出る制作の記録 | 出ない |
| `pixel` | `cover/pic.webp` がドット絵なら `true`（ぼかさずに出す） | ふつうの絵 |

`order` は、`opened` ができる前からある作品の並び順。新しい作品には書かない。

## 表紙（`cover/`）

- `wide.webp`（1600×900）と `tall.webp`（1080×1350）。題名は絵の中に入れる。両方なければ `thumb` が出る。
- 横いっぱいに見せたい作品だけ、題字 `title.svg` と、題字のない絵 `pic.webp` も置く。

`shokai/index.html` を作ると、「紹介を読む」が付く。
