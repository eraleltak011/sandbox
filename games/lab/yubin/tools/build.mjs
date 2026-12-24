// node games/lab/yubin/tools/build.mjs
// 画風の倉庫（soko）の町（Gemini の絵を加工）と住人（画風だけお手本）から、このゲームの素材を作る。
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
  // 住人は、倉庫の「画風だけお手本」の絵（立ち・歩き・しぐさのアニメと、4つの表情）を使う
  people: m.spots.map((q) => {
    const pick = (kind) => { const i = cat.items.find((o) => o.kind === kind && o.method === 'style' && o.style === 'gendai' && o.char === q.char); if (!i) throw Error(`${q.char}: 画風だけお手本の ${kind} がない`); return i; }, s = pick('sprite'), t = pick('talk');
    copy(s.sheet, `p_${q.char}.png`); copy(t.sheet, `f_${q.char}.png`);
    const anim = (a) => ({ fps: a.fps, frames: a.frames.map((id) => s.frames.indexOf(id)) }), n = (id) => t.frames.indexOf(id);
    return { id: q.char, name: s.name, at: q.at, dir: q.dir ?? 1, w: s.w, h: s.h, foot: s.foot, idle: anim(s.anims.idle), act: anim(s.anims.act),
      faces: Object.fromEntries(Object.entries(t.faces).map(([k, f]) => [k, [n(f.closed), n(f.open), f.blink ? n(f.blink) : n(f.closed)]])), lines: t.lines.map((l) => ({ face: l.face, text: l.text })) };
  }),
};
fs.writeFileSync(out + 'town.json', JSON.stringify(town));

// ---- 配達員 ----  歩く絵は tools/hero.mjs が描く。ここでは会話の顔だけ写す
copy('img/gendai_portrait_edit.png', 'hero_face.png');
console.log(`町 ${town.w}×${town.h}、物 ${town.props.length}、住人 ${town.people.length}`);
