# 描画手順 JSON の書き方

`node tools/render.mjs 手順.json 出力.png --zoom 6 --bg 6aa8d0` で描く。`--crop x,y,w,h` で一部だけ拡大できる。
1座標 = 1ドット。左上が 0,0。ドットの中心は 0.5。輪郭はぼけない。`draw` を上から順に重ねる。

```json
{ "style": "sfc", "kind": "person", "method": "solo", "size": [32, 48],
  "brief": "この絵をもう一度描かせるための指示文",
  "palette": { "ink": "#1a1c2c", "coat1": "#29366f", "coat2": "#3b5dc9" },
  "defs": { "button": [ { "px": ["ab"], "map": { "a": "gold1", "b": "gold2" } } ] },
  "draw": [ { "note": "上着", "group": [ ... ] } ] }
```

## 形（塗る場所）
| 書き方 | 意味 |
|---|---|
| `"smooth": [[x,y],...]` | 点をなめらかに結んで閉じた形。点を `[x,y,1]` にすると角になる。いちばん使いやすい |
| `"poly": [[x,y],...]` | 直線で結んだ形 |
| `"path": "M0 0 C.. Q.. L.. Z"` | SVG の path（M L H V C S Q Z、小文字は相対） |
| `"ellipse": [cx,cy,rx,ry,傾き度]` `"rect": [x,y,w,h]` `"all": true` | 楕円、四角、全体 |
| `"also": [形...]` `"minus": [形...]` | 形を足す、くり抜く |

`"on": ["色",...]` を付けると、いまその色が置かれているドットだけに塗る。影や模様を物からはみ出させないために使う。`"not"` は逆。

## 命令
| 命令 | 意味 |
|---|---|
| `{"fill":"色", 形}` | 塗る。`"none"` で消す（group の中では、その紙の絵だけが消える） |
| `{"tone":{"明":"暗",...}, 形}` | 今ある色を対応表で置き換える。複数の素材にまたがる影や光を一度に落とせる。`"mix":0.5,"pattern":"check"` で網かけ |
| `{"line":"色","curve":[[x,y],...],"w":1}` | 線。`curve` なめらか、`pts` 直線、`path` も可。`"w":[1,3,1]` で入りと抜き。`"close":true` で閉じる |
| `{"dither":["色a","色b",...],"from":[x,y],"to":[x,y], 形}` | 網かけの階調。`"center":[cx,cy,rx,ry]` で放射、`"mix":0〜1` で一定。`pattern` は bayer check line diag dots |
| `{"volume":["暗","中","明"], 形か on, "round":8}` | 縁からの距離で丸みを作り、段に分けて陰影を付ける。`light:[x,y,z]` 光の来る向き（左上手前なら [-0.5,-0.65,0.6]）、`range:[0.15,0.98]`、`soften:0.6` で段の境を網かけ |
| `{"edge":"色"}` | 今のグループの外側に1ドットの輪郭。`"side":"in"` で内側。`"edgeMap":{"塗り":"輪郭色"}` で場所ごとに輪郭の色を変える。`"dir":[-1,-1]` でその向きに空きがある縁だけ（ふち光）。`on` で相手の色、`"against":["色"]` でその色に接する縁だけ |
| `{"px":["..kk..","kwwk"],"at":[x,y],"map":{"k":"ink"}}` | ドットを直接置く。`.` は透明。目、口、金具に |
| `{"scatter":"色","density":0.1,"seed":1, 形か on}` | ばらまく |
| `"stroke":true` | `tone` や `dither` などに付けると、形のかわりに `line` と同じ path / curve / pts と `w` で範囲を決める。筆の一刷きだけ暗くするときに使う |
| `{"group":[命令...]}` | 別の紙に描いてから重ねる。`edge` や `on` はその紙の中だけで効く（外の絵の色を条件にする命令は group の外に置く）。`"at":[dx,dy]` ずらす、`"flip":x` 軸で裏返す、`"sym":x` 左右両方に描く、`"under":true` 今ある絵の下に入れる、`"recolor":{"a":"b"}`、`"rot":[度, x, y]` で x,y を中心に回す（時計回りが正。座標を回すので線は崩れない。`px` は位置だけ動く） |
| `{"use":"defs の名前", "at":..}` | 部品を使い回す。オプションは group と同じ |

`note` に「何を描いているか」を書いておくと、エラーの場所と、あとで読む人の助けになる。

## コツ
- 部品ごとに `group` を分け、奥から順に重ねる。グループの最後に `edge` を置くと、部品どうしの境目がはっきりする。
- 影は `tone` か `on` 付きの `fill` で、形として描く。`volume` は丸い物（帽子、鞄、柱）だけ。平らな布や顔に使うと風船に見える。
- 顔は 1 ドットで表情が変わる。`px` で置いて、`--crop` で拡大して見る。
- 意味のない孤立ドットを残さない。線の太さと段の幅をそろえる。

- `smooth` に角の印（3つめの値 1）を混ぜると、隣の辺がふくらむことがある。円柱や台座のように直線と弧がまじる形は `path` のほうが確実。
- `edge` の `side:"in"` で左上を明るくすると、左下の階段で明暗が交互になることがある。続けて `"dir":[0,1]` で暗い色に戻す。
- 線の点は `[12.5, 8.5]` のようにドットの中心で書く。整数で書くと、1ドットだけ横にずれて出っぱることがある。
- `px` の文字は、`map` に書かなければ色名そのものとして読まれる。

## 加工（生成画像からドット絵へ）
`draw` の代わりに `"source": "../ref.png"` と `process` を書く。`crop` 切り出す範囲、`size` 出来上がり、`key` 抜く背景色、`tolerance`、`holes` 内側の背景も抜く、`palette` 寄せる色 または `colors` 色数、`dither` 0〜1、`flat` 決めた色に近い所を網かけせず無地で残す幅（0〜0.4）、`contrast` `saturation` `brightness`、`despeckle` 浮いたドットを消す回数、`outline` 縁の色、`fringe` 縁に混ざった背景色を外側からはがす回数、`tile` `[8, 3]` なら8×8ドットのマスごとに3色まで、`despill` それでも残った背景の色みを引く強さ（小さいほど強い。12前後）、`keepDark` 1ドットの中でこの割合を超えた暗い色（目や口）を優先、`average` いちばん多い色ではなく平均を使う、`rank` 色を `palette` と同じ数にまとめてから明るさの順に割り当てる。`tint` 縮めたあとも背景の色あいが残ったドットを透明にする強さ（40前後）。

生成画像を切って使う書き方は、ほかに2つある。
- コマを切り出す: `frames` のコマに `draw` の代わりに `"crop": [x,y,w,h], "at": [ax,ay]` を書く。元の絵のその範囲を `process.scale` 倍に縮め、範囲の下の真ん中をコマの `[ax,ay]` に合わせて置く。
- 地図の素材にする: 地図に `"images": { "名前": { "source", "process" } }` を書く。物は `{ "image": "名前", "at", "base", "block" }`、地面は `{ "tex": "名前", "rect": […] }` で、模様を鏡写しに並べて形の中を埋める（`at` 並べ始め、`mix` 0〜1 で網かけに薄める、`"mirror": false` でそのまま並べる）。

# 動く絵と、表情のある絵
`draw` のかわりに `frames` を持つ。部品は `defs` に置き、コマごとに `use` の `at` `rot` で動かすと、形がそろう。`node tools/sheet.mjs 絵.json 出力.png --zoom 4` で全コマを並べて見る。

```json
{ "kind": "sprite", "char": "tanuki", "size": [64, 64], "foot": [32, 60],
  "frames": { "idle1": { "name": "立ち1", "draw": [ { "use": "body", "at": [0, 1] } ] } },
  "anims": { "idle": { "name": "立ち", "fps": 3, "frames": ["idle1", "idle2"] },
             "walk": { "name": "歩き", "fps": 9, "stride": 26, "frames": ["walk1", "..."] },
             "act":  { "name": "丼を差し出す", "fps": 6, "frames": ["act1", "..."] } } }
```
- **操作キャラ（sprite）**: 右向きで描く（左は裏返す）。`foot` は足もとの中心で、全コマで同じ。`stride` は歩き1周で進むドット数。`"ms": [140, 100, …]` を書くと、コマごとの長さを変えられる（コマと同じ数。書かなければ `fps` で同じ長さ）。
- **会話絵（talk）**: `"faces": { "normal": { "name": "ふつう", "closed": "コマ名", "open": "コマ名", "blink": "コマ名" } }` と、`"lines": [{ "face": "normal", "text": "せりふ" }]`。`blink` は省ける。
- 同じ人の絵は `char` をそろえる。「動かす」の画面で、操作キャラと会話絵が組になる。同じ人を別の作り方（`solo` と `style`）でも描いたら、同じ `char` を付けると「並べて比べる」で横に並ぶ。組は作り方ごとに分かれる。

# 舞台（「動かす」の画面）
`soko.json` の `stages` に `scene`（場面の JSON）、`top` `bottom` `left` `right`（歩ける範囲）を書く。`skip` に書いた note の手順は抜き、`front` は人より手前に重ねる。

# 歩ける地図
`"kind":"map"`。大きさは1024×1024まで。画面は320×180で、カメラが追う。`node tools/map.mjs 地図.json 出力.png --walk --people --crop x,y,320,180 --zoom 3` で見て調べる（`NG` は、住人の所へ歩いて行けない印）。

| 書くもの | 意味 |
|---|---|
| `draw` | 地面だけ。道、水、床、光だまり、影 |
| `props` | 立っている物。`at` 左上、`size`、`base` 地面に触れる線（人の足がこれより下なら人が手前）、`block` 足もとの歩けない範囲、`draw` か `frames`＋`fps`。`"same":"id"` と `"flip":true` で使い回す |
| `over` | いつも人より手前の物（電線など） |
| `solid` / `open` | 歩けない地面と、その上で歩ける所（橋）。`[x,y,w,h]` か `{"poly":[[x,y],…]}` |
| `spots` / `start` / `places` | 住人の立つ所（`char`、`at`、`dir`）、入口、町の名前の範囲 |

# 増やし方
`js/` や `style.css` を直したときも、最後に `node tools/build.mjs` を実行する。`index.html` の版の印が変わり、見ている人に古いファイルが残らない。
JSON を置いて `node tools/build.mjs` を動かすと、倉庫に並ぶ。画面のコードは変えなくてよい。間違いがあると `NG` と理由が出る。

| 増やす物 | すること |
|---|---|
| 世界観 | `soko.json` の `worlds` に `{ "id", "name", "text" }` を足す |
| 画風 | `styles/<id>/style.json` を置く。`{ "id", "no", "name", "world", "rule" }`。`no` が大きいほど先に並ぶ。`world` は、その画風の絵の既定の世界観 |
| 画風の派生 | `style.json` に `"family": "gendai"` を足す。まとまりの名前は `soko.json` の `families` |
| 絵 | `styles/<id>/works/<名前>.json` を置く。`"name"` `"kind"`（scene cast など）`"method"`（solo guided edit）が要る。`"world"` で画風の既定と違う世界観にできる |
| 作り方を比べる絵 | `styles/<id>/{solo,guided,edit}/<題材>.json` を置く |
| 題材の種類 | `soko.json` の `kinds`。`"span": 2` で2列ぶんの幅になる |

`node tools/build.mjs gendai gendai-kin` のように id を付けると、その画風だけ描き直す。お手本なし（solo）の絵に `reference` があると `NG` になる。
