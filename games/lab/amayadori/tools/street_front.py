"""通りの絵 (assets/street/*.webp) の建てかけの家をレコード屋に建て替え、空き地に資材を置く。
python street_front.py 元の絵のフォルダ 出力フォルダ   元の絵は変えない。day, night, glow の3枚を書く。
建て替える前の絵は、コミット 42babf0 の assets/street にある。"""
import os,sys,json; from shop import *; from PIL import ImageFont
S,O=sys.argv[1:3]; YARD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../yard/assets/')
im={n:np.array(Image.open(f'{S}/{n}.webp').convert('RGBA')).astype(float) for n in('day','night','glow')}; D,N,G=im['day'],im['night'],im['glow']; D0,N0=D.copy(),N.copy(); H,W=D.shape[:2]; YY,XX=np.mgrid[:H,:W]
noise=np.random.RandomState(4).rand(H,W)
def hx(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def poly(pts): i=Image.new('L',(W,H)); ImageDraw.Draw(i).polygon([(round(x),round(y)) for x,y in pts],fill=1); return np.array(i)>0
def box(x,y,w,h): return (XX>=x)&(XX<x+w)&(YY>=y)&(YY<y+h)
def put(m,col,amp=5,night=(.36,.39,.5)):
    """col: 1色か (H,W,3)。ざらつきを少し乗せ、夜は青く沈める"""
    c=np.broadcast_to(np.asarray(col,float),(H,W,3)); c=np.clip(np.round((c+((noise-.5)*2*amp)[...,None])/4)*4,0,255); D[m,:3]=c[m]; D[m,3]=255; N[m,:3]=(c*night)[m]; N[m,3]=255; G[m,:3]=0
def light(m,col,k=1.): G[m,:3]=np.clip(G[m,:3]+np.asarray(col,float)*k,0,255); G[m,3]=255
def text(t,size,x,y,col,font='W7',glow=None):
    f=ImageFont.truetype(f'/System/Library/Fonts/ヒラギノ角ゴシック {font}.ttc',size*8); b=f.getbbox(t); i=Image.new('L',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(i).text((-b[0],-b[1]),t,font=f,fill=255); i=np.array(i.resize((round(i.width/8),round(i.height/8)),Image.BOX))>105; m=np.zeros((H,W),bool); m[y:y+i.shape[0],x:x+i.shape[1]]=i; put(m,hx(col),0)
    if glow is not None: light(m,glow)
    return i.shape[1]
wall,trim,cream=hx('2f6b68'),hx('8a5f3c'),hx('ead9b4')
house=poly([(740,196),(812,124),(850,134),(920,140),(972,190),(972,216),(964,300),(905,300),(905,306),(768,306),(764,196)])
front=poly([(820,139),(882,182),(878,182),(878,306),(772,306),(772,182),(764,182)]); side=poly([(878,184),(953,192),(953,293),(879,306)])
pile=poly([(903,310),(909,297),(925,292),(944,292),(944,284),(950,284),(954,291),(978,291),(984,300),(984,330),(903,330)])
for A,B in((D,D0),(N,N0)):
    A[house&~pile&(YY<252)]=0
    for y in range(252,306):
        for x in range(764,972):
            if house[y,x] and not pile[y,x]: A[y,x]=B[y,747-(x%50)] if x<800 else B[y,996+x%36]   # 海と堤防を両脇から延ばす
G[house&~pile]=0
def boards(m,c,step,slope=0,k=1.): r=(YY-(XX-878)*slope)%step; put(m,c*k*(1+.10*(r<1)-.22*(r>=step-1))[...,None],7)
boards(front&(YY<243),cream,6); boards(front&(YY>=243),wall,7); boards(side&(YY<243),cream,6,.02,.72); boards(side&(YY>=243),wall,7,-.08,.7)
# 柱と梁
for x in(772,874): put(box(x,182,4,124),trim)
put(front&(YY>=180)&(YY<185),trim*1.1); put(box(772,241,106,3),trim*1.1); put(side&(YY>=242)&(YY<245),trim*.7); put(side&(XX>=950),trim*.65); put(front&(YY>=304),trim*.7)
# 屋根と丸窓
R=poly([(820,133),(917,157),(970,195),(888,186)]); u=YY-133-(XX-820)*.245; put(R,hx('3f4d6b')*(1+.16*((u%7)<1.4)-.18*((u%7)>5.6)-.10*(((XX+(u//7)*5)%9)<1))[...,None],6)
for b in((754,187),(890,187)):
    for k in range(5): put(poly([(820,134+k),(b[0],b[1]+k),(b[0],b[1]+k+1),(820,135+k)]),trim*(1.25-.13*k))
put(poly([(888,186),(970,195),(970,198),(888,190)]),trim*.7); put(box(816,131,9,4),hx('55648a'))
m=(XX-820)**2+(YY-163)**2; put(m<64,trim*.8); put(m<42,hx('27384a')); light(m<42,(120,86,34)); put(box(819,157,2,13),trim); put(box(814,162,13,2),trim)
# 二階の窓、カーテン、花
for x in(786,842):
    put(box(x-2,194,26,32),trim*1.1); w=box(x,196,22,28); put(w,hx('3c5a70')); light(w,(150,104,44)); c=w&(np.abs(XX-x-10.5)>6+3*np.sin((YY-196)/28*2.6)); put(c,hx('d98a6a')); light(c,(120,62,30)); put(box(x+10,196,2,28),trim); put(box(x,209,22,2),trim); put(box(x-4,226,30,3),trim*1.2)
    for i in range(9): put(box(x-2+i*3,221+(i*7)%3,3,5),hx('5f8a45' if i%3 else 'd8655c'))
for x in(894,924): put(poly([(x,205),(x+16,206),(x+16,229),(x,229)]),trim*.7); q=poly([(x+2,207),(x+14,208),(x+14,227),(x+2,227)]); put(q,hx('2c4052')); light(q,(118,80,34))
# ショーウィンドウには、店内の絵を縮めて入れる
s,L,idx=draw(); J=jackets(); rgb=BASE[idx]
for i in range(8): x,y=368+(i%4)*37,44+(i//4)*40; rgb[y:y+30,x:x+30]=BASE[J[i][::2,::2]]
v=np.array(Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).crop((348,30,588,174)).resize((60,36),Image.BOX)).astype(float); wx,wy=812,263
put(box(wx-2,wy-2,64,42),trim*1.15); p=np.zeros((H,W,3)); p[wy:wy+36,wx:wx+60]=v*1.15+6; put(box(wx,wy,60,36),p,0); G[wy:wy+36,wx:wx+60,:3]=np.clip(v+np.array([34,22,8]),0,255); G[wy:wy+36,wx:wx+60,3]=255; put(box(wx+29,wy,2,36),trim); put(box(wx-3,299,66,3),trim*1.2)
# 扉
put(box(780,260,26,46),trim*1.1); put(box(782,262,22,44),hx('a8443c')); q=box(785,265,16,24); put(q,hx('2c4a54')); light(q,(170,118,50)); put(box(792,265,2,24),hx('a8443c')); put(box(799,291,2,4),hx('e8c46a')); put(box(788,271,10,7),cream); put(box(790,274,6,1),hx('8a3a34'))
# ひさしと看板
for k in range(8): m=box(775-k//3,252+k,100+2*(k//3),1); put(m,np.where((((XX-775)//7)%2==0)[...,None],hx('d8574e'),hx('f3e6c6'))*(1.05-.045*k),3); light(m,(70,44,18),.8)
put(box(775,235,100,17),hx('1f2a3a')); put(box(775,235,100,1),trim*1.2); put(box(775,251,100,1),trim*.8); light(box(776,236,98,15),(30,20,8)); text('やどりレコード',11,794,238,'ffe3a0','W7',(110,86,40))
AME=['###########','.....#.....','.....#.....','###########','#....#....#','#.#..#.#..#','#..#.#..#.#','#....#....#','#.#..#.#..#','#..#.#..#.#','#....#...##']; m=np.zeros((H,W),bool); m[238:249,781:792]=[[c=='#' for c in l] for l in AME]; put(m,hx('ffe3a0'),0); light(m,(110,86,40))
# 袖看板のネオン盤
put(box(757,213,16,2),hx('3a3a44')); d=np.hypot(XX-757,YY-226); put(d<11.5,hx('1c2030')); a=(d<10.6)&(d>8.6); put(a,hx('ff6f73')); light(a,(170,150,140)); a=(d<4.6)&(d>2.6); put(a,hx('5fd6c0')); light(a,(120,150,150)); a=(d>=11.5)&(d<22)&(D[...,3]>0); G[a,:3]=np.maximum(G[a,:3],np.array([70,24,26])*(1-(d[a]-11.5)/10.5)[:,None]); G[a,3]=255
# 地面にこぼれる灯り
g=(YY>=306)&(YY<350)&(D[...,3]>0); k=np.clip(1-np.abs(XX-826)/(58+(YY-306)*.9),0,1)*np.clip(1-(YY-306)/46,0,1); k=np.floor(k*7+noise*.6)/7; G[g,:3]=np.maximum(G[g,:3],(k[...,None]*np.array([150,98,40]))[g]); G[g,3]=255
# 空き地: 看板の文字と、資材置き場の部品。柵より後ろに置く
text('資材',13,615,267,'3a2010','W5'); text('置き場',13,609,280,'3a2010','W5')
fence=box(594,299,176,40)&(D0[...,0]<165)&(D0[...,0]>D0[...,1]+12); J=json.load(open(YARD+'sprites.json'))['props']; P=np.array(Image.open(YARD+'props.png').convert('RGBA')).astype(float)
for n,x,y in(('crane',684,297),('bricks',664,293),('crate',716,304),('crate',735,309),('mixer',668,312),('barrel',755,304),('cone',700,313)):
    a,b,w,h,ox,oy=J[n]['img']; c=P[b:b+h,a:a+w]; X,Y=x-ox,y-oy; m=np.zeros((H,W),bool); q=np.zeros((H,W,3)); m[Y:Y+h,X:X+w]=c[...,3]>127; q[Y:Y+h,X:X+w]=c[...,:3]
    sh=((XX-x-4)/(w*.42))**2+((YY-y)/4)**2<1; sh&=(D[...,3]>0)&~fence&(YY>286); D[sh,:3]*=.72; N[sh,:3]*=.72; put(m&~fence,q*.95,2)
G[...,3]=255
for n,A in im.items(): Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save(f'{O}/{n}.webp',lossless=True,quality=80,method=4)
