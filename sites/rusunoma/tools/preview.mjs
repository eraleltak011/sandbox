// 見てもらうための、1ページにまとめた版を作る（claude.ai の非公開ページ用）
//   SITE_BASE=/preview-base/ npm run build && node tools/preview.mjs dist 出力先
import fs from 'node:fs';import path from 'node:path';
const [, , D, O] = process.argv, B = process.env.SITE_BASE ?? '/preview-base/';
fs.mkdirSync(O, { recursive: true });
for (const d of ['a', 'assets', 'fonts']) fs.cpSync(path.join(D, d), path.join(O, d), { recursive: true });
const pages = fs.readdirSync(D, { recursive: true }).map(String).filter((f) => f.endsWith('index.html')).sort((a, b) => a.length - b.length);
const name = (u) => { const m = u.match(/(kiji|bunrui)\/([a-z]+)/); return m ? `${m[1]}-${m[2]}` : 'hyoshi'; };
const css = new Set(), scripts = new Set(), titles = {}; let views = '', head = '', foot = '';
for (const f of pages) {
  const h = fs.readFileSync(path.join(D, f), 'utf8'), id = name(f), i = h.indexOf('<main'), j = h.indexOf('</main>');
  titles[id] = h.match(/<title>(.*?)<\/title>/)[1];
  for (const m of h.matchAll(/<link rel="stylesheet"[^>]*>/g)) css.add(m[0]);
  let body = h.slice(h.indexOf('>', i) + 1, j);
  for (const m of h.matchAll(/<script type="module">[\s\S]*?<\/script>/g)) scripts.add(m[0]);
  body = body.replace(/<script type="module">[\s\S]*?<\/script>/g, '');
  views += `<section class="view" id="v-${id}"${id === 'hyoshi' ? '' : ' hidden'}>${body}</section>\n`;
  if (id === 'hyoshi') { head = h.slice(0, i); foot = h.slice(j + 7).replace(/<script type="module">[\s\S]*?<\/script>/g, ''); }
}
let out = head.replace(/<link rel="stylesheet"[^>]*>/g, '').replace('</head>', `${[...css].join('')}<style>.view[hidden]{display:none}</style></head>`)
  .replace('<title>', '<title>').replace('</title>', '</title><meta name="claude:search" content="だれもいない時間にだけ取材に行く、架空の雑誌「留守の間」の見本。大きな写真の中に題字が置いてあり、押すと記事が開く。時刻を動かすと、その時間に人のいない場所が出る。ウェブマガジン、写真雑誌、カルチャー誌。">')
  + `<main id="main">${views}</main>` + foot;
out = out.replace(/<a href="[^"]*#sites-street">.*?<\/a>/g, '<span></span>').replace(/href="([^"]*)"/g, (m, u) => !u.startsWith(B) ? m : /^(a|assets|fonts)\//.test(u.slice(B.length)) ? m : `href="#${name(u)}"`);
out = out.replaceAll(B, './').replaceAll(JSON.stringify(B).slice(1, -1), './');
const route = `<script>{const T=${JSON.stringify(titles)};const show=()=>{const n=T[location.hash.slice(1)]?location.hash.slice(1):'hyoshi';if(location.hash.length>1&&!T[location.hash.slice(1)])return;const go=()=>{for(const v of document.querySelectorAll('.view'))v.hidden=v.id!=='v-'+n;const b=(document.getElementById('v-'+n).querySelector('.fuda span')||{}).textContent;for(const a of document.querySelectorAll('nav a')){if(n!=='hyoshi'&&a.textContent===b)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}document.title=T[n];scrollTo(0,0);dispatchEvent(new Event('resize'))};if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(go);else go()};addEventListener('hashchange',show);document.addEventListener('click',e=>{const a=e.target.closest('a.yomu');if(a){e.preventDefault();location.hash='kiji-'+a.getAttribute('href').split('/').at(-2)}});if(location.hash.length>1)show()}</script>`;
out = out.replace('</body>', [...scripts].join('') + route + '</body>');
// 写真は2つの大きさだけ残し、名前を短くする（置くファイルの数を減らす）
out = out.replace(/((?:\.\/)a\/[^ "&]+ \d+w)(, \.\/a\/[^ "&]+ \d+w)*/g, (m) => { const v = m.split(', '), w = (x) => +x.match(/ (\d+)w$/)[1]; return [...new Set([v.find((x) => w(x) >= 800) ?? v.at(-1), v.filter((x) => w(x) <= 1800).at(-1)])].join(', '); });
let n = 0; const used = new Set([...out.matchAll(/\.\/a\/([^ "&?]+\.webp)/g)].map((m) => m[1]));
for (const f of fs.readdirSync(path.join(O, 'a'))) if (f.endsWith('.webp')) { if (!used.has(f)) fs.rmSync(path.join(O, 'a', f)); else { const t = `${++n}.webp`; fs.renameSync(path.join(O, 'a', f), path.join(O, 'a', t)); out = out.replaceAll('./a/' + f, './a/' + t); } }
fs.writeFileSync(path.join(O, 'index.html'), out);
console.log(Object.keys(titles).length, '場面', (out.length / 1024).toFixed(0), 'KB', fs.readdirSync(path.join(O, 'a')).length, 'ファイル');
