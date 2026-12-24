# 使う字だけの書体を作る。python3 tools/fonts.py <@fontsource を展開したフォルダ> <tight-font.py>
import sys,re,glob,subprocess,tempfile
src,tight=sys.argv[1:]
t=''.join(open(f,encoding='utf8').read() for f in glob.glob('src/**/*',recursive=True) if re.search(r'\.(astro|ts|js)$',f))
t=re.sub(r'[\x00-\x1f]','',t)+''.join(map(chr,range(32,127)))+'〜「」、。・，（）月火水木金土日年昭和次時分'
p=tempfile.mktemp();open(p,'w',encoding='utf8').write(''.join(sorted(set(t))))
for d,w,o,n in [('zen-antique',400,'dai','Dai'),('zen-kaku-gothic-antique',500,'hon-500','Hon'),('zen-kaku-gothic-antique',700,'hon-700','Hon')]:
    subprocess.run([sys.executable,'-I',tight,f'{src}/{d}/package',str(w),f'public/fonts/{o}.woff2',n,p],check=True)
