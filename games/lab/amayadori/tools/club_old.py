"""地下のクラブ(小箱)の店内。雨の夜、客の少ない平日。shop.py / furugi.py と同じ「塗り→灯りで段を決める→ディザ」。幅 640×216、床の線 y=172。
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
DM=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]+.47                # 0〜1 の網
BAN=('c_top','c_in','c_bot','c_hat','c_shoe')
FM=['paper','cream','neon','teal','rust','must','burg','navy','ash','brick','olive','sand','paper','cream']
def tint(s,m,T,ramp,shift=0,thr=.3,spread=.7,only=None):
    """色のついた光 T が強い所を、網で光の色の材質に置きかえる(段はそのまま)。"""
    k=(m>0)&~s.fix&(T>thr+DM*spread)
    if only: k&=np.isin(s.m,[START[n] for n in only])
    m[k]=START[ramp]+np.clip((m[k]-1)%5+shift,0,4)
def layer(s,fn,*a):
    """fn が描いた所だけの形(マスク)を返す。前景を別の絵に切り出すため"""
    old=s.m.copy(); s.m[:]=-1; fn(s,*a); k=s.m!=-1; s.m=np.where(k,s.m,old); return k
def sh(s,x,y,w,h,d): s.b[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]-=d
def px(s,x,y,m,b,fix=False): s.rect(x,y,1,1,m,b,fix)
def ell(s,x0,y0,x1,y1,m,b,fix=False): s.poly((x0,y0,x1,y1),m,b,fix,ell=True)
def room(s,r):
    """打ち放しの壁、黒く塗った腰、低い天井、黒い床"""
    s.rect(0,0,W,FL,'dark',1.2); s.rect(0,0,W,10,'black',1.0); s.rect(0,10,W,1,'black',.1)
    for x in range(58,CW,64): s.rect(x,11,1,117,'dark',.6)                                                  # 型枠の継ぎ目
    for y in (48,90): s.rect(0,y,W,1,'dark',.7)
    for y in (30,70,110):
        for x in range(26,CW,32): px(s,x,y,'dark',.2)                                                       # セパ穴
    for _ in range(46): x=r.randint(0,CW-14); y=r.randint(14,124); sh(s,x,y,r.randint(4,16),1,.4)           # コンクリのむら
    for x,y,w,h in((128,11,3,30),(300,11,2,52),(352,26,4,40),(454,11,3,24),(604,11,3,44),(236,11,2,20),(338,60,6,50)): sh(s,x,y,w,h,.35)   # 上から伝った水の跡
    for _ in range(14): x=r.randint(0,CW-6); y=r.randint(52,120); s.rect(x,y,r.randint(2,5),1,'dark',2.0)   # はがしたテープの跡
    s.rect(0,128,W,FL-128,'black',1.7); s.rect(0,128,W,1,'black',2.6)                                       # 腰から下は黒いペンキ
    for _ in range(60): x=r.randint(0,CW-10); y=r.randint(131,167); s.rect(x,y,r.randint(2,9),1,'black',2.7 if r.rand()<.4 else .9)   # 靴と機材のすり傷
    for _ in range(9): x=r.randint(0,CW-10); s.rect(x,r.randint(128,131),r.randint(3,8),r.randint(2,5),'dark',1.3)                   # ペンキのはげ
    s.rect(0,FL-4,W,4,'black',.8); s.rect(0,FL-4,W,1,'black',2.0)
    # 天井: ダクトと電線管
    s.rect(0,11,W,1,'metal',-.3)
    s.rect(118,13,206,9,'metal',-.1); s.rect(118,21,206,1,'metal',.7); s.rect(118,13,206,1,'black',.4)
    for x in range(118,324,41): s.rect(x,12,3,11,'metal',.5); s.rect(x,22,3,1,'metal',1.2)
    s.rect(206,22,22,3,'metal',.1)
    for x in range(208,227,3): s.rect(x,23,1,2,'black',.2)                                                  # 吹き出し口
    for x in (150,290): s.rect(x,10,1,3,'black',.4)
    for x in (88,268,474,560): px(s,x,12,'brass',.6); px(s,x,13,'brass',1.2)                                # スプリンクラー
    # 床
    s.rect(0,FL,W,H-FL,'stock',.8)
    yy=FL
    for k,hh in enumerate((4,6,8,11,15)):
        s.rect(0,yy,W,1,'stock',.4); off=(k*47)%80
        for x in range(-off,CW,92+k*14): s.rect(x,yy,1,hh,'stock',.5)
        for _ in range(15): x=r.randint(0,CW-40); s.rect(x,yy+r.randint(1,hh),r.randint(6,28),1,'stock',1.6)   # 黒い床のすれ
        yy+=hh
    for cx,cy,rx,ry in((300,196,14,3),(402,190,20,3),(458,206,12,2),(96,202,10,2),(520,192,16,3),(360,208,9,2)):   # こぼれた酒の染み
        k=(np.hypot((X-cx)/rx,(Y-cy)/ry)<1)&(Y>=FL); s.b[k]-=.45
    for x,y in((372,193),(376,196),(414,205),(418,203),(310,186),(440,197),(236,204),(150,198)): px(s,x,y,'stock',.2)      # ガムの跡
def stairs(s,r):
    """上の通りへ戻る階段の口。上から青緑のネオンが下りてくる"""
    s.rect(2,56,44,FL-56,'black',2.1); s.rect(2,56,44,1,'metal',.7); s.rect(2,56,1,FL-56,'metal',.2); s.rect(45,56,1,FL-56,'black',1.0)
    s.rect(6,60,36,FL-60,'black',0,True)
    s.poly([(6,60),(14,66),(14,98),(6,172)],'dark',3,True); s.poly([(42,60),(34,66),(34,98),(42,172)],'dark',2,True)
    for y in range(70,170,9): s.line([6,y+6,14,66+(y-66)*.32],'dark',2,1,True); s.line([42,y+6,34,66+(y-66)*.32],'dark',1,1,True)       # 壁のタイルの目地                # 階段室の両の壁
    s.poly([(6,60),(42,60),(34,66),(14,66)],'black',2,True)
    yb=172; cx=24
    for i,hh in enumerate((9,8,8,7,7,6,6,5,5,4,4,3,3)):
        t=i/12.; y1=yb-hh; hw=int(round(18-8*t)); lv=min(3,int(t*3.6))
        s.rect(cx-hw,y1,2*hw,hh,'teal',max(0,lv-1),True); s.rect(cx-hw,y1,2*hw,1,'teal',min(4,lv+1),True)
        if i<8: s.rect(cx-hw,y1+1,2*hw,1,'teal',max(0,lv-1) if i%2 else lv,True)
        if i in (1,4,6): s.rect(cx-hw+3+i,y1,4,1,'teal',max(0,lv-1),True)                                    # 欠けた段鼻
        yb=y1
    s.rect(14,66,20,yb-66,'night',1,True); s.rect(14,66,20,1,'teal',4,True); s.rect(14,66,1,yb-66,'teal',3,True); s.rect(33,66,1,yb-66,'teal',3,True); s.rect(15,67,1,yb-67,'teal',1,True); s.rect(32,67,1,yb-67,'teal',1,True)    # 上の口: 門のネオンを裏から見る
    s.rect(16,67,16,1,'teal',2,True)
    for x,y,l in((19,69,6),(22,74,8),(26,70,5),(28,78,7),(20,84,6),(24,88,5)): s.rect(x,y,1,l,'night',3,True)                        # 口の向こうの雨
    s.rect(16,yb-4,16,4,'teal',2,True); s.rect(16,yb-4,16,1,'night',2,True)
    s.line([7,150,14,90],'teal',2,1,True); s.line([41,150,34,90],'teal',1,1,True); s.line([7,151,14,91],'black',1,1,True); s.line([41,151,34,91],'black',1,1,True)             # 手すり
    for y in (146,120,98): s.rect(7+(150-y)//9,y,1,4,'black',1,True)
    for x in range(6,42,6): s.rect(x,FL-2,3,2,'must',1.4); s.rect(x+3,FL-2,3,2,'black',.6)                                             # 段の縁のしま
    s.rect(13,42,22,11,'black',1.6); s.rect(13,42,22,1,'black',2.8); s.poly([(19,50),(29,50),(24,44)],'teal',3,True); s.rect(22,50,5,1,'teal',2,True)   # 上向きの矢印
    s.rect(15,53,1,3,'metal',.2); s.rect(32,53,1,3,'metal',.2)
    px(s,44,118,'metal',1.6); s.rect(43,119,2,6,'metal',.6)                                                  # 開けたままの扉の金具
def cloak(s,r):
    """受付の小さな台。スタンプ台、ドリンクチケットの箱"""
    sh(s,47,178,34,3,.9)
    s.rect(50,146,28,34,'wood2',1.0); s.rect(48,143,32,4,'wood2',1.7); s.rect(48,143,32,1,'wood2',2.9); s.rect(48,146,32,1,'wood2',.5); sh(s,50,147,28,2,.6)
    s.rect(50,147,1,33,'wood2',1.9); s.rect(64,150,1,28,'wood2',.3); s.rect(65,150,1,28,'wood2',1.7); s.rect(50,176,28,4,'wood2',.4)
    s.rect(53,152,10,16,'paper',.5); s.rect(53,152,10,1,'paper',1.4); s.rect(55,155,6,1,'neon',.9)                                    # 料金の貼り紙
    for y in (158,161,164): s.rect(55,y,5+(y%3),1,'dark',1.2)
    px(s,53,152,'tee',1.6); px(s,62,152,'tee',1.6); s.poly([(60,168),(63,168),(63,165)],'wood2',1.0)
    s.rect(68,156,7,5,'teal',.5); s.rect(70,163,6,4,'must',.5); s.rect(67,170,8,3,'neon',.3); px(s,74,156,'wood2',1.0)                 # ステッカー
    s.rect(51,135,13,8,'ash',.4); s.rect(51,135,13,1,'ash',1.6); s.rect(51,135,1,8,'ash',1.2); s.rect(52,138,11,1,'ash',-.5); px(s,57,140,'brass',1.2)    # チケットの箱
    s.rect(53,130,3,5,'rainco',.5); s.rect(54,129,3,2,'rainco',1.0); s.rect(58,131,4,4,'neon',.6); s.rect(58,131,4,1,'neon',1.4); px(s,60,133,'black',1)  # ドリンクチケットの束
    s.rect(66,141,8,2,'navy',1.2); s.rect(67,141,6,1,'burg',1.8)                                             # スタンプ台
    s.rect(75,136,3,5,'wood',1.2); s.rect(75,136,1,5,'wood',2.2); s.rect(74,141,5,2,'wood',.6); px(s,76,135,'wood',2.4)                # スタンプ
def flyers(s,r):
    """貼り重ねたフライヤー(外の壁と同じ)。古いものほど暗く、角がめくれている"""
    L=[]
    for i in range(30):
        w=r.randint(9,15); h=r.randint(11,17); x=r.randint(50,121-w); y=r.randint(54,96-h) if i%5 else r.randint(96,128-h)
        if y>=92 and x+w>82: x=r.randint(50,82-w)
        L.append((x,y,w,h))
    for i,(x,y,w,h) in enumerate(L):
        m=FM[r.randint(len(FM))]; b=.15+.6*i/len(L)+r.uniform(-.1,.1); lt=m in('paper','cream','sand','ash'); ink=('black',1.0) if lt else ('paper',b+.3)
        s.rect(x,y,w,h,m,b); s.rect(x,y,w,1,m,b+.7); s.rect(x+w-1,y+1,1,h-1,m,b-.5); s.rect(x+1,y+h,w,1,'dark',.3)
        k=r.randint(5)
        if k==0: ell(s,x+2,y+2,x+w-3,y+w-3,'neon' if lt else 'cream',b+.3)
        elif k==1: s.rect(x+2,y+2,w-4,4,*ink); s.rect(x+2,y+7,w-6,1,*ink)
        elif k==2: s.poly([(x+2,y+h-3),(x+w//2,y+3),(x+w-3,y+h-3)],'teal' if m!='teal' else 'must',b+.3)
        elif k==3:
            for q in range(3): s.rect(x+2+q*3,y+2,2,h-7,['burg','navy','must','teal'][(i+q)%4],b+.2)
        else: ell(s,x+3,y+3,x+w-4,y+w-2,'black',1.0); ell(s,x+w//2-1,y+w//2,x+w//2+1,y+w//2+2,'rust',1.4)
        for q in (h-5,h-3): s.rect(x+2,y+q,w-4-(q%4),1,*ink)
        c=r.randint(4)
        if c==0: s.rect(x+w-3,y+h-3,3,3,'dark',1.0); px(s,x+w-3,y+h-3,m,b+1.0)                              # めくれた角
        if c==1: s.rect(x,y,2,2,'dark',1.0)
        if r.rand()<.5: s.rect(x+w//2-1,y-1,3,2,'tee',.4)                                                    # テープ
    s.rect(86,60,10,3,'dark',1.0); s.rect(108,84,7,5,'dark',1.1)                                             # 破り取られた所
def lockers(s,r):
    """コインロッカー。へこみ、さび、鍵の札"""
    sh(s,83,176,40,3,.9); sh(s,120,100,3,76,.4)
    s.rect(84,98,37,80,'metal',-.5); s.rect(84,98,37,1,'metal',1.0); s.rect(84,98,1,80,'metal',.5); s.rect(120,98,1,80,'metal',-.6)
    for c in range(3):
        for q in range(4):
            x=85+c*12; y=100+q*19; s.rect(x,y,11,18,'metal',-.15); s.rect(x,y,11,1,'metal',.8); s.rect(x,y+17,11,1,'metal',-.9); s.rect(x+10,y,1,18,'metal',-.8)
            for v in (3,5,7): s.rect(x+2,y+v,5,1,'metal',-1.0)                                                # 通気の切りこみ
            s.rect(x+7,y+10,3,4,'black',1.0); s.rect(x+2,y+12,3,2,'paper',-.6)                               # 鍵穴、番号札
            if (c*5+q*3)%4!=1: px(s,x+8,y+11,'brass',1.6); s.rect(x+8,y+13,2,3,'rainco' if (c+q)%2 else 'brick',.5)   # 鍵が差さっている=空き
    s.rect(97,138,11,18,'black',.4); s.rect(97,138,2,18,'metal',1.4); s.rect(99,150,7,6,'navy',.6); s.rect(99,150,7,1,'navy',1.5)    # 半開きの扉、中の忘れ物
    for x,y in((88,174),(92,175),(110,173),(117,175),(86,170),(104,176),(118,168),(113,176)): px(s,x,y,'rust',.9)                  # 足もとのさび
    sh(s,111,121,6,5,.5); px(s,112,121,'metal',1.6); s.rect(87,104,5,4,'neon',.3); s.rect(111,144,6,3,'paper',.2); s.rect(100,104,4,4,'teal',.5)   # へこみ、ステッカー
    s.rect(86,176,3,2,'black',.6); s.rect(116,176,3,2,'black',.6)
    s.rect(88,90,20,8,'sand',.4); s.rect(88,90,20,1,'sand',1.3); s.rect(97,90,2,8,'cream',.2); s.rect(110,93,9,5,'black',1.6); s.rect(110,93,9,1,'black',2.6); s.rect(112,91,5,2,'black',1.6)   # 上に段ボールと忘れ物の帽子
def backbar(s,r):
    """バーの背の棚。裏から照らされた瓶の列、グラス"""
    s.rect(132,54,114,84,'wood2',.6); s.rect(132,54,114,1,'wood2',1.8); s.rect(132,54,2,84,'wood2',1.3); s.rect(244,54,2,84,'wood2',.1)
    for row in range(3):
        y0=58+row*23; yy,xx=np.mgrid[y0:y0+20,135:243]; g=np.clip((yy-y0-5)/9.,0,1.6)+.15+(yy>=y0+18)*1.2+BAY[yy%4,xx%4]*.7
        s.m[y0:y0+20,135:243]=START['lamp']; s.b[y0:y0+20,135:243]=np.clip(np.floor(g+.47),0,3); s.fix[y0:y0+20,135:243]=True
        s.rect(132,y0+20,114,3,'wood2',.2); s.rect(132,y0+20,114,1,'wood2',1.2,True)
        base=y0+20; x=137; end=241 if row<2 else 200
        while x<end-4:
            if r.rand()<.1: x+=r.randint(4,8); continue                                                     # 抜けた所
            w=int(r.choice([4,5,5,6])); h=r.randint(11,17); m=['rust','plant','brass','teal','burg','night','must','wood','olive','brick','paper','black','plant','rust'][r.randint(14)]; lv=2 if m not in('black','night','burg') else 1
            if m=='paper': lv=3
            top=base-h; s.rect(x,top+5,w,h-5,m,lv,True); s.rect(x+1,top+4,w-2,1,m,lv,True); s.rect(x+w//2-1,top,2,5,m,max(0,lv-1),True)
            s.rect(x,top+5,1,h-5,m,min(4,lv+1),True); s.rect(x+w-1,top+5,1,h-5,m,max(0,lv-1),True); s.rect(x+w//2-1,top,2,1,'black' if r.rand()<.6 else 'brass',1,True)
            if r.rand()<.75: s.rect(x,base-7,w,r.randint(3,5),'cream' if r.rand()<.6 else 'black',1,True)      # ラベルは光を通さない
            if r.rand()<.3: lvl=base-r.randint(6,h-4); s.rect(x+1,top+5,w-2,max(0,lvl-top-5),m,min(4,lv+1),True)   # 減った酒の上は明るい
            x+=w+int(r.choice([1,1,2]))
    for q in range(2):                                                                                       # 下の段の右はグラス
        for x in range(204,240,6):
            y=118-q*7; s.rect(x,y,1,6,'paper',3,True); s.rect(x+4,y,1,6,'paper',2,True); s.rect(x,y+5,5,1,'paper',2,True); s.rect(x+1,y,3,1,'lamp',3,True)
    s.rect(132,127,114,11,'wood2',.3); s.rect(132,127,114,1,'wood2',1.6)                                     # 作業台
    s.rect(138,121,12,6,'metal',.4); s.rect(138,121,12,1,'metal',1.8); s.rect(222,122,9,5,'tee',.3); s.rect(222,122,9,1,'tee',1.2)    # 氷の入れ物、ふきん
    s.line([133,54,133,44,150,40,150,13],'black',1.6)                                                        # 棚の灯りの線が天井へ
def fridge(s,r):
    """冷蔵ケース(バーの右の端)。中だけが冷たく白い"""
    sh(s,247,178,24,3,.9); sh(s,270,104,3,74,.4)
    s.rect(248,96,22,84,'black',2.0); s.rect(248,96,22,1,'black',3.2); s.rect(248,96,1,84,'black',2.8); s.rect(269,96,1,84,'black',1.0)
    s.rect(250,98,18,5,'denim',1,True); s.rect(252,99,9,2,'denim',2,True); s.rect(263,99,3,2,'rust',2,True)
    s.rect(251,104,17,64,'denim',1,True); s.rect(251,104,17,2,'denim',3,True); s.rect(251,106,17,1,'denim',2,True)
    for i,y in enumerate((120,134,148,162)):
        s.rect(251,y,17,1,'black',1,True); x=252
        while x<266:
            m,lv=[('plant',2),('brass',2),('rust',2),('paper',3),('teal',2),('must',2)][r.randint(6)]
            if r.rand()<.2 or (i==3 and x>258): x+=4; continue                                               # 売れて空いた所
            h=r.randint(7,11); s.rect(x,y-h+2,3,h-2,m,lv,True); px(s,x+1,y-h,m,lv-1,True); px(s,x+1,y-h+1,m,lv-1,True); s.rect(x,y-4,3,2,'cream',1,True); x+=4
    for i in range(22): px(s,265-i//3,108+i,'denim',2,True)                                                   # ガラスの反射
    s.rect(267,122,1,22,'metal',2,True); s.rect(250,170,18,7,'black',1.2)
    for y in (172,174): s.rect(252,y,14,1,'black',.2)
    s.rect(249,178,3,2,'black',.6); s.rect(266,178,3,2,'black',.6); s.rect(253,150,6,5,'must',1,True); s.rect(254,152,4,1,'black',1,True)    # 値段の札
def bar_front(s,r):
    """カウンター(天板から下)と、天板の上の物、椅子。店員の腰から下を隠す前景"""
    sh(s,126,178,124,3,.9)
    s.rect(128,142,118,38,'wood2',1.0); s.rect(126,138,122,4,'wood',1.3); s.rect(126,138,122,1,'wood',2.6); s.rect(126,141,122,1,'wood',.3); sh(s,128,142,118,3,.6)
    for x in range(128,246,12): s.rect(x,145,1,31,'wood2',.3); s.rect(x+1,145,1,31,'wood2',1.7)
    s.rect(128,176,118,4,'wood2',.3); sh(s,128,166,118,10,.3)
    for x,y,w in((140,168,8),(170,171,5),(196,167,10),(214,170,6),(234,168,7)): s.rect(x,y,w,1,'wood2',2.0)                          # けられた所
    s.rect(128,172,118,1,'brass',.4)
    for x in (130,160,190,220,243): s.rect(x,172,2,3,'brass',-.2); px(s,x+3,172,'brass',1.6)                                          # 足かけの真鍮
    s.rect(182,147,16,19,'paper',.4); s.rect(182,147,16,1,'paper',1.4); s.rect(185,150,10,2,'burg',.8)                                # 飲み物の表
    for y in (154,157,160,163): s.rect(185,y,7+(y%4),1,'dark',1.2); px(s,195,y,'burg',.9)
    s.rect(189,146,3,2,'tee',1.4); s.poly([(182,166),(185,166),(182,163)],'wood2',1.0)
    s.rect(206,150,7,6,'teal',.4); s.rect(215,153,9,5,'neon',.3); s.rect(209,158,8,5,'cream',.3); s.rect(165,151,8,4,'must',.4); px(s,223,153,'wood2',1.0)   # ステッカー
    # 天板の上: ビールサーバー
    s.rect(136,136,17,2,'metal',.3); s.rect(136,136,17,1,'metal',1.5); s.rect(142,118,5,18,'metal',.8); s.rect(142,118,1,18,'metal',2.2); s.rect(146,118,1,18,'metal',0)
    s.rect(141,116,7,2,'metal',1.6); s.rect(138,122,4,2,'metal',1.4); s.rect(138,124,1,3,'metal',.8); s.rect(138,113,2,9,'black',2.2); px(s,138,113,'brass',1.6)
    s.rect(147,122,4,2,'metal',1.4); s.rect(150,124,1,3,'metal',.8); s.rect(150,112,2,10,'rust',1.2); px(s,150,112,'rust',2.4); px(s,138,131,'paper',.6); px(s,138,134,'paper',.2)   # 泡のしずく
    # 重ねたコップ、ストロー
    s.rect(157,125,6,13,'paper',.2); s.rect(157,125,1,13,'paper',1.2)
    for y in range(125,138,2): s.rect(156,y,8,1,'paper',.9)
    s.rect(166,131,5,7,'black',2.0); s.rect(166,131,5,1,'black',3.0)
    for x,m in((166,'neon'),(168,'paper'),(170,'teal')): s.line([x,131,x+(x-168),124],m,.6)
    # 店員の立つ所(x=181〜211)は空けておく。右に瓶が3本、灰皿、心づけの瓶
    for x,m,h in((215,'plant',15),(221,'brass',17),(227,'rust',14)):
        s.rect(x,138-h+5,4,h-5,m,1.0); s.rect(x,138-h+5,1,h-5,m,2.2); s.rect(x+1,138-h,2,5,m,.6); s.rect(x+1,138-h-2,2,2,'metal',1.4); px(s,x+3,138-h-2,'metal',1.4); s.rect(x,131,4,3,'cream',.6)
    ell(s,233,134,243,138,'metal',.5); s.rect(234,134,9,1,'metal',1.8); s.rect(236,133,4,1,'paper',1.0); px(s,240,133,'rust',1.0)
    s.rect(173,131,5,7,'paper',-.2); s.rect(173,131,5,1,'paper',1.4); s.rect(174,135,3,2,'brass',.8); px(s,173,133,'paper',1.2)
    # 丸椅子(2つ。片方は座面が破れてテープ)
    for x,tape in((148,False),(231,True)):
        sh(s,x-6,178,14,2,.8); s.rect(x,153,2,24,'metal',.3); s.rect(x,153,1,24,'metal',1.4); s.rect(x-5,165,12,1,'metal',.8); s.rect(x-5,165,1,12,'metal',.2); s.rect(x+6,165,1,12,'metal',.2)
        s.rect(x-5,177,3,2,'black',1.0); s.rect(x+4,177,3,2,'black',1.0); s.rect(x-6,149,14,4,'burg',1.0); s.rect(x-5,148,12,1,'burg',2.2); s.rect(x-6,152,14,1,'burg',.1)
        if tape: s.rect(x-1,148,5,4,'black',2.4); px(s,x+4,150,'sand',.8)
def sofa(s,r):
    """古いソファ。すり切れ、テープの継ぎ、へたった座面"""
    sh(s,273,178,58,3,.9)
    s.rect(279,140,46,18,'burg',.3); s.rect(280,139,44,1,'burg',1.6); s.rect(279,140,46,1,'burg',1.1); s.rect(301,141,1,16,'burg',.1)
    for x in (289,313): px(s,x,147,'burg',-.2); px(s,x+1,148,'burg',1.8)                                       # ボタン
    s.rect(274,148,7,29,'burg',.6); s.rect(275,147,5,1,'burg',1.8); s.rect(274,148,1,29,'burg',1.2); s.rect(323,148,7,29,'burg',.4); s.rect(324,147,5,1,'burg',1.6); s.rect(329,148,1,29,'burg',.2)
    s.rect(281,157,20,8,'burg',.7); s.rect(281,157,20,1,'burg',1.6); s.rect(302,156,21,9,'burg',.8); s.rect(302,156,21,1,'burg',1.8); s.rect(286,158,10,1,'burg',.3)    # 左の座面はへたって低い
    s.rect(281,165,42,11,'burg',.1); s.rect(281,165,42,1,'burg',.1); s.rect(281,175,42,1,'burg',0)
    s.rect(281,164,42,1,'burg',-.3); s.rect(279,156,46,1,'burg',-.2); s.rect(307,155,7,4,'black',2.6); s.rect(307,155,7,1,'black',3.4); s.rect(290,168,5,2,'sand',.4); px(s,291,167,'sand',.8); px(s,318,170,'sand',.3); sh(s,283,159,8,3,.4)     # テープ、破れからのぞく中身
    for x,y in((276,160),(277,166),(326,158),(310,172),(296,171)): px(s,x,y,'burg',1.5)
    for x in (276,326): s.rect(x,177,3,3,'wood2',1.0)
    s.rect(316,153,5,3,'paper',.5); s.rect(316,153,5,1,'paper',1.4); px(s,318,154,'neon',.8)                   # 置き忘れたフライヤー
def poster(s,r):
    """ソファの上の、色のあせた額。少し傾いている"""
    px(s,301,78,'metal',1.2); s.line([301,78,292,83],'black',2.2); s.line([301,78,311,84],'black',2.2)
    s.poly([(289,83),(313,84),(313,116),(289,115)],'black',2.6); s.line([289,83,313,84],'black',3.6); s.poly([(291,85),(311,86),(311,114),(291,113)],'ash',.3)
    ell(s,295,89,307,101,'burg',.9); ell(s,298,92,304,98,'ash',.3); s.rect(294,104,14,1,'dark',1.6); s.rect(294,107,10,1,'dark',1.6); s.rect(294,110,12,1,'burg',.6)
    for i in range(12): px(s,309-i//2,87+i,'ash',1.3)                                                         # ガラスの反射
    sh(s,291,85,20,3,.4); s.rect(292,112,5,2,'ash',-.5)                                                        # 上のふちの影、しみ
def ashtray(s,r):
    """灰皿スタンド。消し忘れの1本"""
    sh(s,331,178,14,2,.8); s.rect(337,152,2,25,'metal',.3); s.rect(337,152,1,25,'metal',1.5); s.rect(332,149,12,3,'metal',.6); s.rect(332,149,12,1,'metal',2.0); s.rect(333,152,10,1,'metal',-.3)
    s.rect(333,177,10,2,'metal',.1); s.rect(333,177,10,1,'metal',1.2); s.rect(338,148,3,1,'paper',1.2); px(s,341,148,'lamp',2,True); px(s,334,148,'paper',.4)
    for i in range(0,30,2): px(s,341+int(round(2.2*np.sin(i/4.))),146-i,'ash',.2-i*.02)                       # 細い煙
def truss(s,r):
    """照明のトラス、スポット3台、ミラーボール"""
    s.rect(334,13,118,1,'metal',.3); s.rect(334,24,118,1,'metal',1.0); s.rect(334,25,118,1,'black',.6)
    for x in range(334,450,10): s.line([x,13,x+5,24],'metal',.1); s.line([x+5,24,x+10,13],'metal',.4)
    for x in (334,451): s.rect(x,13,1,12,'metal',.8)
    for x in (344,442): s.rect(x,10,2,3,'metal',.2)
    s.line([452,20,460,24,470,22,478,30,478,40],'black',1.8)                                                 # ブースへ垂れる線
    for cx,m,dx in((352,'teal',1),(374,'neon',3),(434,'teal',-1)):
        s.rect(cx-1,25,3,3,'metal',.6); s.poly([(cx-4,28),(cx+4,28),(cx+5+dx,39),(cx-5+dx,39)],'black',2.2); s.line([cx-4,28,cx-5+dx,39],'black',3.4); s.rect(cx-4,28,9,1,'metal',.6)
        s.rect(cx-5+dx,39,11,2,m,3,True); s.rect(cx-3+dx,39,7,1,m,4,True); s.rect(cx-6+dx,38,1,4,'black',2.6); s.rect(cx+6+dx,38,1,4,'black',1.4); px(s,cx+2,31,'metal',1.0); px(s,cx+2,34,'metal',.4)
    s.rect(413,25,2,2,'metal',.6); s.poly([(410,27),(417,27),(414,34),(409,32)],'black',2.4); s.rect(409,32,5,2,'paper',2,True)      # ミラーボールへ向けた小さな灯り
    bx,by,br=BALL; s.line([bx,25,bx,by-br],'metal',.6); s.rect(bx-2,by-br-2,5,2,'metal',.8)
    d=np.hypot(X-bx,Y-by); q=d<br+.3; u=np.floor(np.arcsin(np.clip((Y-by)/(br+.5),-1,1))*4.2); v=np.floor(np.arcsin(np.clip((X-bx)/np.maximum(np.sqrt(np.maximum((br+.5)**2-(Y-by)**2,1)),1),-1,1))*4.2)
    lv=((u*3+v*5+u*v)%3)+(X>bx-2)*(Y<by+3)*1-(d>br-2)*1
    s.m[q]=START['metal']; s.b[q]=np.clip(lv,0,3)[q]; s.fix[q]=True
    for x,y in((bx+4,by-5),(bx-6,by+2),(bx+7,by+4)): px(s,x,y,'paper',4,True)
    x,y=bx+4,by-5; px(s,x-1,y,'paper',3,True); px(s,x+1,y,'paper',3,True); px(s,x,y-1,'paper',3,True); px(s,x,y+1,'paper',3,True)
def speaker(s,x,r,k):
    """スピーカーの山。下が低音の箱、上に中高音。締め帯、角の金具、すれ"""
    sh(s,x-2,178,38,3,1.0)
    s.rect(x,130,34,48,'black',2.0); s.rect(x,130,34,1,'black',3.3); s.rect(x,130,1,48,'black',2.9); s.rect(x+33,130,1,48,'black',1.0); s.rect(x,177,34,1,'black',1.0)
    s.rect(x+3,134,28,40,'black',1.3); ell(s,x+5,138,x+29,162,'black',3.2); ell(s,x+6,139,x+28,161,'black',2.0); ell(s,x+7,140,x+27,160,'ash',.6); ell(s,x+9,142,x+25,158,'ash',.0); ell(s,x+11,144,x+23,156,'ash',.5); ell(s,x+13,146,x+21,154,'black',2.6); ell(s,x+14,147,x+19,152,'black',3.7)
    for a in np.linspace(3.5,4.6,7): px(s,int(x+17+10.5*np.cos(a)),int(150+10.5*np.sin(a)),'metal',1.6)       # コーンのふちの反射
    s.rect(x+7,166,20,5,'black',.3); s.rect(x+7,166,20,1,'black',2.2); s.rect(x+16,166,1,5,'black',1.6)       # 低音の口
    for cx,cy in((x,130),(x+31,130),(x,175),(x+31,175)): s.rect(cx,cy,3,3,'metal',.6); px(s,cx+(0 if cx==x else 2),cy,'metal',1.8)
    s.rect(x+2,178,5,2,'black',.8); s.rect(x+27,178,5,2,'black',.8)
    s.rect(x+2,88,30,42,'black',1.9); s.rect(x+2,88,30,1,'black',3.2); s.rect(x+2,88,1,42,'black',2.8); s.rect(x+31,88,1,42,'black',.9)
    s.rect(x+5,91,24,36,'black',1.3); s.poly([(x+7,93),(x+27,93),(x+23,101),(x+11,101)],'black',.3); s.rect(x+7,93,21,1,'black',2.8); s.rect(x+11,101,13,1,'black',2.2); s.rect(x+14,96,6,3,'metal',-.4)   # ホーン
    ell(s,x+8,105,x+26,123,'black',3.2); ell(s,x+9,106,x+25,122,'black',2.0); ell(s,x+10,107,x+24,121,'ash',.5); ell(s,x+12,109,x+22,119,'ash',-.1); ell(s,x+14,111,x+20,117,'black',2.7); px(s,x+15,112,'black',3.8)
    for a in np.linspace(3.6,4.5,5): px(s,int(x+17+7.5*np.cos(a)),int(114+7.5*np.sin(a)),'metal',1.5)
    for cx,cy in((x+2,88),(x+29,88),(x+2,127),(x+29,127)): s.rect(cx,cy,3,3,'metal',.5)
    sx=x+25 if k==0 else x+6; s.rect(sx,88,2,90,'must',.2); s.rect(sx,88,1,90,'must',1.0); s.rect(sx-1,126,4,6,'metal',.9); s.rect(sx-1,126,4,1,'metal',2.0)   # 締め帯と金具
    px(s,x+29,91,'plant',3,True)                                                                             # 通電の豆ランプ
    for cx,cy in((x+4,135),(x+29,135),(x+4,172),(x+29,172),(x+6,92),(x+27,92),(x+6,125),(x+27,125)): px(s,cx,cy,'metal',.9)   # 網を留めるねじ
    hx=x+1 if k==0 else x+30; s.rect(hx,146,3,9,'black',.4); s.rect(hx,146,3,1,'metal',.9); s.rect(hx+1,148,1,5,'metal',.3)     # 横の取っ手
    s.rect(x+13,163,8,2,'metal',.4); s.rect(x+13,163,8,1,'metal',1.5)                                         # 名札(字はすり切れた)
    if k==0: s.rect(x,132,1,46,'teal',1,True); s.rect(x,150,1,28,'teal',2,True); s.rect(x+1,168,1,10,'teal',0,True)             # フロアの青緑が左の角を拾う
    else: s.rect(x+33,89,1,40,'plant',1,True); s.rect(x+32,88,2,1,'plant',2,True)                             # 非常口の緑が右の角を拾う
    for _ in range(12): px(s,x+r.randint(1,33),r.choice([89,129,131,176,90,133]),'metal',r.uniform(.6,1.6))   # 角のすれ
    s.rect(x+(5 if k==0 else 22),167,6,4,'paper',.1); s.rect(x+(23 if k==0 else 4),122,5,4,'neon',.3)        # ステッカー
    s.rect(x+12,84,12,4,'black',1.6); s.rect(x+12,84,12,1,'black',2.8); s.line([x+18,84,x+18,60,x+(26 if k==0 else 8),40,x+(26 if k==0 else 8),26],'black',1.7)   # 上のアンプと線
def curtain(s,r):
    """ブースの背の黒い幕(えんじ)"""
    s.rect(474,34,112,2,'metal',.2); s.rect(474,34,112,1,'metal',1.2)
    for x in range(476,586):
        f=np.sin((x-476)*.62)+.5*np.sin((x-476)*.23+1); b=.0+.5*f; h=96+int(1.5*np.sin((x-476)*.31)); s.rect(x,36,1,h,'burg',b)
    for x in range(480,586,9): px(s,x,36,'metal',1.0)
    s.rect(476,36,110,2,'burg',.2); s.rect(500,70,3,2,'black',2.4); px(s,560,96,'burg',2.4); px(s,561,97,'burg',2.4)        # 継ぎ、ほつれ
def booth_back(s,r):
    """ブースの手もと灯(台の左の端から首をのばす)"""
    s.line([481,134,481,120,483,111,489,106,494,105],'metal',.8); px(s,481,126,'metal',2.0); s.rect(480,131,3,3,'black',2.4)
    s.poly([(492,102),(501,105),(500,110),(491,108)],'black',2.6); s.line([492,102,501,105],'black',3.6); s.rect(493,109,6,1,'lamp',3,True); s.rect(494,110,4,1,'lamp',4,True)
def booth_front(s,r):
    """DJブース。運搬ケースの台、ターンテーブル2台、ミキサー、ヘッドホン、前に中古レコードの箱"""
    sh(s,476,178,108,3,1.0)
    s.rect(480,138,100,42,'black',2.0); s.rect(478,134,104,4,'black',2.6); s.rect(478,134,104,1,'metal',1.3); s.rect(478,137,104,1,'metal',.2); sh(s,480,138,100,3,.7)
    s.rect(480,138,2,42,'metal',.6); s.rect(578,138,2,42,'metal',-.1); s.rect(480,178,100,2,'metal',-.2); s.rect(529,138,2,40,'metal',.1)
    for cx,cy in((478,134),(579,134),(480,177),(577,177)): s.rect(cx,cy,3,3,'metal',1.5); px(s,cx,cy,'metal',2.6)
    for x in range(486,578,8): px(s,x,140,'metal',.5); px(s,x,176,'metal',.1)                                  # 鋲
    for x in (500,556): s.rect(x,146,6,7,'metal',.4); s.rect(x,146,6,1,'metal',1.6); s.rect(x+2,148,2,3,'black',1.0)    # 留め金
    s.rect(522,156,16,3,'black',.6); s.rect(523,157,14,1,'metal',.4)                                          # 取っ手
    for x,y,w,h,m,b in((486,146,10,7,'neon',.5),(490,156,12,8,'paper',.3),(509,144,9,9,'teal',.6),(506,160,12,6,'must',.5),(484,166,9,8,'rust',.5),(538,142,10,6,'cream',.3),(495,170,10,6,'navy',1.4),(518,168,9,7,'burg',1.2),(511,154,6,4,'olive',.8)):
        s.rect(x,y,w,h,m,b); s.rect(x,y,w,1,m,b+.8); s.rect(x+2,y+h//2,w-4,1,'black' if m in('paper','cream','must') else 'paper',b+.2)       # 貼り重ねたステッカー
    ell(s,510,145,517,152,'black',1.6); px(s,499,163,'black',2.0); px(s,500,163,'black',2.0); s.rect(494,156,3,2,'black',2.0); px(s,486,146,'black',2.0)   # 角がはがれた所
    for _ in range(14): x=r.randint(482,576); y=r.randint(160,178); s.rect(x,y,r.randint(2,6),1,'black',3.0 if r.rand()<.5 else 1.2)                    # 運びきずのすれ
    # 天板の上: ターンテーブル2台
    for x,lab in((481,'must'),(552,'neon')):
        s.rect(x,128,28,6,'ash',.1); s.rect(x,128,28,1,'ash',1.5); s.rect(x,133,28,1,'black',1.0); s.rect(x+1,134,3,1,'black',.4); s.rect(x+24,134,3,1,'black',.4)
        ell(s,x+1,120,x+22,131,'metal',.9); ell(s,x+2,120,x+21,129,'black',1.7); ell(s,x+4,121,x+19,128,'black',2.5); ell(s,x+5,122,x+18,127,'black',1.6); ell(s,x+9,123,x+14,126,lab,1.2); px(s,x+11,124,'metal',2.4)
        px(s,x+5,123,'metal',1.6); px(s,x+6,122,'metal',1.0); px(s,x+16,127,'black',3.4)                      # 盤のつや
        s.rect(x+23,119,4,4,'metal',.9); s.rect(x+23,119,4,1,'metal',2.2); s.line([x+24,121,x+17,126],'metal',1.6); s.rect(x+16,126,2,2,'black',2.6); px(s,x+26,118,'metal',1.4)   # アーム
        px(s,x+2,131,'rust',2,True); s.rect(x+22,130,5,1,'black',.6); px(s,x+24,130,'metal',2.0); px(s,x+6,131,'metal',.6); px(s,x+8,131,'metal',.6)     # 始動の灯、速さのつまみ
    # ミキサー
    s.rect(513,124,26,10,'black',2.4); s.rect(513,124,26,1,'metal',1.0); s.rect(513,124,1,10,'black',3.4); s.rect(538,124,1,10,'black',1.4); s.rect(514,122,24,2,'black',1.8)
    for i,x in enumerate(range(516,537,4)): s.rect(x,120,2,3,'metal',.8+(i%2)*.5); px(s,x,120,['brass','metal','neon','metal','teal','metal'][i],2.2)                 # つまみ
    for i in range(8):
        m=('plant' if i<5 else 'vu' if i<7 else 'rust'); px(s,516+i*2,127,m,3 if i<6 else 1,True); px(s,516+i*2,129,m,3 if i<4 else 1,True)                        # メーター
    s.rect(516,132,14,1,'black',.3); s.rect(521,131,2,3,'metal',1.8); s.rect(533,126,1,6,'black',.3); s.rect(532,128,3,2,'metal',1.5); s.rect(536,126,1,6,'black',.3); s.rect(535,130,3,2,'metal',1.5)
    # ヘッドホン
    s.line([542,133,542,127,544,125,547,125,549,127,549,133],'metal',1.3); px(s,544,125,'metal',2.4); px(s,545,125,'metal',2.4); s.rect(540,129,4,5,'black',3.0); s.rect(547,129,4,5,'black',3.0); s.rect(540,129,1,5,'metal',1.6); s.rect(550,129,1,5,'metal',.6); px(s,541,131,'rust',1.6); px(s,548,131,'rust',1.6)
    s.line([543,134,543,140,546,144,544,149,547,153,545,158],'black',3.2)                                    # くるくるの線
    # 線が台の端から床へ
    s.line([508,134,509,138],'black',3.0); s.line([580,136,583,150,582,172,584,180],'black',2.4)
    # 前に置いた中古レコードの箱
    sh(s,544,179,32,2,.9)
    for i,x in enumerate(range(548,572,2)):
        m=['must','teal','paper','rust','cream','denim','neon','plant','brass','burg','paper','must'][i]; t=151+(i*7)%4; s.rect(x,t,2,10,m,1.5); s.rect(x,t,2,1,m,2.6); s.rect(x+1,t+1,1,9,m,.9)
    s.poly([(558,147),(567,145),(569,158),(560,160)],'cream',1.3); s.line([558,147,567,145],'cream',2.4); ell(s,560,148,567,155,'black',2.2); ell(s,563,151,564,152,'rust',1.8)       # 1枚だけ引き出されている
    s.rect(546,160,28,20,'brick',.7); s.rect(546,160,28,1,'brick',2.0); s.rect(546,160,1,20,'brick',1.5); s.rect(573,160,1,20,'brick',0); s.rect(546,179,28,1,'brick',0)
    for y in (164,170,175):
        for x in range(549,572,5): s.rect(x,y,3,3,'black',1.0)
    s.rect(554,163,11,7,'paper',.6); s.rect(554,163,11,1,'paper',1.5); s.rect(556,165,7,1,'neon',1.0); s.rect(556,167,5,1,'dark',1.2); px(s,559,162,'tee',1.4)
def exit_door(s,r):
    """非常口。緑の灯り、押し棒のついた鉄の扉"""
    s.rect(620,64,20,108,'metal',-.2); s.rect(622,66,18,106,'black',2.4); s.rect(622,66,18,1,'black',3.4); s.rect(622,66,1,106,'black',3.2)
    s.rect(624,118,16,2,'metal',1.0); s.rect(624,118,16,1,'metal',2.2); s.rect(626,120,2,3,'metal',.4); s.rect(623,158,17,12,'metal',-.3); s.rect(623,158,17,1,'metal',.8)
    for x,y in((626,162),(631,166),(636,160),(628,168)): s.rect(x,y,3,1,'metal',.9)
    s.rect(627,84,9,12,'paper',.2); s.rect(627,84,9,1,'paper',1.2); s.rect(629,87,5,1,'rust',1.0); s.rect(629,90,5,1,'dark',1.2); s.rect(629,92,3,1,'dark',1.2)       # 注意の貼り紙
    s.rect(621,49,19,11,'black',1.6); s.rect(622,50,17,9,'plant',3,True); s.rect(623,51,15,7,'plant',4,True)
    for x,y in((629,52),(628,53),(629,53),(630,53),(629,54),(628,55),(630,55),(627,56),(631,56),(627,54),(631,54)): px(s,x,y,'paper',4,True)
    s.rect(633,52,3,5,'paper',4,True); s.rect(634,53,1,3,'plant',3,True); s.rect(624,54,2,1,'paper',4,True)
def rail(s,r):
    """フロアの壁の、飲み物を置く細い棚。置き忘れのコップと瓶"""
    sh(s,350,127,88,3,.5); s.rect(350,124,88,3,'wood2',1.2); s.rect(350,124,88,1,'wood2',2.4); s.rect(350,126,88,1,'wood2',.4)
    for x in (356,394,431): s.poly([(x,127),(x+3,127),(x,133)],'metal',.2); px(s,x,127,'metal',1.4)
    for x,y,w in((362,125,6),(402,124,9),(420,125,4)): s.rect(x,y,w,1,'wood2',.6)                              # コップの輪じみ
    s.rect(366,117,5,7,'paper',-.2); s.rect(366,117,5,1,'paper',1.0); s.rect(366,117,1,7,'paper',.6); s.line([369,117,372,111],'neon',.3)   # 氷のとけたコップ
    s.rect(408,115,4,9,'plant',.6); s.rect(408,115,1,9,'plant',1.8); s.rect(409,110,2,5,'plant',.3); s.rect(408,119,4,3,'cream',.3)          # 空き瓶
    s.rect(376,121,6,3,'ash',.2); s.rect(376,121,6,1,'ash',1.2); px(s,378,122,'rust',.6)                       # つぶれた缶
    s.rect(424,122,7,2,'paper',.1); px(s,425,122,'teal',.8)                                                   # 置かれたフライヤー
def cables(s,r):
    """床をはう線と、それを留めたテープ"""
    s.line([345,26,345,60,347,100,346,150,346,172,352,174,400,175,440,174],'black',2.0)
    for x in (362,388,414,434): s.rect(x,173,5,3,'ash',.3); s.rect(x,173,5,1,'ash',1.2)
    for y in (64,110,150): s.rect(344,y,4,2,'ash',.2)
    s.line([474,175,480,176],'black',2.0); s.line([582,176,586,175],'black',2.0)
    s.line([396,196,402,201],'ash',-.2); s.line([402,196,396,201],'ash',-.2)                                  # 床の立ち位置のしるし(はげかけ)
    s.rect(300,184,9,2,'ash',.0); s.rect(303,183,2,4,'ash',-.3)
def draw():
    s=Scene(); r=np.random.RandomState(7); F={}
    room(s,r); flyers(s,r); stairs(s,r); lockers(s,r); cloak(s,r)
    backbar(s,r); fridge(s,r); F['bar']=layer(s,bar_front,r)
    sofa(s,r); poster(s,r); rail(s,r); cables(s,r); ashtray(s,r); truss(s,r); curtain(s,r)
    speaker(s,440,r,0); speaker(s,586,r,1); booth_back(s,r); F['booth']=layer(s,booth_front,r); exit_door(s,r)
    # ── 灯り
    L=np.zeros((H,W)); Tc=np.zeros((H,W)); Tp=np.zeros((H,W)); Tg=np.zeros((H,W)); Tw=np.zeros((H,W)); Tk=np.zeros((H,W)); Bc=np.zeros((H,W)); Bp=np.zeros((H,W))
    def cone(A,cx,cy,rr,p,sq=1.0,e=1.4): np.add(A,p*np.clip(1-np.hypot(X-cx,(Y-cy)*sq)/rr,0,1)**e,out=A)
    def pool(A,cx,cy,rx,ry,p,e=1.0): np.add(A,(Y>=FL)*p*np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry),0,1)**e,out=A)
    fl=(Y>=FL)
    # 1) バーの棚の裏の光(暖かい)。天板と、前の床にこぼれる
    cone(Tw,190,100,104,1.9,.95); pool(Tw,190,188,92,17,1.5); Tw[(Y<54)]*=.5; L+=np.clip(1-np.hypot(np.maximum(np.maximum(132-X,X-246),0),np.maximum(np.maximum(54-Y,Y-128),0))/34.,0,1)**1.5*(Y<FL)*.6
    Tw-=((Y>142)&(Y<FL)&(X>126)&(X<248))*.7                                                                  # カウンターの前面は逆光で沈む
    # 2) ブースの手もと灯(暖かい・小さい)
    cone(Tw,497,124,52,1.9,1.0,1.2); g=np.clip(1-np.abs(X-497)/(5+(Y-110)*.9),0,1)*(Y>110)*np.clip(1-(Y-110)/40,0,1); Tw+=g*.8; pool(Tw,516,184,50,9,.6)
    Tw-=((Y>138)&(Y<FL)&(X>478)&(X<582))*.5
    # 3) フロア: スポットの円と、空気の中の筋
    for (cx,cy,m),(sx,sy) in zip(SPOTS,((353,40),(377,40),(433,40))):
        T=Tc if m=='teal' else Tp; e=np.hypot((X-cx)/24.,(Y-cy)/7.); T+=fl*np.clip(1.12-e,0,1)*1.7; T+=fl*np.clip(1-np.hypot((X-cx)/54.,(Y-cy)/16.),0,1)*.5
        t=np.clip((Y-sy)/(cy-sy),0,1); ax=sx+(cx-sx)*t; hw=4+15*t; B_=Bc if m=='teal' else Bp; B_+=(Y>sy)*(Y<FL)*np.clip(1-np.abs(X-ax)/hw,0,1)**.8*(.5+.25*t)                 # 筋
    pool(L,393,194,70,20,.55)                                                                               # フロアの床の薄い明るみ
    # 4) 階段から下りてくる青緑
    cone(Tc,24,120,46,1.0,.8); pool(Tc,26,188,34,15,1.5); sk=(Y-FL)*.35; Tc+=fl*((X>8+sk)&(X<40+sk))*np.clip(1-(Y-FL)/40,0,1)*.6
    # 5) 非常口の緑、冷蔵ケースの白
    cone(Tg,631,56,30,1.3,.9); pool(Tg,628,180,16,7,.5); cone(Tk,259,136,26,.9); pool(Tk,258,182,18,8,.9)
    L+=Tw+.75*Tc+.75*Tp+.6*Tg+.7*Tk
    L+=fl*.3; L-=np.clip((34-Y)/34,0,1)*.5                                                                  # 歩く人が見えるよう床は少し上げる。天井は沈める
    L-=np.clip(1-np.abs(X-286)/30,0,1)*(Y<140)*.25; L-=np.clip((X-600)/40,0,1)*(Y>70)*.2
    L=L*1.2+.55; m=s.bake(L)
    tint(s,m,Tc,'teal',0,.42,.9,['stock','black','dark','wood2','metal','ash','paper']); tint(s,m,Tp,'neon',0,.42,.9,['stock','black','dark'])
    wallk=np.isin(s.m,[START['dark'],START['black']])&~s.fix                                                 # 空気の中の筋: 壁の地にだけ、まばらに
    for B_,ramp in((Bc,'teal'),(Bp,'neon')):
        k=wallk&(B_>.12+DM*1.5); m[k]=START[ramp]+(B_[k]>.5)*(ramp=='teal')
    tint(s,m,Tg,'plant',0,.35,.9,['black','dark','metal','stock']); tint(s,m,Tk,'denim',0,.35,.9,['stock','black','dark'])
    tint(s,m,Tw,'wood2',1,.75,1.0,['stock']); dd=np.hypot(np.maximum(np.maximum(132-X,X-246),0),np.maximum(np.maximum(54-Y,Y-128),0)); tint(s,m,np.clip(1-dd/34.,0,1)**1.5*(Y<FL),'wood2',0,.12,1.25,['dark','black'])       # 暖かい光のまわりだけ、床と壁を茶に寄せる                                                                 # 暖かい光のたまりだけ床を茶に寄せる
    # ミラーボールの点(壁・天井・床の地にだけ)
    bx,by,br=BALL; ok=np.isin(s.m,[START[n] for n in('dark','black','stock','burg')])&~s.fix; rr=np.random.RandomState(3)
    for q,R in enumerate((24,40,58,78,100,124,150,178,208,240,274)):                                                        # 輪になって広がる
        n=int(R/3.4); ph=q*.37
        for i in range(n):
            a=ph+i*2*np.pi/n+rr.uniform(-.04,.04); x=int(bx+R*np.cos(a)*1.25); y=int(by+R*np.sin(a)*.8)
            if not(4<=x<CW-6 and 12<=y<H-3) or (124<x<274 and y<FL) or rr.rand()<.3: continue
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
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); save(m,O+'/club.png'); save(front(m,F['bar']|F['booth']),O+'/club_front.png'); json.dump(INFO,open(O+'/club.json','w'),separators=(',',':'))
        print(m.shape,int(m.min()),int(m.max()),used,json.dumps(INFO)); sys.exit()
    D='/private/tmp/claude-503/s/627999617983/scratchpad/ama/club'; os.makedirs(D,exist_ok=True); out=sys.argv[1] if len(sys.argv)>1 else D+'/club.png'; full=m.copy(); b=os.path.splitext(out)[0]
    if len(sys.argv)>2:
        for n,x,y,w,h in THINGS: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
        for x,y,w,h in PULSE+FLICKER: full[y,x:x+w]=full[y+h-1,x:x+w]=START['rainco']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['rainco']+3
    view(full,3).save(out); view(full[:,:330],3).save(b+'_L.png'); view(full[:,310:],3).save(b+'_R.png'); view(full,1).save(b+'_x1.png')
    view(np.hstack([front(m,F['bar'])[100:,110:270],front(m,F['booth'])[100:,470:590]]),3).save(b+'_front.png'); print(out,int(m.min()),int(m.max()),used)
