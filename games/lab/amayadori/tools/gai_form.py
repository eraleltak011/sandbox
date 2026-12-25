"""繁華街の通り(gai)の道具。自宅(home_form.py)と同じ考え方を通りに持ってくる。
G = St に「焼いたあとに足す段 f」「なめらかな自前の明るみ sm」を足したもの。全面の網かけはやめ、灯りの段の境目だけ細い市松にする。
R/P/E = 矩形・多角形・だ円のマスク、sweep = 影を光源と反対へのばす、D = 段を足す。"""
from street import *
CK=((X+Y)%2==0)
def R(x0,y0,x1,y1): return (X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
def _mask(pts,ell=False):
    im=Image.new('1',(W,H)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if ell else d.polygon(pts,fill=1)); return np.array(im)
def P(pts): return _mask(pts)
def E(box): return _mask(box,True)
def shift(k,dx,dy):
    o=np.zeros_like(k); h,w=k.shape
    ys=slice(max(0,dy),min(h,h+dy)); yd=slice(max(0,-dy),min(h,h-dy)); xs=slice(max(0,dx),min(w,w+dx)); xd=slice(max(0,-dx),min(w,w-dx))
    o[ys,xs]=k[yd,xd]; return o
def sweep(k,dx,dy):
    n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
    for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
    return o
def minf(a,r=2):
    o=a.copy()
    for d in range(1,r+1):
        o[:, d:]=np.minimum(o[:, d:],a[:, :-d]); o[:, :-d]=np.minimum(o[:, :-d],a[:, d:])
    a2=o.copy()
    for d in range(1,r+1):
        o[d:]=np.minimum(o[d:],a2[:-d]); o[:-d]=np.minimum(o[:-d],a2[d:])
    return o
def grow(k,r=1): return ~minf(~k,r)
class G(St):
    def __init__(s):
        St.__init__(s); s.f=np.zeros((H,W),int); s.sm=np.zeros((H,W)); s.lo=np.zeros((H,W),int); s.bias=.12
    def put(s,k,m,b,fix): St.put(s,k,m,b,fix); s.f[k]=0; s.sm[k]=0
    def M(s,*names): return np.isin(s.m,[START[n] for n in names])&~s.fix
    def D(s,k,d,only=None):
        k=k&~s.fix
        if only: k=k&s.M(*only)
        s.f[k]+=d
    def hl(s,x,y,w,m,b,fix=False): s.rect(x,y,w,1,m,b,fix)
    def vl(s,x,y,h,m,b,fix=False): s.rect(x,y,1,h,m,b,fix)
    def px(s,x,y,m,b,fix=False): s.rect(x,y,1,1,m,b,fix)
    def box3(s,x,y,w,h,m,b,top=1.0,side=-.8,fix=False):
        """箱: 上のふち明るく、右のふち暗く、下に1段の暗がり"""
        s.rect(x,y,w,h,m,b,fix); s.rect(x,y,w,1,m,b+top,fix); s.rect(x+w-1,y+1,1,h-1,m,b+side,fix); s.rect(x,y+h-1,w,1,m,b+side,fix)
    def grad(s,k,v):
        """自前の明るみ(窓の中など)。段の境目は細い市松になる"""
        s.sm[k]=v[k] if hasattr(v,'shape') else v
    def bake(s,L):
        nf=~s.fix; Lw=minf(L,2); Lf=minf(L,1); Lm=np.where(Y>=FL,Lf,Lw)
        sm0=np.where(s.sm!=0,s.sm,9); smm=np.where(s.sm!=0,minf(sm0,1),0)
        bb=s.b+nf*s.bias*(s.rv>0)
        lv=np.floor(bb+nf*(L*s.rv+s.sm)); lo=np.floor(bb+nf*(Lm*s.rv+smm))
        same=np.ones((H,W),bool)
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): same&=shift(s.m,dx,dy)==s.m
        band=nf&same&(lo<lv)&CK; lv[band]=lo[band]
        lv2=np.clip(lv+np.where(nf,s.f,0),0,4); lv2=np.where(s.f<0,np.maximum(lv2,np.minimum(lv,s.lo)),lv2)
        return (s.m+lv2).astype(int)
def halo(s,k,mat,R_=5,p=1.0):
    """ネオンのにじみ。壁を、近い所は1段明るいネオンの色、その外は暗いネオンの色に。外の境目だけ市松"""
    d=np.full((H,W),99); c=k.copy()
    for i in range(1,R_+1): n=grow(c); d[n&~c]=i; c=n
    ok=(s.z==2)&~s.fix&(d<=R_)&(Y<FL); r1=max(1,int(round(R_*.4*p))); r2=max(r1+1,int(round(R_*.8*p)))
    a=ok&((d<=r2)|((d<=r2+1)&CK)); s.m[a]=START[mat]; s.b[a]=0; s.fix[a]=True; s.f[a]=0
    s.b[a&((d<=r1)|((d==r1+1)&CK&(r2>r1+1)))]=1

# ── 部品
def vary(n,seed,vals=(-.35,0,0,.3)):
    r=np.random.RandomState(seed); return [vals[r.randint(len(vals))] for _ in range(n)]
def boards_v(s,x,y,w,h,m,b,pw=7,seed=1,gap=-.9):
    """縦の板張り。板ごとに明るさがすこし違い、合わせ目は暗い溝、左のふちに細い光"""
    r=np.random.RandomState(seed); i=x; j=0
    while i<x+w:
        d=min(pw+r.randint(-1,2),x+w-i); o=(-1,-.35,0,0,0,.3,.3,1)[r.randint(8)]; s.rect(i,y,d,h,m,b+o); s.rect(i+d-1,y,1,h,m,b+gap-.3)
        if d>3 and r.rand()<.3: yy=y+r.randint(4,max(5,h-8)); s.rect(i+1,yy,d-3,r.randint(2,5),m,b+o-1)          # 節・しみ(塊)
        if d>4 and r.rand()<.2: yy=y+r.randint(2,max(3,h-14)); s.rect(i+1,yy,1,r.randint(6,13),m,b+o+1)        # 木目の光
        i+=d; j+=1
def boards_h(s,x,y,w,h,m,b,ph=7,seed=1):
    """下見板(横)。板の下に重なりの影、上に細い光"""
    r=np.random.RandomState(seed)
    for j,yy in enumerate(range(y,y+h,ph)):
        o=(-.3,0,0,.25)[r.randint(4)]; hh=min(ph,y+h-yy); s.rect(x,yy,w,hh,m,b+o); s.rect(x,yy,w,1,m,b+o+1); s.rect(x,yy+hh-1,w,1,m,b-1.1)
        for _ in range(max(1,w//60)):
            if r.rand()<.6: xx=x+r.randint(w-12); s.rect(xx,yy+1,r.randint(8,22),hh-2,m,b+o-1)
        xx=x+r.randint(10,max(11,w-10)); s.rect(xx,yy+1,1,hh-2,m,b-.7)                                           # 板の継ぎ目
def kawara(s,x0,x1,y0,y1,b=1.0,pitch=8,m='dark'):
    """瓦(正面)。うろこのように半分ずつずれて重なる。下のふちが影、濡れた所だけ左上に細い光。軒先は丸い瓦当"""
    r=np.random.RandomState(x0+y0); s.rect(x0,y0,x1-x0,y1-y0,m,b)
    for j,y in enumerate(range(y0,y1-3,4)):
        for x in range(x0-(j%2)*(pitch//2),x1,pitch):
            xa=max(x0,x); xb=min(x1,x+pitch); o=(-1,0,0,0,0)[r.randint(5)]
            if xb<=xa: continue
            s.rect(xa,y,xb-xa,4,m,b+o); s.rect(xa,y+3,xb-xa,1,m,b-1.2); s.rect(xb-1,y,1,4,m,b-1.2)
            if r.rand()<.4 and xb-xa>4: s.rect(xa,y,3,1,m,b+1.1)
    for x in range(x0+1,x1-3,pitch): s.rect(x,y1-3,pitch-2,3,m,b+.5); s.rect(x,y1-3,pitch-2,1,m,b+1.4); s.rect(x+pitch-3,y1-2,1,2,m,b-.6); s.rect(x+2,y1-2,2,1,m,b-.6)
def pipe(s,x,y0,y1,w=3,m='metal',b=.5,every=26,off=8):
    """縦の管。左に光、右に影、支えの金具"""
    s.rect(x,y0,w,y1-y0,m,b); s.rect(x,y0,1,y1-y0,m,b+.9); s.rect(x+w-1,y0,1,y1-y0,m,b-.6)
    for y in range(y0+off,y1-2,every): s.rect(x-1,y,w+2,2,m,b+.5); s.rect(x-1,y+2,w+2,1,m,b-.9)
def ac2(s,x,y,b=.6,w=22,h=15):
    """室外機: 天板、ファンの丸い網、右の通風口、脚、配管"""
    s.rect(x,y,w,h,'metal',b); s.rect(x,y,w,2,'metal',b+1.0); s.rect(x,y+2,w,1,'metal',b-.5); s.rect(x+w-1,y+2,1,h-2,'metal',b-.7); s.rect(x,y+h-1,w,1,'metal',b-.8)
    s.poly((x+2,y+4,x+12,y+14),'dark',.6,ell=True); s.poly((x+3,y+5,x+11,y+13),'black',1.4,ell=True)
    for d in (-3,0,3): s.rect(x+3,y+9+d,9,1,'metal',b-.2)
    s.rect(x+7,y+5,1,9,'metal',b-.2); s.rect(x+6,y+8,3,3,'metal',b+.7)
    for yy in range(y+5,y+h-2,2): s.rect(x+15,yy,5,1,'dark',.3)
    s.rect(x+1,y+h,3,2,'dark',.2); s.rect(x+w-4,y+h,3,2,'dark',.2)
    s.rect(x+15,y+3,2,1,'rust',1.0); s.rect(x+1,y+h-3,3,2,'rust',.5)
def lantern2(s,cx,y,w,h,lit=True):
    """赤提灯: 上下の黒い輪と金の口、横の骨、まん中の明るみを3段で"""
    x0=cx-w//2; k=E((x0,y,x0+w,y+h)); 
    if w<9: k|=R(x0+1,y+1,x0+w,y+h)&E((x0-1,y-1,x0+w+1,y+h+1))
    if lit:
        s.put(k,'rust',3,True)
        dd=np.hypot((X-(cx-w*.08))/(w*.5),(Y-(y+h*.45))/(h*.5)); s.put(k&(dd<.62),'rust',4,True); s.put(k&(dd<.3)&(w>=9),'lamp',3,True)
        s.put(k&(X-x0>w*.78-(np.abs(Y-(y+h/2.))/h)*2),'rust',2,True); s.put(k&(Y>y+h*.8),'rust',2,True)
        for yy in range(y+3,y+h-2,3): kk=k&(Y==yy); s.b[kk]-=1                        # 骨
    else:
        s.put(k,'rust',.4,False); s.put(k&(X<cx-w//4),'rust',1.0,False)
        for yy in range(y+3,y+h-2,3): kk=k&(Y==yy); s.b[kk]-=.6
    q=max(2,w//4); s.rect(cx-q,y-1,2*q+1,2,'black',1.4,True); s.rect(cx-q,y+h-1,2*q+1,2,'black',1.4,True); s.rect(cx-q,y-1,2*q+1,1,'brass',2 if w>=9 else 1,True); s.rect(cx,y-4,1,3,'black',.8,True)
    if w>=9: s.rect(cx-1,y+h+1,3,2,'brass',1,True); s.rect(cx,y+h+3,1,3,'rust',2,True)                           # 下の房
def crate(s,x,y,m,b=.9,w=20,h=11):
    """ビールケース: ふち、仕切り、持ち手の穴"""
    s.rect(x,y,w,h,m,b); s.rect(x,y,w,1,m,b+1.1); s.rect(x,y+h-1,w,1,m,b-.8); s.rect(x+w-1,y+1,1,h-1,m,b-.6)
    for xx in (x+1,x+w//2+1): s.rect(xx,y+2,w//2-3,h-4,'dark',.3); s.rect(xx,y+2,w//2-3,1,'black',.3)
    for xx in (x+4,x+7,x+w//2+4,x+w//2+7): s.rect(xx,y+2,1,h-4,m,b-.2)
    s.rect(x+1,y+5,w-2,1,m,b+.3); s.rect(x+w//2-2,y+1,4,2,'black',.5)
def stones(s,x,y,w,h,m,b,dx=22,seed=3):
    """腰の石: 目地と、石ごとの差"""
    r=np.random.RandomState(seed); i=x
    while i<x+w:
        d=min(dx+r.randint(-4,5),x+w-i); o=(-1,0,0,.25,1)[r.randint(5)]; s.rect(i,y,d,h,m,b+o); s.rect(i,y,d,1,m,b+o+.8); s.rect(i+d-1,y,1,h,m,b-.6); i+=d
def tiles2(s,x,y,w,h,m,b,dy=6,dx=12,seed=5,p=.16,brick=True,groove=-.5,up=True):
    """タイル/れんが。目地と、何枚かだけ色のちがう板(塊で)"""
    r=np.random.RandomState(seed); s.rect(x,y,w,h,m,b)
    for j,yy in enumerate(range(y,y+h,dy)):
        o=(j%2)*(dx//2) if brick else 0
        for xx in range(x-o,x+w,dx):
            if r.rand()<p:
                x0=max(x,xx); x1=min(x+w,xx+dx*(2 if r.rand()<.3 else 1)); s.rect(x0,yy,x1-x0,min(dy,y+h-yy),m,b+(-1 if (r.rand()<.6 or not up) else 1))
        s.rect(x,yy,w,1,m,b+groove)
        for xx in range(x-o,x+w,dx):
            if xx>=x: s.rect(xx,yy,1,min(dy,y+h-yy),m,b+groove)
def shutter(s,x,y,w,h,b=.4,m='metal',ph=3):
    """シャッター: 上の巻き箱、よろいの段(上が光り下が影)、すその座板と鍵、へこみ"""
    s.rect(x,y,w,h,m,b); s.rect(x,y,w,6,m,b+.5); s.rect(x,y,w,1,m,b+1.3); s.rect(x,y+5,w,1,'dark',.2)
    for yy in range(y+7,y+h-4,ph): s.rect(x,yy,w,1,m,b+.45); s.rect(x,yy+ph-1,w,1,m,b-.6)
    s.rect(x,y+h-4,w,4,m,b+.3); s.rect(x,y+h-4,w,1,m,b+1.1); s.rect(x+w//2-2,y+h-3,4,2,'dark',.3); s.rect(x,y+6,1,h-6,'dark',.3); s.rect(x+w-1,y+6,1,h-6,'dark',.3)
def noren(s,x,y,w,h,m,b,i=0):
    """のれん1枚: 左に光、右に影、ななめのたるみ、すその折り"""
    s.rect(x,y,w,h,m,b); s.rect(x,y,3,h,m,b+.5); s.rect(x+w-4,y+2,3,h-2,m,b-.5); s.rect(x+w-1,y,1,h,m,b-1.2); s.rect(x,y,w,2,m,b-.7)
    s.poly([(x+3,y+h-9+i%2*2),(x+w-4,y+h-5),(x+w-4,y+h-2),(x+3,y+h-5+i%2*2)],m,b-.45); s.rect(x,y+h-1,w,1,m,b-.9); s.rect(x+1,y+h-2,w-3,1,m,b+.4)
