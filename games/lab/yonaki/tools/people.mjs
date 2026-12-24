// node tools/people.mjs   画風の倉庫の操作キャラ（Claude が描いたもの）を、1枚の表と people.json にまとめる
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import * as png from '../../soko/tools/png.mjs';
const here = (p) => fileURLToPath(new URL(p, import.meta.url)), cat = JSON.parse(fs.readFileSync(here('../../soko/catalog.json'), 'utf8'));
const WHO = { tanuki: 'gendai_tanuki-sprite', hiroi: 'gendai_scavenger-style-sprite', nagi: 'gendai-minato_nagi-style-sprite', toki: 'gendai-kohaku_driver-style-sprite', kama: 'gendai_stoker-sprite', kasa: 'gendai_kasa-sprite', towa: 'gendai-awayuki_towa-style-sprite', kage: 'gendai_kagee-sprite', sensui: 'gendai_diver-sprite', iwa: 'gendai_iwa-sprite', inkyo: 'gendai-minato_tako-style-sprite' };
const CW = 80, CH = 64, cols = 18, ids = Object.keys(WHO), rgba = new Uint8ClampedArray(CW * cols * CH * ids.length * 4), info = { w: CW, h: CH, people: {} };
ids.forEach((id, row) => {
  const it = cat.items.find((q) => q.sheet === `img/${WHO[id]}_sheet.png`); if (!it) throw Error(id); if (it.method === 'edit') throw Error('加工した絵は使わない: ' + id);
  const im = png.read(here('../../soko/' + it.sheet)), list = ['idle', 'walk', ...(id === 'tanuki' ? ['act'] : [])].flatMap((a) => it.anims[a].frames);
  list.forEach((f, c) => { const from = it.frames.indexOf(f) * it.w; for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) { const a = (y * im.w + from + x) * 4; if (im.rgba[a + 3]) rgba.set(im.rgba.subarray(a, a + 4), ((row * CH + y) * CW * cols + c * CW + x) * 4); } });
  info.people[id] = { row, foot: it.foot, idle: it.anims.idle.frames.length, walk: it.anims.walk.frames.length, act: id === 'tanuki' ? it.anims.act.frames.length : 0, stride: it.anims.walk.stride, name: it.name, method: it.method };
});
png.write(here('../assets/people.png'), { w: CW * cols, h: CH * ids.length, rgba }); fs.writeFileSync(here('../assets/people.json'), JSON.stringify(info) + '\n'); console.log(JSON.stringify(info));
