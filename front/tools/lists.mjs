// 作品ごとの記録（work.json）から、試作室と前のトップが読む一覧を作る。公開のときは publish.mjs が呼ぶ
// 手元で試作室を見るときだけ: node front/tools/lists.mjs（できた2つはリポジトリに入れない）
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { legacy } from '../src/lib/works.mjs';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** prototypes.json と sites.json を dest の下に書く */
export function writeLists(dest, root, broken = null) {
  for (const t of ['game', 'site']) { const { file, data } = legacy(t, root, broken), p = path.join(dest, file); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n'); }
}
/** 前のトップ（index.html）の空の一覧と本数を埋める */
export function fill(html, root, broken = null) {
  for (const [t, key, id, num, memo] of [['game', 'prototypes', 'games', 'nGames', '作り方を見る'], ['site', 'sites', 'sites', 'nSites', '']]) {
    const { file, data } = legacy(t, root, broken), dir = path.posix.dirname(file) + '/';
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
  return html;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const root = path.resolve(import.meta.dirname, '../..'); writeLists(root, root); console.log('games/lab/prototypes.json と sites/sites.json を作った'); }
