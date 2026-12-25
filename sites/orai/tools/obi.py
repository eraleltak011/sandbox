# CITY STORY のドット絵6枚に、題名と名前の帯をつけてジャケットにする。 python3 tools/obi.py 元の絵のフォルダ @fontsourceの場所
import sys, glob, pathlib, tempfile
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
S, N = pathlib.Path(sys.argv[1]), sys.argv[2]; O = pathlib.Path(__file__).resolve().parent.parent / 'public/j'; T = tempfile.mkdtemp()
L = dict(deck=('rec_deck', 'CASSETTE DECK', 'DJ KAI ＆ 湾岸クルー', '#c8402c', '#fff3dc'), highway=('rec_highway', 'MIDNIGHT HIGHWAY', '夜間飛行', '#1c2050', '#f4c86a'), rainy=('rec_rain', 'RAINY CITY', '小松エリ', '#e6e2ea', '#23305c'),
  noodle=('rec_ramen', 'MIDNIGHT NOODLE', '屋台ブラザーズ', '#f0dcae', '#a2281c'), yukemuri=('rec_sento', 'YUKEMURI CITY', '島崎ゆき', '#2f6f86', '#fbeede'), hiscore=('rec_game', 'HIGH SCORE NIGHTS', 'ピコピコ倶楽部', '#17122c', '#6ff0e4'))
def ttf(p, n): F = TTFont(p); F.flavor = None; q = f'{T}/{n}.ttf'; F.save(q); return q
bar = ttf(f'{N}/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2', 'bar')
maps = [(p, set(TTFont(p).getBestCmap())) for p in glob.glob(f'{N}/zen-kaku-gothic-new/files/*-700-normal.woff2')]; made = {}
def jp(ch, size):
    p = next(p for p, m in maps if ord(ch) in m); made.setdefault(p, None) or made.__setitem__(p, ttf(p, f'j{len(made)}')); return ImageFont.truetype(made[p], size)
H = 116
for k, (f, t, a, bg, fg) in L.items():
    im = Image.open(S / f'{f}.png').convert('RGB'); w, c = im.width, round(im.width * .05); h = (w - 2 * c) * (800 - H) // 800
    y = dict(rainy=.06, noodle=.05).get(k, .06); y = round(w * y); im = im.crop((c, y, w - c, y + h)).resize((1600, 2 * (800 - H)), Image.NEAREST).resize((800, 800 - H), Image.LANCZOS)
    o = Image.new('RGB', (800, 800), bg); o.paste(im, (0, H)); d = ImageDraw.Draw(o)
    fs = [(x, jp(x, 27)) for x in a]; W = sum(q.getlength(x) for x, q in fs); x0 = 774 - W
    F = next(q for q in (ImageFont.truetype(bar, z) for z in range(84, 50, -1)) if 26 + q.getlength(t) + 26 < x0); d.text((26, H / 2 + 31), t, font=F, fill=fg, anchor='ls')
    for x, q in fs: d.text((x0, H / 2 + 31), x, font=q, fill=fg, anchor='ls'); x0 += q.getlength(x)
    print(k, round(774 - W - 26 - F.getlength(t)))
    o.save(O / f'{k}.webp', quality=86, method=6); o.resize((320, 320), Image.LANCZOS).save(O / f'{k}-s.webp', quality=82, method=6)
