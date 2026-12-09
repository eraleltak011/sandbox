# 札付き探偵「消えた一等賞」

心理バトルB案を組み込んだ第一話です。リポジトリ直下で `python3 -m http.server 8000` を実行すれば、ビルドなしで開きます。

- [第一話「消えた一等賞」](http://localhost:8000/games/satsutsuki/prize/)
- [開発用の独立心理バトル練習場](http://localhost:8000/games/satsutsuki/psychology-battle/)
- ゲームの台本・探索・捜査手帳・推理：`prize/`
- 共通のバトル画面とルール：`psychology-battle/`
- 共通の文字送り：`reader-effects.js`
- イラスト・小物・音声：`assets/`

本編は既存URLを維持します。セーブ先は旧本編・カードV2・練習場と分離しているので、初回は新規開始になります。既存セーブの削除や上書きは行いません。

## 開発・検証

```sh
node --test games/satsutsuki/tests/*.test.cjs
node games/satsutsuki/psychology-battle/balance.cjs
```

内部の接続、旧版への参照、テストの内容は [心理バトルの統合メモ](docs/psychology-main-integration.md)。事件の設計は [第一話の設計](docs/prize-case.md)（ネタバレあり）。
