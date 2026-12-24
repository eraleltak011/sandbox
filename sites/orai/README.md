# オーライレコード

架空の中古レコード屋のサイト。Astro で49ページを組み立て、箱をめくる所だけ three.js を使う。注文や買い取りはできず、何も送らず、何も保存しない。

- **盤を足す:** `src/data/ban.mjs` に1枚書き、値段と状態と入荷日を `src/data/mise.mjs` に足し、ジャケットを `public/j/<ID>.webp`（800）と `<ID>-s.webp`（320）に置く。`from` に書いた盤は「音を借りている盤」として詳細ページどうしがつながる。
- **店、店員、お知らせ、催し:** `src/data/mise.mjs`。曜日は日付から計算する。
- **箱:** `src/lib/hako.js`。**音:** `src/lib/oto.js`。録音は使わず、押したときにその場で鳴らす。
- **書体:** 使っている字だけを入れてある。文を変えたら `tools/fonts.py` で作り直す。すべて SIL OFL 1.1（`public/fonts/OFL-*.txt`）。
- **絵:** `tools/img.py`（大きさをそろえる）、`tools/three_sleeves.py`（3枚を描く）、`tools/obi.py`（CITY STORY のドット絵6枚に題名の帯をつける）。ほかのジャケットと写真は画像生成。
- **確かめる:** `npm ci --ignore-scripts && npm run build && node tools/check.mjs`
- **見てもらう1ページ版:** `SITE_BASE=/preview-base/ npm run build && node tools/preview.mjs dist 出力先`
- **トップの表紙:** `cover/orai-w.webp` と `cover/orai-t.webp`。通りに建てるときに `front/src/art/cover/` へ写す。
