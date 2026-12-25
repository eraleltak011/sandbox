# 平体の書体を作る: 字の高さだけを縮めた woff2。横幅はそのまま
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
i,o,name,sy,dy=sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4]),float(sys.argv[5])
f=TTFont(i); gs=f.getGlyphSet(); new={}
for g in f.getGlyphOrder():
    r=DecomposingRecordingPen(gs); gs[g].draw(r)
    if 'glyf' in f: p=TTGlyphPen(None); r.replay(TransformPen(p,(1,0,0,sy,0,dy))); new[g]=p.glyph()
    else: p=T2CharStringPen(gs[g].width,gs); r.replay(TransformPen(p,(1,0,0,sy,0,dy))); new[g]=p
if 'glyf' in f:
    for g,x in new.items(): f['glyf'][g]=x
    for t in ('fpgm','prep','cvt ','gasp'): 
        if t in f: del f[t]
    for g in new:
        x=f['glyf'][g]
        if x.numberOfContours: x.recalcBounds(f['glyf']); f['hmtx'][g]=(f['hmtx'][g][0],x.xMin)
else:
    cs=f['CFF '].cff.topDictIndex[0].CharStrings
    for g,p in new.items(): c=p.getCharString(cs[g].private,cs[g].globalSubrs); cs[g].bytecode=None; cs[g].program=c.program
for n in f['name'].names:
    if n.nameID in(1,4,6,16): n.string=name
f.flavor='woff2'; f.save(o); print(o)
