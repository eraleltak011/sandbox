# 夜間郵便

夜間郵便は、画風の倉庫の町（Gemini の絵を加工したもの）と住人（画風だけお手本の、アニメ付きの絵）を使っています。`node games/lab/yubin/tools/build.mjs` で倉庫から素材を写します。配達員は、住人と同じ画風のお手本（倉庫の `styles/gendai/ref.png` と `ref_scene.png`。Gemini の絵）を見て、Claude の担当が描画手順（`art/hero.json`、`art/hero_face.json`）で一から描いたものです。`node games/lab/yubin/tools/hero_bake.mjs` でゲーム用のコマに焼きます。決まりと物語の抜けは `node games/lab/yubin/sim.test.mjs` で調べます。
