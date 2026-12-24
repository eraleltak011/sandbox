"""Gemini の絵を切り抜いた部品 (parts/*.png) を、通りの絵 (assets/street/*.webp) に置く。
python games/lab/street/place.py 元の絵のフォルダ 出力フォルダ   day, night, glow の3枚を書く。
元の絵は、コミット 295c4ee の assets/street。部品は node games/lab/street/cut.mjs で作る。
夜の色と灯りの足し方は games/lab/yonaki/tools/street_three.py にそろえた。numpy、Pillow、GNU Unifont（看板の字だけ）が要る。"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S, O = sys.argv[1:3]
PARTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parts/')
FONT = '/usr/share/fonts/opentype/unifont/unifont_jp.otf'
im = {n: np.array(Image.open(f'{S}/{n}.webp').convert('RGBA')).astype(float) for n in ('day', 'night', 'glow')}
D, N, G = im['day'], im['night'], im['glow']
H, W = D.shape[:2]
YY, XX = np.mgrid[:H, :W]
noise = np.random.RandomState(9).rand(H, W)
first = D[..., 3].copy()

hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
box = lambda x, y, w, h: (XX >= x) & (XX < x + w) & (YY >= y) & (YY < y + h)
ell = lambda cx, cy, rx, ry: ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1
near = lambda cx, cy, r: np.exp(-np.hypot(XX - cx, YY - cy) / r)
step = lambda k, n=8: np.clip(np.floor(k * n + noise * .4) / n, 0, 1)
NIGHT = np.array([.36, .40, .52])
def put(m, col):
    c = np.broadcast_to(np.asarray(col, float), (H, W, 3))
    D[m, :3] = c[m]; D[m, 3] = 255; N[m, :3] = (c * NIGHT)[m]; N[m, 3] = 255; G[m, :3] = 0; G[m, 3] = 255
def light(m, col, k=1.):
    c = np.broadcast_to(np.asarray(col, float), (H, W, 3)) * (k[..., None] if isinstance(k, np.ndarray) else k)
    G[m, :3] = np.clip(G[m, :3] + c[m], 0, 255)
def warm(m, k, col=(.72, .50, .24)): light(m, D[..., :3] * np.array(col), step(k))
def shade(m, k): D[m, :3] *= k; N[m, :3] *= k; G[m, :3] *= k
def load(name): return np.array(Image.open(PARTS + name + '.png').convert('RGBA')).astype(float)
def sprite(a, x, y, hold=None, k=1.):
    """部品を置き、置いた範囲を返す。hold の所は手前の絵を残す"""
    m = np.zeros((H, W), bool); q = np.zeros((H, W, 3)); h, w = a.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H); a = a[y0 - y:y1 - y, x0 - x:x1 - x]
    m[y0:y1, x0:x1] = a[..., 3] > 127; q[y0:y1, x0:x1] = a[..., :3]
    if hold is not None: m &= ~hold
    put(m, np.clip(q * k, 0, 255)); return m
def glyphs(t, x, y, col, glow=None, bold=False):
    f = ImageFont.truetype(FONT, 16)
    for n, ch in enumerate(t):
        i = Image.new('1', (16, 16)); ImageDraw.Draw(i).text((0, 0), ch, font=f, fill=1)
        a = np.zeros((H, W), bool); X = x + n * 16; a[y:y + 16, X:X + 16] = np.array(i)
        if bold: a[:, 1:] |= a[:, :-1].copy()
        put(a, col)
        if glow is not None: light(a, glow)
def spill(cx, top, bottom, wide, col, steps=7, ground=None):
    """地面にこぼれる灯り"""
    g = (YY >= top) & (YY < bottom) & (D[..., 3] > 0)
    if ground is not None: g &= ground
    k = np.clip(1 - np.abs(XX - cx) / (wide + (YY - top) * .9), 0, 1) * np.clip(1 - (YY - top) / (bottom - top), 0, 1)
    k = np.floor(k * steps + noise * .6) / steps
    G[g, :3] = np.maximum(G[g, :3], (k[..., None] * np.asarray(col, float))[g]); G[g, 3] = 255
class At:
    """原画の座標を、通りの座標に直す"""
    def __init__(s, x, y, ox, oy, k): s.x, s.y, s.ox, s.oy, s.k = x, y, ox, oy, k
    def p(s, x, y): return s.x + (x - s.ox) * s.k, s.y + (y - s.oy) * s.k
    def box(s, x0, y0, x1, y1): (a, b), (c, d) = s.p(x0, y0), s.p(x1, y1); return (XX >= round(a)) & (XX < round(c)) & (YY >= round(b)) & (YY < round(d))
    def ell(s, x, y, rx, ry): a, b = s.p(x, y); return ell(a, b, rx * s.k, ry * s.k)
glass = lambda: (D[..., 2] > D[..., 0] - 16)           # 窓の青みがかったガラスだけを拾う
def lit_window(m, col=(212, 146, 66)):
    m = m & glass(); y0 = np.where(m.any(1))[0].min(); light(m, np.array(col, float), np.clip(1 - .012 * (YY - y0) + .10 * noise, 0, 1))

# ================================================================ 銭湯（湯あがりの忘れもの）
# 自転車と柵のあった所を、水族館の脇の草で埋める
for A in (D, N):
    g = A[318:342, 414:452].copy()
    for n, x in enumerate((456, 494, 532)): A[318:342, x:x + 38] = g[:, ::-1] if n % 2 else g
    q = g[:, :34]; keep = noise[318:342, 570:604] < np.linspace(1, 0, 34); A[318:342, 570:604][keep] = q[keep]      # 境目をぼかす
G[318:342, 456:604, :3] = 0
shade((YY >= 324) & (YY < 333) & (XX > 452) & (XX < 604 - (YY - 324)), .74)
yu = At(438, 151, 88, 86, .195); a = load('yu')
a[:4] = 0; a[int((700 - 86) * .195):, :int((190 - 88) * .195)] = 0            # 左の物置は水族館のかげ
hold = (XX < 452) & (first > 127) | box(603, 264, 60, 80)
m = sprite(a, 438, 151, hold)
for x in (232, 774): lit_window(m & yu.box(x, 714, x + 92, 840))
lattice = m & yu.box(452, 832, 645, 912) & (D[..., :3].sum(-1) > 330); light(lattice, (206, 146, 68))
light(m & yu.box(452, 912, 645, 968), (44, 26, 10))
noren = m & yu.box(445, 745, 650, 832); light(noren, D[..., :3] * np.array([.34, .28, .22]))
for x in (384, 710):
    lamp = m & yu.ell(x, 780, 24, 38); shade(lamp, .96); light(lamp, (176, 142, 84)); warm(m & ~lamp & (YY > 262), near(*yu.p(x, 790), 14) * .9)
warm(m & yu.box(340, 600, 756, 745), np.full((H, W), .22))
spill(527, 326, 352, 42, (165, 108, 46))
sprite(load('bush'), 444, 304)
shade(ell(577, 335, 30, 2.4), .74); bike = sprite(load('bike'), 548, 297); warm(bike, near(556, 306, 30) * .5)

# ================================================================ そばの屋台（夜鳴きそばの笛）
cart = At(104, 256, 226, 98, .14)
for x, w in ((148, 44), (228, 17)): shade(ell(x, 346, w, 3.4) & (YY > 340), .66)
m = sprite(load('cart'), 104, 256)
lamp = m & cart.ell(768, 318, 37, 54); light(lamp, (170, 136, 74))
lx, ly = cart.p(768, 330)
warm(m & ~lamp, near(lx, ly, 36) * 1.2 + near(142, 292, 22) * .5)
# のれんの字。縮めると「ば」の点が消えるので、夜鳴きそばの笛の屋台と同じ字に置きかえる
navy = hx('33486a'); cloth = m & cart.box(362, 262, 434, 336) | m & cart.box(534, 262, 606, 336); put(cloth & (D[..., 0] > 74), navy); light(cloth, (20, 18, 16))
for dx, rows in ((124, ['.#####..', '....#...', '..##....', '#######.', '...#....', '..#.....', '..#.....', '...###..']), (148, ['#...#.#.', '#.#####.', '#...#...', '#...#...', '#.###...', '##..##..', '#.##..#.'])):
    q = np.zeros((H, W), bool)
    for j, row in enumerate(rows):
        for i, c in enumerate(row): q[280 + j, dx + i] = c == '#'
    put(q, hx('f0e6cc')); light(q, (130, 112, 72))
spill(lx, 336, 358, 50, (175, 108, 42), ground=~m)

# ================================================================ モフ村ゆきのバス停
b = load('board'); top = b[:32]; leg = b[53:60]; b = np.concatenate([top, leg])       # 上の一枚板だけ使う
bx, by = 1069, 200
m = sprite(b, bx, by)
light(m, D[..., :3] * np.array([.30, .20, .10]))
for x in (936, 1166):
    cx, cy = bx + (x - 774) * .19, by + (300 - 250) * .19; warm(m, near(cx, cy + 4, 15) * 1.1); light(m & ell(cx + (3 if x < 1000 else -3), cy + .5, 3.2, 2), (170, 130, 66))
glyphs('モフ村ゆき', bx + 21, by + 15, hx('fff0cc'), (150, 126, 84), bold=True)
bear = sprite(load('bear'), 1117, 268); pot = sprite(load('pot'), 1100, 288)
for x in (1128, 1135): put(box(x - 1, 274, 4, 5) & (D[..., :3].sum(-1) < 300), hx('a8744c')); put(box(x, 276, 2, 2), hx('2a1a18'))      # 縮めると消える目を描き直す
for x in (1078, 1082): put(box(x, 222, 1, 2), hx('2a1a18'))
warm(bear | pot, np.clip(1.05 - np.hypot(XX - 1121, YY - 262) / 74, 0, 1), (.70, .49, .25))

# ================================================================ 郵便局（夜間郵便）
post = At(1231, 207, 168, 160, .15); a = load('post')
y, x = [slice(int((v0 - o) * .15), int((v1 - o) * .15) + 1) for v0, v1, o in ((794, 812, 160), (416, 444, 168))]; a[y, x, :3] = hx('c8432f')     # ポストの記号は消す
shade((YY >= 326) & (YY < 334) & (XX > 1236), .76)
pole = (XX >= 1252) & (XX < np.where(YY > 296, 1258, 1257)) & (YY > 190)
m = sprite(a, 1231, 207, pole)
for q in ((318, 668, 396, 812), (540, 676, 596, 824), (622, 676, 678, 824), (788, 632, 820, 790)): lit_window(m & post.box(*q))
w = m & post.ell(493, 363, 42, 42); lit_window(w)
bx, by = 1253, 260
sign = box(bx, by, 40, 18) & ~pole; put(sign, hx('4a3426')); put(box(bx + 1, by + 1, 38, 16) & ~pole, hx('ece0c0') * (1 - .05 * (noise > .8))[..., None]); light(sign, (60, 42, 20))
glyphs('郵便', bx + 6, by + 1, hx('8a2f24'), (40, 14, 8))
bulb = m & post.ell(608, 604, 24, 24); light(bulb, (150, 118, 60)); warm(m & ~bulb, near(*post.p(608, 612), 26) * 1.15)
spill(post.p(607, 0)[0], 327, 348, 22, (150, 100, 44), ground=~(m | pole))

G[..., 3] = 255
for n, A in im.items(): Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).save(f'{O}/{n}.webp', lossless=True, quality=80, method=4)
