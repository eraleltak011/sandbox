# このリポジトリで作業するClaudeへ

全部は読まなくてよい。やることに合う1枚だけ読む。

- 作品を足す: `docs/add.md`。`node tools/new.mjs` でフォルダを作り、その中だけで作る
- 今ある作品を直す: その作品のフォルダの `README.md`（なければ `work.json`）。直したら `work.json` の `updated` と `changelog` に書く
- トップ、ゲームとサイトのページを直す: `front/README.md`
- 公開、検査、しくみを直す: `docs/publish.md`
- 迷ったら: `docs/README.md`（方針と地図）

終わったら `node tools/check.mjs`。決まりは2つだけ覚える。

1. 作品の作業では、その作品のフォルダの外を変えない。
2. `games/lab/prototypes.json` と `sites/sites.json` は公開のときに作られる。手で書かない。
