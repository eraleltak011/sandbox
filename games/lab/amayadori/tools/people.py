"""登場人物の服と髪。"""
from figure import *
I=lambda m,l:START[m]+l
KEEP={}
def face(b,skin,eye=True,brow='hairK',mouth=0,blink=False,glasses=False):
    st=[]; n=b.Rn@V(0,-1,0)
    for s in(-1,1): st.append((b.head+b.Rn@V(s*2.7,-5.6,-.6),b.Rn@V(s*.45,-.9,0),1 if blink else 1,1 if blink else 2,I('eye',0) if not blink else I(skin,1)))
    if mouth: st.append((b.head+b.Rn@V(0,-5.4,-4.6),n,2,mouth,I('rust',1)))
    return st
def basic(b,skin,trouser,shoe,tw=3.9,flare=3.6,hem=5,top=99):
    p=[]; KEEP['b']=b
    for hp,kn,an,R in b.legs:
        p+=[(both(blend(1.5,capsule(hp,kn,5.3,tw+.5),capsule(kn,an+V(0,0,hem),tw+.4,flare)),lambda P:P[:,2]-top),trouser)]
        p+=[(put(blend(.8,ellipsoid((0,-3.2,-1.6),(2.6,5.4,1.9)),ellipsoid((0,.6,-.8),(2.3,2.8,2.5))),an,R),shoe),(capsule(an+V(0,0,hem+1),an,2.0),skin)]
    p+=[(capsule(b.neck-b.Rc@V(0,0,3),b.head,2.35),skin),(put(blend(4.2,ellipsoid((0,0,.6),(5.0,5.7,5.9)),ellipsoid((0,-1.6,-3.6),(3.3,3.5,3.5))),b.head,b.Rn),skin,1),(put(ellipsoid((0,-5.6,-1.6),(.8,1.2,1.2)),b.head,b.Rn),skin,1)]
    for s in(-1,1): p.append((put(ellipsoid((s*4.9,.6,-.9),(.9,1.3,1.7)),b.head,b.Rn),skin))
    return p
def torso(b,m,r=(7.6,5.0),hem=2,wide=8.6,shr=3.6):
    mid=lambda z:b.root+b.Rc@V(0,0,z)
    sh=[ellipsoid(S+b.Rc@V(-np.sign(i-.5)*1.2,0,-.6),(shr,shr,shr-.4)) for i,(S,*_) in enumerate(b.arms)]; return (blend(3.4,*sh,put(ellipsoid((0,0,0),(wide,5.2,6.4)),mid(19.5),b.Rc),put(ellipsoid((0,0,0),(r[0],r[1],8)),mid(11),b.Rc),put(ellipsoid((0,0,0),(r[0]-.2,r[1]+.2,6)),mid(hem),b.Rh)),m)
def locks(b,m,seed,n=22,top=(0,1.0,7.2),r=(6.3,6.9),low=(-6,-1),front=1.6,w=(2.0,.55),flick=.6,skip=None):
    """つむじから垂れる毛束。front は顔の前で止まる高さ"""
    q=np.random.RandomState(seed); C=[ellipsoid((0,1.0,2.6),(r[0]-.7,r[1]-.9,5.6))]
    for i in range(n):
        a=2*np.pi*(i+q.uniform(-.3,.3))/n; x,y=np.sin(a),-np.cos(a); f=np.clip((y*-1-.35)/.35,0,1); z=q.uniform(*low)*(1-f)+(front+q.uniform(-.7,.9))*f
        if skip and skip(x,y): continue
        A=V(top[0]+x*1.8,top[1]+y*1.8,top[2]-.6); K=V(x*r[0]*.76,1+y*r[1]*.76,5.7+(top[2]-7.2)*.5); B=V(x*r[0]*.98,1+y*r[1]*.98,2.0 if front<3 else 3.2); E=V(x*(r[0]+flick*(z<0)),1+y*(r[1]+flick*(z<0)*.5),z); C.append(blend(1.0,capsule(A,K,w[0]*.8,w[0]*.95),capsule(K,B,w[0]*.95,w[0]),capsule(B,E,w[0],w[1])))
    return (put(blend(.45,*C),b.head,b.Rn),m)
def arms(b,m,skin,r=(3.3,2.7),cuff=2):
    p=[]
    for S,el,h,f in b.arms: p+=[(blend(1,capsule(S*.86+el*.14,el,r[0]-.1,r[0]),capsule(el,h-f*cuff,r[0]-.1,r[1])),m),(blend(.6,capsule(h-f*cuff,h,1.6),ellipsoid(h+f*1.6,(1.7,1.9,2.2))),skin)]
    return p
# ---- 服の部品。どの体(Body)にも着せられる。材質は着替えの枠 c_top / c_in / c_bot で焼き、色はゲームが置き換える ----
TOPS=('shirt','tee','parka','coat'); BOTTOMS=('wide','slim','shorts')
def head(b,skin):
    p=[(capsule(b.neck-b.Rc@V(0,0,3),b.head,2.35),skin),(put(blend(4.2,ellipsoid((0,0,.6),(5.0,5.7,5.9)),ellipsoid((0,-1.6,-3.6),(3.3,3.5,3.5))),b.head,b.Rn),skin,1),(put(ellipsoid((0,-5.6,-1.6),(.8,1.2,1.2)),b.head,b.Rn),skin,1)]
    for s in(-1,1): p.append((put(ellipsoid((s*4.9,.6,-.9),(.9,1.3,1.7)),b.head,b.Rn),skin))
    return p
# 細部の道具。on(形, 範囲, 材質, 段) は「形の表面のうち範囲に入る所」だけを別の段や材質で塗る(縫い目、ポケット、袖口)
grow=lambda f,d:(lambda P:f(P)-d)
def on(f,region,m,lev=0,d=.3): return (both(grow(f,d),region),m,lev)
def zband(at,R,z0,z1): return put(lambda Q:np.abs(Q[:,2]-(z0+z1)/2)-(z1-z0)/2,at,R)
def tube(a,c): return lambda Q:(np.sqrt((Q[:,0]/a)**2+(Q[:,1]/c)**2)-1)*min(a,c)
def shell(b,r,hem,wide=8.6,shr=3.6,skirt=(9.9,5.9)):
    """腰でまっすぐ切れる胴。裾はズボンの外に出て、hem(腰からの高さ)で水平に終わる"""
    t=max(0,np.mean([(hp-kn)[2]/np.linalg.norm(hp-kn) for hp,kn,*_ in b.legs])); hem=hem*t+.8*(1-t)   # 座ると裾は腰まで上がる
    hip=both(put(tube(*skirt),b.root,b.Rh),zband(b.root,b.Rh,hem-2,9)); return both(blend(3,torso(b,0,r,3,wide,shr)[0],hip),put(lambda Q:hem-Q[:,2],b.root,b.Rh))
def cuffs(b,m,r,cuff,lev=-1,w=2.0): return [(capsule(h-f*(cuff+w),h-f*(cuff-.3),r+.45),m,lev) for S,el,h,f in b.arms]
def legs(b,skin,shoe,kind='wide',m='c_bot',shoe_='sneaker'):
    """ズボン。wide 太い(裾を折り返す) / slim 細い(くるぶし丈) / shorts 半ズボン(横にポケット)"""
    p=[]; KEEP['b']=b
    for i,(hp,kn,an,R) in enumerate(b.legs):
        sd=(-1,1)[i]; fw=(kn-(hp+an)/2)+V(0,-1.5,0); fw/=np.linalg.norm(fw)
        if kind=='shorts':
            e=hp+(kn-hp)*.66; sh=capsule(hp,e,5.1,5.5); p+=[(blend(1.2,capsule(hp,kn,4.3,3.3),capsule(kn,an,3.2,2.3)),skin),(sh,m),on(sh,sphere(e,6.1),m,1,.2),on(sh,sphere(hp+(kn-hp)*.34+b.Rh@V(sd*5.2,0,0),2.9),m,-1),(capsule(an+V(0,0,4.2),an,2.5),'tee',-1)]
        else:
            hr,tw,fl,hem=dict(wide=(5.3,4.6,5.2,4),slim=(5.0,3.5,2.9,2.5),straight=(5.1,4.0,3.6,1.4))[kind]; tr=blend(1.5,capsule(hp,kn,hr,tw+.5),capsule(kn,an+V(0,0,hem),tw+.4,fl)); p+=[(tr,m),on(tr,sphere(kn+fw*(tw+.4),2.7),m,1),on(tr,put(box((sd*1.2,4.6,-4.2),(2.3,2.2,2.1),.5),hp,b.Rh),m,-1)]
            p+=[on(tr,zband(an,np.eye(3),-3,hem+2.4),m,1,.35)] if kind=='wide' else [on(tr,zband(an,np.eye(3),hem-.4,hem+1.0),m,-1)]
        sho=blend(.8,ellipsoid((0,-3.2,-1.6),(2.6,5.4,1.9)),ellipsoid((0,.6,-.8),(2.3,2.8,2.5)))
        if shoe_=='boots': bt=blend(1.2,grow(sho,.75),capsule((0,.4,7.2),(0,.3,-.5),3.25,2.9)); p+=[(put(bt,an,R),shoe),(put(both(grow(bt,.3),lambda Q:Q[:,2]+2.9),an,R),shoe,-2),(put(both(grow(bt,.3),lambda Q:np.abs(Q[:,2]-6.6)-.9),an,R),shoe,1)]
        else: p+=[(put(sho,an,R),shoe),(put(both(grow(sho,.3),lambda Q:Q[:,2]+2.5),an,R),shoe,1),(put(both(grow(sho,.3),box((0,2.6,-.2),(1.2,1.2,1.3))),an,R),'rust')]
        if kind!='shorts': p+=[(capsule(an+V(0,0,hem+1),an,2.0),skin)]
    return p
def tee(b,skin,inner,r=(6.9,4.9),skirt=(9.6,5.55),hem=-.6,bare=True):
    """Tシャツ。裾の折り返し、首のリブ、胸ポケット。bare なら半そでの腕も作る"""
    sh=shell(b,r,hem,8.4 if bare else 8.6,3.6,skirt); C=lambda f:put(f,b.root,b.Rc)
    p=[(sh,inner),on(sh,zband(b.root,b.Rh,hem-1,hem+1.2),inner,-1),on(sh,C(box((3.4,-6,17.2),(1.7,4,1.6))),inner,-1),(put(cut(cylinder((0,-.5,0),3.5,.9,rd=.3),cylinder((0,-.5,0),2.5,3)),b.neck-b.Rc@V(0,0,2.9),b.Rc),inner,-1)]
    if bare:
        for S,el,h,f in b.arms: e=S+(el-S)*.6; p+=[(capsule(S*.86+el*.14,e,3.6,3.9),inner),(capsule(S+(el-S)*.5,e,4.15,4.2),inner,-1)]
        p=arms(b,skin,skin,(3.0,2.5),2)+p
    return p
def top(b,skin,kind='shirt',m='c_top',inner='c_in'):
    """上着。shirt 前をあけたシャツ / tee インナーだけ / parka かぶりのパーカー / coat 長いコート"""
    C=lambda f:put(f,b.root,b.Rc)
    if kind=='tee': return tee(b,skin,inner)
    if kind=='parka':
        sh=shell(b,(8.1,5.9),-4.2,9.4,3.6,(10.5,6.7)); hood=(put(blend(1.5,ellipsoid((0,4.0,-6.4),(6.4,3.8,3.4)),ellipsoid((0,1,-8.2),(5.6,4.8,2))),b.head,b.Rc),m,1)
        p=[(sh,m),hood,on(sh,zband(b.root,b.Rh,-6,-1.8),m,-1),on(sh,C(box((0,-8,6.6),(5.0,5,3.0),.8)),m,1)]+[on(sh,C(put(box((0,0,0),(.55,5,3.0)),(s*4.4,-8,6.6),rot(1,s*24))),m,-2) for s in(-1,1)]+[on(sh,C(box((s*1.5,-8,16.6),(.42,5,3.6))),'tee',0,.45) for s in(-1,1)]
        return p+arms(b,m,skin,(3.9,3.5),2)+cuffs(b,m,3.5,2,-1,2.4)
    if kind=='coat':
        sk=[capsule(b.root+V(0,.5,2),b.legs[i][1]*.82+b.legs[i][2]*.18+V(0,.4,0),7.7,8.9) for i in(0,1)]; c=cut(both(blend(4,torso(b,m,(7.9,5.6),0,9.4)[0],*sk),lambda P:17-P[:,2]),put(prism([(-.4,-32),(.4,-32),(3.4,27),(-3.4,27)],-14,-2),b.root,b.Rc))
        p=tee(b,skin,inner,(6.4,4.6),(7.4,5.0),-3.0,False)+[(c,m),on(c,lambda P:np.abs(P[:,2]-18.1)-1.1,m,-1),on(c,zband(b.root,b.Rc,9.2,11.4),m,-1),on(c,C(box((3.0,-9,10.3),(1.1,5,1.3))),'brass',1,.5)]
        p+=[on(c,C(put(box((0,0,0),(1.5,5,4.6)),(s*3.9,-8,18.2),rot(1,-s*16))),m,1) for s in(-1,1)]+[on(c,C(box((4.6,-9,z),(.7,5,.7))),'black',1,.45) for z in(14.6,5.4)]
        return p+arms(b,m,skin,(3.8,3.4),2)+cuffs(b,m,3.4,2,-1,1.6)
    sh=cut(shell(b,(7.9,5.6),-6.2,9.2,3.6,(10.6,6.6)),C(box((0,-9,12),(2.3,6,26)))); N=b.neck
    p=tee(b,skin,inner,(6.4,4.6),(9.4,5.5),-1.4,False)+[(sh,m),on(sh,zband(b.root,b.Rh,-8,-5.2),m,-1)]+[on(sh,C(box((s*2.95,-9,12),(.6,6,26))),m,-1) for s in(-1,1)]
    p+=[on(sh,C(box((s*5.6,-7,16.4),(1.9,4,2.1),.4)),m,-1) for s in(-1,1)]+[on(sh,C(box((s*5.6,-7,18.3),(2.0,4,.5))),m,1,.45) for s in(-1,1)]
    p+=[(put(box((0,0,0),(2.7,.7,1.6),.4),N+b.Rc@V(s*3.2,-3.3,-2.5),b.Rc@rot(2,s*30)@rot(0,-40)@rot(1,s*30)),m,1) for s in(-1,1)]
    return p+arms(b,m,skin,(3.7,3.3),3)+cuffs(b,m,3.3,3,-1,2.2)
def curls(b,m,seed=3,below=None):
    """短いくせ毛のボブ。below を渡すと、その高さより上を切る(帽子の下からのぞく分だけ残す)"""
    r=np.random.RandomState(seed); C=[(0,1.2,3.4,6.6)]
    for i in range(26):
        t=r.uniform(0,2*np.pi); h=r.uniform(-.35,1); q=np.sqrt(1-min(1,h*h)); y=np.sin(t)*q
        if y<-.45 and h<.45: continue
        C.append((np.cos(t)*q*6.4,y*6.2+1.2,h*5.8+3.0,r.uniform(2.0,3.0)))
    f=cut(blend(.7,*[sphere(c[:3],c[3]) for c in C]),box((0,-7.4,-4.2),(4.8,6,7.0)))
    if below is not None: f=both(blend(1,cut(ellipsoid((0,1.5,-.6),(5.55,6.0,4.3)),box((0,-8.2,0),(9,6.4,9))),sphere((-3.2,6.2,-2.6),1.9),sphere((2.6,6.6,-2.2),2.0),sphere((0,6.9,-3.4),1.8)),lambda Q:Q[:,2]-below)   # 帽子の下: 横と後ろのえり足だけ
    return (put(f,b.head,b.Rn),m)
def hat(b,kind,m='c_hat'):
    """帽子。beanie ニット帽(折り返しつき) / cap キャップ(つばつき)"""
    H=lambda f,*l:(put(f,b.head,b.Rn),m,*l)
    if kind=='beanie': d=both(blend(2.2,ellipsoid((0,.7,1.5),(6.0,6.7,6.1)),sphere((0,3.0,5.6),3.0)),lambda Q:.9-Q[:,2]); return [H(d),H(both(grow(d,.55),lambda Q:np.abs(Q[:,2]-2.3)-1.4),-1),H(both(grow(d,.6),box((4.6,-4.2,2.3),(.9,1.2,.9))),2)]
    d=both(ellipsoid((0,.5,1.5),(5.8,6.5,5.7)),lambda Q:1.9-Q[:,2]); br=put(ellipsoid((0,0,0),(4.7,4.6,.75)),(0,-7.4,2.5),rot(0,-9))
    return [H(d),H(br,-1),H(both(grow(d,.4),box((0,-6,4.4),(3.2,3,2.4),.8)),1),H(sphere((0,.5,7.3),.8),1),H(both(grow(d,.45),lambda Q:np.abs(Q[:,2]-2.4)-.5),-1)]
def held(b,pose):
    p=[]
    if pose.get('hold'): c=(b.arms[0][2]+b.arms[1][2])/2; p+=[(put(box((0,-1.6,1.5),(8,.6,8)),c,b.Rc@rot(0,-18)),'cream'),(put(box((0,-2.4,1.5),(6,.4,6)),c,b.Rc@rot(0,-18)),'rust')]
    if pose.get('umb'): h,KEEP['canopy']=umbrella(b); p+=h
    if 'cup' in pose: p+=cup(b,*pose['cup'])
    return p
def clerk(pose,top_='shirt',bottom='wide',head_='curls',shoe_='sneaker',**k):
    """店員: 短いくせ毛のボブ。服は着替えられる(初めは芥子色のオーバーシャツ、白いT、太いデニム)"""
    b=Body(pose,hip=44.3); hd=[] if head_ is None else [curls(b,'hairK')] if head_=='curls' else hat(b,head_)+[curls(b,'hairK',below=dict(beanie=1.2,cap=2.1)[head_])]   # 頭(髪と帽子)と長靴は、重ね絵として別に焼く
    p=legs(b,'skinA','c_shoe',bottom,shoe_=shoe_)+head(b,'skinA')+top(b,'skinA',top_)+hd+held(b,pose)
    return p,face(b,'skinA',**k)
# ---- モブ。体つき、髪、服の形を表から選ぶだけで1人できる。wear は初めの色(枠→材質) ----
MOBS=dict(
 keeper=dict(body=dict(hip=45.5,thigh=22.5,shin=21,torso=25,sh=8.8,hw=4.4),skin='skinB',hair=('cap','brick','hairS'),top='parka',bottom='slim',shoe='black',brow='hairS',wear=dict(c_top='olive',c_in='tee',c_bot='black')),
 girl=dict(body=dict(hip=41,thigh=20.5,shin=19,torso=22.5,sh=7.4,hw=3.8),skin='skinA',hair=('locks','hairB',11),top='coat',bottom='shorts',shoe='black',brow='hairB',wear=dict(c_top='brick',c_in='tee',c_bot='ash')),
 uncle=dict(body=dict(hip=44,sh=9.0,hw=4.6),skin='skinC',hair=('short','hairK'),top='shirt',bottom='wide',shoe='knit',brow='hairK',wear=dict(c_top='navy',c_in='ash',c_bot='sand')),
)
def hairdo(b,kind,m,*a):
    H=lambda f,mm=m,*l:(put(f,b.head,b.Rn),mm,*l)
    if kind=='curls': return [curls(b,m,*a)]
    if kind=='locks': return [locks(b,m,a[0] if a else 7,22,r=(5.9,6.5),low=(-6.5,-3.5),front=2.6,flick=.9,w=(1.8,.5))]
    if kind=='short': return [H(cut(ellipsoid((0,.8,1.6),(5.5,6.1,6.0)),box((0,-7.6,-3.4),(5.0,5.4,5.6)),box((0,0,-8),(12,12,5.2))))]
    if kind=='cap': return [H(cut(ellipsoid((0,.6,1.4),(5.6,6.2,6.3)),box((0,0,-5.5),(12,12,7.0))),m),H(cut(cylinder((0,.6,1.0),5.9,1.5,rd=.5),cylinder((0,.6,1.0),4.6,4)),m,-1),H(cut(ellipsoid((0,1.2,.4),(5.3,5.9,5.0)),box((0,-7.2,-2),(5.2,5.8,6)),box((0,0,-8.6),(12,12,5.6)),box((0,0,6.5),(12,12,5.4))),a[0])]
    return []
def mob(name):
    L=MOBS[name]
    def f(pose,**k):
        b=Body(pose,**L['body']); k.setdefault('brow',L.get('brow','hairK'))
        return legs(b,L['skin'],L['shoe'],L['bottom'])+head(b,L['skin'])+top(b,L['skin'],L['top'])+hairdo(b,*L['hair'])+held(b,pose),face(b,L['skin'],**k)
    return f
def cup(b,m,tip,arm=1):
    """手のカップ。m=口にどれだけ近いか(0〜1)、tip=口へ傾ける角度"""
    S,el,h,f=b.arms[arm]; a=h+f*2.6+b.Rc@V(0,-.8,1.6); M=b.head+b.Rn@V(.4,-7.6,-5.6); c=a+(M-a)*m**3; R=b.Rn@rot(0,-tip)
    return [(put(cut(cylinder((0,0,0),2.7,2.9,rd=.5),cylinder((0,0,3.0),1.8,1.2)),c,R),'cream',1)]
def umbrella(b,arm=1,r=21,h=7.5,top=52.4,fwd=-8.5,tip=6,m='navy'):
    """傘。(手に持つ柄, 布) を返す。布は人に影を落とさないよう別に焼いて上に重ねる。arm の手が柄を握り、布は頭のすぐ上で前へ tip 度傾ける"""
    S,el,hd,f=b.arms[arm]; g=hd+f*1.6; ap=b.root+V(1.6,fwd,top); a=(ap-g)/np.linalg.norm(ap-g); R=rot(0,tip); c=ap-R@V(0,0,h); U=lambda q:put(q,c,R)
    dome=both(cut(ellipsoid((0,0,0),(r,r,h)),ellipsoid((0,0,-.9),(r-.6,r-.6,h-.2))),lambda P:-P[:,2])
    pt=lambda t,u,k=1.0:V(np.sin(t)*r*np.sin(u)*k,-np.cos(t)*r*np.sin(u)*k,h*np.cos(u)*k); ribs=[]; rim=[]
    for i in range(8):
        t=np.pi/8+i*np.pi/4; us=np.radians([6,30,55,75,90]); ribs+=[capsule(pt(t,u0,1.02),pt(t,u1,1.02),1.0) for u0,u1 in zip(us,us[1:])]
    for i in range(24): rim.append(capsule(pt(i*np.pi/12,np.pi/2),pt((i+1)*np.pi/12,np.pi/2),1.1))
    held=[(capsule(g+a*2.5,ap,.75),'metal',1),(blend(.6,capsule(g-a*3.4,g+a*2.2,1.15),capsule(g-a*3.4,g-a*3.4+b.Rc@V(0,-1.6,-.5),1.0)),'wood',1)]
    return held,[(U(dome),m),(U(union(*ribs)),m,1),(U(union(*rim)),m,4),(capsule(ap,ap+a*2.0,.8,.45),'metal',1)]
def mio(pose,**k):
    """ミオ: 黄色いレインコートの学生。フードを下ろし、濡れた外はね"""
    b=Body(pose,hip=40,thigh=20,shin=18.6,torso=22,sh=7.4); p=basic(b,'skinA','stock','rainco',2.7,2.5,1,pose.get('hem',22.5)+1.5)
    sk=[capsule(b.root+V(0,0,3),b.legs[i][0]*.1+b.legs[i][1]*.9-V(0,0,4),6.6,8.0) for i in(0,1)]
    p+=[(both(blend(4,torso(b,'rainco',(7.8,5.8),0,8.4)[0],*sk),lambda P:pose.get('hem',22.5)-P[:,2]),'rainco'),(put(blend(1.5,ellipsoid((0,4.2,-6.6),(6.6,4,3.6)),ellipsoid((0,1,-8.4),(5.8,5,2))),b.head,b.Rc),'rainco',1)]+arms(b,'rainco','skinA',(3.9,3.7),2)
    H=lambda f:(put(f,b.head,b.Rn),'hairB')
    p+=[locks(b,'hairB',7,24,r=(5.9,6.5),low=(-7.6,-5.2),front=pose.get('front',2.7),flick=1.3,w=(1.8,.5))]
    return p,face(b,'skinA',brow='hairB',**k)
def saeko(pose,**k):
    """冴子: 銀髪のシニヨン、えんじの長いコート、青緑のスカーフ"""
    b=Body(pose,hip=42.5,torso=23,sh=7.4,hw=3.4); p=basic(b,'skinB','stock','black',2.5,2.1,1,18)
    sk=[capsule(b.root+V(0,0,1),b.legs[i][1]*.75+b.legs[i][2]*.25,6.4,8.6) for i in(0,1)]
    p+=[(both(blend(4.5,torso(b,'burg',(6.4,5.0),0,8.0)[0],*sk),lambda P:15.5-P[:,2]),'burg'),(put(cylinder((0,0,8.4),6.7,1.0,rd=.5),b.root,b.Rc),'black')]+arms(b,'burg','skinB',(3.1,3.0),2)
    p+=[(put(blend(1.2,ellipsoid((0,-.6,-7.6),(4.6,4.6,2.3)),capsule((1.5,-4.6,-8.2),(3.0,-6.0,-15),1.8,1.4)),b.head,b.Rc),'scarf')]
    H=lambda f,m='hairS':(put(f,b.head,b.Rn),m)
    p+=[locks(b,'hairS',5,18,top=(0,5.2,4.6),r=(5.7,6.3),low=(-1.6,.4),front=3.4,w=(1.8,1.2),flick=0),H(ellipsoid((0,6.6,3.6),(3.7,3.4,3.6))),H(sphere((-5.4,-.6,-3.2),1.0),'brass'),H(sphere((5.4,-.6,-3.2),1.0),'brass')]
    return p,face(b,'skinB',**k)
def kuga(pose,**k):
    """久我: 紺のロングコート、ヘッドホン、無精ひげ。背が高い"""
    b=Body(pose,hip=46,thigh=23,shin=21.6,torso=26,sh=9.4,hw=4.6,ua=14.5,fa=13.5); p=basic(b,'skinC','black','black',4.0,3.8,3,18)
    sk=[capsule(b.root+V(0,.6,2),b.legs[i][1]*.8+b.legs[i][2]*.2+V(0,.8,0),7.6,8.4) for i in(0,1)]
    c=both(blend(4,torso(b,'navy',(8.4,5.8),0,10)[0],*sk),lambda P:15-P[:,2]); p+=[torso(b,'knit',(7,5),4,7.6,1.5),(cut(c,put(prism([(-.4,-32),(.4,-32),(3.6,27),(-3.6,27)],-14,-2),b.root,b.Rc)),'navy')]+arms(b,'navy','skinC',(3.9,3.5),2)
    p+=[(blend(.8,capsule(b.neck-b.Rc@V(0,0,3.4),b.neck+b.Rc@V(0,0,.6),3.5,3.1)),'knit')]
    H=lambda f,m='hairK':(put(f,b.head,b.Rn),m)
    p+=[locks(b,'hairK',9,20,r=(5.5,6.2),low=(-2.4,-.8),front=3.3,w=(1.6,.8),flick=0),H(cut(blend(4.2,ellipsoid((0,0,.6),(5.12,5.8,6.0)),ellipsoid((0,-1.6,-3.6),(3.5,3.72,3.7))),box((0,0,5.6),(12,12,9.0)),box((0,8.6,0),(12,6.4,12)),ellipsoid((0,-5.8,-4.3),(1.5,2,.75)))),
        ]
    if pose.get('hp','on')=='on': p+=[H(cut(cylinder((0,.6,2.0),7.7,1.2,axis=1,rd=.4),cylinder((0,.6,2.0),6.5,3,axis=1),box((0,0,-9),(12,12,9.6))),'metal'),H(cylinder((-6.4,.6,-.8),3.0,1.3,axis=0,rd=.6),'rust'),H(cylinder((6.4,.6,-.8),3.0,1.3,axis=0,rd=.6),'rust')]
    else:
        N=lambda f,m:(put(f,b.neck,b.Rc),m); p+=[N(cut(cylinder((0,1.5,0),6.4,.9),cylinder((0,1.5,0),5.2,3),box((0,-9,0),(12,7,5))),'metal'),N(cylinder((-5.2,-2.6,-1.6),2.7,1.2,axis=1,rd=.5),'rust'),N(cylinder((5.2,-2.6,-1.6),2.7,1.2,axis=1,rd=.5),'rust')]
    return p,face(b,'skinC',**k)
WHO=dict(clerk=clerk,mio=mio,saeko=saeko,kuga=kuga); WHO.update({n:mob(n) for n in MOBS})

def cat(pose):
    """モノラル: アンプの上の黒猫"""
    g=pose.get; hb=g('bob',0); t=g('tail',0); K='cat'; hd=V(-6.5,-1,12.5+hb)
    if g('sleep'): p=[(blend(2,ellipsoid((0,0,4.2),(9.5,5.5,4.2+g('br',0))),ellipsoid((-7,-2,4),(4.2,3.8,3.6))),K),(cone((-9.2,-2,6.4),1.6,.2,3),K),(cone((-5.6,-2,6.8),1.6,.2,3),K),(blend(.5,capsule((8,-1,2.6),(4,-6,1.8),1.5),capsule((4,-6,1.8),(-5,-6,1.6),1.5,1.0)),K)]; return p,[(V(-8.6,-5.6,4.2),V(0,-1,0),2,1,START['cat']+4),(V(-5.4,-5.6,4.2),V(0,-1,0),2,1,START['cat']+4)]
    p=[(blend(2.5,ellipsoid((2,0,5.4),(6.2,4.8,5.4)),ellipsoid((-2.4,0,8.6),(4,3.8,5.2)),capsule((-5,-1.4,7),(-5.2,-1.6,1),1.5),capsule((-5,1.4,7),(-5.2,1.6,1),1.5)),K),(ellipsoid(hd,(4.3,4,3.7)),K),(put(cone((0,0,0),1.9,.2,3.8),hd+V(-2.5,0,2.4),rot(1,-10)),K),(put(cone((0,0,0),1.9,.2,3.8),hd+V(2.3,0,2.4),rot(1,10)),K),
       (blend(.6,capsule((7,0,2.4),(11.5,0,3.4+t*2),1.4),capsule((11.5,0,3.4+t*2),(13.5+t,0,9+t*3),1.4,1.0)),K)]
    e=START['lamp']+3; w=g('shut',0); return p,[(hd+V(s*1.8,-3.8,.3),V(0,-1,0),2 if w else 1,1 if w else 2,START['cat']+4 if w else e) for s in(-1,1)]

# ---- 雑踏(モブ)の部品。crowd.py が使う。肌は c_skin、髪は c_hair で焼き、ゲームが色を置き換える ----
def skirtf(b,frac=.92,r=(6.4,8.6)):
    """太ももに沿って広がるスカートの筒。frac=1 でひざ丈、1 より大きいとすねまで。座ると太ももに沿って前へ出る"""
    S=[]
    for hp,kn,an,R in b.legs:
        c=(hp+b.root)/2; kc=kn+(c-hp)
        if frac<=1: ax=(kc-c)/np.linalg.norm(kc-c); e=c+(kc-c)*frac; f=capsule(c+V(0,.3,2),e+ax*4,r[0],r[1])
        else: ax=(an-kn)/np.linalg.norm(an-kn); e=kc+(an-kn)*(frac-1); rk=r[0]+(r[1]-r[0])/frac; f=blend(3,capsule(c+V(0,.3,2),kc,r[0],rk),capsule(kc,e+ax*4,rk,r[1]))
        S.append(both(f,lambda P,e=e,ax=ax:(P-e)@ax))
    return blend(4,*S)
def bare_legs(b,skin,shoe):
    """素足と靴(スカートの下)"""
    p=[]; KEEP['b']=b; sho=blend(.8,ellipsoid((0,-3.2,-1.6),(2.6,5.4,1.9)),ellipsoid((0,.6,-.8),(2.3,2.8,2.5)))
    for hp,kn,an,R in b.legs: p+=[(blend(1.2,capsule(hp,kn,4.3,3.3),capsule(kn,an,3.2,2.3)),skin),(put(sho,an,R),shoe),(put(both(grow(sho,.3),lambda Q:Q[:,2]+2.5),an,R),shoe,1)]
    return p
def dress(b,skin,m='c_top',frac=.92):
    """ひざ丈のワンピース。短いそで、腰のベルト"""
    d=blend(3.5,torso(b,m,(6.3,4.7),2,7.9,3.2)[0],skirtf(b,frac,(6.4,8.6)))
    p=[(d,m),on(d,zband(b.root,b.Rc,8.4,10.2),m,-1),(put(cut(cylinder((0,-.5,0),3.5,.9,rd=.3),cylinder((0,-.5,0),2.5,3)),b.neck-b.Rc@V(0,0,2.9),b.Rc),m,1)]
    for S,el,h,f in b.arms: p+=[(capsule(S*.86+el*.14,S+(el-S)*.42,3.3,3.5),m)]
    return arms(b,skin,skin,(2.8,2.4),2)+p
def blouse_skirt(b,skin,m='c_bot',inner='c_in',frac=1.5):
    """長そでのニットを入れた、すねまでのスカート"""
    sk=both(skirtf(b,frac,(6.7,8.3)),put(lambda Q:Q[:,2]-9.6,b.root,b.Rh))
    return tee(b,skin,inner,(6.7,4.9),(6.6,4.8),6.5,False)+arms(b,inner,skin,(3.4,3.0),2)+cuffs(b,inner,3.0,2,-1,1.8)+[(sk,m),on(sk,zband(b.root,b.Rh,7.6,9.9),m,-1)]
def jacket(b,skin,m='c_top',inner='c_in',tie='burg'):
    """背広の上着。V字のえりからシャツとネクタイが見える"""
    C=lambda f:put(f,b.root,b.Rc); sh=cut(shell(b,(7.9,5.6),-5.4,9.6,3.9,(10.2,6.5)),C(prism([(-.35,9.5),(.35,9.5),(3.3,25),(-3.3,25)],-14,-2))); ts=shell(b,(6.4,4.6),-3.0,8.6,3.6,(7.4,5.0))
    p=tee(b,skin,inner,(6.4,4.6),(7.4,5.0),-3.0,False)+[on(ts,C(box((0,-8,15),(.8,5,6))),tie,0,.4),(sh,m)]
    p+=[on(sh,C(put(box((0,0,0),(1.0,5,5.4)),(s*2.7,-8,17.3),rot(1,-s*12))),m,1) for s in(-1,1)]+[on(sh,C(box((.9,-9,z),(.6,5,.6))),'black',1,.45) for z in(6.6,2.8)]+[on(sh,C(box((s*5.4,-8,1.0),(2,5,.45))),m,-1) for s in(-1,1)]
    return p+arms(b,m,skin,(3.7,3.3),2)+cuffs(b,m,3.3,2,-1,1.6)
def hair(b,kind,m='c_hair',hat_='c_hat'):
    """雑踏の頭。short 短髪 / part 七三 / bob ボブ / long 長い髪 / bun おだんご / thin 薄い頭 / beanie, cap 帽子(下から髪がのぞく)"""
    H=lambda f,*l:(put(f,b.head,b.Rn),m,*l); W=lambda z1,w=5.0:box((0,-7.6,z1-6),(w,5.4,6)); below=lambda z:box((0,0,z-6),(12,12,6))   # W=顔の窓(z1 より下の前を切る)
    if kind in('beanie','cap'): return hat(b,kind,hat_)+[curls(b,m,below=dict(beanie=1.2,cap=2.1)[kind])]
    if kind=='short': return [H(cut(ellipsoid((0,.8,1.6),(5.5,6.1,6.0)),W(2.2),below(-2.8)))]
    if kind=='part':
        f=cut(blend(1.6,ellipsoid((0,.8,1.7),(5.55,6.15,6.1)),ellipsoid((-2.4,-2.4,4.6),(3.9,3.6,2.7))),put(W(2.0,6),(0,0,1.2),rot(1,-17)),below(-3.2)); return [H(f),H(both(grow(f,.3),put(box((2.2,-2,6),(.45,5,3)),(0,0,0),rot(1,-8))),-2)]
    if kind=='bob': f=cut(ellipsoid((0,1.0,.4),(6.4,6.9,7.3)),W(1.3,4.3),below(-5.8)); return [H(f),H(both(grow(f,.3),lambda Q:np.abs(Q[:,2]+4.9)-.9),-1)]
    if kind=='long':
        f=cut(blend(2,ellipsoid((0,1.0,1.0),(6.1,6.7,6.7)),ellipsoid((0,4.2,-8.5),(6.0,3.2,9.5)),*[capsule((s*5.3,-.6,-1),(s*5.9,-2.2,-13.5),2.0,1.4) for s in(-1,1)]),W(1.5,4.2)); return [H(f)]
    if kind=='bun': f=cut(ellipsoid((0,.9,1.4),(5.45,6.05,5.9)),W(3.3),below(-3.4)); return [H(f),H(sphere((0,3.6,7.6),3.1),1),H(both(grow(f,.3),lambda Q:np.abs(Q[:,1]-1)-.5),-1)]
    if kind=='thin': return [H(cut(ellipsoid((0,1.0,.8),(5.5,6.1,5.6)),box((0,0,9.6),(12,12,7.0)),W(3,6),below(-3.0)))]
    return []
def glass(b,m,tip,arm=1):
    """手のグラス。m=口にどれだけ近いか(0〜1)、tip=口へ傾ける角度"""
    S,el,h,f=b.arms[arm]; a=h+f*2.4+b.Rc@V(0,-.8,2.2); M=b.head+b.Rn@V(.4,-7.6,-6.0); c=a+(M-a)*m**3; R=b.Rn@rot(0,-tip)
    return [(put(cylinder((0,0,0),2.2,3.3,rd=.4),c,R),'brass',2),(put(cylinder((0,0,2.6),2.35,.9,rd=.3),c,R),'paper',2)]
def phone(b,arm=1):
    """手のスマホ。画面は顔へ向く"""
    S,el,h,f=b.arms[arm]; c=h+f*2.6+b.Rc@V(0,-.6,1.4); y=c-(b.head+b.Rn@V(0,-4,0)); y/=np.linalg.norm(y); z=b.Rc@V(0,0,1); z=z-(z@y)*y; z/=np.linalg.norm(z); R=np.stack([np.cross(y,z),y,z],1)
    return [(put(box((0,0,0),(2.1,.7,3.5),.3),c,R),'metal',0),(put(box((0,-.55,0),(1.6,.3,3.0)),c,R),'paper',4)]
