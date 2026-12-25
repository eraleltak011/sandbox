"""サイトの通り（assets/street/sites/）の街灯の横に、歌の五十四分が映る街頭テレビを立てる。
python3 sites/uta54/tools/street.py 元の絵のフォルダ 出力フォルダ
元の絵は、コミット 08f4c50 の assets/street/sites（街頭テレビのない通り）。sites/orai/tools/street.py を動かし直したら、そのあとに動かす。"""
import sys, os
import numpy as np
from PIL import Image
I, O = sys.argv[1:3]
D, N, G = (np.asarray(Image.open(f'{I}/{n}.webp').convert('RGBA')).astype(float).copy() for n in ('day', 'night', 'glow'))
rnd = np.random.RandomState(54).rand(378, 1040); DIM = np.array([.36, .39, .5])
def put(x, y, w, h, c, g=.03):
    q = np.clip(np.array(c, float) * (1 + (rnd[y:y + h, x:x + w, None] - .5) * 2 * g), 0, 255)
    D[y:y + h, x:x + w, :3] = q; N[y:y + h, x:x + w, :3] = q * DIM; D[y:y + h, x:x + w, 3] = N[y:y + h, x:x + w, 3] = 255; G[y:y + h, x:x + w, :3] = 0
INK, WOOD, LIGHT, DARK = (34, 28, 28), (142, 92, 54), (178, 124, 76), (96, 60, 38)
# 地面の影、柱、足もとの石
for a in (D, N): a[326:330, 822:866, :3] *= .74
for x in (831, 853): put(x, 290, 5, 37, INK, 0); put(x + 1, 290, 3, 36, (92, 96, 100), .05); put(x + 1, 290, 1, 36, (128, 132, 134), .03)
put(834, 306, 20, 3, INK, 0); put(835, 307, 19, 1, (110, 114, 116), 0)
put(827, 324, 35, 6, INK, 0); put(828, 325, 33, 4, (150, 146, 136), .08)
# 雨よけの屋根と、木の箱
put(823, 256, 43, 5, INK, 0); put(824, 257, 41, 3, (212, 58, 26), .04); put(824, 259, 41, 1, (160, 40, 20), 0)
put(826, 261, 37, 30, INK, 0); put(827, 261, 35, 29, WOOD, .07); put(827, 262, 35, 1, LIGHT, 0); put(827, 289, 35, 1, DARK, 0)
for y in (268, 276, 284): put(827, y, 35, 1, (130, 82, 48), .05)
# 画面。青い幕、欠けた朱色の丸、白い服の人
X, Y, W, H = 829, 264, 25, 20
put(X - 1, Y - 1, W + 2, H + 2, INK, 0); put(X, Y, W, H, (92, 92, 172), .04); put(X, Y + 16, W, 4, (116, 106, 116), .04)
for v in range(-7, 8):
    for u in range(-7, 8):
        cut = u < 1 and v < 0 and -u < -v * 1.05
        if (u * u + v * v) ** .5 < 7.4 and not cut: put(X + 9 + u, Y + 9 + v, 1, 1, (214, 62, 30), .03)
for x, y, w, h, c in ((19, 6, 3, 3, INK), (19, 8, 3, 2, (232, 188, 156)), (18, 10, 5, 4, (244, 238, 224)), (18, 14, 5, 4, (232, 226, 212))): put(X + x, Y + y, w, h, c, 0)
G[Y:Y + H, X:X + W, :3] = D[Y:Y + H, X:X + W, :3] * .78
for x, y in ((X, Y), (X + W - 1, Y), (X, Y + H - 1), (X + W - 1, Y + H - 1)): put(x, y, 1, 1, INK, 0)
# つまみと、音の出る所
for y in (266, 272): put(857, y, 4, 4, INK, 0); put(858, y + 1, 2, 2, (222, 206, 168), 0)
for y in (279, 281, 283, 285): put(857, y, 4, 1, DARK, 0)
os.makedirs(O, exist_ok=True)
for a, n, m in ((D, 'day', 'RGBA'), (N, 'night', 'RGBA'), (G, 'glow', 'RGB')):
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')[..., :len(m)], m).save(f'{O}/{n}.webp', lossless=True, quality=100, method=6, exact=True)
