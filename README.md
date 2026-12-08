# ゲームライブラリ

トップページからプレイするゲームを選べます。スマートフォンの縦画面にも対応しています。

- 第一話・通しプレイ版：`games/satsutsuki/trial/`
- 従来版：`games/satsutsuki/`
- 夕暮れ小路（3D散策）：`games/yugure/`
- ゲームの開発資料：[札付き探偵のREADME](games/satsutsuki/README.md)／[夕暮れ小路のREADME](games/yugure/README.md)

## ローカル起動

リポジトリ直下で `python3 -m http.server 8000` を実行し、<http://localhost:8000/> を開きます。

## 公開

GitHub Pages の Source を **GitHub Actions** に設定します。`main` への更新で `.github/workflows/pages.yml` が公開ファイルを生成し、Pages に配信します。

公開URL：<https://eraleltak011.github.io/sandbox/>

ゲーム本体・素材・テスト・開発ツールは `games/satsutsuki/` にまとめています。ゲーム内の相対パスと保存キーを維持しているため、同じ公開ドメインでの既存セーブを継続して使えます。テストは `cd games/satsutsuki` の後、`node --test tests/*.test.cjs` で実行できます。

新しいゲームを追加する際は `games/<ゲームID>/` に配置し、トップの `index.html` にリンクを追加します。`games/` 以下は自動で公開されます（`tests/`・`tools/`・`README.md` は公開対象外）。
