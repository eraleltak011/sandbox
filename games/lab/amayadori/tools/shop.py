"""店内の背景。材質番号の絵を「塗り→灯りで段を決める→ディザ」で描く。店の幅 960×216。"""
from palette import *
from PIL import ImageDraw
W,H=960,216; FL=172                                 # 壁と床の境目
rng=np.random.RandomState(21); BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
class Scene:
    def __init__(s):
        s.m=np.zeros((H,W),int); s.b=np.zeros((H,W)); s.fix=np.zeros((H,W),bool)   # 材質 / 地の明るさ(段) / 灯りを受けない
    def rect(s,x,y,w,h,m,b=0,fix=False): X0,Y0=max(0,x),max(0,y); s.m[Y0:max(0,y+h),X0:max(0,x+w)]=START[m]; s.b[Y0:max(0,y+h),X0:max(0,x+w)]=b; s.fix[Y0:max(0,y+h),X0:max(0,x+w)]=fix
    def poly(s,pts,m,b=0,fix=False,ell=False):
        im=Image.new('1',(W,H)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if ell else d.polygon(pts,fill=1)); k=np.array(im); s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix
    def line(s,pts,m,b=0,w=1,fix=False):
        im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); k=np.array(im); s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix
    def bake(s,light):
        v=s.b+np.where(s.fix,0,light); lv=np.clip(np.floor(v+BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]*np.where(s.fix,0,.62)),0,4).astype(int); return np.where(s.m>0,s.m+lv,0)
Y,X=np.mgrid[0:H,0:W].astype(float)
SPINES=['must','burg','navy','teal','paper','rust','cream','denim','plant','black','stock','brass','neon','wall2']
def spines(s,x,y,w,h,b=.2):
    i=x
    while i<x+w:
        k=min(int(rng.choice([1,1,2,2,3])),x+w-i); m=SPINES[rng.randint(len(SPINES))]; t=rng.randint(0,3) if rng.rand()<.35 else 0; bb=b+rng.uniform(-.5,.5)
        s.rect(i,y+t,k,h-t,m,bb)
        if k>1 and rng.rand()<.6: s.rect(i,y+t+rng.randint(3,max(4,h-6)),k,rng.randint(1,4),'paper',b+.3)
        i+=k
        if rng.rand()<.1: s.rect(i,y,1,h,'dark',0); i+=1
def shelf(s,x,y,w,rows,rh=26,b=.0):
    s.rect(x-3,y-3,w+6,rows*rh+5,'wood',b-.1); s.rect(x-3,y-3,w+6,1,'wood',b+1.1); s.rect(x,y,w,rows*rh,'dark',.2)
    for r in range(rows):
        yy=y+r*rh; c=x
        while c<x+w: q=min(rng.randint(34,60),x+w-c); spines(s,c,yy+3,q-2,rh-6,b); s.rect(c+q-2,yy,2,rh-3,'wood',b+.2); c+=q
        s.rect(x-3,yy+rh-3,w+6,3,'wood',b+.3); s.rect(x-3,yy+rh-3,w+6,1,'wood',b+1.4)
def pendant(s,x,y): s.line([x,0,x,y],'dark',1); s.poly([(x-9,y+7),(x+9,y+7),(x+4,y),(x-4,y)],'brass',.6); s.rect(x-9,y+7,19,1,'brass',2.6); s.rect(x-4,y+8,9,3,'lamp',3.6,True); s.rect(x-2,y+11,5,1,'lamp',3,True)
SLOTS=[(368+i*37,44) for i in range(4)]+[(368+i*37,84) for i in range(4)]     # 壁に飾る8枚
def draw():
    import shop_form as F                                # 部品と段塗りの道具は shop_form.py
    L,pane,warm=F.light(); s=F.S4(L)
    F.p_room(s); F.p_floor(s)
    F.p_aircon(s); F.p_door(s); F.p_window(s); F.p_bench(s); F.p_stand(s)          # 入口、窓、ベンチ、傘立て
    F.p_bins(s); F.p_display(s); F.p_board(s)                        # レコードの箱、壁の8枚、掲示板
    F.p_shelf(s); F.p_counter(s); F.p_deck(s); F.p_amp(s); F.p_register(s)   # 奥の棚、レジ台、プレーヤー、アンプ、レジ
    for x in (764,900): F.p_speaker(s,x)
    F.p_sofa(s); F.p_poster(s); F.p_lamp(s); F.p_neon(s); F.p_clock(s)
    for x,y in F.PEND: F.pendant2(s,x,y)
    F.p_plant(s)
    F.form(s); m=s.bake(L); m=F.post(s,m,pane,warm); return s,L,m
def city(meta=False):
    """窓の外。雨の夜8時の街。640×110、左右がつながる。奥から 空 → 霞んだ高層 → 窓あかりのビル群 → 高架 → 手前の屋上。
    meta=True で (絵, 動かす場所の情報) を返す"""
    w,h=640,110; m=np.zeros((h,w),int); yy,xx=np.mgrid[0:h,0:w]; r=np.random.RandomState(8); D=BAY[yy%4,xx%4]; S=START; RAIL=58
    wd=lambda x,c: np.abs((x-c+w/2)%w-w/2)
    busy=lambda x: np.clip(np.exp(-(wd(x,250)/85.)**2)+.65*np.exp(-(wd(x,535)/48.)**2),0,1)     # にぎやかな一角(250 と 535 のあたり)
    def R(x,y,bw,bh,mat,l=0):
        if bw>0 and bh>0: m[max(0,y):max(0,y+bh),np.arange(x,x+bw)%w]=S[mat]+l
    def row(off,lo,hi):                                 # 一周ぶんの区切り
        out=[]; i=off
        while i<off+w:
            bw=r.randint(lo,hi)
            if off+w-(i+bw)<lo: bw=off+w-i
            out.append((i,bw)); i+=bw
        return out
    # 空。雲の下が街あかりで明るい
    T=2*np.pi/w; cl=.5*np.sin(T*2*xx+yy*.21+1)+.35*np.sin(T*5*xx-yy*.33)+.2*np.sin(T*9*xx+yy*.5); B=busy(xx)
    v=1.0+np.clip(yy/7.,0,1)*.75+np.clip((yy-10)/34.,0,1)*(.7+B*.6)+cl*.42; m[:]=S['night']+np.clip(np.floor(v+D*.1+.7),0,3).astype(int)                 # 雲は面で塗る(網は境目だけ)
    m[(B>.3)&(cl>.2)&(yy>12)&((cl-.2)*2.2+D*.25>1.05-(B-.3)*.9)]=S['stock']+2
    # いちばん奥: 霞んだ高層
    for i,bw in row(7,12,26):
        b=busy(i+bw/2); top=int(r.randint(12,36)-b*8)
        if r.rand()<.4: continue
        k=(yy>=top)&(wd(xx,i+bw/2-.5)<bw/2); m[k]=S['night']+np.where(D[k]*.2+.4<(yy[k]-top-8)/30.,2,1); R(i,top,1,h,'night',2)
        if r.rand()<.4: R(i+2,top-3,bw-5,3,'night',1)
        if r.rand()<.25: R(i+bw//2,top-9,1,9,'night',1)
        for wy in range(top+3,60,4):
            if r.rand()<.12+.4*b:
                a=r.randint(0,bw-4); n=r.randint(2,bw-a)
                for wx in range(i+1+a,i+a+n,2): R(wx,wy,1,1,'lamp',0)
    # 電波塔(暗い一角の見せ場)と、その手前の高層
    tx=418
    for y in range(3,56):
        hw=(y-3)*7//53; R(tx-hw,y,1,1,'black',2); R(tx+hw,y,1,1,'black',2)
        if hw>1 and (y%6==0): R(tx-hw,y,2*hw+1,1,'black',2)
        if hw>1: q=(y%6)*(2*hw)//6; R(tx-hw+q,y,1,1,'black',2)
    R(tx,0,1,4,'black',2); R(tx-3,17,7,1,'black',2); R(tx-5,32,11,1,'black',2)
    blink=[[tx,1],[tx-3,16],[tx+3,16],[tx-5,31],[tx+5,31]]
    for i,bw in row(-3,18,36):
        b=busy(i+bw/2); top=int(r.randint(24,44)-b*8); R(i,top,bw,h,'navy',2); R(i,top,bw,1,'navy',3); R(i,top+1,1,h,'navy',3); R(i+bw-3,top+1,3,h,'navy',1)
        if r.rand()<.5: R(i+3,top-2,bw//2,2,'navy',2); R(i+3,top-2,bw//2,1,'navy',3)
        for wy in range(top+3,60,4):
            if r.rand()<.1+.5*b:
                a=r.randint(0,max(1,bw-8)); n=r.randint(4,max(5,bw-a))
                for wx in range(i+2+a,min(i+bw-2,i+a+n),3): R(wx,wy,2,1,'lamp',0 if r.rand()<.6 else 1)
    # 中ほど: 窓あかりのビル群。階ごと・部屋ごとに灯す
    mtop=np.full(w,h); MID=[]; r2=np.random.RandomState(123)
    for i,bw in row(-9,24,50):
        b=busy(i+bw/2); top=int(np.clip(r.randint(36,52)-b*r.randint(0,14),27,52)); mat,l=[('dark',1),('wall',0),('navy',0),('dark',1),('wall',0)][r.randint(5)]; l+=1
        R(i,top,bw,h,mat,l); R(i,top,bw,1,mat,l+1); R(i,top+1,1,h,mat,l+1); mtop[np.arange(i,i+bw)%w]=top; sd=r.randint(3,7) if bw>30 else 0; R(i+bw-sd,top+1,sd,h,'black',1); fw=bw-sd; st=r.randint(3); p=.08+.6*b
        k=r.randint(4); MID.append((i,bw,top,mat,l,sd,k))
        if k==0: R(i+3,top-4,5,4,mat,l); R(i+3,top-4,5,1,mat,l+1)
        if k==1: R(i+fw//2,top-8,1,8,mat,l); R(i+fw//2-2,top-6,5,1,mat,l)
        if k==2: R(i+fw-11,top-3,8,3,mat,l)
        if st==0:                                       # 事務所: 階ごとの帯
            for fy in range(top+4,100,5):
                R(i+2,fy,fw-4,2,mat,l+1)
                if r.rand()<p*1.2:
                    a=r.randint(0,max(1,fw-12)); n=min(r.randint(6,fw),fw-4-a); c=('cream',2) if r.rand()<.3 else ('lamp',1 if r.rand()<.6 else 2); R(i+2+a,fy,n,2,*c)
                for x in range(i+2,i+fw-2,4): R(x,fy,1,2,mat,l)
        elif st==1:                                     # 集合住宅: 部屋ごと。ベランダの手すり
            for fy in range(top+4,100,7):
                for rx in range(i+2,i+fw-6,8):
                    R(rx-1,fy+4,7,1,mat,l+1); q=r.rand()
                    if q<p*.7: R(rx,fy,5,3,'lamp',1 if r.rand()<.6 else 2); R(rx+2,fy,1,3,'lamp',0)
                    elif q<p: R(rx,fy,5,3,'lamp',0); R(rx,fy,1,3,'cream',1)                        # カーテン越し
                    elif q<p*1.2: R(rx,fy,5,3,'denim',2); R(rx+1,fy+1,2,1,'denim',4)             # テレビ
                    elif q<.7: R(rx,fy,5,3,'black',1)
        else:                                           # 細い窓が2つずつ
            for fy in range(top+4,100,6):
                for rx in range(i+3,i+fw-6,9):
                    q=r.rand(); c=('lamp',1 if r.rand()<.5 else 2) if q<p*.8 else ('cream',1) if q<p else ('denim',3) if q<p*1.15 else (mat,l+1)
                    R(rx,fy,2,3,*c)
                    if q>p*1.15 or r.rand()<.7: R(rx+3,fy,2,3,*c)
                    else: R(rx+3,fy,2,3,mat,l+1)
    for i,bw,top,mat,l,sd,k in MID:                     # 屋上の物(別の乱数 r2)。手すり、給水塔、室外機。細いビルにも右の側面
        fw=bw-sd
        if sd==0: R(i+bw-2,top+1,2,h,'black',1)
        else: R(i+bw-sd,top,sd,1,mat,l)
        if r2.rand()<.55:
            R(i+1,top-2,fw-1,1,mat,l+1)
            for x in range(i+1,i+fw,4): R(x,top-1,1,1,mat,l+1)
        q=r2.rand(); tx=i+(fw-12 if k==0 else 3 if k in (1,2) else fw//2-3)
        if fw>=20 and q<.6 and top>30:
            R(tx+1,top-3,1,3,'black',1); R(tx+5,top-3,1,3,'black',1); R(tx,top-9,7,6,mat,l); R(tx,top-9,2,6,mat,l+1); R(tx+5,top-9,2,6,'black',1); R(tx+1,top-10,5,1,mat,l+1); R(tx+3,top-11,1,1,mat,l+1)
        elif fw>=16 and q<.85:
            for o in (0,7): R(tx+o,top-3,5,3,mat,l); R(tx+o,top-3,5,1,mat,l+1); R(tx+o+3,top-2,2,2,'black',1)
    # 煙突(左の暗い一角)
    cx=92; R(cx,20,5,h,'dark',1); R(cx,20,1,h,'dark',2); R(cx-1,20,7,1,'dark',2); R(cx,26,5,3,'rust',1); R(cx,38,5,3,'rust',1); blink.append([cx+2,19])
    for q,(ex,ey,er) in enumerate(((cx+5,16,3),(cx+10,12,4),(cx+17,8,5),(cx+26,5,5))):          # 煙
        k=(np.hypot(wd(xx,ex),(yy-ey)*1.5)<er)&(D<.2-q*.15)&(m<S['night']+3)&(m>=S['night']); m[k]+=1
    # 屋上の大きなネオン看板、縦のネオン
    flick=[]
    def glow(x,y,bw,bh,mat,rad=5):
        d=np.maximum(np.maximum(x-xx,xx-(x+bw-1)),np.maximum(y-yy,yy-(y+bh-1))); d=np.minimum(d,np.maximum(np.maximum(x-xx-w,xx+w-(x+bw-1)),0)+99*(x+bw<=w))
        k=(d>0)&(d<=rad)&(D+.47<.75-d/rad*.8)&(m<S['lamp']); m[k]=S[mat]+0
    x0,y0,ws,hs=234,17,46,13
    for lx in (x0+4,x0+ws//2,x0+ws-5): R(lx,y0+hs,1,int(mtop[lx%w])-y0-hs,'black',1)
    R(x0+4,y0+hs+3,ws-8,1,'black',1); glow(x0,y0,ws,hs,'neon',6); R(x0-1,y0-1,ws+2,hs+2,'black',0); R(x0,y0,ws,hs,'neon',0)
    for k in range(5):
        bx=x0+4+k*8; g=[(0,0,5,2),(0,0,2,8),(3,3,2,5),(0,6,5,2),(0,3,5,2),(3,0,2,8)]
        for j in r.choice(6,3,replace=False): a,b_,c,d=g[j]; R(bx+a,y0+2+b_,c,d,'neon',2)
    R(x0+3,y0+hs-2,ws-6,1,'teal',2); flick.append([x0,y0,ws,hs])
    x0,y0,ws,hs=316,34,7,22; glow(x0,y0,ws,hs,'teal',4); R(x0-1,y0-1,ws+2,hs+2,'black',0); R(x0,y0,ws,hs,'teal',1)
    for k in range(4): R(x0+1,y0+2+k*5,5,3,'teal',3 if k!=2 else 2); R(x0+3,y0+3+k*5,1,1,'teal',1)
    flick.append([x0,y0,ws,hs])
    x0,y0,ws,hs=550,36,5,17; glow(x0,y0,ws,hs,'neon',3); R(x0-1,y0-1,ws+2,hs+2,'black',0); R(x0,y0,ws,hs,'neon',1)
    for k in range(3): R(x0+1,y0+2+k*5,3,3,'neon',2)
    flick.append([x0,y0,ws,hs])
    for x0,y0,ws,mat in((196,50,9,'teal'),(292,47,7,'lamp'),(516,49,8,'teal')): R(x0-1,y0-1,ws+2,5,'black',0); R(x0,y0,ws,3,mat,1); R(x0+1,y0+1,ws-2,1,mat,2)   # 小さな袖看板
    # 高架の線路と小さな駅
    for px in range(20,w,64): R(px,RAIL+4,3,h,'black',1); R(px-2,RAIL+4,7,2,'black',1)
    R(0,RAIL,w,1,'metal',1); R(0,RAIL+1,w,3,'black',0); R(0,RAIL+4,w,1,'dark',1)
    for px in range(0,w,8): R(px,RAIL+2,1,2,'dark',1)
    for px in range(52,w,64): R(px,RAIL-8,1,8,'dark',2); R(px-2,RAIL-8,3,1,'dark',2)
    R(0,RAIL-7,w,1,'dark',2)
    sx=452; R(sx-2,RAIL-8,54,2,'black',1); R(sx-2,RAIL-8,54,1,'dark',2)
    for px in (sx,sx+17,sx+33,sx+49): R(px,RAIL-6,1,6,'black',1)
    for px in range(sx+2,sx+48,6): R(px,RAIL-6,3,1,'cream',2)
    R(sx,RAIL,50,1,'cream',0); R(sx+22,RAIL-5,6,2,'teal',2)
    # 手前: 低い屋上。給水塔、アンテナ、物干し、室外機、看板の裏、階段室
    kinds=['tank','ant','ac','stair','wash','sign','ant','ac','tank','stair','ant','wash','ac','sign']; ki=0
    for i,bw in row(23,44,88):
        b=busy(i+bw/2); top=r.randint(70,90); gap=8 if r.rand()<.4 else 0; nw=bw-gap
        if gap: R(i+nw,92,gap,h,'black',1); R(i+nw,92,gap,1,'dark',2); R(i+nw+2,96,4,4,'lamp',0)
        R(i,top,nw,h,'black',0); R(i,top+1,nw,2,'black',1); R(i,top,nw,1,'dark',3)
        for fy in range(top+8,h,10):
            for rx in range(i+4,i+nw-7,10):
                q=r.rand(); p=.1+.3*b
                if q<p: c=r.rand()<.45; R(rx,fy,6,6,'lamp',0 if c else 1); R(rx,fy,6,1,'lamp',1 if c else 2); R(rx+3,fy,1,6,'black',0); (R(rx,fy,2,6,'cream',1) if c else None)
                else: R(rx,fy,6,6,'black',2 if q<.6 else 1); R(rx+3,fy,1,6,'black',0)
        px=i+r.randint(3,8)
        while px<i+nw-12:
            kd=kinds[ki%len(kinds)]; ki+=1
            if kd in('tank','sign') and top<(74 if kd=='tank' else 79): kd='ac'
            if kd=='tank':
                R(px+1,top-4,1,4,'black',1); R(px+7,top-4,1,4,'black',1); R(px+1,top-2,7,1,'black',1); R(px,top-12,9,8,'dark',1); R(px,top-12,2,8,'dark',3); R(px,top-9,9,1,'black',0); R(px+1,top-13,7,1,'dark',2); R(px+3,top-14,3,1,'dark',2); px+=14
            elif kd=='ant':
                R(px+3,top-16,1,16,'black',1); R(px,top-15,7,1,'black',1); R(px+1,top-12,5,1,'black',1); R(px,top-9,7,1,'black',1); px+=11
            elif kd=='ac':
                for q in (0,8): R(px+q,top-4,6,4,'dark',1); R(px+q,top-4,6,1,'dark',3); R(px+q+2,top-2,2,2,'black',0)
                px+=18
            elif kd=='stair':
                R(px,top-10,14,10,'dark',1); R(px,top-10,1,10,'dark',2); R(px-1,top-11,16,1,'dark',3); R(px+4,top-7,4,7,'wood2',1); R(px+4,top-7,4,2,'wood2',2); R(px+7,top-4,1,1,'black',0); R(px+5,top-9,2,1,'lamp',2); R(px+3,top,6,1,'wood2',2); px+=19
            elif kd=='wash':
                R(px,top-8,1,8,'black',1); R(px+18,top-8,1,8,'black',1); R(px,top-7,19,1,'dark',3); R(px+3,top-6,3,4,'paper',1); R(px+8,top-6,2,3,'denim',2); R(px+12,top-6,4,5,'cream',1); px+=24
            else:
                R(px+3,top-6,1,6,'black',1); R(px+22,top-6,1,6,'black',1); R(px,top-16,26,10,'black',1)
                for q in range(0,26,5): R(px+q,top-16,1,10,'dark',2)
                R(px,top-11,26,1,'dark',2); R(px,top-17,26,1,'neon',0)
                for q in range(2,26,6): R(px+q,top-18,1,1,'lamp',2)
                px+=31
            px+=r.randint(2,9)
    for p_ in blink: R(p_[0],p_[1],1,1,'rust',2)
    info=dict(w=w,blink=blink,rail=dict(y=RAIL,x0=0,x1=w),flicker=flick)
    return (m,info) if meta else m
def jackets():
    """60×60 のジャケット8枚。並びは曲の番号順"""
    out=[]
    def new(m,l): s=np.full((60,60),START[m]+l); return s
    def P(j,pts,m,l,e=False):
        im=Image.new('1',(60,60)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if e else d.polygon(pts,fill=1)); j[np.array(im)]=START[m]+l
    def R(j,x,y,w,h,m,l): j[max(0,y):y+h,max(0,x):x+w]=START[m]+l
    y,x=np.mgrid[0:60,0:60]; D=np.tile(BAY,(15,15))
    j=new('must',3); j[:]=START['rust']+np.clip(np.floor(2+y/20+D),2,4).astype(int); P(j,(16,12,44,40),'lamp',3,True); R(j,0,34,60,26,'scarf',1)          # 夕凪
    for k in range(9): w=30-k*2+(k%2)*8; R(j,30-w//2,35+k*2,w,1,'lamp',3 if k<4 else 2)
    P(j,[(0,60),(0,50),(26,47),(60,54),(60,60)],'black',1); R(j,30,46,14,4,'paper',4); R(j,33,43,7,3,'paper',3); R(j,32,49,3,2,'black',0); R(j,40,50,3,2,'black',0); out.append(j)
    j=new('burg',1); c=np.hypot(x-30,y-27); a=np.arctan2(y-27,x-30); j[((a*8/np.pi).astype(int)%2==0)&(c>16)]=START['neon']+1; q=c<17; u=np.floor(np.arcsin(np.clip((y-27)/17,-1,1))*5); v=np.floor(np.arcsin(np.clip((x-30)/np.maximum(np.sqrt(np.maximum(289-(y-27)**2,1)),1),-1,1))*5)      # ミラーボール
    j[q]=(START['metal']+((u*3+v*5+u*v)%4+1).astype(int))[q]; R(j,29,0,2,10,'metal',2); 
    for px,py in((21,19),(38,31),(26,36)): R(j,px,py-2,1,5,'paper',4); R(j,px-2,py,5,1,'paper',4)
    R(j,0,52,60,8,'black',0); R(j,6,55,48,2,'neon',3); out.append(j)
    j=new('night',1); R(j,20,10,22,44,'paper',2); R(j,20,10,22,1,'paper',4); R(j,20,26,22,1,'paper',0); R(j,38,16,1,7,'paper',0); R(j,38,30,1,10,'paper',0); R(j,41,10,1,44,'paper',1); P(j,[(20,54),(42,54),(56,60),(2,60)],'night',3); R(j,20,26,1,28,'lamp',4); R(j,19,27,1,26,'lamp',2); out.append(j)       # 冷蔵庫
    j=new('paper',3); P(j,(8,12,52,56),'denim',3,True); j[36:]=START['paper']+3                                                                          # 青い傘
    for k in range(4): P(j,(8+k*11,31,19+k*11,41),'paper',3,True)
    P(j,[(30,12),(19,35),(30,33)],'denim',2); P(j,[(30,12),(41,35),(47,30)],'denim',4); R(j,30,8,1,42,'black',1); R(j,25,50,6,1,'black',1); R(j,25,47,1,3,'black',1)
    for px,py in((6,8),(14,4),(48,6),(54,18),(4,24),(56,34)): R(j,px,py,1,4,'denim',2)
    out.append(j)
    j=new('plant',3)                                                                                                                                     # 団地
    for k in range(3): 
        bx=4+k*19; R(j,bx,14-k%2*6,16,46,'cream',3); R(j,bx+14,14-k%2*6,2,46,'cream',1)
        for r in range(7):
            for q in range(3): R(j,bx+2+q*4,18-k%2*6+r*6,3,3,['navy','lamp','rust','navy'][(r*3+q+k*5)%4],2)
    P(j,(36,2,48,14),'neon',3,True); R(j,0,54,60,6,'rust',2); out.append(j)
    j=new('teal',0)                                                                                                                                      # 雨だれ
    c=np.hypot((x-30)*.8,(y-44)*2.4); j[(c%9<2.2)&(c<40)]=START['teal']+3; P(j,(24,20,36,34),'must',3,True); P(j,[(30,6),(25,24),(35,24)],'must',3); R(j,27,24,2,5,'must',4); R(j,0,0,60,3,'plant',3); R(j,0,3,60,2,'must',3); R(j,0,5,60,2,'rust',3); out.append(j)
    j=new('neon',0); st=np.random.RandomState(4)                                                                                                         # 星くずテレビ
    for _ in range(34): R(j,st.randint(60),st.randint(60),1,1,'paper',st.randint(2,5))
    R(j,10,18,40,30,'rust',2); R(j,10,18,40,1,'rust',4); R(j,14,22,26,21,'teal',1); j[22:43,14:40]=START['teal']+np.clip(((x[22:43,14:40]+y[22:43,14:40])//3)%4+1,0,4); R(j,43,24,4,3,'brass',4); R(j,43,30,4,3,'brass',3); R(j,16,48,3,5,'black',1); R(j,41,48,3,5,'black',1); 
    for a,b0 in(((30,18),(20,4)),((30,18),(42,6))): im=Image.new('1',(60,60)); ImageDraw.Draw(im).line([a,b0],fill=1); j[np.array(im)]=START['metal']+4
    out.append(j)
    j=new('navy',1); j[:]=START['navy']+np.clip(np.floor(3.2-y/22+D),0,3).astype(int); P(j,(6,24,48,46),'denim',3,True); P(j,[(40,32),(56,18),(58,24),(52,30),(57,38),(50,40)],'denim',3); P(j,(8,35,42,47),'paper',2,True); R(j,16,33,4,1,'black',0); P(j,(44,4,54,14),'lamp',4,True); P(j,(41,3,50,12),'navy',3,True)  # ねむる鯨
    for px,py in((18,8),(10,14),(30,12),(34,5)): R(j,px,py,1,1,'paper',4)
    out.append(j); return out
def save(m,f): Image.fromarray(m.astype('u1'),'L').save(f,optimize=True)
def logo():
    """題字。文字を小さく描いて二値にする"""
    from PIL import ImageFont
    F='/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc'; o=np.zeros((74,150),int)
    def put(t,size,x,y,m,l,sx=1.0):
        f=ImageFont.truetype(F,size*4); b=f.getbbox(t); im=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8)); ImageDraw.Draw(im).text((4-b[0],4-b[1]),t,font=f,fill=255); im=im.resize((max(1,int(im.width/4*sx)),im.height//4),Image.BOX); k=np.array(im)>118; h,w=k.shape
        for dx,dy,mm,ll in((1,2,'black',0),(0,0,m,l)): v=o[y+dy:y+dy+h,x+dx:x+dx+w]; v[k[:v.shape[0],:v.shape[1]]]=START[mm]+ll
        return x+w
    put('雨やどり',30,2,2,'lamp',4); put('レコード',30,26,37,'neon',3); return o
if __name__=='__main__':
    import sys,json,os
    if sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); from fine_rooms import fine; s,L,m=draw(); save(fine('shop',m),O+'/shop.png'); c,ci=city(True); save(c,O+'/city.png'); json.dump(ci,open(O+'/city.json','w'),separators=(',',':')); save(np.hstack(jackets()),O+'/jackets.png'); save(logo(),O+'/logo.png')
        json.dump({'names':NAMES,'base':[''.join('%02x'%int(v) for v in c) for c in BASE[:1+5*len(NAMES)]]},open(O+'/palette.json','w')); sys.exit()
    s,L,m=draw(); c=np.roll(city(),-(int(sys.argv[2]) if len(sys.argv)>2 else 0),1)[:,:320]; full=m.copy(); z=full[34:144,10:330]; z[z==0]=c[z==0]; J=jackets()   # 2つ目の引数は夜景の横ずれ
    for (sx,sy),j in zip(SLOTS,J): full[sy:sy+30,sx:sx+30]=j[::2,::2]
    full=np.vstack([full,np.hstack([np.pad(j,((4,0),(4,56)),constant_values=0) for j in J])]); view(full,2).save(sys.argv[1])
