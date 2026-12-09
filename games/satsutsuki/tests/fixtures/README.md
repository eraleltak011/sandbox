# First-episode regression fixture

`episode-one-baseline.json.br.base64` was captured from
`eraleltak011/sandbox@51260c79bf19e6c0bc17acb41eabd38e3fb2f2b1` (after PR #48),
before the episode refactor. It contains only synthetic play data produced by
the original chapter and battle reducers, never a player’s data.

It contains actual JSON saves from 12 checkpoints (including opening, practice,
a pending card reaction, withdrawal, retry, both deduction states, clear, and
game over), expected post-load digests, and post-action digests for two play
traces. The pre-life migration fixture contains a compatible terminal loss
payload with the life ledger omitted. After-action comparisons include the full
state and log, available actions, life, deduction gate, notebook and notifications.
Object key order does not affect the digest, but array order does. Digests
for the original story catalog and representative battle dialogue are kept
separately.

Run normally, without setting an environment variable:

```sh
node --test games/satsutsuki/tests/episode-one-baseline.test.cjs
```

Inspect the decoded fixture without changing it:

```sh
node -e 'const b=require("node:fs").readFileSync(process.argv[1],"utf8"); const f=JSON.parse(require("node:zlib").brotliDecompressSync(Buffer.from(b,"base64"))); console.log(JSON.stringify(f,null,2))' games/satsutsuki/tests/fixtures/episode-one-baseline.json.br.base64
```

To reproduce the capture, point the harness at the original pinned checkout:

```sh
SATSUTSUKI_BASELINE_SOURCE=/path/to/pinned-checkout/games/satsutsuki \
  node games/satsutsuki/tests/episode-one-baseline.test.cjs --write-golden
```

Do not regenerate this baseline against the refactored code to make a failing
test pass. The fixture is Base64-wrapped Brotli JSON because the snapshots share
many long dialogue and log entries. No dependency outside Node is needed.
