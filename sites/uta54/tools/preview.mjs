// 見てもらうための、1ページにまとめた版（claude.ai の非公開ページ用）
//   SITE_BASE=/preview-base/ npm run build && node tools/preview.mjs 出力先
import fs from 'node:fs';import path from 'node:path';
const O = process.argv[2], D = path.resolve(import.meta.dirname, '../dist'), B = '/preview-base/';
fs.rmSync(path.join(O, 'a'), { recursive: true, force: true }); for (const d of ['a', 'assets', 'fonts', 'img']) fs.cpSync(path.join(D, d), path.join(O, d), { recursive: true });
const V = ['', 'hagaki', 'hito', 'nokori', 'bangumi'], css = new Set(), js = new Set(), T = {}; let views = '', head = '';
for (const v of V) {
  let h = fs.readFileSync(path.join(D, v, 'index.html'), 'utf8'); const id = v || 'top';
  T[id] = h.match(/<title>(.*?)<\/title>/)[1]; if (!v) head = h.slice(0, h.indexOf('<body'));
  for (const m of h.matchAll(/<link rel="stylesheet"[^>]*>/g)) css.add(m[0]);
  h = h.slice(h.indexOf('<body')); h = h.replace(/<script type="module"[\s\S]*?<\/script>/g, (m) => (js.add(m), ''));
  h = h.slice(h.indexOf('>') + 1, h.lastIndexOf('</body>')).replace(/<a class="tobu"[\s\S]*?<\/a>/, '').replace(/<p><a href="[^"]*#sites-street">[\s\S]*?<\/a><\/p>/, '').replace('id="main"', `id="main-${id}"`);
  h = h.replace(/id="(na|no|nz)"/g, `id="$1-${id}"`).replace(/url\(#(na|no|nz)\)/g, `url(#$1-${id})`);
  views += `<div class="view p-${id}" id="v-${id}"${v ? ' hidden' : ''}>${h}</div>\n`;
}
let out = head.replace(/<link rel="stylesheet"[^>]*>/g, '').replace('</title>', '</title><meta name="claude:search" content="架空の昭和51年の歌番組「歌の五十四分」のサイトの見本。新聞の番組欄のような組み方で、リハーサルの記録写真、今週の十曲、はがきの山で決まる順位、出演者、放送されなかった六分を読める。音楽番組、テレビ番組のサイト。">')
  .replace('</head>', `${[...css].join('')}<style>.view[hidden]{display:none}</style></head>`) + `<body>${views}`;
out = out.replaceAll(/href="\/preview-base\/([^"]*)"/g, (m, u) => { if (/^(a|assets|fonts|img)\//.test(u)) return m; const [p, k] = u.split('#'); return `href="#${k ? 'hito-' + k : p.replace('/', '') || 'top'}"`; });
out = out.replace(/<article id="/g, '<article id="hito-') + [...js].join('') + `<script>{const T=${JSON.stringify(T)};const show=()=>{const k=location.hash.slice(1),n=T[k]?k:k.startsWith('hito-')?'hito':'top';for(const v of document.querySelectorAll('.view'))v.hidden=v.id!=='v-'+n;document.title=T[n];const e=k.startsWith('hito-')&&document.getElementById(k);if(e)e.scrollIntoView();else scrollTo(0,0)};addEventListener('hashchange',show);if(location.hash.length>1)show()}</script></body></html>`;
fs.writeFileSync(path.join(O, 'index.html'), out.replaceAll('url(' + B + 'img/yama', 'url(../img/yama').replaceAll(B, './'));
console.log(V.length, '場面', Math.round(out.length / 1024), 'KB');
