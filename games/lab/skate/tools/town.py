"""スケボーで滑る裏通り。雨やどりレコードの町の続き(作り方は amayadori/tools/gai.py と同じ: 材質を塗る→灯りで段を決める→網かけ)。
town.png 1920×216 は左右が輪になる(座標も灯りも映り込みも、横は 1920 で折り返して計算する)。空は番号0(透明)。
光の物語: 暗い壁 → 白いコインランドリー → 暗い雑居ビル → 自販機 → 暗いシャッター → 橙の銭湯 → 高架下の暗がり → 裏口の小さな灯り → 飲み屋の色 → 駐車場の街灯 → アパート。
python town.py save … assets/{town,far,props}.png と props.json / python town.py view 出力.png … 確認画像 / python town.py crop 出力.png x0 x1 [人] … 3倍の切り抜き"""
import sys,os,json
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','..','amayadori','tools'))
from palette import *
from shop import BAY,save
from PIL import ImageDraw
W,H,FL,PAD=1920,216,172,96
Y,X=np.mgrid[0:H,0:W].astype(float); D=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]
rng=np.random.RandomState(91)
def wd(cx): return (X-cx+W/2)%W-W/2                   # 輪の上での横の距離
class T:
    """材質 m / 地の明るさ b / 灯りを受けない fix / 灯りの受け方 rv / 遠くの物 far。ox は今描いている建物の左端"""
    def __init__(s):
        s.m=np.zeros((H,W),int); s.b=np.zeros((H,W)); s.fix=np.zeros((H,W),bool); s.rv=np.ones((H,W)); s.far=np.zeros((H,W),bool)
        s.k=1.0; s.ox=0; s.isfar=False; s.L={c:np.zeros((H,W)) for c in 'wkcp'}; s.rip=[]      # 灯り: 橙 w / 白 k / 青緑 c / 桃 p
    def put(s,k,m,b,fix=False): s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix; s.rv[k]=s.k; s.far[k]=s.isfar
    def box(s,x,y,w,h):
        k=np.zeros((H,W),bool); x=int(round(x+s.ox)); y=int(y); w=int(w); h=int(h)
        if w>0 and h>0: k[max(0,y):max(0,y+h),np.arange(x,x+w)%W]=True
        return k
    def rect(s,x,y,w,h,m,b=0,fix=False):
        x=int(round(x+s.ox)); y=int(y); w=int(w); h=int(h)
        if w<=0 or h<=0: return
        g=(slice(max(0,y),max(0,y+h)),slice(x,x+w) if 0<=x and x+w<=W else np.arange(x,x+w)%W)
        s.m[g]=START[m]; s.b[g]=b; s.fix[g]=fix; s.rv[g]=s.k; s.far[g]=s.isfar
    def _mask(s,draw):
        im=Image.new('1',(W+2*PAD,H)); draw(ImageDraw.Draw(im)); a=np.array(im); k=a[:,PAD:PAD+W].copy(); k[:,:PAD]|=a[:,PAD+W:]; k[:,W-PAD:]|=a[:,:PAD]; return k
    def _pts(s,pts): p=np.array(pts,float).reshape(-1,2); p[:,0]+=s.ox+PAD; return [tuple(q) for q in p]
    def poly(s,pts,m,b=0,fix=False,ell=False): p=s._pts(pts); s.put(s._mask(lambda d:(d.ellipse(p,fill=1) if ell else d.polygon(p,fill=1))),m,b,fix)
    def line(s,pts,m,b=0,w=1,fix=False): p=s._pts(pts); s.put(s._mask(lambda d:d.line(p,fill=1,width=w)),m,b,fix)
    def ring(s,cx,cy,r,m,b,t=.8,fix=True): s.put(np.abs(np.hypot(wd(cx+s.ox),Y-cy)-r)<t,m,b,fix)
    def wear(s,x,y,w,h,n,db=-.45,mat=None,only=None,vert=False):
        """汚れ。2〜5ドットの塊(vert は雨だれの縦筋)。only の材質の上にだけ付ける"""
        for _ in range(n):
            px=x+rng.randint(w); py=y+rng.randint(h); cw,ch=(1,rng.randint(4,16)) if vert else (rng.randint(2,6),rng.randint(1,4))
            k=s.box(px,py,min(cw,x+w-px),min(ch,y+h-py))&~s.fix
            if only: k&=s.m==START[only]
            if mat: s.m[k]=START[mat]; s.b[k]=db
            else: s.b[k]+=db
    # 灯り
    def cone(s,c,cx,cy,r,p,sq=1.0): s.L[c]+=p*np.clip(1-np.hypot(wd(cx+s.ox),(Y-cy)*sq)/r,0,1)**1.4
    def pool(s,c,cx,rx,p,cy=194,ry=20): s.L[c]+=(Y>=FL)*p*np.clip(1-np.hypot(wd(cx+s.ox)/rx,(Y-cy)/ry),0,1)
    def spill(s,c,x0,x1,p,n=56,sk=.55): d=wd((x0+x1)/2+s.ox)+(Y-FL)*sk; hw=(x1-x0)/2; s.L[c]+=(Y>=FL+2)*((d>-hw-8)&(d<hw+4))*np.clip(1-(Y-FL)/n,0,1)*p
    def drip(s,c,cx,w0,n,p): s.L[c]+=(Y>=FL)*p*np.clip(1-np.abs(wd(cx+s.ox))/w0,0,1)*np.clip(1-(Y-FL)/n,0,1)
    def down(s,c,cx,cy,p,w0=12,sp=.55): s.L[c]+=np.clip(1-np.abs(wd(cx+s.ox))/(w0+(Y-cy)*sp),0,1)*np.clip((Y-cy)/20,0,1)*(Y>cy)*(Y<FL)*p   # 街灯の円すい
    def ripple(s,cx,w0,mat,l,y0,y1): s.rip.append((cx+s.ox,w0,mat,l,y0,y1))
def grow(k): o=k.copy(); o[1:]|=k[:-1]; o[:-1]|=k[1:]; o|=np.roll(k,1,1); o|=np.roll(k,-1,1); return o
def halo(s,k,mat,R=5,p=1.0):
    """ネオンのまわりのにじみ。壁の材質を、近いほど濃く、その色の暗い段に置き換える"""
    d=np.full((H,W),99); c=k.copy()
    for i in range(1,R+1): n=grow(c); d[n&~c]=i; c=n
    ok=(s.m>0)&~s.far&~s.fix&(d<=R)&(Y<FL); a=ok&(D+.47<(1-d/(R+1.))*1.3*p-.08); s.m[a]=START[mat]; s.b[a]=0; s.fix[a]=True; s.b[a&(d<=2)&(D+.47<.75*p)]=1
def tube(s,k,mat,b=3.4,R=5,p=1.0): s.put(k,mat,b,True); halo(s,k,mat,R,p)
def marks(s,x,y,w,m,b,fix=False,h=7,seed=0):
    """読めない字。横棒と縦棒の組み合わせ"""
    r=np.random.RandomState(seed); i=x
    while i<x+w-3:
        w0=min(r.randint(4,8),x+w-i); k=r.randint(3); s.rect(i,y,w0,1,m,b,fix); s.rect(i,y+h-1,w0,1,m,b-.2,fix); s.rect(i+(w0-1 if k==1 else 0),y,1,h,m,b,fix)
        if k==2: s.rect(i+w0//2,y+2,1,h-3,m,b-.2,fix)
        if r.rand()<.5: s.rect(i+1,y+h//2,w0-2,1,m,b-.2,fix)
        i+=w0+2
def kana(s,t,x,y,size,m,b,fix=True):
    try:
        from PIL import ImageFont
        f=ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc',size*4); bb=f.getbbox(t); im=Image.new('L',(bb[2]-bb[0]+8,bb[3]-bb[1]+8)); ImageDraw.Draw(im).text((4-bb[0],4-bb[1]),t,font=f,fill=255); im=im.resize((im.width//4,im.height//4),Image.BOX); g=np.array(im)>104
        k=np.zeros((H,W),bool); k[y:y+g.shape[0],x+s.ox:x+s.ox+g.shape[1]]=g; s.put(k,m,b,fix)
    except Exception: s.ring(x+size/2,y+size/2,size/2-1,m,b,.8,fix)
def glass(s,x,y,w,h,m,b,cx=None,cy=None,p=1.2,r=30):
    """灯りのついた窓の中。外の灯りは受けず、中の灯りの丸い明るみだけを持つ"""
    k0=s.k; s.k=0; s.rect(x,y,w,h,m,b); g=s.box(x,y,w,h); cx=x+w/2 if cx is None else cx; cy=y+h*.3 if cy is None else cy
    s.b[g]=(b+p*np.clip(1-np.hypot(wd(cx+s.ox)/r,(Y-cy)/r),0,1)-.45*np.clip((Y-(y+h*.6))/(h*.4),0,1))[g]; s.k=k0
def tiles(s,x,y,w,h,m,b,dy=6,dx=12):
    for j,yy in enumerate(range(y,y+h,dy)):
        s.rect(x,yy,w,1,m,b)
        for xx in range(x+(j%2)*(dx//2),x+w,dx): s.rect(xx,yy,1,min(dy,y+h-yy),m,b)
def ac(s,x,y,b=.7):
    """室外機"""
    s.rect(x,y,20,14,'metal',b); s.rect(x,y,20,1,'metal',b+1); s.rect(x+19,y,1,14,'metal',b-.4); s.poly((x+2,y+2,x+12,y+12),'dark',.5,ell=True); s.poly((x+5,y+5,x+9,y+9),'metal',b+.4,ell=True)
    for yy in range(y+3,y+12,3): s.rect(x+14,yy,4,1,'dark',.3)
    s.rect(x+1,y+14,2,2,'dark',.2); s.rect(x+17,y+14,2,2,'dark',.2); s.wear(x,y,20,14,5,.3,'rust',only='metal')
def pot(s,px,pw,ph,L0,b=.6,base=FL):
    s.poly([(px,base-ph),(px+pw,base-ph),(px+pw-2,base),(px+2,base)],'rust',b); s.rect(px,base-ph,pw,2,'rust',b+.8)
    for a in range(6): t=-1.57+(a-2.5)*.42; L=L0+(a*5)%6; x1=px+pw/2+np.cos(t)*L; y1=base-ph+np.sin(t)*L; s.poly([(px+pw/2-1,base-ph),(x1-2,y1+3),(x1,y1),(x1+2,y1+4),(px+pw/2+1,base-ph)],'plant',.5+(a%3)*.6)
def shutter(s,x,y,w,h,m='metal',b=.35):
    """下りたシャッター。3ドットおきの横の筋、下の座板、雨だれと錆"""
    s.rect(x-2,y-6,w+4,6,m,b+.25); s.rect(x-2,y-6,w+4,1,m,b+1.1); s.rect(x,y,w,h,m,b); s.rect(x,y,w,2,'dark',.2)
    for yy in range(y+4,y+h-4,3): s.rect(x,yy,w,1,m,b+.6)
    s.rect(x,y+h-4,w,4,m,b+.3); s.rect(x,y+h-4,w,1,m,b+1.0); s.rect(x+w//2-4,y+h-2,8,1,'dark',.2)
    s.wear(x,y+4,w,h-8,max(3,w*h//240),-.5,vert=True,only=m); s.wear(x,y+4,w,h-8,max(2,w*h//420),.25,'rust',only=m)
def vend(s,x,y=94,mat='rust'):
    """自販機(gai.py と同じ形。胴の色だけ変える)"""
    led='rust' if mat!='rust' else 'teal'
    s.rect(x,y,34,78,mat,.4); s.rect(x,y,34,2,mat,1.6); s.rect(x,y,2,78,mat,1.2); s.rect(x+32,y+2,2,76,mat,-.2)
    s.rect(x+3,y+4,28,36,'paper',3.0,True); s.rect(x+3,y+4,28,1,'paper',4,True)
    for j in range(3):
        yy=y+6+j*11; s.rect(x+3,yy+9,28,2,'metal',2.2,True)
        for i in range(6): m=['teal','must','rust','navy','cream','plant','neon'][(i*3+j*5+x)%7]; s.rect(x+5+i*4+(i>2),yy+(i+j)%2,3,9-(i+j)%2,m,2.4,True); s.rect(x+5+i*4+(i>2),yy+3,3,3,'paper' if (i+j)%3 else m,3.2,True)
    for i in range(6): s.rect(x+5+i*4+(i>2),y+41,3,2,led if (i*5)%7 else mat,3.4 if (i*5)%7 else 2.6,True)
    s.rect(x+3,y+45,28,11,mat,.9); s.rect(x+23,y+47,6,7,'metal',1.3); s.rect(x+25,y+49,2,1,'teal',3.4,True); s.rect(x+5,y+47,15,6,mat,1.4); s.rect(x+7,y+49,9,1,'paper',2.2,True)
    s.rect(x+5,y+60,22,9,'dark',.3); s.rect(x+5,y+60,22,1,mat,1.4); s.rect(x+7,y+63,18,4,'black',.4); s.rect(x+2,y+74,30,4,'dark',.3)
    s.wear(x,y,34,78,10,-.6,only=mat); s.wear(x,y+44,34,32,8,-.5,vert=True,only=mat)
def bin_(s,x):
    s.rect(x,148,10,24,'metal',.4); s.rect(x-1,146,12,3,'metal',1.3); s.poly((x+2,152,x+6,156),'dark',0,ell=True); s.wear(x,148,10,24,5,.3,'rust',only='metal')
def bike(s,x,col='teal',y=166,basket=True):
    for cx in (x+10,x+36):
        s.put(np.abs(np.hypot(wd(cx+s.ox),Y-y)-9)<1.0,'black',2.2); s.put(np.abs(np.hypot(wd(cx+s.ox),Y-y)-7.6)<.5,'metal',.9); s.rect(cx-1,y-1,2,2,'metal',1.4)
        for a in (0.3,1.35,2.4): s.line([cx-np.cos(a)*7,y-np.sin(a)*7,cx+np.cos(a)*7,y+np.sin(a)*7],'metal',.3)
    s.line([x+10,y,x+19,y-14],col,1.4,2); s.line([x+19,y-14,x+32,y-15],col,1.4,2); s.line([x+19,y-13,x+23,y],col,1.0,2); s.line([x+23,y,x+32,y-15],col,1.2,1); s.line([x+10,y,x+23,y],'metal',.6,1); s.line([x+32,y-15,x+36,y],'metal',1.2,1); s.line([x+32,y-15,x+31,y-22],'metal',1.2,1)
    s.rect(x+16,y-19,8,2,'black',1.6); s.rect(x+18,y-17,2,4,'metal',.8); s.line([x+27,y-23,x+34,y-24],'metal',1.4,1); s.rect(x+26,y-24,2,2,'black',1.4)
    if basket: s.rect(x+34,y-22,10,8,'metal',.5); s.rect(x+34,y-22,10,1,'metal',1.5); [s.rect(xx,y-21,1,7,'dark',.3) for xx in range(x+36,x+44,3)]
def crate(s,x,y,m='must',b=.9):
    s.rect(x,y,18,10,m,b); s.rect(x,y,18,1,m,b+1.1); s.rect(x+2,y+3,14,1,'dark',.3); s.rect(x+2,y+6,14,1,'dark',.3); s.rect(x+8,y+1,2,9,m,b+.3); s.rect(x+17,y,1,10,m,b-.5)
def lantern(s,cx,y,w,h):
    s.poly((cx-w//2,y,cx+w//2,y+h),'rust',3,True,ell=True); s.poly((cx-w//4,y+h//5,cx+w//4,y+h-h//5),'rust',4,True,ell=True)
    s.rect(cx-w//4,y-1,w//2+1,2,'black',1.2); s.rect(cx-w//4,y+h-1,w//2+1,2,'black',1.2); s.rect(cx,y-4,1,3,'black',.6)
# ---- 建物(左から) ----
def shop_a(s,x0):
    """シャッターの下りた商店(看板建築の2階建て)。上の窓ひとつだけ灯り"""
    s.ox=x0; s.rect(0,44,150,128,'wall2',.42); s.rect(-1,40,152,4,'stock',.9); s.rect(-1,40,152,1,'stock',1.9)
    for y in range(52,96,8): s.rect(0,y,150,1,'wall2',.12)
    for i,x in enumerate((14,86)):
        s.rect(x,54,50,34,'wood2',.5); s.rect(x,54,50,1,'wood2',1.5)
        if i==0:
            s.rect(x+3,57,44,28,'dark',.6)
            for yy in range(59,85,3): s.rect(x+3,yy,44,1,'dark',1.0)
        else:
            glass(s,x+3,57,44,28,'brass',1.5,p=1.0,r=28); s.rect(x+3,57,15,28,'burg',2.0,True); s.rect(x+8,57,1,28,'burg',1.2,True); s.rect(x+14,57,1,28,'burg',1.2,True); s.rect(x+36,70,8,15,'plant',1.4,True); s.rect(x+38,66,3,5,'plant',1.8,True)
        s.rect(x+24,57,2,28,'wood2',.7); s.rect(x-2,88,54,2,'wood2',1.3)
    s.rect(70,44,3,52,'metal',.4); s.rect(69,66,5,2,'metal',1.0)                                                           # 雨どい
    s.rect(6,96,138,15,'cream',.25); s.rect(6,96,138,1,'cream',1.0); s.rect(6,110,138,1,'dark',.3); marks(s,22,99,96,'burg',.75,h=9,seed=5); s.rect(126,100,12,7,'burg',.6); s.wear(6,96,138,15,16,-.5); s.wear(6,96,138,15,8,.3,'rust')
    for i,x in enumerate(range(0,150,10)): s.poly([(x,112),(x+10,112),(x+10,121),(x,121)],'burg' if i%2 else 'cream',.55 if i%2 else .3); s.rect(x+1,121,8,2,'burg' if i%2 else 'cream',.3)
    s.rect(0,111,150,1,'metal',1.0); s.rect(0,123,150,3,'dark',.2)
    s.rect(0,126,150,46,'stock',.6)
    for x in (0,72,144): s.rect(x,126,6,46,'stock',.75); s.rect(x,126,1,46,'stock',1.5)
    shutter(s,8,132,62,38); shutter(s,80,132,62,38)
    s.rect(22,140,14,18,'paper',.5); s.rect(24,143,10,1,'dark',.4); s.rect(24,146,8,1,'dark',.4); s.rect(24,150,9,1,'rust',.8); s.rect(24,153,6,1,'dark',.4)   # 貼り紙
    s.line([92,150,100,144,106,152,114,145,120,151],'teal',.5,1); s.line([94,156,118,155],'teal',.4,1)                                  # 落書き
    s.rect(0,170,150,2,'stock',1.3)
    for j in range(2): crate(s,124,152+j*10,'teal',.6)
    pot(s,2,10,9,9,.5); s.wear(0,44,150,52,26,-.5,vert=True,only='wall2'); s.wear(0,44,150,52,12,-.4,only='wall2')
    s.cone('w',111,70,40,.7)
def alley(s,x0,top,tl,tr,c='w'):
    """路地の口。奥に向こうの通りの明るみ。tl, tr は両どなりの建物の高さ"""
    s.ox=x0; s.isfar=True; s.k=0
    s.rect(0,top,36,FL-top,'night',1.0); g=s.box(8,top,20,158-top); s.b[g]=(.9+(Y-top)/(158-top)*2.3)[g]
    s.rect(8,top+26,8,132-top,'navy',1,True); s.rect(20,top+10,8,148-top,'night',1,True)
    for wx,wy,mm,l in ((10,top+34,'lamp',1),(22,top+20,'lamp',2),(11,top+50,'teal',1),(23,top+42,'lamp' if c=='w' else 'neon',2),(22,top+60,'teal' if c!='w' else 'lamp',1)): s.rect(wx,wy,2,3,mm,l,True)
    gl,l0={'w':('floor',2.6),'c':('teal',1.6),'p':('neon',1.4)}[c]
    s.rect(8,150,20,8,'stock',1.4,True); s.rect(8,154,20,4,gl,l0-.6,True); s.rect(11,156,14,2,gl,l0+.6,True); s.rect(15,126,1,28,'black',1,True); s.rect(14,125,4,2,'lamp',3,True)
    if c!='w': s.ring(18,122,3.2,'neon',3); s.ring(18,122,1,'teal',3)
    s.isfar=False
    s.k=.5; s.poly([(0,tl),(8,max(top,tl+8)),(8,158),(0,172)],'dark',1.2); s.k=.9; s.poly([(28,max(top,tr+6)),(36,tr),(36,172),(28,158)],'wood2',.1)
    s.poly([(0,172),(8,158),(28,158),(36,172)],'stock',.7); s.line([10,158,26,158],gl,1.8); s.line([14,160,12,171],'dark',.3); s.rect(18,165,9,1,'dark',.3)
    s.k=.5
    for y in range(max(top,tl+8)+6,150,11): s.rect(0,y,8,1,'dark',.6)
    s.k=.9
    for y in range(max(top,tr+6)+4,160,7): s.rect(28,y,8,1,'wood2',-.3)
    s.k=.5; s.rect(3,max(top,tl+8),2,150-max(top,tl+8),'metal',.6); s.rect(2,110,4,2,'metal',1.3)
    s.line([8,top+10,28,top+18],'black',0,1,True); s.line([8,top+30,28,top+24],'black',0,1,True)
    s.k=.8; s.rect(30,118,4,10,'metal',.7); s.rect(30,118,4,1,'metal',1.6); s.rect(31,128,1,36,'metal',.4)
    s.k=1; s.cone(c,18,160,22,1.0); s.pool(c,18,30,.9,180,12)
def laundry(s,x0):
    """コインランドリー。平屋。白い蛍光灯がガラスから道に落ちる。この通りでいちばん明るい"""
    s.ox=x0; s.rect(0,88,214,84,'wall',.5); s.rect(-1,84,216,4,'stock',1.0); s.rect(-1,84,216,1,'stock',1.9)
    s.rect(196,58,2,26,'metal',.6); s.rect(184,34,26,26,'dark',.4); s.rect(185,35,24,24,'paper',2.8,True); s.ring(197,47,8,'teal',2.2,1.4); s.ring(197,47,3,'teal',3,1.0); s.rect(186,36,22,1,'paper',4,True)   # 屋上の回る看板
    s.rect(30,74,26,10,'metal',.5); s.rect(30,74,26,1,'metal',1.5); s.rect(40,66,6,8,'metal',.4); s.rect(96,76,14,8,'metal',.4); s.rect(96,76,14,1,'metal',1.3)                                              # 屋上の排気
    for x in range(32,56,4): s.rect(x,77,1,6,'dark',.3)
    s.rect(6,90,152,13,'dark',.3); s.rect(7,91,150,11,'paper',2.7,True); s.rect(7,91,150,1,'paper',4,True); s.poly((11,92,20,101),'teal',2,True,ell=True); s.poly((13,94,18,99),'paper',3.6,True,ell=True); marks(s,30,93,96,'teal',1.6,True,h=7,seed=3); s.rect(134,93,18,7,'rust',2.6,True); s.rect(137,95,12,1,'paper',4,True); s.rect(137,97,8,1,'paper',4,True)
    # 店の中(ガラスごし): 上に乾燥機、下に洗濯機
    s.rect(6,104,150,66,'metal',1.0); s.k=0; s.rect(8,106,146,62,'paper',2.6); g=s.box(8,106,146,62); s.b[g]=(2.9-.6*np.clip((Y-150)/18,0,1))[g]; s.rect(20,107,116,2,'paper',4)
    for i in range(6):
        x=9+i*24+(i>2)*2
        s.rect(x,112,22,26,'metal',2.5,True); s.rect(x,112,22,1,'metal',3.6,True); s.rect(x+21,112,1,26,'metal',1.6,True); s.poly((x+3,116,x+18,131),'metal',1.4,True,ell=True); s.poly((x+5,118,x+16,129),'night',1.3 if i!=4 else 2.6,True,ell=True); s.rect(x+7,120,3,2,'night',3,True); s.rect(x+3,133,6,2,'teal' if i%2 else 'rust',2.6,True)
        if i==4: s.poly((x+7,121,x+14,128),'neon',2,True,ell=True); s.rect(x+9,122,3,3,'paper',3,True)                                      # 回っている洗濯物
        s.rect(x,140,22,27,'paper',3.2,True); s.rect(x,140,22,3,'paper',2.2,True); s.rect(x+21,140,1,27,'paper',2,True); s.rect(x+2,141,8,1,'teal',2.4,True); s.rect(x+16,141,3,1,'rust' if i==1 else 'teal',3,True)
        s.poly((x+4,146,x+17,159),'metal',1.6,True,ell=True); s.poly((x+6,148,x+15,157),'teal' if i==1 else 'night',2.0 if i==1 else 1.5,True,ell=True); s.rect(x+8,150,2,2,'paper',3,True); s.rect(x+2,163,18,1,'paper',2,True)
    s.k=1
    for x in (56,106): s.rect(x,104,2,66,'metal',1.1)
    s.rect(6,104,150,2,'metal',1.5); s.rect(6,168,150,4,'stock',1.3); s.rect(6,168,150,1,'stock',2.1)
    # 入口の引き戸
    s.rect(160,104,38,68,'metal',1.1); s.rect(160,104,38,1,'metal',2.0); s.k=0; s.rect(163,107,32,62,'paper',2.5); g=s.box(163,107,32,62); s.b[g]=(2.7-.9*np.clip((Y-140)/28,0,1))[g]
    s.rect(163,150,32,19,'cream',2.4,True); s.rect(166,112,12,16,'paper',3.6,True); s.rect(168,115,8,1,'teal',2,True); s.rect(168,118,6,1,'dark',2,True); s.rect(168,121,7,1,'rust',2.4,True)        # 中の貼り紙
    s.rect(182,128,11,22,'teal',2.0,True); s.rect(183,130,9,8,'paper',3.6,True); s.rect(184,141,3,3,'rust',2.6,True); s.rect(188,141,3,3,'must',2.6,True)                                           # 洗剤の小さな販売機
    s.k=1; s.rect(178,107,2,62,'metal',1.0); s.rect(174,134,2,10,'metal',2.2); s.rect(160,169,38,3,'stock',1.4)
    s.rect(200,112,10,14,'metal',.6); s.rect(200,112,10,1,'metal',1.6); s.poly((202,115,208,121),'paper',1.2,ell=True); s.rect(204,126,2,46,'metal',.4)                                        # ガスのメーター
    s.rect(0,104,5,68,'wall',.3); s.wear(0,88,214,16,8,-.5,vert=True,only='wall')
    s.cone('k',80,132,112,2.0,.85); s.cone('k',178,134,54,1.5); s.cone('k',80,94,64,.8); s.cone('c',197,47,34,.8)
    for a,b in ((10,54),(60,104),(110,154)): s.spill('k',a,b,1.7)
    s.spill('k',164,194,1.5); s.pool('k',92,138,1.4,186,26)
    s.ripple(82,60,'paper',2,178,200); s.ripple(34,20,'paper',3,177,192); s.ripple(130,20,'paper',3,177,192); s.ripple(178,16,'paper',2,177,204); s.ripple(82,30,'metal',3,198,214)
def zakkyo(s,x0):
    """古い雑居ビル。空まで届く。階段の口の蛍光灯と、袖看板だけ"""
    s.ox=x0; s.rect(0,0,120,FL,'wall',.42); tiles(s,0,0,120,104,'wall',.18,dy=8,dx=16); s.rect(0,0,2,FL,'wall',.9); s.rect(118,0,2,FL,'wall',-.1)
    for fy,st in ((6,('burg','blind','dark')),(54,('dark','teal','cream'))):
        s.rect(22,fy,94,34,'dark',.3); s.rect(22,fy+34,94,2,'stock',1.3); s.rect(22,fy,94,1,'dark',1.2)
        for i,k in enumerate(st):
            x=24+i*31
            if k=='dark': s.rect(x,fy+2,28,30,'night',.5); s.rect(x,fy+2,28,1,'night',1.2); s.rect(x+5,fy+20,9,12,'black',.3)
            elif k=='blind':
                s.rect(x,fy+2,28,30,'dark',.9)
                for yy in range(fy+3,fy+31,2): s.rect(x,yy,28,1,'dark',1.5)
            elif k=='burg': glass(s,x,fy+2,28,30,'burg',1.5,p=1.2,r=20); s.rect(x+9,fy+2,1,30,'burg',1,True); s.rect(x+19,fy+2,1,30,'burg',1,True)
            elif k=='teal': glass(s,x,fy+2,28,30,'teal',.9,p=1.0,r=18); s.rect(x+18,fy+18,8,14,'black',1,True); s.rect(x+4,fy+22,8,10,'black',1,True)
            else:
                glass(s,x,fy+2,28,30,'cream',1.4,p=1.0,r=20)
                for yy in range(fy+3,fy+31,3): s.rect(x,yy,28,1,'cream',.9,True)
            s.rect(x+13,fy+2,1,30,'dark',.6)
    for i,(mm,on) in enumerate((('teal',1),('neon',1),('metal',0),('lamp',1))):                                                                # 袖看板
        y=8+i*22; s.rect(3,y-1,14,20,'black',.3)
        if on: k=s.box(4,y,12,18); s.put(k,mm,1.4,True); halo(s,k,mm,4,.8); s.rect(6,y+3,8,1,mm,3.4,True); s.rect(6,y+3,1,12,mm,3.4,True); s.rect(6,y+14,8,1,mm,3.4,True); s.rect(9,y+7,5,1,mm,3.4,True); s.rect(13,y+7,1,5 if i else 8,mm,3.4,True)
        else: s.rect(4,y,12,18,'metal',.5); s.rect(6,y+3,8,1,'dark',.5); s.rect(6,y+8,8,1,'dark',.5); s.rect(9,y+3,1,12,'dark',.5)
    s.rect(0,100,120,5,'stock',1.0); s.rect(0,100,120,1,'stock',1.9); s.rect(0,105,120,1,'dark',.2)
    # 階段の口
    s.rect(6,108,36,64,'dark',.9); s.k=0; s.rect(9,110,30,62,'black',1.2); s.rect(13,112,22,2,'paper',4)
    for i in range(9): y=166-i*6; s.rect(10+i,y,28-2*i,2,'stock',3.0-i*.22); s.rect(10+i,y+2,28-2*i,4,'dark',1.6-i*.1)
    s.rect(9,114,3,50,'metal',2.2); s.line([36,170,31,122],'metal',2.4,1); s.k=1
    s.rect(46,110,30,10,'dark',.5); s.rect(48,112,5,2,'teal',1.4); s.rect(55,112,18,1,'paper',1.0); s.rect(48,116,5,2,'neon',1.2); s.rect(55,116,14,1,'paper',1.0)       # 入居者の札
    s.rect(46,126,30,22,'metal',.35); s.rect(46,126,30,1,'metal',1.6)
    for j in range(2):
        for i in range(3): x=47+i*10; y=128+j*10; s.rect(x,y,9,9,'metal',.75); s.rect(x,y,9,1,'metal',1.5); s.rect(x+2,y+2,5,1,'dark',0); s.rect(x+2,y+5,4,2,'paper' if (i+j)%2 else 'cream',.7)
    s.rect(50,150,22,22,'navy',.5); s.rect(50,150,22,1,'navy',1.5); s.rect(52,152,18,5,'paper',.7); s.wear(46,126,30,22,6,.2,'rust',only='metal')                     # 傘の自販機ではなく、古い消火器の箱
    shutter(s,84,116,32,54); s.rect(84,106,32,4,'burg',.5); marks(s,88,150,22,'neon',.6,h=6,seed=9)
    s.rect(0,170,120,2,'stock',1.2); s.wear(0,0,120,100,30,-.5,vert=True,only='wall')
    s.cone('k',24,120,40,1.5); s.pool('k',24,32,1.0,180,12); s.cone('c',10,17,24,.6); s.cone('p',10,39,22,.6); s.cone('w',10,83,20,.6); s.ripple(24,12,'paper',2,177,192)
def vends(s,x0):
    """ブロック塀の前の自販機の並び。塀の向こうに家の屋根"""
    s.ox=x0; s.k=.3; s.rect(8,78,76,30,'dark',1.0); s.poly([(2,80),(46,60),(90,80),(90,83),(2,83)],'dark',1.5); s.line([2,80,46,60,90,80],'metal',.6)
    s.rect(56,86,14,12,'wood2',.6); s.rect(58,88,10,8,'brass',1.4,True); s.rect(62,88,1,8,'wood2',.6,True); s.k=1
    s.rect(0,106,92,66,'stock',.55); s.rect(0,104,92,3,'stock',1.2); s.rect(0,107,92,1,'stock',0)
    for j,y in enumerate(range(116,172,9)):
        s.rect(0,y,92,1,'stock',.15)
        for x in range(4+(j%2)*9,92,18): s.rect(x,y-8,1,8,'stock',.2)
    s.wear(0,108,92,62,16,-.5,vert=True,only='stock'); s.wear(0,160,92,12,10,.3,'plant',only='stock')
    vend(s,4,94,'rust'); vend(s,40,94,'teal'); bin_(s,78); s.rect(78,128,10,12,'paper',.5); s.rect(80,131,6,1,'rust',.8); s.rect(80,134,5,1,'dark',.4)
    s.rect(2,90,74,4,'metal',.5); s.rect(2,90,74,1,'metal',1.5)                                                                                # ひさし
    s.cone('k',21,122,58,1.5,.9); s.cone('c',57,122,58,1.5,.9); s.pool('k',20,46,1.5,186,20); s.pool('c',60,50,1.6,186,20)
    s.ripple(21,20,'paper',2,177,198); s.ripple(21,10,'paper',3,176,186); s.ripple(57,20,'teal',2,177,202); s.ripple(57,10,'paper',3,176,186)
def shop_b(s,x0):
    """シャッターの商店その2。2階のテレビの青い明かり、勝手口の裸電球"""
    s.ox=x0; s.rect(0,62,100,110,'wall',.5); s.rect(-1,58,102,4,'stock',.9); s.rect(-1,58,102,1,'stock',1.9)
    s.rect(10,70,44,30,'wood2',.5); glass(s,13,73,38,24,'denim',1.3,cx=40,cy=88,p=1.4,r=20); s.rect(13,73,14,24,'navy',1.6,True); s.rect(31,73,1,24,'wood2',.6,True); s.rect(8,100,48,2,'wood2',1.3)
    s.rect(66,74,22,22,'wood2',.4); s.rect(68,76,18,18,'night',.5); s.rect(77,76,1,18,'wood2',.5)
    s.rect(4,106,92,12,'must',.2); s.rect(4,106,92,1,'must',.9); marks(s,14,108,60,'black',.5,h=8,seed=14); s.wear(4,106,92,12,12,.2,'rust'); s.wear(4,106,92,12,8,-.4)
    s.rect(0,120,100,52,'stock',.6); shutter(s,8,128,62,42)
    s.line([20,150,26,140,32,152,38,142,44,150,52,144],'neon',.5,1); s.line([22,158,50,156],'neon',.4,1); s.rect(56,146,8,10,'paper',.5); s.rect(58,149,4,1,'dark',.4)
    s.rect(76,122,22,50,'wood2',.4); s.rect(78,124,18,48,'navy',.55); s.rect(78,124,18,1,'navy',1.6); s.rect(81,128,12,14,'dark',.5); s.rect(92,148,2,5,'brass',1.4); s.rect(83,156,8,4,'paper',.7)
    s.rect(84,113,6,2,'metal',1.2); s.rect(85,115,4,4,'lamp',3.6,True)
    ac(s,2,156,.6); s.rect(0,170,100,2,'stock',1.3); s.wear(0,62,100,44,18,-.5,vert=True,only='wall')
    s.cone('w',87,126,36,1.3); s.drip('w',87,6,30,.6); s.cone('c',32,86,26,.5); s.ripple(87,6,'lamp',2,177,192)
def bath(s,x0):
    """銭湯。大きな破風の屋根、長いのれん、高い窓の橙の灯り、煙突"""
    s.ox=x0; s.k=.4; s.rect(150,0,12,100,'stock',.9); s.rect(150,0,3,100,'stock',1.7); s.rect(159,0,3,100,'stock',.3)
    for y in (14,56): s.rect(149,y,14,2,'metal',.8)
    s.k=1
    s.poly([(0,100),(94,54),(188,100)],'dark',1.2); s.poly([(18,100),(94,63),(170,100)],'wall2',.55)
    for y in range(60,100,5):                                                                                                                 # 瓦の段
        hw=(y-54)*94/46.; s.rect(94-hw,y,max(0,hw-(y-63)*76/37.) if y>63 else hw,1,'dark',1.8); x1=94+((y-63)*76/37. if y>63 else 0); s.rect(x1,y,94+hw-x1,1,'dark',.6)
    s.line([0,99,94,53,188,99],'metal',1.0,1); s.rect(91,50,6,6,'dark',1.6); s.rect(91,50,6,1,'metal',1.2)
    s.ring(94,80,7,'cream',1.2,1.0,False); s.rect(93,76,2,8,'cream',1.2); s.rect(90,79,8,2,'cream',1.2)                                           # 破風の飾り
    s.rect(0,98,188,7,'dark',1.4); s.rect(0,98,188,1,'metal',1.0)
    for x in range(2,188,5): s.rect(x,101,3,3,'dark',2.0); s.rect(x,104,3,1,'black',.3)
    s.rect(0,105,188,67,'wall2',.5)
    for x in range(4,184,9): s.rect(x,105,1,46,'wall2',.15)
    s.rect(4,150,180,22,'paper',.15); tiles(s,4,150,180,22,'paper',.6,dy=6,dx=8); s.rect(4,149,180,1,'wood',1.0)
    for x in (12,130):                                                                                                                        # 高い窓(格子)
        s.rect(x-2,110,50,20,'wood',.6); glass(s,x,112,46,16,'brass',2.0,p=1.0,r=30)
        for xx in range(x+3,x+46,4): s.rect(xx,112,1,16,'wood',1.4,True)
        s.rect(x,119,46,1,'wood',1.4,True); s.rect(x-2,130,50,2,'wood',1.5)
    # 入口: 唐破風とのれん
    s.poly([(56,114),(64,106),(94,100),(124,106),(132,114),(132,116),(56,116)],'dark',1.5); s.line([56,113,64,105,94,99,124,105,132,113],'metal',1.2,1)
    s.rect(62,116,64,54,'wood',.9); s.k=0; s.rect(66,118,56,50,'lamp',1.2); g=s.box(66,118,56,50); s.b[g]=(1.0+1.6*np.clip((Y-140)/20,0,1))[g]
    s.rect(66,152,56,3,'wood',2.4,True)
    for x in range(68,121,9): s.rect(x,155,8,6,'wood2',2.6,True); s.rect(x,162,8,6,'wood2',2.2,True); s.rect(x+3,157,2,1,'brass',3.4,True); s.rect(x+3,164,2,1,'brass',3.4,True)   # 下足箱
    s.k=1; s.rect(93,118,2,50,'wood',1.2)
    for i in range(4):                                                                                                                        # 長いのれん
        x=66+i*14; s.rect(x,118,13,32-(i%2),'navy',1.3); s.rect(x,118,13,1,'navy',2.2); s.rect(x+12,118,1,32-(i%2),'navy',.6)
    s.rect(64,116,60,2,'wood',1.8); kana(s,'ゆ',82,123,13,'paper',2.2,False); s.ring(72,133,3.5,'paper',1.9,.8,False); s.ring(114,133,3.5,'paper',1.9,.8,False)
    for x in (59,127): s.rect(x-1,120,4,2,'metal',1.2); s.rect(x-1,122,4,6,'lamp',3.6,True); s.rect(x,128,2,1,'lamp',2.4,True)
    s.rect(58,168,72,4,'stock',1.5); s.rect(58,168,72,1,'stock',2.3)
    s.rect(14,158,44,3,'wood',1.2); s.rect(14,158,44,1,'wood',2.4); s.rect(16,161,3,11,'wood',.6); s.rect(53,161,3,11,'wood',.6)                    # 縁台
    s.rect(138,136,18,13,'paper',.8); s.rect(140,139,12,1,'dark',.5); s.rect(140,142,10,1,'dark',.5); s.rect(140,145,7,1,'rust',.9)
    pot(s,164,12,10,12,.6); pot(s,150,9,8,8,.5); s.rect(134,154,10,18,'navy',.7); s.rect(133,152,12,3,'navy',1.5)                                 # 植木と青いバケツ
    s.wear(4,105,180,44,22,-.5,vert=True,only='wall2'); s.wear(0,56,188,44,12,.3,'plant',only='dark')
    s.cone('w',94,142,84,1.8,.85); s.cone('w',36,122,40,1.0); s.cone('w',154,122,40,1.0); s.cone('w',94,96,40,.5)
    s.spill('w',68,120,1.8,50,.4); s.pool('w',94,124,1.8,186,28); s.drip('w',60,6,34,.7); s.drip('w',128,6,34,.7)
    s.ripple(94,44,'lamp',1,178,204); s.ripple(60,5,'lamp',3,177,196); s.ripple(128,5,'lamp',3,177,196); s.ripple(36,30,'brass',2,180,194); s.ripple(154,30,'brass',2,180,194)
def under(s,x0):
    """高架下。鉄のけた、太い柱。駐輪場の蛍光灯が1本だけ。まん中は向こうへ抜ける暗がり"""
    s.ox=x0; s.k=.5; s.rect(0,64,280,108,'black',1.3)
    # 抜け道(まん中): 向こう側の通り
    s.isfar=True; s.k=0; s.rect(110,88,58,70,'night',1.2); g=s.box(110,88,58,70); s.b[g]=(.8+(Y-88)/70*2.0)[g]
    s.rect(110,100,16,58,'navy',1,True); s.rect(132,92,20,66,'night',1,True); s.rect(156,108,12,50,'navy',0,True)
    for wx,wy,mm,l in ((114,108,'lamp',1),(118,120,'teal',1),(136,100,'lamp',2),(144,112,'lamp',1),(140,126,'neon',1),(160,116,'lamp',1)): s.rect(wx,wy,2,3,mm,l,True)
    s.rect(110,150,58,8,'stock',1.4,True); s.rect(110,154,58,4,'floor',2.0,True); s.rect(122,156,34,2,'floor',3.0,True); s.rect(128,128,1,26,'black',1,True); s.rect(126,126,5,2,'lamp',3,True)
    s.isfar=False; s.k=.5
    s.poly([(102,64),(110,88),(110,158),(102,172)],'dark',1.2); s.poly([(176,64),(168,88),(168,158),(176,172)],'dark',.6); s.poly([(102,64),(176,64),(168,88),(110,88)],'black',1.0)
    s.poly([(102,172),(110,158),(168,158),(176,172)],'stock',.8); s.line([112,158,166,158],'floor',1.6)
    for y in range(96,156,12): s.rect(102,y,8,1,'dark',.7)
    s.k=1
    for x in (106,170): s.rect(x,152,4,20,'must',.8); s.rect(x,152,1,20,'must',1.8); s.rect(x,158,4,3,'black',.6); s.rect(x,150,4,2,'metal',1.2)    # 車止め
    # 駐輪場(左)
    s.k=.8; s.rect(14,64,74,108,'stock',.3)
    for x in range(14,88,18): s.rect(x,64,1,108,'stock',.05)
    s.rect(14,120,74,1,'stock',.05); s.k=1
    s.rect(28,66,44,2,'metal',1.0); s.rect(30,68,40,2,'paper',4,True); s.rect(18,84,26,12,'navy',.9); s.rect(18,84,26,1,'navy',1.8); marks(s,21,87,20,'paper',1.4,h=6,seed=21)
    s.rect(50,86,20,12,'paper',.6); s.rect(52,89,14,1,'rust',.9); s.rect(52,92,12,1,'dark',.5); s.rect(52,95,9,1,'dark',.5)
    s.rect(14,160,74,2,'metal',.9)
    for x in range(16,88,9): s.rect(x,154,1,18,'metal',.7)                                                                                   # 前輪を入れる枠
    bike(s,10,'teal'); bike(s,30,'rust',basket=False); bike(s,48,'paper')
    # 倉庫(右): けたの下の物置
    s.k=.8; s.rect(190,64,76,108,'stock',.3); s.k=1; shutter(s,196,90,62,80,'metal',.28)
    s.line([206,140,214,120,222,142,230,122,238,140,246,126],'teal',.6,2); s.line([208,150,244,146],'neon',.5,2); s.poly((216,126,228,138),'neon',.4,ell=True)
    s.rect(196,70,62,8,'dark',.5); marks(s,202,71,40,'metal',.7,h=6,seed=30)
    for i,x in enumerate((244,256)): s.rect(x,150-i*4,12,22+i*4,'rust' if i else 'navy',.6); s.rect(x,150-i*4,12,1,'rust' if i else 'navy',1.6); s.rect(x,158,12,1,'dark',.3); s.rect(x,165,12,1,'dark',.3); s.rect(x+11,150-i*4,1,22+i*4,'dark',.3)   # ドラム缶
    # 柱とけた
    for x in (0,88,176,266):
        s.rect(x,64,14,108,'stock',.75); s.rect(x,64,2,108,'stock',1.6); s.rect(x+11,64,3,108,'stock',.2); s.rect(x-2,64,18,5,'stock',1.0)
        if x in (88,176):
            s.rect(x,140,14,26,'must',.45)
            for y in range(141,166,6): s.poly([(x,y),(x+14,y+5),(x+14,y+8),(x,y+3)],'black',.6)
        s.wear(x,64,14,76,8,-.5,vert=True,only='stock')
    s.rect(0,36,280,28,'dark',1.2); s.rect(0,36,280,3,'metal',.6); s.rect(0,36,280,1,'metal',1.4); s.rect(0,60,280,4,'dark',.5); s.rect(0,60,280,1,'metal',.5)
    for x in range(10,280,22): s.rect(x,39,2,21,'dark',.6); s.rect(x+2,39,1,21,'dark',1.7)
    for x in range(4,280,6): s.rect(x,42,1,1,'metal',.9); s.rect(x,57,1,1,'metal',.7)
    s.rect(102,56,74,6,'must',.6)
    for x in range(102,176,10): s.poly([(x,62),(x+5,56),(x+9,56),(x+4,62)],'black',.6)
    s.wear(0,39,280,21,26,.25,'rust',only='dark'); s.wear(0,39,280,21,20,-.5,vert=True,only='dark')
    s.rect(0,26,280,1,'metal',.9)
    for x in range(2,280,10): s.rect(x,26,1,10,'metal',.5)
    s.rect(0,31,280,1,'metal',.4)
    for x in (56,216): s.rect(x,0,3,36,'dark',1.2); s.rect(x,0,1,36,'metal',.6); s.rect(x-14,8,18,2,'dark',1.2); s.line([x-14,9,x-14,16],'dark',1.0); s.line([x,22,x-12,10],'dark',1.0)   # 架線の柱
    s.cone('k',50,84,74,2.2,.8); s.pool('k',50,50,1.1,182,14); s.cone('w',139,150,26,.8); s.pool('w',139,34,.9,180,12)
    s.ripple(50,20,'paper',2,177,188); s.ripple(139,14,'lamp',1,177,190)
def signback(s,x0):
    """レコード屋の裏。屋上に看板の裏側(桃色がふちから漏れる)。裏口の電球、ケースの山、貼られたフライヤー"""
    s.ox=x0; s.rect(0,32,150,140,'wall',.42); s.rect(-1,28,152,4,'stock',.9); s.rect(-1,28,152,1,'stock',1.9); s.rect(0,98,150,2,'stock',.8)
    s.rect(22,2,108,22,'black',1.0)
    for x in range(22,130,12): s.rect(x,2,1,22,'dark',1.6)
    s.rect(22,12,108,1,'dark',1.6); s.line([34,24,46,3],'dark',1.4); s.line([118,24,106,3],'dark',1.4)
    for x in (30,76,122): s.rect(x,24,2,4,'black',.8)
    tube(s,s.box(21,1,110,1)|s.box(21,1,1,23)|s.box(130,1,1,23),'neon',3.2,4,.9)
    s.rect(18,44,54,38,'wood',.5); glass(s,21,47,48,32,'brass',1.6,p=1.1,r=30); s.rect(21,62,48,2,'wood',1.6,True); s.rect(21,77,48,2,'wood',1.6,True)       # 2階: 在庫の棚
    for j in range(2):
        for x in range(22,68,2): mm=['must','burg','navy','teal','paper','rust','cream','denim','plant','black'][rng.randint(10)]; s.rect(x,49+j*16+rng.randint(0,2),2,13,mm,2+rng.randint(0,2)*.5,True)
    s.rect(45,47,2,32,'wood',.9); s.rect(16,82,58,2,'wood',1.4)
    s.rect(92,46,40,30,'wood2',.4); s.rect(94,48,36,26,'night',.5); s.rect(111,48,1,26,'wood2',.5); ac(s,100,80)
    s.rect(138,32,8,134,'metal',.4); s.rect(138,32,2,134,'metal',1.2)                                                                             # 排気のダクト
    for y in range(50,166,24): s.rect(137,y,10,2,'metal',1.0)
    s.rect(134,160,16,12,'metal',.5); s.rect(134,160,16,1,'metal',1.4); s.rect(8,36,2,136,'metal',.5); s.rect(4,118,10,12,'metal',.6); s.rect(4,118,10,1,'metal',1.6); s.poly((6,121,12,127),'paper',1.0,ell=True)
    # 裏口
    s.rect(58,110,36,62,'stock',.8); s.rect(61,113,30,59,'metal',.55); s.rect(61,113,30,1,'metal',1.7); s.rect(61,113,1,59,'metal',1.3); s.rect(66,119,12,16,'night',.9); s.rect(66,119,12,1,'dark',.3); s.rect(86,142,2,6,'brass',1.6)
    s.ring(76,150,5,'neon',1.5,1.0,False); s.ring(76,150,1.5,'teal',1.6,.9,False); s.wear(61,113,30,59,8,.25,'rust',only='metal')
    s.rect(72,102,8,3,'metal',1.2); s.rect(73,105,6,4,'lamp',3.6,True); s.rect(74,109,4,1,'lamp',2.4,True)
    for j in range(3): crate(s,22,142+j*10,'plant',.9)                                   # 黄色は主人公の上着と重なるので緑に
    for j in range(2): crate(s,40,152+j*10,'rust',.7)
    s.rect(24,139,5,3,'brass',1.2); s.rect(32,139,5,3,'brass',1.0)
    for i,(x,y,w,h,mm) in enumerate(((98,112,14,18,'paper'),(113,110,14,18,'cream'),(102,131,14,16,'burg'),(117,129,13,18,'navy'))):             # フライヤー
        s.rect(x,y,w,h,mm,.7); s.rect(x,y,w,1,mm,1.5); s.poly((x+3,y+3,x+w-4,y+w-4),'black' if i!=2 else 'cream',.8 if i!=2 else 1.2,ell=True); s.rect(x+w//2-1,y+w//2-1,2,2,['rust','teal','black','must'][i],1.4); s.rect(x+2,y+h-3,w-5,1,'dark',.5)
    s.rect(100,152,14,20,'navy',.7); s.rect(99,150,16,3,'navy',1.6); s.rect(116,158,16,14,'knit',.7); s.rect(116,158,16,1,'knit',1.6); s.rect(123,158,1,14,'knit',.2)   # バケツとダンボール
    s.rect(0,170,150,2,'stock',1.2); s.wear(0,32,150,66,24,-.5,vert=True,only='wall'); s.wear(0,100,150,70,14,-.5,vert=True,only='wall'); s.wear(0,32,150,138,10,-.4,only='wall')
    s.cone('w',76,122,62,1.9); s.pool('w',76,64,1.9,186,22); s.drip('w',76,7,36,.8); s.cone('p',76,20,70,.8); s.cone('w',45,62,34,.5)
    s.ripple(76,8,'lamp',2,177,200); s.ripple(76,20,'lamp',1,180,194)
def snack(s,x0):
    """飲み屋の長屋。戸が3つ、それぞれ色のちがう小さな看板"""
    s.ox=x0; s.rect(0,74,180,98,'wall2',.42); s.rect(-2,70,184,4,'dark',1.5); s.rect(-2,70,184,1,'metal',.8)
    for x in range(0,180,4): s.rect(x,74,1,32,'wall2',.12)
    for i,(x,k) in enumerate(((14,0),(74,1),(134,0))):
        s.rect(x,80,34,22,'wood2',.5)
        if k: glass(s,x+2,82,30,18,'cream',1.5,p=1.0,r=20); s.rect(x+2,82,10,18,'rust',2.0,True)
        else: s.rect(x+2,82,30,18,'night',.5); s.rect(x+2,82,30,1,'night',1.2)
        s.rect(x+16,82,1,18,'wood2',.6); s.rect(x-2,102,38,2,'wood2',1.2)
    s.line([8,78,56,78],'metal',.9); s.rect(18,79,8,11,'paper',.8); s.rect(30,79,6,8,'teal',.7); s.rect(40,79,9,12,'cream',.6)                   # 干しっぱなし
    s.rect(0,106,180,4,'wood2',1.0); s.rect(0,106,180,1,'wood2',1.9); s.rect(0,150,180,22,'stock',.55); tiles(s,0,150,180,22,'stock',.2,dy=7,dx=14)
    for i,(dm,sm,c) in enumerate((('burg','neon','p'),('navy','teal','c'),('plant','lamp','w'))):
        u=i*60; s.rect(u,110,1,62,'dark',.3)
        s.rect(u+6,118,28,54,'wood2',.7); s.rect(u+8,120,24,52,dm,.9); s.rect(u+8,120,24,1,dm,2.0); s.rect(u+8,120,1,52,dm,1.5); s.rect(u+11,146,18,1,dm,.3); s.rect(u+12,150,16,18,dm,1.2)
        s.rect(u+16,126,8,10,'lamp',2.8,True); s.rect(u+16,126,8,1,'lamp',3.8,True); s.rect(u+19,126,2,10,dm,1.2,True); s.rect(u+28,142,2,6,'brass',1.8)
        k=s.box(u+4,109,32,8); s.put(k,sm,1.6,True); halo(s,k,sm,4,.9); marks(s,u+8,110,24,sm,3.6,True,h=6,seed=40+i)
        s.rect(u+38,122,18,16,'wood2',.6)
        if i!=1: glass(s,u+40,124,14,12,'brass',1.6,p=.8,r=12); s.rect(u+46,124,1,12,'wood2',1,True); s.rect(u+40,129,14,1,'wood2',1,True)
        else: s.rect(u+40,124,14,12,'dark',.6)
        s.cone(c,u+20,113,34,1.0); s.cone('w',u+20,132,22,.7); s.pool(c,u+20,40,1.7,186,20); s.ripple(u+20,18,sm,2,177,196); s.ripple(u+20,4,'lamp',2,177,188)
    lantern(s,46,108,9,13); s.cone('w',46,116,22,.8); pot(s,40,10,8,9,.6)
    s.rect(98,144,12,28,'metal',.3); s.rect(99,145,10,22,'paper',2.6,True); s.rect(99,145,10,5,'teal',2.6,True); s.rect(101,153,6,1,'dark',1,True); s.rect(101,156,4,1,'dark',1,True); s.rect(101,160,6,3,'neon',2.4,True)   # 内照式の立て看板
    ac(s,158,156,.6); s.rect(170,74,3,84,'metal',.4); s.rect(169,120,5,2,'metal',1.1)
    s.cone('k',104,154,20,.8); s.ripple(104,8,'paper',2,177,188); s.ripple(46,6,'rust',3,177,190)
    s.wear(0,74,180,32,22,-.5,vert=True,only='wall2'); s.wear(0,110,180,40,16,-.5,vert=True,only='wall2'); s.wear(0,74,180,32,10,.25,'rust',only='wall2')
def parking(s,x0):
    """金網の駐車場。奥に家の影。黄色い P の看板、青緑の自販機"""
    s.ox=x0; s.k=.3; s.rect(0,98,74,74,'dark',1.0); s.poly([(-4,100),(34,82),(74,100),(74,103),(-4,103)],'dark',1.6); s.line([-4,100,34,82,74,100],'metal',.5)
    s.rect(74,92,80,80,'wall',.5); s.rect(74,92,80,2,'stock',1.4)
    for x,y,on in ((12,110,1),(44,110,0),(84,100,0),(108,100,1),(132,100,0),(84,118,1),(132,118,0)):
        s.rect(x,y,12,10,'night',.5,True)
        if on: s.rect(x,y,12,10,'lamp',1.6 if x<50 else 1.0,True); s.rect(x+5,y,1,10,'wood2',1,True); s.rect(x,y,4,10,'cream',1.6,True)
    s.rect(74,112,80,1,'metal',.8)
    for x in range(76,154,6): s.rect(x,113,1,5,'metal',.5)
    s.k=.7; s.rect(0,128,154,44,'black',1.6)
    s.poly([(40,170),(40,154),(52,152),(60,142),(92,142),(100,152),(108,154),(108,170)],'ash',.6); s.rect(62,144,13,8,'night',1.2); s.rect(78,144,12,8,'night',1.0); s.rect(40,160,68,1,'dark',.3); s.rect(42,155,4,3,'lamp',1.2); s.rect(103,155,4,3,'rust',1.4)   # 軽自動車
    for cx in (54,94): s.poly((cx-7,159,cx+7,173),'black',1.6,ell=True); s.poly((cx-3,163,cx+3,169),'metal',.9,ell=True)
    s.k=1; k=s.box(0,130,154,42)&((np.floor(X+Y)%5==0)|(np.floor(X-Y)%5==0)); s.put(k,'metal',.3)                                                 # 金網
    s.rect(0,129,154,2,'metal',1.1)
    for x in range(0,154,38): s.rect(x,126,2,46,'metal',.8); s.rect(x,126,1,46,'metal',1.6)
    s.rect(0,168,154,4,'stock',.9); s.rect(0,168,154,1,'stock',1.7)
    s.rect(22,86,3,86,'metal',.8); s.rect(22,86,1,86,'metal',1.6); s.rect(12,60,24,24,'black',.6); s.rect(13,61,22,22,'must',3.0,True); s.rect(13,61,22,1,'must',4,True)
    for a in ((19,65,3,14),(19,65,10,3),(26,65,3,9),(19,71,10,3)): s.rect(*a,'black',1,True)                                                    # P
    s.rect(14,88,20,14,'paper',.8); s.rect(16,91,14,1,'dark',.5); s.rect(16,94,12,1,'rust',.9); s.rect(16,97,9,1,'dark',.5)
    vend(s,114,94,'teal'); bin_(s,102)
    s.cone('w',24,72,40,.9); s.cone('c',131,122,58,1.6,.9); s.pool('c',131,52,1.6,186,20); s.ripple(131,20,'teal',2,177,202); s.ripple(131,10,'paper',3,176,186); s.ripple(24,8,'must',2,186,206)
def apart(s,x0):
    """古いアパート。外廊下と手すり。玄関灯がひとつ。右端は輪の継ぎ目で、左端の商店につながる"""
    s.ox=x0; s.rect(0,0,220,FL,'wall2',.36); s.rect(0,0,2,FL,'wall2',1.0); s.rect(218,0,2,FL,'wall2',-.2)
    for y in range(6,58,12): s.rect(0,y,220,1,'wall2',.1)
    for y in range(72,170,12): s.rect(0,y,220,1,'wall2',.1)
    # 2階
    for x in (28,130): s.rect(x,2,28,56,'wood2',.25); s.rect(x+3,4,22,54,'wood2',.75); s.rect(x+20,30,2,5,'brass',1.2); s.rect(x+8,10,10,12,'dark',.5)
    s.rect(70,4,44,42,'wood2',.5); glass(s,73,7,38,34,'brass',1.5,p=1.0,r=26); s.rect(73,7,13,34,'burg',2.0,True); s.rect(91,7,1,34,'wood2',1,True); s.rect(73,23,38,1,'wood2',1,True)
    s.rect(170,6,38,38,'wood2',.4); s.rect(172,8,34,34,'night',.5); s.rect(188,8,1,34,'wood2',.5)
    s.rect(116,34,12,24,'paper',.5); s.rect(116,34,12,1,'paper',1.3); s.poly((118,40,126,48),'dark',.6,ell=True)                                   # 廊下の洗濯機
    s.rect(0,58,220,7,'stock',.9); s.rect(0,58,220,1,'stock',1.9); s.rect(0,65,220,3,'dark',.2)
    for x in range(1,220,5): s.rect(x,28,1,30,'metal',.5)
    s.rect(0,26,220,2,'metal',1.1); s.rect(0,42,220,1,'metal',.5); s.rect(150,28,14,18,'navy',.8); s.rect(150,28,14,1,'navy',1.6)                  # 干した布団
    # 1階
    for x,dm in ((24,'navy'),(150,'teal')):
        s.rect(x,84,30,88,'wood2',.3); s.rect(x+2,86,26,86,dm,.5); s.rect(x+2,86,26,1,dm,1.6); s.rect(x+6,92,18,20,'dark',.5); s.rect(x+5,130,20,1,dm,-.2); s.rect(x+24,132,2,6,'brass',1.4); s.rect(x+9,118,10,4,'paper',.8); s.rect(x-2,170,34,2,'stock',1.4)
    s.rect(34,76,10,3,'metal',1.2); s.rect(35,79,8,6,'lamp',3.6,True); s.rect(36,85,6,1,'lamp',2.2,True)
    s.rect(68,92,54,36,'wood2',.5); s.rect(70,94,50,32,'dark',.7); s.rect(70,94,50,1,'dark',1.5)
    for x in range(72,120,5): s.rect(x,92,1,36,'metal',.9)
    s.rect(68,104,54,1,'metal',.9); s.rect(68,118,54,1,'metal',.9)
    s.rect(126,108,22,26,'metal',.35); s.rect(126,108,22,1,'metal',1.6)
    for j in range(3):
        for i in range(2): x=127+i*10; y=110+j*8; s.rect(x,y,9,7,'metal',.75); s.rect(x,y,9,1,'metal',1.5); s.rect(x+2,y+2,5,1,'dark',0); s.rect(x+3,y+4,4,2,'paper' if (i+j)%2 else 'cream',.7)
    s.wear(126,108,22,26,6,.2,'rust',only='metal')
    for x in (192,205): s.rect(x,138,11,34,'metal',.45); s.rect(x,138,2,34,'metal',1.4); s.rect(x+2,133,7,5,'metal',.2); s.rect(x+4,130,3,3,'brass',.9); s.rect(x,150,11,1,'metal',-.2); s.rect(x+2,160,7,6,'rust',.5)   # プロパン
    s.rect(60,96,3,76,'metal',.4); s.rect(59,130,5,2,'metal',1.0); pot(s,84,12,9,10,.5); pot(s,100,9,7,8,.5); s.rect(4,140,14,32,'metal',.4); s.rect(4,140,14,1,'metal',1.5); s.rect(6,144,10,8,'dark',.4)
    s.rect(0,150,220,22,'stock',.5); s.rect(0,150,220,1,'stock',1.3)
    for x in range(6,220,14): s.rect(x,151,1,21,'stock',0)
    for x,dm in ((24,'navy'),(150,'teal')): s.rect(x,150,30,22,'wood2',.3); s.rect(x+2,150,26,22,dm,.5); s.rect(x+6,154,18,14,dm,.9); s.rect(x-2,170,34,2,'stock',1.4)
    for x in (192,205): s.rect(x,150,11,22,'metal',.45); s.rect(x,150,2,22,'metal',1.4); s.rect(x+2,160,7,6,'rust',.5)
    s.rect(4,150,14,22,'metal',.4); pot(s,84,12,9,10,.5); pot(s,100,9,7,8,.5); s.rect(60,150,3,22,'metal',.4)
    s.wear(0,68,220,82,40,-.5,vert=True,only='wall2'); s.wear(0,68,220,82,22,-.4,only='wall2'); s.wear(0,0,220,26,12,-.5,vert=True,only='wall2')
    s.cone('w',39,98,58,1.7); s.pool('w',39,48,1.2,186,18); s.drip('w',39,7,34,.7); s.cone('w',92,24,34,.5); s.ripple(39,8,'lamp',2,177,198); s.ripple(39,22,'lamp',1,180,192)
POLES=(149,606,1184,1624)
def ground(s):
    """濡れた平らな道。縁石なし。置き物は描かない(筋と水たまりだけ)"""
    s.ox=0; s.k=1; s.rect(0,FL,W,H-FL,'stock',.5); s.rect(0,FL,W,1,'dark',.3); s.rect(0,FL+1,W,3,'stock',.75)
    for _ in range(360):
        y=rng.randint(FL+4,H); x=rng.randint(0,W); s.rect(x,y,rng.randint(6,30+(y-FL)),1,'stock',rng.choice([.95,1.2,.15]))
    pud=np.zeros((H,W),bool)
    for i in range(26):
        cx=i*W/26.+rng.randint(-20,20); cy=rng.choice([187,190,196,200,205,208]); rx=rng.randint(14,42); ry=2+rx//12
        pud|=(wd(cx)/rx)**2+((Y-cy)/ry)**2<1+.25*np.sin(X*np.pi/12+cy)
    pud&=Y>FL+8; s.m[pud]=START['night']; s.b[pud]=.4; s.rv[pud]=.55
    return pud
def front(s):
    """手前の電柱と電線。電線は輪をひと回りする。4本目の電柱に街灯"""
    s.ox=0; s.k=1; n=len(POLES)
    for i,px in enumerate(POLES):
        nx=POLES[(i+1)%n]+(W if i==n-1 else 0)
        for y0,y1,sag in ((9,9,24+i*3),(15,15,30-i*2),(25,25,14+i*2)):
            xs=np.arange(px,nx+1); t=(xs-px)/float(nx-px); ys=np.round(y0+(y1-y0)*t+sag*4*t*(1-t)).astype(int); g=(ys,xs%W); s.m[g]=START['black']; s.b[g]=.3; s.fix[g]=True
    for i,px in enumerate(POLES):
        s.ox=px-3; s.rect(0,0,6,FL,'stock',.9); s.rect(0,0,1,FL,'stock',1.9); s.rect(5,0,1,FL,'dark',.4); s.rect(-2,168,10,4,'stock',.7)
        s.rect(-11,7,28,3,'metal',.6); s.rect(-8,3,2,4,'paper',1); s.rect(12,3,2,4,'paper',1); s.rect(-5,24,16,2,'metal',.6)
        if i%2==0: s.rect(7,30,10,18,'metal',.5); s.rect(7,30,10,1,'metal',1.5); s.rect(9,48,1,10,'black',.4)
        for y in (64,118): s.rect(0,y,6,2,'metal',1.2)
        s.poly([(-2,84),(9,82),(10,106),(-1,108)],'paper',.8); s.rect(1,87,6,1,'dark',.5); s.rect(1,90,5,1,'dark',.5); s.rect(1,94,6,5,['neon','teal','rust','must'][i],1.2); s.rect(1,101,4,1,'dark',.5)
        s.rect(0,126,6,18,'must',.5)
        for y in range(127,144,5): s.poly([(0,y),(6,y+3),(6,y+5),(0,y+2)],'black',.6)
        s.wear(0,0,6,168,14,-.5,only='stock')
    s.ox=POLES[3]; s.line([0,50,-22,44],'metal',.8,2); s.rect(-30,43,10,3,'metal',1.2); s.rect(-29,46,8,2,'lamp',4,True)                      # 街灯
    s.down('w',-25,46,1.9); s.cone('w',-25,72,60,1.2); s.pool('w',-25,84,2.0); s.ripple(-25,12,'lamp',2,178,214)
def draw():
    s=T()
    shop_a(s,0); alley(s,150,58,40,84,'w'); laundry(s,186); zakkyo(s,400); vends(s,520); shop_b(s,612); bath(s,712); under(s,900)
    signback(s,1180); alley(s,1330,40,28,70,'c'); snack(s,1366); parking(s,1546); apart(s,1700); pud=ground(s); front(s)
    Lw,Lk,Lc,Lp=(s.L[c] for c in 'wkcp'); L=(Lw+Lk+Lc+Lp)*1.3+.38; L-=np.clip((30-Y)/30,0,1)*.3
    gr=(Y>=FL)&~pud&~s.fix&(s.m==START['stock']); top=np.maximum(np.maximum(Lw,Lk),np.maximum(Lc,Lp)); th=.75+D*.5       # 濡れた地面は灯りの色に染まる
    s.m[gr&(Lw>th)&(Lw>=top)]=START['floor']
    k=gr&(Lk>th)&(Lk>=top); s.m[k]=START['metal']; s.b[k]-=.9
    k=gr&(Lc>th)&(Lc>=top); s.m[k]=START['scarf']; s.b[k]-=1.0
    k=gr&(Lp>th)&(Lp>=top); s.m[k]=START['burg']; s.b[k]-=.6
    k=pud&(Lw>.55)&(Lw>=top); s.m[k]=START['floor']; s.b[k]=1.5; s.rv[k]=1
    k=pud&(Lk>.5)&(Lk>=top); s.m[k]=START['metal']; s.b[k]=.3; s.rv[k]=1
    k=pud&(Lc>.5)&(Lc>=top); s.m[k]=START['teal']; s.b[k]=.6; s.rv[k]=1
    k=pud&(Lp>.5)&(Lp>=top); s.m[k]=START['neon']; s.b[k]=.1; s.rv[k]=1
    edge=pud&~np.roll(pud,-1,0); s.b[edge]+=1.3
    wl=(Y<FL)&(s.m>0)&~s.far&~s.fix&(s.rv>.4)                                                    # 壁も、強い色の灯りのそばだけ染まる
    k=wl&(s.m==START['dark'])&(Lc>.55+D*.6)&(Lc>=top); s.m[k]=START['wall']; s.b[k]-=.5
    v=s.b+np.where(s.fix,0,L*s.rv); lv=np.clip(np.floor(v+D*np.where(s.fix,0,.62)),0,4).astype(int); m=np.where(s.m>0,s.m+lv,0)
    ok=np.isin((m-1)//5,[NAMES.index(n) for n in ('lamp','brass','neon','teal','rust','paper','cream','must')])
    src=np.where((m>0)&~s.far&(s.fix|(s.rv==0))&(lv>=3)&(Y<FL)&ok,m,0)                           # 光っているもの
    col=rng.rand(W); dash=(np.floor(Y/3+col[None]*9)%3>0)
    for y in range(FL+3,H):                                                                       # 濡れた面に映す(縦の破線にして、にじませる)。横は輪になる
        dd=y-FL; r=np.roll(src[FL-1-dd*2],int(round(1.5*np.sin(y*1.7)))); on=(r>0)&((col>.55+dd/90)&dash[y]&(dd<34)|pud[y]); l0=(r-1)%5
        m[y]=np.where(on,r-l0+np.maximum(l0-np.where(pud[y],1,2),1),m[y])
    for cx,w0,mat,l,y0,y1 in s.rip:                                                               # 高い所の灯りは、横に切れた縦長のにじみで
        y=y0
        while y<y1:
            f=(y-y0)/float(y1-y0); w=max(2,int(w0*(1-.5*f)*rng.uniform(.45,1))); x=int(cx-w/2+rng.randint(-1,2))
            if rng.rand()>.15+.35*f: m[y,np.arange(x,x+w)%W]=START[mat]+max(1,l-(f>.45))
            y+=int(rng.choice([2,2,3,4]))
    hole=np.argwhere(m[108:]==0); assert not len(hole), ('空の穴は y<108 だけ',hole[:5]+[108,0],len(hole))
    return s,L,m
def far():
    """遠景 480×110。左右が輪になる。空(雲の下が街あかりで明るい)、霞んだ高層、暗いビルの影、少しの窓、電線"""
    w,h=480,110; m=np.zeros((h,w),int); yy,xx=np.mgrid[0:h,0:w]; r=np.random.RandomState(8); Dq=BAY[yy%4,xx%4]; S=START
    def R(x,y,bw,bh,mat,l=0):
        if bw>0 and bh>0: m[max(0,y):max(0,y+bh),np.arange(x,x+bw)%w]=S[mat]+l
    def row(off,lo,hi):
        out=[]; i=off
        while i<off+w:
            bw=r.randint(lo,hi)
            if off+w-(i+bw)<lo: bw=off+w-i
            out.append((i,bw)); i+=bw
        return out
    Tq=2*np.pi/w; cl=.5*np.sin(Tq*2*xx+yy*.21+1)+.35*np.sin(Tq*5*xx-yy*.33)+.2*np.sin(Tq*9*xx+yy*.5)
    v=.7+np.clip(yy/70.,0,1)*1.9+cl*.5; m[:]=S['night']+np.clip(np.floor(v+Dq*.6+.5),0,3).astype(int)
    for i,bw in row(5,14,30):                                                                    # いちばん奥: 霞んだ高層
        if r.rand()<.35: continue
        top=r.randint(18,52); k=(yy>=top)&(np.abs((xx-(i+bw/2-.5)+w/2)%w-w/2)<bw/2); m[k]=S['night']+np.where(Dq[k]+.47<(yy[k]-top-10)/40.,2,1)
        if r.rand()<.4: R(i+2,top-3,bw-5,3,'night',1)
        if r.rand()<.3: R(i+bw//2,top-9,1,9,'night',1); R(i+bw//2,top-10,1,1,'rust',2)
        for wy in range(top+4,90,5):
            if r.rand()<.3:
                a=r.randint(0,max(1,bw-5)); n=r.randint(2,max(3,bw-a))
                for wx in range(i+1+a,min(i+bw-1,i+a+n),2): R(wx,wy,1,1,'lamp',0)
    for i,bw in row(-7,22,46):                                                                   # 中ほど: 窓のあるビル
        top=r.randint(46,74); R(i,top,bw,h,'navy',0); R(i,top,bw,1,'navy',1); sd=r.randint(3,6); R(i+bw-sd,top+1,sd,h,'black',1)
        if r.rand()<.5: R(i+3,top-3,bw//3,3,'navy',0)
        if r.rand()<.3: R(i+bw//2,top-8,1,8,'navy',0); R(i+bw//2-2,top-6,5,1,'navy',0)
        for wy in range(top+4,104,6):
            for wx in range(i+3,i+bw-sd-3,5):
                q=r.rand()
                if q<.16: R(wx,wy,2,3,['lamp','lamp','teal','lamp','neon'][r.randint(5)],r.randint(0,3))
                elif q<.3: R(wx,wy,2,3,'navy',1)
    for i,bw in row(11,40,80):                                                                   # 手前: 低い屋根の影
        top=r.randint(84,100); R(i,top,bw,h,'black',1); R(i,top,bw,1,'dark',2); kd=r.randint(4)
        if kd==0: R(i+6,top-9,9,7,'black',1); R(i+6,top-9,2,7,'dark',2); R(i+7,top-2,1,2,'black',1); R(i+13,top-2,1,2,'black',1)
        if kd==1: R(i+10,top-14,1,14,'black',1); R(i+7,top-13,7,1,'black',1); R(i+8,top-10,5,1,'black',1)
        if kd==2: R(i+bw-20,top-5,12,5,'black',1); R(i+bw-20,top-5,12,1,'dark',2); R(i+bw-16,top-3,3,2,'lamp',1)
    for px in (96,330):                                                                          # 電柱と電線
        R(px,58,2,h,'black',1); R(px-6,62,14,1,'black',1); R(px-4,68,10,1,'black',1)
    for (a,b),sag in (((96,330),10),((330,96+w),12)):
        for y0 in (62,68):
            xs=np.arange(a,b+1); t=(xs-a)/float(b-a); m[np.round(y0+sag*4*t*(1-t)).astype(int),xs%w]=S['black']+1
    return m
def props():
    """障害物と置き物。光は左上の手前から: 上の面=明るい、正面=中、右の側面=暗い。下の2行は路面に落ちる影"""
    S=START; out=[]
    def new(w,h): return np.zeros((h,w),int)
    def R(a,x,y,w,h,m,l): a[max(0,y):y+h,max(0,x):x+w]=S[m]+l
    def E(a,b,m,l): im=Image.new('1',a.shape[::-1]); ImageDraw.Draw(im).ellipse(b,fill=1); a[np.array(im)]=S[m]+l
    def Pg(a,p,m,l): im=Image.new('1',a.shape[::-1]); ImageDraw.Draw(im).polygon(p,fill=1); a[np.array(im)]=S[m]+l
    def Ln(a,p,m,l): im=Image.new('1',a.shape[::-1]); ImageDraw.Draw(im).line(p,fill=1); a[np.array(im)]=S[m]+l
    def sh(a,x0,x1,y):                                    # 右下へ落ちる影
        for x in range(x0,min(x1+3,a.shape[1])):
            if a[y,x]==0: a[y,x]=S['black']
        for x in range(x0+2,min(x1+5,a.shape[1])):
            if a[y+1,x]==0 and x%2==0: a[y+1,x]=S['black']
    def box3(a,x,y,w,h,d,m,lt=4,lf=2,ls=1):                # 箱: 正面 w×h(左上が x,y+d)、上の面と右の側面の奥行き d
        for i in range(d): R(a,x+d-i,y+i,w,1,m,lt if i<d-1 else lt-1); R(a,x+w+d-1-i,y+i+1,1,h,m,ls if i<d-1 else ls)
        R(a,x,y+d,w,h,m,lf)
    def add(n,a,oy,top=0): out.append((n,a,oy,top))
    # コーン
    a=new(14,16); R(a,0,12,13,1,'rust',3); R(a,0,13,13,1,'rust',1); R(a,11,12,2,1,'rust',1)
    for y in range(0,12):
        hw=.8+y*3.6/11; x0=int(round(6-hw)); x1=int(round(6+hw)); band=y in (4,5,8)
        for x in range(x0,x1+1): f=(x-x0)/max(1.,x1-x0); a[y,x]=(S['paper']+(4 if f<.4 else 3 if f<.75 else 1)) if band else (S['rust']+(4 if f<.2 else 3 if f<.55 else 2 if f<.8 else 1))
    sh(a,1,12,14); add('cone',a,14)
    # ゴミ袋の山
    a=new(27,16)
    def bag(x0,y0,x1,y1,m):
        E(a,(x0,y0,x1,y1),m,1); E(a,(x0,y0,x1-2,y1-2),m,2); E(a,(x0+1,y0+1,x0+(x1-x0)*.6,y0+(y1-y0)*.6),m,3); a[y0+2,x0+3:x0+5]=S[m]+4; cx=(x0+x1)//2; R(a,cx-1,y0-1,3,2,m,3); a[y0-2,cx+1]=S[m]+2; Ln(a,(x0+3,y1-4,cx,y1-2),m,1)
    bag(13,5,25,13,'navy'); bag(0,4,13,13,'paper'); bag(7,2,18,10,'paper'); R(a,1,13,24,1,'paper',0); sh(a,1,25,14); add('bags',a,14)
    # ビールケース
    a=new(19,15); box3(a,0,0,15,10,3,'must',4,2,1); R(a,2,1,13,1,'dark',1); R(a,3,0,13,1,'must',4)
    for x in range(3,15,3): a[1,x]=S['plant']+3; a[1,x+1]=S['brass']+3
    R(a,0,3,15,1,'must',3); R(a,0,12,15,1,'must',1); R(a,4,6,7,2,'dark',0); R(a,0,3,1,10,'must',3); R(a,7,9,1,3,'must',1); R(a,1,9,13,1,'must',1); a[5:8,16]=S['must']+0
    sh(a,0,17,13); add('crate',a,13)
    # 水たまり
    a=new(34,3); R(a,6,0,22,1,'dark',1); R(a,1,1,32,1,'night',2); R(a,0,1,2,1,'night',1); R(a,4,2,26,1,'night',1); R(a,8,1,9,1,'metal',3); R(a,20,1,4,1,'paper',3); R(a,12,0,6,1,'night',3); R(a,10,2,12,1,'night',2); add('puddle',a,2)
    # 倒れた立て看板
    a=new(25,14); Pg(a,[(6,3),(23,3),(19,9),(1,9)],'wood2',3); Pg(a,[(8,4),(21,4),(18,8),(4,8)],'black',3); Ln(a,(6,3,23,3),'wood2',4)
    Ln(a,(9,5,16,5),'cream',3); Ln(a,(8,7,13,7),'cream',2); Ln(a,(15,7,17,7),'neon',3); R(a,1,10,19,1,'wood2',2); R(a,1,11,19,1,'wood2',1); Ln(a,(20,10,23,4),'wood2',1); Ln(a,(20,11,24,4),'wood2',0)
    Ln(a,(3,2,7,0),'wood2',3); Ln(a,(7,0,9,2),'wood2',2); a[10,6]=S['metal']+3; a[10,14]=S['metal']+3; sh(a,1,22,12); add('sign',a,12)
    # 黒猫(左向きに座る)
    cat=["..e..e......","..de.de.....",".eddddc.....",".dYdYdc.....",".edddcb.....","..edccc.....","..eddccc....",".edddcccb...",".eddccccb...",".edddcccb.b.",".eddcdccbbc.",".dc.dcccbc.."]
    a=new(12,14); lv=dict(a=0,b=1,c=2,d=4,e=9)
    for y,rw in enumerate(cat):
        for x,ch in enumerate(rw):
            if ch=='Y': a[y,x]=S['lamp']+4
            elif ch=='e': a[y,x]=S['hairK']+4
            elif ch!='.': a[y,x]=S['cat']+lv[ch]
    sh(a,1,9,12); add('cat',a,12)
    # 手すり(乗れる)
    a=new(96,14); R(a,1,0,94,1,'metal',4); R(a,0,1,96,1,'metal',3); R(a,1,2,94,1,'metal',1); a[1,0]=S['metal']+2; a[1,95]=S['metal']+1
    for x in (7,86): R(a,x,3,1,9,'metal',3); R(a,x+1,3,1,9,'metal',2); R(a,x+2,3,1,9,'metal',1); R(a,x-3,10,9,1,'metal',3); R(a,x-3,11,9,1,'metal',1); a[3,x:x+3]=S['metal']+0
    sh(a,4,10,12); sh(a,83,89,12); a[12,14:82:3]=S['black']; add('rail',a,12,12)
    # 縁石・花壇のふち(乗れる)
    a=new(128,12); box3(a,0,0,125,7,3,'ash',4,2,1); R(a,0,3,125,1,'metal',4); R(a,0,9,125,1,'ash',1)
    for x in range(31,125,32): R(a,x,4,1,6,'ash',1); a[0:3,x+2]=S['ash']+3
    for x in (9,40,70,71,103): a[8,x]=S['plant']+2; a[9,x]=S['plant']+1
    R(a,3,1,121,1,'ash',4); R(a,2,2,123,1,'ash',3); sh(a,0,126,10); add('curb',a,10,10)
    # 長椅子(乗れる)
    a=new(64,13); box3(a,0,0,61,2,3,'wood',4,2,1); R(a,2,1,60,1,'wood',3); R(a,0,3,61,1,'wood',3)
    for x in (6,53): R(a,x+3,4,2,5,'metal',0); R(a,x,5,2,6,'metal',3); R(a,x+2,5,1,6,'metal',1); R(a,x-2,10,7,1,'metal',2)
    R(a,8,7,46,1,'metal',1); sh(a,3,58,11); add('bench',a,11,11)
    # レコード(拾う物)
    for n,lab in (('record','rust'),('record2','teal')):
        a=new(11,11); E(a,(0,0,10,10),'black',2); yy,xx=np.mgrid[0:11,0:11]; d=np.hypot(xx-5,yy-5); an=np.arctan2(yy-5,xx-5)
        a[(d>4.4)&(a>0)]=S['hairK']+4; a[(d>4.4)&(a>0)&(xx+yy<9)]=S['metal']+3; a[(d<=4.4)&(d>2.4)&((np.abs(an+2.3)<.45)|(np.abs(an-.85)<.45))]=S['metal']+2; a[(np.abs(d-3.3)<.45)&(a==S['black']+2)]=S['black']+4
        a[d<=1.9]=S[lab]+3; a[(d<=1.9)&(xx+yy<10)]=S[lab]+4; a[5,5]=S['paper']+4; add(n,a,11)
    # 1枚にまとめる
    sheet=np.zeros((64,256),int); meta={}; x=y=rh=0
    for n,a,oy,top in out:
        h,w=a.shape
        if x+w>256: x=0; y+=rh+2; rh=0
        sheet[y:y+h,x:x+w]=a; meta[n]=dict(x=x,y=y,w=w,h=h,oy=oy,top=top); x+=w+2; rh=max(rh,h)
    return sheet[:y+rh],meta
# ---- 確認用 ----
A=os.path.join(HERE,'..','assets')
def skater(fr=12):
    try:
        k=np.array(Image.open(A+'/skater.png')).astype(int); f=k[(fr//8)*112:(fr//8+1)*112,(fr%8)*96:(fr%8+1)*96].copy()
        for a,b in (('c_top','must'),('c_in','tee'),('c_bot','denim'),('c_shoe','cream')): q=(f>=START[a])&(f<START[a]+5); f[q]+=START[b]-START[a]
        return f
    except Exception: return None
def stamp(dst,src,x,y):
    h,w=src.shape; x0,y0=max(0,x),max(0,y); x1,y1=min(dst.shape[1],x+w),min(dst.shape[0],y+h)
    if x1>x0 and y1>y0: v=dst[y0:y1,x0:x1]; q=src[y0-y:y1-y,x0-x:x1-x]; v[q>0]=q[q>0]
def compose(m,f): o=m.copy(); bg=np.tile(f,(1,W//f.shape[1])); z=o[:110]; z[z==0]=bg[z==0]; return o
def lineup(m,pr,meta,x0=186,n=760,gy=200):
    """props を地面(足もと y=gy)に並べ、主人公を横に立てる"""
    o=np.concatenate([m,m],1)[:,x0:x0+n].copy(); x=8; f=skater()
    for i,(nm,q) in enumerate(meta.items()):
        if i in (3,7) and f is not None: stamp(o,f,x-48+30,gy-104); x+=62
        yy=gy-q['oy']-(22 if nm.startswith('record') else 0); stamp(o,pr[q['y']:q['y']+q['h'],q['x']:q['x']+q['w']],x,yy); x+=q['w']+8
    return o
if __name__=='__main__':
    cmd=sys.argv[1] if len(sys.argv)>1 else 'save'
    s,L,m=draw(); f=far(); pr,meta=props()
    if cmd=='save':
        save(m,A+'/town.png'); save(f,A+'/far.png'); save(pr,A+'/props.png'); json.dump(meta,open(A+'/props.json','w'),separators=(',',':')); print('saved',m.shape,f.shape,pr.shape)
    elif cmd=='view':
        full=compose(m,f); a=view(np.concatenate([full,full],1),1); b=view(lineup(full,pr,meta),3); c=view(np.pad(pr,2),4,(60,60,70))
        im=Image.new('RGB',(a.width,a.height+b.height+8),(20,20,24)); im.paste(a,(0,0)); im.paste(b,(0,a.height+8)); im.paste(c,(b.width+16,a.height+8)); im.save(sys.argv[2])
    elif cmd=='crop':
        x0,x1=int(sys.argv[3]),int(sys.argv[4]); full=np.concatenate([compose(m,f)]*2,1)
        if len(sys.argv)>5:
            sk=skater()
            for x in range(x0+50,x1,int(sys.argv[5])): stamp(full,sk,x-48,200-104)
        view(full[:,x0:x1],3).save(sys.argv[2])
