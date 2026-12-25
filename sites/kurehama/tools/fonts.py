# 使っている字だけの書体を作り直す。python3 -I tools/fonts.py @fontsourceのフォルダ
import sys,subprocess,glob,tempfile,os
F=sys.argv[1];T='tools/tight-font.py';t=''.join(open(f,encoding='utf8').read() for f in glob.glob('src/**/*',recursive=True) if f.endswith(('.astro','.ts','.svelte')))
kana=''.join(map(chr,[*range(0x3041,0x3097),*range(0x30a1,0x30fd)]))+'、。「」（）！？・ー〇一二三四五六七八九十百年月日土金木水火昭和'
a=tempfile.mktemp();open(a,'w').write(t+kana+''.join(map(chr,range(33,127))));b=tempfile.mktemp();open(b,'w').write('0123456789:,–-B円.～ ')
for pkg,w,o,n,x in [('shippori-mincho-b1',800,'mincho','Kurehama Mincho',a),('zen-kaku-gothic-new',500,'hon-500','Kurehama Hon',a),('zen-kaku-gothic-new',700,'hon-700','Kurehama Hon',a),('bodoni-moda',500,'suji','Kurehama Suji',b)]:
    subprocess.run([sys.executable,'-I',T,f'{F}/{pkg}',str(w),f'public/fonts/{o}.woff2',n,x],check=True)
    open(f'public/fonts/OFL-{pkg}.txt','w').write(open(f'{F}/{pkg}/LICENSE').read())
# 一覧の値段用。元の書体の数字は幅がまちまちなので、同じ幅にそろえて桁をたてに通す
from fontTools.ttLib import TTFont
from fontTools import subset
f=TTFont(f'{F}/zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-500-normal.woff2');o=subset.Options();o.layout_features=[];o.name_IDs=[1,2];s=subset.Subsetter(o);s.populate(text='0123456789,');s.subset(f)
c=f.getBestCmap();W=530
for x in '0123456789':
    g=c[ord(x)];a,l=f['hmtx'][g];d=round((W-a)/2);q=f['glyf'][g];q.coordinates.translate((d,0));q.recalcBounds(f['glyf']);f['hmtx'][g]=(W,q.xMin)
for n in f['name'].names:
    if n.nameID==1: f['name'].setName('Kurehama Kazu',1,n.platformID,n.platEncID,n.langID)
f.flavor='woff2';f.save('public/fonts/kazu.woff2');print('Kurehama Kazu',os.path.getsize('public/fonts/kazu.woff2'))
