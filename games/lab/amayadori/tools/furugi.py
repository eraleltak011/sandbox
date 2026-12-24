"""古着屋の店内(夜、雨の日)の背景。shop.py / home.py と同じ「塗り→灯りで段を決める→ディザ」。幅 480×216、床の線 y=172。
光の物語: ラックの上の裸電球ひとつが主役。上着の肩と鏡の前の床に暖かい光が落ち、レジの上の小さな傘つきの灯りが店番の手もとだけを拾う。
ドアのすりガラスは通りの冷たい色。天井と左右の隅は暗いまま。
python furugi.py save で assets の furugi.png / furugi_front.png(レジ台の前面だけ) / furugi.json、
python furugi.py 出力.png [枠] で色つき3倍の確認画像(2つ目の引数があれば当たり判定の枠も描く)。"""
from shop import *
FW=480
KEEPER=406; MIRROR=232
THINGS=[['f_door',2,44,46,130],['f_rack',60,72,152,108],['f_bulb',143,9,15,47],['f_mirror',215,80,35,100],['f_shoes',251,128,24,50],
        ['f_shelf',277,72,70,106],['f_hat',281,53,62,19],['f_radio',359,116,31,30],['f_counter',354,146,104,35],['f_rug',112,181,150,29]]
INFO=dict(w=FW,things=THINGS,exit=24,start=60,mirror=MIRROR,keeper=KEEPER)
FRONT=(354,146,104,35)                               # レジ台の前面(天板から下)。店番の腰から下を隠す
BULB=(150,49)
CLOTH=['must','denim','olive','brick','ash','sand','burg','navy','knit','black','scarf','tee','shorts','stock','rainco']
def draw():
    s=Scene(); r=np.random.RandomState(11)
    def sh(x,y,w,h,d): s.b[y:y+h,x:x+w]-=d
    def px(x,y,m,b,fix=False): s.rect(x,y,1,1,m,b,fix)
    # ── 壁・天井・腰板・床
    s.rect(0,0,W,FL,'wall',.5); s.rect(0,0,W,9,'dark',.6); s.rect(0,9,W,2,'wood2',.4); s.rect(0,28,W,2,'wood2',.5); s.rect(0,28,W,1,'wood2',1.3)
    for x,y,w,h in((70,30,3,22),(262,30,2,34),(352,30,4,18),(470,30,3,50),(200,36,2,14)): sh(x,y,w,h,.3)        # 雨の染み
    for _ in range(26): x=r.randint(0,FW-10); y=r.randint(34,124); sh(x,y,r.randint(3,9),1,.35)                # 壁紙のかすれ
    s.rect(0,128,W,FL-128,'wood2',.45); s.rect(0,126,W,3,'wood2',.9); s.rect(0,126,W,1,'wood2',1.7)
    for x in range(5,FW,13): s.rect(x,130,1,FL-135,'wood2',-.35)
    s.rect(0,FL-5,W,5,'wood2',.1); s.rect(0,FL-5,W,1,'wood2',.9)
    s.rect(0,FL,W,H-FL,'floor',.5)
    yy=FL; k=0
    for hh in (4,6,8,11,15):
        s.rect(0,yy,W,1,'floor',-.5); off=(k*41)%70
        for x in range(-off,FW,79+k*12): s.rect(x,yy,1,hh,'floor',-.4)
        for _ in range(12): x=r.randint(0,FW-40); s.rect(x,yy+r.randint(1,hh),r.randint(8,30),1,'floor',.6)
        yy+=hh; k+=1
    # ── 敷物(鏡の前。平らなので歩ける)
    s.poly([(124,182),(250,182),(261,208),(113,208)],'olive',.5); s.poly([(127,184),(247,184),(256,206),(118,206)],'sand',.5); s.poly([(131,186),(243,186),(251,204),(123,204)],'olive',.9)
    for i in range(7): cx=140+i*16; s.poly([(cx,190),(cx+5,195),(cx,200),(cx-5,195)],'brick',.7); s.rect(cx-1,194,2,2,'sand',.8)
    for x in range(115,261,3): px(x,208,'sand',.2)
    sh(196,197,22,5,.4); sh(124,201,20,3,.4)                                                                   # 踏まれてすり切れた所
    # ── ドア(左端)。すりガラスの向こうは通りの冷たい色
    s.rect(2,44,46,FL-44,'wood2',.7); s.rect(2,44,46,1,'wood2',1.6); s.rect(5,47,40,FL-47,'wood',.5); s.rect(5,47,40,1,'wood',1.4); s.rect(5,47,1,FL-47,'wood',-.3)
    s.rect(10,53,30,54,'wood',-.4); s.rect(11,54,28,52,'night',2,True)
    g=r.rand(52,28); v=s.b[54:106,11:39]; v[g<.12]=3; v[g>.88]=1; s.rect(11,54,28,3,'night',1,True); s.rect(11,54,2,52,'night',1,True)   # すりガラスのむら、枠の影
    for x,y,l in((14,58,9),(19,70,13),(25,56,7),(30,80,12),(35,62,10),(16,90,8),(27,94,9),(33,98,6)): s.rect(x,y,1,l,'night',3,True); px(x,y+l,'night',4,True)   # ガラスを伝う雨
    s.rect(24,54,2,52,'wood',.2); s.rect(11,79,28,2,'wood',.2)
    s.line([19,54,25,62,31,54],'metal',.6); s.rect(17,62,17,9,'paper',1.0); s.rect(17,62,17,1,'paper',2.0); s.rect(20,65,11,1,'brick',1.2); s.rect(22,68,7,1,'dark',1.2)          # 札(内側からは裏)
    for y,h in((114,24),(142,24)): s.rect(11,y,28,h,'wood',-.2); s.rect(11,y+h-1,28,1,'wood',1.3); s.rect(11,y,1,h,'wood',-.5)
    s.rect(39,108,4,4,'brass',1.6); s.rect(40,112,2,8,'brass',.9); s.rect(5,FL-4,40,4,'brass',-.2); s.rect(8,36,10,6,'brass',.5); px(13,42,'brass',1.5)                              # 取っ手、けり板、ドアベル
    s.rect(2,FL,46,2,'dark',1.0)
    # ── ラックの上の木の看板(ハンガーの絵)
    s.line([82,30,82,38],'metal',.2); s.line([108,30,108,38],'metal',.2); s.rect(76,38,38,19,'wood2',.9); s.rect(76,38,38,1,'wood2',1.8); s.rect(76,56,38,1,'wood2',.1); s.rect(76,38,1,19,'wood2',.3)
    s.line([86,51,95,45,104,51],'cream',.9); s.line([86,51,104,51],'cream',.9); s.line([95,45,95,42,97,41],'cream',.9); s.rect(78,47,3,1,'wood2',.1); s.rect(106,43,5,1,'wood2',.1)
    # ── 傘立て
    sh(48,176,12,3,.7); s.line([52,156,50,118],'navy',1.2,3); s.line([51,150,50,120],'navy',2.2,1); s.line([55,156,57,124],'brick',1.0,3); s.line([50,118,49,113,46,113,46,116],'wood',1.6); s.line([57,124,58,119,61,119],'wood',1.6)
    s.rect(48,154,11,23,'metal',.2); s.rect(48,154,11,1,'metal',1.6); s.rect(48,154,1,23,'metal',1.0); s.rect(48,164,11,1,'metal',-.4)
    # ── ハンガーラック(主役)
    sh(64,150,144,22,.3); sh(60,176,152,4,.8)                                                                 # ラックの下は服の影
    for x in (62,208): s.rect(x,72,2,105,'metal',.6); s.rect(x,72,1,105,'metal',1.5); s.rect(x-3,176,8,2,'metal',.4); s.rect(x-3,178,2,2,'black',.6); s.rect(x+3,178,2,2,'black',.6)
    s.rect(64,160,144,1,'metal',.2)
    # ラックの下の古いトランクと長靴
    s.rect(78,152,44,24,'brick',.5); s.rect(78,152,44,1,'brick',1.6); s.rect(78,161,44,1,'brick',-.5); s.rect(78,152,1,24,'brick',-.3)
    for x in (78,119): s.rect(x,152,3,3,'brass',1.2); s.rect(x,173,3,3,'brass',.6)
    for x in (90,108): s.rect(x,159,4,5,'brass',1.2)
    s.rect(96,149,10,3,'knit',.6); s.rect(84,165,12,7,'cream',.5); s.rect(86,167,8,1,'dark',1); s.rect(86,169,5,1,'dark',1); sh(78,176,46,2,.8)
    for x in (140,152): s.rect(x,150,7,24,'olive',.5); s.rect(x,150,7,1,'olive',1.6); s.rect(x,150,1,24,'olive',1.2); s.rect(x-1,172,11,4,'olive',.2); s.rect(x-1,175,11,1,'black',.8)
    s.rect(153,154,6,3,'olive',-.4)
    # 掛かった上着。右から描いて、左の服の肩が右の服に重なる(のこぎりの歯の並び)
    y0=81; x=66; xs=[]
    RACK=[('olive','coat',8,'belt'),('brick','jk',8,'check'),('denim','jk',8,'seam'),('knit','knit',7,'band'),('burg','shirt',7,''),('navy','coat',8,'lining'),('must','jk',8,'seam'),
          ('ash','shirt',7,'check'),('scarf','jk',8,''),('black','jk',8,'lining'),('sand','coat',8,'belt'),('stock','jk',7,'seam'),('tee','shirt',7,''),('shorts','knit',9,'')]
    for g in RACK: xs.append((x,)+g); x+=g[2]
    for x,m,kd,w,pat in xs[::-1]:
        L={'jk':r.randint(42,50),'coat':r.randint(58,66),'shirt':r.randint(44,52),'knit':r.randint(38,44)}[kd]; drop=r.randint(5,9); top=y0+r.randint(0,3); b=.55+r.uniform(-.15,.15); e=x+w+2; hl=top+L-r.randint(0,3); hr=top+L-r.randint(0,3)
        body=[(x,top+3),(x+1,top+1),(x+3,top),(x+w//2,top+int(drop*.45)),(e,top+drop),(e,hr)]+([(x+w//2+1,max(hl,hr)+3),(x,hl)] if kd=='shirt' else [(x,hl)])
        s.poly(body,m,b); s.line([x+3,top,x+w//2,top+int(drop*.45),e,top+drop],m,b+1.3); s.rect(x,top+4,1,hl-top-5,m,b-.9)                 # 肩の光、となりとの谷
        if pat=='check':
            for yy in range(top+9,hl-2,5): s.rect(x+1,yy,w,1,m,b-.7)
            for xx in range(x+3,e-4,4): s.rect(xx,top+drop+2,1,hl-top-drop-4,m,b-.6)
        if pat=='band':                                                                                        # 横じまのセーター
            for yy in range(top+10,hl-4,8): s.rect(x+1,yy,w+1,3,'tee',b-.1)
        if pat=='belt': s.rect(x+1,top+L//2,w,2,m,b-.7); s.rect(x+w//2,top+L//2,2,2,'brass',.8)
        if pat=='seam': s.rect(x+1,hl-6,w,1,m,b+.9); s.rect(x+2,top+drop+8,1,1,'brass',1.2); s.rect(x+2,top+drop+16,1,1,'brass',1.2)
        if kd in('jk','knit'): s.rect(x+1,min(hl,hr)-3,w+1,3,m,b-.45)                                              # すそのリブ
        if pat=='lining': s.poly([(x+1,top+2),(x+4,top+2),(x+2,top+11)],'brick' if m=='navy' else 'must',b+.4)   # 裏地
        elif kd!='knit': s.poly([(x+1,top+2),(x+4,top+1),(x+3,top+8)],m,b+1.0)                                    # えり
        sl=int(L*(.7 if kd!='coat' else .62)); sx=e-4; st=top+drop+1                                               # 袖。肩の先から下がり、袖口で止まる
        s.rect(sx,st,4,sl,m,b+.5); s.rect(sx+3,st,1,sl,m,b+1.1); s.rect(sx-1,st+4,1,sl-4,m,b-1.0); s.rect(sx,st+sl-3,4,3,m,b-.5); s.rect(sx,st+sl-4,4,1,m,b+1.2); s.rect(sx,st+sl,4,1,m,b-1.1)
        if pat=='band':
            for yy in range(top+10,st+sl-5,8): s.rect(sx,yy+2,4,3,'tee',b+.3)
        if pat=='check':
            for yy in range(top+9,st+sl-5,5): s.rect(sx,yy+2,4,1,m,b-.4)
        if (x*7+w)%3==0: s.line([sx+2,st+sl,sx+2,st+sl+3],'metal',.2); s.rect(sx+1,st+sl+4,3,4,'paper',1.0); px(sx+2,st+sl+6,'brick',1)   # 値札
        hx=x+2; s.line([hx,top,hx,78],'metal',1.2); px(hx,75,'metal',1.6); px(hx+1,74,'metal',1.6); px(hx+2,75,'metal',1.0)             # 針金のハンガー
    # ラックの端に、表を向けて掛けた黄色い雨合羽
    cx=191; sh(178,136,28,10,.3)
    s.poly([(184,84),(198,84),(205,90),(204,144),(178,144),(177,90)],'rainco',.5); s.poly([(177,90),(182,87),(182,132),(176,134)],'rainco',.0); s.poly([(205,90),(200,87),(200,132),(206,134)],'rainco',.8)
    s.line([184,84,177,90],'rainco',1.4); s.line([198,84,205,90],'rainco',1.8); s.poly([(186,84),(196,84),(191,94)],'black',.9); s.line([186,84,191,94,196,84],'rainco',1.6)
    s.rect(191,94,1,50,'rainco',-.5)
    for y in (100,111,122,133): s.rect(192,y,2,2,'metal',1.4)
    for x in (181,195): s.rect(x,122,7,1,'rainco',-.5); s.rect(x,123,7,1,'rainco',1.4)
    s.rect(178,143,26,1,'rainco',-.4); s.rect(176,132,6,2,'rainco',-.6); s.rect(200,132,6,2,'rainco',-.2)
    s.line([191,84,191,78],'metal',1.2); px(191,75,'metal',1.6); px(192,74,'metal',1.6); px(193,75,'metal',1.0); s.line([184,85,191,81,198,85],'wood',1.2)
    s.line([200,96,202,104],'metal',.2); s.rect(200,104,5,6,'paper',1.2); s.rect(201,106,3,1,'brick',1.2); s.rect(201,108,2,1,'dark',1)
    s.rect(60,76,152,2,'metal',.8); s.rect(60,76,152,1,'metal',2.0)                                            # 横のパイプ(ハンガーの上に見える)
    for hx in [a[0]+2 for a in xs]+[191]: px(hx,76,'metal',.2); px(hx,77,'metal',1.4)
    # ── 裸電球
    bx,by=BULB; s.line([bx,9,bx,by-10],'black',1.2); s.rect(bx-3,9,7,2,'dark',1.4); s.rect(bx-2,by-10,5,5,'brass',1.0); s.rect(bx-2,by-10,5,1,'brass',2.0)
    s.poly((bx-5,by-6,bx+5,by+6),'lamp',3,True,ell=True); s.poly((bx-3,by-4,bx+3,by+4),'lamp',4,True,ell=True); s.rect(bx-1,by-5,3,2,'lamp',2,True)
    # ── 姿見
    sh(213,178,40,3,.9); sh(247,92,3,82,.45)
    s.rect(218,82,29,92,'wood',.6); s.rect(218,82,29,1,'wood',1.8); s.rect(218,82,1,92,'wood',1.4); s.rect(246,82,1,92,'wood',-.3); s.rect(221,85,23,86,'dark',.4,True)
    s.rect(222,86,21,84,'metal',.3); s.rect(222,86,21,26,'metal',-.5)                                           # 鏡の中: 向かいの暗い壁
    for y in range(112,118): s.rect(222+(y%2)*2,y,21-(y%2)*2,1,'metal',-.5+(y%2)*.8)
    s.rect(222,148,21,22,'floor',.9); s.rect(222,148,21,1,'wood2',.4); s.rect(222,159,21,5,'olive',.8); s.rect(222,164,21,1,'sand',.8)   # 映った床と敷物
    s.rect(225,91,4,5,'lamp',1,True); s.rect(226,92,2,3,'lamp',3,True)                                         # 映った電球
    for i in range(40): s.rect(238-i//3,96+i,2,1,'metal',1.5); px(240-i//3,96+i,'metal',.9)
    for i in range(18): px(242-i//3,106+i,'metal',1.3)
    s.rect(222,86,1,84,'dark',1,True); s.rect(222,86,21,1,'dark',1,True); px(241,168,'dark',1,True); px(240,169,'dark',1,True); px(224,164,'metal',-.6); px(225,166,'metal',-.6); px(223,165,'metal',-.6)   # ふちの曇り
    s.rect(215,174,35,3,'wood',.5); s.rect(215,174,35,1,'wood',1.5); s.rect(215,177,5,3,'wood',-.1); s.rect(245,177,5,3,'wood',-.1)   # 姿見の台と足
    s.rect(236,82,6,2,'scarf',.8); s.poly([(238,84),(243,84),(244,100),(239,104)],'scarf',.6); s.line([238,84,239,103],'scarf',1.5)                                # 角に掛けたスカーフ
    # ── 靴の箱
    sh(250,177,26,3,.8)
    for i,(m,o,w) in enumerate((('sand',0,22),('ash',2,20),('brick',-1,22),('sand',1,21),('olive',0,20))):
        y=169-i*8; x=252+o; s.rect(x,y,w,8,m,.3); s.rect(x-1,y,w+2,3,m,.9); s.rect(x-1,y,w+2,1,m,1.8); s.rect(x+w-6,y+4,4,3,'paper',1.0)
    s.poly([(254,137),(268,137),(268,133),(262,132),(258,128),(254,129)],'tee',.8); s.rect(254,136,15,1,'brick',.9); s.line([258,129,262,132],'brick',1.2); px(256,131,'dark',1)   # 上にスニーカー
    # ── たたんだ服の棚
    sh(276,177,72,3,.8); sh(347,84,3,92,.45); sh(78,58,38,3,.4)
    s.rect(277,72,70,106,'wood',.35); s.rect(277,72,70,1,'wood',1.6); s.rect(277,72,2,106,'wood',1.0); s.rect(280,75,64,100,'wood2',-.45)
    TEES=['tee','brick','olive','must','ash','scarf','navy','burg','sand','rainco']; PANTS=['denim','black','sand','olive','navy','shorts','denim','ash']
    for row in range(4):
        yb=97+row*25; s.rect(277,yb,70,3,'wood',.6); s.rect(277,yb,70,1,'wood',1.6); sh(280,yb+3,64,3,.3) if row<3 else None
        x=281; last=None
        for j in range(3):
            w=18+r.randint(0,3); pants=row>=2; n=r.randint(2,5) if pants else r.randint(3,7); t=4 if pants else 3; y=yb
            if row==1 and j==1: n=1                                                                                # 売れて減った山
            for q in range(n):
                m=(PANTS if pants else TEES)[r.randint(8 if pants else 10)]
                while m==last: m=(PANTS if pants else TEES)[r.randint(8 if pants else 10)]
                last=m; o=r.randint(-1,2); ww=w-r.randint(0,3); bb=.9+r.uniform(-.25,.25); y-=t
                if y<yb-21: break
                s.rect(x+o+1,y,ww-2,t,m,bb); s.rect(x+o,y+1,ww,t-1,m,bb); s.rect(x+o+1,y,ww-2,1,m,bb+1.0); s.rect(x+o,y+t-1,ww,1,m,bb-.8)        # たたんだ1枚: 角が丸く、下に重なりの影
                s.rect(x+o+ww-1,y+1,1,t-1,m,bb-.5); s.rect(x+o,y+1,2,t-2,m,bb+.7)                                                              # 左が折り山(明るい)、右が切り口
                if pants: s.rect(x+o+3,y+1,1,t-2,m,bb-.6); (s.rect(x+o+ww-5,y+1,2,1,'brass',.9) if r.rand()<.5 else None)
            if not pants and n>1: s.rect(x+o+ww//2-2,y,5,1,m,bb-.7); s.rect(x+o+ww//2-1,y,3,1,'dark',1.4)                                       # いちばん上のえりぐり
            x+=w+2
        s.rect(283+row*13%40,yb,7,5,'paper',1.1); s.rect(284+row*13%40,yb+2,4,1,'brick',1.2)                         # 棚板の値札
    s.rect(300,159,20,3,'denim',.3); s.poly([(318,162),(326,162),(328,172),(320,172)],'denim',.6); s.line([318,162,320,172],'denim',-.4)                           # たれたズボンのすそ
    # ── 棚の上の帽子
    s.poly([(284,72),(304,72),(300,69),(288,69)],'knit',.6); s.poly([(289,69),(299,69),(298,60),(294,58),(290,60)],'knit',.9); s.rect(289,66,11,2,'burg',.6); s.line([290,60,294,58,298,60],'knit',1.8); s.rect(284,71,21,1,'knit',1.5)
    s.poly((306,64,325,73),'brick',.7,ell=True); s.rect(309,70,13,2,'brick',.1); s.rect(310,65,10,1,'brick',1.7); s.rect(315,62,1,2,'brick',1.2)
    s.poly([(326,72),(346,72),(343,70),(329,70)],'sand',.9); s.poly([(331,70),(341,70),(340,62),(332,62)],'sand',1.1); s.rect(331,67,10,2,'black',1.0); s.rect(332,62,8,1,'sand',2.0)
    for x in range(327,345,2): px(x,71,'sand',.3)
    # ── レジの奥の壁: 小さな棚、時計、貼り紙、隅の段ボール
    s.rect(358,104,30,2,'wood2',1.0); s.rect(358,104,30,1,'wood2',1.8); s.rect(361,106,2,5,'wood2',.3); s.rect(383,106,2,5,'wood2',.3)
    for i,(m,w) in enumerate((('scarf',22),('burg',20),('sand',23),('navy',19))): s.rect(361+(i*3)%4,101-i*3,w,3,m,.6+(i%2)*.3); s.rect(361+(i*3)%4,101-i*3,w,1,m,1.5)
    s.poly((364,60,382,78),'cream',.7,ell=True); s.poly((366,62,380,76),'paper',1.2,ell=True); s.line([373,69,373,64],'black',0); s.line([373,69,377,71],'black',0)
    s.rect(442,66,26,36,'paper',.7); s.rect(442,66,26,1,'paper',1.5); s.poly((448,71,462,85),'brick',.9,ell=True); s.rect(446,89,18,1,'dark',1.0); s.rect(446,93,12,1,'dark',1.0); s.rect(446,97,15,1,'brick',.8); s.poly([(464,102),(468,102),(468,97)],'paper',-.2)
    s.rect(454,64,3,3,'brass',1.2)
    sh(458,177,22,3,.7); s.rect(459,150,21,28,'sand',.3); s.rect(459,150,21,1,'sand',1.2); s.rect(468,150,2,28,'cream',.4); s.rect(461,128,19,22,'sand',.1); s.rect(461,128,19,1,'sand',1.0); s.rect(465,134,9,5,'paper',.5)
    s.poly([(462,128),(478,128),(476,122),(470,124),(465,121)],'ash',.4); s.line([465,121,470,124,476,122],'ash',1.2)
    # ── レジの上の小さな灯り(傘つき)
    lx=432; s.line([lx,9,lx,52],'black',1.2); s.poly([(lx-9,62),(lx+9,62),(lx+4,53),(lx-4,53)],'olive',.4); s.rect(lx-9,61,19,1,'olive',1.6); s.rect(lx-2,51,5,3,'brass',.8); s.rect(lx-4,62,9,2,'lamp',3,True); s.rect(lx-2,64,5,1,'lamp',2,True)
    # ── レジ台。天板から下が前景
    sh(352,180,108,3,.8)
    x0,y0c,w0,h0=FRONT; s.rect(x0+2,y0c+4,w0-4,h0-5,'wood',.4); s.rect(x0,y0c,w0,4,'wood',1.3); s.rect(x0,y0c,w0,1,'wood',2.4); s.rect(x0,y0c+3,w0,1,'wood',.2); sh(x0+2,y0c+4,w0-4,2,.5)
    for x in range(x0+2,x0+w0-2,14): s.rect(x,y0c+6,1,h0-8,'wood',-.5); s.rect(x+1,y0c+6,1,h0-8,'wood',.9)
    s.rect(x0+2,y0c+h0-5,w0-4,4,'wood2',.2); s.rect(x0+2,y0c+h0-5,w0-4,1,'wood',-.4)
    s.rect(368,157,17,13,'cream',.7); s.rect(368,157,17,1,'cream',1.6); s.rect(371,160,11,1,'brick',1.0); s.rect(371,163,8,1,'dark',1.0); s.rect(371,166,10,1,'dark',1.0); s.rect(375,156,3,2,'tee',1.4)   # 貼り紙
    s.rect(420,158,12,8,'scarf',.5); s.rect(435,161,9,7,'must',.4); s.rect(424,164,10,6,'paper',.5); sh(396,160,20,14,.25)                                         # ステッカー、ひざの当たる所のすれ
    # ラジカセ(台の左)
    s.line([363,130,366,124,384,124,387,130],'metal',.6); s.line([386,132,389,116],'metal',1.4)
    s.rect(360,130,29,16,'metal',.3); s.rect(360,130,29,1,'metal',1.8); s.rect(360,130,29,3,'black',1.2)
    for x in range(363,386,4): s.rect(x,129,2,2,'metal',1.4)
    s.rect(369,135,11,6,'dark',.6); s.rect(371,137,7,2,'vu',1.4,True)
    for cx_ in (364,384): s.poly((cx_-4,134,cx_+4,142),'black',1.0,ell=True); s.poly((cx_-1,137,cx_+1,139),'metal',.6,ell=True)
    s.rect(370,142,9,2,'brass',.6)
    # レジ(台の右)
    s.rect(428,130,26,16,'brick',.5); s.rect(428,130,26,1,'brick',1.8); s.poly([(428,130),(454,130),(450,122),(432,122)],'brick',.2); s.rect(435,124,12,4,'teal',2,True); s.rect(431,137,20,1,'dark',.4)
    for x in range(431,451,4):
        for y in (133,140): s.rect(x,y,2,2,'cream',.9)
    s.rect(454,134,2,6,'metal',1.2); s.rect(455,132,3,3,'black',1.4)
    s.rect(446,143,10,3,'paper',1.0); s.rect(446,143,10,1,'paper',1.8)                                                                                              # 値札の束
    # ── 灯り
    L=np.zeros((H,W)); d=np.hypot(X-bx,(Y-by)*.85); L+=2.9*np.clip(1-d/150,0,1)**1.5
    e=np.hypot((X-(bx+18))/112,(Y-194)/20); L+=(Y>=FL)*np.clip(1-e,0,1)**.8*2.2; L-=(Y>=FL)*np.clip((X-300)/160,0,1)*.35   # 床の光のたまり。右へ行くほど沈む
    k=(Y<FL)&(X>=64)&(X<208); L-=k*np.clip((Y-140)/16,0,1)*.7                                                  # 服の下には届きにくい
    g=np.clip(1-np.abs(X-lx)/(9+(Y-62)*.62),0,1)*np.clip((Y-58)/14,0,1)*np.clip(1-(Y-62)/150,0,1); L+=g*1.5   # レジの上の傘の灯り
    d2=np.hypot(X-lx,(Y-112)*.8); L+=.8*np.clip(1-d2/64,0,1)**1.4
    e=np.hypot((X-(lx-8))/46,(Y-190)/12); L+=(Y>=180)*np.clip(1-e,0,1)*.8
    d3=np.hypot(X-25,(Y-84)*.8); L+=.55*np.clip(1-d3/44,0,1)                                                   # ドアのガラスのあかり
    sk=(Y-FL)*.5; L+=(Y>=FL+2)*((X>12+sk)&(X<38+sk))*np.clip(1-(Y-FL)/34,0,1)*.7
    L-=np.clip((30-Y)/30,0,1)*.7; L-=np.clip((X-452)/28,0,1)*.5*(Y<178)
    L=L*1.3+.8; m=s.bake(L)[:,:FW]
    # ドアの下の床だけ、通りの青を少し混ぜる
    DM=BAY[np.arange(H)[:,None]%4,np.arange(FW)[None]%4]+.47; T=((Y>=FL+2)*((X>12+sk)&(X<38+sk))*np.clip(1-(Y-FL)/30,0,1))[:,:FW]
    k=(T>.35+DM*.6)&(s.m[:,:FW]==START['floor']); m[k]=START['navy']+np.clip((m[k]-1)%5+1,0,4)
    return s,L,m
def front(m):
    x,y,w,h=FRONT; f=np.zeros_like(m); f[y:y+4,x:x+w]=m[y:y+4,x:x+w]; f[y+4:y+h-1,x+2:x+w-2]=m[y+4:y+h-1,x+2:x+w-2]; return f   # 天板と、その下の箱だけ
if __name__=='__main__':
    import sys,json,os
    s,L,m=draw()
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); save(m,O+'/furugi.png'); save(front(m),O+'/furugi_front.png'); json.dump(INFO,open(O+'/furugi.json','w'),separators=(',',':'))
        print(m.shape,int(m.min()),int(m.max()),json.dumps(INFO)); sys.exit()
    D='/private/tmp/claude-503/s/627999617983/scratchpad/ama/furugi'; os.makedirs(D,exist_ok=True); out=sys.argv[1] if len(sys.argv)>1 else D+'/furugi.png'; full=m.copy()
    if len(sys.argv)>2:
        for n,x,y,w,h in THINGS: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
    view(full,3).save(out); view(front(m),3).save(os.path.splitext(out)[0]+'_front.png'); print(out,int(m.min()),int(m.max()))
