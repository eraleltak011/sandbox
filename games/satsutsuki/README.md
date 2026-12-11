# 札付き探偵

リポジトリ直下で `python3 -m http.server 8000` を実行すれば、ビルドせずに試遊できます。

- [第一話「消えた一等賞」](http://localhost:8000/games/satsutsuki/prize/)
- [第二話「三人が見た持ち出し」](http://localhost:8000/games/satsutsuki/witness/)
- [第三話「戻ってくる青い傘」](http://localhost:8000/games/satsutsuki/umbrella/)
- [第四話「出す前の手紙に返事が来た」](http://localhost:8000/games/satsutsuki/reply/)
- [独立心理バトル練習場](http://localhost:8000/games/satsutsuki/psychology-battle/)
- [仮の第二話（開発専用）](http://localhost:8000/games/satsutsuki/tests/fixture-episode/)
- [仮の第二話を登録した練習場（開発専用）](http://localhost:8000/games/satsutsuki/tests/fixture-episode/lab.html)

既存の本編・練習場のURLとセーブキーはそのままです。仮の第二話はテスト専用です。GitHub Pagesの配信対象から外れています。

## 開発

```sh
node --test games/satsutsuki/tests/*.test.cjs
node games/satsutsuki/psychology-battle/balance.cjs
```

- [新しいエピソードを作る](docs/episode-authoring.md)
- [第二〜四話の画像の発注リスト](docs/episode-art-requests.md)

### 第二〜四話の構成

原案は `docs/satsutsuki-episode-zero` ブランチの事件案（第27便・第13便・第15便）。第一話と同じ「調べる → 心理バトル2戦 → 3問の推理 → 解決」で遊べる案を選んでいます。各話は `episodes/0N-*/` の3ファイルだけで完結します。

| ファイル | 中身 |
|---|---|
| `story.js` | 人物、場所、証拠、台本、推理の3問 |
| `battles.js` | 心理バトルの遷移表と台詞 |
| `episode.js` | 調べる対象、聞き込みの解放条件、場面のつながり、小物 |

共通部品は `shared/episode-kit.js`（標準的な一話の組み立て）と `shared/battle-dialogue-kit.js`（バトル台詞の表を台詞関数にする）。`tests/new-episodes.test.cjs` が各話の定義・通しプレイ・バトルの勝ち筋を確かめます。
- [今回の移行と検証](docs/episode-refactor.md)
- [心理バトル練習場](psychology-battle/README.md)
