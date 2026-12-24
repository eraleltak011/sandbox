# 使っている字だけを抜き出した本文の書体を作る
#   python3 tools/fonts.py @fontsource/ibm-plex-sans-jp のフォルダ
import sys, glob, pathlib, tempfile
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
from fontTools.merge import Merger
SRC = pathlib.Path(sys.argv[1]); R = pathlib.Path(__file__).resolve().parent.parent
text = ''.join(p.read_text() for p in (R / 'src').rglob('*') if p.suffix in ('.astro', '.svelte', '.ts', '.md'))
need = {ord(c) for c in text if ord(c) > 31} | set(range(32, 127)) | {ord(c) for c in '月火水木金土日曜0123456789'}
out = R / 'public/fonts'; out.mkdir(exist_ok=True, parents=True)
for w in ('400', '600'):
    left, parts, tmp = set(need), [], tempfile.mkdtemp()
    for f in sorted(glob.glob(str(SRC / f'files/*-{w}-normal.woff2'))):
        F = TTFont(f); cm = set(F.getBestCmap()) & left
        if not cm: continue
        o = Options(); o.layout_features = ['palt', 'kern', 'vert', 'tnum']; o.notdef_outline = True
        s = Subsetter(o); s.populate(unicodes=cm); s.subset(F); F.flavor = None
        p = f'{tmp}/{len(parts)}.ttf'; F.save(p); parts.append(p); left -= cm
    M = Merger().merge(parts); M.flavor = 'woff2'; M.save(out / f'plex-{w}.woff2')
    print(w, len(need), '字', (out / f'plex-{w}.woff2').stat().st_size // 1024, 'KB ない字:', ''.join(map(chr, sorted(left))))
(out / 'OFL-IBM-Plex-Sans-JP.txt').write_text((SRC / 'LICENSE').read_text())
