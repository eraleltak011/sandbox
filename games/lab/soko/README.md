# 画風の倉庫

画風の倉庫の絵は `games/lab/soko/styles/<画風>/<作り方>/<題材>.json` の手順から描いています。書き方は `games/lab/soko/FORMAT.md`、1枚だけ確かめるには `node games/lab/soko/tools/render.mjs 手順.json 出力.png --zoom 6`、全部作り直すには `node games/lab/soko/tools/build.mjs` です。画風「朝霧」（`styles/gendai-asagiri/`）は量産の実験で、共有の色（`kit/palette.json`）、画風の決まり（`kit/style.md`）、人物の型（`kit/kit.mjs`）、小物と建物の部品（`kit/props.mjs`）を先に作り、絵は `src/*.mjs` から書き出しています。使い方は `kit/README.md`、検査は `node games/lab/soko/styles/gendai-asagiri/kit/check.mjs` です。画風「宵市」（`styles/gendai-yoiichi/`）は、1人と1軒ずつ手で描く自前のスキル `modern-pixel-art` で描いた独自の世界観で、JSON だけを置いています。

倉庫の「さわれる街角」（`games/lab/soko/kado/`）は、同じ街角を5つの画風で作った立体と切り絵の見本です。名前と説明は `soko.json` の `scenes`、作り直し方と人や建物の増やし方は `games/lab/soko/kado/tools/README.md` にあります。three.js（MIT）は `kado.js` の中にまとめてあり、外からは何も読みこみません。
