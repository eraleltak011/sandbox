# 夜鳴きそばの笛

夜鳴きそばの笛は、町と屋台を `games/lab/yonaki/tools/town.mjs` で描き、住人は画風の倉庫の絵（Claude が描いたもの）を `tools/people.mjs` で写しています。曲と効果音は録音を使わず、その場で合成します。決まりの抜け道は `node --test games/lab/yonaki/sim.test.mjs`、題から大みそかまでの画面のつながりは `node games/lab/yonaki/tools/flow.mjs` で調べます。音の大きさは `tools/mix.mjs` が作る頁で測れます。
