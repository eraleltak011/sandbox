// node games/lab/yubin/tools/hero_bake.mjs
// 配達員の描画手順（art/hero.json、art/hero_face.json）を、ゲームで使うコマの並びに焼く。
// 出力: assets/hero.png（立ち、歩きの順）と assets/hero_face.png（ふつう3、笑う2、おどろく2、困る2 の順）。コマ数と歩幅を表示する（js/main.js の HERO に書く）
import fs from 'node:fs';
import { render } from '../../soko/js/draw.js';
import { write } from '../../soko/tools/png.mjs';
const here = new URL('..', import.meta.url).pathname, load = (f) => JSON.parse(fs.readFileSync(here + 'art/' + f, 'utf8'));
function bake(spec, ids, out) {
  const [w, h] = spec.size, sheet = { w: w * ids.length, h, rgba: new Uint8ClampedArray(w * ids.length * h * 4) };
  ids.forEach((id, n) => { if (!spec.frames[id]) throw Error(`コマがない: ${id}`); const f = render({ ...spec, draw: spec.frames[id].draw }); for (let y = 0; y < h; y++) sheet.rgba.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * sheet.w + n * w) * 4); });
  write(here + 'assets/' + out, sheet);
}
const sp = load('hero.json'), idle = sp.anims.idle.frames, walk = sp.anims.walk.frames;
bake(sp, [...idle, ...walk], 'hero.png');
bake(load('hero_face.json'), ['normal_c', 'normal_o', 'normal_b', 'smile_c', 'smile_o', 'surprise_c', 'surprise_o', 'trouble_c', 'trouble_o'], 'hero_face.png');
console.log(`配達員: 立ち ${idle.length} コマ、歩き ${walk.length} コマ、歩幅 ${sp.anims.walk.stride}、足もと ${sp.foot}、大きさ ${sp.size}`);
