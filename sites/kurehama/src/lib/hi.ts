// 昭和の暦と、日の入り。画面でも組み立てでも同じ式を使う
const KAN = '〇一二三四五六七八九';
export const kan = (n: number): string => n >= 100 ? (n >= 200 ? KAN[Math.floor(n / 100)] : '') + '百' + (n % 100 ? kan(n % 100) : '') : n >= 10 ? (n >= 20 ? KAN[Math.floor(n / 10)] : '') + '十' + (n % 10 ? KAN[n % 10] : '') : KAN[n];
export const showa = (y: number) => y - 1925;
export const YOBI = '日月火水木金土';
/** 日本時間の年月日 */
export function kyo(now = new Date()) { const d = new Date(now.getTime() + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay(), hm: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
export function tasu(t: { y: number; m: number; d: number }, n: number) { const d = new Date(Date.UTC(t.y, t.m - 1, t.d + n)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() }; }
/** 日の入り（日本時間の分）。緯度34.8度、東経138.8度あたりの、よくある近似式。誤差は1、2分 */
export function hinoiri(y: number, m: number, d: number) {
  const n = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1 + .25), R = Math.PI / 180;
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * R) / (Math.cos(34.8 * R) * Math.cos(dec)) - Math.tan(34.8 * R) * Math.tan(dec)) / R;
  return Math.round(720 - 4 * (138.8 - ha) - eq + 540);
}
export const ji = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
export const hizuke = (t: { y: number; m: number; d: number }) => `昭和${kan(showa(t.y))}年${kan(t.m)}月${kan(t.d)}日`;
