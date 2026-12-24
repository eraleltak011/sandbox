"""数式の立体（SDF）を、そのままドット絵に焼く。numpy と Pillow だけ。GPU・Blender・通信なし。
座標: x=右, y=奥, z=上。単位は「1=焼いた絵の1ドット」。モデルの正面は -y（カメラ側）。"""
import numpy as np
from PIL import Image
V=lambda *a:np.array(a,float)
# ---- 形 ---- すべて P(N,3) -> 距離(N)
def sphere(c,r): c=V(*c); return lambda P:np.linalg.norm(P-c,axis=1)-r
def ellipsoid(c,r):
    c,r=V(*c),V(*r)
    def f(P): q=P-c; a=np.linalg.norm(q/r,axis=1); b=np.linalg.norm(q/(r*r),axis=1); return np.where(b>1e-9,a*(a-1)/np.maximum(b,1e-9),-r.min())
    return f
def box(c,h,r=0):
    c,h=V(*c),V(*h)-r
    def f(P): q=np.abs(P-c)-h; return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
    return f
def capsule(a,b,r0,r1=None):
    a,b=V(*a),V(*b); r1=r0 if r1 is None else r1; d=b-a; L=max(d@d,1e-9)
    def f(P): t=np.clip((P-a)@d/L,0,1); return np.linalg.norm(P-a-t[:,None]*d,axis=1)-(r0+(r1-r0)*t)
    return f
def cylinder(c,r,h,axis=2,rd=0):
    c=V(*c); o=[i for i in range(3) if i!=axis]
    def f(P): q=P-c; a=np.hypot(q[:,o[0]],q[:,o[1]])-r+rd; b=np.abs(q[:,axis])-h+rd; return np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-rd
    return f
def cone(c,r0,r1,h):                                   # c=底の中心
    c=V(*c); s=1/np.sqrt(1+((r0-r1)/h)**2)
    def f(P): q=P-c; return np.maximum((np.hypot(q[:,0],q[:,1])-(r0+(r1-r0)*np.clip(q[:,2]/h,0,1)))*s,np.maximum(-q[:,2],q[:,2]-h))
    return f
def prism(pts,y0,y1):                                  # x-z の凸な輪郭(反時計回り)を奥行き方向へ押し出す
    E=[(V(*p),V(*q)) for p,q in zip(pts,pts[1:]+pts[:1])]
    def f(P):
        d=np.maximum(y0-P[:,1],P[:,1]-y1)
        for p,q in E: n=V(q[1]-p[1],p[0]-q[0]); n/=np.linalg.norm(n); d=np.maximum(d,(P[:,0]-p[0])*n[0]+(P[:,2]-p[1])*n[1])
        return d
    return f
# ---- 組み合わせ ----
def union(*f): return lambda P:np.minimum.reduce([g(P) for g in f])
def blend(k,*f):
    def h(P):
        d=f[0](P)
        for g in f[1:]: e=g(P); t=np.clip(.5+.5*(e-d)/k,0,1); d=e*(1-t)+d*t-k*t*(1-t)
        return d
    return h
def cut(a,*b): return lambda P:np.maximum.reduce([a(P)]+[-g(P) for g in b])
def both(*f): return lambda P:np.maximum.reduce([g(P) for g in f])
def rot(axis,deg):
    a=np.radians(deg); c,s=np.cos(a),np.sin(a); i,j=[(1,2),(2,0),(0,1)][axis]; M=np.eye(3); M[i,i]=M[j,j]=c; M[i,j]=-s; M[j,i]=s; return M
def put(f,at=(0,0,0),R=None):                          # 形を回してから置く
    at=V(*at); return (lambda P:f(P-at)) if R is None else (lambda P:f((P-at)@R))
# ---- 焼く ----
def hexs(*h): return np.array([[int(x[i:i+2],16) for i in(0,2,4)] for x in h],float)
def bake(parts,mats,size,origin,yaw=0,pitch=25,light=(-.55,-.5,.95),shadow=True,ao=True,line=2.2,outline=True,flat=(),soft=()):
    """parts=[(形,材質名[,模様 fn(P,n)->明るさの増減])]  mats={名:5色(暗→明)}  size=(幅,高さ)  origin=絵の中で原点が来る位置
    flat=陰影なしの材質  soft=落ち影と隅の暗さを弱める材質（顔など）"""
    W,H=size; Y,X=np.mgrid[0:H,0:W]; p=np.radians(pitch); R=rot(2,yaw)
    d=V(0,np.cos(p),-np.sin(p)); u=V(0,np.sin(p),np.cos(p)); r=V(1,0,0)
    O=((X.ravel()+.5-origin[0])[:,None]*r+(origin[1]-Y.ravel()-.5)[:,None]*u-d*400)@R; D=d@R
    L=V(*light); L=L/np.linalg.norm(L)@R
    F=[q[0] for q in parts]; dist=lambda P:np.stack([f(P) for f in F])
    N=len(O); t=np.zeros(N); on=np.ones(N,bool); hit=np.zeros(N,bool)
    # 遠くからは大きく進める
    for _ in range(140):
        i=np.where(on)[0]
        if not len(i): break
        m=dist(O[i]+t[i,None]*D).min(0); t[i]+=np.maximum(m,.02)*.92
        h=m<.03; hit[i[h]]=True; on[i[h]]=False; on[i[t[i]>900]]=False
    out=np.zeros((N,4),'u1'); idx=np.where(hit)[0]
    if not len(idx): return Image.fromarray(out.reshape(H,W,4)),t.reshape(H,W)
    P=O[idx]+t[idx,None]*D; DD=dist(P); mid=DD.argmin(0); e=.12
    n=np.stack([dist(P+e*np.eye(3)[k]).min(0)-dist(P-e*np.eye(3)[k]).min(0) for k in range(3)],1); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
    dif=np.clip(n@L,0,1); sh=np.ones(len(P))
    if shadow:
        s=np.full(len(P),1.2)
        for _ in range(36): m=dist(P+n*.35+s[:,None]*L).min(0); sh=np.minimum(sh,np.clip(3.5*m/s+.15,0,1)); s+=np.clip(m,.4,8)
    oc=np.ones(len(P))
    if ao:
        for k in(1.5,3.5): oc-=np.clip(k-dist(P+n*k).min(0),0,k)/k*.28
    for j,q in enumerate(parts):
        if q[1] in soft: k=mid==j; sh[k]=.6+.4*sh[k]; oc[k]=.7+.3*oc[k]
    b=.30+.62*dif*sh+.10*n@(V(0,0,1)); b=b*np.clip(oc,.35,1)
    for j,q in enumerate(parts):
        if len(q)>2: s=mid==j; b[s]+=q[2](P[s],n[s])
    col=np.zeros((len(P),3)); lev=np.clip((b*5.4).astype(int),0,4)
    for j,q in enumerate(parts):
        s=mid==j; M=mats[q[1]]; col[s]=M[3] if q[1] in flat else M[lev[s]]
    dark=np.stack([mats[parts[j][1]][0] for j in mid])
    rgb=np.zeros((N,3)); rgb[idx]=col; dk=np.zeros((N,3)); dk[idx]=dark*.55+V(10,10,22)*.45
    Z=np.where(hit,t,1e4).reshape(H,W); I=np.full(N,-1); I[idx]=mid; I=I.reshape(H,W); A=hit.reshape(H,W); rgb,dk=rgb.reshape(H,W,3),dk.reshape(H,W,3)
    if outline:
        # 奥行きの「段差」だけを線にする。反対側の隣との差を引くので、傾いた面は線にならない
        edge=np.zeros((H,W),bool); inner=edge.copy(); pz=np.pad(Z,1,constant_values=1e4)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            q=pz[1+dy:H+1+dy,1+dx:W+1+dx]; o=pz[1-dy:H+1-dy,1-dx:W+1-dx]; slope=np.where(o<5e3,np.clip(o-Z,0,6),0)
            edge|=A&(q>5e3); inner|=A&(q<5e3)&(Z-q-slope>line)
        rgb=np.where((edge|inner)[...,None],dk,rgb)
    o=np.dstack([rgb,A*255]).round().clip(0,255).astype('u1'); return Image.fromarray(o),Z
def cast_shadow(parts,size,origin,yaw=0,pitch=25,light=(-.55,-.5,.95),alpha=90):
    """地面(z=0)に落ちる影だけの絵。物の絵と同じ大きさ・原点で重ねる"""
    W,H=size; Y,X=np.mgrid[0:H,0:W]; R=rot(2,yaw); s=np.sin(np.radians(pitch))
    G=np.stack([X.ravel()+.5-origin[0],-(Y.ravel()+.5-origin[1])/s,np.full(W*H,.05)],1)@R
    L=V(*light); L=L/np.linalg.norm(L)@R; t=np.full(len(G),.1); hit=np.zeros(len(G),bool); on=np.ones(len(G),bool)
    for _ in range(90):
        i=np.where(on)[0]
        if not len(i): break
        m=np.minimum.reduce([q[0](G[i]+t[i,None]*L) for q in parts]); h=m<.06; hit[i[h]]=True; t[i]+=np.maximum(m,.05)*.95; on[i[h]]=False; on[i[t[i]*L[2]>110]]=False
    o=np.zeros((H,W,4),'u1'); o[...,:3]=(16,20,40); o[...,3]=hit.reshape(H,W)*alpha; return Image.fromarray(o)
def sheet(frames,cols,pad=0,bg=None,zoom=1):
    w,h=frames[0].size; rows=-(-len(frames)//cols); s=Image.new('RGBA',(cols*(w+pad)+pad,rows*(h+pad)+pad),bg or(0,0,0,0))
    for i,f in enumerate(frames): s.alpha_composite(f,(pad+i%cols*(w+pad),pad+i//cols*(h+pad)))
    return s.resize((s.width*zoom,s.height*zoom),0)
