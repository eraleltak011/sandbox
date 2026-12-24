"""町の角の絵を入れる。python3 kado.py 絵の場所 assets/street/kado
絵は 1344x378、空は透明の webp（名前_day、名前_night、名前_glow）。見た目が変わらない範囲で色数をしぼって軽くし、
scene.json の ver を新しくする。絵の場所に ugoki/ があれば、動く所の絵とプログラムも写す（町の絵と必ずそろえて替える）。重ねる順、押せる所、灯りは scene.json。"""
import sys, io, json, hashlib, pathlib, shutil
import numpy as np
from PIL import Image

src, out = map(pathlib.Path, sys.argv[1:3])
def slim(im, n=256):
    a = np.array(im.convert('RGBA')); v = a[..., 3] > 0
    px = a[v][:, :3]; k = Image.fromarray(px[None]).quantize(n, Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).convert('RGB')
    a[v, :3] = np.array(k)[0]; a[~v] = 0
    return Image.fromarray(a)
S = json.loads((out / 'scene.json').read_text()); h = hashlib.sha256()
for p in S['art']:
    for k in ('day', 'night', 'glow'):
        name = p.split('/')[-1] + k + '.webp'; b = io.BytesIO()
        slim(Image.open(src / name)).save(b, 'webp', lossless=True, quality=100, method=6)
        (out / name).write_bytes(b.getvalue()); h.update(b.getvalue()); print(name, len(b.getvalue()) // 1024, 'KB')
t = (out / 'scene.json').read_text(); old = S['ver']; new = h.hexdigest()[:8]
(out / 'scene.json').write_text(t.replace(f'"ver": "{old}"', f'"ver": "{new}"')); print('ver', new)
for f in [*(src / 'ugoki').glob('ugoki_*.webp'), *(src / 'ugoki').glob('ugoki.js')]: shutil.copyfile(f, out / f.name); print(f.name)
