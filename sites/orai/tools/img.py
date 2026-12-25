# ジャケットの元の絵から、箱で使う大きさと小さい版、色の一覧を作る。 python3 tools/img.py 元の絵のフォルダ
import sys, pathlib, json, colorsys
from PIL import Image
S = pathlib.Path(sys.argv[1]); R = pathlib.Path(__file__).resolve().parent.parent; O = R / 'public/j'; O.mkdir(parents=True, exist_ok=True)
TONARI = dict(deck='rec_deck', highway='rec_highway', rainy='rec_rain', noodle='rec_ramen', yukemuri='rec_sento', hiscore='rec_game')
SKIP = {'mise', 'shocho', 'michiru', 'joe', 'truck', 'minna'}
col = {}
for f in sorted(S.glob('*.webp')):
    if f.stem in SKIP: continue
    im = Image.open(f).convert('RGB'); w = im.width; c = round(w * .007); im = im.crop((c, c, w - c, w - c))
    im.resize((800, 800), Image.LANCZOS).save(O / f'{f.stem}.webp', quality=80, method=6); im.resize((320, 320), Image.LANCZOS).save(O / f'{f.stem}-s.webp', quality=76, method=6); col[f.stem] = im
for k, f in TONARI.items():
    im = Image.open(S / f'{f}.png').convert('RGB'); col[k] = im   # 絵そのものは tools/obi.py が作る
out = {}
for k, im in col.items():
    a = im.resize((1, 1), Image.BOX).getpixel((0, 0)); q = im.resize((60, 60)).quantize(8).convert('RGB').getcolors()
    best = max(q, key=lambda t: colorsys.rgb_to_hsv(*[v / 255 for v in t[1]])[1] ** 1.2 * colorsys.rgb_to_hsv(*[v / 255 for v in t[1]])[2] * t[0] ** .3)[1]
    out[k] = dict(col='#%02x%02x%02x' % a, lab='#%02x%02x%02x' % best)
(R / 'src/data/iro.json').write_text(json.dumps(out, indent=0)); print(len(out), sum(p.stat().st_size for p in O.glob('*')) // 1024, 'KB')
