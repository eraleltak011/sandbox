# 暮浜グランドホテル（くれはま）

昭和がまだつづいている岬に立つ、架空のホテルの公式サイト。Astro だけで組み立てる。

- **1行の設定:** 百年ぶんの日めくりが届いたので、暦がいまも昭和のままのホテル。日が沈むとチェックインで、部屋はフロントの鍵棚からえらぶ。
- **下敷き:** 本人の `grand_hotel`（3Dのロビー）。赤い絨毯の大階段、緑の大理石、鍵棚、201号室、廊下、海の見える崖。ロビー、フロント、201号室、廊下の絵は、その画面を元にした。
- **部屋と鍵棚:** `src/lib/heya.ts`。**食事、館内、歩み、お知らせ、予定:** `src/lib/naka.ts`。**昭和の暦と日の入り:** `src/lib/hi.ts`（式で計算。緯度34.8度、東経138.8度あたり）。
- **絵:** ChatGPT の画像生成で作った。元の大きい絵は `tools/img.py` で2つの大きさに、鍵は `tools/kagi.py` で1本ずつに切った。
- **ロゴ:** 画像生成の版下を `tools/logo.py` で輪郭にした（`src/lib/logo.json`）。
- **書体:** Shippori Mincho B1、Zen Kaku Gothic New、Bodoni Moda（SIL OFL 1.1）。使う字だけを入れてあるので、文を変えたら `python3 -I tools/fonts.py <@fontsourceのフォルダ>` で作り直す。
- **予約は遊び:** 名前も連絡先も聞かず、何も送らず、保存もしない。
- **確かめる:** `npm ci --ignore-scripts && npm run build && node tools/check.mjs`
