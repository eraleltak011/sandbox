// 番組は昭和51年12月22日（水）の夜で止めてある。見た日の曜日と時刻をその週に重ねて、放送までの残りを出す（日本時間）
const H = 36e5, D = 24 * H;
export function koyomi(now = Date.now()) {
  const j = new Date(now + 9 * H), hi = Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate());
  let add = (3 - j.getUTCDay() + 7) % 7; if (add === 0 && now + 9 * H - hi >= 21 * H) add = 7;
  const d = now - (hi + add * D + 11 * H);
  return { state: d < 0 ? 'mae' : d < 54 * 6e4 ? 'nama' : 'nokori', nokoriMs: -d };
}
export function ato(ms) {
  const m = Math.ceil(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `あと${d}日と${h}時間` : h ? `あと${h}時間${m % 60}分` : `あと${m}分`;
}
