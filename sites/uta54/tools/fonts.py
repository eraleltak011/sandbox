# 使う字だけの書体を作る。python3 tools/fonts.py <@fontsource を展開したフォルダ> <tight-font.py>
# 本文と見出しは、写植の「平体」にならって字の高さだけを縮めてある（tools/hira.py）
import sys,re,glob,subprocess,tempfile,os
src,tight=sys.argv[1:]
yomu=lambda p:''.join(open(f,encoding='utf8').read() for f in glob.glob(p,recursive=True) if re.search(r'\.(astro|ts|js)$',f))
zen=re.sub(r'[\x00-\x1f]','',yomu('src/**/*'))+''.join(map(chr,range(32,127)))+'〜「」、。・，（）▽◇月火水木金土日年昭和次時分後前'
fude=''.join(re.findall(r"bun: '([^']*)'",yomu('src/lib/data.ts')))+''.join(re.findall(r"dare: '([^']*)'",yomu('src/lib/data.ts')))+'ひよりテレビ「歌の五十四分」係御中0123456789'
T=tempfile.mkdtemp()
def ji(t,n): p=f'{T}/{n}.txt';open(p,'w',encoding='utf8').write(''.join(sorted(set(t))));return p
A=ji(zen,'a');B=ji(fude,'b');G='zen-kaku-gothic-antique'
for d,w,o,n,sy,dy,p in [(G,500,'hon-500','Hon',.88,26,A),(G,700,'hon-700','Hon',.88,26,A),(G,900,'futo','Futo',.88,26,A),(G,900,'hira','Hira',.78,50,A),('zen-old-mincho',600,'min','Min',.88,26,A),
                    ('zen-kurenaido',400,'pen','Pen',1,0,B),('hachi-maru-pop',400,'maru','Maru',1,0,B),('yusei-magic',400,'magic','Magic',1,0,B)]:
    out=f'public/fonts/{o}.woff2';tmp=f'{T}/{o}.woff2'
    subprocess.run([sys.executable,'-I',tight,f'{src}/{d}/package',str(w),tmp,n,p],check=True)
    if sy<1: subprocess.run([sys.executable,'-I','tools/hira.py',tmp,out,n,str(sy),str(dy)],check=True)
    else: open(out,'wb').write(open(tmp,'rb').read())
