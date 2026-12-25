"""サイトの通り（assets/street/sites/）の、左の海の向こうに、岬の暮浜グランドホテルを建てる。
python3 sites/kurehama/tools/street.py 元の絵のフォルダ 出力フォルダ
元の絵は、コミット 1065f11 の assets/street/sites（岬のない通り）。sites/uta54/tools/street.py を動かし直したら、そのあとに動かす。"""
import sys, os
import numpy as np
from PIL import Image
I, O = sys.argv[1:3]
D, N, G = (np.asarray(Image.open(f'{I}/{n}.webp').convert('RGBA')).astype(float).copy() for n in ('day', 'night', 'glow'))
R = np.random.RandomState(6); rnd = R.rand(378, 1040); DIM = np.array([.34, .36, .5])
def put(x, y, w, h, c, g=.03):
    q = np.clip(np.array(c, float) * (1 + (rnd[y:y + h, x:x + w, None] - .5) * 2 * g), 0, 255)
    D[y:y + h, x:x + w, :3] = q; N[y:y + h, x:x + w, :3] = q * DIM; D[y:y + h, x:x + w, 3] = N[y:y + h, x:x + w, 3] = 255; G[y:y + h, x:x + w, :3] = 0
WALL, SHADE, GLASS, INK, LAMP = (238, 226, 210), (196, 178, 172), (70, 74, 112), (44, 38, 52), (255, 206, 128)
SEA = 253
# 岬。下は岩、上は松
for x in range(18, 166):
    u = (x - 18) / 142; h = int(4 + 17 * min(1, u * 1.9) ** .7 * min(1, (167 - x) / 18) ** .6 + R.randint(0, 2))
    put(x, SEA - h, 1, h, (92, 84, 88), .12); put(x, SEA - h, 1, max(2, h // 2), (62, 92, 70), .14)
# 段々の新館。上の階ほど、左の端が引っこむ
R1, B = 146, 238
for f in range(7):
    y, l = B - 7 * (f + 1), 66 + 7 * f
    put(l + 2, y, R1 - l - 2, 7, INK, 0); put(l + 2, y + 1, R1 - l - 3, 3, GLASS, .05)
    for x in range(l + 7, R1 - 2, 6): put(x, y + 1, 1, 3, WALL, 0)
    put(l, y + 4, R1 - l, 2, WALL, .03); put(l - 1, y + 5, R1 - l + 1, 1, WALL, 0); put(l, y + 6, R1 - l, 1, SHADE, 0); put(R1 - 6, y, 6, 7, SHADE, .04)
    for x in range(l + 3, R1 - 8, 6):
        if R.rand() < .55: G[y + 1:y + 4, x + (x - l - 3) % 6:x + 4, :3] = LAMP
put(118, 185, 22, 4, WALL, .03); put(118, 184, 22, 1, SHADE, 0); put(130, 176, 1, 8, INK, 0); put(129, 175, 3, 1, (220, 70, 50), 0); G[175, 129:132, :3] = (255, 90, 60)
# 手前の松と、玄関の灯り
for x, h in ((48, 9), (56, 12), (63, 8), (149, 10)):
    for k in range(3): w = 3 + 2 * k; put(x - w // 2 - 1, 240 - h + k * 3, w + 2, 3, (38, 74, 58), .1)
put(84, 232, 12, 7, INK, 0); put(85, 233, 10, 5, (232, 178, 98), .04); G[233:238, 85:95, :3] = LAMP
os.makedirs(O, exist_ok=True)
for a, n, m in ((D, 'day', 'RGBA'), (N, 'night', 'RGBA'), (G, 'glow', 'RGB')):
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')[..., :len(m)], m).save(f'{O}/{n}.webp', lossless=True, quality=100, method=6, exact=True)
