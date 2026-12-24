# 歌の五十四分

五十四分で終わる生放送に、第一位の歌がいつも入りきらない、架空の歌番組のサイト。Astro で組み立てる。

- **曲、歌手、はがきの枚数、これまでの放送:** `src/lib/data.ts`。順位と山の高さ（1枚0.22ミリ）はここから計算される。
- **日付:** 次の水曜を、見た日の時計から出す（`src/lib/koyomi.js`）。`?ima=2026-12-30T20:10` で好きな時刻の表示を見られる。
- **題字:** `python3 tools/logo.py`。「の」の円は6分ぶん、36度欠けている。
- **書体:** 使っている字だけを入れてある。文を変えたら `tools/fonts.py` で作り直す。Zen Antique と Zen Kaku Gothic Antique（SIL OFL 1.1）。
- **確かめる:** `npm ci --ignore-scripts && npm run build && node tools/check.mjs`
- **写真:** 画像生成AIで作った。人も番組も実在しない。
