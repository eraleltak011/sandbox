"""通りの絵を「部品で描く・面を段で割る」ための道具。street.py の S3 が使う。
shop と home の道具だけに頼る(street は import しない)。
・Form: 焼いたあとに足す段 s.f(整数)と、落ち影 s.sh(重ねても1段だけ沈む)。bake3 は全面の網をやめ、灯りの段の境目だけ細い市松にする。
・部品: box(箱) cyl(筒) pipe(管) plant(葉) pot(鉢) aircon(室外機) meter(メーター) drips(雨だれ) blots(しみ) tufts(雑草) bars(文字のかわりの線)"""
from shop import *
from home_depth import _mask, shift
from home_form import minf, grow, CK
__all__=['R','P','E','sweep','Form','box','cyl','pipe','plant','pot','aircon','meter','drips','blots','tufts','bars','crack','CK','minf','grow','shift']
def R(x0,y0,x1,y1): return (X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
def P(pts): return _mask(pts)
def E(b): return _mask(b,True)
def sweep(k,dx,dy):
    n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
    for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
    return o
SOFT=('wall','wall2','wood','wood2','stock','floor','dark','metal')
class Form:
    def form_init(s): s.f=np.zeros((H,W),int); s.sh=np.zeros((H,W),bool)
    def M(s,*names): return np.isin(s.m,[START[n] for n in names])
    def D(s,k,d,only=None):
        if only: k=k&s.M(*only)
        s.f[k]+=d
    def F(s,x,y,w,h,d): s.f[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]+=d
    def shadow(s,k,dx,dy,only=None,clip=None):
        """k の形を (dx,dy) へ引きずった落ち影。今ある絵の上にだけ落ちる(あとから描いた物には落ちない)"""
        q=sweep(k,dx,dy)&~k
        if only: q&=s.M(*only)
        if clip is not None: q&=clip
        s.sh|=q
    def bake3(s,L):
        nf=~s.fix; v=s.b+np.where(nf,L*s.rv,0); lv=np.floor(v)
        lo=np.floor(s.b+np.where(nf,minf(L,1)*s.rv,0)); band=nf&(lo<lv)&CK&np.isin(s.m,[START[n] for n in SOFT]); lv[band]=lo[band]
        lv=np.clip(lv,0,4)+s.f-(s.sh&nf)
        return s.m+np.clip(lv,0,4).astype(int)
def box(s,x,y,w,h,m,b,fix=False,t=1,l=0,r=-1,d=-1):
    """箱の正面。上のかどが光り、右と下のかどが沈む"""
    s.rect(x,y,w,h,m,b,fix)
    if t: s.F(x,y,w,1,t)
    if l: s.F(x,y+1,1,h-1,l)
    if r: s.F(x+w-1,y+1,1,h-1,r)
    if d: s.F(x,y+h-1,w-1,1,d)
def cyl(s,x,y,w,h,m,b,fix=False,right=False):
    """縦の筒。光の側に細い帯、反対側 1/3 が影"""
    s.rect(x,y,w,h,m,b,fix); a=max(1,w//4); c=max(1,w//3); o=1 if w>=6 else 0
    if right: s.F(x+w-a-o,y,a,h,1); s.F(x,y,c,h,-1)
    else: s.F(x+o,y,a,h,1); s.F(x+w-c,y,c,h,-1)
def pipe(s,x,y,h,m='metal',b=.8,w=2,br=()):
    """壁を下りる管。br=留め金の高さ"""
    s.rect(x,y,w,h,m,b)
    if w>=2: s.F(x+w-1,y,1,h,-1)
    for yy in br: s.rect(x-1,yy,w+2,2,m,b); s.F(x-1,yy,w+2,1,1)
def plant(s,cx,by,L0,n=6,b=.8,spread=.42,seed=0,m='plant'):
    """鉢から出る葉。外の葉は暗く、まんなかの葉が1段明るい"""
    r=np.random.RandomState(seed); A=sorted(range(n),key=lambda a:-abs(a-(n-1)/2.))
    for a in A:
        t=-1.57+(a-(n-1)/2.)*spread; L=L0+r.randint(0,6); x1=cx+np.cos(t)*L; y1=by+np.sin(t)*L
        pts=[(cx-1,by),(x1-2,y1+3),(x1,y1),(x1+2,y1+4),(cx+1,by)]; s.poly(pts,m,b)
        q=abs(a-(n-1)/2.)/max(1,(n-1)/2.); s.D(_mask(pts),1 if q<.35 else (0 if q<.8 else -1))
def pot(s,px,pw,ph,m='rust',b=.9,by=None):
    by=FL if by is None else by
    s.poly([(px,by-ph),(px+pw,by-ph),(px+pw-2,by-1),(px+2,by-1)],m,b); s.rect(px,by-ph,pw+1,2,m,b); s.F(px,by-ph,pw+1,1,1); s.F(px+pw-2,by-ph+2,2,ph-2,-1)
def aircon(s,x,y,w=20,h=15,m='metal',b=.8,fan_left=True):
    """室外機: 箱、丸い吹き出し口と羽根、よろい板、脚"""
    box(s,x,y,w,h,m,b); d=h-4; fx=x+2 if fan_left else x+w-2-d; cx=fx+d/2.; cy=y+2+d/2.
    s.poly((fx,y+2,fx+d,y+2+d),'dark',b-.2,ell=True)
    s.put(np.abs(np.hypot(X-cx,Y-cy)-d/2.)<.6,m,b,False); s.put(np.abs(np.hypot(X-cx,Y-cy)-d/4.)<.5,m,b-.4,False)
    s.rect(int(cx)-1,int(cy)-1,2,2,m,b+.2); s.F(int(cx)-1,int(cy)-1,1,1,1)
    lx=x+d+4 if fan_left else x+2
    for yy in range(y+3,y+h-2,2): s.rect(lx,yy,w-d-6,1,'dark',b-.2)
    s.rect(x+1,y+h,3,2,'dark',.4); s.rect(x+w-4,y+h,3,2,'dark',.4)
def meter(s,x,y,m='metal',b=.9):
    """電気のメーター(10×13)。ガラスの窓に白い文字盤と赤い印、下に端子のふた"""
    box(s,x,y,10,13,m,b); s.rect(x+2,y+2,6,6,'dark',b-.3); s.rect(x+3,y+3,4,2,'paper',b-.2); s.rect(x+3,y+6,2,1,'rust',b+.3); s.F(x+2,y+2,6,1,-1)
    s.F(x+1,y+9,8,1,-1); s.rect(x+4,y+13,2,3,m,b-.3)
def drips(s,x0,x1,y,n,seed,lmin=6,lmax=22,only=None,d=-1):
    """雨だれ。上が2ドット幅、下は1ドットに細る"""
    r=np.random.RandomState(seed)
    for _ in range(n):
        x=r.randint(x0,x1); L=r.randint(lmin,lmax); k=R(x,y,x+2,y+L//2)|R(x+r.randint(0,2),y,x+1,y+L); k=R(x,y,x+2,y+L//2)|R(x,y+L//2,x+1,y+L)
        s.D(k,d,only)
def blots(s,x,y,w,h,n,seed,d=-1,only=None,big=6):
    """しみ・はがれ。2〜6ドットの塊(かどを1つ欠く)"""
    r=np.random.RandomState(seed)
    for _ in range(n):
        px=x+r.randint(w); py=y+r.randint(h); cw=r.randint(2,big); ch=r.randint(1,4); k=R(px,py,min(px+cw,x+w),min(py+ch,y+h))
        if cw>2 and ch>1: k[py,px]=False; k[min(py+ch,H)-1,min(px+cw,W)-1]=False
        s.D(k,d,only)
def tufts(s,x0,x1,by,n,seed,b=.8):
    """地ぎわの雑草。3〜5ドットの葉が2〜3枚"""
    r=np.random.RandomState(seed)
    for _ in range(n):
        x=r.randint(x0,x1); h=r.randint(3,7)
        s.rect(x,by-h,1,h,'plant',b); s.rect(x+1,by-h+2,1,h-2,'plant',b); s.F(x+1,by-h+2,1,1,1)
        if r.rand()<.6: s.rect(x-1,by-h+3,1,2,'plant',b); s.rect(x+2,by-2,2,1,'plant',b)
def bars(s,x,y,ws,m,b,fix=False,dy=3):
    """文字のかわりの短い線の列"""
    for i,w in enumerate(ws): s.rect(x,y+i*dy,w,1,m,b,fix)
def crack(s,x,y,n,seed,d=-1,only=None):
    """ひび。右下へ階段状に下りる"""
    r=np.random.RandomState(seed)
    for _ in range(n):
        L=r.randint(2,5); s.D(R(x,y,x+1,y+L),d,only); y+=L; x+=r.choice([-1,1,1])
