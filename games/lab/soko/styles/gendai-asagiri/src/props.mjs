// 村の小物の一覧。kit/props.mjs の部品を3段の棚に並べるだけ。`node src/props.mjs` で works/props.json を書き出す。
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as K from '../kit/props.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const draw = [], rows = [56, 116, 176];
for (const y of rows) draw.push({ note: '棚の地面', group: [{ fill: 'soil3', rect: [0, y - 6, 320, 10] }, { fill: 'soil4', rect: [0, y - 6, 320, 1] }, { fill: 'soil2', rect: [0, y + 3, 320, 1] }] });
const P = (part, x, row, note, opt) => draw.push(...K.put(part, x, rows[row], note, opt));

// 1段め: 入れ物。同じ関数の色ちがい・傷みちがいを隣に置く
P(K.kago({ seed: 1 }), 12, 0, '竹かご(茶葉入り)');
P(K.kago({ seed: 2, full: false }), 30, 0, '竹かご(空)');
P(K.kago({ seed: 3, w: 18, h: 14, mat: 'wood', strap: true }), 52, 0, '古い背負いかご');
P(K.chabako({ seed: 1 }), 78, 0, '茶箱');
P(K.chabako({ seed: 4, w: 22, h: 15, worn: 2, label: false }), 102, 0, '茶箱(継ぎ当て)');
P(K.chabako({ seed: 7, w: 14, h: 11, worn: 3, band: false }), 124, 0, '茶箱(こけ)');
P(K.taru({ seed: 1 }), 144, 0, '樽');
P(K.taru({ seed: 5, w: 20, h: 24, worn: 2, hoop: 'tin', lid: false }), 166, 0, '樽(大、鉄のたが)');
P(K.mizuoke({}), 186, 0, '水おけ');
P(K.mizuoke({ w: 9, h: 8, water: false, handle: false }), 200, 0, '空のおけ');
P(K.chatsubo({ seed: 1 }), 216, 0, '茶つぼ');
P(K.chatsubo({ seed: 3, w: 14, h: 18, mat: 'stone', cord: 'aka' }), 233, 0, '茶つぼ(灰の釉)');
P(K.seiro({ seed: 1 }), 258, 0, '蒸しかまど');
P(K.seiro({ seed: 2, w: 20, tiers: 2, fire: false, steam: false }), 284, 0, '蒸しかまど(火なし)');
P(K.maki({ seed: 2, cols: 4 }), 308, 0, 'まきの山');

// 2段め: 運ぶ物、干す物、囲う物
P(K.niguruma({ seed: 1 }), 26, 1, '荷車(かご)');
P(K.niguruma({ seed: 4, w: 40, load: 'bako', worn: 1 }), 74, 1, '荷車(茶箱)');
P(K.hoshidana({ seed: 1 }), 118, 1, '干し棚');
P(K.hoshidana({ seed: 6, w: 28, h: 30, trays: 3 }), 154, 1, '干し棚(3段)');
P(K.saku({ seed: 1 }), 188, 1, '柵');
P(K.saku({ seed: 3, w: 34, posts: 4, broke: 1, moss: 1 }), 224, 1, '柵(折れ)');
P(K.ishidan({ seed: 1 }), 260, 1, '石段');
P(K.chanoki({ seed: 1 }), 288, 1, '茶の木の株');
P(K.chanoki({ seed: 5, w: 14, h: 10, shoots: 3 }), 306, 1, '茶の木の株(小)');

// 3段め: 立つ物と、地形の切れはし
P(K.chochin({ seed: 1 }), 10, 2, '提灯');
P(K.chochin({ seed: 2, h: 38, lit: false }), 28, 2, '提灯(消えている)');
P(K.michishirube({ seed: 1 }), 54, 2, '道しるべ');
P(K.michishirube({ seed: 5, h: 34, arms: ['L'], worn: 1 }), 78, 2, '道しるべ(1枚)');
P(K.ishidoro({ seed: 1 }), 98, 2, '石灯ろう');
P(K.ishidoro({ seed: 4, h: 36, lit: true, moss: 3 }), 120, 2, '石灯ろう(灯り、こけ)');
P(K.nobori({ seed: 1 }), 136, 2, '茶ののぼり');
P(K.nobori({ seed: 2, h: 44, cloth: 'kina', patch: true }), 154, 2, '茶ののぼり(生成り、継ぎ当て)');
P(K.kusa({ seed: 1, edge: true }), 176, 2, '草むら');
P(K.ishigaki({ seed: 1, w: 40, h: 14 }), 206, 2, '石垣');
draw.push(...K.put(K.une({ seed: 1, len: 44, bend: -3, r: 5 }), 206, rows[2] - 13, 'うね(石垣の上)'));
P(K.ogawa({ seed: 1, len: 40, wd: 7, bend: 2 }), 254, 2, '小川');
P(K.une({ seed: 2, len: 38, bend: -2, r: 3, cols: { body: 'leaf3', top: 'mist1', tip: null, root: null } }), 300, 2, '遠いうね');
draw.push(...K.shift(K.kiri({ w: 44, h: 4, col: 'mist3', seed: 3 }), 298, rows[2] - 12));

await K.save(path.join(here, '..', 'works', 'props.json'), {
  kind: 'object', name: '村の小物', size: [320, 180],
  brief: '朝霧の茶の村の小物を3段の棚に並べた一覧。上の段は入れ物(竹かご、茶箱、樽、水おけ、茶つぼ、蒸しかまど、まき)、中の段は荷車、干し棚、柵、石段、茶の木の株、下の段は提灯、道しるべ、石灯ろう、茶ののぼり、草、石垣とうね、小川、霧。どれも kit/props.mjs の関数に大きさ、素材の色、seed を渡して作り、同じ部品の色ちがいと傷みちがい(はげ、こけ、継ぎ当て)を隣に置く。光は左上、影は1段下の色で右下へ。',
  draw,
});
