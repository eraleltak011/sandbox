"""スケボーに乗る店員を焼く。python skater.py save | sheet 出力.png | one しぐさ 番号 出力.png | strip しぐさ 出力.png | gif しぐさ 出力.gif
人物の部品は amayadori/tools の people.clerk() と同じ(shirt, wide, curls)。板(デッキ、トラック、ウィール)をここで足す。
世界の座標: x=進む向き(画面の右)、y=奥、z=上。体は phi 度だけ進む向きへ回して立つ(0 でカメラに正面、90 で真横)。"""
import sys,os,json,warnings
warnings.filterwarnings('ignore')   # numpy の行列の積が出す、害のない警告を止める
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','..','amayadori','tools'))
import figure
from people import *
from multiprocessing import Pool
# 板が体から遠く離れるコマ(転ぶ)でも部品を落とさないよう、下見の格子を広げる(figure.py は書き換えず、読みこんだ後で差し替える)
_g=np.meshgrid(np.arange(-72,73,4.),np.arange(-72,73,4.),np.arange(-6,118,4.),indexing='ij'); figure._GRID=np.stack([_g[1].ravel(),_g[0].ravel(),_g[2].ravel()],1)
OUT=os.path.join(HERE,'..','assets'); CW,CH,OX,OY,COLS=96,112,48,104,8; PITCH=5; T=2*np.pi; S,C=np.sin,np.cos
# ---- 板 ---- 板の座標: x=長さ(ノーズが+)、y=幅、z=上。z=0 がウィールの下
BL,BW,AX,WR,KICK,KS=14.0,3.7,7.4,2.0,8.8,.42; TOP=5.7
kick=lambda s:max(abs(s)-KICK,0)*KS
def board_parts(c,R):
    def warp(f): return lambda P:f(np.column_stack([P[:,0],P[:,1],P[:,2]-np.maximum(np.abs(P[:,0])-KICK,0)*KS]))*.92
    plan=box((0,0,0),(BL,BW,30),3.3); slab=lambda z0,z1:warp(both(plan,lambda P:np.abs(P[:,2]-(z0+z1)/2)-(z1-z0)/2))
    U=lambda f:put(f,c,R); p=[(U(slab(3.7,4.5)),'dark',1),(U(slab(4.5,TOP)),'wood',3)]
    for s in(-1,1):
        p+=[(U(blend(.5,box((s*AX,0,3.2),(1.7,2.0,.5)),cylinder((s*AX,0,WR),.75,3.0,axis=1))),'metal',1)]
        p+=[(U(cylinder((s*AX,w*3.5,WR),WR,1.05,axis=1,rd=.45)),'cream',2) for w in(-1,1)]
    return p
def board_pose(x=0,z=0,pitch=0,pivot='c',y=0,beta=0,roll=0):
    """板の向きと、板の原点(中央の真下、ウィールの下の高さ)。pivot='r' は後ろのウィールが (x,z) に接する、'f' は前"""
    R=rot(2,beta)@rot(1,-pitch)@rot(0,roll)
    if pivot=='c': return V(x,y,z),R
    a=V(-AX if pivot=='r' else AX,0,WR); return V(x,y,z+WR)-R@a,R
# ---- 体 ----
def build(sp):
    """しぐさの指定 sp から (部品, 顔, 焼く向き, 画面の原点, 板の中心の画面位置) を作る"""
    phi=sp.get('phi',30); ix=int(round(sp.get('px',0))); Rw=rot(2,-phi); W=lambda p:Rw@(V(*p)-V(ix,0,0))   # 世界→体の座標
    pose={k:sp[k] for k in('bob','lean','tilt','twist','look','nod','cock','arms','sway') if k in sp}; pose['snap']=phi
    if 'arms' in pose: pose['arms']=tuple(tuple(q)+(max(q[1],-88)*.9,) if len(q)==3 and q[1]<-40 else q for q in pose['arms'])   # 横へ大きく開く腕は、前腕も外へ向ける
    b=Body(pose,hip=44.3); bd=None; b.Rh=b.Rh@rot(0,.7*pose.get('lean',0))   # シャツのすそを前かがみに合わせて傾ける(まっすぐ垂れると箱に見える)
    if sp.get('board') is not None: bc,bR=board_pose(**sp['board']); bd=(W(bc),Rw@bR)
    legs_=[]; kn_=sp.get('knee',((-.5,-1,0),(.7,-1,0)))
    for i,f in enumerate(sp['feet']):
        hp=b.legs[i][0]
        if f[0]=='b': _,s,yw,*r=f; lift=r[0] if r else 0; tl=r[1] if len(r)>1 else 0; w=r[2] if len(r)>2 else 0; R=bd[1]@rot(2,yw)@rot(0,tl); an=bd[0]+bd[1]@V(s,w,TOP+3.4+kick(s)+lift)
        else: _,x,y,z,yw,*r=f; tl=r[0] if r else 0; R=Rw@rot(2,yw)@rot(0,tl); an=W((x,y,3.4+z))
        d=an-hp; L=np.linalg.norm(d)
        if L>41.2: an=hp+d/L*41.2
        legs_.append((hp,ik(hp,an,21.5,20,Rw@V(*kn_[i])),an,R))
    b.legs=legs_
    p=legs(b,'skinA','c_shoe','wide')+head(b,'skinA')+top(b,'skinA','shirt')+[curls(b,'hairK')]
    st=face(b,'skinA',mouth=sp.get('mouth',0),blink=sp.get('blink',False))
    if 'G' in sp:   # 転ぶコマ: 体ごと前へ回す(腰が軸)。いちばん低い所を地面に置く
        R=rot(0,sp['G']); piv=b.root; J=[(a[2],3.5) for a in b.legs]+[(a[1],5) for a in b.legs]+[(b.root,6.8),(b.chest,6.5),(b.head,7.2)]+[(a[2],2.4) for a in b.arms]+[(a[1],3.4) for a in b.arms]+[(a[0],4.2) for a in b.arms]
        lo=min((piv+R@(q-piv))[2]-r for q,r in J); at=piv-R@piv-V(0,0,lo-sp.get('gz',0))
        p=[(put(q[0],at,R),*q[1:]) for q in p]; flip=abs(R[2,2])<.7; st=[(at+R@pos,R@V(*nn),hh if flip else ww,ww if flip else hh,c) for pos,nn,ww,hh,c in st]
    bxy=None
    if bd: p=p+board_parts(*bd); cw=sp['board_c']=board_pose(**sp['board']); m=cw[0]+cw[1]@V(0,0,4.1); a=np.radians(PITCH); bxy=[int(round(OX+m[0])),int(round(OY-(m[1]*S(a)+m[2]*C(a))))]
    return p,st,phi,(OX+ix,OY),bxy
# ---- しぐさ ----
def ride(**k):
    """板の上の基本の構え: ひざを曲げ、腰を落とし、肩を進む向きへ開く"""
    d=dict(phi=34,px=-1,bob=-9,lean=13,twist=-16,look=20,board=dict(),feet=[('b',-9.2,6),('b',5.6,26)],arms=((-12,-24,38),(24,-30,34))); d.update(k); return d
def idle(i,n):
    br=.5*(1-C(T*i/n)); return dict(phi=42,px=-3,bob=-2.2-.6*br,lean=3,twist=-8,look=16,tilt=1.5,board=dict(x=7),feet=[('g',-7.5,-6.5,0,30),('b',-2.5,50)],knee=((-.2,-1,0),(1,-.6,0)),arms=((2,-8,16+3*br),(10,-10,26)))
PUSH=[  # 蹴る足(手前): x, 高さ, かかとの上がり / 腰の上下 / 前かがみ / 腕の振り
 (9,0,-6, -6.5,19, 1.0),(1,0,0, -8,21, .5),(-9,0,8, -8,24, -.3),(-21,2.2,38, -6.5,28, -1.0),
 (-22,6.5,50, -5,25, -.9),(-11,7,30, -4.5,21, -.3),(1,5,8, -4.5,18, .5),(8,2.5,-10, -5.5,17, 1.0)]
def push(i,n):
    x,z,t,bob,lean,a=PUSH[i]; return dict(phi=62,px=0,bob=bob,lean=lean,twist=-9*a,look=8,nod=-lean*.45,board=dict(x=3),feet=[('g',x-3,-7.5,z+max(t,0)*.07,82,t),('b',2.6,74)],knee=((1,-.2,0),(1,-.15,0)),arms=((28*a+6,-10,30+8*max(a,0)),(-30*a+8,-12,34+10*max(-a,0))))
def cruise(i,n): u=[0,1,2,1][i]; return ride(bob=-9-u,arms=((-12-2*u,-24,38),(24+2*u,-30,34)))
def crouch(i,n): return ride(bob=[-16.5,-21.5][i],lean=[24,32][i],nod=[-8,-12][i],arms=([(-28,-20,30),(-46,-16,22)][i],[(2,-22,40),(-22,-18,30)][i]))
OLL=[  # 板(置き方) / 足(後ろ, 前) / 腰 / 前かがみ / 腕
 (dict(x=-AX,z=0,pitch=33,pivot='r'),('b',-11.6,6),('b',3.2,26),-7,16,((16,-88,24),(28,-92,22))),
 (dict(z=8,pitch=38),('b',-11.2,6,2.0),('b',8.2,30,.6),2,16,((24,-112,16),(30,-116,16))),
 (dict(z=18.5,pitch=18),('b',-10.4,6,.8),('b',9.6,28),6.5,22,((24,-118,14),(30,-120,14))),
 (dict(z=26,pitch=0),('b',-9.4,6),('b',7.4,26),9,27,((20,-104,18),(30,-106,18))),
 (dict(z=26.5,pitch=-5),('b',-9.2,6),('b',6.6,26),9,25,((14,-96,18),(28,-98,18))),
 (dict(z=19,pitch=-4),('b',-9.2,6),('b',6.0,26),6,20,((6,-84,22),(26,-86,22))),
 (dict(z=9.5,pitch=-2),('b',-9.2,6),('b',5.6,26),2.5,16,((0,-68,28),(26,-70,26))),
 (dict(z=1.5,pitch=0),('b',-9.2,6),('b',5.6,26),-3,14,((-6,-52,34),(26,-54,30)))]
def ollie(i,n): bd,f0,f1,bob,lean,a=OLL[i]; return ride(board=bd,feet=[f0,f1],bob=bob,lean=lean,arms=a,nod=-lean*.35)
def land(i,n): return ride(bob=[-21,-15.5,-11][i],lean=[31,23,16][i],nod=[-12,-8,-3][i],arms=([(-6,-62,26),(-10,-44,32),(-12,-30,36)][i],[(30,-64,24),(28,-46,30),(24,-34,33)][i]))
def grind(i,n): w=[0,1,0,-1][i]; return ride(bob=-13.5+.8*abs(w),lean=17,tilt=-3+3.5*w,twist=-12,board=dict(pitch=1.5*w),arms=((-22+8*w,-66-9*w,18),(34+8*w,-68+9*w,18)))
def manual(i,n): w=[0,1,0,-1][i]; return ride(px=-3,bob=-11,lean=15,tilt=-5+1.5*w,board=dict(x=-AX,z=0,pitch=13+2.5*w,pivot='r'),feet=[('b',-10.6,6),('b',6.6,26)],arms=((-30+8*w,-58,20),(52-8*w,-56,22)))
BAIL=[
 dict(phi=64,px=-7,bob=-5,lean=30,nod=-18,look=4,board=dict(x=9),feet=[('g',-13,-4,0,84,18),('g',-1,2,5,84,-8)],knee=((1,-.2,0),(1,-.1,0)),arms=((128,-34,18),(-52,-40,26)),mouth=1),
 dict(phi=68,px=-6,bob=-3,lean=20,nod=-26,G=44,gz=2.5,board=dict(x=18),feet=[('g',-4,-4,0,88,30),('g',-2,3,0,88,-20)],knee=((1,0,0),(1,0,0)),arms=((104,-20,10),(86,-24,14)),mouth=1),
 dict(phi=70,px=-5,bob=-12,lean=18,nod=-10,G=82,gz=2,board=dict(x=25),feet=[('g',-6,-4,0,90,30),('g',2,3,0,90,0)],knee=((1,0,0),(1,0,0)),arms=((98,-14,22),(84,-18,30)),mouth=1),
 dict(phi=70,px=-3,bob=-21,lean=40,nod=36,G=162,gz=1,board=dict(x=30),feet=[('g',15,-4,9,90,10),('g',13,3,13,90,10)],knee=((1,0,0),(1,0,0)),arms=((60,-30,70),(50,-30,70)),blink=True),
 dict(phi=70,px=-1,bob=-21,lean=36,nod=26,G=216,gz=1,board=dict(x=31),feet=[('g',15,-4,8,90,0),('g',17,3,3,90,0)],knee=((1,0,0),(1,0,0)),arms=((50,-50,50),(40,-50,50)),blink=True),
 dict(phi=68,px=-8,bob=-20,lean=26,nod=14,G=286,board=dict(x=31.8),feet=[('g',10,-4,0,88,-10),('g',15,3,3,88,-10)],knee=((1,0,0),(1,0,0)),arms=((20,-56,30),(8,-56,30)),blink=True),
 dict(phi=58,px=-12,bob=-37.5,lean=-16,nod=14,G=0,board=dict(x=32),feet=[('g',13,-7,0,70,-14),('g',17,-1,0,70,-10)],knee=((.2,-.2,1),(.2,-.1,1)),arms=((-46,-26,8),(-42,-22,10)),blink=True,mouth=1),
 dict(phi=56,px=-12,bob=-37.5,lean=5,nod=12,cock=6,G=0,board=dict(x=32),feet=[('g',12,-7,0,66,-12),('g',17,-1,0,66,-8)],knee=((.2,-.2,1),(.2,-.1,1)),arms=((-36,-24,8),(128,-30,112,30)),blink=True)]
def bail(i,n): return dict(BAIL[i])
CLIPS=dict(idle=(4,idle),push=(8,push),cruise=(4,cruise),crouch=(2,crouch),ollie=(8,ollie),land=(3,land),grind=(4,grind),bail=(8,bail),manual=(4,manual))
def frame(a):
    c,i=a; n,f=CLIPS[c]; p,st,yaw,org,bxy=build(f(i,n)); return bake_index(p,(CW,CH),org,yaw=yaw,pitch=PITCH,stamps=st),bxy
def bake(names=None):
    L=[(c,i) for c in (names or CLIPS) for i in range(CLIPS[c][0])]
    with Pool(8) as p: return L,p.map(frame,L,1)
def grid(F,cols=COLS): F=list(F); F+=[np.zeros((CH,CW),int)]*(-len(F)%cols); return np.vstack([np.hstack(F[r:r+cols]) for r in range(0,len(F),cols)])
if __name__=='__main__':
    from palette import view
    cmd=sys.argv[1]
    if cmd=='one': img,b=frame((sys.argv[2],int(sys.argv[3]))); view(img,4).save(sys.argv[4]); print(b)
    elif cmd in('strip','gif'):
        L,R=bake(sys.argv[2].split(','))
        if cmd=='strip': view(grid([r[0] for r in R],len(R)),3).save(sys.argv[3])
        else: fr=[view(r[0],3) for r in R]; fr[0].save(sys.argv[3],save_all=True,append_images=fr[1:],duration=int(sys.argv[4]) if len(sys.argv)>4 else 90,loop=0)
    else:
        L,R=bake(); F=[r[0] for r in R]; sh=grid(F)
        if cmd=='sheet': view(sh,3).save(sys.argv[2])
        elif cmd=='save':
            os.makedirs(OUT,exist_ok=True); Image.fromarray(sh.astype('u1'),'L').save(OUT+'/skater.png',optimize=True); q={}; o=0
            for c in CLIPS: q[c]=[o,CLIPS[c][0]]; o+=CLIPS[c][0]
            json.dump(dict(cw=CW,ch=CH,ox=OX,oy=OY,cols=COLS,clips=q,board=[r[1] for r in R]),open(OUT+'/skater.json','w'),separators=(',',':')); print(len(F),'frames',sh.shape)
