// 曲。音は1つずつ [拍, 長さ, 高さ(MIDI)] で書いてある。同じ旋律を、時刻と場所で着替えさせる
const C = { C: [48, [64, 67, 71]], D: [50, [66, 69, 72]], Bm: [47, [62, 66, 69]], Em: [52, [62, 67, 71]], Am: [45, [64, 67, 72]], G: [43, [62, 66, 71]], G7: [43, [62, 65, 71]] };
const SONG = { chords: ['C', 'D', 'Bm', 'Em', 'Am', 'D', 'G', 'G7', 'C', 'D', 'Bm', 'Em', 'Am', 'D', 'G', 'G'],
  line: [[[0, 1.5, 76], [1.5, 0.5, 79], [2, 2, 83]], [[0, 1.5, 81], [1.5, 0.5, 79], [2, 2, 78]], [[0, 1, 74], [1, 0.5, 76], [1.5, 0.5, 78], [2, 2, 81]], [[0, 3, 79]], [[0, 1.5, 72], [1.5, 0.5, 74], [2, 1, 76], [3, 1, 79]], [[0, 1.5, 78], [1.5, 0.5, 76], [2, 2, 74]], [[0, 2, 71], [2, 1, 74], [3, 1, 76]], [[0, 3, 74]],
    [[0, 1.5, 76], [1.5, 0.5, 79], [2, 1.5, 83], [3.5, 0.5, 86]], [[0, 1.5, 84], [1.5, 0.5, 83], [2, 2, 81]], [[0, 1, 78], [1, 1, 81], [2, 1.5, 83], [3.5, 0.5, 81]], [[0, 3, 79], [3, 1, 76]], [[0, 1, 76], [1, 1, 79], [2, 1, 81], [3, 1, 84]], [[0, 1.5, 83], [1.5, 0.5, 81], [2, 1, 78], [3, 1, 74]], [[0, 4, 79]], []] };
const FEAST = { chords: ['G', 'G', 'Em', 'D', 'G', 'Em', 'C', 'G'],
  line: [[[0, 1, 79], [1, 0.5, 81], [1.5, 0.5, 83], [2, 1, 86], [3, 1, 83]], [[0, 1, 81], [1, 1, 79], [2, 1.5, 76], [3.5, 0.5, 74]], [[0, 1, 76], [1, 0.5, 79], [1.5, 0.5, 76], [2, 1, 74], [3, 1, 71]], [[0, 2, 74], [3, 0.5, 74], [3.5, 0.5, 76]], [[0, 1, 74], [1, 0.5, 76], [1.5, 0.5, 79], [2, 1, 81], [3, 1, 83]], [[0, 1, 86], [1, 0.5, 83], [1.5, 0.5, 81], [2, 2, 79]], [[0, 1, 76], [1, 0.5, 74], [1.5, 0.5, 76], [2, 1, 79], [3, 1, 81]], [[0, 3, 79]]] };
const DRUM = [[0, 'don', 1], [1, 'don', 0.7], [1.5, 'don', 0.5], [2, 'ka', 0.8], [2.5, 'ka', 0.45], [3, 'don', 0.85], [3.5, 'ka', 0.5]];
/** 場面ごとの着替え。bpm 速さ、lead 旋律の楽器、thin 旋律を間引く、arp 分散和音の細かさ（0 はなし）、soft 伴奏の楽器、vol 全体の大きさ（場面どうしの聞こえ方をそろえる） */
export const DRESS = {
  title: { bpm: 72, vol: 1.4, arp: 2, soft: 'pluck', pad: 0.8, bass: 0.7 }, dusk: { bpm: 74, lead: 'flute', arp: 2, soft: 'pluck', pad: 1, bass: 1 }, night: { bpm: 68, vol: 1.4, lead: 'vibe', thin: 1, arp: 1, soft: 'pluck', pad: 1, bass: 0.8 },
  ame: { bpm: 64, vol: 1.45, lead: 'piano', thin: 1, arp: 2, soft: 'piano', pad: 0.7, bass: 0.7 }, matsuri: { bpm: 104, song: 'feast', lead: 'flute', arp: 2, soft: 'pluck', drum: 0.45, bass: 0.8 }, odori: { bpm: 104, song: 'feast', lead: 'fue', arp: 2, soft: 'pluck', drum: 1, bass: 1 }, teiden: { bpm: 56, vol: 2.6, lead: 'box', thin: 1, pad: 0.55 },
  sento: { bpm: 70, vol: 1.6, lead: 'vibe', arp: 1, soft: 'vibe', pad: 0.9, bass: 0.6 }, mise: { bpm: 70, vol: 2.8, lead: 'box', arp: 1, soft: 'box', pad: 0.4 }, end: { bpm: 66, lead: 'flute', arp: 2, soft: 'piano', pad: 1.1, bass: 1 },
};
/** いまの場面。停電と縁日の踊りは、町の中のほかの曲より先 */
export const scene = ({ mode, where, kind, clock, dark }) => mode === 'title' ? 'title' : mode === 'end' ? 'end' : where !== 'town' ? where : dark > 0 ? 'teiden' : kind === 'matsuri' ? (clock > 18.6 && clock < 19.7) || (clock > 20.4 && clock < 21.5) ? 'odori' : 'matsuri' : kind === 'ame' ? 'ame' : clock < 19 ? 'dusk' : 'night';
/** 1小節ぶんの音。{ at 秒, len 秒, note, by 楽器, vol } の一覧と、小節の長さを返す */
export function bar(name, n) {
  const d = DRESS[name], S = d.song === 'feast' ? FEAST : SONG, i = n % S.chords.length, beat = 60 / d.bpm, [root, tri] = C[S.chords[i]], L = [], add = (b, len, note, by, vol) => L.push({ at: b * beat, len: len * beat, note, by, vol: vol * (d.vol ?? 1) });
  if (d.lead) for (const [b, len, note] of S.line[i]) if (!d.thin || (b % 2 === 0 && (n % 32 < 16 || b === 0))) add(b, d.thin ? Math.max(len, 1.8) : len, note, d.lead, 1);
  if (d.arp) { const steps = 4 * d.arp, up = [root + 12, ...tri, tri[1], tri[2]]; for (let k = 0; k < steps; k++) if (k || !d.bass) add(k / d.arp, 1.4, up[[0, 1, 2, 3, 2, 1, 3, 2][(k * (d.arp === 1 ? 2 : 1)) % 8]], d.soft, k % 2 ? 0.55 : 0.75); }
  if (d.bass) { add(0, 1.9, root, 'bass', d.bass); add(2, 1.7, i % 2 ? root + 7 : root, 'bass', d.bass * 0.8); }
  if (d.pad) for (const q of tri) add(0, 4.3, q, 'pad', d.pad);
  if (d.drum) for (const [b, by, v] of DRUM) if (d.drum > 0.6 || b % 2 === 0) add(b, 0.3, 0, by, v * d.drum);
  return { notes: L, len: 4 * beat };
}
