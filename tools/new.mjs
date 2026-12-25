// 作品のフォルダを1つ作る。node tools/new.mjs game <ID> "題名" ／ node tools/new.mjs site <ID> "題名"
import fs from 'node:fs'; import path from 'node:path'; import { KINDS } from '../front/src/lib/works.mjs';
const [, , type, id, title] = process.argv, K = KINDS[type], ROOT = process.env.SANDBOX ?? path.resolve(import.meta.dirname, '..');
const stop = (t) => { console.error(t); process.exit(2); };
if (!K || !/^[a-z][a-z0-9-]*$/.test(id ?? '') || !title) stop('node tools/new.mjs game か site、小文字の英字のID、"題名" の順に書く');
for (const k of Object.values(KINDS)) if (fs.existsSync(path.join(ROOT, k.dir, id))) stop(`${k.dir}${id} はもうある`);
const now = new Date(Date.now() + 9 * 36e5).toISOString(), day = now.slice(0, 10), at = path.join(ROOT, K.dir, id), esc = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(at, f)), { recursive: true }); fs.writeFileSync(path.join(at, f), s); };
put('work.json', JSON.stringify({ title, line: '', kind: '', opened: `${day} ${now.slice(11, 16)}`, thumb: 'assets/thumb.webp', pitch: '', stage: K.stages[0], updated: day, changelog: [{ date: day, text: '最初の公開', say: '' }] }, null, 2) + '\n');
put('index.html', `<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${esc}</title>\n</head>\n<body>\n<h1>${esc}</h1>\n${type === 'site' ? '<p>架空の見本です。</p>\n' : ''}<p><a href="../../${type === 'site' ? '#sites-street' : '../#games-street'}">一覧へもどる</a></p>\n</body>\n</html>\n`);
put('README.md', `# ${title}\n\n何をする作品か、直し方、確かめ方を書く。\n`);
console.log(`${K.dir}${id}/ を作った。work.json の空の所（line、kind、pitch、say）と assets/thumb.webp（960×540）を入れて、node tools/check.mjs ${id}`);
