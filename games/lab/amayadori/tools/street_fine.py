"""D: 全部を細かく。F の上に、残した物の面の中へ中間の色・材のむら・角の光を足す。1〜2ドットの線、文字、灯りはそのまま"""
import warnings; warnings.filterwarnings('ignore')
from fine_street import *
C=LUT.astype(float); LL=C@np.array([.3,.59,.11]); nz=__import__("fine_street")._n
SKIP={'neon','lamp','vu','eye','skinA','skinB','skinC'}; POOL=[i for i in range(1,len(C)) if (i-1)//5<len(N) and N[(i-1)//5] not in SKIP and not N[(i-1)//5].startswith('c_')]
def auto(m):   # 材の5段のあいだに、いちばん近い中間色を1つずつ入れた9段
    o=[]
    for l in range(5):
        a=idx(m,l); o.append(a)
        if l<4: mid=(C[a]+C[a+1])/2; c=min(POOL,key=lambda i:np.abs(C[i]-mid).sum()+(0 if LL[a]<=LL[i]<=LL[a+1] else 99)); o.append(c if np.abs(C[c]-mid).sum()<34 else a)
    return np.array(o)
def erode(k): return k&np.roll(k,1,0)&np.roll(k,-1,0)&np.roll(k,1,1)&np.roll(k,-1,1)
def grow(k): return k|np.roll(k,1,0)|np.roll(k,-1,0)|np.roll(k,1,1)|np.roll(k,-1,1)
TEX=dict(metal=lambda:nz(1.6,11,401)*.9+nz(5,4,402)*.8, wood=lambda:nz(12,1.2,403)*1.2+nz(4,3,404)*.5, wood2=lambda:nz(12,1.2,405)*1.1+nz(4,3,406)*.5, paper=lambda:nz(5,4,407)*.9+nz(2,2,408)*.5, cream=lambda:nz(5,4,409)*.9+nz(2,2,410)*.5,
 dark=lambda:nz(5,5,411)*.9+nz(2,2,412)*.5, black=lambda:nz(5,5,413)*.6, night=lambda:nz(30,3,414)*.9+nz(9,1.6,415)*.4-.2, navy=lambda:nz(2.4,10,416)*.8+nz(5,4,417)*.5, teal=lambda:nz(3,12,418)*.8+nz(6,4,419)*.6, stock=lambda:nz(7,3,420)*1.1+nz(2.4,2,421)*.6, rust=lambda:nz(4,3,422)*1.1)
def enrich(o,k0):
    r=o.copy(); m=mat(o); l=lev(o)
    for i,n in enumerate(N):
        if n in SKIP or n.startswith('c_') or n.startswith('hair'): continue
        k=k0&(m==i)
        if k.sum()<12: continue
        body=grow(erode(m==i))&k                     # 3ドット以上の幅がある面だけ
        R=auto(n) if n not in('night','brass','must') else np.array([idx(n,min(4,(j+1)//2)) for j in range(9)]); t=TEX.get(n,lambda:nz(5,4,430)*.9+nz(2.4,2,431)*.5)()
        up=body&~(np.roll(m==i,1,0)&np.roll(m==i,1,1)); dn=body&~(np.roll(m==i,-1,0)&np.roll(m==i,-1,1))
        v=l*2+t+up*.7-(dn&~up)*.8; r[body]=R[np.clip(np.floor(v[body]+.5),0,8).astype(int)]
    for _ in range(2):                                # 孤立した1ドットを消す
        nb=np.stack([np.roll(r,d,(0,1)) for d in((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,1),(-1,1),(1,-1))]); z=(r!=o)&((nb!=r).sum(0)>=8); r[z]=o[z]
    return r
ROAD=R_('black0 black1 stock0 floor0 stock1 floor1 stock2 floor2 wall23 floor3 cream1 floor4 cream2'); ROADC=R_('black1 night1 dark2 dark3 wall1 metal1 wall2 wall3 metal2 paper2 metal3')
def road(o):
    r=o.copy(); m=mat(old); rl=LL[ROAD]; k=(Y>=172)&np.isin(m,[N.index(q) for q in('stock','wall2','floor','wood2','black','cream','sand','knit','wood')])
    base=np.interp(blur(LL[old],.45),rl,np.arange(len(rl))); g=nz(2.6,1.5,501)*.9+nz(8,2.2,502)*.8+nz(1.3,1.1,503)*.35; calm=np.clip(1-np.abs(Y-198)/13,0,1); v=base+g*(.8-.62*calm)
    st=(XI//26); cb=(Y>=173)&(Y<179); v=np.where(cb,base+rnd(st,41)*.55+nz(4,2,504)*.9+np.where(Y<174,.8,0)-np.where(Y>177,.8,0)-np.where((XI+7)%26==0,1.6,0),v)
    kc=(Y>=173)&(Y<207)&np.isin(m,[N.index('metal'),N.index('wall')])&(X>150)&(X<242); rc=LL[ROADC]; vc=np.interp(blur(LL[old],.8),rc,np.arange(len(rc)))+g*.75; r[kc]=np.array(ROADC)[np.clip(np.floor(vc[kc]+.5),0,len(ROADC)-1).astype(int)]
    line=np.isin(m,[N.index('black')])&(Y>=172); k&=~line; r[k]=ROAD[0]*0+np.array(ROAD)[np.clip(np.floor(v[k]+.5),0,len(ROAD)-1).astype(int)]
    # 石つぶの光: 2〜3ドットの短い筋
    rs=np.random.RandomState(5)
    for _ in range(240):
        x,y=rs.randint(0,W-4),rs.choice([181,182,183,184,185,186,187,208,209,210,211,212,213,214]); q=slice(x,x+rs.randint(2,4)); 
        if k[y,q].all(): r[y,q]=np.where(LL[r[y,q]]<70,shift(r[y,q],1),r[y,q])
    # 水たまり: 上の絵を縦に縮めて映す。横に長い塊だけ、1段暗く
    pud=(np.isin(m,[N.index('night'),N.index('navy')])&(Y>179)); pud=grow(pud); wide=nz(34,2.0,505)
    for y in range(181,216):
        sy=int(171-(y-179)*3.0)
        if sy<58: break
        row=np.roll(o[sy],int(round(np.sin(y*1.7)*1.4))); row=row[(XI[0]//3)*3+1 if W%3==0 else XI[0]]; L=np.convolve(LL[row],np.ones(7)/7,'same')
        kp=((pud[y])|((wide[y]>.55)&k[y]&~((Y[y]>192)&(Y[y]<203))))&(L>30)&~np.isin(mat(row),[N.index(q) for q in('black','stock','wall2','wood2','dark','lamp','neon')]); kp&=(LL[old[y]]<75)
        z=shift(row,-1); z=np.where(LL[z]>95,shift(z,-1),z); r[y][kp]=z[kp]
    e=pud&~np.roll(pud,1,0)&k; r[e]=idx('metal',1)
    return r
def dense():
    f=build(); s,_=scene(); s.r[~(box(380,46,132,17)|box(370,34,150,8)|box(372,42,148,4))]=-1; f=s.bake(f)       # 看板と軒は描き直したほう
    pt=blur((f!=old)*1.,1.6)>.42; d=enrich(f,(f==old)&(Y<172)&~pt); d=road(d)
    # 店内の壁: 明るい筋をやめて F の塗りに戻す
    b=(box(763,87,104,39)|box(888,90,26,36)|box(389,105,56,44)|box(453,105,32,41))&(M('brass')|np.isin(mat(d),[N.index(q) for q in('brass','must','vu')])); d[b]=f[b]
    # 街灯: 元の絵で光っている三角の中だけ1段上げ、外との境をはっきりさせる
    cx=601; w=9+(Y-46)*.62; cone=(np.abs(X-cx)<w)&(Y>=46)&(Y<166)&(X>561)&(X<636); wood=np.isin(mat(d),[N.index(q) for q in('wood2','wood','stock','knit','floor','wall2','burg','rust')])&~box(614,102,18,26)&~box(624,137,16,14)
    fall=np.clip(1.25-(Y-46)/115,0,1)+nz(5,3,601)*.12; up=cone&wood&(fall>.42); d[up]=shift(d[up],1); return d
