# 試作通り

作りかけのゲームとサイトを置く場所です。トップ、ゲームのページ、サイトのページは `front/` で組み立てます。作品1つにつき記録（`work.json`）が1つあり、一覧と新着はそこから自動で並びます。足し方は [front/README.md](front/README.md) にあります。

前のトップ（動くドット絵の町、`index.html` と `assets/street/`）は、`front/` を組み立てられなかったときの控えとして残しています。前からのリンク `#games-street` と `#sites-street` は、ゲームのページとサイトのページへ進みます。

## ゲームの通り

- もういいかい（題は仮）：`games/lab/tobidasu/`
- 夜鳴きそばの笛：`games/lab/yonaki/`
- 湯あがりの忘れもの：`games/lab/wasuremono/`
- 夜間郵便：`games/lab/yubin/`
- モフ村：`games/lab/mofu-home/`
- 画風の倉庫：`games/lab/soko/`
- 雨やどりレコード：`games/lab/amayadori/`
- 夜ふけのスケート：`games/lab/skate/`（雨やどりレコードの主人公で滑る。絵は `tools/skater.py save` と `tools/town.py save`）
- 真夜中の水族館：`games/lab/aquarium/`
- 資材置き場（歩く試験）：`games/lab/yard/`
- 試作室（作り方と更新の記録）：`games/lab/`

次の2本はトップから外しています。ファイルとURLは残っているので、`index.html` にリンクを足せば戻せます。

- 札付き探偵「消えた一等賞」：`games/satsutsuki/prize/`
- 3D散策「夕暮れ小路」：`games/yugure/`
- ゲームの開発資料：[札付き探偵のREADME](games/satsutsuki/README.md)／[夕暮れ小路のREADME](games/yugure/README.md)

## サイトの通り

- もどりや（靴と傘の修理店。架空のお店の見本）：`sites/modoriya/`
- 四階半（セレクトショップ。架空のお店の見本）：`sites/yonkaihan/`
- 留守の間（架空の雑誌。だれもいない時間にだけ取材に行く）：`sites/rusunoma/`
- オーライレコード（中古レコード屋。架空のお店の見本）：`sites/orai/`
- 歌の五十四分（昭和51年の歌番組。架空の番組の見本）：`sites/uta54/`
- 暮浜グランドホテル（昭和がまだつづく岬のホテル。架空のホテルの見本）：`sites/kurehama/`

サイトは `sites/<ID>/` に置き、`work.json` を足して `node front/tools/lists.mjs` を実行します。控えのトップにも建物を出すには、`assets/street/street.js` の `SCENES.sites` の `doors` と `spots` と `lamps` に足します。食い違いと、見本だと分かる表示、何も送らないことは `node --test sites/sites.test.mjs` で調べます。

## ローカル起動

リポジトリ直下で `python3 -m http.server 8000` を実行し、<http://localhost:8000/> を開きます。

## 公開

GitHub Pages の Source を **GitHub Actions** に設定します。`main` への更新で `.github/workflows/pages.yml` が公開ファイルを生成し、Pages に配信します。

公開URL：<https://eraleltak011.github.io/sandbox/>

ゲーム本体・素材・テストは各ゲームのディレクトリにまとめています。ゲーム内の相対パスと保存キーを維持しているため、同じ公開ドメインでの既存セーブを継続して使えます。札付き探偵のテストは `node --test games/satsutsuki/tests/*.test.cjs` で実行できます。

試作は `games/lab/<ID>/` に置き、`work.json` を足して `node front/tools/lists.mjs` を実行すると、ゲームのページと試作室の両方に並びます。`games/lab/prototypes.json` と `sites/sites.json` はこの命令で作られる一覧です。`games/` 以下は自動で公開されます（`tests/`・`tools/`・`README.md` は公開対象外）。

画風の倉庫の絵は `games/lab/soko/styles/<画風>/<作り方>/<題材>.json` の手順から描いています。書き方は `games/lab/soko/FORMAT.md`、1枚だけ確かめるには `node games/lab/soko/tools/render.mjs 手順.json 出力.png --zoom 6`、全部作り直すには `node games/lab/soko/tools/build.mjs` です。画風「朝霧」（`styles/gendai-asagiri/`）は量産の実験で、共有の色（`kit/palette.json`）、画風の決まり（`kit/style.md`）、人物の型（`kit/kit.mjs`）、小物と建物の部品（`kit/props.mjs`）を先に作り、絵は `src/*.mjs` から書き出しています。使い方は `kit/README.md`、検査は `node games/lab/soko/styles/gendai-asagiri/kit/check.mjs` です。画風「宵市」（`styles/gendai-yoiichi/`）は、1人と1軒ずつ手で描く自前のスキル `modern-pixel-art` で描いた独自の世界観で、JSON だけを置いています。

倉庫の「さわれる街角」（`games/lab/soko/kado/`）は、同じ街角を5つの画風で作った立体と切り絵の見本です。名前と説明は `soko.json` の `scenes`、作り直し方と人や建物の増やし方は `games/lab/soko/kado/tools/README.md` にあります。three.js（MIT）は `kado.js` の中にまとめてあり、外からは何も読みこみません。

トップの通りは `assets/street/` にあります。昼（`day.webp`）と夜（`night.webp`）の絵を見ている人の時刻で混ぜ、灯り（`glow.webp`）を1つずつ足しています。通りの物を触ったときの動きは `street.js` の `SPOTS` で決めます。

資材置き場の人・建物・道具は、画像を描かずに `games/lab/yard/tools/` の数式の立体から焼いています。`python games/lab/yard/tools/build.py`（numpy と Pillow が必要）で全部作り直せます。火花と煙だけは PixelForge（MIT）で作りました。

雨やどりレコードの絵と音は、画像も録音も使わずに `games/lab/amayadori/tools/` で作っています。人物は `bake_people.py`(服は `people.py` の部品で、`clerk_上着_ズボン` の名前で形ちがいを焼く。髪・帽子は `clerk_h_名前`、ブーツは `clerk_s_boots_ズボン` の名前で重ね絵として焼く。色の表に材質を足すときは必ず末尾に足す。モブは同じファイルの `MOBS` の表に1行足す)、古着屋の店内は `furugi.py save`、雑踏のモブの部品は `crowd.py save`(体 `crowd_体つき_服`、頭 `crowd_h_体つき_頭`。だれをどこに置くかは `js/crowd.js` の席の表 SPOTS)、繁華街は `gai.py save`、居酒屋は `izakaya.py save`、クラブは `club.py save`、店内は `shop.py save`、自宅は `home.py save`、店までの通りは `street.py save`、曲と効果音は `music/build.py`、通りに建つ店は `street_front.py` です。絵は色の番号だけを持ち、曲ごとに色の表を差し替えます。会話の抜けは `node games/lab/amayadori/story.test.mjs` で調べます。

もういいかいの町と人は、画風の倉庫の「紙町」と同じ切り絵の描き方で、開いたときにその場で描いています。直し方は `games/lab/tobidasu/README.md`、最後まで遊べるかは `tools/playthrough.mjs` で確かめます。

夜間郵便は、画風の倉庫の町（Gemini の絵を加工したもの）と住人（画風だけお手本の、アニメ付きの絵）を使っています。`node games/lab/yubin/tools/build.mjs` で倉庫から素材を写します。配達員は、住人と同じ画風のお手本（倉庫の `styles/gendai/ref.png` と `ref_scene.png`。Gemini の絵）を見て、Claude の担当が描画手順（`art/hero.json`、`art/hero_face.json`）で一から描いたものです。`node games/lab/yubin/tools/hero_bake.mjs` でゲーム用のコマに焼きます。決まりと物語の抜けは `node games/lab/yubin/sim.test.mjs` で調べます。

夜鳴きそばの笛は、町と屋台を `games/lab/yonaki/tools/town.mjs` で描き、住人は画風の倉庫の絵（Claude が描いたもの）を `tools/people.mjs` で写しています。曲と効果音は録音を使わず、その場で合成します。決まりの抜け道は `node --test games/lab/yonaki/sim.test.mjs`、題から大みそかまでの画面のつながりは `node games/lab/yonaki/tools/flow.mjs` で調べます。音の大きさは `tools/mix.mjs` が作る頁で測れます。

控えのトップには場面が3つあります（`street.js` の `SCENES`）。最初は町の角（`assets/street/kado/`）で、次に来たときは前にいた通りから始めます。覚えるのは `localStorage` の `shisaku.side` だけです。ゲームから戻るとゲームの通り、`#games-street` と `#sites-street` を付けて開くとその通りから始まります。角の絵を差し替えるときは、`assets/street/kado/` に絵を置き、同じ場所の `scene.json`（絵の名前、押せる所、灯り、最初に中央に置く所）を直します。絵は下から順に何枚でも重ねられます。いまは町（`machi_`）、道しるべ（`michishirube_`）、手前の屋台や人（`temae_`）の3枚です。元の町並みは ChatGPT に描かせた1枚で、看板、傘、海、手前の物はあとから足しています。サイトの通りは `assets/street/sites/` です。

サイトの通りの絵は `games/lab/street/tools/` で描いています（numpy、Pillow、GNU Unifont、IPAゴシックが必要）。元の絵は、コミット 42babf0 の `assets/street/` です。

```
python3 games/lab/street/tools/sites.py 元の絵 assets/street/sites
python3 games/lab/street/tools/kado.py 角の絵の場所 assets/street/kado
```

`kado.py` は、描きあがった角の絵を軽くして入れ、`scene.json` の `ver` も新しくします。サイトの通りの絵を変えたら、`SCENES` の `ver` を直します。値は `sites/sites.test.mjs` が教えてくれます。

ゲームの通りの建物に入れるようにするには、`street.js` の `SPOTS` に `enter`、`DOORS` に扉の位置を足します。通りと一覧の食い違いは `node --test games/lab/street.test.mjs` で調べます。`assets/street/` を変えたら `index.html` の `?v=` も新しくします。値はこのテストが教えてくれます。

通りの銭湯、そばの屋台、モフ村ゆきのバス停、郵便局は、Gemini に描かせた絵を加工して置きました。頼んだ文と切り抜く範囲は `games/lab/street/prompts.json`、背景を抜いて縮めるのは `cut.mjs`、通りに置いて夜と灯りを作るのは `place.py` です（numpy、Pillow、GNU Unifont が必要）。看板の「モフ村ゆき」「郵便」と、のれんの「そば」の字は、あとから描いています。置く前の3枚は、コミット 295c4ee の `assets/street/` にあります。それまでの、コードで描いた3つは `games/lab/yonaki/tools/street_three.py` で作り直せます。
