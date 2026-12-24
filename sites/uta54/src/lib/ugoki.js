import { koyomi, hizuke, ato } from './koyomi.js';
const q = new URLSearchParams(location.search).get('ima'); // 確かめるとき用。?ima=2026-12-30T20:10
const zure = q ? new Date(q + ':00+09:00') - Date.now() : 0;
function kaku() {
  const k = koyomi(Date.now() + zure);
  for (const e of document.querySelectorAll('[data-hi]')) { const h = hizuke(k.start - e.dataset.hi * 7 * 864e5); e.textContent = (e.dataset.nen ? `昭和${h.nen}年` : '') + `${h.tsuki}月${h.hi}日`; }
  for (const e of document.querySelectorAll('[data-nen-dake]')) e.textContent = k.nen;
  for (const e of document.querySelectorAll('[data-ato]')) e.textContent = k.state === 'mae' ? ato(k.nokoriMs) : k.state === 'nama' ? 'ただいま生放送中' : 'いま、のこりの六分です';
  document.documentElement.dataset.state = k.state;
}
kaku(); setInterval(kaku, 2e4);
