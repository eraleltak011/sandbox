# 写真の中に置く題字を、書体の輪郭から作る。床の字は、床の遠近に合わせて曲げる。
#   python3 tools/lettering.py 書体のフォルダ   （@fontsource の書体。どれも OFL 1.1）
import sys, glob, json, pathlib
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment
ROOT = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / 'src/lettering'

def glyph(font, weight, ch):
    for f in sorted(glob.glob(str(ROOT / font / 'files' / f'*-{weight}-normal.woff2'))):
        T = TTFont(f, lazy=True); g = T.getBestCmap().get(ord(ch))
        if g:
            gs = T.getGlyphSet(); p = DecomposingRecordingPen(gs); gs[g].draw(p)
            return contours(p.value), gs[g].width / T['head'].unitsPerEm, T['head'].unitsPerEm
    raise SystemExit(f'{font} に {ch} がない')

def contours(ops, n=10):
    # 曲線を細かい直線にする（あとで曲げてもくずれない）
    out, cur, pos = [], [], None
    for op, a in ops:
        if op == 'moveTo': cur = [a[0]]; pos = a[0]
        elif op == 'lineTo':
            for t in np.linspace(0, 1, n + 1)[1:]: cur.append(tuple(np.array(pos) * (1 - t) + np.array(a[0]) * t))
            pos = a[0]
        elif op == 'qCurveTo':
            for c, e in decomposeQuadraticSegment(a):
                for t in np.linspace(0, 1, n + 1)[1:]: cur.append(tuple((1 - t) ** 2 * np.array(pos) + 2 * t * (1 - t) * np.array(c) + t * t * np.array(e)))
                pos = e
        elif op == 'curveTo':
            c, d, e = a
            for t in np.linspace(0, 1, n + 1)[1:]: cur.append(tuple((1 - t) ** 3 * np.array(pos) + 3 * t * (1 - t) ** 2 * np.array(c) + 3 * t * t * (1 - t) * np.array(d) + t ** 3 * np.array(e)))
            pos = e
        elif op in ('closePath', 'endPath'): out.append(np.array(cur))
    return out

def line(font, weight, text, track=0.0):
    # 1em を 1 とした座標。y は下向き、0 が字の上
    x, all_ = 0, []
    for ch in text:
        cs, w, upm = glyph(font, weight, ch)
        all_ += [np.column_stack([c[:, 0] / upm + x, 0.88 - c[:, 1] / upm]) for c in cs]; x += w + track
    return all_, x - track

def homography(w, h, quad):
    A, b = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], quad):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    H = np.append(np.linalg.solve(np.array(A, float), np.array(b, float)), 1).reshape(3, 3)
    def f(c): p = np.column_stack([c, np.ones(len(c))]) @ H.T; return p[:, :2] / p[:, 2:]
    return f

def d(cs, tol=.12):
    s = ''
    for c in cs:
        keep = [c[0]]
        for i in range(1, len(c) - 1):
            a, b = keep[-1], c[i + 1]; v = b - a; L = np.hypot(*v) or 1
            if abs(v[0] * (c[i][1] - a[1]) - v[1] * (c[i][0] - a[0])) / L > tol or L > 60: keep.append(c[i])
        keep.append(c[-1]); s += 'M' + ' '.join(f'{x:.1f} {y:.1f}' for x, y in keep) + 'Z'
    return s

def floor(name, rows, box=(1500, 1000)):
    # rows: (書体, 太さ, 文字, 奥の左右と手前の左右の4点)
    ps = ''
    for font, weight, text, quad in rows:
        cs, w = line(font, weight, text); f = homography(w, 1, quad); ps += d([f(c) for c in cs])
    save(name, ps, box)

def flat(name, rows, box):
    ps = ''
    for font, weight, text, x, y, size, *t in rows:
        cs, w = line(font, weight, text, t[0] if t else 0); ps += d([c * size + [x, y] for c in cs])
    save(name, ps, box)

def tate(name, rows, box):
    # 縦書き。rows: (書体, 太さ, 文字, 右端のx, 上のy, 字の大きさ)
    ps = ''
    for font, weight, text, x, y, size in rows:
        for i, ch in enumerate(text):
            cs, w = line(font, weight, ch); q = np.array([.56, -.56]) if ch in '、。' else np.zeros(2)
            ps += d([(c + q) * size + [x - size + (1 - w) / 2 * size, y + i * size * 1.06] for c in cs])
    save(name, ps, box)

def save(name, ps, box):
    OUT.mkdir(exist_ok=True); (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {box[0]} {box[1]}"><path d="{ps}"/></svg>'); print(name, len(ps) // 1024, 'KB')

def on_floor(vp, y0, y1, xl, xr):
    # 消える点 vp に向かう床の上の帯。xl, xr は手前(y1)での左右
    k = (y0 - vp[1]) / (y1 - vp[1]); g = lambda x: vp[0] + (x - vp[0]) * k
    return [(g(xl), y0), (g(xr), y0), (xr, y1), (xl, y1)]

if __name__ == '__main__':
    vp = (785, 214)  # 体育館の畳の目から求めた
    floor('taiikukan', [('m-plus-1', 600, '朝六時の体育館', on_floor(vp, 612, 742, 395, 1105))])
    # ボクシングジム: 床の1枚の板の4つの角。右へ下がる向きに字を置く
    f = homography(1, 1, [(865, 730), (1145, 828), (1008, 1025), (660, 845)]); q = lambda x0, x1, y0, y1: [tuple(f(np.array([[x, y]]))[0]) for x, y in [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]]
    floor('ring', [('zen-maru-gothic', 900, 'ゴングの', q(-.8, 1.12, -.02, .47)), ('zen-maru-gothic', 900, 'ない昼', q(-.6, .9, .55, 1.04))])
    B = (1500, 1023)
    flat('minato', [('zen-old-mincho', 900, '日曜の港', 85, 95, 320, .02)], B)
    flat('minato-s', [('zen-old-mincho', 900, '日曜の港', 385, 62, 182, .0)], B)
    tate('pan', [('kaisei-tokumin', 800, '焼けたら、', 1370, 120, 112), ('kaisei-tokumin', 800, 'ひとりにする。', 1236, 120, 112)], (1500, 1000))
    tate('koya', [('klee-one', 600, '鍵は、', 430, 70, 92), ('klee-one', 600, 'かけない。', 310, 70, 92)], (1500, 1035))
    flat('hanger', [('stick', 400, '服のほうが、', 0, 0, 100), ('stick', 400, '留守。', 0, 112, 100)], (590, 216))
    # 題名。「間」は門の左右と中の日を分ける
    cs, _ = line('m-plus-1', 800, '留守の', -.03); k, w = line('m-plus-1', 800, '間'); w3 = _ - .03
    L, R, N = [], [], []
    boxes = [(c[:, 0].min(), c[:, 0].max()) for c in k]
    mid = .5
    for c, (a, b) in zip(k, boxes): (L if b < mid + .02 and a < .2 else R if a > mid - .02 and b > .8 else N).append(c)
    print('間', [(round(a, 2), round(b, 2)) for a, b in boxes], len(L), len(R), len(N))
    S = 100; path = lambda q, dx=0: d([c * S + [dx, 0] for c in q], .05)
    (OUT / 'daiji.json').write_text(json.dumps({'w': round((w3 + 1) * S, 1), 'head': path(cs), 'x': round(w3 * S, 1), 'left': path(L), 'right': path(R), 'sun': path(N)}))
