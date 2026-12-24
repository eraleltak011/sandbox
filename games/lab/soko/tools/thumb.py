"""python tools/thumb.py   6画風の立ち絵を並べて thumb.webp を作る（先に node tools/build.mjs）"""
import os; from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); S=['yonshoku','rpg16','pcadv','rinkaku','ichibit','atsunuri']; o=Image.new('RGB',(960,540),'#7f918a')
for i,(s,k) in enumerate(zip(S,(5,4,3,3,3,3))):
    a=Image.open(f'{R}/img/{s}_portrait_solo.png').convert('RGBA'); b=a.getbbox(); a=a.crop((b[0],b[1],b[2],a.height)); a=a.resize((a.width*k,a.height*k),0)
    f=Image.new('RGBA',(160,540),('#7f918a','#93a59e')[i%2]); hx={'yonshoku':.42,'rpg16':.6,'pcadv':.4,'rinkaku':.36,'ichibit':.62,'atsunuri':.42}[s]; f.alpha_composite(a.crop((max(0,int(a.width*hx)-80),0,min(a.width,int(a.width*hx)+80),min(a.height,500))),(0,40)); o.paste(f.convert('RGB'),(i*160,0))
o.save(f'{R}/thumb.webp',quality=92,method=6)
