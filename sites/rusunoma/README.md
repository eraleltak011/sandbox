# 留守の間（るすのま）

だれもいない時間にだけ取材に行く、架空の雑誌の見本。Astro で組み立て、動く所（時刻の帯）だけ Svelte を使う。

- **記事を足す:** `src/content/kiji/<ID>.md` に書き、写真を `src/img/<ID>.webp` に置き、`src/lib/butai.ts` に1行足す。横に置く写真は `src/lib/soe.ts`。
- **知らせ、忘れもの、予定、時刻の帯:** `src/lib/data.ts`。曜日は日付から計算される。
- **題字:** `tools/lettering.py`。床に置く字は、床の遠近に合わせて輪郭を曲げている。港の題字は、`tools/crane_mask.py` で抜いたクレーンのうしろに入る。
- **本文の書体:** 使っている字だけを入れてある。文を変えたら `tools/fonts.py` で作り直す。
- **確かめる:** `npm ci --ignore-scripts && npm run build && node tools/check.mjs`
- **写真:** すべてCC0。作者とファイル名は `src/lib/data.ts` の `SHASHIN`。[taste-skill](https://github.com/Leonxlnx/taste-skill)（MIT）に入っていた写しを使った。
- **書体:** SIL OFL 1.1。題字は輪郭だけを絵として入れている。
