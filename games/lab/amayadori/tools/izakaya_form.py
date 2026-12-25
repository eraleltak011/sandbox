"""居酒屋の描き直しの道具(自宅の home_form と同じ考え)。
・S4: 物を「段(0〜4)の番号」でじかに描く場面。begin()〜end(e) のあいだに描いた所は、灯りの場を受けずに「描いた段+e」で焼く(物ごとに面をそろえる)。
  壁・タイル・床・腰板・カウンターのような広い面だけが灯りの場を受け、段の境目だけ細い市松になる。
・Kit: 段の番号で描く筆。瓶、徳利、皿などの部品。
・sweep / tint / lift: 影を光源から外へのばす、光の色に置きかえる、焼いたあとに段を動かす。"""
from shop import *
from home_depth import _mask, shift
from home_form import S3, R, P, E, minf, grow, CK, SOFT, BIAS
IW=480
class S4(S3):
    def __init__(s):
        S3.__init__(s); s.ex=np.zeros((H,W)); s.flat=np.zeros((H,W),bool); s._snap=None; s.obj={}
    def begin(s): s._snap=(s.m.copy(),s.b.copy(),s.fix.copy())
    def end(s,e=0,name=None):
        m0,b0,f0=s._snap; k=(s.m!=m0)|(s.b!=b0)|(s.fix!=f0); s.ex[k]=e; s.flat[k]=True
        if name: s.obj[name]=k
        return k
    def bake(s,light):
        nf=~s.fix; soft=np.isin(s.m,[START[n] for n in SOFT])&nf; b=s.b+soft*BIAS; Lq=np.where(s.flat,s.ex,light)
        lv=np.floor(b+np.where(nf,Lq,0))
        lo=np.floor(b+np.where(nf,np.where(Y>=FL,minf(light,1),minf(light,2)),0)); band=soft&~s.flat&(lo<lv)&CK; lv[band]=lo[band]   # 灯りの段の境目だけ細い市松
        f=np.where(nf,s.f,0); lv2=np.clip(lv+f,0,4); lv2=np.where(f<0,np.maximum(lv2,np.minimum(lv,s.lo)),lv2)
        return np.where(s.m>0,s.m+lv2.astype(int),0)
def sweep(k,dx,dy):
    """k を (dx,dy) までずらしながら重ねる(影をのばす)"""
    n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
    for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
    return o
def tint(s,m,T,ramp,sh,thr,spread=.6,only=None):
    """光 T が強い所を別の材質(光の色)に置きかえる。面で置きかえ、端だけ細い市松"""
    ok=(m>0)&~s.fix
    if only: ok&=np.isin(s.m,[START[n] for n in only])
    k=T>thr+spread*.5; k=ok&(k|(grow(k,2)&(T>thr*.5)&CK))
    m[k]=START[ramp]+np.clip((m[k]-1)%5+sh,0,4)
def lift(m,k,d):
    """焼いた絵の k の所を d 段動かす(材質はそのまま)"""
    k=k&(m>0); v=m[k]; m[k]=(v-1)//5*5+1+np.clip((v-1)%5+d,0,4)
def put(m,k,mat,l): m[k&(m>0)]=START[mat]+l
PAT=(((0,),(0,-1),(0,),(1,0)),((-1,0),(0,),(0,1),(0,)),((0,1),(0,),(-1,),(0,1)),((0,),(-1,0),(0,1),(0,)))   # 瓶の札のくずした筆の線(読めない。前と同じ)
class Kit:
    """段の番号で描く。l=段(0〜4)。fix=True は自分で光る物"""
    def __init__(k,s): k.s=s
    def r(k,x,y,w,h,m,l,fix=False): k.s.rect(x,y,w,h,m,l if fix else l+.25,fix)
    def h(k,x,y,w,m,l,fix=False): k.r(x,y,w,1,m,l,fix)
    def v(k,x,y,h,m,l,fix=False): k.r(x,y,1,h,m,l,fix)
    def p(k,x,y,m,l,fix=False): k.r(x,y,1,1,m,l,fix)
    def poly(k,pts,m,l,fix=False): k.s.poly(pts,m,l if fix else l+.25,fix)
    def ell(k,box,m,l,fix=False): k.s.poly(box,m,l if fix else l+.25,fix,ell=True)
    def line(k,pts,m,l,w=1,fix=False): k.s.line(pts,m,l if fix else l+.25,w,fix)
    def dk(k,x,y,w,h,d=1): k.s.b[y:y+h,x:x+w]-=d
    def box(k,x,y,w,h,m,l,hi=1,lo=1):
        """ふちのある箱: 上と左が光、右と下が影"""
        k.r(x,y,w,h,m,l); k.h(x,y,w,m,l+hi); k.v(x,y+1,h-1,m,l+hi); k.v(x+w-1,y+1,h-1,m,l-lo); k.h(x+1,y+h-1,w-1,m,l-lo)
    def panel(k,x,y,w,h,m,l):
        """わくの中に1段へこんだ鏡板: へこみの上と左に影、下と右に光"""
        k.r(x,y,w,h,m,l); k.h(x,y,w,m,l-1); k.v(x,y,h,m,l-1); k.h(x+1,y+h-1,w-1,m,l+1); k.v(x+w-1,y+1,h-1,m,l+1)
    # ── 瓶と器
    def bottle(k,x,yb,m,l=1,lab='paper',cap='brick',w=7,h=24,fill=1.,mark='brick',ll=2):
        """一升瓶: ふた、口、首、肩、胴、底、札(筆の線と朱)、肩の小札、左の光の筋、右の影、中身の高さ"""
        c=x+w//2; y0=yb-h; nh=h//3; ys=y0+nh
        k.r(c-1,y0,3,2,cap,l+1); k.p(c-1,y0,cap,l+2); k.p(c+1,y0+1,cap,l)
        k.r(c-1,y0+2,3,nh-2,m,l); k.v(c-1,y0+2,nh-2,m,l+1); k.v(c+1,y0+3,nh-3,m,l-1)
        k.h(x+1,ys,w-2,m,l); k.h(x+1,ys,(w-1)//2,m,l+1)
        k.r(x,ys+1,w,yb-ys-1,m,l); k.v(x+w-1,ys+1,yb-ys-1,m,l-1); k.h(x,yb-1,w,m,l-1)
        if fill<1:
            yf=ys+2+int((yb-ys-4)*(1-fill)); k.r(x+1,ys+1,w-2,yf-ys-1,m,l+1); k.h(x+1,yf,w-2,m,l-1)        # 空いた所は明るく、液面は濃い線
        k.v(x+1,ys+1,4,m,l+2); k.p(x+1,ys+6,m,l+1)
        if lab:
            lh=min(8,(yb-ys)//2+1); ly=yb-lh-2; st=(x*5+yb)%4
            k.r(x+1,ly,w-2,lh,lab,ll); k.h(x+1,ly,w-2,lab,ll+1); k.v(x+w-2,ly+1,lh-1,lab,ll-1)
            for j,dxs in enumerate(PAT[st][:lh-4]):
                for q in dxs: k.p(c+q,ly+2+j,'dark',1)
            if st>=2: k.h(x+1,ly+lh-2,w-3,mark,2)
            if st%2: k.h(c-1,ys-2,3,lab,ll)
    def small(k,x,yb,m,l=1,w=4,h=13,lab='cream',fill=1.):
        """小さい瓶(ビール、しょうゆ)。外形: 胴 w×(h-5)、首 (w-2)×5"""
        k.r(x,yb-h+5,w,h-5,m,l); k.r(x+1,yb-h,w-2,5,m,l); k.v(x,yb-h+5,h-6,m,l+1); k.v(x+w-1,yb-h+6,h-6,m,l-1); k.h(x+1,yb-h,w-2,'metal',3); k.p(x+1,yb-h+2,m,l+1)
        if fill<1: yf=yb-h+6+int((h-8)*(1-fill)); k.r(x+1,yb-h+5,w-2,yf-(yb-h+5),m,l+1); k.h(x+1,yf,w-2,m,l-1)
        if lab: k.r(x,yb-6,w,3,lab,2); k.h(x,yb-6,w-1,lab,3); k.p(x+1,yb-5,'brick',2)
        k.h(x,yb-1,w,m,l-1)
    def tokkuri(k,x,yb,m='paper',l=2,band='navy'):
        """徳利: 口のひらき、首、胴、藍の線、左の光、右の影。外形は 5×10"""
        k.r(x,yb-6,5,6,m,l); k.r(x+1,yb-9,3,3,m,l); k.h(x,yb-10,5,m,l+1); k.v(x,yb-6,5,m,l+1); k.p(x+1,yb-9,m,l+1); k.p(x+1,yb-8,m,l+1)
        k.v(x+4,yb-6,6,m,l-1); k.p(x+3,yb-8,m,l-1); k.h(x+1,yb-1,3,m,l-1); k.h(x+1,yb-4,3,band,2); k.p(x+2,yb-3,band,2)
    def choko(k,x,yb,m='paper',l=2): k.r(x,yb-3,3,3,m,l); k.h(x,yb-3,3,m,l+1); k.p(x+2,yb-1,m,l-1); k.p(x+2,yb-2,m,l-1)
    def plate(k,x,yb,w,food=None,m='paper',l=2,fl=2):
        """皿: ふち(明)と高台(暗)。料理は左上が明るい"""
        k.h(x+1,yb-1,w-2,m,l-1); k.h(x,yb-2,w,m,l+1); k.p(x+w-1,yb-2,m,l)
        if food: k.r(x+2,yb-4,w-4,2,food,fl); k.h(x+2,yb-4,w-5,food,fl+1)
    def glass(k,x,yb,h=7,w=4,drink=None,foam=False):
        """コップ: ガラスの左の光、右のふち、中身、泡"""
        k.r(x,yb-h,w,h,'metal',1); k.v(x,yb-h,h,'metal',3); k.v(x+w-1,yb-h+1,h-1,'metal',2); k.h(x,yb-1,w,'metal',2)
        if drink: k.r(x+1,yb-h+3,w-2,h-4,drink,2); k.p(x+1,yb-h+3,drink,3)
        if foam: k.h(x,yb-h+2,w,'paper',3)
