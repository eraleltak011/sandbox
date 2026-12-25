# 前のトップの町（控え）

`index.html` と `assets/street/` の、動くドット絵の町です。新しいトップ（`front/`）を組み立てられなかったときに出ます。**今の姿で止めてあり、新しい作品の建物は足しません。** 下は、町そのものを直すときの覚え書きです。このフォルダは道具だけで、ゲームではありません。

トップの通りは `assets/street/` にあります。昼（`day.webp`）と夜（`night.webp`）の絵を見ている人の時刻で混ぜ、灯り（`glow.webp`）を1つずつ足しています。通りの物を触ったときの動きは `street.js` の `SPOTS` で決めます。

控えのトップには場面が3つあります（`street.js` の `SCENES`）。最初は町の角（`assets/street/kado/`）で、次に来たときは前にいた通りから始めます。覚えるのは `localStorage` の `shisaku.side` だけです。ゲームから戻るとゲームの通り、`#games-street` と `#sites-street` を付けて開くとその通りから始まります。角の絵を差し替えるときは、`assets/street/kado/` に絵を置き、同じ場所の `scene.json`（絵の名前、押せる所、灯り、最初に中央に置く所）を直します。絵は下から順に何枚でも重ねられます。いまは町（`machi_`）、道しるべ（`michishirube_`）、手前の屋台や人（`temae_`）の3枚です。元の町並みは ChatGPT に描かせた1枚で、看板、傘、海、手前の物はあとから足しています。サイトの通りは `assets/street/sites/` です。

サイトの通りの絵は `games/lab/street/tools/` で描いています（numpy、Pillow、GNU Unifont、IPAゴシックが必要）。元の絵は、コミット 42babf0 の `assets/street/` です。

```
python3 games/lab/street/tools/sites.py 元の絵 assets/street/sites
python3 games/lab/street/tools/kado.py 角の絵の場所 assets/street/kado
```

`kado.py` は、描きあがった角の絵を軽くして入れ、`scene.json` の `ver` も新しくします。サイトの通りの絵を変えたら、`SCENES` の `ver` を直します。値は `sites/sites.test.mjs` が教えてくれます。

ゲームの通りの建物に入れるようにするには、`street.js` の `SPOTS` に `enter`、`DOORS` に扉の位置を足します。通りと一覧の食い違いは `node --test games/lab/street.test.mjs` で調べます。`assets/street/` を変えたら `index.html` の `?v=` も新しくします。値はこのテストが教えてくれます。

通りの銭湯、そばの屋台、モフ村ゆきのバス停、郵便局は、Gemini に描かせた絵を加工して置きました。頼んだ文と切り抜く範囲は `games/lab/street/prompts.json`、背景を抜いて縮めるのは `cut.mjs`、通りに置いて夜と灯りを作るのは `place.py` です（numpy、Pillow、GNU Unifont が必要）。看板の「モフ村ゆき」「郵便」と、のれんの「そば」の字は、あとから描いています。置く前の3枚は、コミット 295c4ee の `assets/street/` にあります。それまでの、コードで描いた3つは `games/lab/yonaki/tools/street_three.py` で作り直せます。
