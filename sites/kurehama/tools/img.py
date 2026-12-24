# 元の絵から、広い版（1344か1536）と狭い版（720）のwebpを作る。python3 -I tools/img.py 元のフォルダ 名前...
import sys;from PIL import Image
D,*ns=sys.argv[1:]
for n in ns:
    a=Image.open(f'{D}/{n}.png').convert('RGB')
    a.save(f'public/img/{n}.webp',quality=80,method=6)
    b=a.resize((720,round(720*a.height/a.width)),Image.LANCZOS);b.save(f'public/img/{n}-s.webp',quality=76,method=6);print(n,a.size)
