// Gemini の絵から背景のマゼンタを抜き、通りの1ドットの大きさへ縮める。
// node games/lab/street/cut.mjs 原画のフォルダ   → games/lab/street/parts/*.png
// 縮め方は画風の倉庫と同じ（1ドットごとに、元の絵でいちばん多い色を選ぶ）。頼んだ文は prompts.json
import fs from 'node:fs'; import path from 'node:path';
import { process as shrink } from '../soko/js/draw.js'; import * as png from '../soko/tools/png.mjs';
const dir = process.argv[2], here = import.meta.dirname, only = process.argv[3];
const { parts } = JSON.parse(fs.readFileSync(path.join(here, 'prompts.json'), 'utf8'));
for (const p of parts) {
  if (only && p.name !== only) continue;
  const [x0, y0, x1, y1] = p.box, w = x1 - x0, h = y1 - y0;
  const out = shrink(png.read(path.join(dir, p.from)), { crop: [x0, y0, w, h], size: [Math.round(w * p.scale), Math.round(h * p.scale)], key: '#ff00ff', tolerance: 110, holes: true, fringe: 3, despill: 10, tint: 60, keepDark: p.keepDark ?? .45, colors: p.colors ?? 48, saturation: p.saturation ?? 1, contrast: p.contrast ?? 1, despeckle: 0 });
  png.write(path.join(here, 'parts', p.name + '.png'), out); console.log(p.name, out.w, out.h, out.colors);
}
