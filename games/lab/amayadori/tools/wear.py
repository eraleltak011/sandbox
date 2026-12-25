"""店員の服。1着ずつ、色番号(R)と近さ(G)の絵に焼く。ゲームは近さを比べて重ねるので、上着・ズボン・靴・帽子・小物を自由に組み合わせられる。
python wear.py [名前…] : ../assets に w_<名前>.png(88コマ) と wf_<名前>.png(会話の顔6つ) を書く。名前を省くと全部
色を替えられる所は枠(c_top c_in c_in2 c_bot c_shoe c_hat)の番号、柄の色は決まった材質の番号で焼く"""
import sys,time
from multiprocessing import Pool
from PIL import Image
from portrait import *
import people, bake_people as BP
SK='skinA'
# ---- 座標: 胴(x右 y奥 z上)、腕と脚(z は付け根からの長さにマイナス) ----
def loc(b): return lambda P:(P-b.root)@b.Rc
def limb(a,k,e,X):
    """a 付け根 k 曲がる所 e 先。曲がっても柄が布に付いて動くように、骨ごとの向きで測る"""
    L=np.linalg.norm(k-a); u=(k-a)/L; v=(e-k)/np.linalg.norm(e-k); fr=[]
    for w in(u,v): x=X-(X@w)*w; x/=np.linalg.norm(x); fr.append((x,np.cross(x,w)*(1 if np.cross(x,w)[1]>0 else -1),w))
    def g(P):
        low=(P-a)@u>L; out=np.empty_like(P)
        for q,o,(x,y,w),d in((~low,a,fr[0],0),(low,k,fr[1],L)): R=P[q]-o; out[q]=np.stack([R@x,R@y,-(R@w+d)],1)
        return out
    return g
arml=lambda b,i:limb(*b.arms[i][:3],b.Rc@V(1,0,0)); legl=lambda b,i:limb(*b.legs[i][:3],b.Rh@V(1,0,0))
def pat(g,fn): return (lambda P,m,l:fn(g(P),m,l)) if fn else None
def dye(m,l,k,name,dl=0,flat=None): m[k]=START[name]; l[k]=np.clip(l[k]+dl,0,4) if flat is None else np.clip(np.minimum(l[k]+1,flat),1,4); return m,l
# ---- 柄 ----
def plaid(dark,line,per=8.,x0=1.5):
    def f(Q,m,l):
        u=Q[:,0]+x0; v=Q[:,2]; a=(u%per)<3.2; b=(v%per)<3.2; l=l-(a^b)*1; m,l=dye(m,l,a&b,dark); return dye(m,l,(np.abs(u%per-5.6)<.55)|(np.abs(v%per-5.6)<.55),line,-1)
    return f
def border(name,per=5.,w=2.): return lambda Q,m,l:dye(m,l,(Q[:,2]%per)<w,name)
def cord(per=2.6): return lambda Q,m,l:(m,l-(((Q[:,0]+.35*Q[:,1])%per)<1.0))
def camo(cols,seed=5,n=300):
    r=np.random.RandomState(seed); C=r.uniform((-8,-8,-46),(8,8,6),(n,3))*V(1,1,1.5); W=np.array([START[c] if c else 0 for c in cols])[r.randint(0,len(cols),n)]
    def f(Q,m,l): j=W[(((Q*V(1,1,1.5))[:,None]-C[None])**2).sum(2).argmin(1)]; k=j>0; m[k]=j[k]; return m,l
    return f
def isle(rows):
    def f(Q,m,l):
        x=np.floor(Q[:,0]+40).astype(int)
        for z0,pt,name in rows:
            y=np.floor(z0-Q[:,2]).astype(int); k=(y>=0)&(y<len(pt)); G=np.array([[c=='#' for c in r] for r in pt]); h=np.zeros(len(Q),bool); h[k]=G[y[k],x[k]%G.shape[1]]; dye(m,l,h,name)
        return m,l
    return f
def leather(Q,m,l): return m,l+(l>=3)
def decal(art,cols,cz,back=True,cx=0.,fl=3):
    """絵を貼る。前か背中だけに出る"""
    H,W=len(art),max(map(len,art)); A=np.array([list(r.ljust(W,'.')) for r in art])
    def f(Q,m,l):
        x=np.floor((-Q[:,0] if back else Q[:,0])+cx+W/2).astype(int); y=np.floor(cz+H/2-Q[:,2]).astype(int); k=(x>=0)&(x<W)&(y>=0)&(y<H)&((Q[:,1]>0) if back else (Q[:,1]<0)); ch=np.full(len(Q),'.'); ch[k]=A[y[k],x[k]]
        for c,name in cols.items(): dye(m,l,ch==c,name,0,fl)
        return m,l
    return f
def also(*fs):
    def f(Q,m,l):
        for g in fs:
            if g: m,l=g(Q,m,l)
        return m,l
    return f
# ---- 絵(どれもこの町のための作り) ----
WHALE=['......b..b.b.......','.......bbbb........','........bb.........','....wwwwww......w.w','..wwwwwwwwww...wwww','.wwwwwwwwwwwww..ww.','wwkwwwwwwwwwwwwww..','wwwwwwwwwwwwwwww...','.cccccwwwwwwww.....','..cccccccwww.......','r..r..r..r..r..r..r','.rr.rr.rr.rr.rr.rr.']
AME=['.nnnnnnnnnnn.','......n......','nnnnnnnnnnnnn','n.....n.....n','n.nn..n.nn..n','n.....n.....n','n..nn.n..nn.n','n.....n.....n','n.....n....nn']
KASA=['.......w.......','.....ppppp.....','...ppppqpppp...','..pppqpqpqppp..','.pppqppqppqppp.','pppqpppqpppqppp','pppqpppqpppqppp','p.ppp..q..ppp.p','t......w......t','...t...w...t...','.......w.......','.t.....w.....t.','....t..w...w...','.......wwwww...']
def disc(Q,m,l):
    r=np.hypot(Q[:,0],Q[:,2]-12.5); k=Q[:,1]>0; x,z=Q[:,0],Q[:,2]; drip=(np.abs(x+3)<.6)&(z<8)&(z>1.5)|(np.abs(x-1)<.6)&(z<7)&(z>-1)|(np.abs(x-4.4)<.6)&(z<9)&(z>4)
    dye(m,l,k&((r<7.4)|drip),'cream',0,3); dye(m,l,k&(np.abs(r-5.6)<.5),'black',0,2); dye(m,l,k&(r<2.9),'neon',0,3); return dye(m,l,k&(r<.8),'black',0,1)
# ---- 部品 ----
STRIPE=border('c_in2',3.6,1.6)
def striped(b,q):
    """Tシャツの部品に、縞の枠を付ける"""
    out=[]; n=len(q)
    for i,p in enumerate(q):
        if p[1]!='c_in': out.append(p); continue
        g=loc(b)
        for k,(S,el,h,f) in enumerate(b.arms):
            if len(q)>8 and i>=n-4 and (i-(n-4))//2==k: g=arml(b,k)
        out.append((p[0],p[1],p[2] if len(p)>2 else 0,pat(g,STRIPE)))
    return out
def sleeves(b,m,r=(3.8,3.4),cuff=2,p=None,rib=None,ribw=2.4,rlev=-1):
    out=[]
    for i,(S,el,h,f) in enumerate(b.arms):
        out+=[(blend(1,capsule(S*.86+el*.14,el,r[0]-.1,r[0]),capsule(el,h-f*cuff,r[0]-.1,r[1])),m,0,pat(arml(b,i),p)),(blend(.6,capsule(h-f*cuff,h,1.6),ellipsoid(h+f*1.6,(1.7,1.9,2.2))),SK)]
        if rib: out.append((capsule(h-f*(cuff+ribw),h-f*(cuff-.3),r[1]+.4),rib,rlev))
    return out
def inner(b,hem=-1.4,skirt=(9.4,5.5)): q=tee(b,SK,'c_in',(6.4,4.6),skirt,hem,False); return striped(b,q[:2]+q[3:])
def pants(b,m='c_bot',hr=5.3,tw=4.6,fl=5.2,hem=2.,p=None,cargo=False,line=None,stack=True,cuff=0):
    """ズボン。膝は丸く出さず、曲がりの裏と前に短い折れじわだけを入れる"""
    out=[]; KEEP['b']=b
    for i,(hp,kn,an,R) in enumerate(b.legs):
        sd=(-1,1)[i]; g=legl(b,i); tr=blend(.5,capsule(hp,kn,hr,tw+.35),capsule(kn,an+V(0,0,hem+fl*.35),tw+.35,fl)); K=np.linalg.norm(kn-hp); tr=both(tr,lambda P,z=an[2]+hem-2.6:z-P[:,2])
        ln=(lambda Q,m_,l,sd=sd:dye(m_,l,(np.abs(np.abs(Q[:,1]+.4)-1.5)<.75)&(Q[:,0]*sd>2.5),line)) if line else None
        def crease(Q,m_,l,K=K,sd=sd):   # 膝の折れじわ: 裏に2本、前の外側に1本。斜めに短く
            z=Q[:,2]+K; x=Q[:,0]*sd; k=((np.abs(z-1.2-.35*x)<.5)|(np.abs(z+2.0+.3*x)<.5))&(Q[:,1]>.8)|(np.abs(z+.4-.5*x)<.45)&(Q[:,1]<0)&(x>1.6); return m_,l-k
        out.append((tr,m,0,pat(g,also(p,crease,ln))))
        out.append(on(tr,put(box((sd*1.2,4.6,-4.2),(2.3,2.2,2.1),.5),hp,b.Rh),m,-1))
        if cuff: out+=[(*on(tr,lambda P,z=an[2]+hem-2.6+cuff:P[:,2]-z,m,1,.5),pat(g,p))]
        if stack: out+=[(*on(tr,lambda P,g=g,z=z:np.abs(g(P)[:,2]+z)-.5,m,-1),pat(g,p)) for z in(np.linalg.norm(kn-hp)+np.linalg.norm(an-kn)-q for q in(1.8,5.2))]
        if cargo:
            ax=(kn-hp)/np.linalg.norm(kn-hp); x=b.Rh@V(1,0,0); x=x-(x@ax)*ax; x/=np.linalg.norm(x); RR=np.stack([x,np.cross(-ax,x),-ax],1); c=hp+ax*14+x*sd*(tw+.6)
            out+=[(both(grow(tr,1.1),put(box((0,0,0),(3.2,3.1,3.6),.6),c,RR)),m,0,pat(g,p)),(both(grow(tr,1.5),put(box((0,0,3.2),(3.3,3.3,.9)),c,RR)),m,-1)]
        out.append((capsule(an+V(0,0,hem+2),an,2.0),'tee',-1))
    return out
def drape(b,hem=-3.2,chest=(8.4,5.3),waist=(9.0,6.5),skirt=(9.6,7.2),leg=6.5,shr=3.6):
    """Tシャツの胴。胸から裾まで、段のない1枚の布で落とす。裾はズボンの腰の上にかぶさる"""
    t=max(0,np.mean([(hp-kn)[2]/np.linalg.norm(hp-kn) for hp,kn,*_ in b.legs])); hem=hem*t+.8*(1-t)
    def col(P):
        H=(P-b.root)@b.Rh; c=(P-b.root)@b.Rc; s=np.clip(H[:,2]/15,0,1); s=(s*s*(3-2*s))[:,None]; Q=H*(1-s)+c*s; z=Q[:,2]
        r=[np.interp(z,[hem,9,17,21],[skirt[i],waist[i],chest[i],chest[i]*.8]) for i in(0,1)]
        n=np.interp(z,[8,18],[3.2,2.]); return np.maximum(((np.abs(Q[:,0]/r[0])**n+np.abs(Q[:,1]/r[1])**n)**(1/n)-1)*np.minimum(*r)*.85,z-20)
    sh=[ellipsoid(S+b.Rc@V(-np.sign(i-.5)*1.2,0,-.6),(shr,shr,shr-.4)) for i,(S,*_) in enumerate(b.arms)]
    up=blend(3.4,*sh,put(ellipsoid((0,0,0),(chest[0]+.1,5.2,6.4)),b.root+b.Rc@V(0,0,19.5),b.Rc))
    # いちばん太いズボンの腰と太ももより、少し外を布が通る
    hips=[both(capsule(hp,hp*.6+kn*.4,leg),lambda P:((P-b.root)@b.Rh)[:,2]-6) for hp,kn,*_ in b.legs]
    return both(blend(1.6,blend(4.5,up,col),*hips),put(lambda Q:hem-Q[:,2],b.root,b.Rh)),hem
def folds(Q,m,l):   # 布の重みのしわ: 脇から腰へ、短く斜めに
    x,y,z=Q[:,0],Q[:,1],Q[:,2]; a=np.abs(x); f=y<0
    k=(np.abs(z-6.4-(a-4.6)*.75)<.45)&(a>4.4)&(a<8)&(f|(x>0))|(np.abs(z-2.4-(a-5.2)*.6)<.45)&(a>5)&(a<8.6)&(~f|(x<0)); return m,l-k
def t_tee(b):
    """Tシャツ一枚"""
    sh,hem=drape(b); C=lambda f:put(f,b.root,b.Rc); p=[(sh,'c_in',0,pat(loc(b),also(STRIPE,folds))),on(sh,zband(b.root,b.Rh,hem-1,hem+.9),'c_in',-1),on(sh,C(box((3.6,-6,17.2),(1.7,4,1.6))),'c_in',-1),neckrib(b,'c_in')]
    for i,(S,el,h,f) in enumerate(b.arms):
        e=S+(el-S)*.66; p+=[(capsule(S*.86+el*.14,e,3.6,4.1),'c_in',0,pat(arml(b,i),STRIPE)),(capsule(S+(el-S)*.58,e,4.2,4.35),'c_in',-1)]
    return arms(b,SK,SK,(3.0,2.5),2)+p
ribs=lambda b,sh,m,z0,z1,l=-1:on(sh,zband(b.root,b.Rh,z0,z1),m,l,.35)
collar=lambda b,m,l=1:[(put(box((0,0,0),(2.7,.7,1.6),.4),b.neck+b.Rc@V(s*3.2,-3.3,-2.5),b.Rc@rot(2,s*30)@rot(0,-40)@rot(1,s*30)),m,l) for s in(-1,1)]
neckrib=lambda b,m,l=-1,h=.9,r=3.5:(put(cut(cylinder((0,-.5,0),r,h,rd=.3),cylinder((0,-.5,0),r-1,4)),b.neck-b.Rc@V(0,0,2.7),b.Rc),m,l)
quilt=lambda f,g,per=5.4,a=1.5,ph=0.:lambda P:(f(P)-a*np.abs(np.sin(np.pi*(g(P)[:,2]+ph)/per)))*.72
# ---- 上着 ----
def t_nel(b):
    """チェックのネル。前をあけて着る"""
    C=lambda f:put(f,b.root,b.Rc); pl=plaid('navy','cream'); sh=cut(shell(b,(7.9,5.6),-6.2,9.2,3.6,(10.6,6.6)),C(box((0,-9,12),(2.5,6,26)))); T_='c_top'
    return inner(b)+[(sh,T_,0,pat(loc(b),pl))]+[on(sh,C(box((s*3.0,-9,12),(.5,6,26))),T_,-2) for s in(-1,1)]+[on(sh,C(box((s*5.8,-7,17.4),(2.0,4,.5))),T_,-2) for s in(-1,1)]+collar(b,T_)+sleeves(b,T_,(3.7,3.3),3,pl,T_,1.8,-1)
def t_boa(b):
    """革の短い上着。えりと前立てが白いボア"""
    C=lambda f:put(f,b.root,b.Rc); g=loc(b); T_='c_top'; L=pat(g,leather); sh=cut(shell(b,(7.9,5.7),.4,9.6,3.8,(9.9,6.4)),C(prism([(-1.2,-9),(.6,-9),(4.6,26),(-3.4,26)],-14,-2)))
    p=inner(b,-2.6)+[(sh,T_,0,L),ribs(b,sh,T_,-1,2.4,-1)]+[on(sh,C(put(box((0,0,0),(.9,5,13)),(s*2.6+.3,-8,9),rot(1,-s*7))),'paper',-1,.7) for s in(-1,1)]+[on(sh,C(lambda Q:np.abs(Q[:,2]-15.6)-.5),T_,-2)]
    p+=[on(sh,C(put(box((0,0,0),(1.9,5,4.6)),(s*4.4,-8,18.6),rot(1,-s*20))),'paper',0,1.0) for s in(-1,1)]+[on(sh,C(put(box((0,0,0),(2.4,5,.45)),(s*5.6,-8,8.0),rot(1,s*24))),'metal',0,.45) for s in(-1,1)]
    return p+sleeves(b,T_,(3.7,3.2),2,leather,T_,1.4,-1)+[(put(cut(cylinder((0,.6,0),5.6,1.9,rd=1.2),cylinder((0,-.6,.8),3.7,5),box((0,-8,0),(2.2,5,6))),b.neck-b.Rc@V(0,0,1.8),b.Rc),'paper',0)]
def t_suka(b):
    """つやのある刺しゅうジャンパー。背中に鯨"""
    C=lambda f:put(f,b.root,b.Rc); T_='c_top'; sh=cut(shell(b,(8.1,5.9),-1.6,9.6,3.7,(10.2,6.6)),C(box((0,-9,12),(.45,6,26)))); w=decal(WHALE,dict(w='paper',c='scarf',b='scarf',r='brick',k='navy'),12.6); fr=decal(['.b.','www','cc.'],dict(b='scarf',w='paper',c='scarf'),17,False,-5.2)
    return [(sh,T_,0,pat(loc(b),also(leather,w,fr))),ribs(b,sh,'brick',-3.6,1.6,0),on(sh,zband(b.root,b.Rh,-.6,.4),'cream',0,.5),on(sh,C(box((0,-9,10),(.8,6,14))),'brass',0,.3),neckrib(b,'brick',0,1.5,4.0)]+sleeves(b,'cream',(3.9,3.6),2,lambda Q,m,l:dye(m,l,np.abs(Q[:,2]+3)<.8,'brick'),'brick',2.4,0)
def t_ami(b):
    """編み込みのセーター"""
    sh=shell(b,(8.0,5.8),-3.0,9.3,3.7,(10.3,6.5)); z=['#...','##.#','.###','..#.']; d=['..#..','.###.','##.##','.###.','..#..']; o=['#.']; T_='c_top'
    y=isle([(22,o,'cream'),(20,z,'cream'),(15,o,'must'),(13.5,d,'cream'),(8,o,'must'),(6,z,'cream')]); ya=isle([(-3,o,'cream'),(-5,z,'cream'),(-10,o,'must'),(-12,d,'cream'),(-18,o,'must')])
    return [(sh,T_,1,pat(loc(b),y)),ribs(b,sh,T_,-5,-.8,-1),neckrib(b,T_,0,1.3,3.9)]+sleeves(b,T_,(3.9,3.5),2,ya,T_,2.4,-1)
def t_kasa(b):
    """大きいTシャツ。背中に傘、下に横縞の長袖"""
    sh,hem=drape(b,-8.5,(9.7,6.2),(10.4,7.2),(10.9,7.9),6.9,3.9); k=decal(KASA,dict(p='neon',q='burg',w='paper',t='scarf'),12); fr=decal(['.p.','ppp','.w.','.w.'],dict(p='neon',w='paper'),17,False,-4.4); T_='c_top'
    p=[(sh,T_,1,pat(loc(b),also(k,fr))),ribs(b,sh,T_,hem-1,hem+1.1,0),neckrib(b,T_,1)]+sleeves(b,'navy',(3.4,3.1),2,border('paper',4.4,2.0))
    return p+[(capsule(S*.86+el*.14,S+(el-S)*.92,4.2,5.0),T_,1) for S,el,h_,f in b.arms]
def t_disc(b):
    """パーカー。背中に溶けるレコード。フードは帽子の側(h_hood かぶる / h_hoodd 下ろす)"""
    C=lambda f:put(f,b.root,b.Rc); T_='c_top'; sh=shell(b,(8.7,6.3),-5.6,10.0,3.9,(11.2,7.1))
    return [(sh,T_,0,pat(loc(b),disc)),ribs(b,sh,T_,-7.5,-3.0,-1),on(sh,C(box((0,-8,5.4),(5.4,5,3.2),.8)),T_,1)]+[on(sh,C(put(box((0,0,0),(.55,5,3.2)),(s*4.8,-8,5.4),rot(1,s*24))),T_,-2) for s in(-1,1)]+[on(sh,C(box((s*1.6,-8,16.0),(.45,5,4.0))),'tee',1,.5) for s in(-1,1)]+sleeves(b,T_,(4.3,3.9),2,None,T_,2.4,-1)
def t_naka(b):
    """短い中綿。肩だけ生成り"""
    C=lambda f:put(f,b.root,b.Rc); T_='c_top'; g=loc(b); s0=shell(b,(8.6,6.4),-.8,9.8,3.9,(10.6,7.0)); sh=cut(quilt(s0,g),C(box((0,-10,12),(.5,7,26))))
    p=inner(b,-4.0,(9.9,5.9))+[(sh,T_,0,pat(g,lambda Q,m,l:dye(m,l,Q[:,2]>13.2,'cream'))),(C(cut(cylinder((0,-.4,24.6),5.6,2.3,rd=1.2),cylinder((0,-.4,25.6),4.0,4),box((0,-9,24),(.6,6,6)))),'cream',0),on(s0,C(box((0,-9,10),(.6,6,14))),'metal',0,.6),on(sh,C(box((5.6,-9,17.2),(1.5,6,1.2))),'rust',1,.4)]
    for i,(S,el,h_,f) in enumerate(b.arms): a=arml(b,i); p+=[(quilt(blend(1,capsule(S*.86+el*.14,el,4.0,4.1),capsule(el,h_-f*2.6,4.0,3.4)),a,5.0,1.3),T_,0,pat(a,lambda Q,m,l:dye(m,l,Q[:,2]>-5,'cream'))),(blend(.6,capsule(h_-f*2,h_,1.6),ellipsoid(h_+f*1.6,(1.7,1.9,2.2))),SK),(capsule(h_-f*3.4,h_-f*1.8,3.0),'black',1)]
    return p
def t_line(b):
    """線の入ったジャージ。背中に雨の字"""
    C=lambda f:put(f,b.root,b.Rc); T_='c_top'; sh=shell(b,(8.2,6.0),-2.4,9.6,3.8,(10.4,6.8)); yk=lambda Q,m,l:dye(*dye(m,l,Q[:,2]>19.5,'paper'),np.abs(Q[:,2]-19.2)<.7,'brick')
    return [(sh,T_,1,pat(loc(b),also(yk,decal(AME,dict(n='paper'),12.8)))),ribs(b,sh,T_,-4.4,-.4,-1),on(sh,C(box((0,-9,11),(.55,6,13))),'paper',0,.45),(C(cut(cylinder((0,-.4,24.4),4.5,2.0,rd=.6),cylinder((0,-.4,25.4),3.2,4))),'brick',0)]+sleeves(b,T_,(3.8,3.5),2,lambda Q,m,l:dye(m,l,np.abs(np.abs(Q[:,1]-.2)-1.3)<.6,'paper'),T_,2.2,-1)
# ---- 靴、帽子、小物 ----
SHO=blend(.8,ellipsoid((0,-3.2,-1.6),(2.6,5.4,1.9)),ellipsoid((0,.6,-.8),(2.3,2.8,2.5)))
def shoes(b,kind,m='c_shoe'):
    out=[]
    for hp,kn,an,R in b.legs:
        A=lambda f,mm,l=0:out.append((put(f,an,R),mm,l))
        if kind=='boots': bt=blend(1.2,grow(SHO,.75),capsule((0,.4,7.2),(0,.3,-.5),3.25,2.9)); A(bt,m); A(both(grow(bt,.3),lambda Q:Q[:,2]+2.9),m,-2); A(both(grow(bt,.3),lambda Q:np.abs(Q[:,2]-6.6)-.9),m,1)
        elif kind=='chunky':
            f=blend(1,ellipsoid((0,-3.0,-1.0),(3.3,6.2,2.7)),ellipsoid((0,1.0,.3),(3.0,3.5,3.4))); A(f,m); A(both(blend(.6,grow(f,.55),box((0,-1.4,-2.8),(3.2,6.2,1.0),.6)),lambda Q:Q[:,2]+1.7),'tee',1); A(both(grow(f,.35),box((0,-1.6,.2),(5,1.0,1.2))),'neon',1)
        else: A(SHO,m); A(both(grow(SHO,.3),lambda Q:Q[:,2]+2.5),m,1); A(both(grow(SHO,.3),box((0,2.6,-.2),(1.2,1.2,1.3))),'rust')
    return out
under=lambda b,z:[curls(b,'hairK',below=z)]
def fringe(b,z): f=curls(b,'hairK')[0]; return [(both(f,put(lambda Q:Q[:,2]-z,b.head,b.Rn)),'hairK')]
def headwear(b,k):
    h=lambda f,m,l=0:(put(f,b.head,b.Rn),m,l); M='c_hat'
    if k=='curls': return [curls(b,'hairK')]
    if k in('beanie','cap'): return hat(b,k)+under(b,dict(beanie=1.2,cap=2.1)[k])
    if k=='beret': return [h(put(ellipsoid((0,0,0),(7.6,7.3,2.9)),(-1.0,1.2,5.4),rot(1,-13)),M),h(sphere((-1.8,1.2,8.6),.8),M,-1),h(both(ellipsoid((0,.6,1.2),(5.9,6.5,6.3)),lambda Q:np.maximum(3.7-Q[:,2],Q[:,2]-6.4)),'hairK')]+fringe(b,3.6)
    if k=='bucket': return [h(both(ellipsoid((0,.6,1.2),(6.0,6.6,6.4)),lambda Q:np.maximum(1.8-Q[:,2],Q[:,2]-6.9)),M),h(cut(cone((0,.4,.2),9.4,5.9,3.4),cone((0,.4,-.8),9.0,5.5,3.4)),M,-1)]+fringe(b,1.4)+under(b,1.6)
    if k=='hoodd': return [(put(blend(1.5,ellipsoid((0,4.0,-6.4),(6.6,4.0,3.5)),ellipsoid((0,1,-8.2),(5.8,5.0,2.1))),b.head,b.Rc),'c_top',1)]
    if k=='hood':
        face_=ellipsoid((0,-7.4,-.4),(5.3,8.6,6.7)); hd=cut(blend(3.0,ellipsoid((0,1.0,.8),(6.9,7.1,7.5)),ellipsoid((0,6.2,3.4),(3.0,3.8,3.4)),ellipsoid((0,1.8,-6.8),(8.2,6.8,5.0))),face_)
        return [h(hd,'c_top'),h(both(grow(hd,.35),ellipsoid((0,-7.4,-.4),(6.1,8.8,7.5))),'c_top',-2),h(both(grow(hd,.3),box((0,8,2),(.45,9,9))),'c_top',-1),h(blend(.6,ellipsoid((0,-1.2,2.6),(5.5,5.0,4.9)),sphere((-3.0,-4.9,3.6),2.0),sphere((.2,-5.5,4.0),2.1),sphere((3.3,-4.7,3.4),1.9)),'hairK')]
def acc(b,k):
    if k=='phones': N=lambda f,mm,l=0:(put(f,b.neck,b.Rc),mm,l); return [N(cut(cylinder((0,1.4,-.4),7.2,1.1),cylinder((0,1.4,-.4),5.9,3),box((0,-9,0),(12,7,5))),'metal',1)]+[N(cylinder((s*5.0,-4.4,-2.4),2.8,1.3,axis=1,rd=.5),'teal',1) for s in(-1,1)]
    n=V(.62,0,.78); C=lambda f:put(f,b.root,b.Rc); sh=grow(shell(b,(8.6,6.4),-.8,9.6,3.9,(10.6,7.0)),1.2); return [(both(grow(sh,.5),C(lambda Q:np.abs(Q@n-10.6)-.95)),'black',1),(C(put(box((0,0,0),(4.4,2.2,3.3),1.0),(6.2,-7.6,3.2),rot(2,24))),'black',2),(C(put(box((0,-2.2,1.2),(3.6,.5,.5)),(6.2,-7.6,3.2),rot(2,24))),'metal',1)]
TOP=dict(nel=t_nel,boa=t_boa,suka=t_suka,ami=t_ami,kasa=t_kasa,disc=t_disc,naka=t_naka,line=t_line,**{k:(lambda b,k=k:striped(b,top(b,SK,k))) for k in('shirt','parka','coat')},tee=t_tee)
def shorts(b,m='c_bot'):
    """半ズボン。裾はまっすぐ切る"""
    out=[q for q in legs(b,SK,'c_shoe','shorts') if q[1] not in('c_shoe','rust',m)]
    for i,(hp,kn,an,R) in enumerate(b.legs):
        sd=(-1,1)[i]; g=legl(b,i); L=np.linalg.norm(kn-hp)*.74; tr=both(capsule(hp,kn,5.1,6.0),lambda P,g=g,L=L:-(g(P)[:,2]+L)); out+=[(tr,m),(*on(tr,lambda P,g=g,L=L:np.abs(g(P)[:,2]+L-1.8)-.45,m,-1),),on(tr,put(box((sd*4.9,0,-7),(.6,2.6,.5)),hp,b.Rh),m,-2)]
    return out
BOT=dict(shorts=shorts,wide=lambda b:pants(b,'c_bot',5.3,4.7,5.2,1.8,stack=False,cuff=3.0),slim=lambda b:pants(b,'c_bot',5.0,3.6,3.1,2.2),
 loose=lambda b:pants(b,'c_bot',5.8,5.3,5.9,1.6),cargo=lambda b:pants(b,'c_bot',5.8,5.4,6.0,1.6,cargo=True),camo=lambda b:pants(b,'c_bot',5.8,5.3,5.9,1.6,camo(['',None,'sand','plant','hairB']),cargo=True),cord=lambda b:pants(b,'c_bot',5.4,4.8,5.0,2.0,cord(),stack=False),track=lambda b:pants(b,'c_bot',5.5,4.9,5.2,1.6,line='paper'))
HAT=('curls','beanie','cap','beret','bucket','hood','hoodd')
NAMES_=['body']+['t_'+k for k in TOP]+['b_'+k for k in BOT]+['s_'+k for k in('sneaker','boots','chunky')]+['h_'+k for k in HAT]+['a_phones','a_bag']
def layer(b,name,pose):
    """(焼く部品, 影だけの部品)"""
    k,_,s=name.partition('_'); KEEP['b']=b
    if name=='body': return head(b,SK)+held(b,pose),[]
    if k=='t': return TOP[s](b),head(b,SK)
    if k=='b': return BOT[s](b),[q for q in top(b,SK,'parka')]
    if k=='s': return shoes(b,s),[(capsule(kn,an+V(0,0,4),4.6),'c_bot') for hp,kn,an,R in b.legs]
    if k=='h': return headwear(b,s),[]
    return acc(b,s),head(b,SK)
CLIPS=BP.CL['clerk']; JOBS=[(c,i) for c in CLIPS for i in range(CLIPS[c][0])]; CW,CH,CO=BP.CW,BP.CH,BP.CO
def frame(a):
    name,c,i=a; n,yaw,f=CLIPS[c]; pose=f(i,n); pose['snap']=yaw; b=Body(pose,hip=44.3); q,occ=layer(b,name,pose); st=()
    if name=='body':
        mouth=pose.get('mouth') or ([0,1,2,1][i] if 'talk' in c else 0); st=face(b,SK,mouth=mouth,blink='groove' in c or bool(pose.get('blink')))
    im,z=bake_index(q,(CW,CH),CO,yaw=yaw,stamps=st,occ=occ,depth=True)
    if name=='body':
        if 'cig' in pose: o=im.copy(); BP.cig(im,pose,yaw); z[im!=o]=254
        if pose.get('umb'): t=bake_index(KEEP['canopy'],(CW,CH),CO,yaw=yaw); im=np.where(t>0,t,im); z=np.where(t>0,255,z)
    return im,z
MO=BP.MOODS
def fportrait(a):
    name,mood=a; L=dict(LOOK['clerk']); yaw=L.pop('yaw'); pose=dict(front=3.5,nod=dict(shut=-6,sad=-8,wow=3).get(mood,0),cock=2); b=Body(pose,hip=44.3); q,occ=layer(b,name,pose); k,_,s=name.partition('_'); sc=4.3
    N=lambda f,m,*l:(put(f,b.neck,b.Rc),m,*l); ring=N(cut(cylinder((0,-.4,-3.6),3.4,.7,rd=.3),cylinder((0,-.4,-3.6),2.5,3)),'c_in',2)
    if name=='body': q=q+features(b,mood=mood,**L)
    if name=='h_curls': q=[p for p in clerk_head([],b,mood,'none') if p[1]=='hairK']
    if k=='t':
        q=[((p[0],p[1],(p[2] if len(p)>2 else 0)+1,*p[3:]) if p[1]=='c_in' else p) for p in q]
        if s in('shirt','tee','parka','coat'): q+=[p for p in clerk_head([],b,mood,s) if p[1]!='hairK']
        elif s in('nel','boa','naka'): q+=[ring]
    im,z=bake_index(q,(96,104),(48,104*.47+b.head[2]*sc*np.cos(np.radians(3))),yaw=yaw,pitch=3,scale=sc,ss=3,key=(-.55,-.7,.55),rim=(.95,.35,.2),toon=(.12,.42,.78),occ=occ,depth=True)
    return im,z
OUT=BP.OUT
def fkeeper(a):
    """三階の服屋の店番: 桃色に染めた髪、黒いパーカー、首にヘッドホン"""
    c,i=a; n,yaw,f=BP.CL['keeper'][c]; pose=f(i,n); pose['snap']=yaw; b=Body(pose,hip=42.5,torso=23.5,sh=7.8); q=pants(b,'c_bot',5.6,5.1,5.6,1.6)+shoes(b,'chunky')+head(b,SK)+TOP['disc'](b)+headwear(b,'hoodd')+[locks(b,'neon',11,24,r=(5.9,6.5),low=(-6.2,-3.8),front=2.7,flick=1.0,w=(1.8,.5))]+acc(b,'phones')
    im=bake_index(q,(CW,CH),CO,yaw=yaw,stamps=face(b,SK,mouth=[0,1,2,1][i] if c=='talk' else 0)); m=im.copy()
    for s,t in dict(c_top='black',c_bot='sand',c_shoe='tee').items(): k=(im>=START[s])&(im<START[s]+5); m[k]=im[k]-START[s]+START[t]
    return m
def keep(F,cols,path):
    h,w=F[0][0].shape; n=-(-len(F)//cols); A=np.zeros((n*h,cols*w,3),'u1')
    for i,(im,z) in enumerate(F): y,x=i//cols*h,i%cols*w; A[y:y+h,x:x+w,0]=im; A[y:y+h,x:x+w,1]=np.where(im>0,z,0)
    Image.fromarray(A).save(path,optimize=True)
if __name__=='__main__':
    A=sys.argv[1:]; only=[a[2:] for a in A if a.startswith('--')]; W=[a for a in A if a[:2]!='--'] or NAMES_
    if A==['keeper']:
        from shop import save
        save(np.hstack([fkeeper(a) for a in [('idle',i) for i in range(4)]+[('talk',i) for i in range(4)]]),OUT+'/sanban.png'); sys.exit()
    with Pool(7) as p:
        for w in W:
            t=time.time()
            if only!=['face']: keep(p.map(frame,[(w,c,i) for c,i in JOBS],2),8,f'{OUT}/w_{w}.png')
            if only!=['body'] and w[0] not in 's' and w[:2]!='b_': keep(p.map(fportrait,[(w,m) for m in MO],1),6,f'{OUT}/wf_{w}.png')
            print(w,round(time.time()-t,1),flush=True)
