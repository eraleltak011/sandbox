"""通りの絵 (assets/street/*.webp) に、銭湯、そばの屋台、モフ村ゆきのバス停を描き足す。
python street_three.py 元の絵のフォルダ 出力フォルダ   元の絵は変えない。day, night, glow の3枚を書く。
描き足す前の絵は、コミット 295c4ee の assets/street にある。描き方は games/lab/amayadori/tools/street_front.py にそろえた。
numpy と Pillow と GNU Unifont が要る（看板の字だけに使う）。"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S, O = sys.argv[1:3]
LAB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
FONT = '/usr/share/fonts/opentype/unifont/unifont_jp.otf'
im = {n: np.array(Image.open(f'{S}/{n}.webp').convert('RGBA')).astype(float) for n in ('day', 'night', 'glow')}
D, N, G = im['day'], im['night'], im['glow']
H, W = D.shape[:2]
YY, XX = np.mgrid[:H, :W]
noise = np.random.RandomState(9).rand(H, W)
INK = (38, 34, 40)

hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def poly(pts):
    i = Image.new('L', (W, H)); ImageDraw.Draw(i).polygon([(round(x), round(y)) for x, y in pts], fill=1); return np.array(i) > 0
def line(pts, w=1):
    i = Image.new('L', (W, H)); ImageDraw.Draw(i).line([(round(x), round(y)) for x, y in pts], fill=1, width=w); return np.array(i) > 0
box = lambda x, y, w, h: (XX >= x) & (XX < x + w) & (YY >= y) & (YY < y + h)
ell = lambda cx, cy, rx, ry: ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1
def grow(m):
    r = m.copy(); r[1:] |= m[:-1]; r[:-1] |= m[1:]; r[:, 1:] |= m[:, :-1]; r[:, :-1] |= m[:, 1:]; return r
def put(m, col, amp=5, night=(.36, .39, .5)):
    """ざらつきを少し乗せ、夜は青く沈める。灯りは消えるので、置いたあとに light で足す"""
    c = np.broadcast_to(np.asarray(col, float), (H, W, 3))
    c = np.clip(np.round((c + ((noise - .5) * 2 * amp)[..., None]) / 4) * 4, 0, 255)
    D[m, :3] = c[m]; D[m, 3] = 255; N[m, :3] = (c * night)[m]; N[m, 3] = 255; G[m, :3] = 0; G[m, 3] = 255
def light(m, col, k=1.):
    c = np.broadcast_to(np.asarray(col, float), (H, W, 3)) * (k[..., None] if isinstance(k, np.ndarray) else k)
    G[m, :3] = np.clip(G[m, :3] + c[m], 0, 255)
def shade(m, k): D[m, :3] *= k; N[m, :3] *= k; G[m, :3] *= k
def rim(m, col=INK): put(grow(m) & ~m, col, 2)
def glyphs(t, size, x, y, col, glow=None, bold=False, step=None):
    f = ImageFont.truetype(FONT, size)
    for n, ch in enumerate(t):
        i = Image.new('1', (size, size)); ImageDraw.Draw(i).text((0, 0), ch, font=f, fill=1)
        a = np.zeros((H, W), bool); X = x + n * (step or size); a[y:y + size, X:X + size] = np.array(i)
        if bold: a[:, 1:] |= a[:, :-1].copy()
        put(a, col, 0)
        if glow is not None: light(a, glow)
def sprite(a, x, y, k=1., amp=1, hold=None):
    """a: RGBA。置いた範囲を返す"""
    h, w = a.shape[:2]; m = np.zeros((H, W), bool); q = np.zeros((H, W, 3)); m[y:y + h, x:x + w] = a[..., 3] > 127; q[y:y + h, x:x + w] = a[..., :3]
    if hold is not None: m &= ~hold
    put(m, np.clip(q * k + 6, 0, 255), amp); return m
def spill(cx, top, bottom, wide, col, steps=7, ground=None):
    """地面にこぼれる灯り"""
    g = (YY >= top) & (YY < bottom) & (D[..., 3] > 0)
    if ground is not None: g &= ground
    k = np.clip(1 - np.abs(XX - cx) / (wide + (YY - top) * .9), 0, 1) * np.clip(1 - (YY - top) / (bottom - top), 0, 1)
    k = np.floor(k * steps + noise * .6) / steps
    G[g, :3] = np.maximum(G[g, :3], (k[..., None] * np.asarray(col, float))[g]); G[g, 3] = 255

# ================================================================ 銭湯（湯あがりの忘れもの）
wood, dark, plaster, tile = hx('8a5f3c'), hx('5f4030'), hx('e6d6b2'), hx('56657a')
C = 516                                   # 玄関の真ん中
grain = lambda c, step, k=1.: c * k * (1 + .10 * ((XX % step) < 1) - .24 * ((XX % step) >= step - 1) + .05 * np.sin(XX * 1.7 + (YY // 5) * 2.1))[..., None]
def roof(m, col, cx, row=5):
    """瓦。段ごとに影を入れ、丸瓦のたて筋を通す"""
    r = YY % row; c = (np.abs(XX - cx)) % 6
    put(m, col * (1 + .20 * (r < 1) - .26 * (r >= row - 1) + .10 * (c < 1) - .10 * (c >= 5))[..., None], 7)

# 柵に立てかけてあった自転車と柵を片づける。水族館の脇の、草と歩道の境目を写す
for A in (D, N):
    g = A[318:342, 414:452].copy()
    for n, x in enumerate((456, 494, 532)): A[318:342, x:x + 38] = g[:, ::-1] if n % 2 else g
G[318:342, 456:570, :3] = 0
# 地面の影と土台
sh = (YY >= 322) & (YY < 332) & (XX > 455) & (XX < 594 - (YY - 322)); shade(sh, .76)
wall = box(464, 236, 124, 88)
# 煙突。裏の釜場から立ち上がる
brick = lambda m: put(m, (hx('a8584a') * (1 - .22 * ((YY % 4) == 3) - .16 * (((XX + (YY // 4 % 2) * 3) % 6) == 5) + .12 * (XX < 564) - .20 * (XX > 569))[..., None]), 8)
stack = box(561, 104, 13, 130); brick(stack); cap = box(559, 101, 17, 4); put(cap, hx('6a6468') * (1 + .15 * (YY < 102))[..., None])
for y in (128, 176): put(box(560, y, 15, 2), hx('5c565c'))
rim(stack | cap)
band = box(561, 138, 13, 34); put(band, hx('ece2c8') * (1 + .04 * (XX < 564) - .16 * (XX > 570))[..., None], 3)
for n, ch in enumerate('ゆ湯'[:1]): glyphs(ch, 16, 560, 146, hx('2c3a5c'))

# 大屋根の正面（入母屋）。千鳥破風
g0 = poly([(C, 172), (C + 52, 222), (C - 52, 222)])
put(g0, plaster * .96, 5)
for x in range(C - 42, C + 43, 7): put(box(x, 176, 1, 46) & g0, wood * .9)      # 妻のたて格子
put(box(C - 50, 206, 101, 3) & g0, wood * 1.1); put(box(C - 50, 217, 101, 5) & g0, wood * .8)
# 反りのある破風板と、瓦の厚み
def bow(side, lift, t):
    top = [(C + side * x, 163 + lift + 55 * (x / 57) ** .84) for x in range(0, 58, 3)]
    return poly(top + [(x, y + t) for x, y in reversed(top)])
for s in (-1, 1):
    put(bow(s, 0, 7), tile * (1.12 - .14 * ((np.abs(XX - C) % 5) >= 4))[..., None], 6); put(bow(s, 6, 5), wood * 1.18); put(bow(s, 11, 1), dark * .8)
put(box(C - 5, 157, 11, 9), tile * 1.2); put(box(C - 3, 154, 7, 3), tile * 1.35); put(box(C - 7, 164, 15, 2), tile * .7)     # 鬼瓦
put(poly([(C - 4, 178), (C + 4, 178), (C + 6, 186), (C, 192), (C - 6, 186)]), wood * .75); put(ell(C, 184, 2, 2), hx('d8b46a'))      # 懸魚
m0 = (bow(1, 0, 12) | bow(-1, 0, 12) | g0 | box(C - 5, 157, 11, 9) | box(C - 3, 154, 7, 3))

# 壁
put(wall, plaster, 6)
put(box(464, 288, 124, 34), grain(wood, 7, .86), 6); put(box(464, 286, 124, 3), dark * 1.2); put(box(464, 319, 124, 6), hx('8d877c') * (1 - .2 * ((XX % 16) == 0))[..., None], 7)
for x in (464, 488, 541, 584): put(box(x, 244, 4, 78), dark * 1.15); put(box(x, 244, 1, 78), wood * 1.1)
for x in (466, 585): put(box(x, 244, 1, 78), wood * .9)

# すりガラスの窓。湯気でくもっていて、夜は黄色く灯る
def window(x, y, w, h):
    put(box(x - 2, y - 2, w + 4, h + 4), dark); q = box(x, y, w, h)
    put(q, hx('9fb7b4') * (1 + .10 * ((XX + YY) % 9 < 3))[..., None], 5)
    light(q, np.array([208, 142, 62.]), 1 - .30 * (YY - y) / h + .10 * noise)
    for i in range(1, 4): b = box(x + i * w // 4, y, 1, h); put(b, wood)
    put(box(x, y + h // 2, w, 1), wood); put(box(x - 3, y + h + 1, w + 6, 2), wood * 1.15)
window(471, 260, 14, 20); window(549, 260, 30, 20)
who = (ell(570, 270, 3.6, 4) | ell(570, 280, 7, 6)) & box(549, 260, 30, 20) | (ell(561, 273, 2.6, 3) | ell(561, 281, 5, 5)) & box(549, 260, 30, 20); G[who, :3] *= .62     # 湯あがりの客の影

# 下の大きな軒
eave = poly([(C - 50, 221), (C + 60, 221), (596, 243), (598, 249), (454, 249), (456, 243)])
roof(eave, tile, C); under = box(458, 249, 136, 3); put(under, wood * 1.05); put(box(462, 252, 128, 2), dark * .7); shade(box(464, 254, 124, 4), .72)
for x in (453, 594): put(box(x, 243, 5, 5), tile * 1.25)

# 玄関。唐破風の屋根、のれん、格子戸
door = box(C - 21, 268, 42, 54); put(door, dark * .55); light(door, (120, 78, 32))
for x in (C - 19, C + 1):
    q = box(x, 272, 18, 48); put(q, wood * .95); p = box(x + 2, 274, 14, 34); put(p, hx('c9c4a6')); light(p, np.array([214, 152, 70.]), 1 - .25 * (YY - 274) / 34)
    for i in range(1, 4): put(box(x + 2 + i * 14 // 4, 274, 1, 34), dark * 1.1)
    for y in (284, 295): put(box(x + 2, y, 14, 1), dark * 1.1)
    light(box(x, 310, 18, 10), (46, 28, 10))
put(box(C - 1, 272, 2, 48), dark)
for x in (C - 25, C + 21): put(box(x, 256, 5, 67), wood * 1.12); put(box(x + 4, 256, 1, 67), dark * .8); light(box(x, 262, 5, 58), (40, 24, 8))
# のれん。三枚、すそが少し揺れている
cloth = np.zeros((H, W), bool)
for n in range(3):
    x = C - 20 + n * 14; b = (XX >= x) & (XX < x + 13) & (YY >= 266) & (YY < 287 + np.round(np.sin((XX - x) / 13 * 3.1 + n) * 1.4)); cloth |= b
put(cloth, hx('32568c') * (1 + .10 * np.sin(XX * .9) - .12 * (YY > 283))[..., None], 4); light(cloth, (18, 20, 34))
put(box(C - 22, 264, 45, 2), wood * 1.3)
glyphs('ゆ', 16, C - 8, 268, hx('fff3d2'), (130, 108, 64), bold=True)
# 唐破風
curve = lambda x: 246 - 13 * np.exp(-((x - C) / 13.) ** 2) + 5 * (np.abs(x - C) / 34.) ** 2 - 3.5 * np.clip((np.abs(x - C) - 27) / 7, 0, 1) ** 2
kx = np.abs(XX - C) <= 35; k = curve(XX)
put(kx & (np.abs(XX - C) < 26) & (YY >= k + 8) & (YY < 262), plaster * .92); put(kx & (np.abs(XX - C) < 26) & (YY >= 259) & (YY < 264), wood * 1.1)
arch = kx & (YY >= k) & (YY < k + 6); put(arch, tile * (1.22 - .20 * ((XX % 5) == 0) - .14 * (YY >= k + 4))[..., None], 5); put(kx & (YY >= k + 6) & (YY < k + 10), wood * 1.2); put(kx & (YY >= k + 10) & (YY < k + 11), dark * .8)
put(box(C - 4, 228, 9, 6), tile * 1.3); put(ell(C, 252, 4, 3), wood * .8); light(kx & (YY >= k + 6) & (YY < 264), (38, 24, 8))
# 玄関の石段と、すのこ
put(box(C - 28, 322, 57, 5), hx('a49d8e') * (1 + .12 * (YY < 323) - .22 * (YY > 325))[..., None])
# 両脇のちょうちん
for x in (C - 33, C + 34):
    b = ell(x, 277, 5.4, 8); put(b, hx('f1e2bd') * (1 - .10 * ((YY % 3) == 0) - .12 * (XX > x + 2))[..., None], 2); light(b, np.array([150, 104, 44.])); rim(b)
    put(box(x - 2, 267, 5, 2), hx('3a3034')); put(box(x - 2, 285, 5, 2), hx('3a3034')); put(box(x - 1, 274, 3, 1) | box(x, 273, 1, 7) | box(x - 2, 277, 5, 1), hx('b8483e'), 0)
# 「わ」の板。湯が沸いた、の印
b = box(549, 287, 16, 16); put(b, hx('d8ad6c')); rim(b); f = ImageFont.truetype(FONT, 16); glyphs('わ', 16, 549, 287, hx('4a2a1a'), (20, 12, 4))
# 忘れ物の並ぶ長いす。桶、帽子、傘
put(box(468, 311, 21, 3), wood * 1.35); rim(box(468, 311, 21, 3)); put(box(470, 314, 2, 12) | box(485, 314, 2, 12), dark)
pail = poly([(469, 303), (478, 303), (477, 310), (470, 310)]); put(pail, hx('e8c98e') * (1 - .15 * ((XX % 3) == 0))[..., None]); put(box(469, 306, 9, 1), hx('b8863e')); rim(pail); put(box(471, 301, 6, 2), hx('f4f0e4')); put(box(473, 301, 2, 2), hx('6f9fc0'))
hat = ell(484, 309, 3.4, 3) & (YY < 310) | box(480, 309, 9, 1); put(hat, hx('c8584a')); rim(hat)
um = line([(491, 298), (488, 325)], 3); put(um, hx('3f7a6a')); put(line([(491, 298), (488, 325)]), hx('62a08c')); put(line([(491, 297), (492, 292), (494, 293)]), hx('caa06a'))
body = (m0 | wall | eave | under | arch | box(C - 4, 228, 9, 6) | box(453, 243, 5, 5) | box(594, 243, 5, 5)); edge = grow(body) & ~body & ~stack & ~cap & ~band & (YY < 322); put(edge, INK, 2)
# 左の角の椿。足もとの草
bush = np.zeros((H, W), bool)
for x, y, q in ((459, 315, 6), (464, 320, 6), (457, 322, 5), (462, 308, 5)): bush |= ell(x, y, q, q * .95)
bush &= (XX > 452) & ~um; put(bush, hx('5f8246') * (1 + .28 * (((XX * 3 + YY * 5) % 7) < 2) - .26 * (((XX + YY * 2) % 5) == 0) - .02 * (YY - 312))[..., None], 8); rim(bush, (44, 58, 40))
for x, y in ((458, 311), (464, 317), (456, 320), (462, 323)): put(box(x, y, 2, 2), hx('d8606c'), 0); put(box(x, y, 1, 1), hx('f0a0a0'), 0)
for x, h in ((464, 5), (467, 3), (530 + 13, 4), (582, 6), (586, 4), (590, 7), (592, 4), (460, 6), (457, 4)): put(line([(x, 327), (x + (x % 3) - 1, 327 - h)]), hx('7fa04c') * (.8 + (x % 5) * .08))
# 自転車。空き地の柵に立てかけてあったもの。銭湯の横へ
def bicycle(x, y):
    tire = np.zeros((H, W), bool); spoke = tire.copy()
    for cx in (x, x + 33): d = np.hypot(XX - cx, YY - y); tire |= (d < 10.6) & (d > 8.7); spoke |= line([(cx - 8, y), (cx + 8, y)]) | line([(cx, y - 8), (cx, y + 8)]) | line([(cx - 5, y - 6), (cx + 5, y + 6)]) | line([(cx + 5, y - 6), (cx - 5, y + 6)])
    put(spoke, hx('8f8d90'), 0); put(tire, hx('2c2c34'), 3)
    f = line([(x, y), (x + 6, y - 20)], 2) | line([(x + 5, y - 15), (x + 16, y - 3)], 2) | line([(x + 5, y - 11), (x + 15, y)], 1) | line([(x + 16, y), (x + 21, y - 17)], 2) | line([(x + 16, y), (x + 33, y)], 1) | line([(x + 20, y - 11), (x + 33, y)], 1); put(f, hx('7fa39a'), 3); put(line([(x + 5, y - 15), (x + 16, y - 4)]), hx('b8d0c4'), 0)
    put(line([(x + 1, y - 21), (x + 8, y - 23), (x + 11, y - 21)], 2), hx('4a4a52'), 0); put(box(x + 17, y - 19, 9, 3), hx('4a3028'), 0); put(line([(x + 24, y - 12), (x + 42, y - 13)], 1), hx('6a6a70'), 0); put(ell(x + 16, y, 3, 3), hx('55555c'), 0)
    k = poly([(x - 8, y - 20), (x + 2, y - 20), (x, y - 12), (x - 6, y - 12)]); put(k, hx('a07a4c') * (1 - .3 * ((XX + YY) % 2))[..., None], 2)
    return f | tire
bk = bicycle(550, 325); light(bk, (22, 14, 5))
spill(C, 322, 352, 40, (165, 108, 46))
a = (YY >= 254) & (YY < 322) & wall & (G[..., :3].sum(-1) < 90); kk = np.floor((np.exp(-np.hypot(XX - (C - 33), YY - 277) / 13) + np.exp(-np.hypot(XX - (C + 34), YY - 277) / 13)) * 6 + noise * .5) / 6; light(a, D[..., :3] * np.array([.42, .27, .11]), np.clip(kk, 0, 1))

# ================================================================ そばの屋台（夜鳴きそばの笛）
P = np.array(Image.open(LAB + 'yonaki/assets/people.png').convert('RGBA')).astype(float); K = np.array(Image.open(LAB + 'yonaki/assets/cart.png').convert('RGBA')).astype(float)[:, :84]
CX, CY = 116, 279                         # 車輪の下が y=346
for x, w in ((CX + 33, 34), (CX + 111, 20)): g = ell(x, 346, w, 3.4) & (YY > 340); shade(g, .66)
cart = sprite(K, CX, CY, 1.18); man = sprite(P[:64, :80], CX + 66, CY + 7, 1.12)
glow = np.exp(-np.hypot(XX - (CX + 58), (YY - (CY + 27))) / 34) * 1.15 + np.exp(-np.hypot(XX - (CX + 30), YY - (CY + 27)) / 26) * .7
for m in (cart, man): light(m, D[..., :3] * np.array([.62, .44, .22]), np.clip(np.floor(glow * 8 + noise * .4) / 8, 0, 1))
bright = (cart | man) & (D[..., 0] > 200) & (D[..., 0] > D[..., 2] + 70); light(bright, (90, 60, 18))
lamp0 = ell(CX + 58, CY + 29, 5, 9) & cart; D[lamp0, :3] *= .84; lamp = ell(CX + 58, CY + 29, 4, 7) & cart & (D[..., 0] > 150); light(lamp, (110, 80, 30))
spill(CX + 48, 334, 356, 46, (175, 108, 42), ground=~(cart | man))
for dx, rows in ((13, ['.#####..', '....#...', '..##....', '#######.', '...#....', '..#.....', '..#.....', '...###..']), (34, ['#...#.#.', '#.#####.', '#...#...', '#...#...', '#.###...', '##..##..', '#.##..#.'])):   # yonaki の屋台と同じ字
    a = np.zeros((H, W), bool)
    for j, row in enumerate(rows):
        for i, c in enumerate(row): a[CY + 19 + j, CX + dx + i] = c == '#'
    put(a, hx('f4ead0'), 0); light(a, (130, 112, 72))

# ================================================================ モフ村ゆきのバス停
board = box(1076, 213, 98, 20); put(box(1084, 232, 3, 6) | box(1163, 232, 3, 6), dark); put(board, hx('a97a4c') * (1 + .08 * ((YY % 7) == 0) - .16 * ((YY % 7) == 6))[..., None], 6); put(box(1076, 213, 98, 1), hx('d0a06a')); rim(board)
glyphs('モフ村ゆき', 16, 1091, 215, hx('fff0cc'), (120, 92, 52), bold=True); light(board, (44, 28, 12))
# 看板の左に、くまの顔
for x in (1080, 1088): put(ell(x, 219, 2, 2), hx('6a4030'))
put(ell(1084, 223, 5.5, 5), hx('6a4030'), 0); put(ell(1084, 225, 2.6, 2), hx('e8c8a0'), 0); put(box(1082, 221, 1, 2) | box(1086, 221, 1, 2) | box(1084, 224, 1, 1), hx('241814'), 0); light(ell(1084, 223, 7, 8) & (YY > 215) & (YY < 230), (40, 26, 14))
# 看板を照らす小さな電球
for x in (1100, 1150): put(line([(x, 213), (x, 209), (x + 3, 208)]), hx('4a4648')); b = ell(x + 5, 210, 2, 2); put(b, hx('f0e4c0'), 0); light(b, (190, 150, 80))
# ベンチのくま。モフ村の住人
fur, belly, scarf = hx('a8704a'), hx('dcb48a'), hx('3f8f86')
BX, BY = 1132, 312                        # 座面
def ball(cx, cy, rx, ry, col): m = ell(cx, cy, rx, ry); s = (XX - cx) / rx * .5 + (YY - cy) / ry * .8; put(m, np.asarray(col) * (1.10 - .16 * (s > .25) - .16 * (s > .62) + .10 * (s < -.55))[..., None], 5); return m
bear = np.zeros((H, W), bool)
bear |= ball(BX - 10, BY - 38, 4.6, 4.6, fur) | ball(BX + 10, BY - 38, 4.6, 4.6, fur); put(ell(BX - 10, BY - 37.5, 2.2, 2.2) | ell(BX + 10, BY - 37.5, 2.2, 2.2), belly * .9)
bear |= ball(BX, BY - 9, 12, 11.5, fur); put(ell(BX, BY - 7, 7, 8), belly, 4)
for s in (-1, 1): bear |= ball(BX + s * 7, BY + 3, 5, 6.5, fur * .96) | ball(BX + s * 12, BY - 9, 3.8, 7, fur * .94); put(ell(BX + s * 7, BY + 6.5, 3, 2.4), belly * .95)
bear |= ball(BX, BY - 28, 14, 11.5, fur); put(ell(BX, BY - 23.5, 6, 4.6), belly, 3)
put(box(BX - 7, BY - 30, 2, 3) | box(BX + 6, BY - 30, 2, 3), hx('241814'), 0); put(box(BX - 7, BY - 30, 1, 1) | box(BX + 6, BY - 30, 1, 1), hx('fff6e6'), 0); put(box(BX - 1, BY - 26, 3, 2) | box(BX, BY - 24, 1, 2), hx('3a2018'), 0); put(ell(BX - 10, BY - 24, 2, 1.4) | ell(BX + 10, BY - 24, 2, 1.4), hx('d8806a'), 0)
sc = ell(BX, BY - 17.5, 10.5, 2.8); put(sc, scarf * (1 - .16 * (((XX - YY) % 4) == 0))[..., None], 3); put(box(BX + 5, BY - 17, 4, 9), scarf * .9, 3); put(box(BX + 5, BY - 9, 4, 1), hx('e8dcc0'), 0)
rim(bear | sc)
# ひざのわきに、持ち帰りの花鉢
FX = BX - 22; pot = poly([(FX - 4, BY - 6), (FX + 4, BY - 6), (FX + 3, BY + 1), (FX - 3, BY + 1)]); st = line([(FX, BY - 6), (FX, BY - 12)]); put(st | box(FX - 3, BY - 9, 2, 1) | box(FX + 1, BY - 10, 2, 1), hx('5f8a45'), 0); put(pot, hx('c86f4a')); put(box(FX - 5, BY - 7, 10, 2), hx('e08a60')); fl = ell(FX, BY - 14, 3.4, 3.2); put(fl, hx('f0b8c4'), 0); put(ell(FX, BY - 14, 1.2, 1.2), hx('f0c860'), 0); rim(pot | box(FX - 5, BY - 7, 10, 2) | fl)
sit = bear | sc | pot | fl; k = np.clip(1.05 - np.hypot(XX - 1121, YY - 262) / 74, 0, 1); light(sit, D[..., :3] * np.array([.66, .47, .24]), np.floor(k * 9 + noise * .4) / 9)

G[..., 3] = 255
for n, A in im.items(): Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).save(f'{O}/{n}.webp', lossless=True, quality=80, method=4)
