"""地下のクラブ(小箱)の店内。雨の夜、客の少ない平日。自宅と同じ作り: 物は部品から描き、面は段で割る(全面の網はかけない。道具は club_form.py)。幅 640×216、床の線 y=172。
光の物語: ほとんど闇。暖かいのは2か所だけ ― バーの瓶棚の裏の光と、DJブースの手もと灯。
そのあいだのフロアには、ミラーボールが拾った点と、青緑・桃色・青緑のスポットの円が落ちるだけ。
左端の階段からは、通りの青緑のネオンが少しだけ下りてくる。天井と、物と物のすき間は暗いまま残す。
python club.py save で assets の club.png / club.json、
python club.py 出力.png [枠] で色つき3倍の確認画像(左右半分ずつの拡大と、バー・ブースの前面も出す。2つ目の引数があれば当たり判定の枠も描く)。"""
from shop import *
CW=640
KEEPER=196; DJ=526
BALL=(393,45,11)
SPOTS=[(358,187,'teal'),(393,201,'neon'),(428,188,'teal')]           # 床に落ちるスポットの円(中心と色)
THINGS=[['k_door',2,42,44,132],['k_cloak',48,130,32,50],['k_flyer',50,54,72,42],['k_locker',84,90,38,88],['k_fridge',248,96,22,84],['k_bar',126,54,122,126],
        ['k_ash',331,118,14,62],['k_rail',350,108,88,26],['k_sofa',274,140,56,40],['k_poster',289,78,25,38],['k_mirror',381,26,25,31],['k_speaker',440,88,34,92],['k_booth',478,102,104,78],
        ['k_speaker2',586,88,34,92],['k_exit',620,50,20,122],['k_floor',340,180,106,30]]
FLICKER=[[622,50,17,9],[251,104,17,64]]                               # 非常口の灯り、冷蔵ケースの中の蛍光灯
PULSE=[[342,183,32,8],[377,197,32,8],[412,184,32,8],[450,143,14,14],[596,143,14,14],[516,127,16,3]]   # 床の円3つ、低音のコーン2つ、ミキサーのメーター
INFO=dict(w=CW,things=THINGS,exit=24,start=60,keeper=KEEPER,dj=DJ,flicker=FLICKER,pulse=PULSE)
from club_form import *
import club_old as O                                                   # 前の絵。前景(バー、ブース)の形を同じに保つために使う
BAN=('c_top','c_in','c_bot','c_hat','c_shoe')
FM=['paper','cream','neon','teal','rust','must','burg','navy','ash','brick','olive','sand','paper','cream']
FLATS=[]                                                               # 面ごとに同じ明るさにする矩形(ロッカーの扉など)
def layer(s,fn,*a):
    old=s.m.copy(); s.m[:]=-1; fn(s,*a); k=s.m!=-1; s.m=np.where(k,s.m,old); return k
def room(s,r):
    """打ち放しの壁(型枠の割り)、黒く塗った腰、低い天井、黒い床"""
    s.rect(0,0,W,FL,'dark',1.0); s.rect(0,0,W,10,'black',1.0); hl(s,0,10,W,'black',.0)
    for x in range(40,CW,96): s.rect(x,0,5,10,'black',.0); vl(s,x+5,0,10,'black',2.0)                       # 天井の梁
    for x in range(58,CW,64): vl(s,x,11,117,'dark',.0)                                                      # 型枠の継ぎ目
    for y in (48,90): hl(s,0,y,W,'dark',.0)
    for y in (30,70,110):
        for x in range(26,CW,32): px(s,x,y,'dark',.0); px(s,x,y+1,'dark',2.0)                               # セパ穴(穴と、下のふち)
    for _ in range(11): x=r.randint(0,CW-8); y=r.randint(54,122); s.rect(x,y,r.randint(3,5),1,'dark',3.0); px(s,x,y+1,'dark',.0)   # はがしたテープの跡
    # 腰から下は黒いペンキ。上のふちははげて、下地が出ている
    s.rect(0,128,W,FL-128,'black',1.7); hl(s,0,128,W,'black',2.7); hl(s,0,129,W,'black',.7)
    for _ in range(12): x=r.randint(0,CW-10); w=r.randint(3,9); s.rect(x,128,w,r.randint(1,3),'dark',1.0); hl(s,x,128,w,'dark',2.0)
    for _ in range(22):                                                                                     # 靴と機材のすり傷(かたまりで)
        x=r.randint(0,CW-12); y=r.randint(146,167); w=r.randint(4,10); hl(s,x,y,w,'black',2.7); hl(s,x+1,y+1,w-2,'black',.7)
    s.rect(0,FL-4,W,4,'black',.7); hl(s,0,FL-4,W,'black',2.7)                                               # 巾木
    # 天井: ダクト(つば、つり金具、吹き出し口)と電線管
    hl(s,0,11,W,'metal',-.3)
    s.rect(118,13,206,9,'metal',.0); s.rect(118,13,206,2,'black',1.0); hl(s,118,19,206,'metal',.9); s.rect(118,21,206,1,'black',1.0)
    for x in range(118,324,41): s.rect(x,12,3,11,'metal',.9); vl(s,x,12,11,'metal',1.8); vl(s,x+2,12,11,'black',1.0); px(s,x+1,14,'black',1); px(s,x+1,20,'black',1)   # つば
    for x in (150,290): s.rect(x,10,1,3,'black',.4); s.rect(x-1,12,3,1,'metal',.9)                           # つり金具
    s.rect(204,22,26,4,'metal',.9); hl(s,204,22,26,'metal',1.8); hl(s,204,25,26,'black',1.0)
    for x in range(206,229,3): s.rect(x,23,2,2,'black',.0)                                                  # 吹き出し口の羽根
    hl(s,0,27,116,'metal',.0); hl(s,460,27,180,'metal',.0)                                                  # 電線管
    for x in (30,84,470,540,600): s.rect(x,26,2,3,'metal',.9)
    s.rect(104,24,7,7,'metal',.0); hl(s,104,24,7,'metal',.9); px(s,107,27,'black',1)                         # 箱
    for x in (88,268,474,560): px(s,x,12,'brass',.6); px(s,x,13,'brass',1.4); hl(s,x-1,14,3,'metal',.9)      # スプリンクラー
    # 床: 黒い板。継ぎ目は奥ほどつまる
    s.rect(0,FL,W,H-FL,'stock',.8)
    yy=FL
    for k,hh in enumerate((4,6,8,11,15)):
        hl(s,0,yy,W,'stock',-.2); off=(k*47)%80
        for x in range(-off,CW,92+k*14): vl(s,x,yy,hh,'stock',-.2)
        yy+=hh
def stairs(s,r):
    """上の通りへ戻る階段の口。上から青緑のネオンが下りてくる"""
    s.rect(2,56,44,FL-56,'black',2.1); hl(s,2,56,44,'metal',.9); vl(s,2,56,FL-56,'metal',.2); vl(s,45,56,FL-56,'black',1.0); vl(s,3,57,FL-57,'black',3.1); vl(s,4,57,FL-57,'black',1.0)
    s.rect(6,60,36,FL-60,'black',0,True)
    s.poly([(6,60),(14,66),(14,98),(6,172)],'dark',3,True); s.poly([(42,60),(34,66),(34,98),(42,172)],'dark',2,True)                  # 階段室の両の壁
    s.poly([(6,60),(14,66),(14,80),(6,96)],'teal',0,True); s.poly([(42,60),(34,66),(34,76),(42,88)],'dark',3,True)                    # 口に近い所だけネオンを拾う
    for y in range(70,170,9): s.line([6,y+6,14,66+(y-66)*.32],'dark',2,1,True); s.line([42,y+6,34,66+(y-66)*.32],'dark',1,1,True)       # 壁のタイルの目地
    s.poly([(6,60),(42,60),(34,66),(14,66)],'black',2,True)
    yb=172; cx=24
    for i,hh in enumerate((9,8,8,7,7,6,6,5,5,4,4,3,3)):
        t=i/12.; y1=yb-hh; hw=int(round(18-8*t)); lv=min(3,int(t*3.6))
        s.rect(cx-hw,y1,2*hw,hh,'teal',max(0,lv-1),True); hl(s,cx-hw,y1,2*hw,'teal',min(4,lv+1),True)                                   # け上げと、段鼻
        if i<8: hl(s,cx-hw,y1+1,2*hw,'teal',lv,True)                                                                                    # 踏み面がのぞく
        sw=max(0,7-i)
        if sw: s.rect(cx-hw,y1+1,sw,hh-1,'teal',max(0,lv-2),True); hl(s,cx-hw,y1,sw-1,'teal',lv,True)                                   # 左の壁の影が段を斜めに切る
        s.rect(cx+hw-2,y1+1,2,hh-1,'teal',max(0,lv-2),True)
        if i in (1,4,6): s.rect(cx-hw+8+i,y1,4,1,'teal',max(0,lv-1),True)                                                               # 欠けた段鼻
        if i in (0,2,3,5): s.rect(cx-1+(i*5)%9,y1,4,1,'teal',min(4,lv+2),True)                                                          # 濡れた所が光る
        yb=y1
    s.rect(14,66,20,yb-66,'night',1,True); hl(s,14,66,20,'teal',4,True); vl(s,14,66,yb-66,'teal',3,True); vl(s,33,66,yb-66,'teal',3,True); vl(s,15,67,yb-67,'teal',1,True); vl(s,32,67,yb-67,'teal',1,True)    # 上の口: 門のネオンを裏から見る
    hl(s,16,67,16,'teal',2,True)
    s.rect(16,68,16,6,'night',2,True); s.rect(16,74,16,1,'night',1,True)                                                               # 口の向こうの空(上が明るい)
    for x,y,l in((19,69,6),(22,74,8),(26,70,5),(28,78,7),(20,84,6),(24,88,5)): vl(s,x,y,l,'night',3,True)                              # 雨
    s.rect(16,yb-4,16,4,'teal',2,True); hl(s,16,yb-4,16,'night',2,True); hl(s,18,yb-2,9,'teal',3,True)
    s.line([7,150,14,90],'teal',2,1,True); s.line([41,150,34,90],'teal',1,1,True); s.line([7,151,14,91],'black',1,1,True); s.line([41,151,34,91],'black',1,1,True)             # 手すり
    for y in (146,120,98): s.rect(7+(150-y)//9,y,1,4,'black',1,True); px(s,7+(150-y)//9,y,'teal',1,True)                               # 手すりの受け
    for x in range(6,42,6): s.rect(x,FL-2,3,2,'must',1.4); s.rect(x+3,FL-2,3,2,'black',.6)                                             # 段の縁のしま
    s.rect(13,42,22,11,'black',1.6); hl(s,13,42,22,'black',2.8); hl(s,13,52,22,'black',.6); s.poly([(19,50),(29,50),(24,44)],'teal',3,True); hl(s,22,50,5,'teal',2,True); px(s,24,45,'teal',4,True)   # 上向きの矢印の箱
    vl(s,15,53,3,'metal',.9); vl(s,32,53,3,'metal',.9); px(s,14,43,'metal',.9); px(s,33,43,'metal',.9)
    px(s,44,118,'metal',1.8); s.rect(43,119,2,6,'metal',.9); px(s,44,74,'metal',1.8); s.rect(43,75,2,5,'metal',.9)                      # 開けたままの扉のちょうつがい
def cloak(s,r):
    """受付の小さな台。スタンプ台、ドリンクチケットの箱"""
    W2='wood2'
    s.rect(50,146,28,34,W2,1.0); vl(s,50,147,33,W2,1.9); vl(s,77,147,33,W2,.2)
    s.rect(48,143,32,3,W2,1.9); hl(s,48,143,32,W2,2.9); hl(s,48,145,32,W2,1.0); hl(s,50,146,28,W2,.2); hl(s,50,147,28,W2,.2)          # 天板と、ひさしの影
    for x in (52,66): panel(s,x,150,11,25,W2,.6,.8,inset=True); hl(s,x+1,174,9,W2,1.9)                                                 # 鏡板2枚
    vl(s,64,148,29,W2,.2); px(s,62,163,'brass',1.4); px(s,62,164,'black',1); px(s,67,163,'brass',1.4); px(s,67,164,'black',1)          # 合わせ目、つまみ
    s.rect(50,177,28,3,W2,.2); hl(s,50,177,28,W2,1.0); s.rect(50,179,3,1,'black',.6); s.rect(75,179,3,1,'black',.6)
    for x,y,w in ((56,176,5),(69,175,4)): hl(s,x,y,w,W2,1.9)                                                                           # けられた所
    s.rect(53,152,9,15,'paper',.5); hl(s,53,152,9,'paper',1.4); hl(s,55,155,5,'neon',.9); vl(s,61,153,14,'paper',-.5)                  # 料金の貼り紙
    for y in (158,161,164): hl(s,55,y,4+(y%3),'dark',1.2)
    px(s,53,152,'tee',1.6); px(s,61,152,'tee',1.6); s.poly([(59,167),(62,167),(62,164)],W2,1.0)
    s.rect(68,153,7,5,'teal',.5); hl(s,68,153,7,'teal',1.4); s.rect(70,160,6,4,'must',.5); hl(s,70,160,6,'must',1.4); s.rect(67,167,8,3,'neon',.3); px(s,74,153,W2,.6)   # ステッカー
    panel(s,51,135,13,8,'ash',.4,.9); hl(s,52,138,11,'black',1.0); px(s,57,140,'brass',1.4); px(s,57,141,'black',1)                    # チケットの箱(ふた、錠)
    s.rect(53,130,3,5,'rainco',.5); s.rect(54,129,3,2,'rainco',1.0); s.rect(58,131,4,4,'neon',.6); hl(s,58,131,4,'neon',1.4); px(s,60,133,'black',1)  # ドリンクチケットの束
    s.rect(66,141,8,2,'navy',1.2); hl(s,67,141,6,'burg',1.8)                                                                           # スタンプ台
    s.rect(75,136,3,5,'wood',1.2); vl(s,75,136,5,'wood',2.2); s.rect(74,141,5,2,'wood',.6); px(s,76,135,'wood',2.4)                    # スタンプ
def flyers(s,r):
    """貼り重ねたフライヤー。古いものほど暗く、角がめくれ、下の紙に影を落とす。1枚ずつ画びょうかテープ"""
    L=[]; r=np.random.RandomState(31)
    for i in range(26):                                                                                      # 古い層: ばらばらに
        w=r.randint(9,15); h=r.randint(11,17); x=r.randint(50,121-w); y=r.randint(54,96-h) if i%5 else r.randint(96,128-h)
        if y>=92 and x+w>82: x=r.randint(50,82-w)
        L.append((x,y,w,h))
    for j in range(3):                                                                                       # 新しい層: 3段に並べて上から貼ってある
        for i in range(5):
            if (i+j*2)%7==3: continue
            w=r.randint(10,14); h=r.randint(12,15); L.append((min(121-w,50+i*14+r.randint(0,4)),min(96-h,54+j*14+r.randint(-1,3)),w,h))
    for i,(x,y,w,h) in enumerate(L):
        m=FM[r.randint(len(FM))]; b=(.0,.2,.6,.8,.8,.8,.8,1.1)[min(7,i//5)]+(.5 if i%3==0 else 0); lt=m in('paper','cream','sand','ash'); ink=('black',1.0) if lt else ('paper',b+.2)
        s.rect(x+1,y+h,w,1,'dark',.0); vl(s,x+w,y+1,h,'dark',.0)                                             # 下の紙と壁に落ちる影
        s.rect(x,y,w,h,m,b); hl(s,x,y,w,m,b+.9); vl(s,x+w-1,y+1,h-1,m,b-.8)
        if i%4==1: s.poly([(x,y+h-1),(x+w-1,y+h-1),(x+w-1,y+h-5)],m,b-.8)                                    # 下の角は反って影になる
        k=r.randint(5)
        if k==0: ell(s,x+2,y+2,x+w-3,y+w-3,'neon' if lt else 'cream',b+.3)
        elif k==1: s.rect(x+2,y+2,w-4,4,*ink); hl(s,x+2,y+7,w-6,*ink)
        elif k==2: s.poly([(x+2,y+h-3),(x+w//2,y+3),(x+w-3,y+h-3)],'teal' if m!='teal' else 'must',b+.3)
        elif k==3:
            for q in range(3): s.rect(x+2+q*3,y+2,2,h-7,['burg','navy','must','teal'][(i+q)%4],b+.2)
        else: ell(s,x+3,y+3,x+w-4,y+w-2,'black',1.0); ell(s,x+w//2-1,y+w//2,x+w//2+1,y+w//2+2,'rust',1.4)
        for q in (h-5,h-3): hl(s,x+2,y+q,w-4-(q%4),*ink)
        c=r.randint(4)
        if c==0: s.poly([(x+w-4,y+h-1),(x+w-1,y+h-1),(x+w-1,y+h-4)],'dark',1.0); s.line([x+w-4,y+h-1,x+w-1,y+h-4],m,b+1.6)   # めくれた角(裏が明るい)
        if c==1: s.poly([(x,y),(x+2,y),(x,y+2)],'dark',1.0); px(s,x+1,y+1,m,b+1.6)
        if i%2: s.rect(x+w//2-1,y-1,3,2,'tee',.4); hl(s,x+w//2-1,y-1,3,'tee',1.2)                              # テープ
        else: px(s,x+w//2,y+1,'metal',2.6); px(s,x+w//2,y+2,'black',1.0)                                       # 画びょうと、その影
    s.rect(86,60,10,3,'dark',1.0); hl(s,87,62,8,'paper',.3); s.rect(108,84,7,5,'dark',1.1); px(s,108,84,'paper',.6); px(s,114,88,'paper',.3)   # 破り取られた所(紙の切れはしが残る)
def lockers(s,r):
    """コインロッカー。扉のくぼみ、通気の切りこみ、錠、ちょうつがい、鍵の札、へこみ、さび"""
    s.rect(84,98,37,80,'metal',-.4); hl(s,84,98,37,'metal',.9); vl(s,84,98,80,'metal',.3); vl(s,120,98,80,'black',1.2); hl(s,84,99,37,'black',1.2)
    for c in range(3):
        for q in range(4):
            x=85+c*12; y=100+q*19; FLATS.append((x,y,x+11,y+18))
            s.rect(x,y,11,18,'metal',.3); hl(s,x,y,11,'metal',1.2); hl(s,x,y+17,11,'black',1.2); vl(s,x+10,y,18,'black',1.2)           # 扉
            hl(s,x+1,y+2,9,'black',1.6); vl(s,x+1,y+2,14,'black',1.6); hl(s,x+2,y+15,8,'metal',1.2)                                   # くぼんだ鏡板のふち
            for v in (4,6,8): hl(s,x+3,y+v,4,'black',1.2)                                                                              # 通気の切りこみ
            hl(s,x+3,y+9,4,'metal',1.2)
            px(s,x+1,y+4,'metal',1.2); px(s,x+1,y+13,'metal',1.2)                                                                      # ちょうつがい
            s.rect(x+7,y+10,3,4,'black',1.0); px(s,x+7,y+10,'metal',1.2); s.rect(x+3,y+12,3,2,'paper',-.4)                             # 錠、番号札
            if (c*5+q*3)%4!=1: px(s,x+8,y+11,'brass',1.6); px(s,x+8,y+12,'brass',.6); s.rect(x+8,y+13,2,3,'rainco' if (c+q)%2 else 'brick',.5); px(s,x+8,y+13,'rainco' if (c+q)%2 else 'brick',1.5)   # 鍵が差さっている=空き
    s.rect(97,138,11,18,'black',.4); s.rect(97,138,2,18,'metal',1.2); vl(s,99,138,18,'black',2.4); s.rect(100,150,7,6,'navy',.8); hl(s,100,150,7,'navy',1.7); vl(s,103,147,3,'navy',1.2)    # 半開きの扉、中の忘れ物
    for x,y in((87,174),(91,175),(110,173),(116,175),(103,176)): px(s,x,y,'rust',.9); px(s,x+1,y,'rust',.2); px(s,x,y+1,'rust',.2)   # 足もとのさび
    s.rect(111,121,5,4,'black',1.6); px(s,112,121,'metal',1.6); px(s,115,124,'metal',1.2)                                              # へこみ
    s.rect(87,104,5,4,'neon',.3); hl(s,87,104,5,'neon',1.2); s.rect(111,144,6,3,'paper',.2); s.rect(100,104,4,4,'teal',.5); hl(s,100,104,4,'teal',1.4)   # ステッカー
    s.rect(86,176,3,2,'black',.6); s.rect(116,176,3,2,'black',.6); s.rect(89,177,27,1,'black',.2)
    s.rect(88,90,20,8,'sand',.4); hl(s,88,90,20,'sand',1.3); s.rect(97,90,2,8,'cream',.2); vl(s,107,91,7,'sand',-.5); hl(s,90,94,5,'black',1.0)     # 上に段ボール
    s.rect(110,93,9,5,'black',1.6); hl(s,110,93,9,'black',2.8); s.rect(112,91,5,2,'black',1.6); hl(s,112,91,5,'black',2.8); hl(s,109,97,11,'black',2.2)   # 忘れ物の帽子
def backbar(s,r):
    """バーの背の棚。裏から照らされた瓶の列、グラス。棚の光は段で: 上は棚板の影、下ほど明るい"""
    W2='wood2'
    s.rect(132,54,114,84,W2,.6); hl(s,132,54,114,W2,1.8); s.rect(132,55,114,2,W2,1.0); hl(s,132,57,114,W2,-.2)
    s.rect(132,54,2,84,W2,1.3); vl(s,134,58,69,W2,-.2); s.rect(244,54,2,84,W2,.1); vl(s,243,58,69,W2,1.0)
    rb=np.random.RandomState(11)
    for row in range(3):
        y0=58+row*23
        s.rect(135,y0,108,20,'lamp',1,True); s.rect(135,y0,108,4,'lamp',0,True); s.rect(135,y0+14,108,5,'lamp',2,True); s.rect(135,y0+19,108,1,'lamp',3,True)
        k=R(135,y0+4,243,y0+5)&CK; s.put(k,'lamp',0,True); k=R(135,y0+13,243,y0+14)&CK; s.put(k,'lamp',2,True)              # 段の境目だけ細い網
        s.rect(135,y0,2,18,'lamp',0,True); s.rect(241,y0,2,18,'lamp',0,True); vl(s,137,y0+4,14,'lamp',1,True); vl(s,240,y0+4,14,'lamp',1,True)   # 両はしは暗い
        for x in (171,207): s.rect(x,y0,2,20,W2,0,True); vl(s,x+2,y0+5,13,'lamp',2,True)                                    # 仕切りの板(逆光で黒く見える)
        s.rect(132,y0+20,114,3,W2,.2); hl(s,132,y0+20,114,W2,2,True); hl(s,132,y0+22,114,W2,0,True)                         # 棚板(光る前のふち)
        base=y0+20; x=138; end=241 if row<2 else 200
        while x<end-4:
            if x in range(168,174) or x in range(204,210): x+=1; continue
            if rb.rand()<.05: x+=rb.randint(4,7); continue                                                   # 抜けた所
            w=int(rb.choice([4,5,5,6,6])); h=rb.randint(12,18); kind=rb.randint(4)
            if kind==3: h=min(h,12); w=max(w,5)
            if kind==2: w=min(w,4); h=max(h,16)
            m=['rust','plant','brass','teal','burg','night','must','wood','teal','brick','paper','black','paper','brass','must','denim'][rb.randint(16)]; lv=1 if m in('black','night','burg','wood','plant','rust','brick','olive') else 2
            if m=='paper': lv=3
            if x+w>end or any(x<q+2 and x+w>q for q in (171,207)): x+=1; continue
            top=bottle(s,x,base,w,h,m,lv,rb,kind); nk=(5,3,7,4)[kind]
            if rb.rand()<.75:
                lm='cream' if rb.rand()<.6 else 'black'; ly=base-rb.randint(6,8); lh=rb.randint(3,5); s.rect(x,ly,w,lh,lm,1,True); px(s,x,ly,lm,2,True)      # ラベルは光を通さない
                if w>=5 and lm=='cream': hl(s,x+1,ly+1,w-2,('rust','navy','black')[rb.randint(3)],1,True)
            if rb.rand()<.35 and m not in ('black',): lvl=base-rb.randint(6,h-4); s.rect(x+1,top+nk+1,w-2,max(0,lvl-top-nk-1),m,min(4,lv+1),True)            # 減った酒の上は明るい
            if kind==1 and w>=5: px(s,x+w-2,top+nk+2,m,min(4,lv+1),True)
            x+=w+1
    for q in range(2):                                                                                       # 下の段の右はグラス(伏せて重ねてある)
        for x in range(210,240,6):
            y=118-q*7; vl(s,x,y,6,'paper',3,True); vl(s,x+4,y,6,'paper',2,True); hl(s,x,y,5,'paper',4,True); hl(s,x+1,y+5,3,'paper',2,True); px(s,x+1,y+1,'lamp',3,True); px(s,x+2,y+3,'lamp',3,True)
    s.rect(132,127,114,11,W2,.3); hl(s,132,127,114,W2,2,True); hl(s,132,128,114,W2,1.2); s.rect(132,133,114,5,W2,-.3)                 # 作業台(前のふちが棚の光を拾う)
    for x in range(150,244,31): vl(s,x,129,9,W2,-.6)
    s.rect(138,121,12,6,'metal',.4); hl(s,138,121,12,'metal',1.8); vl(s,138,122,5,'metal',1.2); hl(s,140,120,8,'paper',1.4); px(s,143,119,'paper',1.4)   # 氷の入れ物
    s.rect(222,122,9,5,'tee',.3); hl(s,222,122,9,'tee',1.2); hl(s,223,124,7,'rust',.6); vl(s,230,123,4,'tee',-.6)                      # ふきん
    s.rect(158,124,10,3,'wood',.6); hl(s,158,124,10,'wood',1.6); s.rect(160,122,3,2,'plant',1.6); px(s,164,123,'must',2.0); px(s,165,123,'must',1.2)     # まな板とライム
    s.rect(234,117,4,10,'metal',.6); vl(s,234,117,10,'metal',2.0); s.rect(235,115,2,2,'metal',1.4); hl(s,234,120,4,'black',1)           # シェーカー
    s.line([133,54,133,44,150,40,150,13],'black',1.6)                                                        # 棚の灯りの線が天井へ
    for x,y in ((133,48),(142,42),(150,30),(150,18)): px(s,x,y,'metal',.9)
def fridge(s,r):
    """冷蔵ケース(バーの右の端)。中だけが冷たく白い"""
    s.rect(248,96,22,84,'black',2.0); hl(s,248,96,22,'black',3.2); vl(s,248,96,84,'black',3.0); vl(s,269,96,84,'black',1.0); vl(s,249,98,80,'black',1.0)
    s.rect(250,98,18,5,'denim',1,True); hl(s,250,98,18,'denim',2,True); s.rect(252,99,9,2,'denim',3,True); s.rect(263,99,3,2,'rust',2,True); hl(s,250,103,18,'black',0,True)    # 上の電飾の板
    s.rect(251,104,17,64,'denim',1,True); s.rect(251,104,17,2,'paper',3,True); hl(s,251,106,17,'denim',3,True); hl(s,251,107,17,'denim',2,True)                  # 中の蛍光灯
    s.rect(251,108,2,60,'denim',0,True); s.rect(266,108,2,60,'denim',0,True)                                                                                       # 庫内の両の壁
    rb=np.random.RandomState(4)
    for i,y in enumerate((120,134,148,162)):
        hl(s,251,y,17,'metal',1,True); hl(s,251,y+1,17,'black',1,True); x=253
        while x<265:
            m,lv=[('plant',2),('brass',2),('rust',2),('paper',3),('teal',2),('must',2)][rb.randint(6)]
            if rb.rand()<.2 or (i==3 and x>258): x+=4; continue                                               # 売れて空いた所
            h=rb.randint(7,11); s.rect(x,y-h+3,3,h-3,m,lv,True); vl(s,x+2,y-h+3,h-3,m,lv-1,True); px(s,x+1,y-h+1,m,lv-1,True); px(s,x+1,y-h+2,m,lv,True); px(s,x+1,y-h,'metal',2,True); hl(s,x,y-4,3,'cream',2,True); hl(s,x,y-3,3,'cream',1,True); x+=4
    for i in range(26): px(s,264-i//3,108+i,'denim',2,True); px(s,265-i//3,108+i,'denim',2,True)                # ガラスの反射(帯)
    for i in range(9): px(s,256-i//3,140+i,'denim',2,True)
    vl(s,267,120,26,'metal',2,True); vl(s,267,120,3,'metal',3,True); px(s,267,146,'black',1,True)             # 取っ手
    px(s,250,106,'metal',2,True); px(s,250,164,'metal',2,True)                                                 # ちょうつがい
    s.rect(250,169,18,8,'black',1.2); hl(s,250,169,18,'black',3.0)
    for y in (171,173,175): hl(s,252,y,14,'black',.2)                                                          # 下の吸気口
    s.rect(249,178,3,2,'black',.6); s.rect(266,178,3,2,'black',.6); hl(s,252,178,14,'black',.2)
    s.rect(253,150,6,5,'must',1,True); hl(s,253,150,6,'must',2,True); hl(s,254,152,4,'black',1,True)           # 値段の札
def bar_front(s,r):
    """カウンター(天板から下)と、天板の上の物、椅子。店員の腰から下を隠す前景。外形は前の絵のまま"""
    O.bar_front(s,r)
    W2='wood2'
    # 腰板: かまちと鏡板5枚。逆光なので暗い段で割る
    s.rect(128,142,118,38,W2,1.0); hl(s,128,142,118,W2,.2); hl(s,128,143,118,W2,.2); hl(s,128,144,118,W2,.2)                           # 天板のひさしの影
    for i,x in enumerate(range(131,243,23)):
        w=20 if i<4 else 19
        s.rect(x,147,w,24,W2,.4); hl(s,x,147,w,'black',1.2); vl(s,x,147,24,'black',1.2); hl(s,x+1,170,w-1,W2,1.9); vl(s,x+w-1,148,23,W2,1.9)   # くぼんだ鏡板
        s.rect(x+2,149,w-4,20,W2,1.0); hl(s,x+2,149,w-4,W2,1.9); hl(s,x+2,168,w-4,W2,.2)                                               # 盛り上がった中の板
    s.rect(128,176,118,4,W2,.2); hl(s,128,176,118,W2,1.0)                                                                              # け込み
    for x,y,w in((140,177,8),(170,178,5),(196,177,10),(214,178,6),(234,177,7)): hl(s,x,y,w,W2,1.9)                                     # けられた所
    hl(s,128,172,118,'brass',.7); hl(s,128,173,118,'black',1.0)                                                                        # 足かけの真鍮の管
    for x in (130,160,190,220,243): s.rect(x,170,2,5,'brass',-.2); px(s,x,170,'brass',1.7); px(s,x+3,172,'brass',1.7); px(s,x+4,172,'brass',1.7)   # 受け金具と、管の光
    # 天板(棚の光を拾う)
    s.rect(126,138,122,4,'wood',1.0); hl(s,126,138,122,'wood',2.2); hl(s,126,141,122,'wood',.0)
    for x,w in ((152,5),(176,4),(198,12),(232,3)): hl(s,x,139,w,'wood',2.2)                                                            # ぬれた輪じみが光る
    # 飲み物の表(クリップ留め)
    s.rect(182,147,16,19,'paper',.4); hl(s,182,147,16,'paper',1.4); vl(s,197,148,18,'paper',-.5); s.rect(185,150,10,2,'burg',.8)
    for y in (154,157,160,163): hl(s,185,y,7+(y%4),'dark',1.2); px(s,195,y,'burg',.9)
    s.rect(189,146,3,2,'tee',1.4); s.poly([(182,166),(185,166),(182,163)],W2,1.0); px(s,184,164,'paper',1.4)
    for x,y,w,h,m,b in ((206,150,7,6,'teal',.4),(215,153,9,5,'neon',.3),(209,158,8,5,'cream',.3),(165,151,8,4,'must',.4)):             # ステッカー
        s.rect(x,y,w,h,m,b); hl(s,x,y,w,m,b+.9); hl(s,x+2,y+h//2,w-4,'black',1.0)
    px(s,223,153,W2,1.0)
    # 天板の上: ビールサーバー(逆光。左のふちだけ光る)
    s.rect(136,136,17,2,'metal',.0); hl(s,136,136,17,'metal',1.0); px(s,139,137,'black',1); px(s,143,137,'black',1); px(s,147,137,'black',1)
    s.rect(142,118,5,18,'metal',.0); vl(s,142,118,18,'metal',1.6); vl(s,143,120,14,'metal',.7); vl(s,146,118,18,'black',2.0)
    s.rect(141,116,7,2,'metal',.7); hl(s,141,116,7,'metal',1.6); s.rect(138,122,4,2,'metal',.7); vl(s,138,124,3,'metal',.0); s.rect(138,113,2,9,'black',2.2); px(s,138,113,'brass',1.6); px(s,138,114,'black',3.4)
    s.rect(147,122,4,2,'metal',.7); vl(s,150,124,3,'metal',.0); s.rect(150,112,2,10,'rust',.6); px(s,150,112,'rust',1.8); px(s,150,113,'rust',1.4); px(s,138,131,'paper',.6); px(s,138,134,'paper',.2)   # 泡のしずく
    # 重ねたコップ、ストロー
    s.rect(157,125,6,13,'paper',-.6); vl(s,157,125,13,'paper',.6)
    for y in range(125,138,2): hl(s,156,y,8,'paper',.2); px(s,156,y,'paper',1.2)
    s.rect(166,131,5,7,'black',2.0); hl(s,166,131,5,'black',3.0); vl(s,166,132,6,'black',3.0)
    for x,m in((166,'neon'),(168,'paper'),(170,'teal')): s.line([x,131,x+(x-168),124],m,.2)
    # 店員の立つ所(x=181〜211)は空けておく。右に瓶が3本、灰皿、心づけの瓶
    for x,m,h in((215,'plant',15),(221,'brass',17),(227,'rust',14)):
        s.rect(x,138-h+5,4,h-5,m,.0); vl(s,x,138-h+5,h-5,m,1.2); vl(s,x+3,138-h+5,h-5,m,-.6); s.rect(x+1,138-h,2,5,m,.0); s.rect(x+1,138-h-2,2,2,'metal',.7); px(s,x+3,138-h-2,'metal',.7); s.rect(x,131,4,3,'cream',-.4); px(s,x,131,'cream',.6)
    ell(s,233,134,243,138,'metal',.0); hl(s,234,134,9,'metal',1.0); hl(s,236,133,4,'paper',.4); px(s,240,133,'rust',1.0); hl(s,235,137,7,'black',1.0)
    s.rect(173,131,5,7,'paper',-.6); hl(s,173,131,5,'paper',.6); vl(s,173,132,6,'paper',.6); s.rect(174,135,3,2,'brass',.4); px(s,175,134,'brass',1.2)
    # 丸椅子(2つ。片方は座面が破れてテープ)
    for x,tape in((148,False),(231,True)):
        s.rect(x,153,2,24,'metal',.0); vl(s,x,153,24,'metal',1.0); hl(s,x-5,165,12,'metal',.9); vl(s,x-5,165,12,'metal',.0); vl(s,x+6,165,12,'metal',.0); px(s,x-5,165,'metal',1.8)
        s.rect(x-1,163,4,2,'metal',.9); s.rect(x-5,177,3,2,'black',1.0); s.rect(x+4,177,3,2,'black',1.0)
        s.rect(x-6,149,14,4,'burg',1.0); hl(s,x-5,148,12,'burg',2.0); hl(s,x-6,149,14,'burg',2.0); hl(s,x-6,152,14,'burg',.0); vl(s,x+7,150,2,'burg',.0); px(s,x-6,149,'burg',1.0)
        if tape: s.rect(x-1,148,5,4,'black',2.4); hl(s,x-1,148,5,'black',3.4); px(s,x+4,150,'sand',.8)
def sofa(s,r):
    """古いソファ。背の2枚、ひじ、座面2枚、前だれ。光は左(バーと冷蔵ケース)から。すり切れ、テープの継ぎ、へたった座面"""
    B='burg'
    s.rect(279,140,46,18,B,1.0); hl(s,280,139,44,B,2.0)
    for x0,x1 in ((279,301),(302,325)):                                                                       # 背の2枚
        s.rect(x0,140,x1-x0,2,B,2.0); px(s,x0,140,B,1.0); px(s,x1-1,140,B,1.0); vl(s,x0,142,10,B,2.0); s.rect(x1-2,142,2,14,B,.0)
        s.rect(x0,152,x1-x0,5,B,.0); hl(s,x0+2,151,x1-x0-5,B,.0); px(s,x0,152,B,1.0)                           # 座面の上にたまる影
    vl(s,301,140,17,'black',1.0)
    for x in (290,313): px(s,x,146,'black',1.0); px(s,x,145,B,2.0); s.line([x-3,149,x,147,x+3,149],B,.0)   # ボタンと、引かれたしわ
    s.rect(274,148,7,29,B,1.0); hl(s,275,147,5,B,2.0); hl(s,274,148,7,B,2.0); vl(s,274,149,28,B,2.0); vl(s,280,150,27,B,.0); hl(s,275,151,5,B,.0); hl(s,275,152,4,B,2.0)        # 左のひじ(巻いた先)
    s.rect(323,148,7,29,B,.4); hl(s,324,147,5,B,1.4); hl(s,323,148,7,B,1.4); vl(s,323,149,28,B,1.4); hl(s,324,151,5,'black',1.0)                           # 右のひじは影
    s.rect(281,157,20,8,B,1.0); s.rect(281,157,20,2,B,2.0); hl(s,281,164,20,B,.0)                              # 左の座面(へたって低い)
    ell(s,284,157,297,160,B,1.0); hl(s,286,158,9,B,.0)
    s.rect(302,156,21,9,B,1.0); s.rect(302,156,21,2,B,2.0); hl(s,302,164,21,B,.0); vl(s,301,157,8,'black',1.0); px(s,302,156,B,1.0)
    s.rect(281,165,42,11,B,.4); hl(s,281,165,42,B,1.4); hl(s,281,175,42,'black',1.0)                           # 前だれ
    for x in (294,308): vl(s,x,167,8,'black',1.0)                                                             # ひだの影
    s.rect(307,155,7,4,'black',2.6); hl(s,307,155,7,'black',3.4); px(s,313,158,'black',1.6)                    # テープの継ぎ
    s.rect(290,168,5,2,'sand',.4); px(s,291,167,'sand',1.2); px(s,289,169,'black',1.0); px(s,295,169,'black',1.0); px(s,318,170,'sand',.3)   # 破れからのぞく中身
    for x in (276,326): s.rect(x,177,3,3,'wood2',1.0); px(s,x,177,'wood2',1.9)
    hl(s,279,177,44,'black',.2)
    s.rect(316,153,5,3,'paper',.5); hl(s,316,153,5,'paper',1.4); px(s,318,154,'neon',.8)                       # 置き忘れたフライヤー
def poster(s,r):
    """ソファの上の、色のあせた額。少し傾いている"""
    px(s,301,78,'metal',1.8); s.line([301,78,292,83],'black',2.2); s.line([301,78,311,84],'black',2.2)
    s.poly([(289,83),(313,84),(313,116),(289,115)],'black',2.6); s.line([289,83,313,84],'black',3.6); s.line([289,83,289,115],'black',3.6); s.line([313,85,313,116],'black',1.0)
    s.poly([(291,85),(311,86),(311,114),(291,113)],'ash',.3); s.line([291,85,311,86],'black',1.0); s.line([291,86,291,113],'black',1.0)                    # 額の内がわの影
    ell(s,295,89,307,101,'burg',.9); ell(s,298,92,304,98,'ash',.3); hl(s,294,104,14,'dark',1.6); hl(s,294,107,10,'dark',1.6); hl(s,294,110,12,'burg',.6)
    s.poly([(304,87),(310,87),(298,112),(292,112)],'ash',.3)                                                  # ガラスの反射(帯)
    ell(s,295,89,307,101,'burg',.9); ell(s,298,92,304,98,'ash',.3); hl(s,294,104,14,'dark',1.6); hl(s,294,107,10,'dark',1.6); hl(s,294,110,12,'burg',.6)
    for i in range(14): px(s,309-i//2,87+i,'ash',1.4); px(s,308-i//2,87+i,'ash',1.4)
    s.rect(292,111,5,2,'ash',-.7)                                                                             # しみ
def ashtray(s,r):
    """灰皿スタンド。消し忘れの1本"""
    s.rect(337,152,2,25,'metal',.0); vl(s,337,152,25,'metal',1.0); s.rect(332,149,12,3,'metal',.0); hl(s,332,149,12,'metal',1.8); hl(s,333,152,10,'black',1.0); px(s,332,150,'metal',1.0)
    s.rect(333,177,10,2,'metal',.0); hl(s,333,177,10,'metal',1.0); s.rect(336,175,4,2,'metal',.0); hl(s,338,148,3,'paper',1.2); px(s,341,148,'lamp',2,True); px(s,334,148,'paper',.4)
    for i in range(0,28,3): px(s,341+int(round(2.2*np.sin(i/4.))),146-i,'ash',.2); px(s,341+int(round(2.2*np.sin(i/4.))),145-i,'ash',.2)     # 細い煙
def truss(s,r):
    """照明のトラス(上下の管、斜めの骨、つり金具)、スポット3台、ミラーボール"""
    s.rect(334,13,118,2,'metal',.0); hl(s,334,14,118,'black',1.0); s.rect(334,24,118,2,'metal',.9); hl(s,334,25,118,'black',1.0)        # 上の管、下の管(下からの光を拾う)
    for x in range(334,450,10): s.line([x,15,x+5,23],'metal',.0); s.line([x+5,23,x+10,15],'metal',.0); px(s,x+5,23,'metal',.9); px(s,x,15,'metal',.9)
    for x in (334,392,450): s.rect(x,13,2,13,'metal',.0); vl(s,x,13,13,'metal',.9)                             # 継ぎの板
    for x in (344,442): s.rect(x,10,2,3,'metal',.9); s.rect(x-1,12,4,2,'black',2.0)                            # つり金具
    s.line([336,12,360,11,380,12,410,11,452,12],'black',2.0)                                                 # 管にそわせた線
    for x in (356,398,436): px(s,x,12,'tee',.4)
    s.line([452,20,460,24,470,22,478,30,478,40],'black',1.8)                                                 # ブースへ垂れる線
    for cx,m,dx in((352,'teal',1),(374,'neon',3),(434,'teal',-1)):
        s.rect(cx-1,25,3,3,'metal',.9); px(s,cx,26,'black',1)                                                 # クランプ
        s.poly([(cx-4,28),(cx+4,28),(cx+5+dx,39),(cx-5+dx,39)],'black',2.2); s.line([cx-4,28,cx-5+dx,39],'black',3.4); s.line([cx-3,29,cx-4+dx,38],'black',3.4); s.line([cx+4,29,cx+5+dx,38],'black',1.0)
        hl(s,cx-4,28,9,'metal',.9); hl(s,cx-3,30,7,'black',1.0); hl(s,cx-3,32,7,'black',1.0)                   # うしろのふた、放熱のひだ
        s.line([cx-6,30,cx-6+dx,36],'metal',.0); s.line([cx+6,30,cx+6+dx,36],'metal',.0); px(s,cx-6+dx,36,'metal',.9); px(s,cx+6+dx,36,'metal',.9)    # 吊り枠
        s.rect(cx-5+dx,39,11,2,m,3,True); hl(s,cx-3+dx,39,7,m,4,True); hl(s,cx-4+dx,41,9,m,2,True); s.rect(cx-6+dx,38,1,4,'black',2.6); s.rect(cx+6+dx,38,1,4,'black',1.4)   # 色の板と、光る口
        px(s,cx+2,34,'metal',.9)
    s.rect(413,25,2,2,'metal',.9); s.poly([(410,27),(417,27),(414,34),(409,32)],'black',2.4); s.line([410,27,409,32],'black',3.4); s.rect(409,32,5,2,'paper',2,True); hl(s,410,32,3,'paper',3,True)      # ミラーボールへ向けた小さな灯り
    bx,by,br=BALL; s.rect(bx-3,25,7,4,'black',2.2); hl(s,bx-3,25,7,'metal',.9); px(s,bx+2,27,'plant',2,True)   # 回す機械
    s.line([bx,29,bx,by-br],'metal',.6); s.rect(bx-2,by-br-2,5,2,'metal',.9)
    d=np.hypot(X-bx,Y-by); q=d<br+.3; u=np.floor(np.arcsin(np.clip((Y-by)/(br+.5),-1,1))*4.2); v=np.floor(np.arcsin(np.clip((X-bx)/np.maximum(np.sqrt(np.maximum((br+.5)**2-(Y-by)**2,1)),1),-1,1))*4.2)
    dd=((X-bx)*.55-(Y-by)*.65)/br; lv=(dd>-.45)*1+(dd>.3)*1+((u+v)%2==0)*1-(d>br-1.2)*1+(((u*5+v*3)%7)==0)*(dd>.0)*1                 # 小さな鏡の1枚ずつ: 灯りのがわが明るく、ところどころ暗い鏡と光る鏡
    s.m[q]=START['metal']; s.b[q]=np.clip(lv,0,3)[q]; s.fix[q]=True; s.f[q]=0
    for x,y in((bx+4,by-5),(bx-6,by+2),(bx+7,by+4)): px(s,x,y,'paper',4,True)
    x,y=bx+4,by-5; px(s,x-1,y,'paper',3,True); px(s,x+1,y,'paper',3,True); px(s,x,y-1,'paper',3,True); px(s,x,y+1,'paper',3,True)
def speaker(s,x,r,k):
    """スピーカーの山。下が低音の箱、上に中高音。箱の面取り、くぼんだ前板、ユニットのふち、網、取っ手、積み重ねのすき間、締め帯"""
    BK='black'; lr=(1.0,3.0) if k==0 else (3.0,1.0)                                                           # 手もと灯のがわの面取りが明るい
    def cab(x0,y0,w,h):
        s.rect(x0,y0,w,h,BK,2.0); s.rect(x0,y0,w,2,BK,3.0); hl(s,x0,y0,w,BK,3.6); s.rect(x0,y0+h-2,w,2,BK,1.0)                        # 上と下の面取り
        s.poly([(x0,y0),(x0+2,y0+2),(x0+2,y0+h-2),(x0,y0+h)],BK,lr[0]); s.poly([(x0+w-1,y0),(x0+w-3,y0+2),(x0+w-3,y0+h-2),(x0+w-1,y0+h)],BK,lr[1]); vl(s,x0+w-1,y0+1,h-1,BK,lr[1])
        s.rect(x0+3,y0+3,w-6,h-6,BK,1.2); hl(s,x0+3,y0+3,w-6,BK,.0); vl(s,x0+3 if k else x0+w-4,y0+3,h-6,BK,.0); hl(s,x0+3,y0+h-4,w-6,BK,2.0)    # くぼんだ前板(上のふちの影、下のふちの光)
        for cx,cy in((x0,y0),(x0+w-3,y0),(x0,y0+h-3),(x0+w-3,y0+h-3)):                                        # 角の金具
            s.rect(cx,cy,3,3,'metal',.0); px(s,cx+1,cy+1,BK,1.0); px(s,cx+(2 if k==0 else 0),cy,'metal',.9)
    def unit(cx,cy,rr,cap):
        ell(s,cx-rr-2,cy-rr-2,cx+rr+2,cy+rr+2,BK,3.2); ell(s,cx-rr-1,cy-rr-1,cx+rr+1,cy+rr+1,BK,.0)           # わくと、そのかげ
        ell(s,cx-rr,cy-rr,cx+rr,cy+rr,'ash',.9); ell(s,cx-rr+1,cy-rr+1,cx+rr-1,cy+rr-1,BK,2.0)                # ゴムのふち
        ell(s,cx-rr+2,cy-rr+2,cx+rr-2,cy+rr-2,'ash',-.3)                                                      # コーン
        o=1 if k==0 else -1; lit=E((cx-rr+2,cy-rr+2,cx+rr-2,cy+rr-2))&~E((cx-rr+2+2*o,cy-rr+1,cx+rr-2+2*o,cy+rr-4)); s.put(lit,'ash',.9)             # 灯りのがわの下のふちが光を拾う
        kk=E((cx-rr+2,cy-rr+2,cx+rr-2,cy+rr-2))&~E((cx-rr+2-2*o,cy-rr+4,cx+rr-2-2*o,cy+rr+1)); s.put(kk,BK,2.6)   # コーンの奥の影(三日月)
        ell(s,cx-cap,cy-cap,cx+cap,cy+cap,BK,2.6); ell(s,cx-cap+1,cy-cap+1,cx+cap-1,cy+cap-1,BK,1.6); px(s,cx-1 if k else cx+1,cy-cap+1,'ash',.9)       # まんなかの帽子
        for a in (.8,2.4,3.9,5.5): px(s,int(round(cx+(rr+1.2)*np.cos(a))),int(round(cy+(rr+1.2)*np.sin(a))),'metal',.9)                                  # 留めねじ
    cab(x,130,34,48)
    unit(x+17,150,10,3)
    s.rect(x+7,166,20,5,BK,.0); hl(s,x+7,166,20,BK,2.2); hl(s,x+7,170,20,BK,2.2); vl(s,x+16,166,5,BK,2.0); px(s,x+7,166,BK,3.0)     # 低音の口
    cab(x+2,88,30,42); hl(s,x,129,34,BK,.0); hl(s,x,130,34,BK,.0); s.rect(x+6,129,3,2,BK,3.0); s.rect(x+25,129,3,2,BK,3.0)           # 積み重ねのすき間と、上の箱の足
    s.poly([(x+7,93),(x+27,93),(x+23,101),(x+11,101)],BK,.0); hl(s,x+7,93,21,BK,3.0); s.line([x+7,94,x+11,101],BK,2.2 if k else 1.0); s.line([x+27,94,x+23,101],BK,1.0 if k else 2.2); hl(s,x+11,101,13,BK,2.2); s.rect(x+14,96,6,3,'metal',.0); hl(s,x+14,96,6,'metal',.9)   # ホーン
    unit(x+17,114,7,2)
    hx=x+1 if k==0 else x+30; s.rect(hx,145,3,10,BK,.0); hl(s,hx,145,3,'metal',.9); vl(s,hx+1,147,6,'metal',.9); px(s,hx+1,150,'metal',1.8)   # 横の取っ手(くぼみと棒)
    s.rect(x+13,163,8,2,'metal',.0); hl(s,x+13,163,8,'metal',.9); px(s,x+14,164,BK,1)                         # 名札(字はすり切れた)
    for (ax,ay,aw,ah) in ((x+5,136,6,5),(x+24,167,6,5),(x+6,122,5,4)):                                        # 網(光を拾う所だけ見える)
        kk=R(ax,ay,ax+aw,ay+ah)&((X+Y)%2==0)&(s.m==START[BK]); s.put(kk,BK,3.0)
    sx=x+25 if k==0 else x+6; s.rect(sx,88,2,90,'must',.2); vl(s,sx,88,90,'must',1.0); hl(s,sx,129,2,'must',-.8); hl(s,sx,130,2,'must',-.8)
    s.rect(sx-1,124,4,7,'metal',.9); hl(s,sx-1,124,4,'metal',1.8); px(s,sx,127,BK,1); px(s,sx+1,127,BK,1); hl(s,sx-1,130,4,BK,1.0)     # 締め帯と留め金
    px(s,x+29,91,'plant',3,True)                                                                             # 通電の豆ランプ
    if k==0: s.rect(x,132,1,46,'teal',1,True); s.rect(x,150,1,28,'teal',2,True); s.rect(x+1,168,1,10,'teal',0,True)             # フロアの青緑が左の角を拾う
    else: s.rect(x+33,89,1,40,'plant',1,True); s.rect(x+32,88,2,1,'plant',2,True)                             # 非常口の緑が右の角を拾う
    for ax,ay,aw in ((x+3,131,5),(x+20,177,6),(x+12,89,4),(x+24,128,5)): hl(s,ax,ay,aw,'metal',.0)             # 角のすれ(下地が出ている)
    s.rect(x+(5 if k==0 else 22),167,6,4,'paper',.1); hl(s,x+(5 if k==0 else 22),167,6,'paper',1.0); s.rect(x+(23 if k==0 else 4),122,5,4,'neon',.3)        # ステッカー
    s.rect(x+2,178,5,2,BK,.8); s.rect(x+27,178,5,2,BK,.8); hl(s,x+7,178,20,BK,.0)
    s.rect(x+12,84,12,4,BK,1.6); hl(s,x+12,84,12,BK,2.8); hl(s,x+12,87,12,BK,.0); px(s,x+14,86,'plant',2,True); px(s,x+21,85,'metal',.9); px(s,x+19,85,'metal',.9)    # 上のアンプ
    s.line([x+18,84,x+18,60,x+(26 if k==0 else 8),40,x+(26 if k==0 else 8),26],BK,1.7)
    for y in (70,50,32): px(s,x+18 if y>60 else x+(26 if k==0 else 8) if y<40 else x+(22 if k==0 else 13),y,'metal',.0)
def curtain(s,r):
    """ブースの背の幕(えんじ)。ひだ1本 = 谷 → 影 → 面 → 山。上の環でつままれ、すそは波うつ"""
    s.rect(474,34,112,2,'metal',.0); hl(s,474,34,112,'metal',.9); s.rect(474,33,2,4,'metal',.9); s.rect(584,33,2,4,'metal',.9)
    rc=np.random.RandomState(9); n=12; top=476+np.r_[0,np.cumsum(rc.uniform(.6,1.5,n))]; top=476+(top-476)*110./(top[-1]-476); bot=top+np.r_[0,rc.uniform(-4,4,n-1),0]
    t=np.clip((Y-36)/96.,0,1)**1.4; u=np.zeros((H,W)); wd=np.ones((H,W)); idx=np.zeros((H,W),int)
    for i in range(n):
        a=np.round(top[i]+(bot[i]-top[i])*t); b=np.round(top[i+1]+(bot[i+1]-top[i+1])*t); kk=(X>=a)&(X<b); u[kk]=((X-a+.5)/np.maximum(1,b-a))[kk]; wd[kk]=(b-a)[kk]; idx[kk]=i
    hem=132+np.where((u>.3)&(u<.8),1,0)+(idx%3==0)*1
    k=R(476,36,586,136)&(Y<hem)
    lv=np.where(u*wd<1.2,-.4,np.where(u<.38,.6,np.where(u*wd<wd-2.2,1.0,1.75)))                                      # 谷 / 影 / 面 / 山
    s.put(k,'burg',0); s.b[k]=lv[k]
    s.b[k&(Y>=hem-2)]-=.6; s.b[k&(Y==hem-6)&(u>=.42)]-=.5                                                     # すその折り返しと縫い目
    s.rect(476,36,110,2,'burg',1.0); hl(s,476,38,110,'burg',.0); s.b[k&(Y>=39)&(Y<43)&(u>=.38)]-=.5; s.b[k&(Y>=39)&(Y<41)]-=.5   # 上の芯地と、つままれた所の影
    for a in top[:-1]: s.rect(int(a)+3,35,2,3,'metal',.9); px(s,int(a)+3,37,'black',1)                         # 環
    s.rect(500,70,3,2,'black',2.4); s.rect(559,95,3,3,'black',1.0); px(s,560,96,'burg',2.0)                    # 継ぎ、ほつれた穴
def booth_back(s,r):
    """ブースの手もと灯(台の左の端から首をのばす)"""
    s.line([481,134,481,120,483,111,489,106,494,105],'metal',.2); s.line([481,133,481,121],'metal',1.4); px(s,481,126,'metal',2.2); px(s,484,110,'metal',1.4); s.rect(480,131,3,3,'black',2.4); hl(s,480,131,3,'black',3.4)
    s.poly([(492,102),(501,105),(500,110),(491,108)],'black',2.6); s.line([492,102,501,105],'black',3.6); s.line([491,108,500,110],'lamp',1,1,True); hl(s,493,109,6,'lamp',3,True); hl(s,494,110,4,'lamp',4,True)
def booth_front(s,r):
    """DJブース。運搬ケースを2つ並べた台(アルミのふち、玉の角、留め金、取っ手、車輪)、ターンテーブル2台、ミキサー、ヘッドホン、前に中古レコードの箱。外形は前の絵のまま"""
    O.booth_front(s,np.random.RandomState(5))
    BK='black'
    # 台: ふた(上)と胴(下)に分かれた運搬ケースが2つ
    s.rect(480,138,100,42,BK,2.0); s.rect(480,138,100,3,BK,1.0)                                               # 天板のひさしの影
    s.rect(478,134,104,4,BK,2.6); hl(s,478,134,104,'metal',1.0); hl(s,478,137,104,'metal',.0); hl(s,478,135,104,BK,3.2)
    for x0,x1 in ((480,530),(530,580)):
        vl(s,x0,138,40,'metal',.9); vl(s,x0+1,138,40,'metal',.0); vl(s,x1-2,138,40,'metal',.0); vl(s,x1-1,138,40,BK,1.0)               # アルミのふち(たて)
        hl(s,x0,152,x1-x0,'metal',.0); hl(s,x0,153,x1-x0,BK,.0); hl(s,x0,154,x1-x0,'metal',.9)                                         # ふたの合わせ目
        hl(s,x0,176,x1-x0,'metal',.9); hl(s,x0,177,x1-x0,'metal',.0)                                                                   # 下のふち
        for cx,cy in ((x0,138),(x1-3,138),(x0,174),(x1-3,174)): s.rect(cx,cy,3,3,'metal',.9); px(s,cx,cy,'metal',1.8); px(s,cx+2,cy+2,'metal',.0)   # 玉の角
        for x in range(x0+8,x1-6,9): px(s,x,140,'metal',.9); px(s,x,175,'metal',.0)                                                   # 鋲
        lx=x0+12 if x0==480 else x1-19
        s.rect(lx,148,7,10,BK,1.0); hl(s,lx,148,7,BK,.0); s.rect(lx+1,150,5,6,'metal',.0); hl(s,lx+1,150,5,'metal',.9); s.rect(lx+3,151,1,4,'metal',1.8); px(s,lx+2,153,BK,1)   # ちょう形の留め金(くぼみの中)
        s.rect(x0,178,x1-x0,2,BK,.0)                                                                           # 台の下のすき間
        for wx in (x0+5,x1-10): s.rect(wx,177,5,3,BK,3.0); hl(s,wx,177,5,'metal',.9); px(s,wx+2,179,'metal',.0)                         # 車輪
    s.rect(521,160,18,6,BK,.0); hl(s,521,165,18,BK,3.0); s.rect(523,162,14,2,'metal',.0); hl(s,523,162,14,'metal',.9)                   # 取っ手(くぼみと棒)
    for x,y,w,h,m,b in((486,160,10,7,'neon',.5),(497,162,12,8,'paper',.3),(509,142,9,9,'teal',.6),(506,165,12,6,'must',.5),(484,168,9,7,'rust',.5),(538,142,10,6,'cream',.3),(541,166,10,6,'navy',1.4),(512,157,9,6,'burg',1.2),(486,142,6,4,'olive',.8)):
        s.rect(x,y,w,h,m,b); hl(s,x,y,w,m,b+.9); vl(s,x+w-1,y+1,h-1,m,b-.6); hl(s,x+2,y+h//2,w-4,'black' if m in('paper','cream','must') else 'paper',b+.2)       # 貼り重ねたステッカー
    ell(s,510,143,517,150,BK,1.6); px(s,513,146,'teal',1.4); px(s,497,162,BK,2.0); px(s,498,162,BK,2.0); px(s,486,160,BK,2.0)          # 角がはがれた所
    for x,y,w in ((534,170,6),(556,160,5),(562,171,7),(548,159,4),(490,156,5),(568,144,6)): hl(s,x,y,w,BK,3.0); hl(s,x+1,y+1,w-2,BK,1.0)   # 運びきず
    # 天板の上: ターンテーブル2台
    for x,lab in((481,'must'),(552,'neon')):
        s.rect(x,128,28,6,'ash',.0); hl(s,x,128,28,'ash',.9); hl(s,x,133,28,BK,1.0); hl(s,x+1,134,3,BK,.4); hl(s,x+24,134,3,BK,.4); vl(s,x,129,4,'ash',.9)
        ell(s,x+1,120,x+22,131,'metal',.0); ell(s,x+2,120,x+21,129,BK,1.7); ell(s,x+4,121,x+19,128,BK,2.5); ell(s,x+5,122,x+18,127,BK,1.6); ell(s,x+9,123,x+14,126,lab,1.2); px(s,x+11,124,'metal',2.4)
        for q in range(x+3,x+21,3): px(s,q,130 if 6<q-x<18 else 129,'metal',.9)                                # 皿のふちの点々
        hl(s,x+5,123,3,'metal',.9); px(s,x+6,122,'metal',.9); hl(s,x+14,127,3,BK,3.4)                           # 盤のつや
        s.rect(x+23,119,4,4,'metal',.0); hl(s,x+23,119,4,'metal',1.8); s.line([x+24,121,x+17,126],'metal',.9); s.rect(x+16,126,2,2,BK,2.6); px(s,x+26,118,'metal',.9); px(s,x+25,122,BK,1)   # アームと、おもり
        px(s,x+2,131,'rust',2,True); vl(s,x+25,125,5,BK,.6); px(s,x+25,127,'metal',1.8); px(s,x+6,131,'metal',.0); px(s,x+8,131,'metal',.0)     # 始動の灯、速さのつまみ
    # ミキサー
    s.rect(513,124,26,10,BK,2.4); hl(s,513,124,26,'metal',.9); vl(s,513,124,10,BK,3.4); vl(s,538,124,10,BK,1.4); s.rect(514,122,24,2,BK,1.8); hl(s,514,122,24,BK,2.8)
    for i,x in enumerate(range(516,537,4)): s.rect(x,120,2,3,'metal',.0); px(s,x,120,['brass','metal','neon','metal','teal','metal'][i],1.8); px(s,x+1,122,BK,1)                 # つまみ
    for i in range(8):
        m=('plant' if i<5 else 'vu' if i<7 else 'rust'); px(s,516+i*2,127,m,3 if i<6 else 1,True); px(s,516+i*2,129,m,3 if i<4 else 1,True)                        # メーター
    hl(s,516,132,14,BK,.3); s.rect(521,131,2,3,'metal',1.8); vl(s,533,126,6,BK,.3); s.rect(532,128,3,2,'metal',1.5); vl(s,536,126,6,BK,.3); s.rect(535,130,3,2,'metal',1.5); px(s,514,125,'metal',.9); px(s,537,133,'metal',.0)
    # ヘッドホン
    s.line([542,133,542,127,544,125,547,125,549,127,549,133],'metal',.4); px(s,544,125,'metal',1.8); px(s,545,125,'metal',1.8); s.rect(540,129,4,5,BK,3.0); s.rect(547,129,4,5,BK,3.0); vl(s,540,129,5,'metal',.9); vl(s,550,129,5,BK,1.0); px(s,541,131,'rust',1.6); px(s,548,131,'rust',1.6)
    s.line([543,134,543,140,546,144,544,149,547,153,545,158],BK,3.2)                                         # くるくるの線
    s.line([508,134,509,138],BK,3.0); s.line([580,136,583,150,582,172,584,180],BK,2.4)                        # 線が台の端から床へ
    # 前に置いた中古レコードの箱
    for i,x in enumerate(range(548,572,2)):
        m=['must','teal','paper','rust','cream','denim','neon','plant','brass','burg','paper','must'][i]; t=151+(i*7)%4; s.rect(x,t,2,10,m,.8); hl(s,x,t,2,m,1.8); vl(s,x+1,t+1,9,m,.0)
    s.poly([(558,147),(567,145),(569,158),(560,160)],'cream',.7); s.line([558,147,567,145],'cream',1.7); s.line([567,146,569,158],'cream',-.3); ell(s,560,148,567,155,BK,2.2); ell(s,563,151,564,152,'rust',1.8); px(s,561,150,BK,3.4)       # 1枚だけ引き出されている
    s.rect(546,160,28,20,'brick',.4); hl(s,546,160,28,'brick',1.4); vl(s,546,160,20,'brick',1.4); vl(s,573,160,20,'brick',-.6); hl(s,546,179,28,'brick',-.6); hl(s,546,168,28,'brick',1.4); hl(s,546,174,28,'brick',-.6)
    for y in (163,170,175):
        for x in range(549,572,5): s.rect(x,y,3,3 if y<175 else 4,BK,1.0); hl(s,x,y,3,BK,.0)                    # 箱の穴(中は暗い)
    s.rect(554,163,11,7,'paper',.3); hl(s,554,163,11,'paper',1.2); hl(s,556,165,7,'neon',1.0); hl(s,556,167,5,'dark',1.2); px(s,559,162,'tee',1.4)
def exit_door(s,r):
    """非常口。緑の灯り、押し棒のついた鉄の扉(わく、鏡板、けり板、ドアクローザー)"""
    s.rect(620,64,20,108,'metal',.0); vl(s,620,64,108,'metal',.9); hl(s,620,64,20,'metal',.9); vl(s,621,65,107,'black',1.0)
    s.rect(622,66,18,106,'black',3.0); hl(s,622,66,18,'black',4.0); vl(s,622,66,106,'black',4.0)
    s.rect(625,70,15,40,'black',2.0); hl(s,625,70,15,'black',1.0); vl(s,625,70,40,'black',1.0); hl(s,626,109,14,'black',4.0)             # 上の鏡板
    s.rect(625,124,15,30,'black',2.0); hl(s,625,124,15,'black',1.0); vl(s,625,124,30,'black',1.0); hl(s,626,153,14,'black',4.0)          # 下の鏡板
    s.poly([(626,71),(640,71),(640,84),(626,98)],'black',3.0); s.poly([(626,125),(640,125),(640,130),(626,140)],'black',3.0)             # 鏡板に、上の灯りがななめに当たる
    s.rect(630,66,10,3,'metal',.0); hl(s,630,66,10,'metal',.9); s.line([631,69,638,73],'metal',.0)                                     # ドアクローザー
    s.rect(624,117,16,3,'metal',.9); hl(s,624,117,16,'metal',1.8); hl(s,624,120,16,'black',1.0); s.rect(625,115,2,7,'metal',.0); px(s,625,115,'metal',.9)   # 押し棒
    s.rect(623,158,17,12,'metal',.0); hl(s,623,158,17,'metal',.9); px(s,624,159,'black',1); px(s,638,159,'black',1); px(s,624,168,'black',1)   # けり板
    for x,y,w in((626,162,4),(631,166,5),(635,160,3)): hl(s,x,y,w,'metal',.9); hl(s,x,y+1,w,'black',1.0)                               # けった跡
    s.rect(627,84,9,12,'paper',.2); hl(s,627,84,9,'paper',1.2); hl(s,629,87,5,'rust',1.0); hl(s,629,90,5,'dark',1.2); hl(s,629,92,3,'dark',1.2); px(s,631,83,'tee',1.2)       # 注意の貼り紙
    s.rect(621,49,19,11,'black',1.6); hl(s,621,49,19,'black',2.8); s.rect(622,50,17,9,'plant',3,True); s.rect(623,51,15,7,'plant',4,True)
    for x,y in((629,52),(628,53),(629,53),(630,53),(629,54),(628,55),(630,55),(627,56),(631,56),(627,54),(631,54)): px(s,x,y,'paper',4,True)
    s.rect(633,52,3,5,'paper',4,True); s.rect(634,53,1,3,'plant',3,True); s.rect(624,54,2,1,'paper',4,True)
    vl(s,630,60,4,'metal',.0)
def rail(s,r):
    """フロアの壁の、飲み物を置く細い棚。置き忘れのコップと瓶"""
    s.rect(350,124,88,3,'wood2',1.0); hl(s,350,124,88,'wood2',1.9); hl(s,350,126,88,'wood2',.2); px(s,350,124,'wood2',2.9); px(s,437,125,'wood2',.2)
    for x in (356,394,431): s.poly([(x,127),(x+4,127),(x,134)],'metal',.0); vl(s,x,127,7,'metal',.9); px(s,x+1,128,'black',1)             # 受け金具
    for x,y,w in((362,124,6),(402,124,9),(420,124,4)): hl(s,x,y,w,'wood2',1.0)                                 # コップの輪じみ
    s.rect(366,117,5,7,'paper',-.6); hl(s,366,117,5,'paper',.4); vl(s,366,117,7,'paper',.4); hl(s,367,121,3,'rust',.2); s.line([369,117,372,111],'neon',.3)   # 氷のとけたコップ
    s.rect(408,115,4,9,'plant',.2); vl(s,408,115,9,'plant',1.4); s.rect(409,110,2,5,'plant',.2); s.rect(408,119,4,3,'cream',-.4); px(s,409,109,'metal',.9)    # 空き瓶
    s.rect(376,121,6,3,'ash',.0); hl(s,376,121,6,'ash',.9); px(s,378,122,'rust',.6); px(s,381,123,'black',1)   # つぶれた缶
    s.rect(424,122,7,2,'paper',-.4); hl(s,424,122,7,'paper',.4); px(s,425,122,'teal',.8)                       # 置かれたフライヤー
def cables(s,r):
    """床をはう線と、それを留めたテープ"""
    s.line([345,26,345,60,347,100,346,150,346,172,352,174,400,175,440,174],'black',.0)
    s.line([346,60,348,100,347,150],'black',2.6)
    for x in (362,388,414,434): s.rect(x,173,5,3,'ash',.0); hl(s,x,173,5,'ash',.9)
    for y in (64,110,150): s.rect(344,y,4,2,'ash',.0); hl(s,344,y,4,'ash',.9)
    s.line([474,175,480,176],'black',2.0); s.line([582,176,586,175],'black',2.0)
    s.line([396,196,402,201],'ash',-.2); s.line([402,196,396,201],'ash',-.2)                                  # 床の立ち位置のしるし(はげかけ)
    s.rect(300,184,9,2,'ash',.0); s.rect(303,183,2,4,'ash',-.3)
def form(s):
    """物を描きおえたあとに、面を形で割る: 壁の上の暗がり、水の跡、物の落ち影(光源から外へ)、床の影"""
    D=s.D; wall=s.M('dark'); wain=s.M('black')&R(0,128,W,FL); fl=s.M('stock')&(Y>=FL)
    D(wall&(Y<30+10*((X-190)/260.)**2)&(Y<44),-1)                                                             # 天井ぎわは、バーから遠いほど深く沈む
    for x,y0,w,l in ((128,26,4,34),(300,24,3,52),(352,40,5,34),(454,22,4,26),(604,24,4,44),(236,26,3,22),(338,60,6,50),(76,30,4,22),(560,40,3,30)):   # 上から伝った水の跡(先が細る)
        D(P([(x,y0),(x+w,y0),(x+w,y0+l*.5),(x+w//2+1,y0+l),(x+w//2,y0+l),(x,y0+l*.6)])&wall,-1)
    # ── バーの棚の光(まんなか 190,90)から外へ落ちる影
    D(sweep(R(84,90,121,128),-7,-2)&wall,-1)                                                                  # ロッカーと上の箱が、左の壁とフライヤーに
    D(sweep(R(248,96,270,128),9,-1)&wall,-1); D(sweep(R(248,128,270,172),9,0)&wain,-1)                        # 冷蔵ケースが右へ
    D(sweep(P([(289,83),(313,84),(313,116),(289,115)]),4,2)&wall,-1)                                          # 額
    D(sweep(R(274,140,330,172),6,-2)&(wall|wain),-1)                                                          # ソファ
    D(sweep(R(332,149,344,172),4,0)&wain,-1)
    D(R(350,127,438,130)&(wall|wain),-1); D(sweep(R(366,110,372,124)|R(408,110,412,124),3,-2)&wall,-1)        # 細い棚の下と、置かれた物
    D(R(118,22,324,25)&wall,-1); D(R(334,26,452,28)&wall,-1)                                                  # ダクトとトラスの下
    # ── 手もと灯(497,110)から外へ
    D(sweep(R(440,88,474,172),-7,-1)&(wall|wain),-1); D(sweep(R(586,88,620,172),5,-1)&(wall|wain),-1)         # スピーカーの山
    D(sweep(R(48,130,80,172),5,-2)&(wall|wain),-1)                                                            # 受付の台(階段の青緑から右へ)
    D((np.hypot((X-393)/78.,(Y-178)/74.)<1)&wall&~R(350,127,438,130),1)                                       # フロアの床の照り返しが、壁の下のほうをうすく持ち上げる
    # ── 床の影。y=195 までで止める
    Q=[[(128,180),(248,180),(256,184),(120,184)],                                                             # カウンターの下
       [(142,180),(154,180),(150,192),(134,192)],[(225,180),(237,180),(246,192),(232,192)],                   # 丸椅子(光から外へ開く)
       [(248,180),(270,180),(282,185),(256,185)],[(84,178),(121,178),(112,183),(74,183)],[(48,180),(80,180),(88,184),(54,184)],   # 冷蔵ケース、ロッカー、受付
       [(274,180),(330,180),(342,186),(284,186)],[(333,179),(343,179),(350,183),(338,183)],                   # ソファ、灰皿
       [(440,180),(474,180),(466,187),(428,187)],[(586,180),(620,180),(632,187),(596,187)],                   # スピーカー
       [(478,180),(582,180),(588,186),(472,186)],[(546,180),(574,180),(578,189),(548,189)]]                   # ブース、レコードの箱
    for q in Q: D(P(q)&fl,-1)
    D(R(0,FL,W,FL+2)&fl,-1)                                                                                   # 壁ぎわ
    r=np.random.RandomState(12)
    for k,(y0,hh) in enumerate(((176,6),(182,8),(190,11),(201,15))):                                          # 黒い床のすれ(長いかたまりを少し)
        for _ in range(5 if k!=2 else 2): x=r.randint(0,CW-40); y=y0+r.randint(1,hh); w=r.randint(8,26); D(R(x,y,x+w,y+1)&fl,1); D(R(x+3,y+1,x+w-5,y+2)&fl,1 if r.rand()<.3 else 0)
def draw():
    s=C3(); r=np.random.RandomState(7); F={}; del FLATS[:]
    K0={k:np.pad(v,((0,0),(0,W-CW))) for k,v in O.draw()[3].items()}                                          # 前の絵の前景の形
    room(s,r); flyers(s,r); stairs(s,r); lockers(s,r); cloak(s,r)
    backbar(s,r); fridge(s,r); F['bar']=keep(s,bar_front,K0['bar'],r)
    sofa(s,r); poster(s,r); rail(s,r); cables(s,r); ashtray(s,r); truss(s,r); curtain(s,r)
    speaker(s,440,r,0); speaker(s,586,r,1); booth_back(s,r); F['booth']=keep(s,booth_front,K0['booth'],r); exit_door(s,r)
    form(s)
    # ── 灯り(段で焼く。網はかけない)
    fl=(Y>=FL); wl=~fl
    Tw=np.zeros((H,W)); Tc=np.zeros((H,W)); Tg=np.zeros((H,W)); Tk=np.zeros((H,W))
    def cone(A,cx,cy,rr,p,sq=1.0,e=1.4): np.add(A,wl*p*np.clip(1-np.hypot(X-cx,(Y-cy)*sq)/rr,0,1)**e,out=A)
    def pool(A,cx,cy,rx,ry,p,e=1.0): np.add(A,fl*p*np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry),0,1)**e,out=A)
    # 1) バーの棚の裏の光(暖かい)。棚のまわりの壁、天板、前の床
    gb=np.clip(1-np.hypot(np.maximum(np.maximum(132-X,X-246),0),np.maximum(np.maximum((54-Y)*1.7,Y-128),0))/30.,0,1); Tw+=wl*1.05*gb**1.3
    Tw[R(126,142,248,FL)]=0                                                                                   # カウンターの前面は逆光で沈む
    Tw[R(134,108,246,138)]=np.minimum(Tw[R(134,108,246,138)],1.0)                                             # 天板の上の物は逆光
    pool(Tw,190,186,118,24,1.25,.7)
    # 2) ブースの手もと灯(暖かい・小さい)。かさの下だけ
    dl=np.hypot(X-497,Y-112); ed_=Y>=107+(X-497)*.22; Tw+=wl*ed_*1.9*np.clip(1-dl/50.,0,1)**1.2+wl*(~ed_)*.5*np.clip(1-dl/20.,0,1)
    Tw[R(478,138,582,FL)]=0; pool(Tw,528,186,70,12,.9,.6)
    # 3) 階段から下りてくる青緑、非常口の緑、冷蔵ケースの白
    cone(Tc,24,120,46,1.0,.8); cone(Tg,631,56,22,1.3,.9); pool(Tg,628,180,16,7,.5); cone(Tk,259,136,26,.9); pool(Tk,258,182,18,8,1.2)
    L=np.where(fl,.5,.3)+Tw+.75*Tc+.6*Tg+.7*Tk
    for (cx,cy,m_) in SPOTS: L+=fl*.8*(np.hypot((X-cx)/46.,(Y-cy)/13.)<1)                                      # スポットの円のまわりの床
    for x0,y0,x1,y1 in FLATS: L[y0:y1,x0:x1]=L[(y0+y1)//2,(x0+x1)//2]                                           # 面ごとに同じ明るさ
    m=s.bake(L)
    # ── 色のついた光: 面で置きかえ、端だけ細い市松
    tint(s,m,gb**1.3*wl*~K0['bar']*~R(126,138,250,FL),'wood2',.3,0,['dark','black'],band=.04)                                               # 棚のまわりの壁は茶に寄る
    tint(s,m,Tw*fl,'wood2',.98,1,['stock'],band=.06)                                                          # 床の暖かいたまりの芯
    tint(s,m,Tc,'teal',.55,0,['black','dark','wood2','metal','ash','paper'],band=.08)
    tint(s,m,Tg,'plant',.5,0,['black','dark','metal','stock'],band=.1); tint(s,m,Tk*fl,'denim',.45,0,['stock'],band=.1)
    st=s.M('stock')&fl
    # 階段の口から床に落ちる光(半円、2段)
    e=np.hypot((X-27)/24.,(Y-174)/17.)
    seam=st&((m-1)%5==0)                                                                                       # 床の継ぎ目は、光の中でも1段暗く残る
    for thr,lv in ((.98,1),(.5,2)): k=st&((e<thr)|((e<thr+.08)&CK)); setlv(m,k,'teal',lv); setlv(m,k&seam,'teal',lv-1)
    for x,y,w in ((20,174,9),(24,177,6),(17,181,5)): setlv(m,R(x,y,x+w,y+1)&st,'teal',3)                       # 濡れた床に、段鼻の光が細く映る
    # スポットの円: 段3つと細い境目
    for (cx,cy,ramp) in SPOTS:
        e=np.hypot((X-cx)/26.,(Y-cy)/7.5)
        for thr,lv in ((.98,1),(.7,2),(.36,3)): k=st&((e<thr)|((e<thr+.1)&CK)); setlv(m,k,ramp,lv); setlv(m,k&seam,ramp,lv-1)
    # 空気の中の筋: 壁の地に、うすい色の帯(面で。網ではなく)
    wallk=s.M('dark','black')&wl
    for (cx,cy,ramp),(sx,sy) in zip(SPOTS,((353,41),(377,41),(433,41))):
        t=np.clip((Y-sy)/(cy-sy),0,1); ax=sx+(cx-sx)*t; hw=3+9*t; d=np.abs(X-ax)
        wk=wallk&(Y>sy)&(Y<128); e=wk&(d<hw)&(m==START['dark']+1); m[e]=START['dark']+2                             # 筋ぜんたいは、壁が1段明るむだけ
        k=wk&(Y<sy+52)&(d<hw*.55)&~((Y>=sy+50)&CK); setlv(m,k,ramp,0)                                              # 灯体に近い所だけ色がつく(芯)
        k=wk&(Y<sy+16)&(d<hw*.55)&~((Y>=sy+14)&CK); setlv(m,k,ramp,1)
    # ミラーボールの点(壁・天井・床の地にだけ)
    bx,by,br=BALL; ok=np.isin(s.m,[START[n] for n in('dark','black','stock','burg')])&~s.fix; rr=np.random.RandomState(3)
    for q,R_ in enumerate((24,40,58,78,100,124,150,178,208,240,274)):                                                       # 輪になって広がる
        n=int(R_/3.4); ph=q*.37
        for i in range(n):
            a=ph+i*2*np.pi/n+rr.uniform(-.04,.04); x=int(bx+R_*np.cos(a)*1.25); y=int(by+R_*np.sin(a)*.8)
            if not(4<=x<CW-6 and 12<=y<H-3) or (124<x<274 and y<FL) or rr.rand()<.45: continue
            fl_=y>=FL; lv=3 if q<3 else 2 if q<8 else 1
            for dy,dx,d in (((0,0,0),(0,1,0),(0,2,1),(0,3,1),(1,1,1),(1,2,2)) if fl_ else ((0,0,0),(0,1,1),(1,0,1),(1,1,2)) if q<5 else ((0,0,0),(0,1,1))):
                if ok[y+dy,x+dx] and lv-d>=1: m[y+dy,x+dx]=START['metal']+lv-d
    return s,L,m[:,:CW],{k:v[:,:CW] for k,v in F.items()}
def front(m,k): return np.where(k,m,0)                # 前景の切り出し(バー: F['bar']、ブース: F['booth'])。今回は書き出さない
def check(m):
    """番号がすべて palette の範囲にあり、使ってはいけない材質が入っていないこと"""
    assert m.shape==(H,CW) and m.min()>=1 and m.max()<=5*len(NAMES),(m.shape,m.min(),m.max())
    used=sorted({NAMES[(int(v)-1)//5] for v in np.unique(m)}); assert not set(used)&set(BAN),used; return used
if __name__=='__main__':
    import sys,json,os
    s,L,m,F=draw(); used=check(m)
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); from fine_rooms import fine; m=fine('club',m); check(m); save(m,O+'/club.png'); save(front(m,F['bar']|F['booth']),O+'/club_front.png'); json.dump(INFO,open(O+'/club.json','w'),separators=(',',':'))
        print(m.shape,int(m.min()),int(m.max()),used,json.dumps(INFO)); sys.exit()
    D='/private/tmp/claude-503/s/627999617983/scratchpad/ama/club'; os.makedirs(D,exist_ok=True); out=sys.argv[1] if len(sys.argv)>1 else D+'/club.png'; full=m.copy(); b=os.path.splitext(out)[0]
    if len(sys.argv)>2:
        for n,x,y,w,h in THINGS: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
        for x,y,w,h in PULSE+FLICKER: full[y,x:x+w]=full[y+h-1,x:x+w]=START['rainco']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['rainco']+3
    view(full,3).save(out); view(full[:,:330],3).save(b+'_L.png'); view(full[:,310:],3).save(b+'_R.png'); view(full,1).save(b+'_x1.png')
    view(np.hstack([front(m,F['bar'])[100:,110:270],front(m,F['booth'])[100:,470:590]]),3).save(b+'_front.png'); print(out,int(m.min()),int(m.max()),used)
