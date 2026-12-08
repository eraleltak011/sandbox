# 夕暮れ小路

町家の路地を抜けて、坂の上の小さな社へ歩く一人称の3D散策ゲーム。three.js（ビルド不要の ES modules）で動きます。

- 目的：手水舎で清める → お参りする → おみくじを引く（参拝すると夕暮れから夜に移り変わる）
- 操作：PC はクリックで視点ロック、WASD／矢印で移動、Shift で早歩き、E で調べる。スマホは画面左で移動、右で見回す

## 構成

| パス | 内容 |
| --- | --- |
| `js/main.js` | 描画・時間帯・画質調整・遊びの流れ |
| `js/sky.js` | 実写の空のドーム（夕暮れ↔夜のクロスフェード、太陽の光芒） |
| `js/post.js` | 光の筋（1/4解像度）と色調の後処理。PC は GTAO（AO）も使用 |
| `js/world.js` | 町家・路地・電柱・境内・竹林・紅葉などの組み立て（大半はコードで生成） |
| `js/materials.js` | PBR 材質と、暖簾・提灯・看板などの canvas テクスチャ |
| `js/player.js` | 移動・当たり判定・タッチ操作 |
| `js/audio.js` | 環境音・効果音・琴風の BGM・残響（WebAudio で合成。音声ファイルなし） |
| `vendor/three/` | three.js r187（MIT）と使用するアドオン |
| `assets/` | Poly Haven の素材を WebP に変換したもの |
| `tools/build_assets.py` | 素材の取得と変換（Pillow が必要） |

## 素材

モデル・テクスチャ・HDRI はすべて [Poly Haven](https://polyhaven.com/) の CC0 素材です（表記義務はありませんが、タイトル画面に記載しています）。

- 空・環境光（HDRI）：belfast_sunset_puresky（夕暮れ）、qwantani_night_puresky（夜・天の川）
- テクスチャ：grey_stone_path, japanese_stone_wall, weathered_planks, white_plaster_rough_01, grey_roof_tiles, hinoki_planks, gravel_floor, dark_wooden_planks
- モデル：wooden_lantern_01, wooden_bucket_01/02, planter_pot_clay, potted_plant_02/04, concrete_cat_statue, rock_moss_set_01, fern_02

素材を作り直すとき（空の変換には numpy と opencv-python-headless も必要）：

```sh
python3 -m venv /tmp/venv && /tmp/venv/bin/pip install pillow numpy opencv-python-headless
/tmp/venv/bin/python tools/build_assets.py /tmp/polyhaven-cache assets
```
