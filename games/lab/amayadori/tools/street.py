"""店までの通り。雨の夜、アパートからレコード屋まで。作り方は shop.py と同じ(材質を塗る→灯りで段を決める→ディザ)。960×216。
python street.py save … 下絵に street_fine.py の描き込みを重ねて、assets/street.png と street.json を書く / python street.py 出力.png [x0 x1] … 色つきの確認画像"""
from shop import *                                   # Scene, W, H, FL, BAY, X, Y, SPINES, save と palette 一式
rng=np.random.RandomState(33)
class St(Scene):
    """shop.Scene に「灯りの受け方 rv」と「奥行きの層 z」を足したもの"""
    def __init__(s): super().__init__(); s.rv=np.ones((H,W)); s.z=np.zeros((H,W),int); s.k=1.0; s.lay=2
    def put(s,k,m,b,fix): s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix; s.rv[k]=s.k; s.z[k]=s.lay
    def rect(s,x,y,w,h,m,b=0,fix=False): k=np.zeros((H,W),bool); k[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=True; s.put(k,m,b,fix)
    def poly(s,pts,m,b=0,fix=False,ell=False):
        im=Image.new('1',(W,H)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if ell else d.polygon(pts,fill=1)); s.put(np.array(im),m,b,fix)
    def line(s,pts,m,b=0,w=1,fix=False): im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); s.put(np.array(im),m,b,fix)
    def ring(s,cx,cy,r,m,b,t=.8): s.put(np.abs(np.hypot(X-cx,Y-cy)-r)<t,m,b,True)
    def wear(s,x,y,w,h,n,db=-.45,mat=None,only=None,vert=False):
        """汚れ。2〜5ドットの塊(vert は雨だれの縦筋)。only の材質の上にだけ付ける"""
        for _ in range(n):
            px=x+rng.randint(w); py=y+rng.randint(h); cw,ch=(1,rng.randint(4,16)) if vert else (rng.randint(2,6),rng.randint(1,4))
            k=np.zeros((H,W),bool); k[py:min(py+ch,y+h),px:min(px+cw,x+w)]=True
            if not vert and cw>2 and ch>1: k[py,px]=False
            if only: k&=s.m==START[only]
            if mat: s.m[k]=START[mat]; s.b[k]=db
            else: s.b[k]+=db
    def bake(s,L):
        v=s.b+np.where(s.fix,0,L*s.rv); lv=np.clip(np.floor(v+BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]*np.where(s.fix,0,.62)),0,4).astype(int); return s.m+lv
from street_form import *                            # 部品と、面を段で割る道具(R P E box cyl pipe plant pot aircon meter drips blots tufts bars crack Form)
class S3(Form,St):
    """St に「焼いたあとの段 f」と「落ち影 sh」を足したもの。あとから描いた物は、前の段と影を消す"""
    def __init__(s): St.__init__(s); s.form_init()
    def put(s,k,m,b,fix): St.put(s,k,m,b,fix); s.f[k]=0; s.sh[k]=False
def far(s):
    """空と遠くのビル。灯りは受けない。手前より1〜2段しずめる(窓あかりは1〜2段まで)"""
    s.lay=0; s.k=0; s.rv[:]=0
    v=.7+np.clip(Y/104,0,1.5)*2.0+.85*np.clip(np.sin(X/53+1.6*np.sin(Y/11+X/140))*np.sin(Y/7.5+X/97+.6),0,1)*(Y<92)   # 雲は段の帯で
    lv=np.floor(v); lo=np.floor(v-.12); k=(lo<lv)&CK; lv[k]=lo[k]
    s.m[:]=START['night']; s.b[:]=np.clip(lv,0,3)+.5; s.fix[:]=True
    V=lambda x,y,w,h,m,b: s.rect(x,y,w,h,m,b+.5,True)
    r=np.random.RandomState(8)
    for zi,(mat,lo_,hi) in enumerate((('night',6,52),('navy',40,96))):
        i=112
        while i<740:
            bw=r.randint(20,44); top=r.randint(lo_,hi); side=max(5,bw//3)
            V(i,top,bw,FL-top,mat,1 if zi==0 else 0)
            if zi==0: V(i+bw-side,top,side,FL-top,'navy',1)                   # 奥の列: 右の面が影
            else: V(i,top,side,FL-top,'navy',1)                               # 手前の列: 左の面が街あかりを拾う
            V(i,top,bw,1,mat,2 if zi==0 else 1)                               # 屋上のふち
            k=r.randint(5)                                                    # 屋上の物
            if k==0: x=i+r.randint(2,bw-9); V(x,top-6,7,5,mat,1 if zi==0 else 0); V(x,top-6,7,1,mat,2 if zi==0 else 1); V(x+1,top-1,1,1,mat,0); V(x+5,top-1,1,1,mat,0)   # 高架水槽
            elif k==1: x=i+r.randint(3,bw-3); V(x,top-10,1,10,mat,1 if zi==0 else 0); V(x-2,top-7,5,1,mat,1 if zi==0 else 0); V(x,top-11,1,1,'neon',1)                     # 避雷針と赤い灯
            elif k==2: x=i+r.randint(2,bw-10); V(x,top-4,9,4,mat,1 if zi==0 else 0); V(x,top-4,9,1,mat,2 if zi==0 else 1)                                                    # 塔屋
            mode=r.randint(4); p=(.03,.2,.06,.12)[mode]
            for wy in range(top+4,FL-6,6):
                row=(mode==2 and r.rand()<.2); c0=['lamp','teal','lamp','neon','lamp'][r.randint(5)]
                for wx in range(i+3,i+bw-3,5):
                    if row and r.rand()<.85: V(wx,wy,2,3,c0,1)
                    elif r.rand()<p: V(wx,wy,2,3,['lamp','teal','lamp','neon','lamp'][r.randint(5)],r.randint(1,2 if zi==0 else 3))
                    elif mode and zi==1 and wx>=i+side: V(wx,wy,2,3,'navy',1)                                           # 消えた窓(形だけ)
            i+=bw+r.randint(-4,8)
    for bx,by,bw,bh,mat in((246,30,7,26,'neon'),(432,14,20,7,'teal'),(650,6,6,14,'lamp')):                              # 屋上の看板3つ
        V(bx-1,by-1,bw+2,bh+2,'black',0); V(bx,by,bw,bh,mat,1)
        for t in range(2,max(bw,bh)-3,6): (V(bx+2,by+t,bw-4,4,mat,2) if bh>bw else V(bx+t,by+2,4,bh-4,mat,2))
        (V(bx+2,by+bh+1,1,5,'black',0),V(bx+bw-3,by+bh+1,1,5,'black',0))                                                # 看板の脚
def mid(s):
    """塀の向こう。倉庫、家、木。地は0段、部品だけ1段(手前の建物より沈める)"""
    s.lay=1; s.k=.3
    # 倉庫(波板)。波のかげ、さびの筋、高窓、屋根の換気塔
    s.rect(150,72,92,100,'dark',1.4)
    for x in range(152,242,4): s.F(x,74,1,98,-1)
    s.rect(148,69,96,3,'dark',2.4); s.rect(148,72,96,1,'dark',.4)
    for x,l in ((163,14),(187,22),(188,9),(214,17),(231,11)): s.rect(x,73,1,l,'rust',1.2)
    s.rect(160,80,34,9,'black',.5); s.rect(159,79,36,1,'dark',2.4)
    for y in (82,85): s.rect(161,y,32,1,'dark',2.4)
    s.rect(176,80,1,9,'dark',2.4)
    s.rect(222,60,3,10,'dark',1.4); s.rect(218,57,11,3,'dark',2.4); s.rect(218,60,11,1,'dark',.4)
    s.poly((186,61,198,70),'dark',1.4,ell=True); s.rect(186,65,13,1,'dark',2.4); s.rect(191,61,1,9,'dark',2.4); s.rect(189,69,7,1,'dark',.4)   # 回る換気塔
    s.rect(239,73,2,99,'dark',2.4)
    # 家(妻側)。破風、屋根裏の換気口、下見板、窓(カーテン半分)、アンテナ
    s.rect(286,70,90,102,'wall2',.5); s.poly([(284,70),(326,46),(374,70)],'wall2',.5)
    for y in range(77,172,7): s.rect(290+(y%3)*9,y,84-(y%4)*11,1,'wall2',1.3)
    s.line([280,68,326,43,376,69],'dark',3.3,2); s.line([281,70,326,46,375,71],'black',.4,1)
    s.rect(322,55,9,6,'black',.5); s.rect(322,57,9,1,'wall2',1.3); s.rect(322,59,9,1,'wall2',1.3)
    s.rect(304,78,26,22,'wood2',1.4); s.rect(307,81,20,16,'brass',1.5,True); s.rect(307,81,8,16,'brass',.5,True); s.rect(310,81,1,16,'brass',1.5,True); s.rect(313,81,1,16,'brass',1.5,True)
    s.rect(319,83,4,3,'brass',2.5,True); s.rect(316,81,1,16,'wood2',1.4,True); s.rect(307,88,20,1,'wood2',1.4,True); s.rect(303,100,28,2,'wood2',1.4); s.rect(323,94,3,3,'wood2',.5,True)
    s.line([340,56,340,36],'dark',2.4); s.rect(335,38,11,1,'dark',2.4); s.rect(336,42,9,1,'dark',2.4); s.rect(337,46,7,1,'dark',2.4)
    s.rect(288,72,2,100,'wall2',1.3)
    q=np.random.RandomState(14)
    for cx,cy,rx,ry in ((352,86,15,12),(365,97,12,11),(340,99,11,9),(358,73,9,8),(370,82,8,9)):                      # 塀ごしの木(小さな葉のかたまりを重ねる。左上が1段明るい)
        for _ in range(8):
            a=q.rand()*6.3; d=q.rand()**.5; px=int(cx+np.cos(a)*d*rx); py=int(cy+np.sin(a)*d*ry); rr=q.randint(3,6)
            s.poly((px-rr,py-rr+1,px+rr,py+rr-1),'plant',.5,ell=True); s.poly((px-rr,py-rr+1,px+1,py),'plant',1.4,ell=True)
        s.rect(cx-rx//2,cy-ry+2,3,2,'plant',2.4)
    s.rect(354,96,2,12,'wood2',.5); s.rect(349,91,3,2,'plant',.5); s.rect(361,90,4,2,'plant',.5)
def home(s):
    """アパート(左端)。光: 玄関灯(70,82)がポスト・貼り紙・戸・階段の下半分を照らす。2階の廊下と階段の上は暗いまま"""
    # ── 2階: 廊下の奥の壁、戸、灯りのついた窓、洗濯機、手すり
    s.rect(0,0,134,46,'wall2',.75)
    s.rect(22,0,26,46,'metal',.7); s.rect(24,0,22,46,'navy',.95); s.F(24,0,1,46,1); s.F(27,20,17,1,1); s.F(27,41,17,1,1); s.F(43,6,1,14,1); s.F(43,26,1,15,1)
    s.rect(40,24,2,4,'brass',1.4); s.rect(31,9,6,2,'paper',1.0); s.rect(29,29,9,2,'metal',1.2)
    box(s,84,2,30,40,'metal',.9)
    s.rect(87,5,24,34,'brass',1.5,True); s.rect(87,5,24,3,'brass',.5,True); s.rect(100,8,11,13,'brass',2.5,True); s.rect(87,31,24,8,'brass',.5,True)   # 2階の窓は1階より沈める(灯りのまわりだけ2段)
    s.rect(100,31,3,8,'wood2',1.5,True); s.rect(104,34,6,5,'wood2',1.5,True); s.rect(106,30,2,4,'plant',1.5,True); s.rect(105,31,4,1,'plant',1.5,True)
    for i,x in enumerate(range(87,98)): s.rect(x,5,1,34,'burg',1.5 if i%3 else .5,True)
    s.rect(87,5,11,2,'burg',.5,True); s.rect(105,8,1,3,'wood2',1.5,True); s.rect(103,11,5,2,'lamp',2.5,True)
    s.rect(98,5,2,34,'metal',1.5,True); s.rect(87,21,24,1,'metal',1.5,True)
    box(s,3,24,16,22,'paper',.3); s.rect(3,24,16,3,'paper',.7); s.rect(5,25,5,1,'dark',.5); s.rect(15,25,2,1,'teal',1.4); s.F(4,30,14,1,-1); s.rect(19,34,2,12,'dark',1.0)   # 洗濯機と排水のホース
    s.rect(0,46,134,7,'stock',1.2); s.F(0,46,134,1,1); s.rect(0,53,134,3,'dark',.4)
    drips(s,2,132,47,9,3,3,6,only=('stock',))
    s.line([54,18,80,18],'metal',1.0)                                                                # 干しっぱなしのタオル(ひだ3本、すその縞)
    s.rect(57,18,20,17,'paper',.3); s.rect(57,35,8,2,'paper',.3); s.rect(70,35,7,1,'paper',.3); s.F(64,19,2,18,1); s.F(74,19,2,17,1); s.rect(57,29,20,2,'navy',1.0); s.rect(57,18,20,1,'paper',.8)
    for x in range(1,134,5): s.rect(x,16,1,30,'metal',1.0)
    s.rect(0,14,134,2,'metal',1.0); s.F(0,14,134,1,1); s.rect(0,30,134,1,'metal',1.0)
    s.line([119,15,119,36],'navy',1.2,2); s.F(120,17,1,20,-1); s.line([118,14,118,11,121,11,121,13],'wood',1.6); s.rect(119,37,1,2,'metal',1.2)   # 手すりに掛けた傘
    # ── 1階の壁(モルタル)。床板の影、雨だれ、はがれ、ひび。腰は石
    s.rect(0,56,134,94,'wall2',.7); s.rect(131,56,3,116,'wall2',.4)
    s.sh[56:60,0:131]=True
    s.rect(0,150,131,22,'stock',1.0); s.F(0,150,131,1,1); s.F(0,151,131,1,-1)
    for x in range(20,131,28): s.F(x,152,1,20,-1)
    drips(s,2,100,60,7,21,8,26,only=('wall2',)); blots(s,0,62,131,86,9,22,-1,('wall2',)); blots(s,0,62,131,86,5,23,1,('wall2',),5); blots(s,0,152,131,18,6,24,-1,('stock',))
    crack(s,113,60,5,7,only=('wall2',)); crack(s,50,60,3,9,only=('wall2',)); crack(s,96,140,3,4,only=('wall2','stock'))
    meter(s,33,61); meter(s,45,61); s.rect(30,59,30,1,'metal',.8); s.rect(60,59,1,17,'metal',.8); s.rect(60,76,4,1,'metal',.8)       # メーター2つと配線
    # 玄関灯(かさ、かご、裏板)
    s.rect(62,75,16,3,'metal',1.3); s.F(62,75,16,1,1); s.rect(64,78,12,9,'metal',.9)
    s.rect(65,78,10,8,'lamp',3.5,True); s.rect(66,79,8,6,'lamp',4.5,True); s.rect(66,86,8,1,'lamp',2.5,True); s.rect(70,78,1,8,'lamp',2.5,True); s.rect(65,82,10,1,'lamp',3.5,True)
    # 貼り紙(テープ、めくれた角)と、その上から貼った小さい紙
    s.rect(78,90,18,12,'paper',.6); bars(s,80,93,(13,9),'dark',.6); s.rect(80,99,11,1,'rust',1.0); s.rect(78,90,2,1,'cream',1.4); s.rect(94,90,2,1,'cream',1.4)
    s.poly([(92,102),(96,102),(96,98)],'wall2',.8); s.poly([(91,101),(95,97),(92,98)],'paper',.2); s.sh[102:104,79:97]=True
    # 集合ポスト(3×3)。上板、ふた、口、名札、錠、はみ出したチラシ
    s.rect(60,106,38,31,'metal',.5); s.poly([(59,105),(98,105),(97,103),(61,103)],'metal',1.2); s.rect(59,105,40,1,'metal',.5)
    for j in range(3):
        for i in range(3):
            x=61+i*12; y=108+j*9; s.rect(x,y,11,8,'metal',.9); s.F(x,y,11,1,1); s.F(x+10,y+1,1,7,-1); s.rect(x+2,y+2,7,1,'dark',.3)
            if (i*2+j)%4!=1: s.rect(x+2,y+5,4,2,'paper' if (i+j)%2 else 'cream',.7)
            s.rect(x+8,y+5,1,1,'brass',1.2)
    s.rect(62,107,8,4,'paper',1.1); s.F(62,110,8,1,-1); s.poly([(86,112),(93,111),(94,120),(87,121)],'cream',1.0); s.rect(88,115,4,1,'rust',1.0); s.rect(74,126,5,5,'paper',1.0); s.F(74,130,5,1,-1)
    for x,y,w in ((60,134,4),(95,119,3),(72,136,5),(83,107,3)): s.rect(x,y,w,2,'rust',.9)
    s.sh|=R(59,137,100,141)&s.M('wall2'); s.sh|=R(98,108,100,137)&s.M('wall2')
    # 1階の戸(鉄)。枠、ドアクローザー、押し出しの鏡板2枚、郵便受け、のぞき穴、にぎり、下のよろい
    s.rect(102,82,28,90,'metal',.6); s.F(102,82,28,1,1); s.rect(104,84,24,88,'navy',1.0)
    s.F(104,84,1,88,1); s.F(127,84,1,88,-1)
    for y0,y1 in ((89,113),(131,165)): s.F(107,y0,18,1,-1); s.F(107,y0,1,y1-y0,-1); s.F(107,y1-1,18,1,1); s.F(124,y0+1,1,y1-y0-1,1)
    s.rect(110,84,13,2,'metal',1.0); s.line([112,86,118,89],'metal',1.0)
    s.rect(109,116,12,5,'metal',1.1); s.F(109,116,12,1,1); s.rect(111,118,8,1,'dark',.3); s.rect(111,94,7,3,'paper',.9); s.rect(112,95,4,1,'dark',.6); s.rect(116,104,1,1,'brass',1.6)
    s.rect(123,123,3,10,'metal',1.0); s.rect(124,124,1,2,'dark',.3); s.rect(120,129,5,2,'brass',1.4); s.F(120,129,5,1,1)
    for y in (152,155,158): s.rect(110,y,12,1,'dark',.5)
    s.rect(100,170,32,2,'stock',1.5); s.F(100,170,32,1,1)
    # ── 外階段(左へ上がる)。下にプロパンのボンベ2本
    s.k=.55; s.poly([(0,100),(54,172),(0,172)],'dark',.6); s.k=.3
    for x in (6,20):
        cyl(s,x,138,11,34,'metal',.8); s.rect(x+2,133,7,5,'metal',.7); s.rect(x+3,134,5,3,'dark',.4); s.rect(x+4,131,3,3,'brass',1.3)
        s.F(x,147,11,1,-1); s.F(x,165,11,1,-1); s.rect(x+2,152,7,7,'rust',.9); s.rect(x+3,154,5,1,'paper',.9); s.rect(x+3,156,3,1,'paper',.9); s.rect(x,169,11,3,'metal',.4)
    s.line([11,131,11,126,25,126,25,131],'black',1.0)
    for x in range(4,34,2): s.rect(x,143+(x%4==0),1,1,'metal',1.3)
    s.k=1
    s.poly([(0,88),(0,100),(54,172),(62,172),(62,170)],'metal',.8); s.line([0,88,62,170],'metal',1.5); s.line([0,100,54,172],'dark',.4)
    for i in range(11):
        x=55-i*6; y=163-i*8; s.rect(x-3,y,10,2,'metal',1.4); s.F(x-3,y,10,1,1); s.rect(x-3,y+2,9,1,'dark',.3); s.poly([(x-2,y+3),(x+2,y+3),(x-2,y+6)],'metal',.3)
    for x,y in ((40,146),(22,121),(9,103),(52,160),(31,134)): s.rect(x,y,3,2,'rust',1.0)
    s.line([0,52,62,134],'metal',1.2,2); s.line([0,53,62,135],'metal',.4,1); s.line([0,70,62,152],'metal',.75,1)
    for x in range(8,62,13): yt=int(54+x*82/62); s.rect(x,yt,1,int(88+x*82/62)-yt,'metal',.8)
    box(s,61,133,3,39,'metal',1.0,d=0); s.rect(60,131,5,2,'metal',1.3)
    # 雨どい(留め金2つ、下の曲がり)と、戸のわきの鉢
    pipe(s,127,0,150,'metal',.7,3,br=(60,120)); s.rect(125,148,5,3,'metal',.7); s.rect(128,90,1,2,'rust',.9); s.rect(127,131,2,2,'rust',.9)
    pot(s,119,13,12); plant(s,125,160,10,7,.8,.36,3)
def wall(s):
    """ブロック塀、自販機、空き缶入れ、バス停、ベンチ。光: 自販機の窓(冷たい白)。塀は自販機のまわりだけ青く明るむ"""
    s.rect(134,106,238,66,'stock',.85)
    s.rect(134,105,238,4,'stock',1.15); s.F(134,105,238,1,1); s.F(134,108,238,1,-1)                    # 笠木
    for j,y in enumerate(range(118,181,9)):                                                           # 目地
        if y<172: s.F(134,y,238,1,-1)
        for x in range(138+(j%2)*9,372,18): s.F(x,y-8,1,min(8,172-(y-8)),-1)
    for x in (236,330):                                                                               # 透かしブロック(扇の形)
        for j in range(2):
            y=119+j*9; s.rect(x,y,17,8,'stock',.85); s.F(x,y,17,1,1)
            for i in range(3): s.rect(x+2+i*5,y+2,3,5,'black',.6); s.rect(x+2+i*5,y+2,1,5,'stock',.2)                      # たての穴3つ(穴の左の壁が見える)
    s.rect(274,106,8,66,'stock',.85); s.F(274,106,1,66,1); s.F(274,105,8,1,1); s.sh|=R(282,109,285,172)&s.M('stock')         # 控えの柱
    s.sh|=R(134,109,372,111)&s.M('stock')                                                                                    # 笠木の下の影
    drips(s,136,370,109,16,31,7,30,only=('stock',)); blots(s,134,112,238,56,12,32,1,('stock',),5)
    r=np.random.RandomState(34)
    for _ in range(16): x=r.randint(134,366); w=r.randint(3,8); s.rect(x,170-r.randint(0,3),w,2+r.randint(0,2),'plant',.5); s.rect(x+1,168,2,1,'plant',.9)       # 地ぎわの苔
    tufts(s,236,372,172,7,35); tufts(s,150,172,172,2,36)
    # はがれたポスター(画びょうの跡、破れ)と、小さな札
    s.rect(152,122,18,26,'paper',.5); s.F(152,122,18,1,1); s.rect(155,126,12,8,'burg',.8); s.poly((158,127,164,133),'cream',.8,ell=True); bars(s,155,137,(11,7,9),'dark',.6)
    s.poly([(161,148),(170,148),(170,138)],'stock',.85); s.poly([(160,147),(169,138),(163,141)],'paper',.1); s.sh|=R(170,123,172,140)|R(153,148,162,150)
    box(s,352,128,14,10,'cream',.5); s.rect(354,131,9,1,'rust',.9); s.rect(354,134,6,1,'dark',.6); s.rect(352,128,1,1,'metal',1.3); s.rect(365,128,1,1,'metal',1.3)
    # ── 自販機。自分で光るので段は決め打ち: 窓=白、窓のまわり=2段、下と側面=1段
    V=lambda x,y,w,h,m,b: s.rect(x,y,w,h,m,b+.5,True)
    V(174,82,42,90,'teal',2); V(174,82,42,1,'teal',3); V(174,83,1,87,'teal',3); V(213,83,3,89,'teal',1); V(174,150,39,22,'teal',1); V(174,150,1,20,'teal',2)
    V(177,86,36,47,'teal',1); V(178,87,34,45,'paper',3); V(178,87,34,1,'paper',2); V(178,88,1,44,'paper',2)
    for j in range(3):
        y=89+j*14; V(178,y+11,34,2,'metal',2); V(178,y+11,34,1,'metal',3)
        for i in range(8):
            x=180+i*4; m=['rust','teal','must','navy','teal','neon','cream','plant','brick','denim'][(i*3+j*5)%10]; lab='paper' if (i+j)%3 else 'cream'
            if (i+j)%3==0: V(x,y+3,3,8,m,2); V(x+1,y,1,3,m,2); V(x+1,y,1,1,'metal',3); V(x,y+5,3,3,lab,3)                    # びん
            else: V(x,y+2,3,9,m,2); V(x,y+2,3,1,'metal',3); V(x,y+6,3,2,lab,3)                                                 # 缶
            V(x,y+3,1,7,m,3); V(x+2,y+4,1,7,m,1)
            V(x+1,y+12,1,1,'rust' if (j==0 or (i*7+j)%5==0) else 'teal',3)                                                     # 押しボタン(あたたかい段は売り切れの赤)
    V(176,133,37,3,'metal',1); V(176,133,37,1,'metal',2); V(179,134,9,1,'paper',2); V(191,134,5,1,'rust',2)
    V(178,137,22,11,'teal',2); V(178,137,22,1,'teal',3); V(180,139,13,1,'paper',3); V(180,141,9,1,'paper',2); V(180,144,11,1,'paper',2); V(195,139,4,4,'neon',2); V(196,140,2,2,'paper',3)   # 広告の板
    V(202,137,9,12,'metal',2); V(202,137,9,1,'metal',3); V(210,138,1,11,'metal',1); V(204,139,1,3,'black',0); V(206,139,4,1,'black',0); V(206,141,3,1,'teal',4); V(204,144,2,2,'metal',3); V(207,144,3,3,'black',0)   # 硬貨と札の口、返却レバー
    V(179,151,28,11,'dark',2); V(179,151,28,1,'teal',3); V(181,153,24,8,'black',1); V(181,153,24,1,'dark',3); V(190,156,6,1,'dark',3)                                                 # 取り出し口
    V(207,152,5,5,'paper',2); V(208,153,3,1,'rust',2); V(208,155,2,1,'dark',1)
    for x in (179,187,195,203): V(x,165,6,1,'dark',1)
    V(176,168,38,4,'black',0); V(176,168,4,4,'metal',1); V(208,168,4,4,'metal',1); V(176,168,4,1,'metal',2)
    for x,y,w,h in ((175,160,2,3),(211,146,2,2),(176,99,1,4),(198,163,3,1),(212,122,1,5)): V(x,y,w,h,'rust',2)
    V(203,149,1,6,'teal',1); V(186,84,14,1,'teal',3)
    V(206,78,3,4,'metal',1); V(206,78,3,1,'metal',2)                                                  # 上に置かれた空き缶
    # 空き缶入れ(ふた、丸い口2つ、中の袋、へこみ)
    box(s,220,146,13,26,'metal',.6,l=1); s.rect(219,144,15,3,'metal',1.0); s.F(219,144,15,1,1)
    s.rect(223,149,7,6,'black',.4); s.rect(223,149,1,1,'metal',.6); s.rect(229,149,1,1,'metal',.6); s.rect(223,154,1,1,'metal',.6); s.rect(229,154,1,1,'metal',.6); s.F(223,155,7,1,1)
    s.rect(222,158,9,5,'paper',.3); s.rect(223,159,6,1,'rust',.6); s.rect(223,161,4,1,'dark',.4); s.rect(220,166,13,1,'metal',.2)
    for x,y in ((221,168),(229,163),(231,170)): s.rect(x,y,2,2,'rust',.7)
    s.rect(235,167,4,5,'metal',.9); s.F(235,167,4,1,1); s.rect(236,169,2,1,'rust',1.0)                 # 転がった缶
    # ── バス停の標識(かたむいている)。丸い板、時刻表、土台
    s.rect(256,166,18,6,'stock',1.3); s.F(256,166,18,1,1); s.F(256,171,18,1,-1); s.rect(270,166,2,2,'stock',.5)
    s.line([266,168,261,82],'metal',.85,2); s.line([267,168,262,82],'metal',.3,1)
    s.poly((249,56,275,82),'paper',.7,ell=True); s.poly((252,59,272,79),'navy',1.1,ell=True)
    s.D(E((249,56,275,82))&~E((250,57,277,84)),1); s.D(E((249,56,275,82))&~E((247,54,274,81)),-1)                               # 板の厚み(左上が光り、右下が沈む)
    s.poly([(251,66),(273,64),(273,71),(251,73)],'paper',.8)
    for x in range(254,271,3): s.rect(x,68,2,2,'dark',.6)
    s.rect(261,61,3,2,'paper',.8); s.rect(258,75,8,1,'paper',.5)
    box(s,255,86,13,22,'paper',.75); s.rect(255,86,13,3,'navy',1.0)
    for y in range(91,106,3): s.rect(257,y,9-(y%2)*3,1,'dark',.5)
    s.rect(265,97,1,8,'rust',.9); s.rect(259,108,7,6,'rust',.8); s.F(259,108,7,1,1)
    for x,y in ((250,70),(270,60),(263,80),(256,104)): s.rect(x,y,2,2,'rust',.8)
    # ── ベンチ(背もたれは広告の板)。背の枠、色あせた広告、座の板2枚、脚と筋交い
    for x in (288,344): s.rect(x,132,2,40,'metal',.7); s.F(x+1,132,1,40,-1)
    s.rect(316,155,2,17,'metal',.5); s.line([290,170,300,156],'metal',.5); s.line([344,170,334,156],'metal',.5)
    box(s,286,132,62,14,'scarf',.6); s.rect(288,134,58,10,'scarf',.2); s.rect(296,135,32,8,'paper',.4); s.rect(299,137,18,1,'burg',.8); s.rect(299,140,24,1,'dark',.5); s.poly((332,135,340,143),'paper',.4,ell=True); s.rect(335,138,2,2,'burg',.8)
    for x in (287,346): s.rect(x,133,1,1,'metal',1.4); s.rect(x,144,1,1,'rust',1.0)
    blots(s,286,132,62,14,6,37,-1,('scarf','paper'))
    s.rect(284,150,66,2,'wood2',1.3); s.rect(284,153,66,3,'wood2',1.0); s.F(284,150,66,1,1); s.F(284,153,66,1,1); s.rect(284,152,66,1,'black',.3); s.rect(284,156,66,1,'black',.3)
    s.sh|=R(284,157,350,161)&s.M('stock'); s.sh|=R(348,133,351,147)&s.M('stock')
    s.rect(334,145,4,5,'metal',1.1); s.F(334,145,4,1,1); s.rect(334,147,4,1,'rust',1.2)                 # 置き忘れた缶
    s.shadow(R(220,144,234,172),5,0,('stock',)); s.shadow(R(261,82,268,168),4,0,('stock',),R(134,110,372,172))                  # 自販機の光で、缶入れと標識の影が右へ
    s.sh|=R(216,84,219,172)&s.M('stock')                                                                                        # 自販機のわきの暗がり
def cloth(s,x,y,w,h,m,b,fix=True,slv=True):
    """ハンガーに掛かった服1着。肩を落とし、片側を1段暗くする"""
    s.rect(x+w//2,y-2,1,2,'metal',b+.6,fix); s.rect(x+1,y,w-2,1,m,b+.5,fix); s.rect(x,y+1,w,h-1,m,b,fix); s.rect(x,y+1,1,h-1,m,b-.7,fix)
    if slv: s.rect(x+w-1,y+1,1,h*2//3,m,b+.6,fix); s.rect(x+w//2,y+1,1,h-3,m,b-.4,fix)
def furugi(s):
    """古着屋。光: ショーウィンドウと引き戸の中の灯り(レコード屋より一段弱い)が、軒下・ワゴン・歩道へ。看板とテントの上は暗い"""
    # 屋上(笠木、高架水槽、アンテナ、室外機)
    s.rect(372,40,148,132,'wall',.8); s.rect(370,36,152,5,'stock',1.2); s.F(370,36,152,1,1); s.rect(372,41,148,2,'black',.4)
    box(s,462,18,22,18,'stock',.9); s.rect(460,16,26,3,'stock',1.3); s.F(460,16,26,1,1); s.F(462,26,22,1,-1); s.rect(466,34,2,3,'black',.3); s.rect(478,34,2,3,'black',.3); s.rect(484,24,1,12,'metal',.9)
    s.line([404,36,404,8],'metal',.9); s.line([396,12,412,12],'metal',.9); s.line([398,17,410,17],'metal',.9); s.line([400,22,408,22],'metal',.9); s.line([404,30,410,36],'metal',.9)
    aircon(s,424,22,20,13,'metal',.9)
    # 看板の板(塗り直した赤茶に、砂色の手書き)。わく、びょう、雨だれ
    box(s,380,46,132,18,'brick',.9); s.rect(382,48,128,14,'brick',.5)
    s.line([392,57,398,52,404,57],'sand',1.4); s.rect(398,50,1,2,'sand',1.4); s.rect(391,58,14,1,'sand',1.4)
    for x,w0,k in((414,8,0),(425,5,1),(433,9,2),(445,6,0),(454,8,1),(466,5,2),(474,9,0)):
        s.rect(x,51,w0,2,'sand',1.4); s.rect(x,57,w0,2,'sand',1.1); s.rect(x+(w0-2 if k==1 else 0),51,2,8,'sand',1.4)
        if k==2: s.rect(x+w0//2,53,2,4,'sand',1.1)
    bars(s,490,52,(16,12,14),'sand',.9)
    for x in (381,510): s.rect(x,47,1,1,'metal',1.4); s.rect(x,62,1,1,'metal',1.4)
    drips(s,382,510,48,7,41,5,13,only=('brick',)); blots(s,382,48,128,14,5,42,-1,('brick','sand'))
    s.sh|=R(380,64,512,66)&s.M('wall')
    # テント(オリーブと砂色の縞)。骨のところで山、あいだはたるむ。すそは波
    for i,x in enumerate(range(368,524,13)): s.poly([(x+4,68),(x+17,68),(x+13,86),(x,86)],'sand' if i%2 else 'olive',.8)
    aw=R(366,68,526,87)&s.M('sand','olive')
    for x0 in (368,407,446,485):                                                                                                                   # 骨のあいだのたるみ(上に弓なりの影)
        u=np.clip((X-x0)/39.,0,1); s.D(aw&(X>=x0)&(X<x0+39)&(Y<70+np.round(4*np.sin(np.pi*u))),-1)
    for i,x in enumerate(range(368,524,13)): s.D(aw&P([(x+15,68),(x+17,68),(x+13,86),(x+11,86)]),-1)                                               # 縞ごとの縫い目のかげ(右のふち)
    s.D(aw&(Y>=84),1)                                                                                                                              # すそは店の灯りの照り返し
    s.rect(372,66,148,2,'metal',1.0); s.F(372,66,148,1,1); s.rect(368,86,156,3,'olive',.8); s.F(368,86,156,1,-1)
    for x in range(368,524,6): s.rect(x+1,89,4,2,'olive',.8); s.rect(x+2,91,2,1,'olive',.8)
    # 店先の壁(軒下)と、巻き上げたシャッターの箱
    s.rect(372,91,148,81,'wall2',.6); s.rect(372,91,2,81,'wall2',1.0); s.rect(372,160,148,12,'stock',.8); s.F(372,160,148,1,1)
    for x in range(378,520,7): s.F(x,161,1,11,-1)
    s.F(372,166,148,1,-1)
    s.sh|=R(372,91,520,95)
    box(s,382,92,108,6,'metal',.8); s.F(382,94,108,1,-1); s.rect(384,98,104,3,'metal',.4); s.rect(384,99,104,1,'metal',1.0); s.rect(384,101,104,1,'black',.3)
    for x in (382,488): s.rect(x,92,2,9,'metal',.5)
    s.rect(384,101,2,71,'black',.6); s.rect(486,101,2,71,'black',.6)
    # ショーウィンドウ
    s.rect(386,102,62,50,'sand',-.2); s.F(386,102,62,1,1); s.F(386,103,1,49,1); s.rect(388,104,58,46,'black',.5)
    s.k=0; s.rect(389,105,56,44,'brass',1.6)
    g=(slice(105,149),slice(389,445)); s.b[g]=1.45+1.35*np.clip(1-np.hypot((X[g]-424)/30,(Y[g]-110)/30),0,1)-.4*np.clip((Y[g]-126)/20,0,1)
    s.rect(389,105,56,2,'wood2',1.5,True)
    s.rect(391,109,31,1,'metal',2.6,True)                                                        # ハンガーの棒
    for i,(m,h,b) in enumerate((('olive',19,2.2),('brick',16,2.3),('denim',22,2.2),('sand',15,2.6),('must',18,2.0),('ash',21,2.4))): cloth(s,391+i*5,111,5,h,m,b); s.rect(391+i*5+1,111+h-1,3,1,m,b-1,True)
    s.rect(424,105,1,2,'black',0,True); s.poly([(421,109),(428,109),(426,107),(423,107)],'brass',1,True); s.rect(423,110,4,1,'lamp',4,True)   # 吊り灯り
    s.rect(389,144,56,5,'wood',1.6,True); s.rect(389,144,56,1,'wood',2.8,True)                     # 飾り台
    s.rect(435,138,2,6,'metal',2.0,True); s.rect(432,143,8,1,'metal',2.6,True)                     # トルソー
    s.poly([(429,117),(442,117),(443,121),(443,137),(428,137),(428,121)],'olive',2.3,True); s.rect(428,121,2,16,'olive',1.4,True); s.rect(442,121,1,14,'olive',3,True)
    s.poly([(433,117),(438,117),(436,127),(435,127)],'sand',2.8,True); s.rect(434,113,3,4,'cream',2.6,True); s.rect(434,112,3,1,'cream',3.4,True)
    s.rect(435,129,1,1,'brass',3.4,True); s.rect(435,133,1,1,'brass',3.4,True); s.rect(428,137,15,1,'olive',1.2,True); s.rect(431,124,3,1,'olive',1.4,True); s.rect(438,124,3,1,'olive',1.4,True)
    for j,m in enumerate(('denim','sand','brick','ash')): s.rect(393,140-j*2+2,11,2,m,2.0+(j%2)*.5,True); s.rect(403,140-j*2+2,1,2,m,1.2,True)   # たたんだ服
    s.rect(408,139,4,5,'rust',1.6,True); s.rect(408,142,7,2,'rust',1.6,True); s.rect(408,139,4,1,'rust',2.6,True); s.rect(408,143,7,1,'black',1,True)   # 靴
    s.rect(418,141,6,3,'paper',2.6,True); s.rect(419,142,4,1,'brick',2.0,True)                   # 値札
    s.k=1
    gl=np.zeros((H,W),bool); gl[105:149,389:445]=True; gl[105:146,453:485]=True; gl&=(~s.fix)&((np.abs((X-389)%38+(Y-105)*.8-30)<1.6)|(np.abs((X-389)%38+(Y-105)*.8-36)<.6)); s.f[gl]+=1   # ガラスの照り
    s.rect(384,152,64,2,'sand',0); s.F(384,152,64,1,1)
    s.rect(386,154,62,18,'stock',1.0)                                                           # 腰のタイル(1枚ずつ、欠けと色ちがい)
    for y in range(154,172,6): s.F(386,y,62,1,-1)
    for x in range(386,448,6): s.F(x,154,1,18,-1)
    for x,y,d in ((428,155,1),(434,161,-1),(440,167,1),(428,167,-1),(446,155,-1)): s.F(x+1,y,5,5,d)
    # ガラスの引き戸(2枚)。戸車のレール、取っ手、けり板
    s.rect(450,102,38,70,'sand',-.2); s.F(450,102,38,1,1); s.F(450,103,1,69,1); s.rect(452,104,34,60,'black',.5)
    s.k=0; s.rect(453,105,32,58,'brass',1.6); g=(slice(105,163),slice(453,485)); s.b[g]=1.5+1.0*np.clip(1-(Y[g]-105)/46,0,1)
    s.rect(453,150,32,10,'wood',1.4,True); s.rect(453,150,32,1,'wood',2.4,True)                    # 奥の床
    s.rect(455,119,28,1,'wood2',1.2,True)                                                       # 奥の服の列(影)
    for i,(m,h,b) in enumerate((('wood',17,1.3),('brick',14,1.5),('wood2',19,1.5),('olive',15,1.7),('wood',18,1.2),('navy',13,1.8),('brick',17,1.3))): s.rect(455+i*4,120,3,h,m,b,True); s.rect(455+i*4,120,3,1,m,b+.8,True); s.rect(455+i*4,121,1,h-1,m,b-.8,True)
    s.rect(469,105,1,3,'black',0,True); s.rect(467,108,5,2,'lamp',3.6,True)
    s.k=1
    s.rect(467,104,4,68,'sand',-.2); s.rect(469,104,1,68,'black',.4); s.F(467,104,1,68,1); s.rect(453,146,32,2,'sand',-.2); s.F(453,146,32,1,1); s.rect(453,160,32,12,'sand',-.2); s.F(453,160,32,1,1)
    for x in (455,472): s.rect(x,163,11,6,'sand',-.2); s.F(x,163,11,1,-1); s.F(x,163,1,6,-1); s.F(x,168,11,1,1)
    s.rect(453,170,32,2,'metal',.9)
    s.rect(465,126,1,11,'brass',2.2); s.rect(472,126,1,11,'brass',2.2); s.rect(464,125,3,1,'brass',1.2); s.rect(471,125,3,1,'brass',1.2)
    s.rect(456,113,9,6,'paper',2.2,True); s.rect(458,115,5,1,'brick',1.6,True); s.rect(458,117,3,1,'brick',1.6,True); s.line([457,113,460,110,464,113],'black',.6,1,True)   # 札
    s.rect(446,170,46,2,'stock',1.6)
    # 右の壁。メーターと管、軒先のハンガー掛け
    box(s,500,95,12,13,'metal',.7); s.poly((503,98,509,104),'black',.4,ell=True); s.rect(504,99,2,1,'paper',1.2); s.rect(505,101,3,1,'rust',1.0); s.rect(505,108,2,10,'metal',.4); s.rect(490,93,10,1,'metal',.5); s.sh|=R(512,96,514,109)
    pipe(s,515,91,69,'metal',.6,2,br=(110,150))
    s.rect(494,120,26,1,'metal',1.8); s.rect(495,120,1,50,'metal',1.2); s.rect(518,120,1,50,'metal',.8); s.rect(495,164,24,1,'metal',.6); s.rect(494,170,3,2,'black',.2); s.rect(517,170,3,2,'black',.2)
    for i,(m,h,b) in enumerate((('brick',26,2.0),('ash',31,1.6),('olive',24,2.2),('denim',34,2.0),('sand',28,1.7))): cloth(s,497+i*4,123,4,h,m,b,True,False); s.rect(497+i*4,123+h-1,4,1,m,b-1,True); s.rect(497+i*4+2,125,1,h-5,m,b+.9,True)
    # ワゴン(窓の下)。脚つきの木箱に、たたまずに積んだ服
    s.rect(390,154,36,12,'black',.3)
    s.rect(393,165,2,6,'wood',1.2); s.rect(421,165,2,6,'wood',1.2); s.rect(395,168,26,1,'wood',.5); s.rect(392,170,4,2,'black',.4); s.rect(420,170,4,2,'black',.4)
    box(s,391,156,34,9,'wood',1.1,l=1); s.F(391,160,34,1,-1)
    for x,w0,h0,m,b in((392,8,4,'olive',1.6),(399,7,6,'sand',1.6),(405,9,5,'brick',1.6),(413,6,7,'denim',1.6),(418,7,4,'ash',1.6)):
        s.rect(x,156-h0,w0,h0,m,b); s.rect(x+1,155-h0,w0-2,1,m,b); s.F(x+1,155-h0,w0-2,1,1); s.F(x,156-h0,1,h0,-1); s.F(x+2,157-h0,w0-4,1,1)
    s.rect(402,158,11,6,'paper',1.3); s.rect(404,160,7,1,'brick',1.3); s.rect(404,162,4,1,'dark',.8)
    blots(s,372,96,12,64,4,43,-1,('wall2',)); drips(s,374,518,43,9,44,4,12,only=('wall',))
    s.k=1
def alley(s):
    """路地のすき間。光: 奥の戸の上の小さな青い灯りだけ。両わきの壁と上は暗いまま"""
    s.k=0; g=(slice(0,92),slice(533,547)); s.m[g]=START['night']; s.b[g]=np.floor(1.6+Y[g]/92*1.2)+.5; s.fix[g]=True
    s.rect(536,60,11,32,'navy',1.5,True); s.rect(536,60,4,32,'navy',.5,True); s.rect(533,74,6,18,'night',1.5,True); s.rect(540,66,2,3,'lamp',1.5,True); s.rect(543,78,2,3,'teal',1.5,True); s.rect(535,80,2,3,'lamp',1.5,True)
    s.k=.5; s.poly([(520,0),(533,0),(533,158),(520,172)],'dark',1.3); s.poly([(547,0),(558,0),(558,172),(547,158)],'dark',.6); s.rect(533,92,14,66,'dark',1.5); s.rect(533,90,14,2,'stock',1.6)
    s.poly([(520,172),(533,158),(547,158),(558,172)],'stock',.9); s.line([533,158,547,158],'black',.3); s.line([540,159,539,171],'black',.3)
    for y in range(8,150,11): s.F(520,y,13,1,-1); s.rect(547,y+5,11,1,'dark',1.3)
    s.rect(531,0,2,158,'dark',2.3); s.rect(547,0,1,158,'dark',1.3)                                    # 奥のかど
    s.rect(535,104,10,54,'wood2',1.2); s.F(535,104,10,1,1); s.F(544,105,1,53,-1); s.rect(537,108,6,8,'teal',1.4,True); s.rect(540,108,1,8,'wood2',1.5,True); s.rect(543,130,1,4,'brass',1.5); s.F(537,122,6,1,-1); s.F(537,150,6,1,-1)   # 奥の戸
    s.rect(537,96,6,1,'metal',1.5); s.rect(538,97,4,2,'teal',3.3,True)
    pipe(s,522,0,150,'metal',.8,2,br=(84,)); s.rect(526,30,1,120,'black',.3); s.rect(526,118,1,6,'metal',.8)
    box(s,524,104,7,9,'metal',.9); s.rect(526,106,3,3,'black',.4); s.rect(527,113,1,6,'metal',.6)                                                   # ガスのメーター
    s.rect(549,58,8,7,'metal',.6); s.F(549,58,8,1,1); s.rect(550,61,6,1,'black',.3); s.rect(550,63,6,1,'black',.3); s.rect(552,65,2,14,'black',.4)   # 換気口と油のあと
    s.rect(549,92,8,16,'black',.5); s.rect(549,92,8,1,'dark',2.3)
    for x in (551,554): s.rect(x,93,1,15,'metal',.7)
    s.line([533,40,547,48],'black',0,1,True); s.line([533,22,547,16],'black',0,1,True)
    s.k=.8
    aircon(s,543,134,15,18,'metal',.9); s.rect(542,152,16,2,'metal',1.0); s.rect(544,154,2,10,'metal',.4); s.rect(555,154,2,12,'metal',.4)       # 室外機と台
    s.rect(556,96,1,38,'metal',.7); s.rect(553,150,3,2,'rust',1.0); s.rect(544,146,2,2,'rust',1.0)
    pot(s,521,11,10); plant(s,526,162,12,6,.8,.42,5); pot(s,532,7,6,'rust',.7); plant(s,535,166,8,5,.8,.5,6)
    s.k=1
def house(s):
    """古い木造の家と街灯。光: 街灯(601,42)が下見板に台形に落ち、琺瑯の看板と郵便受けを照らす。屋根・2階の雨戸・格子戸の右は暗いまま"""
    # 屋根(瓦の山と軒の丸瓦)、雨どい
    s.rect(552,22,168,9,'dark',1.2); s.rect(552,22,168,1,'dark',2.2)
    for x in range(555,718,6): s.rect(x,23,1,8,'dark',2.2); s.rect(x+1,23,1,8,'black',.4)
    for x in range(553,718,6): s.rect(x,31,5,3,'dark',2.2); s.rect(x,33,1,1,'black',.4); s.rect(x+4,33,1,1,'black',.4)
    s.rect(554,34,164,2,'metal',.8); s.F(554,34,164,1,1)
    # 下見板(1枚ずつ下のかげ)、柱、基礎(通気口)
    s.rect(558,36,158,124,'wood2',.8); s.rect(558,36,158,2,'black',.4)
    for y in range(43,160,7): s.F(558,y,158,1,-1)
    for x in (558,636,714): s.rect(x,36,3,124,'wood2',1.1); s.F(x+2,36,1,124,-1)
    s.rect(558,160,158,12,'stock',.9); s.F(558,160,158,1,1)
    for x in (590,616): s.rect(x,163,12,5,'black',.4); [s.rect(x+1+i*3,163,1,5,'stock',.9) for i in range(4)]
    drips(s,560,714,38,12,51,6,24,only=('wood2',)); blots(s,560,40,154,118,10,52,-1,('wood2',)); blots(s,560,40,154,118,6,53,1,('wood2',),5)
    for x,y in ((572,46),(640,60),(700,92),(566,120),(712,140),(642,150)): s.rect(x,y,1,1,'black',.4)                                               # くぎの頭
    s.rect(604,120,9,6,'stock',.5); s.F(604,120,9,1,1)                                                                                              # 板の継ぎ当て
    # 2階の雨戸(戸袋、桟、下の敷居)
    s.rect(650,44,54,40,'wood2',1.2); s.F(650,44,54,1,1); s.rect(653,47,48,34,'wood2',.6)
    for y in range(50,80,4): s.F(653,y,48,1,-1)
    s.rect(676,47,2,34,'wood2',1.2); s.F(677,47,1,34,-1); s.rect(648,84,58,3,'wood2',1.4); s.F(648,84,58,1,1); s.rect(662,62,2,4,'black',.4); s.rect(690,62,2,4,'black',.4)
    # すだれの掛かった窓(枠、桟、ひも、めくれた角からガラス)
    s.rect(563,45,62,36,'wood2',1.2); s.F(563,45,62,1,1); s.rect(566,48,56,30,'black',.6); s.rect(593,48,2,30,'wood2',1.0); s.rect(566,72,56,1,'wood2',1.0)
    for x in range(569,622,5): s.rect(x,69,1,9,'wood2',1.0)                                          # 下にのぞく面格子
    s.rect(566,48,56,19,'knit',.2); s.F(566,48,56,1,1)
    for y in range(51,66,3): s.F(566,y,56,1,-1)
    for x in (577,609): s.rect(x,49,1,18,'wood2',.6)
    s.rect(565,66,58,2,'knit',.2); s.F(565,66,58,1,1); s.rect(577,68,1,3,'wood2',.6); s.rect(609,68,1,2,'wood2',.6)
    s.rect(561,81,66,2,'wood2',1.4); s.F(561,81,66,1,1); s.sh|=R(563,83,627,86)&s.M('wood2')
    # 格子戸(ひさし、引き戸2枚、腰板、引き手、表札、沓石)
    s.rect(644,90,64,82,'wood2',1.2); s.rect(648,94,56,78,'dark',.6); s.rect(675,94,2,78,'wood2',1.2); s.F(676,94,1,78,-1)
    for x in range(650,704,4): s.rect(x,94,1,66,'wood2',1.0)
    for y in (112,136): s.rect(648,y,56,2,'wood2',1.0)
    s.rect(648,158,56,12,'wood2',1.0); s.F(648,158,56,1,1)
    for x in (650,679): s.F(x,161,23,1,-1); s.F(x,161,1,8,-1); s.F(x,168,23,1,1)
    s.rect(672,126,2,6,'brass',1.0); s.rect(678,126,2,6,'brass',1.0); s.rect(672,127,2,4,'black',.4)
    s.rect(638,87,76,2,'dark',2.2); s.rect(640,89,72,2,'dark',1.2); s.F(640,90,72,1,-1); s.sh|=R(644,91,708,97)
    s.rect(637,101,3,9,'paper',.8); s.rect(638,103,1,5,'dark',.6)
    s.rect(646,170,60,2,'stock',1.5); s.F(646,170,60,1,1)
    s.rect(708,96,5,6,'paper',.7); s.rect(709,97,3,1,'dark',.6); s.rect(710,102,1,18,'black',.4)                                                    # 呼び鈴
    # メーターと配線(左)
    meter(s,563,96); s.rect(567,38,1,58,'black',.4); s.rect(574,100,6,1,'black',.4)
    # 琺瑯の看板(ふち、ねじ、欠けたさび、つや)と、杭に付けた郵便受け
    s.rect(616,104,14,22,'rust',.6); s.rect(617,105,12,20,'rust',1.0); s.rect(619,108,8,3,'cream',.7); s.rect(619,113,8,1,'cream',.7); s.rect(619,116,6,1,'cream',.7); s.rect(619,120,4,3,'cream',.7)
    for x,y in ((617,105),(628,105),(617,124),(628,124)): s.rect(x,y,1,1,'metal',1.2)
    s.rect(626,117,3,3,'wood2',.4); s.rect(616,111,2,2,'wood2',.4); s.D(P([(621,105),(623,105),(618,117),(617,116)]),1)
    s.sh|=R(630,106,633,128)&s.M('wood2'); s.sh|=R(618,126,632,129)&s.M('wood2')
    s.rect(631,150,2,22,'metal',.7); s.F(632,150,1,22,-1); s.rect(629,170,6,2,'metal',.5)
    box(s,626,140,12,10,'rust',1.0); s.rect(625,139,14,2,'rust',1.0); s.F(625,139,14,1,1); s.rect(628,144,8,1,'black',.3); s.rect(629,146,5,2,'paper',.6); s.rect(630,138,6,1,'paper',.9)
    s.sh|=R(638,142,641,152)&s.M('wood2')
    # 鉢、ほうきとバケツ
    for px,pw,ph,sd in ((562,9,8,7),(572,7,6,8),(692,10,9,9)): pot(s,px,pw,ph); plant(s,px+pw//2,FL-ph,9,6,.8,.4,sd)
    s.line([611,170,607,136],'wood',.9); s.poly([(606,160),(614,160),(617,172),(605,172)],'knit',.8); s.F(606,160,9,1,1); s.F(609,163,1,9,-1); s.F(613,163,1,9,-1)
    s.poly([(596,163),(605,163),(604,172),(597,172)],'denim',.8); s.rect(596,163,10,1,'denim',1.5); s.F(603,164,2,8,-1); s.line([597,163,600,159,604,163],'metal',.8)
    # 街灯(柱、帯、点検口、腕、かさ、灯り)
    s.rect(584,56,3,120,'metal',.9); s.F(584,56,1,120,1); s.F(586,56,1,120,-1); box(s,582,166,7,10,'metal',.7); s.rect(585,150,1,9,'black',.4)
    for y in (106,121): s.rect(583,y,5,1,'metal',1.3)
    s.rect(583,109,5,10,'paper',.6); s.rect(584,111,3,1,'dark',.5); s.rect(584,114,2,1,'rust',.9); s.rect(585,84,2,2,'rust',.9)
    s.line([585,56,588,44,600,40],'metal',1.0,2); s.line([586,54,592,46],'metal',.6); s.poly([(592,40),(610,40),(607,35),(595,35)],'metal',1.0); s.F(595,35,13,1,1); s.rect(592,40,19,1,'metal',2.2)
    s.rect(595,41,13,3,'lamp',4.5,True); s.rect(595,41,13,1,'lamp',3.5,True); s.rect(597,44,9,1,'lamp',3.5,True)
def record(s):
    """レコード屋(右端)。光: 店の窓と戸のガラス(暖かい)、軒の灯り、丸いネオン(桃)。2階はネオンと窓のまわり以外は暗いまま"""
    r=np.random.RandomState(71)
    # ── 2階(しっくいと柱)
    s.rect(718,0,242,FL,'wall2',.8); s.rect(716,0,3,FL,'wood2',1.1)
    for x in (790,870,956): s.rect(x,0,3,57,'wood2',1.1); s.F(x+2,0,1,57,-1)
    s.rect(718,20,242,2,'wood2',1.0); s.F(718,22,242,1,-1)
    drips(s,720,956,23,12,72,5,18,only=('wall2',)); blots(s,720,2,236,52,8,73,-1,('wall2',)); crack(s,836,2,4,74,only=('wall2',))
    s.rect(800,3,13,10,'wood2',.6); [s.rect(800,y,13,1,'wood2',1.4) for y in (5,8,11)]; s.rect(812,3,2,4,'wall2',.8); s.rect(800,12,3,1,'wall2',.8)   # しっくいの落ちた所(木ずり)
    # 2階の窓(枠、カーテンのひだ、中の灯り、敷居と鉢)
    box(s,884,4,48,40,'wood2',1.2)
    s.rect(887,7,42,34,'brass',2.5,True); s.rect(887,7,42,3,'brass',1.5,True); s.rect(887,34,42,7,'brass',1.5,True)
    for i,x in enumerate(range(887,903)): s.rect(x,7,1,34,'burg',2.5 if i%4 else 1.5,True)
    s.rect(903,7,2,34,'burg',1.5,True); s.rect(887,7,18,2,'burg',1.5,True); s.rect(916,10,1,4,'wood2',1.5,True); s.rect(913,14,7,3,'lamp',3.5,True)
    s.rect(921,30,6,11,'wood2',1.5,True); s.rect(911,36,8,5,'wood2',1.5,True); s.rect(913,33,3,3,'plant',1.5,True)
    s.rect(907,7,2,34,'wood2',1.5,True); s.rect(887,23,42,1,'wood2',1.5,True)
    s.rect(882,44,52,3,'wood2',1.5); s.F(882,44,52,1,1); s.sh|=R(884,47,934,50)&s.M('wall2')
    aircon(s,936,42,19,13,'metal',.9); s.rect(934,55,23,2,'metal',.5); s.rect(953,30,1,12,'black',.4); s.rect(934,30,20,1,'black',.4)                  # 室外機と配管
    # 看板の板(木)。上に首ふりの灯り(消えている)3つ
    box(s,796,34,66,18,'wood2',1.1); s.rect(798,36,62,14,'wood2',.8)
    for x,w0 in((802,7),(811,4),(817,8),(829,5),(836,9),(848,7)): s.rect(x,39,w0,2,'cream',1.3); s.rect(x,43,2,5,'cream',1.3); s.rect(x+w0-2,42,2,4,'cream',1.1)
    for x in (808,829,850): s.line([x,24,x,29,x+2,31],'metal',.9); s.rect(x,31,4,2,'metal',.9)
    s.sh|=R(796,52,864,55)&s.M('wall2')
    # 丸いネオンの袖看板(腕金、盤の溝とつや、管、留め具)
    s.rect(718,24,3,20,'metal',.8); s.rect(721,31,16,2,'metal',.9); s.F(721,31,16,1,1); s.line([721,42,734,33],'metal',.6)
    s.poly((736,14,776,54),'black',.6,ell=True); s.poly((738,16,774,52),'dark',.5,ell=True)
    d=np.hypot(X-756,Y-34)
    for r0 in (9,11,13): s.put(np.abs(d-r0)<.6,'dark',1.5,False)                                    # 盤の溝
    a=np.arctan2(Y-34,X-756); s.D((d<15)&(d>7)&((np.abs(a+2.2)<.3)|(np.abs(a-.95)<.3)),1)            # 溝のつや(向かいあう2すじ)
    h=(d>=19)&(d<22.5)&(~s.M('black','dark','metal')); s.m[h]=START['neon']; s.b[h]=np.where((d[h]<21)|CK[h],1.5,.5); s.fix[h]=True; s.f[h]=0   # 壁に落ちる桃色(消灯の矩形の中だけ)
    s.put((d>=15)&(d<19),'neon',2.5,True); s.ring(756,34,17,'neon',3.5,1.1); s.put((np.abs(d-17)<1.1)&(a<-1.9)&(a>-2.9),'neon',4.5,True)
    for t in (.4,2.0,3.6,5.2): s.rect(int(756+17*np.cos(t)),int(34+17*np.sin(t)),2,2,'black',1.5,True)
    s.poly((750,28,762,40),'burg',1.5,True,ell=True); s.ring(756,34,6,'teal',3.5,.9); s.rect(755,33,2,2,'paper',3.5,True)
    s.line([772,46,781,56],'black',.4)
    # ── 軒(瓦棒の屋根、鼻隠し、腕木)
    s.poly([(728,58),(956,58),(960,62),(960,74),(722,74)],'dark',1.2)
    for x in range(724,960,7): s.line([x+3,59,x,73],'dark',2.2); s.line([x+4,59,x+1,73],'black',.4)
    s.rect(726,57,234,2,'dark',2.2); s.rect(722,72,238,2,'dark',2.2); s.rect(722,74,238,3,'wood2',1.3); s.F(722,74,238,1,1); s.rect(722,77,238,3,'black',.5)
    for x in (726,876,952): s.poly([(x,77),(x+3,77),(x+3,90),(x,84)],'wood2',1.0)
    # ── 下の階(たて板)。板の目地、くぎ、色ちがいの板
    s.rect(718,80,242,80,'wood',.4)
    for x in range(722,960,9): s.F(x,80,1,80,-1)
    for x in (731,812,929,947): s.D(R(x,96+x%17,x+8,160),-1,('wood',))
    for x in range(726,960,9): s.rect(x,84,1,1,'black',.4); s.rect(x,154,1,1,'black',.4)
    s.rect(718,160,242,12,'wood2',1.0); s.F(718,160,242,1,1); s.F(718,166,242,1,-1)
    drips(s,720,958,81,9,75,6,20,only=('wood',))
    # 貼り紙の板(窓の左)。ライブのちらしを重ねて貼ってある
    box(s,725,86,29,54,'wood2',.9); s.rect(727,88,25,50,'wood2',.5)
    s.rect(728,90,12,16,'cream',.5); s.poly((730,92,738,100),'rust',.6,ell=True); s.rect(730,102,8,1,'dark',.5)
    s.rect(741,89,10,14,'teal',.3); bars(s,743,92,(6,4,6),'paper',.5); s.rect(743,100,3,1,'neon',.6)
    s.rect(739,105,13,19,'paper',.4); s.rect(741,107,9,7,'navy',.7); bars(s,741,116,(9,6,8),'dark',.5,dy=2); s.rect(739,105,1,1,'rust',1.2)
    s.rect(728,109,10,15,'burg',.7); bars(s,730,112,(6,4),'cream',.5); s.poly((730,117,736,123),'cream',.5,ell=True)
    s.rect(729,127,22,10,'cream',.3); bars(s,731,129,(17,12,15),'dark',.5); s.poly([(747,137),(751,137),(751,133)],'wood2',.5); s.sh|=R(740,103,752,105)|R(738,109,739,124)
    # 窓(中が見える)。枠、壁の盤3枚、ポスターとスピーカー、棚、箱の列
    s.rect(758,82,114,62,'wood',1.0); s.F(758,82,114,1,1); s.F(758,83,1,61,1); s.F(871,83,1,61,-1); s.rect(762,86,106,54,'black',.5)
    s.k=0; s.rect(763,87,104,52,'brass',2.0)
    g=(slice(87,139),slice(763,867)); s.b[g]=2.1+sum(1.5*np.clip(1-np.hypot((X[g]-cx)/30,(Y[g]-98)/24),0,1) for cx in (788,842))-.5*np.clip((Y[g]-118)/20,0,1)
    V=lambda x,y,w,h,m,b: s.rect(x,y,w,h,m,b+.5,True)
    V(763,87,104,3,'wood2',1)
    for i,(m,c) in enumerate((('rust','cream'),('teal','paper'),('must','black'))):                                   # 壁に飾った盤
        x=765+i*10; V(x,104,9,9,m,2); V(x,104,9,1,m,3); V(x+8,105,1,8,m,1); s.poly((x+2,106,x+6,110),c,2.5,True,ell=True); V(x,113,9,1,'wood',1)
    V(800,97,7,11,'wood2',1); s.poly((801,99,805,103),'black',1.5,True,ell=True); V(802,105,3,2,'black',1); V(800,97,7,1,'wood2',2)             # 壁のスピーカー
    V(810,95,16,22,'cream',2); V(810,95,16,1,'cream',3); s.poly((813,98,823,108),'rust',2.5,True,ell=True); s.poly((816,101,820,105),'cream',2.5,True,ell=True); V(810,110,16,7,'navy',1); V(812,112,9,1,'cream',2); V(812,114,6,1,'cream',2)
    V(834,101,30,19,'wood',1)
    for j in range(2):
        for x in range(836,862,2): m=SPINES[r.randint(len(SPINES))]; V(x,103+j*9,2,7,m,2); V(x,103+j*9,1,7,m,1 if r.rand()<.5 else 2)
        V(834,110+j*9,30,2,'wood',2)
    for cx in (788,842): s.rect(cx,87,1,6,'black',0,True); s.poly([(cx-6,97),(cx+7,97),(cx+3,93),(cx-2,93)],'brass',1.5,True); V(cx-2,93,5,1,'brass',2); V(cx-3,98,7,2,'lamp',4)
    for i,x0 in enumerate(range(764,866,26)):                                                                        # レコードの箱4つ(盤の背、見出しの札、取っ手の穴、値札)
        w=min(25,867-x0); V(x0,126,w,13,'wood',1); V(x0,126,w,1,'wood',2); V(x0+w-1,127,1,12,'wood',0); V(x0+8,130,8,1,'black',1); V(x0+2,133,5,3,'paper',2); V(x0+3,134,3,1,'rust',2)
        for k in range(w//4):
            m=SPINES[r.randint(len(SPINES))]; hh=4+(k*5+i*3)%4; V(x0+1+k*4,126-hh,3,hh,m,2); V(x0+1+k*4,126-hh,3,1,m,3)
        V(x0+5+i*4,117,5,3,'paper',3); V(x0+6+i*4,118,3,1,'dark',1)
    s.k=1
    for x in (796,830): s.rect(x,87,3,52,'wood',.9); s.F(x,87,1,52,1); s.F(x+2,87,1,52,-1)
    s.rect(756,139,118,4,'wood',1.3); s.F(756,139,118,1,1); s.F(756,142,118,1,-1); s.sh|=R(758,143,874,146)&s.M('wood')
    gl=R(763,87,867,126)&(~s.fix)&(np.abs((X-763)%52+(Y-87)*.7-40)<1.3); s.f[gl]+=1                              # ガラスの照り
    # 100円の箱(窓の下)と立て看板
    s.rect(789,155,28,17,'wood',.7); s.F(789,155,28,1,1); s.F(789,160,28,1,-1); s.F(789,166,28,1,-1); s.rect(789,155,2,17,'wood',1.0); s.rect(815,155,2,17,'wood',.4)
    for k in range(6): m=SPINES[r.randint(len(SPINES))]; s.rect(791+k*4,150+(k*3)%3,3,5-(k*3)%3,m,.7); s.F(791+k*4,150+(k*3)%3,3,1,1)
    s.rect(798,161,10,6,'paper',.5); s.rect(800,163,6,1,'rust',.8); s.rect(800,165,4,1,'dark',.5)
    s.poly([(842,146),(862,146),(864,172),(840,172)],'wood2',.9); s.F(842,146,20,1,1); s.rect(844,148,16,19,'dark',1.2); bars(s,847,151,(10,7),'cream',1.0,dy=4); s.rect(847,159,9,1,'neon',1.2); s.rect(847,163,5,1,'cream',1.0); s.rect(841,170,3,2,'black',.4); s.rect(860,170,3,2,'black',.4)
    # ── 戸(枠、ガラス2枚と中、札、鏡板、真鍮の引き手とけり板)
    s.rect(878,80,46,92,'wood2',.7); s.F(878,80,46,1,1); s.rect(882,84,38,88,'wood',.5); s.F(882,84,38,1,1); s.F(882,85,1,87,1); s.F(919,85,1,87,-1)
    s.rect(887,89,28,46,'black',.5)
    s.k=0; s.rect(888,90,26,44,'brass',2.3); g=(slice(90,134),slice(888,914)); s.b[g]=2.5+.9*np.clip(1-(Y[g]-90)/40,0,1); V(888,126,26,8,'wood',1); V(888,126,26,1,'wood',2)
    V(889,112,8,14,'wood2',1); V(889,112,8,1,'wood',2); V(906,96,6,6,'teal',2); V(908,98,2,2,'paper',3); V(905,108,7,7,'rust',2); V(907,110,3,3,'cream',3)       # 奥のカウンターと壁の盤
    V(894,104,14,8,'paper',2); V(894,104,14,1,'paper',3); V(896,107,10,1,'rust',2); V(897,109,7,1,'rust',2); s.line([896,104,901,99,906,104],'black',1,1,True); s.k=1
    s.rect(900,90,2,44,'wood',.5); s.F(901,90,1,44,-1); s.rect(888,134,26,2,'wood',.9)
    s.rect(888,140,26,24,'wood',.5); s.F(888,140,26,1,-1); s.F(888,141,1,23,-1); s.F(888,163,26,1,1); s.F(913,141,1,22,1); s.rect(892,144,18,16,'wood',.5); s.F(892,144,18,1,1); s.F(909,145,1,15,-1)
    s.rect(884,106,3,20,'brass',1.4); s.F(884,106,1,20,1); s.rect(884,105,3,1,'brass',.6); s.rect(884,126,3,1,'brass',.6); s.rect(882,166,38,6,'brass',.6); s.F(882,166,38,1,1); s.rect(884,169,2,1,'black',.4); s.rect(916,169,2,1,'black',.4)
    s.rect(874,170,54,2,'stock',1.6); s.F(874,170,54,1,1)
    s.rect(866,62,2,10,'black',.3,True); s.poly([(860,78),(874,78),(870,72),(864,72)],'brass',.9); s.F(864,72,7,1,1); s.rect(863,79,8,3,'lamp',4.5,True); s.rect(864,82,6,1,'lamp',3.5,True)   # 軒の灯り
    # 傘立て(輪2本、傘2本)、雨どい、表の郵便受け
    box(s,930,148,14,24,'metal',.7,l=1); s.F(930,154,14,1,-1); s.F(930,166,14,1,-1); s.line([935,150,933,126],'navy',1.2,3); s.line([933,126,931,124,930,127],'wood',1.4,1); s.F(935,128,1,22,-1)
    s.line([940,150,941,130],'paper',.5,2); s.line([941,130,943,128,944,131],'paper',.9,1)
    pipe(s,950,77,95,'metal',.7,3,br=(120,)); s.rect(951,100,1,2,'rust',.9); s.rect(950,150,2,2,'rust',.9)
    box(s,928,100,12,9,'rust',.9); s.rect(930,103,8,1,'black',.3); s.rect(931,105,5,2,'paper',.5); s.sh|=R(940,101,942,110)&s.M('wood')
    # 牛乳箱(灰皿の台)と灰皿スタンド
    box(s,722,156,18,16,'must',.8,l=1); s.rect(724,160,14,3,'black',.4); s.rect(724,166,14,3,'black',.4); s.rect(730,158,1,14,'must',.8); s.rect(725,157,4,1,'paper',.6)
    s.rect(747,150,2,20,'metal',.9); s.F(748,150,1,20,-1); s.rect(743,146,10,4,'metal',1.1); s.F(743,146,10,1,1); s.rect(744,170,8,2,'metal',.6); s.rect(745,145,3,1,'paper',1.4); s.rect(748,147,2,1,'rust',1.2); s.rect(741,152,4,6,'rust',.9); s.rect(742,153,2,1,'cream',1.2)
    plant(s,948,160,9,5,.8,.45,12); pot(s,943,10,9,'rust',.9)
def ground(s):
    """濡れた路面。縁石(FL〜FL+7)と車道。人が立つ帯(y=190〜205)は静かに。灯りの映り込みは draw で足す"""
    r=np.random.RandomState(61)
    s.rect(0,FL,W,H-FL,'stock',.55); s.rect(0,FL,W,7,'stock',.95); s.rect(0,FL,W,1,'black',.4); s.F(0,FL+1,W,1,1); s.rect(0,FL+7,W,1,'black',.4)
    for x in range(-7,W,26): s.F(x,FL+2,1,5,-1)
    for x,w in ((60,9),(303,6),(498,11),(742,7)): s.rect(x,FL+5,w,2,'stock',.4)                    # 欠けた縁石
    Ys=[FL+9,FL+10,FL+11,FL+12,FL+13,FL+14,FL+15,FL+16,208,210,211,212,213,214,215]
    for _ in range(64):                                                                        # 濡れた面の筋(まとめて、帯のまんなかは少なく)
        y=Ys[r.randint(len(Ys))]; x=r.randint(-10,W); s.F(x,y,r.randint(10,36+(y-FL)),1,1)
    for x0,x1 in((60,170),(380,470),(640,760)):                                                # ひび
        x=x0; y=r.randint(186,206)
        while x<x1: d=r.randint(3,9); s.rect(x,y,d,1,'black',.4); x+=d; y+=r.randint(-1,2)
    for x in range(20,W,64): s.rect(x,209,30,2,'paper',.1); s.rect(x+r.randint(4,24),209,r.randint(2,5),1,'stock',.55); s.rect(x+r.randint(4,24),210,r.randint(2,6),1,'stock',.55)   # かすれた線
    k=E((436,188,472,197)); s.D(k&~E((438,189,470,196)),-1); s.D(E((440,190,468,195))&((X%5==2)|(Y==192)),-1)     # マンホール(ふたの輪と模様だけ。色は路面のまま)
    s.rect(524,FL+1,30,5,'metal',.4); s.F(524,FL+1,30,1,1)                                         # 側溝のふた
    def cast(x0,x1,dx,d): s.sh|=P([(x0,FL+1),(x1,FL+1),(x1+dx,FL+d),(x0+dx,FL+d)])&(Y>FL)          # 物が路面に落とす影(光源から外へ。y=195 まで)
    for x0,x1 in ((722,740),(744,752),(930,944),(943,954)): cast(x0,x1,-7,14)                       # レコード屋の窓の光で、手前へ左下に(光の帯の中の物は、帯を切らないよう影を省く)
    cast(392,424,-5,11); cast(494,520,-6,12); cast(521,540,-4,8)                                    # 古着屋のワゴン、ハンガー掛け、鉢
    cast(220,234,9,9); cast(256,274,8,8); cast(288,290,6,7); cast(344,346,6,7); cast(141,147,-6,10) # 自販機の光で、右へ(電柱だけ左へ)
    cast(119,132,7,9); cast(61,64,-3,7); cast(596,617,1,6); cast(629,635,5,8); cast(582,589,0,5)     # 玄関灯の鉢と階段の柱、街灯の下の物
    for x in range(526,553,3): s.rect(x,FL+2,1,3,'black',0)
    for x,y,m in ((300,181,'must'),(304,182,'rust'),(612,181,'must'),(478,180,'rust'),(752,180,'paper'),(88,181,'must'),(690,181,'rust')): s.rect(x,y,2,1,m,.6)    # 落ち葉と吸いがら
    pud=np.zeros((H,W),bool)
    for cx,cy,rx,ry in((104,199,24,3),(142,188,13,2),(206,196,30,4),(318,186,26,3),(372,204,34,4),(506,198,22,3),(606,202,36,4),(668,187,18,2),(790,200,40,4),(866,188,22,2),(928,206,20,3)):
        k=((X-cx)/rx)**2+((Y-cy)/ry)**2<1+.25*np.sin(X*.7+cy); pud|=k&(Y>FL+8)
    s.m[pud]=START['night']; s.b[pud]=.5; s.rv[pud]=.55; s.f[pud]=0
    return pud
def front(s):
    """手前の電柱と電線。柱は丸く、自販機の側だけ冷たい光を拾う"""
    for x0,y0,x1,y1,sag in((144,10,-20,4,6),(144,16,560,30,26),(144,10,720,2,30),(144,22,372,38,10)):
        t=np.linspace(0,1,80); s.line([(x0+(x1-x0)*a,y0+(y1-y0)*a+sag*4*a*(1-a)) for a in t],'black',.3,1,True)
    s.rect(141,0,6,182,'stock',1.0); s.F(142,0,1,182,1); s.F(145,0,2,182,-1); s.rect(139,176,10,6,'stock',.8); s.F(139,176,10,1,1)
    s.rect(130,8,28,3,'metal',.8); s.F(130,8,28,1,1); s.rect(133,4,2,4,'paper',1); s.rect(153,4,2,4,'paper',1); s.rect(133,3,2,1,'paper',2); s.rect(153,3,2,1,'paper',2); s.rect(136,26,16,2,'metal',.8); s.line([147,18,156,9],'metal',.6)
    box(s,148,20,9,14,'metal',.8)                                                              # 変圧器の箱(ひれ)
    for y in (24,27,30): s.F(149,y,7,1,-1)
    for y in (66,120): s.rect(141,y,6,2,'metal',1.2); s.F(141,y+1,6,1,-1)
    for i,y in enumerate(range(40,90,14)): s.rect(139 if i%2 else 147,y,2,1,'metal',.9)        # 足場のボルト
    s.poly([(139,92),(150,90),(151,110),(140,112)],'paper',.6); s.rect(142,95,6,1,'dark',.5); s.rect(142,98,5,1,'dark',.5); s.rect(142,103,6,3,'rust',.8); s.D(P([(139,92),(141,92),(142,112),(140,112)]),-1); s.D(P([(148,90),(150,90),(151,110),(149,110)]),-1)   # 巻かれた広告
    s.rect(141,128,6,18,'must',.6)
    for y in range(129,146,5): s.poly([(141,y),(147,y+3),(147,y+5),(141,y+2)],'black',.6)
    s.F(145,128,2,18,-1); s.rect(142,150,4,6,'paper',.4); s.rect(143,152,2,1,'dark',.5)
    blots(s,141,0,6,176,8,81,-1,('stock',),4)
WARM=('lamp','neon','brass','vu'); COLD=('teal','paper')
def draw():
    s=S3(); far(s); mid(s); s.lay=2; s.k=1
    home(s); wall(s); furugi(s); alley(s); house(s); record(s); pud=ground(s); front(s)
    Lw=np.zeros((H,W)); Lc=np.zeros((H,W))
    def cone(L,cx,cy,r,p,sq=1.0,up=1.0,pw=1.4): np.add(L,p*np.clip(1-np.hypot(X-cx,(Y-cy)*sq)/r,0,1)**pw*np.clip(up+(Y-cy+6)/10.,up,1),out=L)
    def glow(L,x0,y0,x1,y1,r,p): d=np.hypot(np.maximum(np.maximum(x0-X,X-x1),0),np.maximum(np.maximum(y0-Y,Y-y1),0)); np.maximum(L,(Y<FL)*p*np.clip(1-d/r,0,1)**1.4,out=L)   # 窓からもれる光(窓の形のまま広がる。重なりは足さない)
    def pool(L,cx,rx,p,cy=194,ry=20): np.add(L,(Y>=FL)*p*np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry),0,1),out=L)
    cone(Lw,70,84,76,2.3,1.0,.3,1.15); pool(Lw,72,62,1.5,188,20)                              # 玄関灯(かさの上へは回らない)
    glow(Lc,178,87,212,131,56,2.0); pool(Lc,195,70,2.0,186,22)                               # 自販機
    cone(Lc,540,104,20,.9)
    T=np.clip(4*(1-np.abs(X-601)/(14+(Y-44)*.6)),0,1)*(Y>44)*(Y<FL)                              # 街灯: かさの口の形に切れた台形。灯りに近いほど1段明るい
    Lw+=T*(1.0+.95*np.clip(1-np.hypot(X-601,Y-44)/78.,0,1)**1.2); pool(Lw,601,84,2.1)
    Lr=np.zeros((H,W)); glow(Lr,763,87,867,139,66,1.5); glow(Lr,888,90,914,134,36,.9); glow(Lr,887,7,929,41,22,.8); Lw+=Lr
    cone(Lw,867,82,56,1.1,1.0,.3); cone(Lw,756,34,46,1.1); Lw+=((Y>76)&(Y<FL)&(X>722))*.35                # 店の窓、戸、軒の灯り、ネオン
    for x0,x1 in((763,796),(799,830),(833,867),(888,914)): sk=(Y-FL)*.55; Lw+=(Y>=FL+2)*((X>x0-sk-8)&(X<x1-sk+4))*np.clip(1-(Y-FL)/40,0,1)*1.7
    pool(Lw,836,150,1.2,184,28)
    Lf=np.zeros((H,W)); glow(Lf,389,105,445,149,50,1.1); glow(Lf,453,105,485,163,38,1.0); Lf+=((Y>90)&(Y<FL)&(X>372)&(X<520))*.4     # 古着屋(レコード屋より一段弱く)
    Lw+=Lf*np.clip((X-360)/14,0,1)*np.clip((531-X)/12,0,1)                                       # 隣の壁には届かせない
    for x0,x1 in((389,445),(453,485)): sk=(Y-FL)*.55; Lw+=(Y>=FL+2)*((X>x0-sk-8)&(X<x1-sk+4))*np.clip(1-(Y-FL)/44,0,1)*1.15
    pool(Lw,436,96,.9,184,24)
    for cx,w0,n,p in((601,9,46,1.0),(867,7,40,.9),(70,7,30,.7),(756,20,44,.5)): Lw+=(Y>=FL)*p*np.clip(1-np.abs(X-cx)/w0,0,1)*np.clip(1-(Y-FL)/n,0,1)   # 縦のにじみ
    L=(Lw+Lc)*1.3+.38; L-=np.clip((30-Y)/30,0,1)*.3
    L=np.where(Y>=FL,np.minimum(L,np.where(Y<FL+16,3.5,2.9)),L)                                  # 路面は白く飛ばさない(いちばん明るい段は縁石のそばだけ。人が立つ帯は3段まで)
    cold=(Lc>.8+.1*CK)&(Lc>Lw)
    k=(Y<FL)&s.M('stock')&~s.fix&cold; s.m[k]=START['metal']; s.b[k]-=.9                         # 塀と電柱は、自販機の光で青く明るむ
    gr=(Y>=FL)&~pud&s.M('stock')                                                                 # 濡れた地面は灯りの色に染まる(境目だけ細い市松)
    s.m[gr&(Lw>.7+.1*CK)]=START['floor']; k=gr&cold; s.m[k]=START['metal']; s.b[k]-=.9
    k=pud&(Lw>.55); s.m[k]=START['floor']; s.b[k]=1.5; s.rv[k]=1; k=pud&(Lc>.5)&(Lc>Lw); s.m[k]=START['teal']; s.b[k]=.6; s.rv[k]=1
    edge=pud&~np.roll(pud,-1,0); s.f[edge]+=1                                                    # 水たまりのふち
    m=s.bake3(L); lv=(m-1)%5
    ok=np.isin((m-1)//5,[NAMES.index(n) for n in ('lamp','brass','neon','teal')])
    src=np.where((s.z==2)&(s.fix|(s.rv==0))&(lv>=3)&(Y<FL)&ok,m,0)                            # 光っているもの
    r=np.random.RandomState(91); col=np.repeat(r.rand(W//2+1),2)[:W]; ph=np.repeat(r.randint(0,4,W//2+1),2)[:W]
    for y in range(FL+2,H):                                                                   # 濡れた面に映す: 2ドット幅の縦の破線。深いほど1段ずつ沈む
        dd=y-FL; rr=src[FL-1-dd*2]; on=(rr>0)&(((col>.5+dd/70.)&(((y+ph)%4)<2+(dd<8)))|pud[y]); l0=(rr-1)%5
        m[y]=np.where(on,rr-l0+np.maximum(l0-np.where(pud[y],1,1+(dd>10)+(dd>24)),1),m[y])
    def glint(cx,wd,mat,l,y0,y1,seed):                                                        # 高い所の灯りは、縦にのびる段で(上は太く明るく、下へ細く暗く)
        q=np.random.RandomState(seed); y=y0
        while y<y1:
            f=(y-y0)/float(y1-y0); w=max(2,int(round(wd*(1-.6*f)))); x=int(cx-w/2+q.randint(-1,2)); h=2 if f<.3 else 1
            m[y:y+h,x:x+w]=START[mat]+max(1,l-int(f*2.4))
            if h==2 and w>4: m[y,x+1:x+w-1]=START[mat]+min(4,l+1)
            y+=h+(1 if f<.45 else 2)+int(q.rand()<.3)
    glint(601,12,'lamp',2,178,214,1); glint(70,8,'lamp',1,181,200,2); glint(867,8,'lamp',2,177,204,3)
    glint(740,4,'neon',2,183,214,4); glint(772,4,'neon',2,183,214,5); glint(756,6,'teal',2,190,210,6); glint(195,24,'teal',2,177,206,7); glint(195,12,'paper',2,180,194,8)
    glint(422,11,'lamp',1,177,202,9); glint(467,6,'lamp',1,177,196,10); glint(404,6,'brass',2,179,194,11)                 # 古着屋の灯り
    return s,L,m
THINGS=[['s_home',36,74,68,98],['s_vend',174,82,42,90],['s_bus',248,56,102,116],['s_furugi',450,102,38,70],['s_fwindow',386,102,62,50],['s_fwagon',390,150,36,22],['s_frack',494,118,26,54],['s_alley',520,88,38,84],['s_light',580,34,32,142],['s_sign',736,14,40,40],['s_ash',720,144,34,28],['s_shop',878,80,46,92]]
META=dict(w=W,things=THINGS,smoke=764,roof=[724,958],home=72,shop=901,furugi=469)
if __name__=='__main__':
    import sys,json,os,street                                                                # 道具が同じモジュールを見るよう、street として読み直す
    s,L,m=street.draw(); assert m.min()>0
    if sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); from street_fine import dense; save(dense(),O+'/street.png'); json.dump(META,open(O+'/street.json','w'),separators=(',',':')); sys.exit()
    if len(sys.argv)>3: x0,x1=int(sys.argv[2]),int(sys.argv[3]); view(m[:,x0:x1],4).save(sys.argv[1])
    else: view(m,2).save(sys.argv[1])
