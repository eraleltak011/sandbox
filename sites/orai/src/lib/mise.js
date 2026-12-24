import * as oto from './oto.js';
// ページを移っても、カートと試聴はそのまま続く。どこにも保存しない（ページを閉じると消える）
const { B, dai, BUNRUI } = JSON.parse(document.getElementById('daicho').textContent), by = Object.fromEntries(dai.map((b) => [b.id, b]));
const S = (window.__orai ??= { kago: [], q: '', kiki: null, hako: null });
const V = () => document.querySelector('.view:not([hidden])') ?? document.getElementById('main');
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], yen = (n) => '¥' + n.toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function mise() {
  for (const e of $$('[data-kazu]')) { e.textContent = S.kago.length; e.classList.toggle('aru', S.kago.length > 0); }
  for (const e of $$('[data-ireru]')) if (!e.disabled) { const i = S.kago.includes(e.dataset.ireru); e.textContent = i ? 'カートに入っています' : 'カートに入れる'; e.setAttribute('aria-pressed', i); }
  for (const e of $$('[data-kiku]')) { const on = S.kiki && S.kiki.id === e.dataset.kiku && (e.dataset.kyoku == null || +e.dataset.kyoku === S.kiki.k); e.setAttribute('aria-pressed', !!on); if (e.dataset.kyoku == null) e.textContent = on ? '止める' : '試聴する'; }
  for (const e of $$('[data-jake]')) e.classList.toggle('mawaru', S.kiki?.id === e.dataset.jake);
  const bar = $('.bar'); bar.hidden = !S.kiki; if (S.kiki) { const b = by[S.kiki.id]; $('img', bar).src = `${B}j/${b.id}-s.webp`; $('b', bar).textContent = S.kiki.t; $('span', bar).textContent = `${b.t}　${b.a}`; }
  S.hako?.play(S.kiki ? S.hako.l.findIndex((b) => b.id === S.kiki.id) : -1); cart();
}
function cart() {
  const c = $('[data-cart]', V()); if (!c) return; const l = S.kago.map((x) => by[x]);
  c.innerHTML = l.length ? `<ul>${l.map((b) => `<li><a href="${B}item/${b.id}/"><img src="${B}j/${b.id}-s.webp" width="320" height="320" alt=""></a><p><a href="${B}item/${b.id}/"><b>${b.t}</b></a>${b.a}<br>${b.f}</p><strong>${yen(b.p)}</strong><button type="button" data-dasu="${b.id}">外す</button></li>`).join('')}</ul><p class="goukei">${l.length}枚で<strong>${yen(l.reduce((s, b) => s + b.p, 0))}</strong></p><p class="koko">架空のお店なので、注文はここまでです。選んだ盤は、ページを閉じると棚にもどります。</p>` : '';
  $('.kara', V()).hidden = l.length > 0;
}
function kiku(id, k) {
  if (S.kiki && S.kiki.id === id && (k == null || S.kiki.k === k)) { oto.stop(); S.kiki = null; return mise(); }
  const b = by[id], [ty, bpm, key, seed] = b.s; k ??= 0; const names = $$(`[data-kiku="${id}"][data-kyoku]`, V());
  S.kiki = { id, k, t: names[k]?.textContent.trim() || '1曲めを試聴中' }; oto.play([ty, bpm + (k * 7) % 11, key + [0, 3, -2, 5, -4, 2][k % 6], seed + k * 101]); mise();
}

// ---- 一覧: 絞りこみ、並べかえ、箱
function ichiran() {
  const e = $('.ichiran', V()); S.hako?.sute(); S.hako = null; if (!e) return;
  const all = e.dataset.list.split(' ').map((x) => by[x]), ul = $('.tana', e), li = $$('.shina', ul), f = $('[data-f]', e), n = $('[data-narabi]', e);
  const q = S.q.trim().toLowerCase(); const h1 = $('h1', e), se = $('.setsu', e); h1.dataset.m ??= h1.textContent; se.dataset.m ??= se.textContent; h1.textContent = q ? `「${S.q.trim()}」` : h1.dataset.m; se.textContent = q ? '' : se.dataset.m; S.q = '';
  const hit = (b) => (!f.value || b.f === f.value || (f.value === 'LP' && b.f === '2LP')) && (!q || [b.t, b.a, b.l, b.y, BUNRUI.find((g) => g.id === b.h).name, ...b.men.flat(), ...b.hito].join(' ').toLowerCase().includes(q));
  const run = () => { const ok = new Set(all.filter(hit).map((b) => b.id)), k = n.value, val = (x) => k === 'd' ? -Date.parse(x.dataset.d) : k === '-p' ? -x.dataset.p : +x.dataset[k];
    li.sort((a, b) => val(a) - val(b)).forEach((x) => { x.hidden = !ok.has(x.dataset.id); ul.append(x); }); $('.kensu b', e).textContent = ok.size; $('.nashi', e).hidden = ok.size > 0; };
  f.onchange = n.onchange = run; run();
  const mode = async (m) => { if (m === 'hako' && !all.some(hit)) return; for (const b of $$('[data-mikata]', e)) b.setAttribute('aria-pressed', b.dataset.mikata === m); const h = m === 'hako'; ul.hidden = h; $('.hako', e).hidden = !h; for (const x of $$('.narabi', e)) x.hidden = h; if (h && !S.hako) await hako(e, all.filter(hit)); };
  if ($('.hako', e).hidden === false) mode('tana');
  for (const b of $$('[data-mikata]', e)) b.onclick = () => mode(b.dataset.mikata);
  if (location.hash === '#hako' || S.hirake) { S.hirake = false; mode('hako'); }
}
async function hako(e, l) {
  const c = $('canvas', e), te = $('.te', e), G = BUNRUI.filter((g) => l.some((b) => b.h === g.id)); let now = -1;
  const show = (i) => { if (i === now) return; now = i; const b = l[i]; $('.mekuru b', e).textContent = i + 1; $('[data-meku="-1"]', e).disabled = !i; $('[data-meku="1"]', e).disabled = i === l.length - 1;
    te.innerHTML = `<h2>${b.t}</h2><p class="dare">${b.a}</p><p class="shoshi">${b.l}　${b.y}年　${b.f}</p><p class="nedan">${yen(b.p)}<small>税込</small></p><p class="jotai">盤 ${b.vb}　ジャケット ${b.vj}</p><div class="botan"><button type="button" class="kiku" data-kiku="${b.id}">試聴する</button><button type="button" class="ireru" data-ireru="${b.id}" ${b.sold ? 'disabled' : ''}>${b.sold ? '売り切れました' : 'カートに入れる'}</button></div><div class="kaado"><p class="pop">${b.pop}</p><p>${b.note}</p></div><div class="kyoku">${b.men.map((l, m) => `<ol>${l.map((t, k) => `<li><i>${'AB'[m]}${k + 1}</i>${t}</li>`).join('')}</ol>`).join('')}</div><a class="motto" href="${B}item/${b.id}/">くわしく見る</a>`; mise(); };
  $('.mekuru span', e).textContent = l.length; show(0);
  try {
    const [{ makeHako }] = await Promise.all([import('./hako.js'), document.fonts.load('110px "Orai Pop"', G.map((g) => g.name).join('')).catch(() => 0)]);
    const H = makeHako(c, l, (l.length > 12 ? G : []).map((g) => ({ id: g.id, name: g.name })), { calm, src: (id) => `${B}j/${id}.webp`, onMove: () => {}, onSettle: show }); H.l = l; S.hako = H; H.warm();
    const go = (d) => { const i = Math.max(0, Math.min(l.length - 1, H.at + d)); H.go(i); show(i); };
    for (const b of $$('[data-meku]', e)) b.onclick = () => go(+b.dataset.meku);
    c.onkeydown = (v) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[v.key]; if (d) { v.preventDefault(); go(d); } };
  } catch (x) { console.warn(x); let i = 0; const pic = () => { c.parentElement.style.background = `url(${B}j/${l[i].id}.webp) center/contain no-repeat`; show(i); }; c.style.visibility = 'hidden'; pic(); for (const b of $$('[data-meku]', e)) b.onclick = () => { i = Math.max(0, Math.min(l.length - 1, i + +b.dataset.meku)); pic(); }; }
}
// ---- 買い取りの目安
function mitsu() {
  const e = $('[data-mitsu]', V()); if (!e) return; const T = { rap: 780, soul: 620, punk: 540, wamono: 360 };
  const run = () => { const g = $('[name=g]:checked', e).value, j = +$('[name=j]:checked', e).value, n = +$('[type=range]', e).value, m = T[g] * j * n; $('output', e).textContent = n + '枚'; const r = (x) => Math.max(100, Math.round(x / 100) * 100); $('.gaku', e).innerHTML = `${yen(r(m * .75))}<i>〜</i>${yen(r(m * 1.3))}`; };
  e.oninput = run; run();
}
function hajime() { const na = $('.ue2'), im = $('[aria-current]', na); if (im) na.scrollLeft = im.offsetLeft - 16; ichiran(); mitsu(); mise(); }

if (!window.__oraiOn) {
  window.__oraiOn = 1;
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button,a'); if (!t) return;
    if (t.dataset.kiku) { e.preventDefault(); kiku(t.dataset.kiku, t.dataset.kyoku == null ? null : +t.dataset.kyoku); }
    else if (t.dataset.ireru) { const id = t.dataset.ireru, i = S.kago.indexOf(id); i < 0 ? S.kago.push(id) : S.kago.splice(i, 1); mise(); }
    else if (t.dataset.dasu) { S.kago.splice(S.kago.indexOf(t.dataset.dasu), 1); mise(); }
    else if (t.classList.contains('tomeru')) { oto.stop(); S.kiki = null; mise(); }
    else if ('hako' in t.dataset) S.hirake = true;
  });
  document.addEventListener('submit', (e) => { if (!e.target.matches('.saga')) return; e.preventDefault(); S.q = e.target.q.value; $('.ichiran', V()) && !$('.ichiran h1', V()).dataset.g && location.pathname.endsWith('/list/') ? hajime() : $('.saki', e.target).click(); }, true);
  document.addEventListener('astro:page-load', hajime);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.kiki) { oto.stop(); S.kiki = null; mise(); } });
}
