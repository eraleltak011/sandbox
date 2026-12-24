// 色の表。画風の倉庫「夜の灯り」と同じ色。tone は「今ある色」を光の強さで置き換える表
export const PAL = { n0: '11141c', n1: '181e29', n2: '1f2c36', n3: '2a3d45', n4: '3d5a5c', n5: '5f7d74', p1: '211e2d', p2: '33293b', p3: '4d3d4c', e0: '261d22', e1: '3a2a2a', e2: '5e4134', e3: '906546', e4: 'c49763', a1: '7a3b2a', a2: 'b5562f', a3: 'e08a3c', a4: 'f6c56b', a5: 'fff0b8', r0: '381a26', r1: '5a2230', r2: '8f3338', r3: 'c14a3f', r4: 'e0785a', g0: '1d2f2b', g1: '2f4a3a', g2: '4f7050', g3: '86a060', c1: '1d2538', c2: '2c3a54', c3: '465a72', w1: '8f8a76', w2: 'cfc29c' };
export const NAMES = ['none', ...Object.keys(PAL)];                // 0 は透明
export const at = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const table = (o) => { const t = Uint16Array.from({ length: 4096 }, (_, i) => i); for (const [a, b] of Object.entries(o)) t[at[a]] = at[b]; return t; };
// 冷たいまま一段明るく / 暖かい色へ / 芯に近い所
export const COOL = table({ n0: 'n1', n1: 'n2', n2: 'n3', n3: 'n4', n4: 'n5', p1: 'p2', p2: 'p3', e0: 'e1', e1: 'e2', e2: 'e3', r0: 'r1', r1: 'r2', g0: 'g1', g1: 'g2', c1: 'c2', c2: 'c3', c3: 'n5' });
export const WARM = table({ n0: 'e0', n1: 'e1', n2: 'e1', n3: 'e2', n4: 'e3', n5: 'e4', p1: 'e0', p2: 'e1', p3: 'e2', e0: 'e1', e1: 'e2', e2: 'e3', e3: 'e4', r0: 'r1', r1: 'r2', r2: 'r3', r3: 'r4', g0: 'g1', g1: 'g2', g2: 'g3', c1: 'e0', c2: 'e1', c3: 'e2', w1: 'w2', a1: 'a2', a2: 'a3' });
export const HOT = table({ n0: 'e1', n1: 'e2', n2: 'e2', n3: 'e3', n4: 'e4', n5: 'a4', p1: 'e1', p2: 'e2', p3: 'e3', e0: 'e2', e1: 'e3', e2: 'e4', e3: 'a4', e4: 'a4', r0: 'r2', r1: 'r3', r2: 'r4', r3: 'r4', g0: 'g2', g1: 'g3', g2: 'g3', c1: 'e1', c2: 'e2', c3: 'e3', w1: 'w2', w2: 'a5', a1: 'a3', a2: 'a4', a3: 'a4', a4: 'a5' });
