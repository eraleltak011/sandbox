# 使う字だけを1つのwoff2にまとめ、詰め組みの情報（palt）がない書体には字の形から計算して足す。通信なし。fontTools と brotli がいる
# python3 -I tight-font.py <@fontsource/書体名 のフォルダ> <太さ> <出力.woff2> <書体につける新しい名前> <字を拾うファイル>...
import sys,glob,os,tempfile,re
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter,Options
from fontTools.merge import Merger
from fontTools.pens.boundsPen import BoundsPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
src,weight,out,name,*txt=sys.argv[1:]
want={ord(c) for f in txt for c in open(f,encoding='utf8').read() if ord(c)>31}
parts=[];left=set(want);tmp=tempfile.mkdtemp()
for f in sorted(glob.glob(f'{src}/files/*-{weight}-normal.woff2')):
    F=TTFont(f);cm=set(F.getBestCmap() or {})&left
    if not cm: continue
    o=Options();o.layout_features=['palt','vpal','vert','vrt2','kern','halt','liga'];o.notdef_outline=True;o.name_IDs=['*']
    s=Subsetter(o);s.populate(unicodes=cm);s.subset(F);F.flavor=None
    p=f'{tmp}/{len(parts)}.ttf';F.save(p);parts.append(p);left-=cm
F=Merger().merge(parts) if len(parts)>1 else TTFont(parts[0])
has='GPOS' in F and any(r.FeatureTag=='palt' for r in F['GPOS'].table.FeatureList.FeatureRecord)
if not has:
    gs=F.getGlyphSet();em=F['head'].unitsPerEm;rows=[]
    for c,g in F.getBestCmap().items():
        kana=0x3040<c<0x3100;punct=c in map(ord,'、。・「」『』（）！？：〔〕，．');kanji=0x4E00<=c<0xA000
        if not(kana or punct or kanji): continue
        b=BoundsPen(gs);gs[g].draw(b)
        if not b.bounds: continue
        adv=F['hmtx'][g][0];m=em*(.045 if kana or punct else .035);q=em*.2 if chr(c) in '、。，．」』）' else m;l=max(0,b.bounds[0]-(em*.2 if chr(c) in '「『（' else m));r=max(0,adv-b.bounds[2]-q)  # 読点と句点のあとは少し空ける
        if l+r>em*.01: rows.append(f'pos {g} <{-round(l)} 0 {-round(l+r)} 0>;')
    addOpenTypeFeaturesFromString(F,'languagesystem DFLT dflt;languagesystem kana dflt;languagesystem hani dflt;feature palt {'+''.join(sorted(set(rows)))+'} palt;',tables=['GPOS'])
for r in F['name'].names:
    if r.nameID in(1,4,16): r.string=name
    if r.nameID==6: r.string=re.sub(r'[^A-Za-z0-9]','',name) or 'Font'
F.flavor='woff2';F.save(out)
print(name,f'{os.path.getsize(out)/1000:.1f}KB',len(F.getBestCmap()),'字','詰めを足した' if not has else '元からpalt','ない字:',''.join(map(chr,sorted(left)))[:40])
