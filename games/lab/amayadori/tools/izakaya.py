"""居酒屋の店内(雨の夜)の背景。幅 480×216、床の線 y=172。自宅と同じ作り: 物を部品から段(0〜4)で描き、広い面だけが灯りの場を受ける。
光の物語: カウンターの上の、傘つきの電球ふたつが主役。一枚板と皿と丸椅子の座面に橙の光が落ち、焼き台の炭がフードの裏を赤く拾う。
小上がりの奥には届かず暗い。右上のテレビの青白い光は天井の隅と一升瓶の肩だけを冷たくする。引き戸のすりガラスは通りの青と、外の赤提灯のにじみ。
python izakaya.py save で assets の izakaya.png / izakaya.json、
python izakaya.py 出力.png [枠] で色つき3倍の確認画像(2つ目の引数があれば当たり判定の枠も描く)。カウンターの前面だけの絵は front(m,s) で切り出せる。
道具は izakaya_form.py。izakaya_old.py(描き直す前の版)は、前景の型と品書きの字(乱数の並び)を前と同じにするためだけに読む。"""
from shop import *
from izakaya_form import *
import izakaya_old as OLD
IW=480
KEEPER=315                                           # 店主が立つ所(台の向こう、x=300〜330 は何も置かない)
TOP=142                                              # カウンターの天板の上の線
CX0,CX1=190,424                                      # カウンターの左右
BULBS=((222,62),(362,62))                            # 傘つきの電球。2つ目は切れかけ
TV=(437,25,28,23)                                    # テレビの画面
STOOLS=(214,253,298,340,384)
THINGS=[['z_door',1,44,50,134],['z_table',62,126,126,54],['z_menu',64,29,180,30],['z_board',70,56,42,40],['z_poster',118,64,34,46],['z_fan',156,60,28,46],
        ['z_counter',190,112,234,68],['z_koyomi',303,38,24,32],['z_neko',338,64,18,22],['z_issho',427,62,51,118],['z_tv',431,12,46,44]]
INFO=dict(w=IW,things=THINGS,exit=24,start=60,keeper=KEEPER,flicker=[[TV[0]-1,TV[1]-1,TV[2]+2,TV[3]+2],[BULBS[1][0]-9,BULBS[1][1]-8,19,14]])
TILE=(192,58,8,7)                                    # 調理場のタイル(左上, 幅, 高さ)
def backroom(s):
    """壁・天井・腰板・タイル・床(灯りの場を受ける広い面)"""
    k=Kit(s); r=np.random.RandomState(7)
    s.rect(0,0,W,FL,'wall2',.45)
    s.rect(0,0,W,10,'dark',.6)
    for x0 in range(-204,700,44): s.line([x0,0,x0+(240-x0)*.12,9],'dark',-.5)                                   # 天井板の合わせ目(奥へ集まる)
    s.rect(0,10,W,3,'wood2',.5); s.rect(0,10,W,1,'wood2',-.4); s.rect(0,12,W,1,'wood2',1.5)                        # 回り縁(下の角が灯りを拾う)
    for x in (58,188,300,424): s.rect(x,0,4,10,'wood2',.5); s.rect(x,0,1,10,'wood2',1.5); s.rect(x+3,0,1,10,'wood2',-.5)   # 天井の梁
    s.rect(0,27,W,3,'wood2',.6); s.rect(0,27,W,1,'wood2',1.5); s.rect(0,29,W,1,'wood2',-.4)                        # なげし
    s.line([62,14,150,15,222,14,300,16,362,14,424,15],'black',1.6); s.line([424,15,446,17,478,16],'black',1.6)        # はわせた電気の線と、とめ具
    for x in (100,186,262,330,400): s.rect(x,14,2,3,'paper',-.6)
    for x,y,w,h in ((60,30,3,22),(61,52,2,6),(254,13,2,12),(196,30,2,20),(418,30,3,26),(419,56,1,4),(8,13,2,14),(128,112,3,6)): s.b[y:y+h,x:x+w]-=1   # やにと雨の染み(たれた形)
    for x,y,w in ((96,34,9),(98,35,5),(160,40,12),(164,41,6),(34,100,8),(36,101,4),(210,44,10),(446,66,8)): s.b[y,x:x+w]-=1                     # うすい染みのかたまり
    # 腰板(小上がりと出口の側、右の端): 板は1枚ずつ色がちがう
    for x0,x1 in ((0,190),(424,IW)):
        s.rect(x0,120,x1-x0,FL-120,'wood2',.5)
        for i,x in enumerate(range(x0+5-11,x1,11)):
            d=(0,0,-.35,0,.95,0,0,-.35,0)[(i*5+x0)%9]; s.b[121:FL,max(x0,x+1):min(x1,x+11)]+=d
            if x>=x0: s.rect(x,121,1,FL-121,'wood2',-.5)
        s.rect(x0,118,x1-x0,3,'wood2',.6); s.rect(x0,118,x1-x0,1,'wood2',1.5); s.rect(x0,120,x1-x0,1,'wood2',-.4)
        s.rect(x0,FL-4,x1-x0,4,'wood2',.5); s.rect(x0,FL-4,x1-x0,1,'wood2',1.5)                                  # 巾木
    for x,y,w in ((20,150,3),(21,151,2),(72,140,2),(140,132,3),(141,133,2)): s.b[y,x:x+w]-=1                    # ふし
    # 調理場の壁は古いタイル。1枚ずつ、目地は1段暗い
    tx0,ty0,tw,th=TILE
    DARK=((0,3),(0,8),(3,9),(5,1),(9,7),(10,2),(11,8),(15,0),(16,5),(17,9),(19,3),(20,7),(22,1),(24,8),(25,4),(28,2),(28,9),(6,5),(13,8),(14,8))   # 色の沈んだタイル
    s.rect(192,58,232,FL-58,'cream',-.35)
    for j,ty in enumerate(range(ty0,142,th)):
        for i,tx in enumerate(range(tx0,424,tw)):
            d=-1 if (i,j) in DARK else 0; oil=(i,j) in ((7,3),(8,3),(8,4),(12,3),(12,4),(13,4),(7,5),(13,6),(26,6),(27,6),(27,5),(1,6),(2,7),(1,7))
            s.rect(tx+1,ty+1,tw-1,th-1,'sand' if oil else 'cream',.65+d)
    for tx,ty in ((328,79),(216,107),(408,100)): s.rect(tx+1,ty+1,7,6,'wall2',.6); s.rect(tx+1,ty+1,7,1,'wall2',-.4); s.rect(tx+1,ty+1,1,6,'wall2',-.4)   # はがれた所(下地)
    for x,y in ((305,87),(306,87),(305,88),(232,101),(233,101),(399,73),(400,73),(400,74),(345,94),(346,94)): s.rect(x,y,1,1,'cream',-.35)             # 角の欠け
    for x,y,h in ((298,58,24),(299,58,13),(333,58,16),(246,84,18),(247,84,9),(383,58,10)): s.b[y:y+h,x]-=1                                         # 油だれ
    s.rect(192,56,232,2,'wood2',.6); s.rect(192,56,232,1,'wood2',1.5)                                            # タイルの上の見切り
    for x in (188,422): s.rect(x,13,4,FL-13,'wood2',.75); s.rect(x,13,1,FL-13,'wood2',1.75); s.rect(x+3,13,1,FL-13,'wood2',-.25)                   # 柱
    for y in (70,71,96,130,131): s.rect(189,y,2,1,'wood2',-.25)                                                  # 柱の傷
    # 床: 土間のコンクリート。目地で割った板ごとに色がちがう。ひび、濡れた足あと
    s.rect(0,FL,W,H-FL,'floor',.45); s.rect(0,FL,W,1,'floor',-.6); s.rect(0,FL+1,W,1,'floor',-.1)
    rows=((173,182,30),(183,196,90),(197,216,10))
    for j,(y0,y1,o) in enumerate(rows):
        xs=[0]+list(range(o,IW,120))+[IW]
        for i,(a,b) in enumerate(zip(xs,xs[1:])): s.b[y0:y1,a+1:b]+=(0,-.25,0,0,.0,-.25,0)[(i*3+j*2)%7]
        for x in xs[1:-1]: s.rect(x,y0,1,y1-y0,'floor',-.5)
        if j: s.rect(0,y0-1,W,1,'floor',-.5)
    s.line([150,184,158,189,171,191,176,198],'floor',-.5); s.line([402,200,410,204,422,203],'floor',-.5); s.line([158,189,160,195],'floor',-.5)      # ひび
    for x,y,w in ((330,206,9),(332,207,5),(120,209,10),(124,210,5),(440,198,7),(441,199,4)): s.b[y,x:x+w]-=1                                        # しみ
    for x,y in ((66,186),(75,189),(86,185),(96,188),(108,186)): s.b[y:y+2,x:x+5]-=1; s.b[y,x+6:x+8]-=1                                             # 濡れた足あと(戸口から)
def door(s):
    """通りへ出る引き戸(内側)。かもい、框、すりガラス、たての桟、腰板、引き手、レール。ガラスの向こうは、のれんの影と赤提灯のにじみ"""
    k=Kit(s); s.begin()
    k.r(0,44,52,FL-44,'wood2',1); k.r(0,44,52,5,'wood2',2); k.h(0,44,52,'wood2',3); k.h(2,48,48,'wood2',0)                                            # かもい
    k.v(0,49,FL-49,'wood2',1); k.v(1,49,FL-49,'wood2',0); k.v(50,49,FL-49,'wood2',2); k.v(51,49,FL-49,'wood2',3)                                     # 右の柱は店の灯りを拾う
    k.r(2,49,48,FL-52,'wood',1); k.h(3,49,46,'wood',2); k.h(3,51,46,'wood',0)
    gx,gy,gw,gh=5,52,42,96; s.rect(gx,gy,gw,gh,'night',2,True)
    yy,xx=np.mgrid[gy:gy+gh,gx:gx+gw]; mm=s.m[gy:gy+gh,gx:gx+gw]; v=s.b[gy:gy+gh,gx:gx+gw]; ck=(xx+yy)%2==0
    v[yy<gy+30]=1                                                                                                # 軒の下は暗い
    e=np.hypot((xx-18)/15.,(yy-118)/19.); v[e<1]=3; v[(e>=1)&(e<1.12)&ck]=3                                      # 通りの灯りのにじみ(下のほう)
    e=np.hypot((xx-34)/8.,(yy-136)/10.); v[e<1]=3
    v[(yy>=gy+90)&(v<3)]=1; v[(yy>=gy+84)&(yy<gy+90)&(v==2)&ck]=1                                               # すそは路面の暗さ
    e=np.hypot((xx-46)/15.,(yy-78)/28.)                                                                          # 外の赤提灯(戸の右わき)のにじみ
    for t,mat,l in ((1.0,'rust',1),(.82,'rust',2),(.6,'rust',3),(.36,'lamp',1),(.17,'lamp',2)):
        kk=e<t; mm[kk]=START[mat]; v[kk]=l
    kk=(e>=1.0)&(e<1.1)&ck; mm[kk]=START['rust']; v[kk]=1
    for i in range(5):                                                                                           # のれんの影(裏から。5枚、すそが不ぞろい)
        x=gx+1+i*8; h0=(19,21,20,22,19)[i]; kk=(xx>=x)&(xx<x+7)&(yy<gy+h0); nt=kk&(mm==START['night']); mm[nt]=START['navy']; v[nt]=0; v[kk&~nt]-=1
    kk=(np.abs(np.hypot(xx-25.5,yy-62)-5)<1.0)&(mm==START['navy']); v[kk]=2
    for x,y,l in ((8,84,9),(13,96,13),(19,80,8),(22,112,11),(30,90,12),(35,104,9),(40,124,8),(16,128,9),(44,100,7)):                                # ガラスを伝う雨
        v2=s.b[y:y+l,x]; v2+=1; s.b[y+l,x]+=2
    np.clip(v,0,4,out=v)
    s.rect(gx,gy,gw,2,'black',1,True); s.rect(gx,gy,1,gh,'black',1,True)
    for x in range(gx+5,gx+gw,6): k.v(x,gy,gh,'wood2',1)                                                         # 細い縦の桟
    for y in (gy+24,gy+60): k.h(gx,y,gw,'wood2',1); k.h(gx,y+1,gw,'black',1,True)
    k.r(24,49,4,FL-52,'wood2',2); k.v(24,49,FL-52,'wood2',3); k.v(27,49,FL-52,'black',1); k.v(26,49,FL-52,'wood2',1)                                # 召し合わせ(2枚の戸の重なり)
    k.r(3,148,46,3,'wood',2); k.h(3,148,46,'wood',3); k.h(3,150,46,'wood',1)                                    # 中の桟
    for x0 in (5,30): k.panel(x0,151,19,18,'wood',1); k.v(x0+9,152,16,'wood',0)                                 # 腰板(たて2枚はぎ)
    for x,y,w in ((8,163,5),(9,164,3),(34,160,6),(36,161,3),(40,166,5)): k.h(x,y,w,'wood',0)                    # 雨じみ、靴のあと
    for x0 in (19,29): k.r(x0,104,3,9,'black',1); k.v(x0+1,105,7,'brass',2); k.p(x0+1,105,'brass',3)            # 引き手
    k.r(3,FL-3,46,3,'metal',1); k.h(3,FL-3,46,'metal',2); k.h(8,FL-3,9,'metal',3); k.h(30,FL-3,6,'metal',3); k.h(3,FL-1,46,'black',1)             # 敷居のレール
    # 戸の上の貼り紙(営業の許可)と神棚(暗がり): お宮、さかき、白いかわらけ
    k.box(6,35,40,8,'paper',1); k.h(10,38,10,'dark',1); k.h(23,38,16,'dark',1); k.h(10,40,22,'brick',2); k.p(7,36,'brass',3); k.p(44,36,'brass',3)
    k.r(4,26,44,2,'wood',2); k.h(4,26,44,'wood',3); k.r(7,28,2,4,'wood2',1); k.r(43,28,2,4,'wood2',1); k.p(7,31,'wood2',0); k.p(44,31,'wood2',0)
    k.r(18,17,16,9,'sand',2); k.v(18,17,9,'sand',3); k.v(33,17,9,'sand',1); k.poly([(15,17),(37,17),(33,13),(19,13)],'wood',2); k.line([19,13,33,13],'wood',3); k.h(15,17,23,'wood',1)
    k.r(23,19,6,7,'sand',1); k.v(26,19,7,'brass',2); k.h(21,25,10,'sand',3); k.p(25,22,'brass',3)
    for x in (9,39): k.r(x,22,3,4,'paper',2); k.v(x,22,4,'paper',3); k.poly([(x-2,22),(x+1,14),(x+5,22)],'plant',1); k.line([x-1,21,x+1,15],'plant',2); k.p(x+3,19,'plant',0)
    k.r(14,24,3,2,'paper',3); k.r(35,24,3,2,'paper',3); k.p(16,25,'paper',2); k.p(37,25,'paper',2)
    s.end(0,'door'); s.begin()
    # 戸口の泥よけの敷物(平ら)
    k.poly([(6,176),(46,176),(50,186),(2,186)],'stock',2); k.poly([(9,178),(43,178),(46,184),(6,184)],'burg',1); k.h(10,178,32,'burg',2)
    for x in range(8,46,6): k.h(x,181,3,'stock',3)
    k.h(2,186,49,'stock',1)
    s.end(0,'mat'); s.begin()
    # 傘立て(一斗缶)と濡れた傘
    k.poly([(52,127),(56,126),(58,150),(56,158),(54,158),(52,150)],'navy',1); k.line([52,128,52,149],'navy',2); k.line([52,131,52,137],'navy',3); k.line([55,128,56,154],'navy',0)   # たたんだ紺の傘(ひだ、濡れた光)
    k.h(52,141,7,'navy',2); k.p(56,141,'brass',3); k.line([54,126,54,120],'metal',2); k.line([54,120,53,115,50,115,50,118],'wood',3); k.p(50,118,'wood',2)
    k.poly([(59,133),(63,132),(65,150),(63,158),(61,158),(59,150)],'paper',1); k.line([59,134,59,149],'paper',2); k.line([59,138,59,143],'paper',3); k.line([62,134,63,154],'paper',0)  # ビニール傘
    k.h(59,145,7,'paper',2); k.line([61,132,62,126],'metal',2); k.line([62,126,63,121,66,121],'black',3); k.p(66,122,'black',3)
    k.box(52,156,12,22,'metal',1); k.h(52,156,12,'metal',3); k.h(52,163,12,'metal',0); k.h(52,164,11,'metal',2); k.h(52,171,12,'metal',0); k.h(52,172,11,'metal',2)
    k.r(55,166,6,4,'brick',1); k.h(55,166,6,'brick',2); k.r(58,174,4,3,'rust',1); k.p(53,176,'rust',2); k.p(62,160,'rust',1)
    s.end(0,'kasa')
def koagari(s):
    """小上がり。畳、ちゃぶ台、座布団、ついたて。壁に黒板、ビールのポスター、扇風機。電球の光は届かず、暗い"""
    k=Kit(s); s.begin()
    # 壁の黒板(本日のおすすめ): 木のわく、チョークの行、消しあと、受けのチョーク、つりひも
    k.line([76,64,91,57,106,64],'metal',1); k.p(91,57,'brass',3)
    k.box(70,64,42,30,'wood',2); k.r(72,66,38,26,'black',2); k.h(72,66,38,'black',0); k.v(72,66,26,'black',0)
    for i,(y,w) in enumerate(((69,18),(73,28),(77,22),(81,30),(85,16))):
        k.h(75,y,w,'paper',3 if i==0 else 2)
        if i: k.h(77+w,y,4,'brick',3)
    k.r(98,69,8,2,'rainco',2); k.r(74,88,20,2,'black',3); k.h(78,89,9,'black',4)
    k.h(71,93,40,'wood',3); k.r(84,92,8,1,'paper',4); k.r(96,92,3,1,'brick',3)
    s.end(-1,'board'); s.begin()
    # ビールのポスター(日に焼けて、角がめくれている。銘柄は無い)
    k.r(118,64,34,46,'cream',2); k.v(118,64,46,'cream',3); k.h(118,64,34,'cream',3); k.v(151,65,45,'cream',1); k.r(119,97,32,12,'cream',1)
    k.ell((122,68,148,94),'brick',2)
    kk=E((122,68,148,94))&~E((124,70,150,96)); s.b[kk]+=1                                                        # 赤い丸の左上の明るみ
    k.r(129,75,12,19,'must',2); k.r(129,75,2,19,'must',3); k.r(139,75,2,19,'must',1); k.h(129,93,12,'must',1)      # ジョッキ
    k.r(128,71,14,5,'paper',3); k.h(129,70,11,'paper',4); k.r(131,76,2,4,'paper',3); k.h(128,75,14,'paper',2); k.p(141,72,'paper',2)   # 泡
    k.r(141,79,4,2,'paper',2); k.r(144,79,2,11,'paper',2); k.r(141,88,4,2,'paper',2); k.v(145,80,9,'paper',1)    # 取っ手
    for x,y in ((133,82),(136,86),(132,89),(137,79)): k.p(x,y,'must',3)
    k.r(122,98,26,3,'navy',2); k.h(124,104,14,'dark',1); k.h(140,104,6,'brick',2); k.h(124,106,20,'dark',1)
    k.h(119,96,32,'cream',1); k.v(134,64,6,'cream',1); k.v(134,100,10,'cream',0)                                 # 折り目
    for x,y in ((119,65),(149,65)): k.r(x,y,2,2,'rainco',2)
    s.end(-1,'poster')
    s.poly([(146,110),(152,110),(152,103)],'wall2',.45); s.flat[P([(146,110),(152,110),(152,103)])]=False        # めくれた角(壁が見える)
    s.begin(); k.line([146,109,151,103],'cream',3); k.line([147,109,151,104],'cream',1); s.end(-1)
    s.begin()
    # 壁かけの扇風機(冬は止まったまま): 取りつけの台、首、モーター、ガード、羽根3枚、ひも
    cx,cy=170,74
    k.box(167,88,7,9,'stock',3); k.box(164,95,13,3,'stock',2); k.r(169,84,3,5,'metal',2); k.v(169,84,5,'metal',3)
    k.ell((cx-13,cy-13,cx+13,cy+13),'metal',2); k.ell((cx-11,cy-11,cx+11,cy+11),'dark',2)
    for a in range(3):
        t=.5+a*2.094; Pb=[(cx,cy),(cx+np.cos(t-.5)*10,cy+np.sin(t-.5)*10),(cx+np.cos(t+.35)*10,cy+np.sin(t+.35)*10)]
        k.poly(Pb,'scarf',1); k.line([cx,cy,Pb[1][0],Pb[1][1]],'scarf',2)
    for a in range(8): t=a*.7854+.39; k.line([cx+np.cos(t)*4,cy+np.sin(t)*4,cx+np.cos(t)*12,cy+np.sin(t)*12],'metal',1)
    d=np.hypot(X-cx,Y-cy); kk=np.abs(d-12.3)<.8; s.m[kk]=START['metal']; s.b[kk]=np.where((X-cx)+(Y-cy)<-6,3.25,np.where((X-cx)+(Y-cy)>8,1.25,2.25))[kk]
    k.ell((cx-3,cy-3,cx+3,cy+3),'metal',2); k.r(cx-2,cy-2,2,2,'metal',4); k.p(cx+2,cy+2,'metal',1)
    k.line([172,97,172,104],'paper',2); k.p(172,105,'brass',3)
    s.end(0,'fan'); s.begin()
    # ハンガーに客の上着(置き忘れ)
    k.r(66,100,22,2,'wood2',2); k.h(66,100,22,'wood2',3)
    for x in (70,77,84): k.v(x,102,3,'brass',2)
    k.poly([(73,104),(82,104),(86,109),(86,138),(70,138),(69,109)],'sand',2); k.poly([(73,104),(76,104),(72,138),(70,138),(69,109)],'sand',3)
    k.poly([(83,106),(86,109),(86,138),(83,138)],'sand',1); k.v(77,110,28,'sand',1); k.h(70,137,16,'sand',1)
    k.poly([(75,104),(80,104),(77,111)],'dark',1); k.line([75,104,77,111],'sand',3); k.line([80,104,78,110],'sand',1)
    k.h(70,122,16,'sand',1); k.h(71,123,5,'sand',1); k.p(78,116,'brass',2); k.p(78,124,'brass',2); k.p(78,131,'brass',2)
    k.line([72,112,71,134],'sand',2); k.line([80,113,82,136],'sand',1)
    s.end(-1,'coat'); s.begin()
    # 小上がりの台: 畳(へり、すれ)、上がりかまち、前の板
    k.poly([(66,152),(182,152),(186,163),(62,163)],'olive',1); k.h(66,152,116,'olive',0); k.h(65,153,118,'olive',0)
    k.poly([(150,154),(182,154),(185,162),(144,162)],'olive',2)                                                   # 電球の光のはしが届く所
    for x,y,w in ((72,156,9),(88,158,12),(74,160,7),(104,159,6),(158,156,8),(166,159,9),(150,160,6)): k.h(x,y,w,'olive',0 if x<140 else 1)   # 目のかげ
    k.r(126,160,26,1,'olive',2); k.h(130,159,14,'olive',2)                                                        # すれた所
    k.line([123,152,124,163],'black',2,2); k.h(62,162,126,'black',2)                                              # 畳のへり
    k.r(62,163,126,4,'wood',2); k.h(62,163,126,'wood',3); k.h(62,166,126,'wood',1)
    for x,w in ((80,9),(131,6),(150,12)): k.h(x,163,w,'wood',1)                                                  # かまちの角の欠け
    for x,w in ((96,18),(140,22)): k.h(x,164,w,'wood',3)
    k.r(62,167,126,11,'wood2',1)
    for x in range(70,188,17): k.v(x,167,11,'wood2',0); k.v(x+1,167,11,'wood2',2)
    k.h(62,167,126,'wood2',0); k.h(62,177,126,'wood2',0)
    for x,y,w in ((84,172,6),(86,173,3),(112,170,5),(160,173,7),(162,174,4)): k.h(x,y,w,'wood2',0)
    # 脱いだ靴とつっかけ
    for x in (96,106): k.r(x,176,8,3,'black',2); k.h(x,175,4,'black',3); k.h(x+4,176,4,'black',3); k.p(x+7,177,'black',4); k.h(x,178,8,'black',1)
    for x in (160,170): k.r(x,177,7,2,'sand',2); k.h(x,177,7,'sand',3); k.r(x+1,176,3,1,'burg',2)
    s.end(0,'koagari'); s.begin()
    # 座布団(上の面、厚み、まんなかのとじ糸)
    for x,m in ((68,'burg'),(155,'navy')):
        k.poly([(x+2,148),(x+22,148),(x+25,154),(x-1,154)],m,2); k.h(x+2,148,20,m,3); k.poly([(x+16,149),(x+22,149),(x+24,153),(x+19,153)],m,1)
        k.r(x-1,154,27,2,m,1); k.h(x-1,155,27,m,0); k.p(x+12,151,'sand',2); k.h(x+10,151,2,m,1); k.h(x,156,27,'olive',0)
    k.poly([(158,144),(176,144),(178,148),(156,148)],'burg',2); k.h(158,144,18,'burg',3); k.h(156,147,22,'burg',1)   # 重ねた2枚目
    # ちゃぶ台と、片づけ前の卓
    k.r(99,156,54,2,'olive',0); k.h(103,158,46,'olive',0)                                                        # 卓の影
    k.r(106,146,2,8,'wood',0); k.r(142,146,2,8,'wood',0)
    for x in (100,148): k.r(x,146,3,12,'wood',1); k.v(x,146,12,'wood',2)
    k.r(102,147,46,2,'wood',0)
    k.r(96,142,58,4,'wood',2); k.h(96,142,58,'wood',3); k.h(126,142,28,'wood',4); k.h(96,145,58,'wood',1); k.v(153,143,3,'wood',1)
    k.small(104,142,'wood',1,fill=.3); k.small(109,142,'wood',1,lab='paper')
    k.glass(116,142,6,4,'must',True); k.glass(121,142,6,4)
    k.plate(127,142,10,'brick'); k.plate(139,142,9,'plant'); k.line([129,139,136,137],'sand',3)
    k.r(146,137,3,5,'black',2); k.h(146,136,3,'brick',2); k.p(146,138,'black',4)
    s.end(0,'table'); s.begin()
    # ついたて(板の小口が見える): 柱、横ざん
    k.r(184,108,5,56,'wood2',2); k.h(184,108,5,'wood2',3); k.v(184,108,56,'wood2',3); k.v(188,109,55,'wood2',1)
    for y in range(114,160,9): k.h(185,y,4,'wood2',1); k.h(185,y+1,3,'wood2',3)
    s.end(0,'tsuitate')
def menu(s,r):
    """なげしに並ぶ品書きの短冊。やにで黄ばみ、長さも傾きもばらばら(字の並びは前と同じ)"""
    k=Kit(s); x=66; i=0; s.begin()
    while x<240:
        if i in(9,22): x+=6; i+=1; continue                                                                        # 抜けた所(画びょうだけ残る)
        h0=20+r.randint(0,8); m=('cream','paper','cream','sand')[r.randint(4)] if i%7!=3 else 'rainco'; b=.35+r.uniform(-.2,.25)-(m=='rainco')*.6; dx=1 if i in(5,17,26) else 0
        l=(2 if x>=150 else 1)+(1 if (b>.5 and x>=186) else 0)-(1 if m=='rainco' and x>=150 else 0)+(m=='rainco')*(x<150)*0
        k.poly([(x,30),(x+5,30),(x+5+dx,30+h0),(x+dx,30+h0)],m,l); k.h(x,30,5,m,l-1 if l>1 else l); k.h(x+dx,29+h0,5,m,l-1); k.v(x+4,31,h0-2,m,l-1)
        if i%3==0: k.p(x+dx,29+h0,m,l+1); k.p(x+dx,28+h0,m,l+1)                                                    # めくれたすそ
        y=33; n=0
        while y<30+h0-8:
            ln=r.randint(2,5); o=x+(n%2)*(dx>0); g=r.rand(ln,3)<.62; g[r.randint(ln),r.randint(3)]=True                 # 筆の字のかたまり(読めない)
            for j in range(ln):
                for q in range(3):
                    if g[j,q]: k.p(o+1+q,y+j,'dark',1 if l>1 else 0)
            y+=ln+1; n+=1
        k.h(x+1,26+h0,3,'brick',2); k.v(x+2,24+h0,2,'brick',2)                                                    # 値段は朱
        k.p(x+2,30,'brass',3)
        if i==13: k.ell((x-1,36,x+6,43),'brick',2); k.r(x+1,38,3,3,'paper',3)                                      # 「売り切れ」の丸
        x+=6; i+=1
    k.p(68+9*6-4,30,'brass',3); k.p(68+22*6-4,30,'brass',3)
    s.end(0,'menu')
def kitchen(s):
    """カウンターの向こうの調理場。瓶の棚、おでん鍋、焼き台とフード、寸胴、奥へののれん。x=300〜330 は空ける"""
    k=Kit(s)
    # 作業台: ステンレスの天板、引き出し(鏡板と引き手)
    s.begin()
    k.r(194,128,190,14,'wood2',1); k.r(194,126,190,2,'metal',2); k.h(194,126,190,'metal',3); k.h(206,126,26,'metal',4); k.h(340,126,18,'metal',4); k.h(194,128,190,'wood2',0)
    for x in list(range(206,290,28))+[337]:
        w=22 if x<337 else 40; k.box(x,131,w,8,'wood2',2); k.h(x+w//2-2,134,4,'brass',2); k.h(x+w//2-2,135,4,'black',1)
    s.end(0,'work'); s.begin()
    # 色紙2枚(日に焼けたサイン。読めない)。金のふち
    for x,y,dx in ((335,33,1),(372,35,-1)):
        k.poly([(x,y),(x+15,y+dx),(x+15,y+15+dx),(x,y+15)],'cream',2); k.line([x,y,x+15,y+dx],'must',2); k.line([x,y+15,x+15,y+15+dx],'must',1); k.v(x,y,16,'must',2); k.v(x+15,y+dx,16,'must',1)
        k.r(x+9,y+3,2,4,'dark',1); k.p(x+8,y+5,'dark',1); k.v(x+9,y+8,3,'dark',1); k.p(x+10,y+9,'dark',1); k.v(x+5,y+5,5,'dark',1); k.p(x+4,y+7,'dark',1); k.p(x+6,y+9,'dark',1); k.r(x+3,y+11,2,2,'brick',2)
    s.end(0,'shikishi'); s.begin()
    # 瓶の棚(上: 酒としょうちゅう、下: とっくりとおちょこ)。板の上の面と小口、受け金
    for y in (90,107): k.h(196,y,50,'wood',3); k.h(196,y+1,50,'wood',1); k.p(196,y,'wood',4); k.p(245,y+1,'wood',0)
    for x in (197,243): k.poly([(x,92),(x+2,92),(x,97)] if x<220 else [(x+1,92),(x-1,92),(x+1,97)],'metal',2)
    for i,(m,lab,cap,h0,fl) in enumerate((('plant','paper','brick',20,1),('wood','cream','black',18,.45),('night','paper','brass',20,1),('plant','sand','brick',19,.7),('rust','cream','black',17,1),('teal','paper','brass',20,.35))):
        k.bottle(199+i*7+(i>2),90,m,2 if m in('plant','night','teal') else 1,lab,cap,6,h0,fl,'brick' if i%2 else 'navy',ll=3)
    for x in (199,205,211): k.tokkuri(x,107,'paper' if x!=205 else 'sand',3 if x!=205 else 2)
    for i,x in enumerate(range(219,243,4)):
        k.choko(x,107,l=3 if i%3 else 2)
        if i%2==0: k.choko(x,104,l=3)
    s.end(0,'bshelf'); s.begin()
    # おでん鍋(四角い銅の鍋、仕切り、木のふた半分、鍋に貼った札)
    k.box(200,115,40,11,'brass',2); k.h(200,115,40,'brass',4); k.h(201,116,38,'brass',3); k.r(202,124,36,2,'brass',1); k.v(220,117,7,'brass',1); k.v(221,117,7,'brass',3)
    for x in (203,237): k.p(x,118,'brass',4); k.p(x,122,'brass',1)                                              # 鋲
    k.r(202,113,18,2,'sand',2); k.h(202,113,18,'sand',3); k.v(207,113,2,'sand',1); k.v(213,113,2,'sand',1); k.r(209,111,4,2,'wood',2); k.h(209,111,4,'wood',3)   # 木のふた(3枚はぎ)
    k.r(221,113,18,2,'must',2); k.h(221,114,18,'must',1); k.v(229,113,2,'brass',3)
    for x,m_ in ((222,'paper'),(226,'sand'),(231,'cream'),(235,'brick')): k.r(x,112,3,2,m_,3); k.h(x,113,3,m_,2)   # 大根、ちくわ、玉子、たこ
    k.line([224,112,223,106],'sand',3); k.line([233,112,235,107],'sand',3)                                        # 串
    k.r(205,118,10,5,'paper',3); k.h(207,120,6,'dark',1); k.h(205,122,10,'paper',2); k.v(214,119,4,'paper',2)
    s.end(0,'oden'); s.begin()
    # 焼き台とフード: ダクト(つなぎ目、鋲)、フードの3面、ふちの折り返し、すすの垂れ
    k.r(264,13,14,54,'metal',2); k.r(264,13,2,54,'metal',3); k.r(275,13,3,54,'metal',1)
    for y in (24,44): k.h(264,y,14,'metal',1); k.h(264,y+1,11,'metal',3); k.p(266,y-2,'metal',1); k.p(273,y-2,'metal',0)
    k.r(266,58,7,1,'metal',1); k.r(267,50,1,7,'metal',1)                                                         # へこみ
    k.poly([(246,80),(298,80),(288,66),(256,66)],'metal',2); k.poly([(246,80),(256,66),(261,66),(254,80)],'metal',3); k.poly([(289,80),(283,66),(288,66),(298,80)],'metal',1)
    k.line([256,66,288,66],'metal',3); k.h(262,67,22,'metal',1)
    for x in (262,271,280): k.line([x,79,x+(271-x)//4,68],'metal',1)                                             # 板のはぎ目
    k.r(246,80,52,3,'metal',2); k.h(246,80,52,'metal',4); k.h(246,82,52,'metal',1); k.h(246,80,8,'metal',3); k.r(290,80,8,2,'metal',2)
    for x,h0 in ((249,5),(258,3),(281,6),(292,4)): k.v(x,83,h0,'black',1)                                         # すすの垂れ
    k.r(268,72,8,4,'metal',1); k.h(268,72,8,'metal',0); k.h(269,74,6,'metal',0)                                   # 油よけのすき間
    s.end(0,'hood'); s.begin()
    k.box(250,119,44,7,'metal',2); k.h(250,119,44,'metal',3); k.r(250,124,44,2,'metal',1)
    for x in range(254,292,5): k.r(x,122,2,2,'black',1); k.p(x,121,'rust',2)                                     # 空気穴(中の火がのぞく)
    for x in range(252,292,1): s.rect(x,118,1,1,'rust',3,True)
    for x,w in ((253,3),(258,2),(262,4),(269,2),(273,3),(279,4),(285,2),(289,2)): s.rect(x,118,w,1,'lamp',2,True); s.rect(x,118,1,1,'lamp',3,True)   # 炭(おきの塊)
    for j,x in enumerate((253,266,279)):                                                                         # 串焼き(ねぎま)。横に寝かせて3本
        y=116-(j==1); k.h(x,y,12,'sand',3)
        for i in range(3): m_=('brass','plant','brass')[i] if j!=1 else 'brick'; k.r(x+1+i*3,y-1,2,2,m_,2); k.p(x+1+i*3,y-1,m_,3); k.p(x+2+i*3,y,'black',2)
    k.r(288,112,6,7,'paper',2); k.h(288,112,6,'paper',3); k.v(293,113,6,'paper',1); k.h(288,115,6,'navy',2); k.v(289,108,5,'wood',3); k.v(291,107,6,'wood',2); k.p(291,107,'black',2)   # たれの壺とはけ
    k.r(246,110,3,16,'sand',2); k.v(246,110,16,'sand',3); k.h(245,109,5,'brick',2); k.v(248,111,14,'sand',1)       # うちわ
    s.end(0,'grill'); s.begin()
    # 店主の立つ所の壁には日めくりだけ(頭より上)。台紙、とじ金、紙のたば、めくれた角
    k.r(303,38,24,5,'brick',2); k.h(303,38,24,'brick',3); k.h(303,42,24,'brick',1); k.p(315,37,'brass',3)
    k.r(304,43,22,26,'paper',3); k.v(325,44,25,'paper',2); k.h(304,67,22,'paper',2); k.h(304,68,22,'paper',1); k.v(304,43,26,'paper',3)
    k.r(311,47,8,2,'dark',1); k.r(312,49,2,10,'dark',1); k.r(316,49,2,10,'dark',1); k.h(311,53,8,'dark',1); k.r(311,58,8,2,'dark',1)                     # 大きな日付(読めない)
    k.h(307,63,6,'brick',2); k.h(315,63,9,'dark',1); k.h(307,65,14,'dark',1); k.poly([(321,69),(326,69),(326,64)],'paper',1); k.line([321,68,325,64],'paper',4)
    s.end(0,'koyomi'); s.begin()
    # 寸胴とコンロ: ふた、つまみ、取っ手、胴の丸み、底の焦げ、五徳、青い火
    k.r(338,122,30,4,'black',2); k.h(338,122,30,'metal',2); k.h(338,125,30,'black',1); k.r(342,123,3,2,'cream',1); k.r(360,123,3,2,'cream',1)
    for x in (343,349,355,361): s.rect(x,121,1,1,'teal',3,True); s.rect(x+1,120,1,1,'denim',3,True); s.rect(x+1,121,1,1,'teal',4,True)
    k.r(341,103,24,18,'metal',2); k.r(341,103,3,18,'metal',3); k.v(343,105,13,'metal',4); k.r(357,103,5,18,'metal',1); k.r(362,103,3,18,'metal',0)
    k.h(341,103,24,'metal',3); k.r(341,117,24,4,'black',2); k.h(341,116,24,'metal',1); k.h(341,116,6,'metal',2)
    k.r(338,107,3,2,'metal',3); k.r(365,107,3,2,'metal',1); k.r(340,100,26,3,'metal',2); k.h(340,100,26,'metal',4); k.h(340,102,26,'metal',1); k.h(358,100,8,'metal',3); k.r(351,98,4,2,'black',2); k.p(351,98,'black',4)
    k.line([360,100,372,92],'metal',2); k.p(372,91,'metal',3); k.p(371,92,'metal',3)                             # おたま
    for i in range(5): k.h(371,124-i*2,11,'paper',3); k.h(372,125-i*2,9,'paper',1); k.p(381,124-i*2,'paper',2)    # 重ねた皿
    s.end(0,'pot'); s.begin()
    # 招き猫とどんぶりの棚
    k.h(334,86,46,'wood',3); k.h(334,87,46,'wood',1); k.poly([(337,88),(339,88),(337,93)],'metal',2); k.poly([(376,88),(374,88),(376,93)],'metal',2)
    nx=340; k.r(nx+1,74,11,12,'paper',3); k.r(nx+2,68,9,7,'paper',3); k.r(nx+2,66,2,3,'paper',3); k.r(nx+9,66,2,3,'paper',3); k.p(nx+2,67,'brick',2); k.p(nx+10,67,'brick',2)
    k.v(nx+2,68,6,'paper',4); k.v(nx+1,75,10,'paper',4); k.r(nx+9,76,3,10,'paper',2); k.h(nx+2,85,10,'paper',2); k.v(nx+10,69,5,'paper',2)
    k.p(nx+4,71,'black',1); k.p(nx+8,71,'black',1); k.p(nx+6,72,'brick',2); k.h(nx+3,75,7,'brick',2); k.p(nx+6,76,'brass',4)
    k.r(nx+11,66,3,9,'paper',3); k.r(nx+11,65,4,3,'paper',4); k.p(nx+13,69,'paper',2); k.v(nx+13,70,5,'paper',2)   # 上げた手
    k.r(nx+4,79,5,6,'brass',3); k.r(nx+5,80,3,4,'brass',4); k.p(nx+6,82,'dark',1); k.v(nx+8,80,5,'brass',2); k.h(nx,85,14,'brick',1); k.h(nx,85,6,'brick',2)   # 小判、座布団
    for j,x in enumerate((358,367)):
        for i in range(3-j): m_='navy' if j==0 else 'paper'; k.r(x+1,83-i*3,7,3,m_,2); k.h(x,83-i*3,9,'paper',3); k.p(x+7,84-i*3,m_,1); k.p(x+7,85-i*3,m_,1); k.p(x+1,85-i*3,m_,1)
    s.end(0,'neko'); s.begin()
    # 奥へののれん: わく、奥の暗がり(棚、プロパン、ビールケース)、のれん3枚(ひだ、紋)
    k.r(386,60,34,82,'wood2',2); k.v(386,60,82,'wood2',3); k.v(419,60,82,'wood2',1); k.r(388,62,30,80,'black',1)
    k.r(388,118,30,1,'black',2); k.r(404,96,12,22,'black',2); k.h(404,96,12,'black',3)
    for x,h0,m_ in ((405,7,'plant'),(409,9,'wood'),(413,6,'paper')): k.r(x,96-h0,3,h0,m_,0); k.v(x,96-h0,h0,m_,1)
    k.r(391,104,9,14,'metal',0); k.v(391,104,14,'metal',1); k.r(393,101,5,3,'metal',0); k.h(392,109,7,'brick',0)                                     # プロパンの頭
    k.r(402,122,14,12,'rainco',0); k.h(402,122,14,'rainco',1); k.h(404,125,10,'black',1); k.h(404,129,10,'black',1); k.v(402,123,11,'rainco',1)      # ビールケース
    k.r(386,62,34,2,'wood',3); k.h(386,63,34,'wood',1)
    for i in range(3):
        x=388+i*10; h0=(30,33,31)[i]; k.r(x,64,10,h0,'burg',2); k.r(x,64,2,h0,'burg',3); k.r(x+6,66,2,h0-2,'burg',1); k.v(x+9,64,h0,'burg',0)
        k.h(x,64,10,'burg',1); k.h(x,63+h0,10,'burg',1); k.p(x+3,62+h0,'burg',3)
    kk=(np.abs(np.hypot(X-403,Y-79)-6)<1.1)&(s.m==START['burg']); s.m[kk]=START['sand']; s.b[kk]=np.where(X[kk]<403,3.25,2.25)
    k.r(402,78,3,3,'sand',3)
    s.end(0,'noren')
def lamps(s):
    """傘つきの電球: 引っかけ、コード、真ちゅうの口金、ほうろうの傘(3面、白いふち、欠けた所のさび)、電球"""
    k=Kit(s); s.begin()
    for i,(bx,by) in enumerate(BULBS):
        k.line([bx,10,bx,by-10],'black',2); k.r(bx-3,10,7,2,'dark',3); k.h(bx-3,11,7,'dark',1)
        k.r(bx-2,by-11,5,4,'brass',2); k.v(bx-2,by-11,4,'brass',3); k.v(bx+2,by-11,4,'brass',1); k.h(bx-2,by-9,5,'brass',1)
        k.poly([(bx-9,by),(bx+9,by),(bx+4,by-8),(bx-4,by-8)],'plant',1); k.poly([(bx-9,by),(bx-4,by-8),(bx-1,by-8),(bx-4,by)],'plant',2); k.poly([(bx+5,by),(bx+2,by-8),(bx+4,by-8),(bx+9,by)],'plant',0)
        k.h(bx-4,by-8,9,'plant',3); k.h(bx-9,by-1,19,'paper',3 if i==0 else 2); k.h(bx-5,by-1,11,'paper',4 if i==0 else 3)                           # 白いふち(内がわの照り返し)
        k.p(bx+5,by-4,'rust',2); k.p(bx-6,by-2,'rust',2); k.p(bx-7,by-2,'rust',1); k.p(bx-3,by-6,'paper',3); k.p(bx-4,by-5,'paper',3)                # 欠けた所のさび、ほうろうのつや
        s.poly((bx-4,by-1,bx+4,by+6),'lamp',1 if i==0 else 0,True,ell=True); s.rect(bx-9,by-1,19,1,'paper',3 if i==0 else 2,True); s.rect(bx-5,by-1,11,1,'paper',4 if i==0 else 3,True)   # 電球のまわりのにじみ
        s.poly((bx-3,by-1,bx+3,by+5),'lamp',3 if i==0 else 2,True,ell=True); s.rect(bx-1,by+1,3,3,'lamp',4 if i==0 else 3,True)
    s.end(0,'lamps')
def shelf_r(s):
    """右の端: 一升瓶の棚と、その上の古いテレビ"""
    k=Kit(s); r=np.random.RandomState(3); s.begin()
    k.r(427,84,53,94,'wood',1); k.h(427,84,53,'wood',3); k.r(427,85,2,93,'wood',2); k.v(427,85,93,'wood',3); k.r(430,87,50,89,'wood2',0)
    mats=[('plant','paper','brick'),('wood','cream','black'),('night','paper','brass'),('plant','cream','brick'),('rust','paper','black'),('wood','sand','brass'),('night','cream','brick')]
    s.end(0,'issho0')
    for row,yb in enumerate((113,144,175)):
        s.begin(); k.h(427,yb,53,'wood',3); k.r(427,yb+1,53,2,'wood',1); k.h(429,yb+2,51,'wood',0)
        x=431; i=row*3
        while x<474:
            m,lab,cap=mats[i%7]; h0=24-r.randint(0,3)
            if row==1 and x>450 and x<460: x+=9; i+=1; continue                                                    # 1本抜けている
            if row==2 and x>458:                                                                                   # 段ボール(ふたの合わせ目、荷札)
                k.box(x,yb-17,16,17,'sand',2); k.v(x+7,yb-17,17,'sand',1); k.v(x+8,yb-17,17,'cream',2); k.r(x+2,yb-11,4,3,'brick',2); k.h(x+10,yb-6,4,'sand',1); break
            k.bottle(x,yb,m,1,lab,cap,7,h0,1,'brick' if i%2 else 'navy',ll=2)
            if row==0: k.h(x+1,yb-h0+h0//3,3,'denim',3); k.v(x+2,yb-h0+2,h0//3-2,'denim',2); k.p(x+2,yb-h0,'denim',3)   # テレビの青が肩と首を拾う
            x+=8+(i%3==0); i+=1
        s.end((0,0,-1)[row],'issho%d'%(row+1))
    s.begin()
    k.r(433,116,8,5,'paper',2); k.h(433,116,8,'paper',3); k.h(434,118,5,'brick',2); k.r(452,147,8,5,'paper',2); k.h(452,147,8,'paper',3); k.h(453,149,5,'brick',2)   # 棚板の値札
    s.end(0,'issho'); s.begin()
    k.h(430,84,50,'denim',2)                                                                                    # 棚の上の面にテレビの青
    # 棚の上: だるま、マッチの大箱、重ねた灰皿
    k.ell((432,71,445,85),'brick',2); kk=E((432,71,445,85))&~E((434,73,447,87)); s.b[kk]+=1; kk=E((432,71,445,85))&~E((430,69,443,83)); s.b[kk]-=1
    k.r(434,82,9,2,'brick',1); k.r(435,74,7,5,'paper',3); k.h(435,78,7,'paper',2); k.p(436,76,'black',1); k.p(439,76,'paper',4); k.h(438,80,3,'brass',3)
    k.box(449,77,13,7,'rainco',1); k.r(451,79,5,3,'brick',2); k.v(458,78,5,'black',2)
    for i in range(3): k.h(465,81-i*2,10,'metal',2); k.h(466,82-i*2,8,'metal',1); k.p(465,81-i*2,'metal',3)
    # テレビの棚と受け金
    k.h(430,53,48,'wood',3); k.h(430,54,48,'wood',1); k.line([433,55,433,62],'metal',2); k.line([434,61,440,55],'metal',1); k.line([475,55,475,62],'metal',1); k.line([474,61,468,55],'metal',1)
    # テレビ(高い棚の上のブラウン管): 箱、画面のわく、つまみ2つ、スピーカーのみぞ、室内アンテナ、電源の線
    x,y,w,h=TV
    k.r(433,20,44,33,'stock',2); k.h(433,20,44,'stock',3); k.v(433,21,32,'stock',3); k.v(476,21,32,'stock',1); k.r(433,51,44,2,'stock',1); k.r(436,52,4,1,'black',1); k.r(470,52,4,1,'black',1)
    k.r(x-2,y-2,w+4,h+4,'black',1); k.h(x-2,y+h+1,w+4,'black',3); k.v(x+w+1,y-1,h+2,'black',3)                    # 画面のへこみ(下と右が光)
    s.rect(x,y,w,h,'night',2,True)
    yy,xx=np.mgrid[y:y+h,x:x+w]; mm=s.m[y:y+h,x:x+w]; v=s.b[y:y+h,x:x+w]
    land=((np.hypot((xx-x-17)/7.,(yy-y-10)/5.)<1)|(np.hypot((xx-x-21)/4.,(yy-y-6)/4.)<1)|(np.hypot((xx-x-10)/5.,(yy-y-14)/3.)<1)|(np.hypot((xx-x-5)/2.5,(yy-y-17)/2.)<1))   # でたらめな島(実在の地図ではない)
    mm[land]=START['teal']; v[land]=2
    for cx_,cy_,rr in ((x+4,y+6,5),(x+4,y+6,9),(x+4,y+6,14),(x+26,y+18,6),(x+26,y+18,11)):                           # 等圧線
        kk=np.abs(np.hypot(xx-cx_,(yy-cy_)*1.2)-rr)<.6; mm[kk]=START['paper']; v[kk]=3
    v[(yy%2==0)]-=1; s.rect(x,y+h-4,w,3,'night',1,True); s.rect(x+2,y+h-3,10,1,'paper',4,True); s.rect(x+14,y+h-3,7,1,'paper',3,True); s.rect(x+23,y+h-3,3,1,'rust',3,True)
    s.rect(x+3,y+5,3,3,'neon',3,True); s.rect(x+25,y+17,2,3,'denim',4,True)
    for cx_,cy_ in ((x,y),(x+w-1,y),(x,y+h-1),(x+w-1,y+h-1)): s.rect(cx_,cy_,1,1,'black',1,True)                    # 画面の角は丸い
    for y_ in (24,33): k.r(468,y_,6,6,'black',2); k.r(469,y_+1,4,4,'metal',1); k.r(470,y_+2,2,2,'metal',2); k.p(470,y_+2,'metal',3); k.p(469,y_+1,'metal',2)
    for yy_ in (42,44,46,48): k.h(468,yy_,6,'black',1); k.h(468,yy_+1,6,'stock',3)
    s.rect(469,50,1,1,'rust',3,True)
    k.line([450,20,441,13],'metal',2); k.line([456,20,466,14],'metal',2); k.r(451,18,5,2,'black',2); k.p(441,13,'metal',3); k.p(466,14,'metal',3)
    k.line([477,40,479,44,479,84],'black',2)
    s.end(0,'tv')
def stool(s,cx,pull=0,tape=False,hot=False):
    """丸椅子。ビニールの座面(上の面、厚み、ふちのぐるり)、鉄の柱、足かけの輪、丸い台。外形は前と同じ"""
    k=Kit(s); y=156+pull; h=19-pull
    k.r(cx-1,y+5,3,h,'metal',2); k.v(cx-1,y+5,h,'metal',3); k.v(cx+1,y+5,h,'metal',1); k.r(cx-1,y+5,3,2,'metal',1); k.p(cx+1,y+5,'metal',0)        # 柱(座面のかげ)
    k.h(cx-5,y+16-pull,11,'metal',2); k.r(cx-5,y+16-pull,2,1,'metal',3); k.p(cx+5,y+16-pull,'metal',1); k.p(cx-1,y+16-pull,'metal',4)                # 足かけの輪
    k.h(cx-5,176,11,'metal',3); k.r(cx-6,177,13,2,'metal',2); k.r(cx+4,177,3,2,'metal',1); k.h(cx-6,178,13,'metal',1); k.p(cx-4,176,'metal',4); k.h(cx-6,179,13,'black',1)
    k.r(cx-7,y+1,15,3,'burg',2); k.r(cx+5,y+1,3,3,'burg',1); k.v(cx-7,y+1,2,'burg',3)
    k.h(cx-6,y,13,'burg',3); k.h(cx-4,y,5 if hot else 3,'burg',4); k.p(cx+6,y,'burg',2)
    k.h(cx-7,y+3,15,'metal',2); k.h(cx-7,y+3,3,'metal',3); k.r(cx+5,y+3,3,1,'metal',1); k.h(cx-6,y+4,13,'burg',0)
    if tape: k.r(cx+1,y,4,4,'sand',2); k.h(cx+1,y,4,'sand',3); k.v(cx+4,y+1,3,'sand',1)                           # 破れをテープでとめた
def counter(s):
    """カウンターの前面(一枚板、台の上の物、腰板、丸椅子)。front() はここで描いた所だけを切り出す(型は前の版と同じ)"""
    k=Kit(s)
    # 腰板: 板は1枚ずつ。はぎ目(影と面取りの光)、ひざのすれ、けこみ
    s.rect(CX0+2,TOP+6,CX1-CX0-4,178-TOP-6,'wood2',.75)
    for i,x in enumerate(range(CX0+2,CX1-2,13)):
        s.rect(x,TOP+7,1,178-TOP-9,'wood2',-.25); s.rect(x+1,TOP+7,1,178-TOP-9,'wood2',1.75)
        d=(0,0,-.5,0,0,0,-.5,0)[(i*3)%8]; s.b[TOP+7:174,x+2:min(x+13,CX1-2)]+=d
    for x,y,w in ((209,160,10),(208,162,13),(210,164,9),(252,159,12),(251,161,15),(254,163,10),(294,161,9),(293,163,11),(336,160,12),(335,162,14),(338,164,9),(380,161,11),(379,163,13)):
        s.b[y:y+2,x:x+w]-=1                                                                                      # ひざと靴の当たる所のすれ
    s.rect(CX0+2,152,CX1-CX0-4,2,'wood2',.75); s.rect(CX0+2,152,CX1-CX0-4,1,'wood2',1.75); s.rect(CX0+2,154,CX1-CX0-4,1,'wood2',-.25)                # 横の桟
    for x in range(CX0+8,CX1-6,26): s.rect(x,152,1,1,'black',1.25)                                               # 釘
    s.rect(CX0+2,174,CX1-CX0-4,4,'wood2',.25); s.rect(CX0+2,174,CX1-CX0-4,1,'wood2',1.25)
    for x,w in ((236,9),(238,5),(300,12),(304,6),(366,8),(396,10)): s.b[176,x:x+w]+=1                             # けこみの靴のすれ
    s.begin()
    k.h(CX0+6,169,CX1-CX0-12,'brass',3); k.h(CX0+6,170,CX1-CX0-12,'brass',1)                                    # 足かけの真ちゅうの棒
    for x,w in ((204,8),(232,5),(262,4),(330,7),(352,5),(376,4)): k.h(x,169,w,'brass',4)
    for x,w in ((218,12),(292,14),(402,10)): k.h(x,169,w,'brass',2)                                              # 靴ですれた所
    for x in range(CX0+10,CX1-8,52): k.r(x,167,3,5,'brass',2); k.p(x,167,'brass',3); k.v(x+2,168,4,'brass',1)
    k.r(228,151,13,12,'paper',2); k.h(228,151,13,'paper',3); k.h(230,154,9,'brick',2); k.h(230,157,6,'dark',1); k.h(230,160,8,'dark',1); k.v(240,152,11,'paper',1); k.r(233,151,3,1,'sand',3)   # 貼り紙
    k.r(354,150,18,9,'cream',2); k.h(354,150,18,'cream',3); k.h(356,153,14,'dark',1); k.h(356,156,9,'brick',2); k.poly([(368,159),(372,159),(372,155)],'wood2',1); k.line([368,158,371,155],'cream',3)
    s.end(0); s.begin()
    # 一枚板: 上の面、手前の角の光、木口(耳つき)。木目、ふし、輪じみ、こげ、つや
    for x in range(CX0,CX1):
        for dy,d in enumerate((0,0,1,-1,-1,-2,-2)):                                                               # 電球の下だけ1段明るい(境目は斜め)
            T=3 if min(abs(x-BULBS[0][0])-38+dy*2,abs(x-BULBS[1][0])-27+dy*2)<0 else 2
            if dy<6 or np.sin(x*.21)+np.sin(x*.057+1)>.5: k.p(x,TOP+dy,'wood',T+d)                               # いちばん下は耳(ふちの波)
        if np.sin(x*.21)+np.sin(x*.057+1)<-1.2: k.p(x,TOP+5,'wood2',1)
    for x,w,dy in ((198,30,0),(240,22,1),(286,40,0),(350,26,1),(388,30,0),(214,18,1),(262,26,0),(322,20,1),(372,24,0)): s.b[TOP+dy,x:x+w]-=1        # 木目(長い筋)
    for x in range(CX0+3,CX1-4,9): w=4+(x*3)%5; s.b[TOP+4,x+(x*7)%5:x+(x*7)%5+w]-=1                                # 木口の年輪の筋
    for x in (236,318,402): k.r(x,TOP,3,2,'wood',1); k.p(x+1,TOP,'wood',0)                                        # ふし
    k.h(274,TOP+1,5,'black',2); k.h(344,TOP+1,6,'wood',1); k.p(343,TOP,'wood',1); k.p(350,TOP,'wood',1); k.h(207,TOP+1,5,'wood',1)                   # たばこのこげ、輪じみ
    for x,w in ((212,7),(226,4),(354,6),(368,3)): k.h(x,TOP+1,w,'wood',4)                                         # 電球のつや
    k.r(CX0,TOP,1,6,'wood',3); k.p(CX0,TOP+2,'wood',4)
    s.end(0,'slab'); s.begin()
    # 台の上(席ごと)。x=298〜332 は店主の前なので空ける
    Y0=TOP+1
    # 割り箸立てと調味料(左端)
    k.r(196,Y0-9,7,9,'wood2',2); k.v(196,Y0-9,9,'wood2',3); k.v(202,Y0-8,8,'wood2',1); k.h(196,Y0-9,7,'black',1); k.h(197,Y0-5,5,'wood2',1)
    for x,h0 in ((197,5),(199,7),(200,4),(202,6)): k.v(x,Y0-9-h0,h0,'sand',3 if x%2 else 2)
    k.r(205,Y0-7,3,7,'black',2); k.h(205,Y0-8,3,'brick',2); k.v(205,Y0-6,4,'black',4); k.p(205,Y0-5,'metal',3)   # しょうゆ
    k.r(209,Y0-6,3,6,'brick',2); k.h(209,Y0-7,3,'metal',3); k.v(209,Y0-5,3,'brick',3); k.v(211,Y0-5,5,'brick',1)  # 七味
    # 席1: とっくりとおちょこ、小皿
    k.tokkuri(219,Y0,'paper',3); k.choko(226,Y0,l=3); k.plate(231,Y0,10,'plant',l=3); k.line([243,Y0-1,251,Y0-3],'sand',3)
    # 席2: ビール瓶とコップ、枝豆の皿、灰皿
    k.small(259,Y0,'wood',2,5,15,fill=.4); k.glass(266,Y0,7,4,'must',True)
    k.plate(273,Y0,11,'plant',l=3); k.p(276,Y0-5,'plant',3); k.p(280,Y0-5,'plant',2)
    k.r(286,Y0-3,8,3,'metal',2); k.h(286,Y0-3,8,'metal',4); k.h(287,Y0-2,6,'black',2); k.h(286,Y0-1,8,'metal',1); k.line([291,Y0-4,295,Y0-5],'paper',3); s.rect(295,Y0-5,1,1,'rust',3,True)   # 灰皿と吸いさし
    # 席4: 徳利2本、おちょこ、冷ややっこ、灰皿
    k.tokkuri(336,Y0,'sand',2,'brick'); k.tokkuri(343,Y0,'paper',3); k.choko(350,Y0,l=3); k.plate(355,Y0,9,'paper',l=2,fl=3); k.p(358,Y0-5,'plant',3); k.plate(366,Y0,8,'brick',l=3)
    k.r(376,Y0-3,7,3,'brass',2); k.h(376,Y0-3,7,'brass',4); k.h(377,Y0-2,5,'black',2); k.h(376,Y0-1,7,'brass',1)
    # 席5: 伏せたコップの盆、品書きの立て札、割り箸立て
    k.r(389,Y0-2,15,2,'burg',2); k.h(389,Y0-2,15,'burg',3)
    for x in (390,395,400): k.r(x,Y0-7,4,5,'metal',1); k.v(x,Y0-7,5,'metal',3); k.h(x,Y0-7,4,'metal',2); k.p(x+3,Y0-6,'metal',2)
    k.r(407,Y0-10,8,9,'cream',2); k.h(407,Y0-10,8,'cream',3); k.v(414,Y0-9,8,'cream',1); k.h(409,Y0-8,4,'dark',1); k.h(409,Y0-6,3,'dark',1); k.h(409,Y0-4,4,'brick',2); k.h(406,Y0-1,10,'black',2)
    k.r(417,Y0-8,5,8,'wood2',2); k.v(417,Y0-8,8,'wood2',3); k.v(421,Y0-7,7,'wood2',1)
    for x,h0 in ((418,5),(420,6)): k.v(x,Y0-8-h0,h0,'sand',2)
    for x,w in ((219,24),(259,36),(336,48),(389,34),(196,16)): k.dk(x,Y0,w,1)                                    # 物の接地の影
    s.end(0,'items'); s.begin()
    for i,cx in enumerate(STOOLS): stool(s,cx,pull=(0,1,0,0,1)[i],tape=(i==3),hot=i in (0,3))
    s.end(0,'stools')
def light(s):
    """灯りの場(段)。壁: 遠い壁(1)→電球の傘の下(2)→電球の真下(3)。傘より上へは届かない。床: 電球の下に光のたまり"""
    L=np.full((H,W),.5); Z2=np.zeros((H,W),bool); Z3=Z2.copy(); F2=Z2.copy(); F3=Z2.copy()
    for i,(bx,by) in enumerate(BULBS):
        dx=X-bx; edge=by+1+(np.hypot(dx,24)-24)*(.40,.48)[i]; d=np.hypot(dx*(1.,1.5)[i],Y-by-10)
        Z2|=(Y>=edge)&(d<(78,62)[i])&((X>=192)|(np.hypot(dx,Y-84)<72));                          # ふたつの電球のあいだ(店主の後ろ)は暗いまま
        Z3|=(Y>=edge+5)&(np.hypot(dx,(Y-by-22)*1.2)<(25,13)[i])
        F2|=np.hypot((X-bx)/(100.,70.)[i],(Y-184)/(22.,17.)[i])<1; F3|=np.hypot((X-bx)/(56.,32.)[i],(Y-181)/(10.,7.)[i])<1
    wall=Y<FL
    L+=wall*(Z2*1.+Z3*1.)+~wall*(F2*1.+F3*1.)
    L-=wall*(X<188)*(np.hypot(X-222,(Y-96)*.55)>106)*(np.hypot(X-34,(Y-104)*.62)>40)*.5                          # 小上がりの奥は沈む(引き戸のまわりだけ、ガラスのあかり)
    L-=(Y<10)*(np.abs(X-292)>170)*.5                                                                             # 天井の両はし
    # タイルは1枚ずつ、腰板とカウンターの板は1枚ずつ、同じ明るさ(段の境目が物の形に沿う)
    tx0,ty0,tw,th=TILE
    for ty in range(ty0,142,th):
        for tx in range(tx0,424,tw): L[ty:ty+th,tx:tx+tw]=L[min(ty+3,141),tx+4]
    pool=np.zeros((H,W),bool)
    for i,(bx,by) in enumerate(BULBS): pool|=np.abs(X-bx)<(34,24)[i]+(Y-TOP)*(.9,.7)[i]                          # 腰板は、電球の下だけ明るい(下へ開く)
    for x in range(CX0+2,CX1-2,13): L[TOP+6:179,x:x+13]=.5+pool[TOP+6:179,x+6:x+7]
    return L
def form(s):
    """物を描きおえたあとに、面の中を形に沿って割る。影は電球から外へ"""
    D=s.D; wall=s.M('wall2'); tile=s.M('cream','sand')&R(192,58,424,142)&~s.flat; O=s.obj
    D(R(0,30,IW,31)&wall,-1); D(R(0,13,IW,14)&wall,-1)                                                           # なげしと回り縁の下
    D(sweep(O['menu'],1,2)&wall,-1)                                                                              # 短冊の影
    D(R(192,58,424,60)&tile,-1)                                                                                  # 見切りの下
    D(R(192,58,196,142)&tile&(Y>80),-1); D(R(426,30,429,84)&wall,-1); D(R(192,30,195,56)&wall,-1)                # 柱の影
    for n,dx,dy in (('bshelf',-1,3),('hood',5,2),('koyomi',3,2),('neko',2,3),('shikishi',2,2),('oden',-2,-1),('pot',3,-1),('noren',-3,0)):
        D(sweep(O[n],dx,dy)&(tile|wall),-1)
    D(sweep(O['board'],-2,2)&wall,-1); D(sweep(O['poster'],-2,2)&wall,-1); D(sweep(O['fan'],-3,2)&wall,-1); D(sweep(O['coat'],-2,1)&(wall|s.M('wood2')&~s.flat),-1)
    D(sweep(O['tv'],-2,3)&wall,-1); D(sweep(O['door'],2,0)&wall,-1); D(sweep(O['tsuitate'],-3,0)&(wall|s.M('wood2')&~s.flat)&(Y<152),-1)
    D(R(194,142,384,143)&tile,-1)
    D(P([(279,31),(283,31),(286,44),(284,56),(279,56)])&wall,-1); D(P([(259,31),(263,31),(263,56),(257,56),(256,44)])&wall,-1)   # ダクトのわきの、すすけた壁
    # カウンター: 天板のひさしが腰板に落とす影(椅子のあたりは深い)、床ぎわ
    pan=s.M('wood2')&R(CX0+2,TOP+6,CX1-2,174)&~s.flat
    D(pan&R(CX0,TOP+6,CX1,TOP+9),-1); D(pan&R(CX0,TOP+9,CX1,TOP+10)&CK,-1)
    for cx in STOOLS: D(pan&P([(cx-7,161),(cx+9,161),(cx+13,174),(cx-3,174)])&~R(cx-1,150,cx+2,180),-1)
    # 床に落ちる影(電球から外へ)。y=195 までで止める
    fl=s.M('floor')&(Y>=FL)
    D(fl&R(CX0-2,178,CX1+4,181),-1)
    for cx in STOOLS:
        bx=min((b[0] for b in BULBS),key=lambda v:abs(v-cx)); sk=(cx-bx)*.16; D(fl&P([(cx-7,180),(cx+7,180),(cx+8+sk,188),(cx-6+sk,188)]),-1)
    D(fl&P([(62,178),(190,178),(186,184),(56,184)]),-1)                                                          # 小上がりの台
    D(fl&P([(426,178),(480,178),(480,184),(432,184)]),-1); D(fl&P([(52,178),(65,178),(60,183),(46,183)]),-1)     # 一升瓶の棚、傘立て
    D(fl&P([(2,186),(51,186),(52,188),(4,188)]),-1)
def post(s,m):
    """焼いたあとに置く: 炭の赤、テレビの青、ガラスのあかり、金属と瓶の細い光、湯気"""
    Xc=X; Yc=Y
    def lv(x,y,w,h,d,only=None):
        kk=np.zeros(m.shape,bool); kk[y:y+h,x:x+w]=True
        if only: kk&=np.isin(s.m,[START[n] for n in only])
        lift(m,kk&~s.fix,d)
    # 炭の照り返し: フードのふちの裏と内がわ
    hood=np.isin(s.m,[START['metal']])&s.obj['hood']
    put(m,hood&(Yc>=81)&(Yc<83)&(Xc>=249)&(Xc<295),'brick',2); put(m,hood&(Yc==82)&(Xc>=254)&(Xc<290),'brick',3); put(m,hood&(Yc==81)&(Xc>=260)&(Xc<284),'rust',3)
    put(m,hood&(Yc==82)&(Xc>=264)&(Xc<280),'brick',4)
    # テレビの青白い光: 天井の隅と壁
    T=np.clip(1-np.hypot(Xc-452,(Yc-36)*.9)/58.,0,1)**1.2; T2=T*(Yc<56)
    tint(s,m,T2,'navy',1,.34,.3,only=['dark','wood2']); tint(s,m,T2*(Xc>=426),'navy',1,.34,.3,only=['wall2']); tint(s,m,T2*(Xc>=426),'denim',0,.62,.3,only=['wall2','dark'])
    # 引き戸のガラスのあかりが床に落ちる。敷居ぎわに赤提灯の色
    fl=(s.m==START['floor'])&(Yc>=FL+1); sk=(Yc-FL)*.45
    put(m,fl&(Xc>4+sk)&(Xc<46+sk)&(Yc<194),'navy',2); put(m,fl&(Xc>10+sk)&(Xc<24+sk)&(Yc<190),'navy',3)
    kk=fl&(Xc>4+sk)&(Xc<46+sk)&(Yc>=194)&(Yc<196)&((Xc+Yc)%2==0); put(m,kk,'navy',2)
    # 湯気(おでん鍋と寸胴、焼き台の煙): 細い帯を1段明るく。とぎれとぎれ
    for cx,cy,amp,top,ph in ((353,97,4,80,1),(347,97,3,88,3),(262,113,5,90,4),(281,113,6,86,5)):
        for y in range(cy-1,top,-1):
            t=(cy-y)/float(cy-top)
            if (y+ph*2)%10>=8 or t>.85: continue
            x=int(round(cx+np.sin(y*.3+cx)*amp*t)); w=2 if t<.6 else 1; kk=np.zeros(m.shape,bool); kk[y,x:x+w]=True; lift(m,kk&~s.fix&~s.flat,1)
    for pts,gap in (([(238,111),(243,108),(247,104),(249,98),(248,92),(250,87)],(9,13)),([(232,110),(236,106),(241,103)],(99,99))):          # おでんの湯気は棚の右へ流れて上がる
        n=0
        for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
            for i in range(max(abs(x1-x0),abs(y1-y0))):
                q=i/float(max(abs(x1-x0),abs(y1-y0))); x=int(round(x0+(x1-x0)*q)); y=int(round(y0+(y1-y0)*q)); n+=1
                if n%gap[1]>=gap[0]: continue
                kk=np.zeros(m.shape,bool); kk[y,x:x+2]=True; lift(m,kk&~s.fix&~s.flat,1)
    for y in range(TOP-7,TOP-21,-1):                                                                             # 吸いさしの細い煙
        if y%5==0: continue
        kk=np.zeros(m.shape,bool); kk[y,296+int(round(np.sin(y*.4)*2))]=True; lift(m,kk&~s.fix,1)
    return m
def draw():
    s=S4(); r=np.random.RandomState(31); OLD.backroom(Scene(),r)                                                 # 品書きの字を前と同じにする(乱数の並びを合わせる)
    so=OLD.draw()[0]; FR=np.zeros((H,W),bool); FR[:,:IW]=so.front                                                # 前景の型は前の版と同じ
    backroom(s); menu(s,r); door(s); koagari(s); kitchen(s); shelf_r(s); lamps(s)
    keep=(s.m.copy(),s.b.copy(),s.fix.copy(),s.f.copy(),s.ex.copy(),s.flat.copy())
    counter(s); s.miss=FR&(s.m==keep[0])&(s.b==keep[1]); s.over=~FR&((s.m!=keep[0])|(s.b!=keep[1]))             # 型の中で描きもらした所、型の外へはみ出た所(確認用)
    for a,b in zip((s.m,s.b,s.fix,s.f,s.ex,s.flat),keep): a[~FR]=b[~FR]                                          # 型の外には描かない
    s.front=FR[:,:IW]
    form(s); L=light(s); m=post(s,s.bake(L))[:,:IW]
    return s,L,m
def front(m,s):
    """カウンターの前面(一枚板、台の上の物、腰板、丸椅子)だけ。店主の腰から下を隠すのに重ねる"""
    return np.where(s.front,m,0)
if __name__=='__main__':
    import sys,json,os
    s,L,m=draw()
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); from fine_rooms import fine; m=fine('izakaya',m); save(m,O+'/izakaya.png'); save(front(m,s),O+'/izakaya_front.png'); json.dump(INFO,open(O+'/izakaya.json','w'),separators=(',',':'))
        print(m.shape,int(m.min()),int(m.max()),json.dumps(INFO)); sys.exit()
    D_=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(D_,exist_ok=True); out=sys.argv[1] if len(sys.argv)>1 else D_+'/izakaya.png'; full=m.copy()
    if len(sys.argv)>2:
        for n,x,y,w,h in THINGS+[['fl']+f for f in INFO['flicker']]: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
        for x in (24,KEEPER,456): full[105:200,x]=START['teal']+3
    view(full,3).save(out); view(front(m,s),3).save(os.path.splitext(out)[0]+'_front.png'); print(out,int(m.min()),int(m.max()))
