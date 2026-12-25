# 使っている字だけの書体を作る。 python3 tools/fonts.py node_modules/@fontsource のある場所
#   Orai Body = Zen Kaku Gothic New / Orai Pop = Yusei Magic（手書きの札）/ Orai Num = Barlow Condensed（数字）
import sys, glob, pathlib, tempfile
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
from fontTools.merge import Merger
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
SRC = pathlib.Path(sys.argv[1]); R = pathlib.Path(__file__).resolve().parent.parent; out = R / 'public/fonts'; out.mkdir(parents=True, exist_ok=True)
text = ''.join(p.read_text() for p in (R / 'src').rglob('*') if p.suffix in ('.astro', '.js', '.mjs', '.json', '.css'))
need = {ord(c) for c in text if ord(c) > 31} | set(range(32, 127)) | {ord(c) for c in '月火水木金土日年、。「」・ー'}
def make(pkg, w, name, want, sx=1):
    left, parts, tmp = set(want), [], tempfile.mkdtemp()
    for f in sorted(glob.glob(str(SRC / pkg / f'files/*-{w}-normal.woff2'))):
        F = TTFont(f); cm = set(F.getBestCmap()) & left
        if not cm: continue
        o = Options(); o.layout_features = ['kern', 'tnum'] if sx == 1 else []; o.notdef_outline = True; o.hinting = False
        s = Subsetter(o); s.populate(unicodes=cm); s.subset(F); F.flavor = None
        for t in ('vhea', 'vmtx', 'VORG'):
            if t in F: del F[t]
        p = f'{tmp}/{len(parts)}.ttf'; F.save(p); parts.append(p); left -= cm
    M = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
    if sx != 1:
        gs = M.getGlyphSet(); new = {}
        for g in M.getGlyphOrder(): p = TTGlyphPen(gs); gs[g].draw(TransformPen(p, (sx, 0, 0, 1, 0, 0))); new[g] = p.glyph()
        for g, v in new.items():
            M['glyf'][g] = v; a, _ = M['hmtx'][g]; v.recalcBounds(M['glyf']); M['hmtx'][g] = (round(a * sx), getattr(v, 'xMin', 0))
    M.flavor = 'woff2'; M.save(out / f'{name}.woff2'); lost = ''.join(map(chr, sorted(left)))
    print(name, len(want), (out / f'{name}.woff2').stat().st_size // 1024, 'KB ない字:', lost)
make('zen-kaku-gothic-new', 500, 'body-500', need); make('zen-kaku-gothic-new', 700, 'body-700', need)
make('zen-kaku-gothic-new', 900, 'body-900', need); make('yusei-magic', 400, 'pop', need); make('barlow-condensed', 600, 'num', set(range(32, 127)) | {0xa5})
for p in ('zen-kaku-gothic-new', 'yusei-magic', 'barlow-condensed'): (out / f'OFL-{p}.txt').write_text((SRC / p / 'LICENSE').read_text())
