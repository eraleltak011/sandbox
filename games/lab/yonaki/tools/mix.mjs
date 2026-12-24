// node tools/mix.mjs 出力.html   音の大きさを測る頁を作る。ブラウザで開くと、遊びの80秒ぶんを画面の外で鳴らして数字を出す（音は出ない）
// 大きさは ITU-R BS.1770 の測り方（LUFS）。聞こえ方の良し悪しまでは分からないので、最後は耳で確かめる
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const audio = fs.readFileSync(fileURLToPath(new URL('../js/audio.js', import.meta.url)), 'utf8').replace('export function', 'function');
function measure(createAudio) {
  const RATE = 48000, LEN = 80, out = (t) => { document.body.append(Object.assign(document.createElement('pre'), { textContent: t })); };
  // 出来事 [秒, すること]。いちばん込みあう所（汽車、笛、客）を34秒に置く
  const plan = (a) => [[4, () => a.play('hungry', .4)], [6, () => a.play('creak')], [6.3, () => a.play('creak')], [6.6, () => a.play('creak')], ...hold(a, 8, .4), [8.5, () => a.flute(.25)], [9, () => a.play('call')], [9.6, () => a.play('door')], [12, () => { a.play('serve'); a.play('slurp', 0, .9); a.scene({ warm: true }); }], [15.4, () => { a.play('fed'); a.dip(5, 2); }], [19, () => a.play('sleep')], ...hold(a, 22, .9), [23, () => a.flute(.6)], [30, () => a.play('cross')], [34, () => a.play('train')], ...hold(a, 35, 1.5), [36.6, () => a.flute(1)], [37.2, () => { a.play('call'); a.play('call', .5); a.play('door'); a.play('string'); }], [40, () => { a.play('serve'); a.play('slurp', 0, .9); }], [44, () => { a.play('gift'); a.dip(5, 2); }], [46, () => a.scene({ radio: true })], [52, () => a.play('bell')], [58, () => a.play('wake')], [62, () => a.play('miss')], [64, () => a.scene({ warm: false, wind: 84 })], ...hold(a, 72, 1.6), [73.7, () => a.flute(1)]];
  const hold = (a, t, d) => { const L = []; for (let k = 0; k < d; k += .1) L.push([t + k, () => a.breath(Math.min(1, k / 1.7))]); return [...L, [t + d, () => a.breath(null)]]; };
  async function run(solo) {
    const ac = new OfflineAudioContext(2, RATE * LEN, RATE), a = createAudio(() => ac); a.start(); if (solo) for (const k of ['flute', 'sfx', 'scene', 'amb', 'music']) if (!solo.includes(k)) a.bus[k].gain.value = 0;
    const L = plan(a).sort((x, y) => x[0] - y[0]); let i = 0; a.tick();
    for (let t = .1; t < LEN - .1; t += .1) ac.suspend(t).then(() => { while (i < L.length && L[i][0] <= ac.currentTime + .001) L[i++][1](); a.tick(); ac.resume(); });
    return ac.startRendering();
  }
  // K 特性の重みをかけ、0.4秒ごと（0.1秒ずらし）の大きさを出す
  const biquad = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * p + b2 * q - a1 * r - a2 * s; q = p; p = x[i]; s = r; r = v; y[i] = v; } return y; };
  const blocks = (buf) => { const ch = [0, 1].map((c) => biquad(biquad(buf.getChannelData(c), [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585]), [1, -2, 1, -1.99004745483398, .99007225036621])), o = [], n = RATE * .4, h = RATE * .1; for (let i = 0; i + n <= ch[0].length; i += h) { let e = 0; for (const x of ch) for (let j = i; j < i + n; j++) e += x[j] * x[j]; o.push(e / n); } return o; };
  const lufs = (e) => -.691 + 10 * Math.log10(e + 1e-12), mean = (L) => L.reduce((p, v) => p + v, 0) / (L.length || 1), whole = (B) => { const g = B.filter((e) => lufs(e) > -70), th = lufs(mean(g)) - 10; return lufs(mean(g.filter((e) => lufs(e) > th))); }, span = (B, a, b) => lufs(mean(B.slice(a * 10, Math.max(a * 10 + 1, b * 10 - 3))));
  (async () => {
    const all = await run(), B = blocks(all); let peak = 0, at = 0; for (const c of [0, 1]) all.getChannelData(c).forEach((v, i) => { if (Math.abs(v) > peak) { peak = Math.abs(v); at = i / RATE; } });
    const M = {}; for (const k of [['flute'], ['sfx'], ['scene'], ['music'], ['amb'], ['music', 'amb']]) M[k.join('+')] = blocks(await run(k)); const bed = M['music+amb'], f = (v) => v.toFixed(1).padStart(7);
    out([`全体        ${f(whole(B))} LUFS   いちばん高い所 ${f(20 * Math.log10(peak))} dBFS（${at.toFixed(1)}秒）`, `曲と虫だけ  ${f(whole(bed))} LUFS`, '', '場面              笛や合図     曲と虫',
      `ふだん（17〜21秒）            ${f(span(bed, 17, 21))}`, `笛 小（8.5〜9.2）   ${f(span(M.flute, 8.5, 9.2))}  ${f(span(bed, 8.5, 9.2))}`, `笛 中（23〜24）     ${f(span(M.flute, 23, 24))}  ${f(span(bed, 23, 24))}`, `笛 大（36.7〜38.4） ${f(span(M.flute, 36.7, 38.4))}  ${f(span(bed, 36.7, 38.4))}`, `汽車の中（笛と同時） ${f(span(M.scene, 36.7, 38.4))}`, `汽車だけ（34〜36）  ${f(span(M.scene, 34, 36))}`, `鐘（52〜54）        ${f(span(M.scene, 52, 54))}  ${f(span(bed, 52, 54))}`, `すする（12.9〜13.6） ${f(span(M.sfx, 12.9, 13.6))}  ${f(span(bed, 12.9, 13.6))}`, `歩く（6〜6.8）      ${f(span(M.sfx, 6, 6.8))}  ${f(span(bed, 6, 6.8))}`, `戸（9.6〜10）       ${f(span(M.sfx, 9.6, 10.1))}  ${f(span(bed, 9.6, 10.1))}`, `起こした（58〜58.5） ${f(span(M.sfx, 58, 58.5))}  ${f(span(bed, 58, 58.5))}`, `腹ぺこ（4〜4.7）    ${f(span(M.sfx, 4, 4.7))}  ${f(span(bed, 4, 4.7))}`, '', '曲と虫が戻るまで（笛 大のあと、0.5秒ごと）', [0, .5, 1, 1.5, 2, 2.5, 3].map((d) => f(span(bed, 38.6 + d, 39.4 + d))).join('')].join('\n')); document.title = '測りおわり';
  })().catch((e) => out('失敗: ' + e.stack));
}
fs.writeFileSync(process.argv[2], `<!doctype html><meta charset="utf-8"><title>測っています</title><style>body{background:#11141c;color:#efe6cf}pre{font:18px/1.6 monospace}</style><body><script type="module">${audio}\n(${measure})(createAudio);</script>`);
