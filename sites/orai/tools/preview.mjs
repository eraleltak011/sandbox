// 見てもらうための、1ページにまとめた版を作る（claude.ai の非公開ページ用）
//   SITE_BASE=/preview-base/ npm run build && node tools/preview.mjs dist 出力先
import fs from 'node:fs'; import path from 'node:path';
const [, , D, O] = process.argv, B = process.env.SITE_BASE ?? '/preview-base/';
for (const d of ['a', 'assets', 'fonts', 'j']) fs.cpSync(path.join(D, d), path.join(O, d), { recursive: true });
for (const f of ['assets/thumb.webp']) fs.rmSync(path.join(O, f), { force: true });
const pages = fs.readdirSync(D, { recursive: true }).map(String).filter((f) => f.endsWith('index.html')).sort((a, b) => a.length - b.length);
const name = (u) => u.split('#')[0].replace(/index\.html$/, '').replace(/^\/|\/$/g, '').replaceAll('/', '-') || 'top';
const css = new Set(), titles = {}, now = {}; let views = '', head = '', foot = '';
for (const f of pages) {
  const h = fs.readFileSync(path.join(D, f), 'utf8'), id = name(f), i = h.indexOf('<main'), j = h.indexOf('</main>');
  titles[id] = h.match(/<title>(.*?)<\/title>/)[1]; now[id] = h.match(/href="([^"]+)" aria-current="page"/)?.[1].slice(B.length) ?? '';
  for (const m of h.matchAll(/<link rel="stylesheet"[^>]*>/g)) css.add(m[0]);
  views += `<section class="view" id="v-${id}"${id === 'top' ? '' : ' hidden'}>${h.slice(h.indexOf('>', i) + 1, j)}</section>\n`;
  if (id === 'top') { head = h.slice(0, i); foot = h.slice(j + 7); }
}
let out = head.replace(/<link rel="stylesheet"[^>]*>/g, '').replace(/<meta name="astro-view-transitions[^>]*>/g, '').replace(/<script type="module" src="[^"]*ClientRouter[^"]*"><\/script>/, '')
  .replace('</head>', `${[...css].join('')}<style>.view[hidden]{display:none}</style></head>`)
  .replace('</title>', '</title><meta name="claude:search" content="架空の中古レコード屋「オーライレコード」のサイトの見本。日本語ラップ、ソウル、パンク、和モノの38枚を、一覧でも、木の箱をめくる立体でも探せる。押すと試聴でき、カートと買い取りの目安もある。レコード店、通販サイト。">')
  + `<main id="main">${views}</main>` + foot;
out = out.replace(/<a href="[^"]*#sites-street">.*?<\/a>/g, '').replace(/href="([^"]*)"/g, (m, u) => !u.startsWith(B) || /^(a|assets|fonts|j)\//.test(u.slice(B.length)) ? m : `href="#${name(u.slice(B.length))}"`);
out = out.replaceAll(B, './').replace(/ transition:persist="[^"]*"| data-astro-transition-[a-z]+(="[^"]*")?/g, '');
const route = `<script>window.__hitotsu=1;{const T=${JSON.stringify(titles)},N=${JSON.stringify(Object.fromEntries(Object.entries(now).map(([k, u]) => [k, u ? name(u) : ''])))};let at='top';
const show=(n)=>{if(!T[n])return;at=n;for(const v of document.querySelectorAll('.view'))v.hidden=v.id!=='v-'+n;for(const a of document.querySelectorAll('header nav a')){if(N[n]&&a.getAttribute('href')==='#'+N[n])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}document.title=T[n];scrollTo(0,0);document.dispatchEvent(new Event('astro:page-load'))};
const cur=()=>location.hash.slice(1)||'top';addEventListener('hashchange',()=>{if(cur()!==at)show(cur())});
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented)return;let u=a.getAttribute('href');if(u==='#tsugi'){e.preventDefault();a.closest('.view').querySelector('#tsugi').scrollIntoView();return}const d=u.match(/^\\.\\/(list|guide|cart)\\/$/);if(d)u='#'+d[1];if(u.startsWith('./item/'))u='#item-'+u.split('/')[2];const n=u.slice(1);if(u[0]!=='#'||!T[n])return;e.preventDefault();if('hako' in a.dataset)window.__orai.hirake=true;if(cur()!==n)location.hash=n;show(n)});
addEventListener('load',()=>show(T[cur()]?cur():'top'))}</script>`;
out = out.replace('</body>', route + '</body>');
fs.writeFileSync(path.join(O, 'index.html'), out);
for (const f of fs.readdirSync(path.join(O, 'a'))) { const p = path.join(O, 'a', f); if (f.includes('ClientRouter')) fs.rmSync(p); else if (f.endsWith('.js')) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll(B, './')); }
const n = fs.readdirSync(O, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).length;
console.log(pages.length, '場面', (out.length / 1024).toFixed(0), 'KB', n, 'ファイル');
