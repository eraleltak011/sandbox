"""人の立体。正面は -y、z が上、1単位=1ドット。relax した立ち姿から関節の角度で姿勢を作る。"""
from shapes import *
from palette import START
def ik(a,b,l0,l1,hint):
    d=b-a; L=max(np.linalg.norm(d),1e-6); d=d/L; L=np.clip(L,abs(l0-l1)+.01,l0+l1-.01); c=(l0*l0+L*L-l1*l1)/(2*l0*L); h=hint-(hint@d)*d; h=h/max(np.linalg.norm(h),1e-6); return a+d*l0*c+h*l0*np.sqrt(max(0,1-c*c))
_GY,_GX,_GZ=np.meshgrid(np.arange(-40,41,4.),np.arange(-40,41,4.),np.arange(-6,118,4.),indexing='ij'); _GRID=np.stack([_GX.ravel(),_GY.ravel(),_GZ.ravel()],1)
def _bounds(F):
    """部品ごとに、中心 c と半径 r を決める。どの点 x でも「部品までの距離 >= |x-c|-r」が成り立つように、
    格子の点で実際の距離を測って r を取る(余裕を5足す)。これがあれば、遠い部品は計算しなくても最小値がほぼ変わらない(全部測る焼き方と比べて、14コマで3ドットのちがい)"""
    C=[];Rr=[]
    for f in F:
        d=f(_GRID); k=d<4; c=_GRID[k].mean(0) if k.any() else _GRID[d.argmin()]; C.append(c); Rr.append(float((np.linalg.norm(_GRID-c,axis=1)-d).max())+5.0)
    return np.array(C),np.array(Rr)
def _minF(F,C,Rr,X,arg=False):
    """全部品の距離の最小値。まず「いちばん近そうな部品」だけを測り、その値より近くなりえない部品は飛ばす。結果は全部測ったときと同じ"""
    LB=np.linalg.norm(X[:,None,:]-C[None],axis=2)-Rr[None]; first=LB.argmin(1); cur=np.full(len(X),np.inf); who=np.zeros(len(X),int)
    for j in np.unique(first): i=np.where(first==j)[0]; cur[i]=F[j](X[i]); who[i]=j
    for j in range(len(F)):
        i=np.where((LB[:,j]<cur)&(first!=j))[0]
        if len(i): d=F[j](X[i]); g=d<cur[i] if not arg else (d<cur[i])|((d==cur[i])&(j<who[i])); cur[i[g]]=d[g]; who[i[g]]=j
    return (cur,who) if arg else cur
NEAR=2.6   # 粗い下見で「近い」とみなす距離(ドット)。細い物(たばこ、傘の柄)を落とさない広さにしてある
def bake_index(parts,size,origin,yaw=0,pitch=5,scale=1,ss=3,key=(-.35,-.75,.8),rim=(-.95,.45,.25),stamps=(),toon=(.16,.5,.82),occ=(),depth=False):
    """材質番号の絵(H,W)を返す。ss倍で焼いて多数決で縮める。stamps=[(位置,向き,幅,高さ,色番号)] は顔の部品。
    parts の4つめに柄の関数 pat(点, 材質番号, 段)->(材質番号, 段) を渡せる。occ は影だけを落とす部品。depth=True なら (絵, 近さ1〜253) を返す"""
    W,H=size; w,h=W*ss,H*ss; Y,X=np.mgrid[0:h,0:w]; p=np.radians(pitch); R=rot(2,yaw); k=scale*ss
    d=V(0,np.cos(p),-np.sin(p)); u=V(0,np.sin(p),np.cos(p)); r=V(1,0,0)
    O=((X.ravel()+.5-origin[0]*ss)[:,None]/k*r+(origin[1]*ss-Y.ravel()-.5)[:,None]/k*u-d*200)@R; D=d@R
    key=V(*key); key=key/np.linalg.norm(key)@R; rim=V(*rim); rim=rim/np.linalg.norm(rim)@R
    F=[q[0] for q in parts]; N=len(O); t=np.full(N,120.); on=np.ones(N,bool); hit=np.zeros(N,bool); dist=lambda P:np.stack([f(P) for f in F])
    BC,BR=_bounds(F); mn=lambda X:_minF(F,BC,BR,X); G=F+[q[0] for q in occ]; GC,GR=_bounds(G) if occ else (BC,BR)
    # 速くする: まずドットの中心だけを粗く進め、立体の近くを通るドットだけを本番(ss倍)で焼く。何もない所の計算を省く
    if ss>1 and ss%2:
        ci=(np.arange(H)[:,None]*ss+ss//2)*w+np.arange(W)[None]*ss+ss//2; Oc=O[ci.ravel()]; tc=np.full(len(Oc),120.); oc=np.ones(len(Oc),bool); near=np.zeros(len(Oc),bool)
        for _ in range(70):
            i=np.where(oc)[0]
            if not len(i): break
            m=mn(Oc[i]+tc[i,None]*D); near[i[m<NEAR/scale]]=True; tc[i]+=np.maximum(m,.03)*.95; oc[i[near[i]]]=False; oc[i[tc[i]>290]]=False
        nr=near.reshape(H,W); g=nr.copy(); g[1:]|=nr[:-1]; g[:-1]|=nr[1:]; nr=g.copy(); nr[:,1:]|=g[:,:-1]; nr[:,:-1]|=g[:,1:]; on=np.repeat(np.repeat(nr,ss,0),ss,1).ravel()
    for _ in range(70):
        i=np.where(on)[0]
        if not len(i): break
        m=mn(O[i]+t[i,None]*D); t[i]+=np.maximum(m,.03)*.95; g=m<.04; hit[i[g]]=True; on[i[g]]=False; on[i[t[i]>290]]=False
    out=np.zeros(N,int); I=np.where(hit)[0]; P=O[I]+t[I,None]*D; mid=_minF(F,BC,BR,P,True)[1]; e=.18
    n=np.stack([mn(P+e*np.eye(3)[j])-mn(P-e*np.eye(3)[j]) for j in range(3)],1); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
    s=np.full(len(P),1.); sh=np.ones(len(P))
    for _ in range(16): m=_minF(G,GC,GR,P+n*.5+s[:,None]*key); sh=np.minimum(sh,np.clip(4*m/s+.1,0,1)); s+=np.clip(m,.6,6)
    b=np.clip(n@key,0,1)*sh; lev=np.digitize(b,toon); lev=np.where((n@rim>.72)&(np.abs(n@D)<.62),np.maximum(lev+1,3),lev); lev=np.clip(lev,0,4)
    for j,q in enumerate(parts):
        if len(q)>2: c=mid==j; lev[c]=np.clip(lev[c]+q[2],0,4)
    base=np.array([START[parts[j][1]] for j in range(len(parts))])[mid]
    for j,q in enumerate(parts):
        if len(q)>3 and q[3] is not None:
            c=np.where(mid==j)[0]
            if len(c): base[c],l2=q[3](P[c],base[c].copy(),lev[c].copy()); lev[c]=np.clip(l2,0,4)
    out[I]=base+lev; out=out.reshape(h,w)
    # 多数決で縮める
    B=out.reshape(H,ss,W,ss).transpose(0,2,1,3).reshape(H*W,ss*ss); B0=B; B=np.sort(B,1); best=np.zeros(H*W,int); cnt=np.zeros(H*W,int)
    for j in range(ss*ss): c=(B==B[:,[j]]).sum(1); g=c>cnt; best[g]=B[g,j]; cnt[g]=c[g]
    best[(B>0).sum(1)<ss*ss/2]=0; low=(best==0)&((B>0).sum(1)>=ss*ss/2); best[low]=B[low,-1]; img=best.reshape(H,W); zof=lambda t:np.clip(np.round(127-(t-200)*2),1,253)
    tz=np.where(B0==best[:,None],t.reshape(H,ss,W,ss).transpose(0,2,1,3).reshape(H*W,ss*ss),1e9).min(1); near=np.where(best>0,zof(tz),0).astype(int).reshape(H,W)
    for pos,nn,ww,hh,c in stamps:
        if (V(*nn)@D)>-.25: continue
        q=R@V(*pos); x=int(np.floor(q[0]*scale+origin[0]-(ww-1)/2+.0)); y=int(np.floor(origin[1]-(q@u)*scale-(hh-1)/2)); img[max(0,y):y+hh,max(0,x):x+ww]=c; near[max(0,y):y+hh,max(0,x):x+ww]=int(zof(q@d+200-1.2))
    return (img,near) if depth else img
def snap(p,yaw,pitch=5):
    """点を、焼く向き(yaw)から見た画面のドットの格子にそろえる。腰と頭をこれで決めると、体と頭が1ドット単位で動き、
    コマごとに目や輪郭が半ドットずれて見えるのを防げる。yaw が None なら何もしない"""
    if yaw is None: return p
    R=rot(2,yaw); q=R@p; a=np.radians(pitch); u=V(0,np.sin(a),np.cos(a)); x=q[0]; y=q@u; return p+R.T@(V(1,0,0)*(np.round(x)-x)+u*(np.round(y)-y))
class Body:
    """関節の位置を決める。pose は角度(度)の辞書"""
    def __init__(s,pose,H=1.0,hip=43,thigh=21.5,shin=20,torso=24,sh=8.2,hw=4.2,ua=13.5,fa=12.5):
        g=pose.get; s.p=pose; bob=g('bob',0); s.lean=g('lean',0); s.tw=g('twist',0)
        s.root=V(g('sway',0),0,hip+bob); s.root=snap(s.root,g('snap')); s.Rh=rot(2,s.tw*.6); s.Rc=rot(2,-s.tw)@rot(0,s.lean)@rot(1,g('tilt',0)); s.chest=s.root+s.Rc@V(0,0,torso); s.neck=s.chest+s.Rc@V(0,-.6,3)
        s.Rn=s.Rc@rot(2,g('look',0))@rot(0,g('nod',0))@rot(1,g('cock',0)); s.head=snap(s.neck+s.Rn@V(0,-1.0,7.6),g('snap')); s.legs=[]; s.arms=[]
        for i,sd in enumerate((-1,1)):
            hp=s.root+s.Rh@V(sd*hw,0,0); f=g('feet',((-1,0,0,0),(1,0,0,0)))[i]; ank=V(sd*hw+f[0],f[1],3.2+f[2]); kn=ik(hp,ank,thigh,shin,V(sd*.15,-1,0)); s.legs.append((hp,kn,ank,rot(2,g('toe',12)*sd)@rot(0,f[3])))
            S=s.root+s.Rc@V(sd*sh,0,torso-1.5); a=g('arms',((4,-6,12),(4,-6,12)))[i]   # (前へ, 外へ, ひじ)
            A=np.radians(a[0]); O=np.radians(a[1]); up=s.Rc@V(-sd*np.sin(O)*1.0,-np.sin(A)*np.cos(O),-np.cos(A)*np.cos(O)); el=S+up*ua; B=np.radians(a[0]+a[2]); inn=np.radians(a[3] if len(a)>3 else 8); fo=s.Rc@V(-sd*np.sin(inn),-np.sin(B)*np.cos(inn),-np.cos(B)*np.cos(inn)); s.arms.append((S,el,el+fo*fa,fo))
def walk_pose(ph,stride=46,armamp=24,lean=4,**k):
    T=2*np.pi; duty=.6; ft=[]
    for i in(0,1):
        q=(ph+i*.5)%1
        if q<duty: y=-stride*(duty/2-q); z=0; tilt=np.interp(q,[0,.08,.42,duty],[14,0,0,-26])
        else: u=(q-duty)/(1-duty); e=u*u*(3-2*u); y=stride*duty*(.5-e); z=6.5*np.sin(np.pi*u)*(1-.25*u); tilt=np.interp(u,[0,.5,1],[-34,-8,16])
        z+=max(0,-tilt)*.055; ft.append((-(-1,1)[i]*1.6,y,z,-tilt))
    sw=np.cos(T*ph); return dict(feet=ft,bob=-1.6-1.0*np.cos(2*T*ph),twist=7*sw,lean=-lean,arms=((-armamp*sw+3,-5,16+8*max(0,-sw)),(armamp*sw+3,-5,16+8*max(0,sw))),toe=4,**k)
