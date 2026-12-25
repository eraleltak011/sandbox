"""クラブの背景の道具。自宅(home_form)と同じ考え: 網で面をぼかさず、段で割る。
C3 = 段の層 f をもつ Scene。焼くときは網をかけず、灯りの段の境目だけ細い市松(1ドット)。
keep = 前景の絵(バー、ブース)を、前と同じ形のまま描き直すための囲い。"""
from shop import *
from home_depth import _mask, shift
from home_form import minf, grow
CW=640
CK=((X+Y)%2==0)
SOFT=('dark','black','stock','burg')                    # 段の境目に細い市松を入れてよい地(壁、腰、床、幕)
def R(x0,y0,x1,y1): return (X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
def P(pts): return _mask(pts)
def E(box): return _mask(box,True)
def sweep(k,dx,dy):
    """形 k を (dx,dy) へ引きずった跡(落ち影の形)"""
    n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
    for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
    return o
def rrect(x0,y0,x1,y1):
    """矩形の外への距離(中は0)"""
    return np.hypot(np.maximum(np.maximum(x0-X,X-x1),0),np.maximum(np.maximum(y0-Y,Y-y1),0))
class C3(Scene):
    def __init__(s):
        Scene.__init__(s); s.f=np.zeros((H,W),int); s.lo=np.zeros((H,W),int)
    def rect(s,x,y,w,h,m,b=0,fix=False): Scene.rect(s,x,y,w,h,m,b,fix); s.f[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=0
    def poly(s,pts,m,b=0,fix=False,ell=False): Scene.poly(s,pts,m,b,fix,ell); s.f[_mask(pts,ell)]=0
    def line(s,pts,m,b=0,w=1,fix=False):
        Scene.line(s,pts,m,b,w,fix); im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); s.f[np.array(im)]=0
    def put(s,k,m,b=0,fix=False): s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix; s.f[k]=0
    def M(s,*names): return np.isin(s.m,[START[n] for n in names])&~s.fix
    def D(s,k,d,only=None):
        k=k&~s.fix
        if only: k=k&s.M(*only)
        s.f[k]+=d
    def bake(s,light):
        nf=~s.fix; soft=np.isin(s.m,[START[n] for n in SOFT])&nf
        lv=np.floor(s.b+np.where(nf,light,0))
        wide=(s.m==shift(s.m,1,0))&(s.m==shift(s.m,-1,0))&(s.m==shift(s.m,0,1))&(s.m==shift(s.m,0,-1))&(s.b==shift(s.b,1,0))&(s.b==shift(s.b,-1,0))        # 細い部品には網を入れない
        lo=np.floor(s.b+np.where(nf,minf(light,1),0)); band=soft&wide&(lo<lv)&CK; lv[band]=lo[band]      # 灯りの段の境目だけ1ドットの市松
        f=np.where(nf,s.f,0); lv2=np.clip(lv+f,0,4); lv2=np.where(f<0,np.maximum(lv2,np.minimum(lv,s.lo)),lv2)
        return np.where(s.m>0,s.m+np.clip(lv2,0,4).astype(int),0)
def keep(s,fn,k0,*a):
    """fn に描かせ、k0 の外に出たぶんは元へ戻す。k0 の中はぜんぶ塗られていること。前景の形 k0 を返す"""
    old=(s.m.copy(),s.b.copy(),s.fix.copy(),s.f.copy()); s.m[:]=-1; fn(s,*a); k=s.m!=-1
    assert not (k0&~k).any(),('前景に塗り残し',int((k0&~k).sum()),np.argwhere(k0&~k)[:5])
    s.m=np.where(k0,s.m,old[0]); s.b=np.where(k0,s.b,old[1]); s.fix=np.where(k0,s.fix,old[2]); s.f=np.where(k0,s.f,old[3]); return k0
def tint(s,m,T,ramp,thr,shift=0,only=None,band=.12,lv=None):
    """色のついた光 T が thr より強い所を、光の色の材質に置きかえる。面で置きかえ、端だけ1ドットの市松"""
    ok=(m>0)&~s.fix
    if only: ok&=np.isin(s.m,[START[n] for n in only])
    k=ok&((T>thr)|((T>thr-band)&CK))
    m[k]=START[ramp]+(np.clip((m[k]-1)%5+shift,0,4) if lv is None else lv)
def setlv(m,k,mat,lv): m[k]=START[mat]+lv
# ── 部品
def hl(s,x,y,w,m,b,fix=False): s.rect(x,y,w,1,m,b,fix)
def vl(s,x,y,h,m,b,fix=False): s.rect(x,y,1,h,m,b,fix)
def px(s,x,y,m,b,fix=False): s.rect(x,y,1,1,m,b,fix)
def sh(s,x,y,w,h,d): s.b[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]-=d
def ell(s,x0,y0,x1,y1,m,b,fix=False): s.poly((x0,y0,x1,y1),m,b,fix,ell=True)
def panel(s,x,y,w,h,m,b,d=.9,inset=False):
    """わくのある板: 上と左のふちが明るく、下と右のふちが暗い(inset=くぼんだ板は逆)"""
    s.rect(x,y,w,h,m,b); a,c=(-d,d*.7) if inset else (d,-d)
    hl(s,x,y,w,m,b+a); vl(s,x,y,h,m,b+a*.6); hl(s,x,y+h-1,w,m,b+c); vl(s,x+w-1,y,h,m,b+c*.8)
def bottle(s,x,base,w,h,m,lv,r,kind=0,fix=True):
    """裏から照らされた瓶1本。kind 0=なで肩 1=角瓶 2=細首の長い瓶 3=ずんぐり"""
    top=base-h; nk=(5,3,7,4)[kind]; nw=2 if w>3 else 1; nx=x+(w-nw)//2
    s.rect(x,top+nk+1,w,h-nk-1,m,lv,fix)                                                    # 胴
    if kind in (0,2): s.rect(x+1,top+nk,w-2,1,m,lv,fix); px(s,x,top+nk+1,m,max(0,lv-1),fix); px(s,x+w-1,top+nk+1,m,max(0,lv-1),fix)   # 肩
    else: s.rect(x,top+nk,w,1,m,max(0,lv-1),fix)
    s.rect(nx,top+1,nw,nk-1,m,max(0,lv-1),fix)                                               # 首
    s.rect(nx,top,nw,1,('black','brass','metal','rust')[r.randint(4)],1 if kind!=1 else 2,fix)   # ふた
    vl(s,x,top+nk+2,h-nk-3,m,min(4,lv+1),fix); vl(s,x+w-1,top+nk+2,h-nk-2,m,max(0,lv-1),fix)  # 光のまわるふちと、影のふち
    hl(s,x,base-1,w,m,max(0,lv-1),fix)                                                       # 厚い底
    return top
