# 湯あがりの忘れもの

夕方の銭湯に残った忘れ物を、町の人の暮らしぶりを見て持ち主を見抜き、のれんが下りる夜12時までに届ける。1回5分ほど。

- 遊びの計算 `js/core.js`、住人の暮らし `js/life.js`、歩ける所 `js/walk.js`、せりふと持ち主 `js/words.js`
- 絵 `js/view.js`、空気の動き `js/air.js`、音 `js/sound.js`、操作 `js/main.js`
- 町の行き先、戸口、部屋の席は `tools/town.mjs`、部屋と忘れ物の絵は `tools/rooms.mjs`。直したら `node tools/build.mjs`（画風の倉庫の絵を読むだけで、倉庫は変えない）
- 確かめる: `node core.test.mjs`（機械に一晩ずつ遊ばせる）
- 同じ夜をもう一度見る: `?seed=5` のように数を付けて開く
