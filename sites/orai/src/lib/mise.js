import * as oto from './oto.js';
// ページを移っても、カートと試聴はそのまま続く。どこにも保存しない（ページを閉じると消える）
const { B, dai, BUNRUI, SORYO, MURYO, TESURYO } = JSON.parse(document.getElementById('daicho').textContent), by = Object.fromEntries(dai.map((b) => [b.id, b]));
const S = (window.__orai ??= { kago: [], q: '', kiki: null, hako: null, shibo: {}, uke: 'okuru' });
const V = () => document.querySelector('.view:not([hidden])') ?? document.getElementById('main');
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], yen = (n) => '¥' + n.toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function mise() {
  for (const e of $$('[data-kazu]')) { e.textContent = S.kago.length; e.classList.toggle('aru', S.kago.length > 0); }
  for (const e of $$('[data-ireru]')) if (!e.disabled) { const i = S.kago.includes(e.dataset.ireru); if ('ic' in e.dataset) e.setAttribute('aria-label', i ? `${e.dataset.t}はカートに入っています。カートを見る` : `${e.dataset.t}をカートに入れる`); else e.textContent = i ? 'カートを見る' : 'カートに入れる'; e.setAttribute('aria-pressed', i); }
  for (const e of $$('[data-kiku]')) { const on = S.kiki && S.kiki.id === e.dataset.kiku && (e.dataset.kyoku == null || +e.dataset.kyoku === S.kiki.k); e.setAttribute('aria-pressed', !!on); if ('ic' in e.dataset) e.setAttribute('aria-label', on ? '試聴を止める' : `${e.dataset.t}を試聴する`); else if (e.dataset.kyoku == null) e.textContent = on ? '止める' : '試聴する'; }
  for (const e of $$('[data-jake]')) e.classList.toggle('mawaru', S.kiki?.id === e.dataset.jake);
  const bar = $('.bar'); bar.hidden = !S.kiki; if (S.kiki) { const b = by[S.kiki.id]; $('img', bar).src = `${B}j/${b.id}-s.webp`; $('b', bar).textContent = S.kiki.t; $('span', bar).textContent = `${b.t}　${b.a}`; $('a', bar).href = window.__hitotsu ? `#item-${b.id}` : `${B}item/${b.id}/`; }
  S.hako?.play(S.kiki ? S.hako.l.findIndex((b) => b.id === S.kiki.id) : -1); cart();
}
function cart() {
  const c = $('[data-cart]', V()); if (!c) return; const l = S.kago.map((x) => by[x]), n = l.length, sho = l.reduce((a, b) => a + b.p, 0), mise = S.uke === 'mise', oku = mise || n >= MURYO ? 0 : SORYO;
  c.innerHTML = n ? `<ul>${l.map((b) => `<li><a href="${B}item/${b.id}/"><img src="${B}j/${b.id}-s.webp" width="320" height="320" alt=""></a><p><a href="${B}item/${b.id}/"><b>${b.t}</b></a>${b.a}<br><span>${b.f}　${/[^\x00-\x7f]/.test(b.vb) ? b.vb : `盤 ${b.vb}／ジャケット ${b.vj}`}</span></p><strong>${yen(b.p)}</strong><button type="button" data-dasu="${b.id}" aria-label="${b.t}をカートから外す">外す</button></li>`).join('')}</ul>
  <fieldset class="uke"><legend>受け取りかた</legend>${[['okuru', '送ってもらう', '3日から5日で届きます'], ['mise', 'お店で受け取る', '送料はかかりません']].map(([v, t, x]) => `<label><input type="radio" name="uke" value="${v}" ${S.uke === v ? 'checked' : ''}><span><b>${t}</b>${x}</span></label>`).join('')}</fieldset>
  <dl class="kei"><div><dt>${n}枚の小計</dt><dd>${yen(sho)}</dd></div><div><dt>送料</dt><dd>${oku ? yen(oku) : '無料'}</dd></div><div class="gou"><dt>合計<small>税込</small></dt><dd>${yen(sho + oku)}</dd></div></dl>
  ${oku ? `<p class="ato">あと${MURYO - n}枚で、送料が無料になります。<a href="${B}list/">ほかの盤も見る</a></p>` : ''}
  <p class="ato">支払いは、銀行振込か代金引換（手数料${TESURYO}円）</p><p class="koko">架空のお店なので、注文はできません。選んだ盤は、ページを閉じると棚にもどります。</p><button type="button" class="susumu" disabled>注文に進む</button>` : '';
  $('.kara', V()).hidden = n > 0;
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
  const ne = $('[data-ne]', e), jo = $('[data-jo]', e), q = S.q.trim(), kagi = e.dataset.na + '/' + q, h1 = $('h1', e), se = $('.setsu', e), qi = $('.saga input'); if (qi) qi.value = S.q;
  h1.dataset.m ??= h1.textContent; se.dataset.m ??= se.textContent; h1.textContent = q ? `「${q}」` : h1.dataset.m; se.textContent = q ? '' : se.dataset.m;
  const erabu = [f, ne, jo].filter(Boolean), zenbu = [...erabu, n], nara = (x) => x.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[\s、。・,.'&＆]/g, '');
  const go = q.split(/[\s　]+/).map(nara).filter(Boolean), wara = new Map(all.map((b) => [b, nara([b.id, b.t, b.a, b.l, b.y, b.f, BUNRUI.find((g) => g.id === b.h).name, b.yomi, ...b.men.flat(), ...b.hito].join('|'))]));
  const mukashi = S.shibo[kagi]; zenbu.forEach((x, i) => { x.value = mukashi?.[i] ?? (x === n ? 'd' : ''); });
  const hit = (b) => (!f?.value || b.f === f.value || (f.value === 'LP' && b.f === '2LP')) && (!ne.value || (([a, z]) => b.p >= a && b.p <= z)(ne.value.split('-').map(Number))) && (!jo.value || (jo.value === '1' ? !/^VG/.test(b.vb) : b.vb !== 'VG')) && go.every((w) => wara.get(b).includes(w));
  // 新しい順のときだけ、入荷日の見出しを間に入れる
  const kugiri = (iru) => { const mise = $$('.shina:not([hidden]):not(.sold)', ul), hi = [...new Set(mise.map((x) => x.dataset.d))]; ul.replaceChildren(...$$('.shina', ul)); if (iru) hi.forEach((d, i) => { const ko = mise.filter((x) => x.dataset.d === d), h = document.createElement('li'), [, m, z] = d.split('-').map(Number); h.className = 'hi'; h.innerHTML = `<b>${m}.${z}</b>${i ? 'の入荷' : 'の新入荷'}<span>${ko.length}枚</span>`; ul.insertBefore(h, ko[0]); }); };
  const jk = $('.joken', e), run = () => { const ok = new Set(all.filter(hit).map((b) => b.id)), k = n.value, val = (x) => k === 'd' ? -Date.parse(x.dataset.d) : k === '-p' ? -x.dataset.p : +x.dataset[k];
    li.sort((a, b) => a.classList.contains('sold') - b.classList.contains('sold') || val(a) - val(b)).forEach((x) => { x.hidden = !ok.has(x.dataset.id); ul.append(x); }); kugiri(k === 'd' && !q && ok.size > 8);
    $('.kensu b', e).textContent = ok.size; $('.nashi', e).hidden = ok.size > 0; $('.dougu', e).hidden = $('.hanrei', e).hidden = !ok.size && erabu.every((x) => !x.value); S.shibo[kagi] = zenbu.map((x) => x.value);
    const on = erabu.filter((x) => x.value); $('.aku', e).textContent = on.length ? `しぼりこみ中（${on.length}）` : 'しぼりこむ'; jk.hidden = !on.length && !q; jk.innerHTML = on.map((x) => `<button type="button" data-hazu="${erabu.indexOf(x)}" aria-label="${x.selectedOptions[0].text}を外す">${x.selectedOptions[0].text}<i>×</i></button>`).join('') + (on.length > 1 || q ? `<button type="button" class="zen" data-hazu="all">${q ? '検索をやめて全部見る' : '条件をすべて外す'}</button>` : ''); };
  jk.onclick = (v) => { const t = v.target.closest('[data-hazu]'); if (!t) return; if (t.dataset.hazu === 'all') { erabu.forEach((x) => { x.value = ''; }); if (q) { S.shibo[kagi] = null; S.q = ''; return hajime(); } } else erabu[t.dataset.hazu].value = ''; run(); };
  for (const x of zenbu) x.onchange = run; run();
  const aku = $('.aku', e); aku.onclick = () => aku.setAttribute('aria-expanded', aku.parentElement.classList.toggle('ake'));
  const mode = async (m) => { if (m === 'hako' && !all.some(hit)) return; for (const b of $$('[data-mikata]', e)) b.setAttribute('aria-pressed', b.dataset.mikata === m); const h = m === 'hako'; ul.hidden = h; $('.hako', e).hidden = !h; for (const x of $$('.shibo,.hanrei', e)) x.hidden = h; $('.nashi', e).hidden = h || all.some(hit); if (h && !S.hako) await hako(e, all.filter(hit)); };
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
// スマホの詳細で、カートのボタンが画面から出たら下に出す
let mihari; function kaubar() { mihari?.disconnect(); const k = $('.kaubar', V()), t = $('.joho .botan', V()); document.body.classList.remove('kau'); if (k && t) { mihari = new IntersectionObserver(([x]) => document.body.classList.toggle('kau', !x.isIntersecting && x.boundingClientRect.top < 0)); mihari.observe(t); } }
function hajime() { if (!$('.ichiran', V())) { const i = $('.saga input'); if (i) i.value = ''; } kaubar(); const na = $('.ue2'), im = $('[aria-current]', na); if (im) na.scrollLeft = im.offsetLeft - 16; ichiran(); mitsu(); mise(); }

if (!window.__oraiOn) {
  window.__oraiOn = 1;
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button,a'); if (!t) return;
    if (t.dataset.kiku) { e.preventDefault(); kiku(t.dataset.kiku, t.dataset.kyoku == null ? null : +t.dataset.kyoku); }
    else if (t.dataset.ireru) { const id = t.dataset.ireru, i = S.kago.indexOf(id); if (i < 0) { S.kago.push(id); mise(); const k = $('.kago b'); k.classList.remove('pon'); void k.offsetWidth; k.classList.add('pon'); } else $('header .kago').click(); }
    else if (t.dataset.dasu) { S.kago.splice(S.kago.indexOf(t.dataset.dasu), 1); mise(); }
    else if (t.classList.contains('tomeru')) { oto.stop(); S.kiki = null; mise(); }
    else if ('hako' in t.dataset) S.hirake = true;
  });
  // 分類やメニューから一覧へ行くときは、前の検索を持ちこまない
  document.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && !a.matches('.saki') && a.closest('.ue,.shita,.pan,.nashi,.midashi,.bun,.cart')) S.q = ''; }, true);
  document.addEventListener('change', (e) => { if (e.target.name === 'uke') { S.uke = e.target.value; cart(); $(`[name=uke][value=${S.uke}]`, V())?.focus(); } });
  document.addEventListener('submit', (e) => { if (!e.target.matches('.saga')) return; e.preventDefault(); S.q = e.target.q.value; $('.ichiran', V()) && !$('.ichiran h1', V()).dataset.g && location.pathname.endsWith('/list/') ? hajime() : $('.saki', e.target).click(); }, true);
  document.addEventListener('astro:page-load', hajime);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.kiki) { oto.stop(); S.kiki = null; mise(); } });
}
