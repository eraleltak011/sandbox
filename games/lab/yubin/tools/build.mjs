// node games/lab/yubin/tools/build.mjs
// 画風の倉庫（soko）の「Gemini の絵を加工」した町と住人から、このゲームの素材を作る。
// 町の地図・住人の絵とせりふは写すだけ。配達員の歩く絵は tools/hero.mjs で描く。
import fs from 'node:fs';
const here = new URL('..', import.meta.url).pathname, soko = new URL('../../soko/', import.meta.url).pathname, out = here + 'assets/';
const cat = JSON.parse(fs.readFileSync(soko + 'catalog.json', 'utf8'));
const copy = (from, to) => fs.copyFileSync(soko + from, out + to);

// ---- 町 ----
const item = cat.items.find((i) => i.map && i.method === 'edit'), m = item.map;
copy(m.ground, 'ground.png'); copy(m.atlas, 'atlas.png'); copy(item.img, 'map.png');
const town = {
  w: item.w, h: item.h, places: m.places, solid: m.solid, open: m.open,
  props: m.props.map((p) => { const S = m.shots[p.shot]; if (S.length !== 1) throw Error(p.name + ': コマが複数ある'); return { name: p.name, x: p.x, y: p.y, w: p.w, h: p.h, base: p.base, sx: S[0][0], sy: S[0][1], block: p.block }; }),
  people: m.spots.map((q) => {
    const s = cat.items.find((i) => i.kind === 'sprite' && i.method === 'edit' && i.char === q.char), t = cat.items.find((i) => i.kind === 'talk' && i.method === 'edit' && i.char === q.char);
    if (s.frames.join() !== 'idle1,walk1,walk2,walk3,walk4') throw Error(q.char + ': 歩きのコマの並びが違う');
    if (t.frames.join() !== 'normal_c,normal_o,normal_b,smile_c,smile_o') throw Error(q.char + ': 顔のコマの並びが違う');
    copy(s.sheet, `p_${q.char}.png`); copy(t.sheet, `f_${q.char}.png`);
    return { id: q.char, name: s.name, at: q.at, dir: q.dir ?? 1, foot: s.foot, lines: t.lines.map((l) => ({ face: l.face, text: l.text })) };
  }),
};
fs.writeFileSync(out + 'town.json', JSON.stringify(town));

// ---- 配達員 ----  歩く絵は tools/hero.mjs が描く。ここでは会話の顔だけ写す
copy('img/gendai_portrait_edit.png', 'hero_face.png');
console.log(`町 ${town.w}×${town.h}、物 ${town.props.length}、住人 ${town.people.length}`);
