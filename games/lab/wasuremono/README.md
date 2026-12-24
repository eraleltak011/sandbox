# 湯あがりの忘れもの（作りかけ）

夕方の銭湯に残った忘れ物を、町の人の暮らしぶりを見て持ち主を見抜き、のれんが下りる夜12時までに届ける。

- 遊びの計算: `js/core.js`。暮らしは `js/life.js`、歩ける所は `js/walk.js`、せりふと持ち主は `js/words.js`
- 絵を作り直す: `node tools/build.mjs`（画風の倉庫の絵を読むだけで、倉庫は変えない）
- 確かめる: `node core.test.mjs`（機械に一晩ずつ遊ばせる）

まだない: 画面（`index.html`、`js/main.js`）、音、一覧への登録（`prototypes.json`）
