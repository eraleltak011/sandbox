// 作品ごとの記録（work.json）から、ほかの場所の一覧を作り直す。node front/tools/lists.mjs
// 試作室が読む prototypes.json と sites.json、素のトップ（index.html）の控えの一覧と本数
import fs from 'node:fs'; import path from 'node:path'; import { legacy } from '../src/lib/works.mjs';
const root = path.resolve(import.meta.dirname, '../..'), write = (f, s) => { const p = path.join(root, f), same = fs.readFileSync(p, 'utf8') === s; if (!same) fs.writeFileSync(p, s); console.log(f, same ? 'そのまま' : '作り直した'); };
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
for (const [t, key, id, num, memo] of [['game', 'prototypes', 'games', 'nGames', '作り方を見る'], ['site', 'sites', 'sites', 'nSites', '']]) {
  const { file, data } = legacy(t, root), dir = path.dirname(file) + '/'; write(file, JSON.stringify(data, null, 2) + '\n');
  const li = data[key].map((p) => { const verb = p.verb ?? (t === 'game' ? '遊ぶ' : '見る'), at = data.stages.indexOf(p.stage), [, m, d] = p.updated.split('-').map(Number), T = esc(p.title);
    return `    <li${t === 'site' ? ' class="site"' : ''}>
      <a class="shot" data-id="${p.id}" href="${dir}${p.url}" tabindex="-1" aria-hidden="true"><img src="${dir}${p.thumb}" alt="" width="960" height="540" loading="lazy" decoding="async"></a>
      <div class="about"><h3>${T}</h3><p>${esc(p.pitch)}</p></div>
      <p class="state"><span class="steps" aria-hidden="true">${data.stages.map((_, i) => `<i${i === at ? ' class="on now"' : i < at ? ' class="on"' : ''}></i>`).join('')}</span><span>段階 <b>${p.stage}</b></span><time datetime="${p.updated}">${m}月${d}日 更新</time></p>
      <div class="go"><a class="play" data-id="${p.id}" href="${dir}${p.url}" aria-label="${T}を${verb}">${verb}</a>${memo ? `<a class="memo" href="games/lab/#${p.id}" aria-label="${T}の作り方を見る">${memo}</a>` : ''}</div>
    </li>
`; }).join('');
  html = html.replace(new RegExp(`(<ul [^>]*id="${id}"[^>]*>\\n)[\\s\\S]*?(  </ul>)`), (_, a, b) => a + li + b).replace(new RegExp(`(id="${num}">)\\d+`), (_, a) => a + data[key].length);
}
write('index.html', html);
