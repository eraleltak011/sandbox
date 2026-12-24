// node A/kit/check.mjs [ファイル...]   works/*.json を全部検査し、1行ずつ結果を出す(色、色数、足もと、孤立した1ドット)
import fs from 'node:fs'; import path from 'node:path'; import { A, inspect } from './kit.mjs';
const args = process.argv.slice(2), dir = path.join(A, 'works'), files = args.length ? args : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(dir, f));
let bad = 0;
for (const f of files) {
  const art = JSON.parse(fs.readFileSync(f, 'utf8')), name = path.basename(f);
  if (!art.frames) { console.log(`--  ${name}: コマのない絵(${art.kind})。人物の検査はしない`); continue; }
  const { errors, warns, info } = inspect(art); if (errors.length) bad++;
  console.log(`${errors.length ? 'NG' : 'OK'}  ${name}: ${info.colors ?? '?'}色 ${info.frames ?? '?'}コマ 孤立${info.lone ?? '?'}${info.height ? ' 背' + info.height : ''}${errors.length ? ' | ' + errors.join(' / ') : ''}${warns.length ? ' | 注意 ' + warns.join(' / ') : ''}`);
}
process.exitCode = bad ? 1 : 0;
