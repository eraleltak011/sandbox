// 次の水曜の放送と、いまの状態を、見た日の時計から出す（日本時間）
const H = 36e5, D = 24 * H;
export function koyomi(now = Date.now()) {
  const j = new Date(now + 9 * H), hi = Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate());
  let add = (3 - j.getUTCDay() + 7) % 7; const t = now + 9 * H - hi;
  if (add === 0 && t >= 21 * H) add = 7;
  const start = hi + add * D + 20 * H - 9 * H, d = now - start;
  const state = d < 0 ? 'mae' : d < 54 * 6e4 ? 'nama' : 'nokori';
  return { start, state, nokoriMs: -d, keika: d, ...hizuke(start) };
}
export function hizuke(ms) {
  const j = new Date(ms + 9 * H);
  return { nen: j.getUTCFullYear() - 1925, tsuki: j.getUTCMonth() + 1, hi: j.getUTCDate(), yobi: '日月火水木金土'[j.getUTCDay()] };
}
export function ato(ms) {
  const m = Math.ceil(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `あと${d}日と${h}時間` : h ? `あと${h}時間${m % 60}分` : `あと${m}分`;
}
