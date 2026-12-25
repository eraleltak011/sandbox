// 雑踏のモブを作る。種(番号)ひとつから、体つき、服の形、頭、色を決める。同じ種なら、いつも同じ人。
// 絵は tools/crowd.py が焼いた部品(assets/crowd_<体つき>_<服>.png と crowd_h_<体つき>_<頭>.png)。
// 色は c_skin, c_hair, c_top, c_in, c_bot, c_hat, c_shoe の枠を、下の候補の材質へ置き換える。
const rng = (seed) => { let a = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
const pick = (r, a) => a[Math.floor(r() * a.length)];

// 色の候補。場所の「柄」(style)で、出やすい服と色を寄せる
const SKIN = ['skinA', 'skinA', 'skinB', 'skinB', 'skinC'], HAIR = ['hairK', 'hairK', 'hairK', 'hairB', 'hairB', 'hairS'];
const TOP = ['navy', 'olive', 'brick', 'ash', 'sand', 'black', 'cream', 'denim', 'burg', 'must', 'knit', 'rainco'];
const IN = ['tee', 'cream', 'black', 'paper', 'ash'], BOT = ['black', 'denim', 'navy', 'sand', 'ash', 'olive', 'wood2'], SHOE = ['black', 'cream', 'brick', 'wood2', 'ash'], HAT = ['brick', 'ash', 'navy', 'olive', 'black'];
export const STYLE = {
  // 居酒屋: 仕事帰り。背広と地味な色が多い
  izakaya: { fits: { suit: 4, shirt_wide: 3, coat_slim: 2, blouse_skirt: 2 }, top: ['navy', 'ash', 'black', 'sand', 'olive', 'cream', 'knit'], bot: ['black', 'navy', 'ash', 'sand'], heads: { thin: 3, part: 3, short: 2 } },
  // クラブ: 黒と、ひとつだけ強い色
  club: { fits: { tee_slim: 3, parka_shorts: 2, dress: 3, coat_slim: 2 }, top: ['black', 'black', 'burg', 'neon', 'teal', 'cream', 'denim', 'brick'], bot: ['black', 'black', 'denim', 'navy', 'burg'], heads: { beanie: 2, cap: 2, long: 2, bob: 2 } },
  street: {}, sangai: {},
};
// 重みつきで選ぶ。w に名前があれば、その分だけ出やすい
const weigh = (r, names, w = {}) => { const list = names.flatMap((n) => Array(w[n] ?? 1).fill(n)); return pick(r, list); };

/** 種から1人。C は crowd.json。opts: { style, build, fit, head, colors }(指定した所はそのまま使う) */
export function person(seed, C, opts = {}) {
  const r = rng(seed), st = STYLE[opts.style] ?? {};
  const build = opts.build ?? pick(r, ['a', 'a', 'b', 'b', 'c']);
  const fit = opts.fit ?? weigh(r, C.fits[build], st.fits); let head = opts.head ?? weigh(r, C.heads, st.heads);
  if (!opts.head && C.skirt.includes(fit) && ['thin', 'part', 'short'].includes(head)) head = pick(r, ['bob', 'long', 'bun']);   // スカートの人は、髪を長めに寄せる
  const top = pick(r, st.top ?? TOP); let bot = pick(r, st.bot ?? BOT); if (bot === top && fit !== 'suit') bot = top === 'black' ? 'denim' : 'black';
  const colors = { c_skin: pick(r, SKIN), c_hair: head === 'thin' ? pick(r, ['hairS', 'hairK']) : pick(r, HAIR), c_top: top, c_in: pick(r, IN), c_bot: fit === 'suit' ? top : bot, c_shoe: pick(r, SHOE), c_hat: pick(r, HAT.filter((h) => h !== top)), ...opts.colors };
  return { seed, build, fit, head, colors, keys: [`crowd_${build}_${fit}`, `crowd_h_${build}_${head}`] };
}

// 席の表。場所ごとに、だれが、どこで、何をしているか。x は足もと、y は足の高さ(床の線は 172、主人公は 200)。
// layer: 'back' は前面の絵(カウンターなど)の向こう側、ほかは手前。clip は crowd.json のしぐさ。seed を変えると別の人になる。
// build, fit, head, colors を書くと、その所だけ決め打ちにできる(店主など)。dim は暗さ(-1 で1段暗く)。
export const SPOTS = {
  sangai: [{ x: 114, y: 184, clip: 'back', seed: 52, build: 'b', fit: 'parka_shorts', head: 'beanie', colors: { c_top: 'must', c_bot: 'black', c_hat: 'navy', c_shoe: 'cream' } }],   // たたんだTを選んでいる人
  izakaya: [
    { x: 315, y: 179, clip: 'stand', layer: 'back', seed: 11, build: 'c', fit: 'shirt_wide', head: 'thin', colors: { c_top: 'cream', c_in: 'cream', c_bot: 'navy' } },   // 店主
    { x: 214, y: 183, clip: 'back', seed: 21 }, { x: 253, y: 183, clip: 'back', seed: 22, flip: true }, { x: 340, y: 183, clip: 'back', seed: 23 },   // 丸椅子の客
    { x: 446, y: 184, clip: 'lean', seed: 24, flip: true, dim: -1 },   // テレビを見上げている人
  ],
  club: [
    { x: 196, y: 179, clip: 'stand', layer: 'back', seed: 31, fit: 'shirt_wide', colors: { c_top: 'black', c_in: 'cream', c_bot: 'black' } },   // バーの店員
    { x: 526, y: 179, clip: 'dance', layer: 'back', seed: 32, rate: 3.2, head: 'cap', fit: 'tee_slim', colors: { c_top: 'black' } },   // DJ
    { x: 148, y: 183, clip: 'back', seed: 33 }, { x: 240, y: 184, clip: 'drink', seed: 34, flip: true },   // バーの客
    { x: 100, y: 183, clip: 'phone', seed: 35, dim: -1 }, { x: 302, y: 183, clip: 'sitdrink', seed: 36, dim: -1 },   // ロッカーの前、ソファ
    { x: 362, y: 184, clip: 'dance', seed: 37, rate: 5 }, { x: 392, y: 190, clip: 'dance', seed: 38, flip: true }, { x: 424, y: 185, clip: 'dance', seed: 39, rate: 5.5 },   // フロア
    { x: 462, y: 183, clip: 'talk', seed: 40, dim: -1 }, { x: 600, y: 184, clip: 'lean', seed: 41, flip: true, dim: -1 },
  ],
};
// 1コマの速さ(毎秒)と、輪になってつながるしぐさ。ほかは、一度やって、しばらく休む
export const RATE = { stand: 1.6, lean: 1.4, back: 1.4, sit: 1.4, phone: 2, talk: 4, drink: 3.2, sitdrink: 3, dance: 6 }, LOOP = { stand: 1, lean: 1, back: 1, sit: 1, dance: 1, talk: 1 };
