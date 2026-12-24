import time; from sdfsprite import *
rng=np.random.RandomState(4)
def boards(axis,w,amt=.10):                        # 板の継ぎ目と木目
    return lambda P,n:np.where(np.abs((P[:,axis]/w)%1-.5)>.44,-amt*2.2,0)+amt*.35*np.sin(np.floor(P[:,axis]/w)*7.3)
def courses(h,w,amt=.13):                          # レンガや瓦の段
    def f(P,n):
        r=np.floor(P[:,2]/h); a=np.where(np.abs(n[:,0])>np.abs(n[:,1]),P[:,1],P[:,0]); u=a/w+(r%2)*.5
        return np.where(((P[:,2]/h)%1<.24)|((u%1)<.13),-amt*1.6,0)+amt*.6*np.sin(r*12.9+np.floor(u)*78.2)
    return f
M=dict(wood=hexs('4e2f1e','7a4a2c','a5703f','c99758','e6bd82'),pale=hexs('6e4e30','a07a48','cca468','e6c88c','f8e6b8'),steel=hexs('3c4658','626e84','8c9ab0','b8c6d6','eaf2f6'),
 red=hexs('5a1e2a','93303a','c84c46','e8785c','f8aa84'),yel=hexs('8a4c1c','c47c24','eeae34','fcd25c','fff0a8'),green=hexs('1e3c3a','2c6048','4a8c50','7cb85c','b4dc7c'),
 bark=hexs('3a2620','5c3c2c','80583c','a47a54','c8a078'),brick=hexs('5c2a2c','8a4238','b46048','d48864','f0b48c'),roof=hexs('1e2c50','2c4878','4470a4','6c9cc8','a0cce4'),wall=hexs('7a6a5c','a89478','d0bc98','ecdcb8','fff4d8'),
 dark=hexs('181828','24243a','343450','4a4a68','666688'),glass=hexs('244a6c','3a78a0','68b0cc','a8dce4','e8fcf8'),lamp=hexs(*['ffe48c']*5),stone=hexs('484a5c','686c7c','8c9298','b2b8b4','dadcd0'),rope=hexs('6c4c34','9c7448','c89c64','e4c088','f8e0b0'))
def lift(z): return (0,0,z)
def rbox(c,h,r=.5): return box(c,h,r)
def crate():
    p=[(rbox((0,0,9),(8.2,8.2,8.2),.3),'wood',boards(2,4.1))]
    for s in(-1,1):
        for t in(-1,1): p+=[(rbox((s*8,t*8,9),(1.5,1.5,9)),'pale'),(rbox((0,s*8.4,9+t*7.6),(9,1.2,1.5)),'pale'),(rbox((s*8.4,0,9+t*7.6),(1.2,9,1.5)),'pale')]
    p+=[(put(rbox((0,0,0),(1.3,.9,9)),(0,-8.5,9),rot(1,45)),'pale'),(put(rbox((0,0,0),(.9,1.3,9)),(8.5,0,9),rot(0,45)),'pale')]
    return p
def barrel():
    b=both(ellipsoid((0,0,10),(9.6,9.6,20)),box((0,0,10),(20,20,10)))
    p=[(b,'wood',lambda P,n:np.where(np.abs((np.arctan2(P[:,1],P[:,0])/(2*np.pi)*14)%1-.5)>.42,-.2,0)*(np.abs(n[:,2])<.6))]
    return p+[(cylinder((0,0,z),r,1.1),'steel') for z,r in((3.5,9.5),(16.5,9.5))]+[(cylinder((0,0,20),7.4,.4),'pale',boards(0,3.5))]
def cone_():
    k=cone((0,0,1.5),7,1.6,20); return [(rbox((0,0,1),(9,9,1.2),.8),'red')]+[(both(k,box((0,0,(a+b)/2),(20,20,(b-a)/2))),m) for a,b,m in((1.5,7,'red'),(7,11.5,'wall'),(11.5,15.5,'red'),(15.5,18,'wall'),(18,22,'red'))]
def table():
    p=[(rbox((0,0,14),(17,8,1.2)),'pale',boards(1,4))]
    for s in(-1,1): p+=[(capsule((s*13,-6,13),(s*15,-7,0),1.3),'wood'),(capsule((s*13,6,13),(s*15,7,0),1.3),'wood'),(capsule((s*14,-6.5,6),(s*14,6.5,6),1),'wood')]
    return p+[(rbox((-8,0,17),(5,2.6,1.6)),'red'),(cylinder((7,1,18),2.6,3),'steel'),(cylinder((7,1,21.1),2.1,.3),'dark'),(capsule((1,-3,16),(5,-5,16),.9),'yel')]
def lamp():
    return [(cylinder((0,0,1.2),4.6,1.4,rd=.6),'dark'),(cylinder((0,0,18),1.4,17),'dark'),(cylinder((0,0,30),2.2,.8),'dark'),(cone((0,0,33),2.4,4.2,7),'lamp'),(cone((0,0,40),5.6,.8,4),'dark'),(sphere((0,0,45),1.2),'dark'),(cylinder((0,0,33),3,.8),'dark')]
def tree():
    p=[(blend(2,capsule((0,0,0),(1,0,18),3.4,2.2),capsule((1,0,15),(8,1,24),1.6),capsule((1,0,14),(-7,-1,23),1.6),capsule((0,0,1),(-5,-2,0),1.8,.8),capsule((0,0,1),(5,-2,0),1.8,.8)),'bark')]
    L=[(0,0,36,11),(9,0,30,8.5),(-9,-1,29,8.5),(1,-7,29,8),(-3,5,32,9),(5,-3,40,7),(-6,-2,38,7)]
    leaf=lambda P,n:.13*np.sin(P[:,0]*1.9+P[:,2]*1.3)*np.sin(P[:,1]*2.1-P[:,2]*1.7)
    return p+[(blend(1.5,*[sphere(q[:3],q[3]) for q in L]),'green',leaf)]
def mixer():                                        # コンクリートミキサー車ではなく手押しの小型ミキサー
    R=rot(0,-28); d=(0,0,19)
    p=[(put(blend(1,cone((0,0,-9),5,9,8),cone((0,0,-1),9,5.4,10)),d,R),'yel'),(put(cylinder((0,0,0),9.6,1.1),d,R),'steel'),(put(cylinder((0,0,9.2),4.6,.7),d,R),'dark')]
    for s in(-1,1): p+=[(capsule((s*11,0,19),(s*11,-8,1),1.3),'steel'),(capsule((s*11,0,19),(s*11,8,4),1.3),'steel'),(cylinder((s*13,7,4),4.2,1.4,axis=0,rd=.5),'dark'),(cylinder((s*13.6,7,4),1.6,1.2,axis=0),'steel')]
    return p+[(capsule((-11,0,19),(11,0,19),1.2),'steel'),(rbox((13,0,21),(2.4,3.6,3.4)),'red')]
def crane():
    p=[(rbox((0,0,3),(8,8,3)),'stone')]
    for x in(-3.6,3.6):
        for y in(-3.6,3.6): p.append((box((x,y,33),(.9,.9,28)),'yel'))
    for k in range(6):
        z=8+k*9; s=1 if k%2 else -1
        for y in(-3.6,3.6): p+=[(capsule((-3.6*s,y,z),(3.6*s,y,z+9),.7),'yel'),(capsule((y,-3.6*s,z),(y,3.6*s,z+9),.7),'yel')]
    p+=[(box((12,0,64),(32,1.1,1.1)),'yel'),(box((12,0,70),(28,.8,.8)),'yel'),(rbox((0,-1,64.5),(5,5,4)),'red'),(rbox((2,-5.6,65),(2.6,1,2)),'glass'),(rbox((-17,0,61),(4,3.4,4)),'stone')]
    for k in range(8): x=-12+k*6; p.append((capsule((x,0,64),(x+(6 if k%2 else 0)*1.0+(3 if not k%2 else 0),0,70),.6),'yel'))
    return p+[(capsule((34,0,63),(34,0,36),.45),'dark'),(sphere((34,0,34.6),1.8),'steel'),(rbox((34,0,28),(7,2,1.6)),'wood',boards(0,4)),(capsule((34,0,34),(28,0,29),.4),'dark'),(capsule((34,0,34),(40,0,29),.4),'dark')]
def house(done=1.0):
    tri=[(-23,30),(23,30),(0,50)]; win=box((-9,-16,19),(5,3,5.5)); door=box((8,-16,11),(5,3,11)); side=box((20,1,18),(3,6,6))
    w=cut(box((0,0,16),(19,15,15.5)),win,door,side)
    p=[(rbox((0,0,1),(21,17,1.6)),'stone',courses(3.2,6)),(cut(both(w,box((0,0,8),(30,30,8.4))),door),'brick',courses(3,6)),(both(w,box((0,0,24),(30,30,7.7))),'wall',boards(0,4,.05))]
    p+=[(prism([(-19,30),(19,30),(0,46.5)],-15,15),'wall')]
    for s in(-1,1):
        R=rot(1,s*41); p.append((put(box((0,0,0),(16.5,19,1.3)),(s*11.6,0,41),R),'roof',lambda P,n,s=s:np.where((np.abs(P[:,0])%4)<.9,-.22,0)+.07*np.sin(np.floor(np.abs(P[:,0])/4)*9+np.floor(P[:,1]/4)*37)))
    p+=[(box((-9,-13.6,19),(5,.4,5.5)),'glass'),(box((-9,-14.6,19),(.6,.8,5.5)),'pale'),(box((-9,-14.6,19),(5,.8,.6)),'pale'),(rbox((-9,-15.6,12.6),(6.6,1.6,.9)),'pale'),(rbox((-9,-15.4,25),(6.4,1.1,.9)),'pale'),
        (box((8,-13.4,11),(5,.8,11)),'green',boards(0,2.6)),(sphere((11,-14.8,11),.9),'yel'),(rbox((8,-15.4,22.6),(6.6,1.1,.9)),'pale'),(rbox((8,-19,1),(6,3,1)),'stone'),
        (box((18,1,18),(.5,6,6)),'glass'),(box((19.2,1,18),(.7,.6,6)),'pale'),(box((19.2,1,18),(.7,6,.6)),'pale'),(rbox((-9,6,47),(3.4,3.4,9)),'brick',courses(3,5)),(rbox((-9,6,56),(4.2,4.2,1)),'stone'),(cylinder((0,-15.6,37.5),2.6,.8,axis=1),'glass')]
    return p
def frame(stage=0):                                  # 建てかけの家の骨組み
    p=[(rbox((0,0,1),(21,17,1.6)),'stone',courses(3.2,6)),(rbox((0,0,2.8),(18.5,14.5,.6)),'pale',boards(0,4))]
    for x in(-18,-6,6,18):
        for y in(-14,14): p.append((rbox((x,y,16),(1.2,1.2,14)),'wood'))
    for y in(-14,14): p+=[(rbox((0,y,30),(19.4,1.2,1.2)),'pale')]
    for x in(-18,18): p+=[(rbox((x,0,30),(1.2,15,1.2)),'pale'),(rbox((x,0,16),(1.0,1.2,14)),'wood')]
    for y in(-14,0,14): p+=[(capsule((-20,y,30),(0,y,47),1.2),'wood'),(capsule((20,y,30),(0,y,47),1.2),'wood')]
    return p+[(capsule((0,-15,47),(0,15,47),1.2),'pale'),(both(box((-12,14.8,12),(6,.7,9)),box((0,0,0),(99,99,99))),'pale',boards(2,4)),(capsule((13,-20,0),(13,-15,31),.9),'yel'),(capsule((18,-20,0),(18,-15,31),.9),'yel')]+[(capsule((13,-20+k,k*6.2),(18,-20+k,k*6.2),.7),'yel') for k in range(1,5)]
def fence():
    return [(rbox((x,0,7),(1.5,.8,7)),'pale') for x in(-12,-6,0,6,12)]+[(rbox((0,.9,z),(15,.7,1.1)),'wood') for z in(4.5,10)]
def bricks():
    return [(rbox((0,0,1),(9,7,1)),'wood',boards(0,4)),(box((0,0,6.5),(8,6,4.5)),'brick',courses(3,5.3)),(box((-2,-1,12.5),(5,4,1.5)),'brick',courses(3,5.3))]
def planks():
    return [(rbox((0,y,1.3+z*2.4),(16,1.7,1.1),.2),'pale' if (y+z)%2 else 'wood') for z in range(3) for y in(-4,0,4) if not(z==2 and y==4)]
