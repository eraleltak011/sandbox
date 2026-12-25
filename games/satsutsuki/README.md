# 札付き探偵

リポジトリ直下で `python3 -m http.server 8000` を実行すれば、ビルドせずに試遊できます。

- [第一話「消えた一等賞」](http://localhost:8000/games/satsutsuki/prize/)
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
- [今回の移行と検証](docs/episode-refactor.md)
- [心理バトル練習場](psychology-battle/README.md)

テストは `node --test games/satsutsuki/tests/*.test.cjs` で実行できます。
