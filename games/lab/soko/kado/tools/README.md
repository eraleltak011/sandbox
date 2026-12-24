# さわれる街角の作り方

同じ夕方の街角（貸本屋）と、スズ、ゲン、ハナの3人を、5つの画風で作った見本です。ここ（`tools/`）は公開されません。公開されるのは、1つ上の `index.html`、`kado.js`、`img/`、`fonts/`、`licenses.txt` です。

## 作り直す
1. `cd games/lab/soko/kado/tools && npm ci`（three.js、esbuild、文字2つ）
2. `src/` を直す。名前と説明は `../../soko.json` の `scenes`
3. `node build.mjs`。ページに出す字が増えたら `node build.mjs --fonts`（Python の fonttools と brotli が要る）
4. 見た目が変わったら、一覧の絵 `../img/<id>.webp`（1100×640）も撮り直す
5. 倉庫の一覧も `node games/lab/soko/tools/build.mjs` で作り直す

## ファイル
| ファイル | 中身 |
|---|---|
| `core.js` | 空、夕方と夜の光、あと処理、3人の歩く道 |
| `people.js` | 立体の人。点描、霧角、箱庭の3つで同じ物を使う |
| `town_geo.js` | 全部を立体で組んだ町。点描と箱庭 |
| `town_tex.js` | 面に絵を貼る町。宵灯と霧角 |
| `hd2d.js` 宵灯 / `pix3d.js` 点描 / `ps1.js` 霧角 / `mini.js` 箱庭 / `paper.js` 紙町 | 画風ごとの材質、光、仕上げ |
| `ui.js` `page.html` | ページの動きと形 |
| `../tex/` | 宵灯の面に貼るドット絵。`build_tex.mjs` が skill-vault の `modern-pixel-art` の部品で描く（`KIT=` で場所を渡す） |

## 人を増やす
- **点描、霧角、箱庭:** `people.js` に `who === '名前'` を1つ足し、3つのファイルの `person(k, 'hana')` の並びに加える。前は +x の向き。足と腕は `joint` で作ると歩きが付く。
- **紙町:** `paper.js` の `doll` に部品を描き足す。`px, py` が割りピンの場所。
- **宵灯:** 右向きのドット絵（立ち4コマ、歩き8コマを横1列）を `tex/out/` に置き、`hd2d.js` の一覧に足もとの位置を書く。
- 歩く道は `core.js` の `walkers`。

## 建物を増やす
- **立体の町:** `town_geo.js` の `box` `cyl` `sph` `tiles` で組む。色の名前は `colors.js`。
- **絵を貼る町:** 面の絵を1枚ずつ用意し、`town_tex.js` の `q(絵, 幅, 高さ, x, y, z)` で置く。1m は 32 ドット。
- **紙町:** `sheet(幅, 高さ, 描く関数)` を1枚の紙として、奥から `put` で立てる。

## 測ったこと（2026-12-24）
- 人を1人足す1回目: 立体26秒、切り絵23秒。ドット絵は前の作業で仕上げまで約6分。
- 1画面を描く時間（GPU のない試験機、幅390）: 霧角14、宵灯292、点描302、紙町431、箱庭663ミリ秒。軽さの順番だけに意味がある。スマホの実機では未確認。
