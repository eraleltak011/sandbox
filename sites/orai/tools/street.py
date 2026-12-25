"""サイトの通り（assets/street/sites/）の空き地に、オーライの店を建てる。
python3 sites/orai/tools/street.py 元の絵のフォルダ 出力フォルダ
元の絵は、コミット 7fc7431 の assets/street/sites（空き地のころの通り）。games/lab/street/tools/sites.py で通りを描き直したら、そのあとに動かす。"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
I, O = sys.argv[1:3]
D, N, G = (np.asarray(Image.open(f'{I}/{n}.webp').convert('RGBA')).astype(float).copy() for n in ('day', 'night', 'glow'))
X0, X1, B = 906, 1040, 330                                      # 店の左、絵の右はし、地面
rnd = np.random.RandomState(7).rand(378, 1040)
DIM = np.array([.36, .39, .5])
def put(x, y, w, h, c, grain=.03):
    x2 = min(x + w, 1040); k = 1 + (rnd[y:y + h, x:x2, None] - .5) * 2 * grain
    q = np.clip(np.array(c, float) * k, 0, 255); D[y:y + h, x:x2, :3] = q; N[y:y + h, x:x2, :3] = q * DIM; D[y:y + h, x:x2, 3] = N[y:y + h, x:x2, 3] = 255; G[y:y + h, x:x2, :3] = 0
def lit(x, y, w, h, c): G[y:y + h, x:min(x + w, 1040), :3] = c
def shade(x, y, w, h, k):
    for a in (D, N): a[y:y + h, x:min(x + w, 1040), :3] *= k
INK, CREAM, ORANGE, WOOD = (34, 30, 30), (232, 222, 198), (232, 92, 34), (122, 82, 52)
# 壁と、もとスタンドの大きなひさし
put(X0, 259, 134, B - 259, INK, 0); put(X0 + 1, 260, 133, B - 261, CREAM, .05)
put(X0 + 1, 318, 133, 11, (150, 72, 44), .08)
for x in range(X0 + 6, 1040, 9): put(x, 318, 1, 11, (112, 52, 34), 0)
put(X0 + 1, 323, 133, 1, (112, 52, 34), 0)
put(X0 - 8, 244, 142, 16, INK, 0); put(X0 - 7, 245, 141, 14, (244, 238, 222), .02); put(X0 - 7, 250, 141, 6, ORANGE, .03); put(X0 - 7, 258, 141, 1, (188, 178, 156), 0)
shade(X0, 260, 134, 5, .68)
# 屋根の上の看板。字は1ドットずつ置く
KANA = {'オ': ['.....##...', '.....##...', '##########', '##########', '....###...', '...####...', '..##.##...', '.##..##...', '##..###...', '....##....'],
        'ー': ['..........', '..........', '..........', '..........', '##########', '##########', '..........', '..........', '..........', '..........'],
        'ラ': ['.########.', '.########.', '..........', '##########', '##########', '........##', '.......##.', '......##..', '....###...', '..###.....'],
        'イ': ['.......##.', '......##..', '....###...', '..#####...', '###.##....', '....##....', '....##....', '....##....', '....##....', '....##....']}
sx, sy = 938, 220
for x in (sx + 8, sx + 60): put(x, 238, 2, 7, INK, 0)
put(sx, sy, 70, 20, INK, 0); put(sx + 1, sy + 1, 68, 18, (250, 246, 234), .02); lit(sx + 1, sy + 1, 68, 18, (120, 104, 74))
for i, k in enumerate('オーライ'):
    for v, row in enumerate(KANA[k]):
        for u, c in enumerate(row):
            if c == '#': put(sx + 11 + i * 12 + u + (9 - v) // 5, sy + 5 + v, 1, 1, INK, 0)
# 窓。左は壁に掛けたジャケット、右はレコードの箱
def window(x, y, w, h):
    put(x - 2, y - 2, w + 4, h + 4, INK, 0); put(x, y, w, h, (150, 116, 84), .05); lit(x, y, w, h, (112, 78, 40))
    lit(x, y, w, 4, (150, 112, 62))
JAK = [(214, 170, 60), (96, 150, 186), (196, 66, 48), (44, 98, 78), (236, 222, 190), (128, 60, 70), (240, 190, 40), (70, 90, 140)]
window(913, 272, 44, 42)
for i in range(8):
    x, y = 916 + i % 4 * 10, 276 + i // 4 * 11; put(x, y, 8, 8, JAK[i], .04); put(x + 2, y + 3, 4, 2, JAK[(i + 3) % 8], 0); lit(x, y, 8, 8, np.array(JAK[i]) * .42)
def hako(x, y, w):
    for u in range(w - 2): c = JAK[(u // 2 * 5 + x) % 8]; h = 5 + (u // 2 * 3) % 3; put(x + 1 + u, y - h, 1, h, c, 0); lit(x + 1 + u, y - h, 1, h, np.array(c) * .36)
    put(x, y, w, 7, WOOD, .06); put(x, y, w, 1, (160, 112, 74), 0); lit(x, y, w, 7, (40, 26, 14))
for x in (915, 929, 943): hako(x, 307, 13)
window(993, 272, 47, 42)
for x, y, w, h, c, g in ((1000, 297, 8, 17, (38, 70, 96), (14, 22, 26)), (999, 299, 10, 9, (38, 70, 96), (14, 22, 26)), (1002, 290, 4, 7, (232, 184, 150), (90, 64, 42)), (1001, 291, 6, 4, (232, 184, 150), (90, 64, 42)), (1001, 288, 6, 3, INK, 0), (1000, 290, 1, 3, INK, 0), (1007, 290, 1, 3, INK, 0)): put(x, y, w, h, c, .02); lit(x, y, w, h, g)
for x in (1012, 1026): hako(x, 307, 13)
# 入口。ガラス戸と、丸いレコードの札
put(961, 268, 28, 61, INK, 0); put(963, 270, 24, 58, (176, 142, 100), .03); lit(963, 270, 24, 50, (128, 92, 48))
put(974, 270, 2, 58, INK, 0); put(963, 318, 24, 10, (60, 48, 42), .05)
for v in range(-4, 5):
    for u in range(-4, 5):
        r = (u * u + v * v) ** .5
        if r < 4.6: put(968 + u, 288 + v, 1, 1, ORANGE if r < 1.6 else INK, 0)
# 店先の立て看板と、地面の影と灯り
put(891, 308, 14, 21, INK, 0); put(892, 309, 12, 16, (250, 236, 170), .03); put(894, 312, 8, 2, ORANGE, 0)
for y in (316, 319, 322): put(894, y, 7, 1, INK, 0)
shade(X0 - 14, B, 148, 3, .72)
yy, xx = np.mgrid[331:362, 890:1040]; k = np.clip(1 - ((xx - 975) / 88.) ** 2 - ((yy - 331) / 30.) ** 2, 0, 1)
k = np.where(k > (np.random.RandomState(3).rand(*k.shape) * .25), np.round(k * 6) / 6, 0); G[331:362, 890:1040, :3] = np.maximum(G[331:362, 890:1040, :3], k[..., None] * np.array([104, 68, 30]))
os.makedirs(O, exist_ok=True)
for a, n, m in ((D, 'day', 'RGBA'), (N, 'night', 'RGBA'), (G, 'glow', 'RGB')):
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')[..., :len(m)], m).save(f'{O}/{n}.webp', lossless=True, quality=100, method=6, exact=True)
