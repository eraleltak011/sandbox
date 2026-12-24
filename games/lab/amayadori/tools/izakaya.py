"""居酒屋の店内(雨の夜)の背景。shop.py / furugi.py と同じ「塗り→灯りで段を決める→ディザ」。幅 480×216、床の線 y=172。
光の物語: カウンターの上の、傘つきの電球ふたつが主役。一枚板と皿と丸椅子の座面に橙の光が落ち、焼き台の炭がフードの裏を赤く拾う。
小上がりの奥には届かず暗い。右上のテレビの青白い光は天井の隅と一升瓶の肩だけを冷たくする。引き戸のすりガラスは通りの青と、外の赤提灯のにじみ。
python izakaya.py save で assets の izakaya.png / izakaya.json、
python izakaya.py 出力.png [枠] で色つき3倍の確認画像(2つ目の引数があれば当たり判定の枠も描く)。カウンターの前面だけの絵は front(m) で切り出せる。"""
from shop import *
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
DM=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]+.47   # 0〜1 の網
def tint(s,m,T,ramp,shift,thr,spread=.9,only=None):
    """光 T が強い所を、網で別の材質(光の色)に置きかえる"""
    w=m.shape[1]; k=(m>0)&~s.fix[:,:w]&(T[:,:w]>thr+DM[:,:w]*spread)
    if only: k&=np.isin(s.m[:,:w],[START[n] for n in only])
    m[k]=START[ramp]+np.clip((m[k]-1)%5+shift,0,4)
class Kit:
    """細かい物を描く道具。s=Scene"""
    def __init__(k,s): k.s=s
    def sh(k,x,y,w,h,d): k.s.b[y:y+h,x:x+w]-=d
    def px(k,x,y,m,b,fix=False): k.s.rect(x,y,1,1,m,b,fix)
    def bottle(k,x,yb,m,b,lab='paper',cap='brick',w=7,h=23,mark='brick'):
        """一升瓶。肩、首、ふた、紙のラベル、左の反射、右の影"""
        s=k.s; nh=h//3; s.rect(x,yb-h+nh+2,w,h-nh-2,m,b); s.rect(x+1,yb-h+nh,w-2,2,m,b+.2); s.rect(x+w//2-1,yb-h+2,3,nh-1,m,b+.1); s.rect(x+w//2-1,yb-h,3,2,cap,b+.9)
        s.rect(x+1,yb-h+nh+1,1,h-nh-3,m,b+1.5); s.rect(x+w-1,yb-h+nh+2,1,h-nh-2,m,b-.7); k.px(x+w//2-1,yb-h+3,m,b+1.3)
        if lab:
            lh=min(9,h//2-1); ly=yb-lh-3; st=(x*5+yb)%4; c=w//2; s.rect(x+1,ly,w-2,lh,lab,b+.6); s.rect(x+1,ly,w-2,1,lab,b+1.3)
            for j,dxs in enumerate((((0,),(0,-1),(0,),(1,0)),((-1,0),(0,),(0,1),(0,)),((0,1),(0,),(-1,),(0,1)),((0,),(-1,0),(0,1),(0,)))[st][:lh-4]):   # くずした筆の線(読めない)
                for q in dxs: k.px(x+c+q,ly+2+j,'dark',b+.4)
            if st>=2: s.rect(x+1,ly+lh-2,w-2,1,mark,b+.5)
            if st%2: k.px(x+c,yb-h+nh-1,lab,b+.9)                                                                    # 肩の小さい札
    def small(k,x,yb,m,b,w=4,h=13,lab='cream'):
        """小さい瓶(ビール、しょうちゅう)"""
        s=k.s; s.rect(x,yb-h+5,w,h-5,m,b); s.rect(x+1,yb-h,w-2,5,m,b); s.rect(x,yb-h+5,1,h-6,m,b+1.4); k.px(x+1,yb-h,'metal',b+1.2)
        if lab: s.rect(x,yb-6,w,3,lab,b+.7); k.px(x+1,yb-5,'brick',b+.8)
    def tokkuri(k,x,yb,m='paper',b=.6):
        s=k.s; s.rect(x,yb-6,5,6,m,b); s.rect(x+1,yb-9,3,3,m,b); s.rect(x,yb-10,5,1,m,b+.9); s.rect(x,yb-6,1,5,m,b+1.0); s.rect(x+4,yb-6,1,6,m,b-.8); s.rect(x+1,yb-4,3,1,'navy',b+.6)
    def choko(k,x,yb,m='paper',b=.7): k.s.rect(x,yb-3,3,3,m,b); k.s.rect(x,yb-3,3,1,m,b+1.0); k.px(x+2,yb-1,m,b-.8)
    def plate(k,x,yb,w,food=None,m='paper',b=.5):
        s=k.s; s.rect(x+1,yb-1,w-2,1,m,b-.6); s.rect(x,yb-2,w,1,m,b+.8)
        if food: s.rect(x+2,yb-4,w-4,2,food,b+.5); s.rect(x+2,yb-4,w-5,1,food,b+1.2)
def backroom(s,r):
    """壁・天井・床"""
    k=Kit(s); sh=k.sh
    s.rect(0,0,W,FL,'wall2',.45); s.rect(0,0,W,10,'dark',.6); s.rect(0,10,W,3,'wood2',.4); s.rect(0,12,W,1,'wood2',1.0)
    for x in (58,188,300,424): s.rect(x,0,4,10,'wood2',.2)                                                       # 天井の梁
    s.rect(0,27,W,3,'wood2',.6); s.rect(0,27,W,1,'wood2',1.4)                                                  # なげし
    s.line([62,14,150,15,222,14,300,16,362,14,424,15],'black',1.6); s.line([424,15,446,17,478,16],'black',1.6)        # はわせた電気の線と、とめ具
    for x in (100,186,262,330,400): s.rect(x,14,2,3,'paper',-.6)
    for x,y,w,h in((60,30,3,26),(254,13,2,12),(196,30,2,20),(418,30,3,30),(128,112,3,8),(8,13,2,16)): sh(x,y,w,h,.3)   # やにと雨の染み
    for _ in range(34): x=r.randint(0,IW-10); y=r.randint(32,118); sh(x,y,r.randint(3,10),1,.3)
    for _ in range(9): x=r.randint(0,IW-14); y=r.randint(14,26); sh(x,y,r.randint(6,14),2,.25)
    # 腰板(小上がりと出口の側、右の端)
    for x0,x1 in((0,190),(424,IW)):
        s.rect(x0,120,x1-x0,FL-120,'wood2',.4); s.rect(x0,118,x1-x0,3,'wood2',.9); s.rect(x0,118,x1-x0,1,'wood2',1.6)
        for x in range(x0+5,x1,11): s.rect(x,121,1,FL-121,'wood2',-.3)
    # 調理場の壁は古いタイル
    s.rect(192,58,232,FL-58,'cream',-1.0); s.rect(192,56,232,2,'wood2',.8); s.rect(192,56,232,1,'wood2',1.5)
    for y in range(58,142,7): s.rect(192,y,232,1,'cream',-1.7)
    for x in range(192,424,8): s.rect(x,58,1,84,'cream',-1.7)
    for tx,ty in((200,65),(224,93),(304,86),(320,107),(336,65),(312,72),(408,100),(296,114)): sh(tx+1,ty+1,7,6,.55)   # 色の違うタイル
    for tx,ty in((328,79),(216,107)): s.rect(tx+1,ty+1,7,6,'wall2',.2)                                       # はがれた所
    for x,y,h in((298,58,30),(333,58,18),(246,82,20)): sh(x,y,2,h,.35)                                      # 油だれ
    s.rect(188,13,4,FL-13,'wood2',.7); s.rect(188,13,1,FL-13,'wood2',1.4); s.rect(422,13,4,FL-13,'wood2',.6); s.rect(422,13,1,FL-13,'wood2',1.3)   # 柱
    # 床: 土間のコンクリート。目地、ひび、濡れた足あと
    s.rect(0,FL,W,H-FL,'floor',.45); s.rect(0,FL,W,1,'floor',-.6)
    for y,o in((182,0),(196,60)):
        s.rect(0,y,W,1,'floor',-.35)
        for x in range(o,IW,120): s.rect(x,y,1,14 if y<190 else 20,'floor',-.35)
    for _ in range(46): x=r.randint(0,IW-30); s.rect(x,r.randint(174,215),r.randint(4,22),1,'floor',.9 if r.rand()<.5 else .1)
    s.line([150,184,158,189,171,191,176,198],'floor',-.5); s.line([402,200,410,204,422,203],'floor',-.5)
    for x,y in((52,188),(60,193),(70,187),(79,193),(90,189)): s.rect(x,y,5,2,'floor',-.4); k.px(x+6,y,'floor',-.4)   # 濡れた足あと
    for x,y,w in((230,184,26),(300,186,18),(352,183,30)): sh(x,y,w,2,.3)                                      # 椅子を引いたあと
def door(s,r):
    """通りへ出る引き戸(内側)。すりガラスの向こうに、のれんの影と赤提灯のにじみ"""
    k=Kit(s); px=k.px
    s.rect(0,44,52,FL-44,'wood2',.8); s.rect(0,44,52,1,'wood2',1.7); s.rect(0,44,2,FL-44,'wood2',.2); s.rect(50,44,2,FL-44,'wood2',1.3)
    s.rect(3,49,46,FL-51,'wood',.4)
    gx,gy,gw,gh=5,52,42,96; s.rect(gx,gy,gw,gh,'night',2,True)
    g=r.rand(gh,gw); v=s.b[gy:gy+gh,gx:gx+gw]; v[g<.14]=3; v[g>.86]=1
    yy,xx=np.mgrid[gy:gy+gh,gx:gx+gw]; e=np.hypot((xx-46)/15.,(yy-78)/28.)                                       # 外の赤提灯(戸の右わき)のにじみ
    mm=s.m[gy:gy+gh,gx:gx+gw]; d=DM[gy:gy+gh,gx:gx+gw]; kk=e<.5+d*.6; mm[kk]=START['rust']; v[kk]=np.where(e[kk]<.45,3,2); kk=e<.22+d*.2; mm[kk]=START['lamp']; v[kk]=1
    for i in range(5):                                                                                           # のれんの影(裏から。5枚、すそが不ぞろい)
        x=gx+1+i*8; h0=(19,21,20,22,19)[i]; kk=(xx>=x)&(xx<x+7)&(yy<gy+h0); mm[kk&(mm==START['night'])]=START['navy']; v[kk]=np.where(mm[kk]==START['navy'],0,v[kk]-1)
    kk=(np.abs(np.hypot(xx-25.5,yy-62)-5)<1.0)&(mm==START['navy']); v[kk]=2
    for x,y,l in((8,84,9),(13,96,13),(19,80,8),(22,112,11),(30,90,12),(35,104,9),(40,124,8),(16,128,9),(28,132,8),(44,100,7),(10,118,6)): s.rect(x,y,1,l,'night',3,True); px(x,y+l,'night',4,True)   # ガラスを伝う雨
    s.rect(gx,gy,gw,2,'black',1,True); s.rect(gx,gy,1,gh,'black',1,True)
    for x in range(gx+5,gx+gw,6): s.rect(x,gy,1,gh,'wood2',.9)                                                   # 細い縦の桟
    for y in (gy+24,gy+60): s.rect(gx,y,gw,1,'wood2',.9)
    s.rect(24,49,4,FL-51,'wood2',.6); s.rect(24,49,1,FL-51,'wood2',1.5); s.rect(27,49,1,FL-51,'black',1.0)        # 召し合わせ(2枚の戸の重なり)
    s.rect(3,148,46,2,'wood',1.2)
    for x0 in (3,28): s.rect(x0+2,151,19,18,'wood',0); s.rect(x0+2,151,19,1,'wood',-.5); s.rect(x0+2,168,19,1,'wood',1.1)
    s.rect(29,104,3,9,'black',.9); s.rect(30,105,1,7,'brass',.6); s.rect(19,104,3,9,'black',.9)                  # 引き手
    s.rect(3,FL-3,46,3,'metal',-.1); s.rect(3,FL-3,46,1,'metal',.7)                                              # 敷居のレール
    s.rect(6,35,40,8,'paper',.2); s.rect(6,35,40,1,'paper',1.0); s.rect(10,38,10,1,'dark',1.0); s.rect(23,38,16,1,'dark',1.0); s.rect(10,40,22,1,'brick',.6); px(7,36,'brass',1.2); px(44,36,'brass',1.2)   # 戸の上の貼り紙(営業の許可)
    # 戸の上の神棚(暗がり)。お宮、さかき、白いかわらけ
    s.rect(4,26,44,2,'wood',.9); s.rect(4,26,44,1,'wood',1.7); s.rect(7,28,2,4,'wood2',.6); s.rect(43,28,2,4,'wood2',.6)
    s.rect(18,17,16,9,'sand',.5); s.rect(18,17,1,9,'sand',1.3); s.poly([(15,17),(37,17),(33,13),(19,13)],'wood',.6); s.line([19,13,33,13],'wood',1.5); s.rect(23,19,6,7,'sand',-.3); s.rect(26,19,1,7,'brass',.6); s.rect(21,25,10,1,'sand',1.2)
    for x in (9,39): s.rect(x,22,3,4,'paper',.5); s.rect(x,22,1,4,'paper',1.2); s.poly([(x-2,22),(x+1,14),(x+5,22)],'plant',.9); px(x+1,16,'plant',1.8); px(x+3,19,'plant',.2)
    s.rect(14,24,3,2,'paper',.9); s.rect(35,24,3,2,'paper',.9)
    # 戸口の泥よけの敷物(平ら)
    s.poly([(6,176),(46,176),(50,186),(2,186)],'stock',.9); s.poly([(9,178),(43,178),(46,184),(6,184)],'burg',.3)
    for x in range(8,46,4): px(x,181,'stock',1.2)
    # 傘立て(一斗缶)と濡れた傘
    k.sh(52,177,12,3,.7); s.line([56,158,54,120],'navy',.9,3); s.line([55,152,54,122],'navy',1.9,1); s.line([59,158,62,126],'paper',.2,3); s.line([60,152,62,128],'paper',1.2,1)
    s.line([54,120,53,115,50,115,50,118],'wood',1.4); s.line([62,126,63,121,66,121],'black',1.6)
    s.rect(52,156,12,22,'metal',.1); s.rect(52,156,12,1,'metal',1.5); s.rect(52,156,1,22,'metal',.9); s.rect(52,163,12,1,'metal',-.5); s.rect(52,171,12,1,'metal',-.5); s.rect(55,165,6,4,'brick',.2); s.rect(58,174,4,3,'rust',.1)
def koagari(s,r):
    """小上がり。畳、ちゃぶ台、座布団、ついたて。壁に黒板、ビールのポスター、扇風機"""
    k=Kit(s); sh=k.sh; px=k.px
    # 壁の黒板(本日のおすすめ)
    s.rect(70,64,42,30,'wood',.5); s.rect(70,64,42,1,'wood',1.5); s.rect(72,66,38,26,'black',1.4)
    for i,(y,w) in enumerate(((69,18),(73,28),(77,22),(81,30),(85,16))): s.rect(75,y,w,1,'paper',.5 if i else 1.2); s.rect(77+w,y,4,1,'brick',.9) if i else None
    s.rect(98,69,8,2,'rainco',.3); sh(74,88,20,2,-.5); s.rect(84,93,8,2,'paper',.9); s.rect(96,93,3,2,'brick',.9)   # 消しあと、ふちのチョーク
    s.line([76,64,91,57,106,64],'metal',.2); px(91,57,'brass',1.2)
    # ビールのポスター(日に焼けて、角がめくれている。銘柄は無い)
    s.rect(118,64,34,46,'cream',.4); s.rect(118,64,34,1,'cream',1.2); s.rect(118,64,1,46,'cream',.9)
    s.poly((122,68,148,94),'brick',.5,ell=True)                                                                   # 赤い丸
    s.rect(129,75,12,19,'must',1.0); s.rect(129,75,2,19,'must',1.9); s.rect(139,75,2,19,'must',.2); s.rect(128,71,14,5,'paper',1.3); s.rect(129,70,11,1,'paper',1.9); s.rect(131,76,2,4,'paper',1.3)   # ジョッキと泡
    s.rect(141,79,4,2,'paper',.9); s.rect(144,79,2,11,'paper',.9); s.rect(141,88,4,2,'paper',.9)                 # 取っ手
    for x,y in((133,82),(136,86),(132,89),(137,79)): px(x,y,'must',2.2)                                          # 気泡
    s.rect(122,98,26,3,'navy',.6); s.rect(124,104,14,1,'dark',1.0); s.rect(140,104,6,1,'brick',.8); s.rect(124,106,20,1,'dark',1.0)
    s.poly([(146,110),(152,110),(152,103)],'wall2',.3); s.line([146,110,152,103],'cream',1.6)                    # めくれた角
    for x,y in((119,65),(149,65)): s.rect(x,y,2,2,'rainco',.2)
    sh(120,96,30,1,.3); sh(134,64,1,46,.25)                                                                       # 折り目
    # 壁かけの扇風機(冬は止まったまま、ほこりよけの袋)
    cx,cy=170,74; s.rect(167,88,7,9,'stock',.9); s.rect(167,88,7,1,'stock',1.7); s.rect(164,95,13,3,'stock',.5); s.rect(169,84,3,5,'metal',.3)
    s.poly((cx-13,cy-13,cx+13,cy+13),'metal',-.3,ell=True); s.poly((cx-11,cy-11,cx+11,cy+11),'dark',1.2,ell=True)
    for a in range(3): t=.5+a*2.094; s.poly([(cx,cy),(cx+np.cos(t-.5)*10,cy+np.sin(t-.5)*10),(cx+np.cos(t+.35)*10,cy+np.sin(t+.35)*10)],'scarf',-.2)
    for a in range(12): t=a*.5236; s.line([cx+np.cos(t)*3,cy+np.sin(t)*3,cx+np.cos(t)*12,cy+np.sin(t)*12],'metal',.3)
    kk=np.abs(np.hypot(X-cx,Y-cy)-12.3)<.8; s.m[kk]=START['metal']; s.b[kk]=.5+(Y[kk]<cy-4)*.9; s.poly((cx-3,cy-3,cx+3,cy+3),'metal',.8,ell=True); px(cx-1,cy-1,'metal',2.0)
    s.line([172,97,172,104],'paper',.2); px(172,105,'brass',.8)                                                  # ひも
    # 小上がりの台
    sh(62,178,126,3,.8)
    s.poly([(66,152),(182,152),(186,163),(62,163)],'olive',.5); s.rect(66,152,116,1,'olive',-.4)                 # 畳
    for y in (154,157,160):
        for x in range(66+y%4,184,4): px(x,y+(x%3==0),'olive',1.3)
    s.rect(123,152,2,11,'black',1.4); s.rect(62,162,126,1,'black',1.4)                           # 畳のへり
    sh(126,160,26,2,.35)                                                                                          # すれた所
    s.rect(62,163,126,4,'wood',.9); s.rect(62,163,126,1,'wood',2.0); s.rect(62,166,126,1,'wood',-.2)               # 上がりかまち
    s.rect(62,167,126,11,'wood2',.2)
    for x in range(70,188,17): s.rect(x,167,1,11,'wood2',-.4)
    for x,w in((80,9),(131,6),(150,12)): sh(x,163,w,1,.9)                                                         # かまちの角の欠け
    # 脱いだ靴とつっかけ
    s.rect(96,176,8,3,'black',1.4); s.rect(96,175,4,1,'black',1.9); s.rect(106,176,8,3,'black',1.2); s.rect(106,175,4,1,'black',1.9); px(103,177,'black',2.4)
    s.rect(160,177,7,2,'sand',.4); s.rect(161,176,3,1,'burg',.8); s.rect(170,177,7,2,'sand',.3); s.rect(171,176,3,1,'burg',.8)
    # 座布団
    for x,m in((68,'burg'),(155,'navy')):
        s.poly([(x+2,148),(x+22,148),(x+25,154),(x-1,154)],m,.6); s.rect(x+2,148,20,1,m,1.6); s.rect(x-1,154,27,2,m,-.2); px(x+12,151,'sand',.7); k.sh(x-1,156,28,1,.6)
    s.poly([(158,144),(176,144),(178,148),(156,148)],'burg',.2); s.rect(158,144,18,1,'burg',1.1)                 # 重ねた2枚目
    # ちゃぶ台と、片づけ前の卓
    sh(98,156,56,3,.7); s.rect(106,146,2,8,'wood',-.4); s.rect(142,146,2,8,'wood',-.4); s.rect(100,146,3,12,'wood',.3); s.rect(148,146,3,12,'wood',.3); s.rect(100,146,1,12,'wood',1.2); s.rect(102,147,46,2,'wood',-.3)
    s.rect(96,142,58,4,'wood',.8); s.rect(96,142,58,1,'wood',1.9); s.rect(96,145,58,1,'wood',-.2)
    k.small(104,142,'wood',.5); k.small(109,142,'wood',.3,lab='paper')                                           # ビール瓶2本
    for x in (116,121): s.rect(x,136,4,6,'metal',.4); s.rect(x,136,1,6,'metal',1.5); s.rect(x,139,4,3,'must',.6) if x==116 else None; s.rect(x,136,4,1,'paper',1.2) if x==116 else None   # コップ
    k.plate(127,142,10,'brick'); k.plate(139,142,9,'plant'); s.line([129,139,136,137],'sand',1.0); s.rect(146,137,3,5,'black',1.2); s.rect(146,136,3,1,'brick',1.0)   # 皿、箸、しょうゆ
    # ついたて
    s.rect(184,108,5,56,'wood2',.9); s.rect(184,108,5,1,'wood2',1.8); s.rect(184,108,1,56,'wood2',1.5)
    for y in range(114,160,9): s.rect(185,y,4,1,'wood2',.1)
    # ハンガーに客の上着(置き忘れ)
    s.rect(66,100,22,2,'wood2',1.0); s.rect(66,100,22,1,'wood2',1.7)
    for x in (70,77,84): s.rect(x,102,1,3,'brass',.6)
    s.poly([(73,104),(82,104),(86,109),(86,138),(70,138),(69,109)],'sand',.2); s.line([73,104,69,109],'sand',1.2); s.line([82,104,86,109],'sand',1.2); s.rect(77,110,1,28,'sand',-.6); s.rect(70,137,16,1,'sand',-.5); s.poly([(75,104),(80,104),(77,111)],'dark',1.2); s.rect(70,122,16,2,'sand',-.5); px(78,122,'brass',.8); s.rect(69,110,2,22,'sand',-.5); s.rect(85,110,2,24,'sand',.8)
def menu(s,r):
    """なげしに並ぶ品書きの短冊。やにで黄ばみ、長さも傾きもばらばら"""
    k=Kit(s); x=66; i=0
    while x<240:
        if i in(9,22): x+=6; i+=1; continue                                                                        # 抜けた所(画びょうだけ残る)
        h0=20+r.randint(0,8); m=('cream','paper','cream','sand')[r.randint(4)] if i%7!=3 else 'rainco'; b=.35+r.uniform(-.2,.25)-(m=='rainco')*.6; dx=1 if i in(5,17,26) else 0
        s.poly([(x,30),(x+5,30),(x+5+dx,30+h0),(x+dx,30+h0)],m,b); s.rect(x,30,5,1,m,b+.8); s.rect(x+dx,29+h0,5,1,m,b-.5); s.rect(x+4,31,1,h0-2,m,b-.35)
        y=33; n=0
        while y<30+h0-8:
            l=r.randint(2,5); o=x+(n%2)*(dx>0); g=r.rand(l,3)<.62; g[r.randint(l),r.randint(3)]=True                   # 筆の字のかたまり(読めない)
            for j in range(l):
                for q in range(3):
                    if g[j,q]: k.px(o+1+q,y+j,'dark',1.0)
            y+=l+1; n+=1
        s.rect(x+1,26+h0,3,1,'brick',.7); s.rect(x+2,24+h0,1,2,'brick',.7)                                        # 値段は朱
        k.px(x+2,30,'brass',1.0)
        if i==13: s.poly((x-1,36,x+6,43),'brick',.6,ell=True); s.rect(x+1,38,3,3,'paper',.8)                        # 「売り切れ」の丸
        x+=6; i+=1
    k.px(68+9*6-4,30,'brass',1.0); k.px(68+22*6-4,30,'brass',1.0)
    k.sh(66,58,174,1,.15)
def kitchen(s,r):
    """カウンターの向こうの調理場。瓶の棚、おでん鍋、焼き台とフード、寸胴、奥へののれん。x=300〜330 は空ける"""
    k=Kit(s); sh=k.sh; px=k.px
    # 作業台
    s.rect(194,128,190,14,'wood2',.2); s.rect(194,126,190,2,'metal',.4); s.rect(194,126,190,1,'metal',1.3)
    for x in range(206,290,28): s.rect(x,131,22,8,'wood2',.6); s.rect(x,131,22,1,'wood2',1.3); s.rect(x+9,134,4,1,'brass',.2)        # 引き出し
    s.rect(337,131,40,8,'wood2',.6); s.rect(337,131,40,1,'wood2',1.3); s.rect(355,134,4,1,'brass',.2)
    # 色紙2枚(日に焼けたサイン。読めない)
    for x,y,dx in((335,33,1),(372,35,-1)):
        s.poly([(x,y),(x+15,y+dx),(x+15,y+15+dx),(x,y+15)],'cream',.2); s.line([x,y,x+15,y+dx],'cream',1.0); s.rect(x+9,y+3,2,4,'dark',1.2); px(x+8,y+5,'dark',1.2); s.rect(x+9,y+8,1,3,'dark',1.2); px(x+10,y+9,'dark',1.2); s.rect(x+5,y+5,1,5,'dark',1.2); px(x+4,y+7,'dark',1.2); px(x+6,y+9,'dark',1.2); s.rect(x+3,y+11,2,2,'brick',.3)
    # 瓶の棚(上: 酒としょうちゅう、下: とっくりとおちょこ)
    sh(198,72,48,36,.35)
    for y in (90,107): s.rect(196,y,50,2,'wood',.6); s.rect(196,y,50,1,'wood',1.5); sh(198,y+2,46,2,.4)
    for x in (197,243): s.rect(x,92,2,5,'wood2',.2)
    for i,(m,lab,cap,h0) in enumerate((('plant','paper','brick',20),('wood','cream','black',18),('night','paper','brass',20),('plant','sand','brick',19),('rust','cream','black',17),('teal','paper','brass',20))):
        k.bottle(199+i*7+(i>2),90,m,-.9+(i%2)*.3,lab,cap,6,h0,'brick' if i%2 else 'navy')
    for x in (199,205,211): k.tokkuri(x,107,'paper' if x!=205 else 'sand',.3)
    for i,x in enumerate(range(219,243,4)): k.choko(x,107,b=.3); (k.choko(x,104,b=.4) if i%2==0 else None)
    # おでん鍋(四角い銅の鍋、仕切り、木のふた半分)
    s.rect(200,115,40,11,'brass',.1); s.rect(200,115,40,1,'brass',1.6); s.rect(200,115,1,11,'brass',.9); s.rect(239,115,1,11,'brass',-.5); s.rect(202,124,36,2,'brass',-.5)
    s.rect(202,113,18,2,'sand',.7); s.rect(202,113,18,1,'sand',1.5); s.rect(209,111,4,2,'wood',.6)                # 木のふた
    s.rect(221,113,18,2,'must',.2); s.rect(229,113,1,2,'brass',1.2)
    for x,m_ in((222,'paper'),(226,'sand'),(231,'cream'),(235,'brick')): s.rect(x,112,3,2,m_,.9); px(x,112,m_,1.6)   # 大根、ちくわ、玉子、たこ
    s.line([224,112,223,106],'sand',1.0); s.line([233,112,235,107],'sand',1.0)                                    # 串
    s.rect(205,118,10,5,'paper',.3); s.rect(207,120,6,1,'dark',.8)                                                # 鍋に貼った札
    # 焼き台とフード
    s.rect(264,13,14,54,'metal',-.2); s.rect(264,13,2,54,'metal',.8); s.rect(276,13,2,54,'metal',-.8)
    for y in (24,44): s.rect(264,y,14,1,'metal',-.9)
    s.poly([(246,80),(298,80),(288,66),(256,66)],'metal',0); s.line([256,66,288,66],'metal',1.2); s.rect(246,80,52,3,'metal',.5); s.rect(246,80,52,1,'metal',1.4)
    for x in range(252,296,7): s.line([x,80,x+(271-x)//4,67],'metal',-.6)
    for x,h0 in((249,5),(258,3),(281,6),(292,4)): s.rect(x,83,1,h0,'black',1.5)                                   # すすの垂れ
    s.rect(250,119,44,7,'metal',-.1); s.rect(250,119,44,1,'metal',.9); s.rect(250,119,1,7,'metal',.7)
    for x in range(254,292,5): s.rect(x,122,2,3,'black',.8)                                                     # 空気穴
    s.rect(252,118,40,1,'rust',3,True)
    for x in range(252,292): (px(x,118,'lamp',2+(x%3==0),True) if (x*7)%5<2 else None)                               # 炭
    for j,x in enumerate((253,266,279)):                                                                         # 串焼き(ねぎま)。横に寝かせて3本
        y=116-(j==1); s.rect(x,y,12,1,'sand',.9)
        for i in range(3): m_=('brass','plant','brass')[i] if j!=1 else 'brick'; s.rect(x+1+i*3,y-1,2,2,m_,.2+(i%2)*.4); px(x+1+i*3,y-1,m_,1.3); px(x+2+i*3,y,'black',1.8)
    s.rect(288,112,6,7,'paper',-.2); s.rect(288,112,6,1,'paper',.7); s.rect(289,108,1,5,'wood',.8); s.rect(291,107,1,6,'wood',.8)   # たれの壺とはけ
    s.rect(246,110,3,16,'sand',.6); s.rect(246,110,1,16,'sand',1.4); s.rect(245,109,5,1,'brick',.6)               # うちわ
    # 店主の立つ所の壁には日めくりだけ(頭より上)
    s.rect(303,38,24,5,'brick',.3); s.rect(303,38,24,1,'brick',1.2); s.rect(304,43,22,26,'paper',.3); s.rect(304,43,22,1,'paper',1.1); s.rect(304,68,22,1,'paper',-.6)
    s.rect(311,47,8,2,'dark',1.0); s.rect(312,49,2,10,'dark',1.0); s.rect(316,49,2,10,'dark',1.0); s.rect(311,53,8,1,'dark',1.0); s.rect(311,58,8,2,'dark',1.0)    # 大きな日付(読めない)
    s.rect(307,63,6,1,'brick',.6); s.rect(315,63,9,1,'dark',1.2); s.rect(307,65,14,1,'dark',1.2); px(315,37,'brass',1.4); s.poly([(321,69),(326,69),(326,64)],'paper',-.6)
    # 寸胴とコンロ
    s.rect(338,122,30,4,'black',1.6); s.rect(338,122,30,1,'metal',.2)
    for x in (343,349,355,361): px(x,121,'teal',3,True); px(x+1,120,'denim',3,True)
    s.rect(341,103,24,18,'metal',.3); s.rect(341,103,24,1,'metal',1.6); s.rect(343,104,2,17,'metal',1.3); s.rect(362,104,3,17,'metal',-.6); s.rect(341,117,24,4,'black',1.6); s.rect(341,116,24,1,'metal',-.4)   # 底の焦げ
    s.rect(338,107,3,2,'metal',.6); s.rect(365,107,3,2,'metal',.2); s.rect(340,100,26,3,'metal',.7); s.rect(340,100,26,1,'metal',1.9); s.rect(351,98,4,2,'black',1.5)
    s.line([360,100,372,92],'metal',1.0); px(372,91,'metal',1.6)                                                  # おたま
    for i in range(5): s.rect(371,124-i*2,11,2,'paper',.1+(i%2)*.3); s.rect(371,124-i*2,11,1,'paper',.9)          # 重ねた皿
    # 招き猫とどんぶりの棚
    sh(338,86,40,3,.4); s.rect(334,86,46,2,'wood',.6); s.rect(334,86,46,1,'wood',1.5); s.rect(337,88,2,5,'wood2',.2); s.rect(375,88,2,5,'wood2',.2)
    nx=340; s.rect(nx+1,74,11,12,'paper',.4); s.rect(nx+2,68,9,7,'paper',.5); s.rect(nx+2,66,2,3,'paper',.5); s.rect(nx+9,66,2,3,'paper',.5); px(nx+2,67,'brick',.6); px(nx+10,67,'brick',.6)
    s.rect(nx+2,68,1,6,'paper',1.4); s.rect(nx+1,75,1,10,'paper',1.4); px(nx+4,71,'black',1.5); px(nx+8,71,'black',1.5); px(nx+6,72,'brick',.8); s.rect(nx+3,75,7,1,'brick',.6); px(nx+6,76,'brass',1.6)
    s.rect(nx+11,66,3,9,'paper',.5); s.rect(nx+11,65,4,3,'paper',.9); px(nx+13,69,'paper',-.5)                    # 上げた手
    s.rect(nx+4,79,5,6,'brass',.6); s.rect(nx+5,80,3,4,'brass',1.4); px(nx+6,82,'dark',1.0); s.rect(nx+12,76,1,10,'paper',-.6); s.rect(nx,85,14,1,'brick',.2)   # 小判、座布団
    for j,x in enumerate((358,367)):
        for i in range(3-j): s.rect(x+1,83-i*3,7,3,'navy' if j==0 else 'paper',.3); s.rect(x,83-i*3,9,1,'paper',1.0)
    # 奥へののれん
    s.rect(386,60,34,82,'wood2',.5); s.rect(388,62,30,80,'black',.9); s.rect(388,118,30,1,'black',1.9); s.rect(404,96,12,22,'black',1.5); s.rect(404,96,12,1,'black',2.2)   # 奥の暗がりに棚
    for x,h0,m_ in((405,7,'plant'),(409,9,'wood'),(413,6,'paper')): s.rect(x,96-h0,3,h0,m_,-.9); px(x,96-h0,m_,-.1)   # 棚の上の瓶と缶(暗がり)
    s.rect(391,104,9,14,'metal',-1.0); s.rect(391,104,1,14,'metal',-.2); s.rect(393,101,5,3,'metal',-.8); s.rect(392,109,7,1,'brick',-.8)   # プロパンの頭
    s.rect(402,122,14,12,'rainco',-1.6); s.rect(402,122,14,1,'rainco',-.7); s.rect(404,125,10,1,'black',1.2); s.rect(404,129,10,1,'black',1.2)   # ビールケース
    s.rect(386,62,34,2,'wood',.8)
    for i in range(3):
        x=388+i*10; h0=(30,33,31)[i]; s.rect(x,64,10,h0,'burg',.6+(i%2)*.3); s.rect(x,64,10,2,'burg',-.2); s.rect(x+9,66,1,h0-2,'burg',-.3); s.rect(x,63+h0,10,1,'burg',-.2); s.rect(x+1,66,1,h0-3,'burg',1.3)
    kk=(np.abs(np.hypot(X-403,Y-79)-6)<1.1)&(s.m==START['burg']); s.m[kk]=START['sand']; s.b[kk]=.9
    s.rect(402,78,3,3,'sand',.9)
def lamps(s):
    k=Kit(s)
    for i,(bx,by) in enumerate(BULBS):
        s.line([bx,10,bx,by-10],'black',1.4); s.rect(bx-3,10,7,2,'dark',1.4); s.rect(bx-2,by-11,5,4,'brass',.8)
        s.poly([(bx-9,by),(bx+9,by),(bx+4,by-8),(bx-4,by-8)],'plant',-.2); s.line([bx-9,by,bx-4,by-8],'plant',.9); s.rect(bx-9,by-1,19,1,'paper',1.2 if i==0 else .6)   # ほうろうの傘(ふちは白)
        k.px(bx+5,by-4,'rust',.4); k.px(bx-6,by-2,'rust',.4)                                                      # 欠けた所のさび
        s.poly((bx-3,by-1,bx+3,by+5),'lamp',3 if i==0 else 2,True,ell=True); s.rect(bx-1,by+1,3,3,'lamp',4 if i==0 else 3,True)
def shelf_r(s,r):
    """右の端: 一升瓶の棚と、その上の古いテレビ"""
    k=Kit(s); sh=k.sh; px=k.px
    sh(426,178,54,3,.8); s.rect(427,84,53,94,'wood',.25); s.rect(427,84,53,1,'wood',1.5); s.rect(427,84,2,94,'wood',1.0); s.rect(430,87,50,89,'wood2',-.5)
    mats=[('plant','paper','brick'),('wood','cream','black'),('night','paper','brass'),('plant','cream','brick'),('rust','paper','black'),('wood','sand','brass'),('night','cream','brick')]
    for row,yb in enumerate((113,144,175)):
        s.rect(427,yb,53,3,'wood',.5); s.rect(427,yb,53,1,'wood',1.5); (sh(430,yb+3,50,3,.35) if row<2 else None)
        x=431; i=row*3
        while x<474:
            m,lab,cap=mats[i%7]; h0=24-r.randint(0,3)
            if row==1 and x>450 and x<460: x+=9; i+=1; continue                                                    # 1本抜けている
            if row==2 and x>458: s.rect(x,yb-17,16,17,'sand',.2); s.rect(x,yb-17,16,1,'sand',1.1); s.rect(x+7,yb-17,2,17,'cream',.2); s.rect(x+2,yb-11,4,3,'brick',.2); break   # 段ボール
            k.bottle(x,yb,m,.45+(i%3)*.15,lab,cap,7,h0,'brick' if i%2 else 'navy'); x+=8+(i%3==0); i+=1
    s.rect(430,118+0,4,1,'paper',.6)
    for x,y in((433,116),(452,147)): s.rect(x,y,8,5,'paper',.6); s.rect(x+1,y+2,5,1,'brick',.7)                   # 棚板の値札
    # 棚の上: だるま、マッチの大箱、重ねた灰皿
    s.poly((432,71,445,85),'brick',.4,ell=True); s.rect(434,82,9,2,'brick',-.2); s.rect(435,74,7,5,'paper',.5); px(436,76,'black',1.5); s.rect(438,80,3,1,'brass',1.2); s.rect(433,73,2,6,'brick',1.3)
    s.rect(449,77,13,7,'rainco',-.5); s.rect(449,77,13,1,'rainco',.4); s.rect(451,79,5,3,'brick',.2)
    for i in range(3): s.rect(465,81-i*2,10,2,'metal',-.2+(i%2)*.3); s.rect(465,81-i*2,10,1,'metal',.8)
    # テレビ(高い棚の上のブラウン管)
    x,y,w,h=TV
    s.rect(430,53,48,2,'wood',.6); s.rect(430,53,48,1,'wood',1.4); s.line([433,55,433,62,440,55],'metal',.2); s.line([475,55,475,62,468,55],'metal',.2)
    s.rect(433,20,44,33,'stock',.8); s.rect(433,20,44,1,'stock',2.0); s.rect(433,20,1,33,'stock',1.6); s.rect(476,21,1,32,'stock',-.3); s.rect(433,51,44,2,'stock',-.2)
    s.rect(x-2,y-2,w+4,h+4,'black',1.2); s.rect(x,y,w,h,'night',2,True)
    yy,xx=np.mgrid[y:y+h,x:x+w]; mm=s.m[y:y+h,x:x+w]; v=s.b[y:y+h,x:x+w]
    land=((np.hypot((xx-x-17)/7.,(yy-y-10)/5.)<1)|(np.hypot((xx-x-21)/4.,(yy-y-6)/4.)<1)|(np.hypot((xx-x-10)/5.,(yy-y-14)/3.)<1)|(np.hypot((xx-x-5)/2.5,(yy-y-17)/2.)<1))   # でたらめな島(実在の地図ではない)
    mm[land]=START['teal']; v[land]=2
    for cx_,cy_,rr in((x+4,y+6,5),(x+4,y+6,9),(x+4,y+6,14),(x+26,y+18,6),(x+26,y+18,11)):                           # 等圧線
        kk=np.abs(np.hypot(xx-cx_,(yy-cy_)*1.2)-rr)<.6; mm[kk]=START['paper']; v[kk]=3
    v[(yy%2==0)]-=1; s.rect(x,y+h-4,w,3,'night',1,True); s.rect(x+2,y+h-3,10,1,'paper',4,True); s.rect(x+14,y+h-3,7,1,'paper',3,True); s.rect(x+23,y+h-3,3,1,'rust',3,True)
    s.rect(x+3,y+5,3,3,'neon',3,True); s.rect(x+25,y+17,2,3,'denim',4,True)
    for cx_,cy_ in((x,y),(x+w-1,y),(x,y+h-1),(x+w-1,y+h-1)): px(cx_,cy_,'black',1.2)                              # 画面の角は丸い
    s.rect(468,24,6,6,'black',1.6); s.rect(470,26,2,2,'metal',.6); s.rect(468,33,6,6,'black',1.6); s.rect(470,35,2,2,'metal',.2)   # つまみ
    for yy_ in (42,44,46,48): s.rect(468,yy_,6,1,'black',1.4)
    px(469,50,'rust',3,True)
    s.line([450,20,441,13],'metal',.6); s.line([456,20,466,14],'metal',.6); s.rect(451,18,5,2,'black',1.6)        # 室内アンテナ
    s.line([477,40,479,44,479,84],'black',1.6)                                                                   # 電源の線
def stool(s,cx,pull=0,tape=False):
    """丸椅子。ビニールの座面、鉄の足、丸い台。カウンターに寄せて y=180 まで"""
    k=Kit(s); y=156+pull
    s.rect(cx-1,y+5,3,19-pull,'metal',.2); s.rect(cx-1,y+5,1,19-pull,'metal',1.2); s.rect(cx-5,y+16-pull,11,1,'metal',.5)   # 足と足かけの輪
    s.rect(cx-6,177,13,2,'metal',.1); s.rect(cx-5,176,11,1,'metal',1.0); s.rect(cx-6,179,13,1,'black',.6)
    s.rect(cx-7,y+1,15,3,'burg',.8); s.rect(cx-6,y,13,1,'burg',1.9); s.rect(cx-6,y+4,13,1,'burg',-.3); s.rect(cx-7,y+3,15,1,'metal',.7); k.px(cx-5,y+1,'burg',2.2); k.px(cx-4,y+1,'burg',2.2)
    if tape: s.rect(cx+1,y,4,4,'sand',.9); s.rect(cx+1,y,4,1,'sand',1.6)                                         # 破れをテープでとめた
def counter(s,r):
    """カウンターの前面(一枚板、台の上の物、腰板、丸椅子)。front() はここで描いた所だけを切り出す"""
    k=Kit(s); sh=k.sh; px=k.px
    # 腰板
    s.rect(CX0+2,TOP+6,CX1-CX0-4,178-TOP-6,'wood2',1.0); sh(CX0+2,TOP+6,CX1-CX0-4,3,.8)
    for i,x in enumerate(range(CX0+2,CX1-2,13)): s.rect(x,TOP+7,1,178-TOP-9,'wood2',.1); s.rect(x+1,TOP+7,1,178-TOP-9,'wood2',1.7); (sh(x+2,TOP+7,min(11,CX1-4-x),178-TOP-11,.3) if i%4==1 else None); (s.rect(x+5+i%3,TOP+12+i*5%14,1,6,'wood2',.5) if i%2 else None)
    s.rect(CX0+2,174,CX1-CX0-4,4,'wood2',.3); s.rect(CX0+2,174,CX1-CX0-4,1,'wood2',1.5)
    for x,w in((208,14),(250,16),(292,12),(334,15),(378,14)): sh(x,160,w,12,.25)                                 # ひざと靴の当たる所のすれ
    s.rect(CX0+6,169,CX1-CX0-12,2,'brass',.3); s.rect(CX0+6,169,CX1-CX0-12,1,'brass',1.2)                        # 足かけの真ちゅうの棒
    for x in range(CX0+10,CX1-8,52): s.rect(x,167,3,5,'brass',-.2); px(x,167,'brass',.9)
    s.rect(228,151,13,12,'paper',.5); s.rect(228,151,13,1,'paper',1.2); s.rect(230,154,9,1,'brick',.7); s.rect(230,157,6,1,'dark',1.0); s.rect(230,160,8,1,'dark',1.0)   # 貼り紙
    s.rect(354,150,18,9,'cream',.2); s.rect(356,153,14,1,'dark',.9); s.rect(356,156,9,1,'brick',.5); s.poly([(368,159),(372,159),(372,155)],'wood2',.4)
    # 一枚板(木目、ふし、輪じみ、こげ)
    s.rect(CX0,TOP,CX1-CX0,6,'wood',.5); s.rect(CX0,TOP,CX1-CX0,3,'wood',1.35); s.rect(CX0,TOP,CX1-CX0,1,'wood',2.3); s.rect(CX0,TOP+3,CX1-CX0,1,'wood',1.9)   # 上の面、角の光、木口(耳つき)
    for x in range(CX0,CX1): (k.px(x,TOP+6,'wood',.2) if np.sin(x*.21)+np.sin(x*.057+1)>.5 else None); (k.px(x,TOP+5,'wood2',.3) if np.sin(x*.21)+np.sin(x*.057+1)<-1.2 else None)
    for x in range(CX0+3,CX1-4,9): s.rect(x+(x*7)%5,TOP+4,4+(x*3)%5,1,'wood',-.1)
    for x,w in((198,30),(240,22),(286,40),(350,26),(388,30)): s.rect(x,TOP+1,w,1,'wood',.8)
    for x,w in((214,18),(262,26),(322,20),(372,24)): s.rect(x,TOP+2,w,1,'wood',1.8)
    for x in (236,318,402): s.rect(x,TOP+1,3,2,'wood',.3); px(x+1,TOP+1,'wood',-.4)                               # ふし
    s.rect(274,TOP+1,5,1,'black',1.6); s.rect(344,TOP+2,6,1,'wood',-.2); s.rect(207,TOP+2,5,1,'wood',-.2)         # たばこのこげ、輪じみ
    s.rect(CX0,TOP,1,6,'wood',2.0)      # 板の木口
    # 台の上(席ごと)。x=298〜332 は店主の前なので空ける
    Y0=TOP+1                                                                                                     # 物の底
    # 割り箸立てと調味料(左端)
    s.rect(196,Y0-9,7,9,'wood2',1.2); s.rect(196,Y0-9,1,9,'wood2',2.0); s.rect(196,Y0-9,7,1,'black',1.6)
    for x,h0 in((197,5),(199,7),(200,4),(202,6)): s.rect(x,Y0-9-h0,1,h0,'sand',1.0 if x%2 else .5)
    s.rect(205,Y0-7,3,7,'black',1.4); s.rect(205,Y0-8,3,1,'brick',1.0); px(205,Y0-5,'metal',.5)                   # しょうゆ
    s.rect(209,Y0-6,3,6,'brick',.3); s.rect(209,Y0-7,3,1,'metal',1.0); px(209,Y0-4,'brick',1.4)                   # 七味
    # 席1: とっくりとおちょこ、小皿
    k.tokkuri(219,Y0,'paper',.7); k.choko(226,Y0); k.plate(231,Y0,10,'plant'); s.line([243,Y0-1,251,Y0-3],'sand',1.2)
    sh(219,Y0,24,1,.5)
    # 席2: ビール瓶とコップ、枝豆の皿、灰皿
    k.small(259,Y0,'wood',.8,5,15); s.rect(266,Y0-7,4,7,'metal',.5); s.rect(266,Y0-7,1,7,'metal',1.6); s.rect(266,Y0-4,4,4,'must',.9); s.rect(266,Y0-5,4,1,'paper',1.4)
    k.plate(273,Y0,11,'plant'); px(276,Y0-5,'plant',1.6); px(280,Y0-5,'plant',1.0)
    s.rect(286,Y0-3,8,3,'metal',.4); s.rect(286,Y0-3,8,1,'metal',1.6); s.rect(287,Y0-2,6,1,'black',1.4); s.line([291,Y0-4,295,Y0-5],'paper',1.2); px(295,Y0-5,'rust',2.6,True)   # 灰皿と吸いさし
    sh(259,Y0,36,1,.5)
    # 席4: 徳利2本、おちょこ、冷ややっこ、灰皿
    k.tokkuri(336,Y0,'sand',.6); k.tokkuri(343,Y0,'paper',.8); k.choko(350,Y0); k.plate(355,Y0,9,'paper'); px(358,Y0-5,'plant',1.4); k.plate(366,Y0,8,'brick')
    s.rect(376,Y0-3,7,3,'brass',.3); s.rect(376,Y0-3,7,1,'brass',1.5); s.rect(377,Y0-2,5,1,'black',1.4)
    sh(336,Y0,48,1,.5)
    # 席5: 伏せたコップの盆、品書きの立て札、割り箸立て
    s.rect(389,Y0-2,15,2,'burg',.3); s.rect(389,Y0-2,15,1,'burg',1.2)
    for x in (390,395,400): s.rect(x,Y0-7,4,5,'metal',.3); s.rect(x,Y0-7,1,5,'metal',1.5); s.rect(x,Y0-7,4,1,'metal',1.0)
    s.rect(407,Y0-10,8,9,'cream',.4); s.rect(407,Y0-10,8,1,'cream',1.3); s.rect(409,Y0-8,4,1,'dark',1.0); s.rect(409,Y0-6,3,1,'dark',1.0); s.rect(409,Y0-4,4,1,'brick',.7); s.rect(406,Y0-1,10,1,'black',1.6)
    s.rect(417,Y0-8,5,8,'wood2',1.1); s.rect(417,Y0-8,1,8,'wood2',1.9)
    for x,h0 in((418,5),(420,6)): s.rect(x,Y0-8-h0,1,h0,'sand',.8)
    sh(389,Y0,34,1,.5)
    # 丸椅子
    for i,cx in enumerate(STOOLS): stool(s,cx,pull=(0,1,0,0,1)[i],tape=(i==3))
def draw():
    s=Scene(); r=np.random.RandomState(31)
    backroom(s,r); menu(s,r); door(s,r); koagari(s,r); kitchen(s,r); shelf_r(s,r); lamps(s)
    for cx in STOOLS: s.b[178:181,cx-8:cx+9]-=.8                                                                 # 椅子の接地の影(前面には入れない)
    s.b[178:181,CX0:CX1+2]-=.5
    m0=s.m.copy(); b0=s.b.copy(); counter(s,r); s.front=((s.m!=m0)|(s.b!=b0))[:,:IW]                              # 前面の型
    # ── 灯り
    L=np.zeros((H,W)); G=np.zeros((H,W))
    for i,(bx,by) in enumerate(BULBS):
        p=1.0 if i==0 else .78; d=np.hypot(X-bx,(Y-by-8)*.8); c=2.7*np.clip(1-d/128,0,1)**1.5; c*=np.clip(.25+(Y-(by-12))/16,.2,1)   # 傘の上へは届かない
        L+=c*p; e=np.hypot((X-bx)/78,(Y-193)/19); L+=(Y>=FL)*np.clip(1-e,0,1)**.8*1.9*p                         # 床の光のたまり
    k=(X>=CX0+2)&(X<CX1-2)&(Y>=TOP+7)&(Y<179); L-=k*(.2-np.clip((Y-150)/40,0,1)*.2)                               # カウンターの腰板は天板の陰
    for cx in STOOLS: e=np.hypot((X-cx-4)/11,(Y-187)/5); L-=(Y>=181)*np.clip(1-e,0,1)*.8                       # 椅子の落ち影
    d=np.hypot(X-272,(Y-104)*1.3); G=np.clip(1-d/34,0,1)*(Y<=126)*(Y>=66); L+=G*.9                              # 炭の照り返し
    d=np.hypot(X-24,(Y-98)*.7); L+=.6*np.clip(1-d/46,0,1)                                                      # 引き戸のガラスのあかり
    sk=(Y-FL)*.45; D=(Y>=FL+1)*((X>4+sk)&(X<46+sk))*np.clip(1-(Y-FL)/36,0,1); L+=D*.7
    d=np.hypot(X-452,(Y-36)*.9); T=np.clip(1-d/58,0,1)**1.2; L+=T*1.5; T2=T+np.clip(1-np.hypot(X-452,(Y-70)*1.4)/40,0,1)*.4   # テレビの青白い光
    L-=np.clip((30-Y)/30,0,1)*.7*(1-T)                                                                           # 天井
    L-=(Y<FL)*np.clip((170-X)/150,0,1)*.6*np.clip((150-Y)/70+.3,0.3,1)                                         # 小上がりの奥
    L-=np.clip((X-428)/40,0,1)*.6*(Y>92)                                                                         # 右の端の足もと
    L-=(Y>=FL)*np.clip((120-X)/120,0,1)*.3*(1-D)
    d=np.hypot(X-126,(Y-150)*1.2); L+=.45*np.clip(1-d/60,0,1)                                                  # 卓の上に電球の光のはし
    L=L*1.3+.75; m=s.bake(L)[:,:IW]
    T2=T2[:,:IW]; G=G[:,:IW]; D=D[:,:IW]
    tint(s,m,T2,'navy',1,.34,.7,only=['wall2','dark','wood2']); tint(s,m,T2,'denim',0,.62,.6,only=['wall2','dark','stock'])
    tint(s,m,np.clip(1-np.abs(X-272)/30,0,1)*(Y>=79)*(Y<84),'brick',1,.2,.7,only=['metal']); tint(s,m,D,'navy',1,.3,.6,only=['floor'])
    e=np.hypot((X-50)/9,(Y-181)/7)[:,:IW]; tint(s,m,np.clip(1-e,0,1)*(Y[:,:IW]>=FL),'rust',0,.35,.7,only=['floor'])   # 敷居ぎわに赤提灯の色
    # ── 湯気(おでん鍋と寸胴)。網で紙の色を少し混ぜる
    S=np.zeros((H,IW)); Xc=X[:,:IW]; Yc=Y[:,:IW]
    for cx,cy,amp,top in((231,112,5,84),(226,112,3,92),(353,99,4,89),(347,99,3,90),(262,114,6,84),(281,114,7,82)):
        t=np.clip((cy-Yc)/(cy-top),0,1); wob=np.sin(Yc*.33+cx)*amp*t; wd=3+t*5; S+=np.clip(1-np.abs(Xc-cx-wob)/wd,0,1)*np.clip(1-t,0,1)**.7*(Yc<cy)*(Yc>top)*(.55 if amp>5.5 and cx<300 else 1)
    k=(S>.2+DM[:,:IW]*.62)&(m>0)&~s.fix[:,:IW]; m[k]=START['tee']+np.clip((m[k]-1)%5+(S[k]>.6),1,3)
    S2=np.clip(1-np.abs(Xc-296-np.sin(Yc*.4)*2)/1.6,0,1)*(Yc<TOP-6)*(Yc>TOP-22)*np.clip((Yc-(TOP-24))/14,0,1)       # 吸いさしの細い煙
    k=(S2>.35+DM[:,:IW]*.6)&(m>0)&~s.fix[:,:IW]; m[k]=START['paper']+np.clip((m[k]-1)%5,1,2)
    return s,L,m
def front(m,s):
    """カウンターの前面(一枚板、台の上の物、腰板、丸椅子)だけ。店主の腰から下を隠すのに重ねる"""
    return np.where(s.front,m,0)
if __name__=='__main__':
    import sys,json,os
    s,L,m=draw()
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); save(m,O+'/izakaya.png'); save(front(m,s),O+'/izakaya_front.png'); json.dump(INFO,open(O+'/izakaya.json','w'),separators=(',',':'))
        print(m.shape,int(m.min()),int(m.max()),json.dumps(INFO)); sys.exit()
    D_='/private/tmp/claude-503/s/627999617983/scratchpad/ama/izakaya'; os.makedirs(D_,exist_ok=True); out=sys.argv[1] if len(sys.argv)>1 else D_+'/izakaya.png'; full=m.copy()
    if len(sys.argv)>2:
        for n,x,y,w,h in THINGS+[['fl']+f for f in INFO['flicker']]: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
        for x in (24,KEEPER,456): full[105:200,x]=START['teal']+3
    view(full,3).save(out); view(front(m,s),3).save(os.path.splitext(out)[0]+'_front.png'); print(out,int(m.min()),int(m.max()))
