"""通りの左端の倉庫に看板をかけ、シャッターを半分あけて、中にこの倉庫の絵を並べる。
python street_front.py 元の絵のフォルダ 出力フォルダ   元の絵は変えない。先に node tools/build.mjs を実行しておく。"""
import os,sys; import numpy as np; from PIL import Image,ImageDraw,ImageFont
S,O=sys.argv[1:3]; IMG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img/'); A={n:np.array(Image.open(f'{S}/{n}.webp').convert('RGBA')).astype(float) for n in('day','night','glow')}; D,N,G=A['day'],A['night'],A['glow']; H,W=D.shape[:2]
NIGHT=np.array([.36,.4,.52])
def hx(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def put(x,y,w,h,c,glow=0.): D[y:y+h,x:x+w,:3]=c; N[y:y+h,x:x+w,:3]=np.asarray(c)*NIGHT; G[y:y+h,x:x+w,:3]=np.asarray(c)*glow
def text(t,size,x,y,c,gl):
    f=ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W7.ttc',size*8); b=f.getbbox(t); i=Image.new('L',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(i).text((-b[0],-b[1]),t,font=f,fill=255); m=np.array(i.resize((round(i.width/8),round(i.height/8)),Image.BOX))>112; h,w=m.shape
    for P,v in((D,c),(N,c*NIGHT),(G,gl)): P[y:y+h,x:x+w][m,:3]=v
    return w,h
text('画風の倉庫',14,12,219,hx('5a2f22'),hx('e0b070'))
X0,X1,Y0,Y1=10,84,280,324   # あけた口
for n in A:                 # 上がったぶんのシャッターを、箱の下に詰めて重ねる
    if n!='glow': A[n][278:281,X0:X1,:3]=A[n][320:323,X0:X1,:3]*.8
put(X0,Y0+1,X1-X0,Y1-Y0-1,hx('4a4238'),.62); yy=np.linspace(1,.72,Y1-Y0-1)[:,None,None]
for P in(D,N,G): P[Y0+1:Y1,X0:X1,:3]*=yy
for y in(303,): put(X0,y,X1-X0,2,hx('8a6238'),.8); put(X0,y+2,X1-X0,1,hx('3a2a1c'),.3)
put(X0,Y1-2,X1-X0,2,hx('5b5348'),.5)
def sprite(f,x,base,crop=None,sc=1):
    i=Image.open(IMG+f+'.png').convert('RGBA'); i=i.crop(crop) if crop else i; i=i.resize((max(1,round(i.width*sc)),max(1,round(i.height*sc))),Image.NEAREST if sc>=1 else Image.BOX); a=np.array(i).astype(float); m=a[...,3]>127; h,w=m.shape; y=base-h
    k=(np.mgrid[:h,:w][0]+y>Y0)&(np.mgrid[:h,:w][1]+x<X1); m&=k
    for P,g in((D,1.),(N,NIGHT),(G,.75)): P[y:y+h,x:x+w][m,:3]=(a[...,:3]*g)[m]
for f,x,b,c,s in JOBS if (JOBS:=[('yonshoku_person_solo',12,303,(0,0,24,21),1),('rinkaku_object_solo',38,303,(4,1,52,30),.42),('pcadv_person_solo',60,303,(6,0,50,38),.55),('ichibit_object_solo',13,322,None,.19),('atsunuri_object_solo',33,322,None,.16),('yonshoku_object_solo',50,322,None,.36),('rinkaku_portrait_solo',68,322,(20,0,100,80),.2)]) else []: sprite(f,x,b,c,s)
# 夜: 地面にこぼれる灯り
yy,xx=np.mgrid[:H,:W]; r=np.random.RandomState(2).rand(H,W); g=(yy>=324)&(yy<352); k=np.clip(1-np.abs(xx-47)/(42+(yy-324)*1.1),0,1)*np.clip(1-(yy-324)/30,0,1); k=np.floor(k*6+r*.6)/6; G[g,:3]=np.maximum(G[g,:3],(k[...,None]*np.array([140,100,52]))[g]); G[...,3]=255
for n in A: Image.fromarray(np.clip(A[n],0,255).astype(np.uint8)).save(f'{O}/{n}.webp',lossless=True,quality=80,method=4)
