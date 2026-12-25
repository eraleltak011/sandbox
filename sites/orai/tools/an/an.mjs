// 見くらべの見本に、案の切りかえ板を足す。node tools/an/an.mjs 見本のフォルダ（tools/preview.mjs のあとに動かす）
import fs from 'node:fs'; import path from 'node:path';
const O = process.argv[2], f = path.join(O, 'index.html'); fs.copyFileSync(new URL('an.css', import.meta.url), path.join(O, 'a/an.css'));
const G = [['mi', '見出し', [['ima', 'いま'], ['obi', '黒帯'], ['ita', '仕切り板']]], ['ka', 'カート', [['ima', 'いま'], ['sen', '線だけ']]]];
const board = `<div class="kirikae" role="group" aria-label="案の切りかえ"><button type="button" class="tatamu" aria-expanded="true">案をしまう</button>${G.map(([k, t, l]) => `<div><span>${t}</span>${l.map(([v, s]) => `<button type="button" data-an="${k}" data-v="${v}">${s}</button>`).join('')}</div>`).join('')}</div>
<script>{const R=document.documentElement,su=(k,v)=>{R.dataset[k]=v;for(const b of document.querySelectorAll('[data-an='+k+']'))b.setAttribute('aria-pressed',b.dataset.v===v)};su('mi','ita');su('ka','sen');document.querySelector('.kirikae').addEventListener('click',e=>{const t=e.target.closest('.tatamu');if(t){const a=t.getAttribute('aria-expanded')!=='true';t.setAttribute('aria-expanded',a);t.textContent=a?'案をしまう':'案をひらく'}const b=e.target.closest('[data-an]');if(b)su(b.dataset.an,b.dataset.v)})}</script>`;
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</head>', '<link rel="stylesheet" href="./a/an.css"></head>').replace('</body>', board + '</body>'));
