"""店員の自宅(古い1K)の背景。shop.py と同じ「塗り→灯りで段を決める→ディザ」。幅 480×216。
python home.py save で assets の home.png / home_off.png(スタンドを消した部屋) / home_fx.png(冷蔵庫をあけた絵と寝ている絵のシート) / home.json、
python home.py 出力.png で色つき2倍の確認画像、python home.py check フォルダ で部分の絵を部屋に貼った確認画像。"""
from shop import *
from home_depth import *
HW=480; GLASS=(28,40,96,76)                          # 窓のガラス(透明)。向こうはゲームが描く
THINGS=[['h_bed',2,128,138,52],['h_window',12,30,126,96],['h_shelf',140,96,68,82],['h_radio',284,128,40,50],['h_calendar',288,56,28,40],
        ['h_fan',322,42,74,136],['h_fridge',398,82,32,96],['h_door',432,44,48,134]]
INFO=dict(w=HW,glass=list(GLASS),things=THINGS,smoke=372,exit=456,start=178)
LAMP=[234,112,40,42]                                 # 電気スタンドの当たり判定
BED=(2,128,138,52)
DM=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]+.47   # 0〜1 の網
def tint(s,m,T,ramp,shift,thr,spread=.9,only=None):
    """光 T が強い所を、網で別の材質(光の色)に置きかえる。only=置きかえてよい材質"""
    k=(m>0)&~s.fix&(T>thr+DM*spread)
    if only: k&=np.isin(s.m,[START[n] for n in only])
    m[k]=START[ramp]+np.clip((m[k]-1)%5+shift,0,4)
def night_light():
    """スタンドを消した部屋。窓からの街の光と、玄関の下のすき間だけ。(灯り, 青くする強さ) を返す"""
    L=np.zeros((H,W)); B=np.zeros((H,W))
    g=np.clip(1-np.hypot(X-78,(Y-96)*1.15)/230,0,1)**1.7; bed=(X>=2)&(X<142)&(Y>=128)&(Y<181); L+=g*.6*~bed                                            # 窓のまわりのぼんやりした明るさ
    sk=(Y-FL)*1.2; f=(Y>=FL+8)*((X>44+sk)&(X<92+sk)|(X>96+sk)&(X<120+sk))*np.clip(1-(Y-FL)/70,0,1); L+=f*1.5  # 床に落ちる窓の形
    e=np.hypot((X-459)/26,(Y-177)/11); L+=(Y>=FL)*np.clip(1-e,0,1)*1.5                                         # 玄関の下
    L-=np.clip((26-Y)/26,0,1)*.4
    return L+.85,f*1.2
_SP={}
def sleeper(s,br):
    """寝ている店員。立体の店員を正面から焼いて横に倒し、頭と肩だけ使う。体は布団の形で見せる。br=呼吸(0/1)"""
    if 'c' not in _SP:
        from people import clerk; from figure import bake_index
        parts,st=clerk(dict(nod=6,arms=((10,-4,30,10),(10,-4,30,10))),blink=True)
        with np.errstate(all='ignore'): _SP['c']=np.rot90(bake_index(parts,(72,104),(36,99),yaw=6,key=(.45,-.75,-.5),stamps=st))
    sp=_SP['c'][:,:36]; oy,ox=108,6; k=(sp>0)&~((np.arange(36)[None]>=29)&(np.arange(72)[:,None]<134-oy)); v=s.m[oy:oy+72,ox:ox+36]; v[k]=(sp[k]-1)//5*5+1; v=s.b[oy:oy+72,ox:ox+36]; v[k]=(sp[k]-1)%5-.45+1.0*((sp[k]-1)//5*5+1==START['must'])
    u=lambda P:[(x,y-br if 40<=x<=84 else y) for x,y in P]
    TOP=[(42,137),(47,133),(55,134),(64,137),(76,134),(90,137),(104,141),(118,144),(130,148),(135,154)]
    LOW=[(136,168),(124,172),(108,166),(92,171),(70,165),(52,168),(38,160)]
    s.poly(u([(42,152)]+TOP)+LOW,'denim',.65); s.poly(u(TOP)+[(132,157),(118,150),(104,147),(90,143),(76,140),(64,143),(54,140),(47,139),(44,143)],'denim',1.65)
    s.line(sum(map(list,u(TOP[:-1])),[]),'denim',2.65)
    s.poly([(38,160),(52,168),(70,165),(92,171),(108,166),(124,172),(136,168),(134,160),(120,164),(106,159),(92,164),(70,158),(52,161)],'denim',-.35)
    for a in ([64,143,68,158],[90,143,86,160],[104,147,112,162],[76,140,78,150]): s.line(a,'denim',-.35)
    for a in ([70,146,74,156],[96,146,100,157],[120,150,124,160]): s.line(a,'denim',1.65)
    F=u([(42,137),(47,133),(50,136)])+[(46,146),(46,158),(40,160),(42,150)]; s.poly(F,'paper',1.65); s.line(sum(map(list,F[:3]),[]),'paper',2.65); s.line([40,152,44,156],'paper',.65)   # 肩口の折り返し
def fridge_open(s):
    """冷蔵庫の下の扉を手前にあける。中は自分で光る"""
    T=lambda x,y,w,h,m,b: s.rect(x,y,w,h,m,b,True)
    s.rect(398,137,30,39,'paper',.2); T(400,139,25,35,'tee',3); T(400,139,1,35,'tee',2); T(424,139,1,35,'tee',2); T(402,139,21,2,'tee',4)
    for y in (150,162): T(400,y,25,1,'metal',3); T(401,y+1,23,1,'tee',2)
    T(403,142,6,8,'denim',3); T(403,145,6,2,'paper',4); s.poly([(403,142),(405,140),(407,140),(408,142)],'paper',4,True); T(408,143,1,7,'denim',2)       # 牛乳
    T(412,143,3,6,'must',3); T(412,148,3,2,'rust',2); T(412,143,1,5,'must',4)                                                                          # からしのチューブ
    T(418,146,5,4,'rust',2); T(418,145,5,1,'metal',4)                                                                                                    # びん
    for x in (403,408): T(x,155,4,7,'teal',2); T(x,155,4,1,'metal',4); T(x,158,4,1,'teal',4)                                                           # 缶2本
    T(414,158,9,4,'cream',2); T(414,157,9,1,'cream',4)                                                                                                    # 残りもの
    T(401,165,23,9,'tee',2); T(401,165,23,1,'metal',2); T(404,168,8,5,'plant',3); T(413,169,5,4,'rust',3)                                              # 野菜の引き出し
    s.poly([(428,137),(441,141),(441,184),(428,176)],'tee',3,True); s.poly([(441,141),(444,142),(444,185),(441,184)],'paper',.2); s.line([428,137,441,141],'tee',4,1,True)
    for y in (152,168): s.line([429,y,440,y+3],'metal',2,1,True)
    T(431,145,3,8,'teal',2); T(432,143,1,2,'teal',4); T(436,148,3,7,'brass',3); T(431,163,4,7,'cream',4); T(436,166,3,6,'rust',3)
    s.b[178:186,428:447]-=.5
def fridge_light():
    F=np.zeros((H,W)); cut=np.clip((436+(Y-178)*.9-X)/5,0,1)                                                  # あいた扉の影
    F+=(Y>=FL)*2.7*np.clip(1-(Y-176)/44,0,1)**.8*np.clip((17+(Y-174)*1.25-np.abs(X-411))/9,0,1)*cut             # 床に扇の形で広がる
    k=(X>=320)&(X<398)&(Y>=126)&(Y<178); F+=k*2.0*np.clip(1-(398-X)/26,0,1)*np.clip(1.15-np.abs(Y-158)/40,0,1)  # 台所の側
    return F
def draw(lamp=True,fridge=False,sleep=None):
    """lamp=電気スタンドがついている、fridge=冷蔵庫があいている、sleep=寝ている(0/1 は呼吸のコマ)。何も渡さなければ home.png"""
    rng.seed(21); s=S2(); r=np.random.RandomState(5)
    snap=lambda: s.m.copy()
    cast=lambda A,**k: cast_(s,A,**k)
    def sh(x,y,w,h,d): s.b[y:y+h,x:x+w]-=d                                    # 影(地の明るさを下げるだけ)
    def box(x,y,w,h,m,b,top=1.1): s.rect(x,y,w,h,m,b); s.rect(x,y,w,1,m,b+top)
    # 壁・天井・長押・巾木・床
    s.rect(0,0,W,FL,'wall2',.5); s.rect(0,0,W,9,'dark',.6); s.rect(0,9,W,2,'wood2',.4); back(s); s.rect(0,28,W,3,'wood2',.6); s.rect(0,28,W,1,'wood2',1.4); s.rect(0,30,W,1,'wood2',-.1); back2(s)
    for x,y,w,h in((150,31,3,26),(214,31,2,40),(60,122,4,20),(418,31,3,30)): sh(x,y,w,h,.25)      # 壁の染み
    s.rect(0,FL-5,W,5,'wood2',.2); s.rect(0,FL-5,W,1,'wood2',1.0)
    s.rect(0,FL,W,H-FL,'floor',.5)
    yy=FL; k=0
    for hh in (4,6,8,11,15):
        s.rect(0,yy,W,1,'floor',-.5); off=(k*37)%70
        for x in range(-off,HW,83+k*11): joint(s,x,yy,hh)
        for _ in range(12): x=r.randint(0,HW-40); s.rect(x,yy+r.randint(1,hh),r.randint(8,30),1,'floor',.6)
        yy+=hh; k+=1
    # 玄関のたたき
    s.rect(434,FL,46,H-FL,'dark',1.2); s.rect(432,FL,2,H-FL,'wood2',1.2); s.rect(434,FL,46,2,'dark',.4)
    for y in (184,200): s.rect(434,y,46,1,'dark',.6)
    floor2(s)
    # 敷物
    s.poly([(204,180),(296,180),(306,206),(192,206)],'burg',.65); s.poly([(207,182),(293,182),(301,204),(197,204)],'burg',1.3); s.poly([(214,185),(286,185),(292,201),(206,201)],'burg',.65)
    rug2(s)
    # ── 窓とカーテン
    s.rect(22,34,108,88,'wood2',.6); s.rect(22,34,108,1,'wood2',1.5); x,y,w,h=GLASS; s.m[y:y+h,x:x+w]=0
    s.rect(74,40,4,76,'wood2',.5); s.rect(74,40,1,76,'wood2',1.3); s.rect(79,76,2,5,'brass',1.4)
    s.rect(20,116,112,4,'wood2',1.2); s.rect(20,116,112,1,'wood2',2.0)
    s.rect(10,31,132,2,'metal',.4)
    window2(s)
    for x0,x1,yb in((12,30,126),(104,136,124)):                                # 片方だけ半分引いたカーテン
        s.rect(x0,33,x1-x0,yb-33,'knit',.65)
        for x in range(x0+3,x1,6): s.rect(x,33,2,yb-33-(x*3)%5,'knit',-.35); s.rect(x+2,35,1,yb-37-(x*3)%4,'knit',1.65)
        s.rect(x0,33,x1-x0,2,'knit',1.65)
    s.rect(88,108,8,8,'rust',.6); s.poly((86,96,98,110),'plant',.9,ell=True); s.rect(91,92,3,6,'plant',1.4); s.rect(60,110,5,6,'metal',1.2); s.rect(60,112,5,2,'teal',1.2); sill2(s)   # 窓台のサボテンと空き缶
    # ── ベッド(起きたままの形)。窓の光は地の明るさで入れる
    s.rect(2,128,6,50,'wood2',.65); s.rect(2,128,6,1,'wood2',1.65); s.rect(8,160,128,18,'wood2',.65); s.rect(8,160,128,1,'wood2',1.65); s.rect(8,166,128,12,'wood2',-.35); s.rect(8,152,126,8,'paper',.65); s.rect(8,152,126,1,'paper',1.65); bed2(s)
    s.rect(10,178,4,3,'wood2',-.2); s.rect(128,178,4,3,'wood2',-.2); sh(8,178,128,3,.7)
    s.poly((10,138,46,155),'paper',1.65,ell=True); s.poly((14,139,40,147),'paper',2.65,ell=True); s.line([18,151,40,153],'paper',.65); s.line([26,145,32,146],'paper',1.65)                       # 枕
    if sleep is None:                                                         # 起きたあとの布団
        D=[(38,160),(40,148),(52,140),(66,144),(80,135),(98,140),(112,136),(126,142),(134,152),(136,168),(124,172),(108,166),(92,171),(70,165),(52,168)]
        s.poly(D,'denim',.65); s.poly([(40,148),(52,140),(66,144),(80,135),(98,140),(112,136),(126,142),(122,147),(110,142),(98,146),(80,141),(66,150),(52,146),(42,153)],'denim',1.65)
        s.line([52,140,66,144,80,135,98,140,112,136,126,142],'denim',2.65)
        s.poly([(38,160),(52,168),(70,165),(92,171),(108,166),(124,172),(136,168),(134,160),(120,164),(106,159),(92,164),(70,158),(52,161)],'denim',-.35)
        for a in ([66,150,72,159],[98,146,94,160],[110,142,118,160],[80,141,84,152]): s.line(a,'denim',-.35)
        for a in ([70,152,78,158],[100,148,104,157],[86,143,90,150]): s.line(a,'denim',1.65)
        s.poly([(38,160),(40,148),(52,140),(58,146),(50,152),(48,162)],'paper',1.65); s.line([52,140,58,146,50,152],'paper',2.65); s.line([42,156,47,160],'paper',.65)                                 # めくれた裏
    else: sleeper(s,sleep)
    s.poly([(114,138),(132,140),(140,150),(140,172),(132,176),(126,160),(118,158)],'plant',.65); s.line([116,139,132,141,139,151],'plant',1.65); s.line([130,146,133,172],'plant',-.35); s.line([120,144,122,156],'plant',-.35); s.rect(125,147,2,2,'brass',1.6)   # 脱いだ上着
    # ── レコードの箱と棚
    sh(136,150,6,22,.3)
    A=snap()
    s.rect(142,116,66,60,'wood2',.5); s.rect(142,116,66,1,'wood2',1.6); s.rect(145,119,60,54,'dark',.3); s.rect(145,145,60,3,'wood2',.7); s.rect(145,145,60,1,'wood2',1.5); s.rect(174,119,2,54,'wood2',.5); shelf2(s)
    spines(s,146,122,22,23,.3); s.poly([(169,145),(173,145),(170,123),(167,124)],'rust',.6); spines(s,177,121,18,24,.3); s.poly([(196,145),(204,145),(200,122),(197,123)],'must',.5)
    spines(s,146,150,27,23,.2); spines(s,177,152,12,21,.2); s.rect(190,166,14,2,'paper',.6); s.rect(191,163,12,3,'navy',.8); s.rect(190,160,13,3,'rust',.6); shelf3(s)
    sh(142,176,66,2,.7)
    for i,(m,w) in enumerate((('navy',30),('cream',28),('burg',31),('teal',27),('paper',29))): s.rect(146+(i*3)%5,114-i*2,w,2,m,.6+(i%2)*.3)               # 上に平積み
    s.rect(182,98,22,18,'wood',.4); s.rect(182,98,22,1,'wood',1.5); s.poly((186,101,200,113),'black',1.2,ell=True); s.poly((190,105,196,109),'metal',.6,ell=True); speaker2(s)       # 小さいスピーカー
    s.poly([(208,178),(232,178),(228,152),(206,153)],'rust',.5); s.poly((211,158,225,172),'cream',.9,ell=True); s.poly((216,163,220,167),'rust',.2,ell=True); s.poly([(204,178),(208,178),(206,153),(203,154)],'paper',.5)   # 立てかけた2枚
    cast(A)
    A=snap()
    for (x,y,m,m2) in ((148,44,'navy','lamp' if lamp else 'must'),(178,50,'plant','cream')):                                                                                 # 壁に貼った2枚
        s.rect(x,y,24,24,m,.9); s.rect(x,y,24,1,m,1.8); s.poly((x+6,y+5,x+18,y+17),m2,1.0,ell=True); s.rect(x+3,y+20,12,1,'paper',1.0); s.rect(x+11,y-1,2,2,'paper',1.6)
    cast(A)
    s.rect(152,178,24,2,'paper',.5); s.rect(150,176,25,2,'rust',.5); s.rect(153,174,22,2,'paper',.9); s.rect(151,172,24,2,'navy',.8); sh(150,180,28,2,.6)   # 床の雑誌
    # ── 天井の灯り(消えている)
    s.line([232,9,232,18],'dark',1); s.poly((218,18,246,30),'paper',-.1,ell=True); s.rect(218,24,29,1,'paper',.5); s.line([238,30,238,44],'paper',.3); s.rect(237,44,3,3,'paper',.8)
    ceil2(s)
    # ── 低い机と電気スタンド(主役の灯り)
    sh(222,180,56,3,.8)
    A=snap()
    underdesk(s); desk2(s)
    s.rect(258,150,14,3,'metal',.8); s.rect(258,150,14,1,'metal',2.2); s.line([266,150,268,124,256,116],'metal',1.2,2); s.poly([(238,118),(256,112),(262,128),(234,128)],'rust',1.0); s.line([238,118,256,112],'rust',2.2); shade2(s)
    if lamp: s.rect(236,128,25,2,'lamp',4,True); s.rect(242,130,13,2,'lamp',3,True)
    else: s.rect(236,128,25,2,'cream',.2); s.rect(242,130,13,2,'cream',.8)
    s.rect(222,146,8,7,'cream',1.2); s.rect(222,146,8,1,'cream',2.4); s.rect(230,148,2,3,'cream',1.0); s.rect(234,151,20,2,'paper',1.8); s.rect(243,151,1,2,'dark',1); s.line([236,150,240,150],'rust',1.6)   # マグと開いた雑誌
    cast(A,shade=.35)
    # ── ラジカセとコードの束
    sh(286,176,36,3,.7)
    A=snap()
    s.line([294,138,298,132,312,132,316,138],'metal',.6,1); s.line([318,150,323,126],'metal',1.6,1)
    s.rect(286,138,36,38,'metal',.3); s.rect(286,138,36,1,'metal',1.8); s.rect(286,138,36,4,'black',1.4); radio2(s)
    for x in range(290,318,5): s.rect(x,137,3,2,'metal',1.6)
    s.rect(296,145,16,8,'dark',.6); s.rect(298,147,12,3,'vu',1.6,True); s.rect(288,146,5,2,'brass',1.4); s.rect(315,146,5,2,'brass',1.4)
    for cx in (295,313): s.poly((cx-7,157,cx+7,171),'black',1.2,ell=True); s.poly((cx-3,161,cx+3,167),'metal',.5,ell=True)
    s.rect(302,158,4,14,'black',.6); radio3(s)
    cast(A)
    for a in ([286,172,280,180,286,186,300,184,312,188,326,182],[300,184,296,190,306,192,318,188],[326,182,330,176,330,160]): s.line(a,'black',1.6)
    s.rect(306,184,14,4,'cream',.6); s.rect(306,184,14,1,'cream',1.6); s.rect(328,154,5,7,'cream',.4)
    # ── カレンダー
    A=snap()
    s.rect(290,60,24,34,'paper',1.1); s.rect(290,60,24,8,'rust',1.0); s.rect(301,57,2,4,'metal',2)
    for j in range(4):
        for i in range(6):
            if (i+j*6) not in (0,22,23): s.rect(293+i*3+i//2,72+j*5,1,2,'dark',1.4)
    s.rect(299,81,4,4,'rust',1.4); s.rect(300,82,2,2,'paper',1.1); s.poly([(310,94),(314,94),(314,89)],'paper',.2)
    cast(A,shade=.4)
    # ── 台所: 流し、コンロ1口、換気扇
    s.rect(322,84,74,44,'paper',.6)
    for x in range(322,396,8): s.rect(x,84,1,44,'paper',-.4)
    for y in range(84,128,8): s.rect(322,y,74,1,'paper',-.4)
    s.rect(360,42,32,32,'cream',-.3); s.rect(360,42,32,1,'cream',.8); s.rect(363,45,26,26,'dark',.6); c=(376,58)
    for a in range(3):
        t=a*2.094+.5; p=[(c[0]+np.cos(t+d)*q,c[1]+np.sin(t+d)*q) for d,q in((-.15,3),(.1,11),(.95,10),(.7,3))]; s.poly(p,'metal',.4)
    s.poly((373,55,379,61),'metal',1.4,ell=True); s.line([388,74,388,92],'paper',.6); s.rect(387,92,3,3,'cream',1.0); sh(362,74,28,10,.25); fan2(s)
    s.rect(324,72,32,2,'wood2',1.0); s.rect(326,62,5,10,'dark',1.6); s.rect(327,60,3,2,'rust',1.2); s.rect(333,64,6,8,'teal',.6); s.rect(335,61,2,3,'paper',1.2); s.rect(342,66,7,6,'cream',1.0); s.rect(350,65,4,7,'paper',.8); rack2(s)
    s.rect(321,122,76,4,'metal',2.6); s.rect(321,122,76,1,'metal',1.2); s.rect(322,129,74,49,'cream',.6); s.rect(320,126,78,3,'metal',1.0); s.rect(320,126,78,1,'metal',2.2); sh(322,129,74,2,.5)
    for x in (322,347,372): s.rect(x,133,1,42,'cream',-.4); s.rect(x+19,150,2,6,'metal',1.2)
    s.rect(322,174,74,4,'dark',.6); sh(322,178,76,3,.6); counter2(s)
    s.line([334,126,334,112,343,112,343,117],'metal',1.8,2); s.rect(330,124,3,2,'metal',2.2); s.rect(345,120,10,6,'paper',.6); s.rect(345,120,10,1,'paper',1.6); s.rect(348,116,4,4,'cream',1.2)   # 蛇口、洗いかご
    s.rect(366,121,28,5,'dark',1.0); s.rect(366,121,28,1,'metal',1.2); s.rect(370,119,18,2,'black',1.6); s.rect(390,123,3,2,'rust',1.6)
    kettle(s); s.rect(372,106,14,1,'brass',1.5); s.line([387,112,392,108],'brass',.9,2); s.line([373,106,379,100,385,106],'black',1.6)        # やかん
    s.rect(358,116,7,10,'rust',1.4); s.rect(358,116,7,1,'metal',2.8); s.rect(358,120,7,3,'cream',1.4); s.rect(364,117,1,9,'rust',.2); s.line([361,116,364,112],'paper',2.2)                         # 灰皿代わりの空き缶と吸い殻
    s.rect(324,134,10,20,'tee',.2); s.rect(324,134,10,2,'tee',1.0); s.rect(324,146,10,2,'rust',.6)                                                        # ふきん
    # ── 冷蔵庫(上に物)
    A=snap()
    fridge_pre(s); s.rect(398,116,30,60,'paper',.75); s.rect(398,116,30,1,'paper',1.4); s.rect(425,116,3,60,'paper',-.1); s.rect(398,136,30,1,'dark',1); s.rect(400,128,2,6,'metal',1.6); s.rect(400,139,2,10,'metal',1.6)
    s.rect(398,176,30,2,'dark',.4); sh(396,178,34,3,.6); s.rect(410,121,4,4,'rust',1.2); s.rect(416,124,6,7,'cream',1.0); s.rect(417,126,4,1,'dark',1.2); s.rect(408,142,3,3,'must',1.2); fridge2(s); notes(s)
    s.rect(400,98,20,18,'knit',.5); s.rect(400,98,20,1,'knit',1.5); s.rect(400,104,20,1,'knit',-.2); s.rect(407,98,6,7,'paper',.8); box2(s)
    for y in (90,82): s.poly([(403,y+8),(411,y+8),(412,y),(402,y)],'rust',.8); s.rect(402,y,11,2,'cream',1.2); s.rect(410,y+2,2,6,'rust',-.1)
    s.rect(414,92,5,6,'metal',1.0); s.rect(421,104,5,12,'teal',.5); s.rect(422,101,3,3,'paper',1.0)
    cast(A)
    # ── 傘と玄関のドア
    s.rect(438,44,42,FL-44,'wood2',.7); s.rect(438,44,42,1,'wood2',1.6); s.rect(442,48,34,FL-48,'wall',1.65); s.rect(442,48,34,1,'wall',2.65); s.rect(442,48,1,FL-48,'wall',.65)
    for y,h in((56,40),(104,56)): s.rect(448,y,22,h,'wall',.65); s.rect(448,y+h-1,22,1,'wall',2.65); s.rect(448,y,1,h,'wall',-.35)
    s.rect(444,110,4,4,'brass',1.6); s.rect(444,116,3,7,'brass',.8); s.rect(452,126,14,3,'metal',1.0); s.rect(458,74,2,2,'metal',2); s.rect(462,60,7,9,'cream',.8); s.rect(463,62,5,1,'rust',1)
    s.rect(442,FL-1,34,1,'lamp',1,True); door2(s); boots(s)
    s.rect(450,14,20,12,'cream',-.4); s.rect(450,14,20,1,'cream',.6)
    for x in (453,457,461): s.rect(x,18,2,5,'dark',1)
    s.line([436,178,432,110],'denim',1.6,3); s.line([437,172,434,122],'denim',2.6,1); s.line([435,150,438,146],'denim',.4); s.line([432,110,431,103,428,103,428,107],'wood',2,1); s.rect(435,176,2,3,'metal',1.6)
    s.poly([(444,186),(456,186),(456,182),(450,181),(446,178),(444,179)],'tee',.9); s.rect(444,186,12,1,'rust',1.0); s.poly([(458,190),(471,190),(471,186),(464,185),(460,182),(458,183)],'tee',.6); s.rect(458,190,13,1,'rust',.8)
    last2(s)
    if fridge: fridge_open(s)
    # ── 灯り
    # 光: 橙はスタンドひとつ(かさの下だけ)。部屋ぜんたいは左上の手前からのうすい明るみ。桃色の帯なし
    spec(s)
    L=np.zeros((H,W)); T=[]
    key=.45*np.clip(1-(X-30)/430,0,1)+.2*np.clip(1-np.hypot(X-150,(Y-60)*1.3)/170,0,1)
    sk=(Y-FL)*1.2; pane=(Y>=FL+8)*((X>44+sk)&(X<92+sk)|(X>96+sk)&(X<120+sk))*np.clip(1-(Y-FL)/62,0,1)   # 床に落ちる窓の形(消灯の絵と同じ形)
    sb=(Y-116)*.55; bedk=(X>=8)&(X<140)&(Y>=132)&(Y<160); bl=bedk*np.isin(s.m,[START['denim'],START['paper'],START['plant']])*((X>36+sb)&(X<72+sb)|(X>79+sb)&(X<106+sb))   # ふとんに落ちる窓の形
    if lamp:
        lx,ly=248,129; dx=X-lx; dy=Y-ly
        edge=np.where(dx<0,ly+(dx+13)*.2,ly-(dx-13)*.05)                                           # かさのふちが壁に引く線(左は高く、右は低い)
        cone=np.clip((Y-edge)/3+.5,0,1); d=np.hypot(dx,dy*1.15)
        Lw=(Y<FL)*2.8*np.clip(1-d/200,0,1)**1.5*cone+(Y<FL)*.9*np.clip(1-d/70,0,1)*cone
        Lw+=(Y<FL)*.9*np.clip(1-np.hypot(dx,dy*.9)/150,0,1)**1.5*(1-cone)                        # かさの上にも少しまわる(沈みすぎない)
        Lw*=np.where((X>=227)&(X<271)&(Y>=158)&(Y<FL),.2,1)                                        # 机の下は天板の影
        Lb=.5*np.clip(1-np.hypot(dx,(Y-150)*1.0)/120,0,1)**1.3                                     # 机からの照り返し
        e=np.hypot((X-lx)/132,(Y-190)/27); Lf=(Y>=FL)*np.clip(1-e,0,1)**.8*2.5
        e=np.hypot((X-459)/20,(Y-175)/9); Ld=(Y>=FL)*np.clip(1-e,0,1)*1.2                          # 玄関の下のすき間
        warm=Lw+Lb+Lf
        L=key+Lw+Lb+Lf+Ld+pane*.75+bl*.8-.2*bedk
        L-=np.clip((30-Y)/30,0,1)*.6
        L=L*1.25+.6
        L-=.6*(X>=286)*(X<322)*(Y>=139)*(Y<177)                                                    # ラジカセの正面は白く飛ばさない
        L=np.where((s.m==START['rust'])&(X>=232)&(X<264)&(Y>=110)&(Y<129),2.2,L)                     # かさは自分の3面で見せる(灯りで白く飛ばさない)
        for x0,x1 in ((322,347),(347,372),(372,398)): L[129:178,x0:x1]=np.round(L[150,(x0+x1)//2]*2)/2            # 流しの扉は1枚ずつ同じ明るさ(面に斜めの段を出さない)
        cool=np.clip(1-warm/.5,0,1)
        T.append((pane*cool*1.3,'navy',1,.45,.6,('floor',)))
    else:
        L,B=night_light(); T.append((B,'navy',1,.45,.5,('floor',))); L[(s.m==START['knit'])&(X<140)]-=.75; L[(s.m==START['rust'])&(X>=232)&(X<264)&(Y>=110)&(Y<129)]-=1.3                     # カーテンは逆光で沈む
    if fridge: F=fridge_light(); L=L+F; T.append((F,'paper',0,1.5,.55,('floor',)))
    m=s.bake(L)
    if not lamp: k=(s.m==START['wall2'])&(m>0); m[k]=START['navy']+np.clip((m[k]-1)%5+1,0,4)                 # 壁は夜の青に寄せる
    for a in T: tint(s,m,*a)
    post(s,m,lamp)
    return s,L,m[:,:HW]
def city_in(m):
    full=m.copy(); c=city(); x,y,w,h=GLASS; z=full[y:y+h,x:x+w]; cc=c[y-34:y-34+h,x:x+w]; z[z==0]=cc[z==0]; return full
def build():
    """(home, home_off, シート, 情報) を作る。部分の絵は「変わった所ぜんぶ」を囲む矩形"""
    on=draw()[2]; off=draw(lamp=False)[2]; base={1:on,0:off}
    V_={k:{l:[draw(lamp=bool(l),**a)[2] for a in A] for l in (1,0)} for k,A in (('fridge',[dict(fridge=True)]),('sleep',[dict(sleep=0),dict(sleep=1)]))}
    R={}
    for k in V_:
        d=np.any([v!=base[l] for l in (1,0) for v in V_[k][l]],0); ys,xs=np.where(d); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        if k=='sleep': x0,y0,x1,y1=min(x0,BED[0]),min(y0,BED[1]),max(x1,BED[0]+BED[2]),max(y1,BED[1]+BED[3])
        R[k]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
    fx,fy,fw,fh=R['fridge']; sx,sy,sw,sh_=R['sleep']; S=np.zeros((fh+sh_,max(2*fw,4*sw)),int); fx_={}
    cut=lambda v,r: v[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]
    S[:fh,:fw]=cut(V_['fridge'][1][0],R['fridge']); S[:fh,fw:2*fw]=cut(V_['fridge'][0][0],R['fridge'])
    for i,(l,j) in enumerate(((1,0),(1,1),(0,0),(0,1))): S[fh:,i*sw:(i+1)*sw]=cut(V_['sleep'][l][j],R['sleep'])
    info=dict(INFO,fx=dict(fridge=dict(x=fx,y=fy,w=fw,h=fh,on=[0,0],off=[fw,0]),sleep=dict(x=sx,y=sy,w=sw,h=sh_,on=[[0,fh],[sw,fh]],off=[[2*sw,fh],[3*sw,fh]])),lamp=LAMP)
    return on,off,S,info
def paste(m,S,f,at):
    """ゲームと同じ貼り方: 0 は下の絵のまま"""
    o=m.copy(); t=S[at[1]:at[1]+f['h'],at[0]:at[0]+f['w']]; v=o[f['y']:f['y']+f['h'],f['x']:f['x']+f['w']]; v[t>0]=t[t>0]; return o
if __name__=='__main__':
    import sys,json,os
    if sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); on,off,S,info=build()
        save(on,O+'/home.png'); save(off,O+'/home_off.png'); save(S,O+'/home_fx.png'); json.dump(info,open(O+'/home.json','w'),separators=(',',':')); sys.exit()
    if sys.argv[1]=='check':                                                   # python home.py check フォルダ: 部分の絵を部屋に貼った確認画像
        on,off,S,info=build(); D=sys.argv[2]; f=info['fx']; view(S,2).save(D+'/sheet.png'); view(city_in(off),2).save(D+'/off.png')
        for n,b in (('on',on),('off',off)):
            view(city_in(paste(b,S,f['fridge'],f['fridge'][n])),2).save(f'{D}/{n}_fridge.png')
            for j in (0,1): view(city_in(paste(b,S,f['sleep'],f['sleep'][n][j])),2).save(f'{D}/{n}_sleep{j}.png')
        print(json.dumps({k:info[k] for k in ('fx','lamp')})); sys.exit()
    s,L,m=draw(); full=city_in(m)
    if len(sys.argv)>2:                                                        # 当たり判定の枠も見る
        for n,x,y,w,h in THINGS: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
    view(full,2).save(sys.argv[1])
