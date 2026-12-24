"""python tools/thumb.py   10画風の立ち絵を2段に並べて thumb.webp を作る（先に node tools/build.mjs）"""
import os,json; from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); S=[s['id'] for s in json.load(open(R+'/catalog.json'))['styles']][:10]; W,H=192,270; o=Image.new('RGB',(960,540),'#7f918a')
HX={'yonshoku':.42,'rpg16':.6,'pcadv':.4,'rinkaku':.36,'ichibit':.62,'atsunuri':.42}   # 顔が枠の中央に来る横位置（ない画風は、頭の位置から決める）
for i,s in enumerate(S):
    a=Image.open(f'{R}/img/{s}_portrait_solo.png').convert('RGBA'); b=a.getbbox(); a=a.crop((b[0],b[1],b[2],a.height)); k=max(1,round(300/a.height)); a=a.resize((a.width*k,a.height*k),0)
    head=a.crop((0,0,a.width,a.height//5)).getbbox(); cx=int(a.width*HX[s]) if s in HX else (head[0]+head[2])//2
    f=Image.new('RGBA',(W,H),('#7f918a','#93a59e')[(i%5+i//5)%2]); x0=max(0,cx-W//2); c=a.crop((x0,0,min(a.width,cx+W//2),min(a.height,H-16))); f.alpha_composite(c,(W//2-(cx-x0),16)); o.paste(f.convert('RGB'),(i%5*W,i//5*H))
o.save(f'{R}/thumb.webp',quality=92,method=6)
