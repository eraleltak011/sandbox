"""繁華街の通り。レコード屋の先の路地を抜けた所。雨の夜。作り方は street.py と同じ(材質を塗る→灯りで段を決める→ディザ)。960×216。
光の物語: 左の居酒屋の提灯(橙)から始まり、右へ行くほど冷たく艶っぽくなる。主役のネオンは3つだけ
(クラブの青緑の門、キャバクラの桃色の看板、ホテルの桃色の輪郭)。建物の上のほうと、建物のすき間は暗いまま残す。
python gai.py save … assets/gai.png と gai.json を書く / python gai.py [出力.png [x0 x1]] … 色つきの確認画像"""
from street import *                                 # St, cloth と、shop / palette 一式
from gai_form import *                               # G(段の層つきの St)、R/P/E、sweep、halo
import street as _st
rng=np.random.RandomState(77); _st.rng=np.random.RandomState(78)      # St.wear は street 側の乱数を使う
D=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]
FONT=dict(H='101 101 111 101 101',O='111 101 101 101 111',T='111 010 010 010 010',E='111 100 110 100 111',L='100 100 100 100 111',C='111 100 100 100 111',U='101 101 101 101 111',B='110 101 110 101 110')
def box(x,y,w,h): k=np.zeros((H,W),bool); k[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=True; return k
def tube(s,k,mat,b=3.4,R=5,p=1.0): s.put(k,mat,b,True); halo(s,k,mat,R,p)
def text(s,t,x,y,m,b,sc=1,vert=False,fix=True,gap=1):
    k=np.zeros((H,W),bool)
    for i,ch in enumerate(t):
        ox,oy=(x,y+i*(5*sc+gap)) if vert else (x+i*(3*sc+gap),y)
        for r,row in enumerate(FONT[ch].split()):
            for c,v in enumerate(row):
                if v=='1': k|=box(ox+c*sc,oy+r*sc,sc,sc)
    s.put(k,m,b,fix); return k
def marks(s,x,y,w,m,b,fix=False,h=7,seed=0):
    """読めない字。横棒と縦棒の組み合わせ"""
    r=np.random.RandomState(seed); i=x
    while i<x+w-3:
        w0=min(r.randint(4,8),x+w-i); k=r.randint(3); s.rect(i,y,w0,1,m,b,fix); s.rect(i,y+h-1,w0,1,m,b-.2,fix); s.rect(i+(w0-1 if k==1 else 0),y,1,h,m,b,fix)
        if k==2: s.rect(i+w0//2,y+2,1,h-3,m,b-.2,fix)
        if r.rand()<.5: s.rect(i+1,y+h//2,w0-2,1,m,b-.2,fix)
        i+=w0+2
def kanji(s,t,x,y,size,m,b,fix=True):
    try:
        from PIL import ImageFont
        f=ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc',size*4); bb=f.getbbox(t); im=Image.new('L',(bb[2]-bb[0]+8,bb[3]-bb[1]+8)); ImageDraw.Draw(im).text((4-bb[0],4-bb[1]),t,font=f,fill=255); im=im.resize((im.width//4,im.height//4),Image.BOX); g=np.array(im)>104
        k=np.zeros((H,W),bool); k[y:y+g.shape[0],x:x+g.shape[1]]=g; s.put(k,m,b,fix)
    except Exception: s.rect(x+1,y+1,size-2,1,m,b,fix); s.rect(x+1,y+size-2,size-2,1,m,b,fix); s.rect(x+size//2,y+1,1,size-2,m,b,fix)
def glass(s,x,y,w,h,m,b,cx=None,cy=None,p=1.2,r=30):
    """灯りのついた窓の中。外の灯りは受けず、中の灯りの丸い明るみだけを段で持つ(境目は細い市松)"""
    s.k=0; s.rect(x,y,w,h,m,b); k=R(x,y,x+w,y+h); cx=x+w/2 if cx is None else cx; cy=y+h*.3 if cy is None else cy
    s.grad(k,.001+p*np.clip(1-np.hypot((X-cx)/r,(Y-cy)/r),0,1)-.45*np.clip((Y-(y+h*.6))/(h*.4),0,1)); s.k=1
def tiles(s,x,y,w,h,m,b,dy=6,dx=12):
    for j,yy in enumerate(range(y,y+h,dy)):
        s.rect(x,yy,w,1,m,b)
        for xx in range(x+(j%2)*(dx//2),x+w,dx): s.rect(xx,yy,1,dy,m,b)
def ac(s,x,y,b=.7):
    """室外機"""
    s.rect(x,y,20,14,'metal',b); s.rect(x,y,20,1,'metal',b+1); s.rect(x+19,y,1,14,'metal',b-.4); s.poly((x+2,y+2,x+12,y+12),'dark',.5,ell=True); s.poly((x+5,y+5,x+9,y+9),'metal',b+.4,ell=True)
    for yy in range(y+3,y+12,3): s.rect(x+14,yy,4,1,'dark',.3)
    s.rect(x+1,y+14,2,2,'dark',.2); s.rect(x+17,y+14,2,2,'dark',.2); s.wear(x,y,20,14,5,.3,'rust',only='metal')
def pot(s,px,pw,ph,L0,b=.6,base=FL):
    s.poly([(px,base-ph),(px+pw,base-ph),(px+pw-2,base),(px+2,base)],'rust',b); s.rect(px,base-ph,pw,2,'rust',b+.8)
    for a in range(6): t=-1.57+(a-2.5)*.42; L=L0+(a*5)%6; x1=px+pw/2+np.cos(t)*L; y1=base-ph+np.sin(t)*L; s.poly([(px+pw/2-1,base-ph),(x1-2,y1+3),(x1,y1),(x1+2,y1+4),(px+pw/2+1,base-ph)],'plant',.5+(a%3)*.6)
def sky(s):
    """空と遠くのビル。灯りは受けない"""
    s.lay=0; s.k=0; s.m[:]=START['night']; s.b[:]=.55+np.clip(Y/110,0,1.4)*1.7+1.0*np.clip(np.sin(X/57+2.2*np.sin(Y/19+X/140))*np.sin(Y/8+X/83),0,1)*(Y<80); s.rv[:]=0
    r=np.random.RandomState(5)
    for zi,(mat,b,lo,hi) in enumerate((('night',1,-4,16),('navy',0,2,24))):
        i=-8
        while i<W:
            bw=r.randint(20,44); top=r.randint(lo,hi); s.rect(i,top,bw,FL-top,mat,b,True)
            if r.rand()<.45: s.rect(i+r.randint(2,bw-8),top-r.randint(3,8),r.randint(3,7),8,mat,b,True)
            for wy in range(max(2,top+4),90,6):
                for wx in range(i+3,i+bw-3,5):
                    if r.rand()<(.2 if zi==0 else .3): s.rect(wx,wy,2,3,['lamp','teal','lamp','neon','lamp'][r.randint(5)],r.randint(1,3 if zi==0 else 4),True)
            i+=bw+r.randint(-4,8)
def back(s):
    """左端。レコード屋の通りへ戻る暗い路地の口"""
    D=s.D
    s.k=.6; s.rect(0,0,10,FL,'wall2',.3); tiles2(s,0,0,10,FL,'wall2',.3,12,10,2,.2,True,-.4)
    s.k=0; s.rect(18,60,16,96,'night',1.6); k=R(18,60,34,156); s.b[k]=np.floor(1.0+(Y-60)/96*2.4)[k]                                     # 路地の奥(向こうの通りの明るみ)
    s.rect(18,84,7,72,'navy',1,True); s.rect(28,70,6,86,'night',1,True); s.rect(20,92,2,3,'lamp',1,True); s.rect(30,80,2,3,'lamp',2,True); s.rect(21,104,2,3,'teal',1,True)
    s.rect(18,138,16,18,'wall2',1.6,True); s.rect(18,138,16,1,'dark',1,True); s.rect(18,148,16,8,'floor',2.6,True); s.rect(21,152,10,4,'floor',3.4,True)   # 向こうの通りの灯りと電柱
    for r0,m,b in((3.2,'neon',3),(1,'teal',3)): s.put((np.abs(np.hypot(X-29,Y-122)-r0)<.8)&(X>=18)&(X<34),m,b,True)                             # 遠くの丸いネオン
    s.k=.5; s.poly([(10,0),(18,0),(18,156),(10,172)],'dark',1.2); s.k=.9; s.poly([(34,0),(48,0),(48,172),(34,156)],'wood2',.1); s.k=.5
    s.k=.9; s.poly([(10,172),(18,156),(34,156),(48,172)],'stock',.7); s.line([20,156,32,156],'floor',1.8); s.line([24,158,22,171],'dark',.3); s.rect(28,163,9,1,'dark',.3); s.rect(14,166,6,1,'dark',.3); s.k=.5
    for y in range(8,150,11): s.rect(10,y,8,1,'dark',.5); s.rect(10,y+1,8,1,'dark',1.6)
    s.k=.9
    for y in range(4,160,7): s.rect(34,y,14,1,'wood2',-.5); s.rect(34,y+1,14,1,'wood2',.5)
    s.rect(34,0,1,156,'wood2',1.2); s.k=.5
    pipe(s,12,0,152,2,'metal',.5,34,20); s.rect(15,24,1,120,'black',.8); s.poly([(11,152),(15,152),(17,158),(13,158)],'metal',.4)                  # 雨どい
    s.line([18,34,34,44],'black',0,1,True); s.line([18,18,34,10],'black',0,1,True); s.line([18,50,34,47],'black',0,1,True)
    s.rect(36,86,5,3,'metal',1.0); s.rect(36,86,5,1,'metal',2); s.rect(37,89,3,3,'lamp',3.4,True); s.rect(38,92,1,1,'lamp',2,True)                # 裏口の小さな灯り
    s.k=.8; s.rect(40,118,5,10,'metal',.7); s.rect(40,118,5,1,'metal',1.6); s.rect(44,119,1,9,'metal',0); s.rect(41,121,3,1,'dark',.4); s.rect(42,128,1,36,'metal',.4)
    s.rect(38,100,9,14,'paper',.4); s.rect(38,100,9,1,'paper',1.3); s.rect(40,103,5,1,'dark',.3); s.rect(40,106,4,1,'dark',.3); s.poly([(42,114),(47,114),(47,109)],'dark',.5); s.rect(42,109,5,1,'paper',1.2)   # はがれかけの貼り紙
    s.rect(1,96,8,12,'navy',.9); s.poly([(7,100),(3,102),(7,104)],'paper',1.4); s.rect(1,96,8,1,'navy',1.8); s.rect(8,97,1,11,'navy',.2); s.rect(2,95,1,1,'metal',1.5); s.rect(7,95,1,1,'metal',1.5)   # 戻る矢印の札
    s.k=1; s.rect(2,150,7,22,'metal',.4); s.rect(2,150,2,22,'metal',1.2); s.rect(8,150,1,22,'metal',-.3); s.rect(3,146,5,4,'metal',.2); s.rect(2,158,7,1,'dark',.4); s.rect(2,150,7,1,'metal',1.6)
    for y,h0 in ((20,30),(64,22),(112,26)): D(R(4,y,6,y+h0),-1,('wall2',))
    D(R(0,0,10,172)&(Y>150-X),-1,('wall2',))
def izakaya(s):
    """居酒屋。瓦のひさし、のれん、すりガラスの格子戸、赤提灯、品書きの札、ビールケース"""
    D=s.D
    # 屋根の軒(画面の上のはし): 鼻隠しと、軒裏の垂木
    s.rect(44,10,210,3,'dark',2.0); s.rect(44,10,210,1,'dark',2.8); s.poly([(44,13),(254,13),(250,24),(48,24)],'black',1.2)
    for x in range(49,250,7): s.rect(x,14,3,9,'wood2',.3); s.rect(x,21,3,2,'wood2',1.0)
    s.rect(48,23,202,1,'black',.4)
    # 2階の壁: 下見板と押縁、柱
    boards_h(s,50,24,198,58,'wood2',.55,7,4); s.rect(50,24,198,3,'black',.9)
    for x in range(58,246,24): s.rect(x,27,2,55,'wood2',.2); s.rect(x,27,1,55,'wood2',1.15)
    for x in (50,146,245): s.rect(x,24,3,58,'wood2',1.2); s.rect(x,24,1,58,'wood2',1.9); s.rect(x+2,24,1,58,'wood2',.3)
    # 障子あかりの窓: わく、鴨居、巻いたすだれ、窓台と腕木
    s.rect(61,33,64,42,'wood2',1.2); s.rect(61,33,64,1,'wood2',2.2); s.rect(124,34,1,41,'wood2',.3); s.rect(64,36,58,36,'black',.6)
    glass(s,65,37,56,34,'cream',2.0,84,46,1.0,30)
    for x,y,w0,h0 in((100,58,8,13),(101,56,6,2),(103,50,2,6),(102,49,4,1),(73,64,10,7),(72,63,12,1),(110,66,5,5),(111,65,3,1)): s.rect(x,y,w0,h0,'cream',1,True)   # 障子に映る一升瓶、鉢、湯のみ
    for a in range(5): t_=-1.57+(a-2)*.5; s.line([78,63,78+np.cos(t_)*9,63+np.sin(t_)*9],'cream',1,1,True)
    for x in range(72,121,8): s.rect(x,37,1,34,'wood2',1.3,True)
    for y in (48,59): s.rect(65,y,56,1,'wood2',1.3,True)
    s.rect(92,37,2,34,'wood2',.9,True); s.rect(93,37,1,34,'black',1,True)
    s.rect(65,37,56,4,'sand',1.4,True); s.rect(65,37,56,1,'sand',2,True); s.rect(65,40,56,1,'sand',0,True); [s.rect(x,36,1,6,'wood2',1,True) for x in (70,115)]    # すだれ
    s.rect(113,62,6,4,'paper',2.2,True); s.rect(114,63,4,1,'rust',2,True)                                                                          # 障子の破れをふさいだ紙
    s.rect(59,74,68,3,'wood2',1.6); s.rect(59,74,68,1,'wood2',2.4); s.rect(59,77,68,1,'black',.6); [s.poly([(x,77),(x+3,77),(x+3,81)],'wood2',1.3) for x in (63,120)]
    # 雨戸を閉めた窓と戸袋、少し開いた奥のカーテン
    s.rect(159,33,60,42,'wood2',1.2); s.rect(159,33,60,1,'wood2',2.2); s.rect(218,34,1,41,'wood2',.3); s.rect(162,36,54,36,'black',.6)
    for x0,w0 in ((163,25),(190,14)):
        s.rect(x0,37,w0,34,'wood2',.5)
        for y in range(38,70,4): s.rect(x0,y,w0,1,'wood2',1.0); s.rect(x0,y+3,w0,1,'black',.8)
        s.rect(x0,37,1,34,'wood2',1.3); s.rect(x0+w0-1,37,1,34,'black',.9)
    s.rect(204,37,11,34,'burg',.5); s.rect(204,37,2,34,'burg',1.4); s.rect(208,37,1,34,'burg',-.2); s.rect(212,37,1,34,'burg',1.0); s.rect(204,37,11,2,'black',.8)
    s.rect(157,74,64,3,'wood2',1.6); s.rect(157,74,64,1,'wood2',2.4); s.rect(157,77,64,1,'black',.6); [s.poly([(x,77),(x+3,77),(x+3,81)],'wood2',1.3) for x in (161,214)]
    s.rect(176,66,9,8,'rust',.6); s.rect(176,66,9,1,'rust',1.5); s.rect(178,62,2,4,'plant',1.0); s.rect(181,60,2,6,'plant',1.4); s.rect(183,63,2,3,'plant',.7)     # 窓台の鉢
    # 縦の木の看板(腕金で吊る)
    s.rect(130,30,4,2,'metal',1.2); s.rect(130,72,4,2,'metal',1.2); s.rect(137,24,2,4,'metal',1.0)
    s.rect(132,28,12,48,'wood',.6); s.rect(132,28,12,1,'wood',1.7); s.rect(132,28,1,48,'wood',1.4); s.rect(143,29,1,47,'wood',-.4); s.rect(132,75,12,1,'wood',-.4)
    for y in (33,43,53,63): s.rect(135,y,6,1,'cream',1.0); s.rect(137,y+1,2,6,'cream',1.0); s.rect(135,y+4,6,1,'cream',.8)
    s.rect(136,72,4,2,'rust',1.0)
    D(sweep(R(132,28,144,76),3,2)&s.M('wood2'),-1)
    # 換気扇のフードと、屋根へ上がる筒、油じみ
    pipe(s,231,27,40,4,'metal',.4,30,4)
    s.poly([(222,44),(246,44),(244,56),(224,56)],'metal',.5); s.rect(222,40,24,4,'metal',.9); s.rect(222,40,24,1,'metal',1.8); s.rect(245,41,1,3,'metal',.2)
    for y in range(46,55,3): s.rect(226,y,16,1,'black',.6); s.rect(226,y+1,16,1,'metal',1.1)
    s.rect(224,56,20,1,'black',.6); s.rect(223,41,2,2,'rust',.9); s.rect(240,50,3,2,'rust',.7)
    for x,h0 in ((226,14),(229,22),(233,9),(237,18),(240,12)): D(R(x,57,x+2,57+h0),-1,('wood2',))                                                  # 油じみ(たれ)
    D(R(224,57,244,61),-1,('wood2',))
    s.rect(196,28,1,6,'black',.6); s.line([146,30,196,28,246,31],'black',.5,1)                                                                    # 軒下の電線
    # ひさし(瓦)
    s.poly([(46,82),(252,82),(256,86),(256,95),(42,95)],'dark',1.2); kawara(s,46,252,83,95,1.1,8)
    s.poly([(42,95),(46,84),(46,95)],'dark',.8); s.poly([(256,95),(252,84),(252,95)],'dark',.6)
    s.rect(46,81,206,2,'dark',2.1); s.rect(46,81,206,1,'dark',2.9); s.rect(42,95,214,3,'wood2',1.4); s.rect(42,95,214,1,'wood2',2.3); s.rect(42,97,214,1,'black',1.0)
    for x in (70,128,186,236): s.rect(x,86,4,2,'dark',.2)                                                                                           # ずれた瓦
    D(R(50,83,248,86),-1,('dark',))                                                                                                              # 2階の壁がひさしに落とす影
    # 1階の壁: 縦の板張り、腰の石
    boards_v(s,50,98,198,64,'wood',1.25,7,7)
    stones(s,50,162,198,10,'stock',.7,24,3); s.rect(50,162,198,1,'stock',1.6)
    for x in (50,245): s.rect(x,98,3,74,'wood2',1.2); s.rect(x,98,1,74,'wood2',2.0); s.rect(x+2,98,1,74,'black',.8)
    for x in (53,239): s.poly([(x,98),(x+4,98),(x+4,112),(x,105)] if x<100 else [(x+2,98),(x+6,98),(x+6,105),(x+2,112)],'wood2',1.0)
    D(R(50,98,248,104),-1,('wood',)); D(R(50,98,248,101),-1,('wood',))                                                                           # ひさしの下の暗がり
    # 引き戸(すりガラスの格子戸)
    s.rect(114,99,84,73,'wood2',1.0); s.rect(114,99,1,73,'wood2',1.9); s.rect(197,99,1,73,'black',.9); s.rect(118,102,76,68,'black',.7)
    glass(s,120,104,72,56,'brass',1.9,156,122,1.5,40)
    s.k=0
    for cx,w0,h0 in((132,10,16),(146,7,22),(170,12,14),(182,6,20)): s.poly((cx-w0//2,160-h0,cx+w0//2,162),'brass',1.3,ell=True)             # すりガラスごしの人いきれ(ぼやけた影)
    s.rect(120,146,72,14,'brass',1.2); s.k=1
    for x in range(123,192,6): s.rect(x,104,1,56,'wood2',1.4,True)
    for y in (120,142): s.rect(120,y,72,1,'wood2',1.4,True); s.rect(120,y+1,72,1,'wood2',.6,True)
    for x in (120,153,158,191): s.rect(x,104,1,56,'wood2',2.0,True)
    s.rect(154,102,4,70,'wood2',1.0,True); s.rect(154,102,1,70,'wood2',1.9,True); s.rect(157,102,1,70,'black',1,True)
    s.rect(120,160,72,10,'wood',1.2,True); s.rect(120,160,72,1,'wood',2.4,True); s.rect(120,169,72,1,'wood',.3,True)
    for x in (128,137,146,164,173,182): s.rect(x,161,1,8,'wood',.5,True)
    s.rect(150,128,2,11,'black',1.0,True); s.rect(160,128,2,11,'black',1.0,True); s.rect(150,128,1,11,'brass',1.2,True); s.rect(160,128,1,11,'brass',1.2,True)   # 引手
    s.rect(118,170,76,2,'wood2',.6); s.rect(118,170,76,1,'wood2',1.6); s.rect(110,170,8,2,'stock',1.6); s.rect(194,170,8,2,'stock',1.6)
    # のれん(竿と、たるみのある5枚)
    s.rect(114,99,84,2,'wood',1.8); s.rect(114,99,84,1,'wood',2.6); s.rect(114,98,2,4,'metal',.4); s.rect(196,98,2,4,'metal',.4)
    for i in range(5):
        x=118+i*16; h0=(20,22,21,22,20)[i]; noren(s,x,101,15,h0,'navy',1.5 if i%2 else 1.9,i)
    s.put(np.abs(np.hypot(X-157.5,Y-111)-6)<1.1,'cream',2.2,False)
    for x in (122,138,170,186): s.rect(x,106,7,1,'cream',2.0); s.rect(x+3,106,1,10,'cream',2.0); s.rect(x,112,7,1,'cream',1.8)
    for i in range(5): x=118+i*16; s.rect(x+14,101,2,22,'black',.9)
    s.f[R(120,121,192,126)&(s.m==START['brass'])]-=1                                                                                              # のれんがガラスに落とす影
    # 赤提灯(大)と、軒下の小さな提灯の列
    lantern2(s,102,104,18,30)
    for j,row in enumerate(('#.#######','.#..#.#..','..#######','#.#.#.#.#','.##.#.#.#','..##...##','#.#######','#.#.....#','#.#######')):
        for i,c in enumerate(row):
            if c=='#': s.rect(98+i,114+j,1,1,'black',0,True)
    s.line([200,100,240,100],'black',.6); s.rect(200,98,1,3,'metal',1.0); s.rect(240,98,1,3,'metal',1.0)
    for i,x in enumerate((204,214,224,234)): lantern2(s,x,102,7,10,i!=2)
    # 品書きの札(釘の桟、ひも、手書きの線)
    s.rect(55,105,34,3,'wood2',1.5); s.rect(55,105,34,1,'wood2',2.3); s.rect(55,108,34,1,'black',.8)
    for i,x in enumerate(range(57,87,5)):
        if i==4: s.rect(x+1,106,1,1,'metal',1.6); continue
        h0=16+(i*3)%4; m='cream' if i%3 else 'paper'; s.rect(x,108,4,h0,m,1.1); s.rect(x,108,1,h0,m,1.9); s.rect(x+3,109,1,h0-1,m,.3); s.rect(x,107+h0,4,1,m,.2)
        for y in range(111,104+h0,3): s.rect(x+1,y,2,2 if (y+i)%2 else 1,'dark',.6)
        s.rect(x+1,105+h0,2,2,'rust',1.4); s.rect(x+1,106,1,1,'metal',1.6)
    s.poly([(77,126),(82,127),(81,136),(76,135)],'cream',.8); s.rect(78,129,2,1,'dark',.5); s.rect(78,132,2,1,'dark',.5)                              # 落ちかけの1枚
    D(sweep(R(57,108,87,128)&s.M('cream','paper'),-2,2)&s.M('wood'),-1)
    # 格子窓
    s.rect(199,113,46,36,'wood2',1.1); s.rect(199,113,46,1,'wood2',2.1); s.rect(244,114,1,35,'black',.9); s.rect(202,116,40,30,'black',.7)
    glass(s,203,117,38,28,'brass',1.5,222,124,.9,24)
    for x in range(204,241,3): s.rect(x,117,1,28,'wood2',1.3,True)
    s.rect(203,130,38,1,'wood2',1.8,True); s.rect(203,131,38,1,'wood2',.6,True); s.rect(197,148,50,2,'wood2',1.7); s.rect(197,148,50,1,'wood2',2.5); s.rect(197,150,50,1,'black',.8)
    # ビールケースと空き瓶、灰皿がわりの缶
    crate(s,202,150,'must',.3); crate(s,202,161,'must',.1); crate(s,224,161,'rust',.5)
    for x in range(226,243,4): s.rect(x,156,2,5,'plant',.6); s.rect(x,155,2,1,'brass',1.8); s.rect(x,157,1,3,'plant',1.6)                          # 空き瓶の口
    s.rect(206,145,5,5,'metal',1.2); s.rect(206,145,5,1,'metal',2.2); s.rect(210,146,1,4,'metal',.4); s.rect(207,144,1,1,'paper',2)                 # 灰皿がわりの缶
    # 傘立て、盛り塩、メーター
    s.line([108,152,106,132],'navy',1.4,3); s.line([107,152,105,133],'navy',2.2,1); s.line([106,132,104,130,103,133],'wood',1.6,1); s.line([111,152,113,136],'paper',1.2,2); s.rect(113,134,1,3,'black',1.2)
    s.rect(104,150,10,22,'metal',.5); s.rect(104,150,10,1,'metal',1.7); s.rect(104,151,2,21,'metal',1.2); s.rect(112,151,2,21,'metal',-.2)
    for y in (156,163): s.rect(104,y,10,1,'dark',.4)
    for x in (107,110): s.rect(x,151,1,21,'dark',.4)
    s.poly([(196,172),(199,167),(202,172)],'paper',2.0); s.rect(199,167,1,2,'paper',3.0); s.rect(195,172,8,1,'paper',.6)
    pipe(s,65,108,140,2,'metal',.4,14,6); s.rect(59,139,14,16,'metal',.7); s.rect(59,139,14,1,'metal',1.7); s.rect(72,140,1,15,'metal',0); s.rect(59,154,14,1,'metal',0)
    s.poly((62,142,70,150),'black',1.0,ell=True); s.poly((63,143,69,149),'paper',.6,ell=True); s.rect(64,146,4,1,'rust',1.2); s.rect(61,151,10,2,'dark',.4); s.rect(65,155,2,8,'metal',.3)
    D(sweep(R(59,139,73,155),-3,2)&s.M('wood'),-1)
    pot(s,39,9,8,9,.6)
    # 雨だれ: 窓台と看板の下に、塊の筋で
    for x,y,h0 in ((66,78,4),(98,78,3),(122,78,4),(168,78,4),(200,78,3),(150,27,9),(60,27,6),(244,27,10)): D(R(x,y,x+2,y+h0),-1,('wood2',))
    for x,y,h0 in ((58,150,12),(92,146,16),(232,104,14),(210,152,4)): D(R(x,y,x+2,y+h0),-1,('wood',))
def zakkyo(s):
    """雑居ビル。縦に並ぶ袖看板、狭い階段、郵便受け、エレベーター"""
    D=s.D
    s.k=.5; s.rect(250,0,12,FL,'black',1.0); pipe(s,256,0,FL,2,'metal',.3,36,10); s.rect(251,128,5,9,'metal',.7); s.rect(251,128,5,1,'metal',1.6); s.rect(252,131,3,1,'dark',.3); s.rect(253,137,1,35,'metal',.2); s.k=1    # すき間
    tiles2(s,262,0,142,92,'wall',.55,6,12,5,.14); s.rect(262,0,5,FL,'wall',1.0); s.rect(262,0,1,FL,'wall',1.8); s.rect(266,0,1,92,'wall',.1); s.rect(399,0,5,FL,'wall',.1)
    for y in (30,88): s.rect(262,y,142,4,'stock',1.0); s.rect(262,y,142,1,'stock',2.0); s.rect(262,y+3,142,1,'stock',.3); s.rect(262,y+4,142,2,'black',.9); D(R(262,y+6,404,y+8),-1,('wall',))
    # 3階(上は画面の外): ブラインドの下りた暗い窓
    s.rect(297,0,102,23,'metal',.4); s.rect(297,22,102,1,'metal',1.3); s.rect(300,0,96,20,'black',1.2)
    for y in range(1,15,2): s.rect(300,y,96,1,'metal',.2)
    s.rect(340,7,18,1,'metal',-.5); s.rect(338,9,22,1,'metal',-.5); s.poly([(346,3),(360,5),(360,6),(346,4)],'metal',.6)                           # 曲がった羽根
    for x in (332,364): s.rect(x,0,2,20,'metal',.6); s.rect(x,0,1,20,'metal',1.3)
    glass(s,302,9,28,11,'denim',.8,316,15,1.2,16); s.rect(302,9,28,1,'metal',.6); s.rect(308,13,4,7,'black',1.0,True); s.rect(306,15,2,2,'black',1.0,True); s.rect(312,14,2,2,'black',1.0,True); s.rect(318,16,9,4,'black',1.0,True)
    s.rect(370,6,18,11,'paper',.5); s.rect(370,6,18,1,'paper',1.4); s.rect(372,8,10,1,'rust',.9); s.rect(372,11,13,1,'dark',.4); s.rect(372,14,8,1,'dark',.4); s.poly([(384,17),(388,17),(388,13)],'black',1.2)   # 空き部屋の貼り紙
    s.rect(271,0,18,23,'metal',.4); s.rect(271,22,18,1,'metal',1.3); s.rect(274,0,12,20,'black',1.3); s.rect(279,0,1,20,'metal',.4); s.rect(274,10,12,1,'metal',.4)
    s.rect(295,23,106,2,'stock',1.2); s.rect(295,23,106,1,'stock',2.0); s.rect(269,23,22,2,'stock',1.2); s.rect(269,23,22,1,'stock',2.0)
    # 2階: スナック。ワイン色のカーテンごしの灯り、窓辺の瓶、ガラスの切り文字
    s.rect(297,39,102,43,'metal',.4); s.rect(297,39,102,1,'metal',1.5); s.rect(398,40,1,42,'metal',-.2); s.rect(299,41,98,38,'black',1.0)
    glass(s,300,42,96,36,'burg',1.6,350,50,1.1,36)
    s.k=0
    for x in range(302,396,7): s.rect(x,42,1,36,'burg',.7); s.rect(x+1,42,2,36,'burg',2.2)                                                       # ひだ(谷と山)
    s.poly([(300,42),(316,42),(306,78),(300,78)],'burg',.9); s.poly([(380,42),(396,42),(396,78),(390,78)],'burg',.9); s.rect(300,42,3,36,'burg',1.6); s.rect(393,42,3,36,'burg',.3)
    s.rect(300,42,96,3,'burg',.4)
    s.k=1; s.rect(349,42,1,5,'dark',0,True); s.poly([(345,50),(354,50),(352,46),(347,46)],'brass',1.2,True); s.rect(345,50,10,1,'brass',3,True); s.rect(347,51,6,2,'lamp',3.6,True)
    for i,x in enumerate(range(304,330,4)): h0=6+(i*5)%5; s.rect(x,78-h0,2,h0,'black',1.2+(i%2)*.8,True); s.rect(x,77-h0,1,2,'black',1.2,True)
    for x in (332,364): s.rect(x,41,2,38,'metal',.6); s.rect(x,41,1,38,'metal',1.4)
    marks(s,368,56,26,'cream',2.4,True,8,3); s.rect(295,80,106,3,'metal',1.1); s.rect(295,80,106,1,'metal',2.0); s.rect(295,83,106,1,'black',.8)
    s.rect(271,39,18,43,'metal',.4); s.rect(271,39,18,1,'metal',1.5); glass(s,274,42,12,36,'paper',1.0,280,44,.6,20); s.rect(274,60,12,1,'metal',.6); s.line([274,78,286,62],'metal',.9); s.line([274,60,284,46],'metal',.9); s.rect(271,80,18,3,'metal',1.1); s.rect(271,80,18,1,'metal',2.0)   # 階段室の窓
    ac2(s,303,24,.5,20,14); s.rect(323,30,3,2,'metal',.8); pipe(s,325,30,88,2,'metal',.4,20,10)
    for x,y,h0 in ((270,36,10),(292,36,7),(330,36,5),(380,36,12),(396,36,8),(310,8,0)): D(R(x,y,x+2,y+h0),-1,('wall',))                              # 帯の下の雨だれ
    D(R(326,40,329,88),-1,('wall',))
    # 1階: 階段の入口
    s.rect(262,92,142,80,'stock',.75); s.rect(262,92,142,2,'black',1.0); s.rect(267,93,30,79,'metal',.35); s.rect(267,93,30,1,'metal',1.4); s.rect(267,93,1,79,'metal',1.2); s.rect(296,94,1,78,'black',1)
    s.k=.75; s.rect(270,96,24,76,'black',1.2); s.poly([(270,96),(276,104),(276,168),(270,172)],'dark',.9); s.poly([(294,96),(288,104),(288,168),(294,172)],'dark',.3)
    for i in range(10): y=167-i*5; s.rect(271+i//2,y,22-i,1,'stock',2.4-i*.15); s.rect(271+i//2,y+1,22-i,4,'stock',1.0-i*.08); s.rect(271+i//2,y+4,22-i,1,'black',1.0)
    s.rect(270,96,24,18,'black',.8); s.line([292,158,287,112],'metal',1.2,1); s.line([272,160,276,116],'metal',.6,1); s.rect(291,150,2,2,'metal',.6); s.rect(288,120,2,2,'metal',.6)
    s.k=1; s.rect(275,98,14,2,'paper',3.7,True); s.rect(274,97,16,1,'metal',1.0); s.rect(274,97,1,3,'metal',1.6); s.rect(289,97,1,3,'metal',1.6)
    s.rect(270,168,24,4,'stock',1.3); s.rect(270,168,24,1,'must',1.2); [s.rect(x,168,2,1,'black',.6) for x in range(272,294,5)]
    # ロビー: 案内板、郵便受け、エレベーター
    s.k=.85; tiles2(s,296,99,70,67,'stock',.8,11,14,9,.18,True,-.6); s.rect(296,94,70,5,'black',1.0); s.rect(296,166,70,6,'stock',1.2); s.rect(296,166,70,1,'stock',2.0)
    s.rect(298,101,32,16,'metal',.5); s.rect(298,101,32,1,'metal',1.5); s.rect(299,102,30,14,'black',1.4)
    for j,(m,b) in enumerate((('neon',2),('teal',2),('lamp',1),('paper',2))): s.rect(301,104+j*3,2,2,m,b,True); s.rect(305,104+j*3,10+(j*7)%9,1,'paper',.9)
    s.rect(321,113,6,2,'paper',1.0)
    s.rect(298,119,33,33,'metal',.3); s.rect(298,119,33,1,'metal',1.7); s.rect(330,120,1,32,'black',1)
    for j in range(3):
        for i in range(3):
            x=300+i*10; y=122+j*9; s.rect(x,y,9,8,'metal',1.0); s.rect(x,y,9,1,'metal',2.0); s.rect(x+8,y+1,1,7,'metal',.2); s.rect(x,y+7,9,1,'metal',.2); s.rect(x+2,y+2,5,1,'black',.8); s.rect(x+2,y+5,4,2,'paper' if (i+j)%2 else 'cream',.7); s.rect(x+7,y+5,1,1,'brass',1.5)
    s.rect(301,119,7,5,'paper',1.1); s.rect(301,119,7,1,'paper',2); s.rect(322,128,5,7,'cream',1.2); s.rect(322,128,1,7,'cream',2); s.rect(311,138,5,6,'paper',1.0); s.rect(304,152,6,3,'paper',.8); s.rect(313,157,5,2,'neon',.6); s.rect(323,160,4,2,'paper',.5)   # はみ出したチラシ、落ちたチラシ
    s.rect(302,131,4,1,'rust',.6); s.rect(321,147,5,2,'rust',.5); s.rect(310,125,3,1,'rust',.6)
    s.rect(333,101,32,65,'metal',.5); s.rect(333,101,32,1,'metal',1.6); s.rect(333,101,1,65,'metal',1.4); s.rect(364,102,1,64,'black',1.0)
    for x0 in (336,350):
        s.rect(x0,106,12,60,'metal',1.1); s.rect(x0,106,1,60,'metal',2.0); s.rect(x0+11,106,1,60,'metal',.4); s.rect(x0,106,12,1,'metal',2.0)
        D(P([(x0+1,107),(x0+11,107),(x0+11,124),(x0+1,136)]),-1,('metal',)); D(P([(x0+1,166),(x0+11,166),(x0+11,150),(x0+1,158)]),-1,('metal',))
        s.rect(x0+3,112,1,22,'metal',2.2)
    s.rect(348,106,2,60,'black',.9); s.rect(336,163,26,3,'metal',.2)
    s.rect(341,96,16,7,'black',1.2); s.rect(341,96,16,1,'metal',1.2); s.rect(345,98,2,4,'teal',3.4,True); s.rect(348,98,1,1,'teal',3.4,True); s.rect(348,101,1,1,'teal',3.4,True); s.poly([(351,101),(353,98),(355,101)],'lamp',2.6,True)
    s.rect(338,140,8,5,'paper',.7); s.rect(338,140,8,1,'paper',1.6); s.rect(339,142,5,1,'rust',.9); s.rect(352,128,3,1,'rust',.7); s.rect(356,150,2,3,'rust',.4)
    s.k=1; s.rect(329,126,4,10,'metal',1.3); s.rect(329,126,4,1,'metal',2.2); s.rect(332,127,1,9,'metal',.3); s.rect(330,128,2,2,'lamp',3,True); s.rect(330,132,2,2,'dark',.4)
    s.rect(296,168,70,4,'burg',.3); s.rect(300,169,62,1,'burg',1.0)                                                                              # 足ふきマット
    # シャッターの下りた店(自販機のうしろ)
    shutter(s,366,94,34,78,.35)
    for x,y,h0 in ((264,100,30),(264,140,20)): D(R(x,y,x+2,y+h0),-1,('stock',))
    # 袖看板(すき間に突き出す。1階ごとに別の店。箱の厚みと腕金)
    for y,h0,m,b,gm,gb,seed in((-6,24,'teal',1,'teal',3,1),(22,22,'neon',1,'neon',3,2),(48,18,'ash',.9,'dark',.5,3),(70,18,'lamp',1,'black',0,4)):
        lit=m!='ash'; s.rect(245,y-1,18,h0+2,'black',.8); s.rect(245,y,2,h0,'metal',.5); s.rect(245,y,1,h0,'metal',1.3); s.rect(247,y,15,h0,m,b,lit); s.rect(247,y,15,1,m,b+1,lit); s.rect(247,y+h0-1,15,1,m,b-1,lit); s.rect(261,y,1,h0,m,b-1,lit)
        s.rect(262,y+2,4,1,'metal',1.4); s.rect(262,y+3,4,1,'black',.8); s.rect(262,y+h0-3,4,1,'metal',1.4); s.rect(262,y+h0-2,4,1,'black',.8); r=np.random.RandomState(seed)
        for j in range(y+3,y+h0-6,7):
            k=r.randint(3); s.rect(250,j,8,1,gm,gb,lit); s.rect(250,j+4,8,1,gm,gb,lit); s.rect(250+(7 if k==1 else 0),j,1,5,gm,gb,lit)
            if k==2: s.rect(254,j+1,1,3,gm,gb,lit)
            else: s.rect(252,j+2,4,1,gm,gb,lit)
    s.rect(248,50,3,2,'rust',.8); s.rect(256,62,4,2,'rust',.6); s.rect(247,48,15,1,'ash',1.8); s.poly([(255,48),(262,48),(262,56)],'ash',.2)           # 消えた看板の汚れ、割れ
def vend(s,x=367,y=94):
    """自販機(赤い胴): 見本の窓、ボタン、硬貨と札の口、取り出し口、脚、わきの空き缶入れ"""
    D=s.D
    s.rect(x,y,34,78,'rust',.6); s.rect(x,y,34,2,'rust',1.8); s.rect(x,y,2,78,'rust',1.5); s.rect(x+32,y+2,2,76,'black',1.6); s.rect(x+2,y+2,1,74,'rust',-.2)
    s.rect(x+2,y+3,30,39,'black',1.4); s.rect(x+3,y+4,28,36,'paper',3.0,True); s.rect(x+3,y+4,28,1,'paper',4,True); s.rect(x+3,y+39,28,1,'paper',2,True)
    for j in range(3):
        yy=y+6+j*11; s.rect(x+3,yy+9,28,2,'metal',2.2,True); s.rect(x+3,yy+10,28,1,'metal',1.2,True)
        for i in range(6):
            m=['teal','must','rust','navy','cream','plant','neon'][(i*3+j*5)%7]; xx=x+5+i*4+(i>2); t0=(i+j)%2
            s.rect(xx,yy+t0,3,9-t0,m,2.4,True); s.rect(xx,yy+t0,1,9-t0,m,3.2,True); s.rect(xx+2,yy+t0+1,1,8-t0,m,1.6,True); s.rect(xx,yy+3,3,3,'paper' if (i+j)%3 else m,3.2,True); s.rect(xx+1,yy+t0-1 if t0 else yy,1,1,'metal',3,True)
    for i in range(6): s.rect(x+5+i*4+(i>2),y+41,3,2,'teal' if (i*5)%7 else 'rust',3.4 if (i*5)%7 else 2.6,True)
    s.rect(x+3,y+45,28,12,'rust',.2); s.rect(x+3,y+45,28,1,'rust',1.2); s.rect(x+3,y+56,28,1,'rust',0)
    s.rect(x+22,y+46,8,10,'metal',1.3); s.rect(x+22,y+46,8,1,'metal',2.3); s.rect(x+24,y+48,4,1,'black',.6); s.rect(x+25,y+50,2,1,'teal',3.4,True); s.rect(x+24,y+53,4,2,'black',1.0); s.rect(x+24,y+53,4,1,'metal',2.0)
    s.rect(x+5,y+47,15,7,'rust',.5); s.rect(x+5,y+47,15,1,'rust',1.4); s.rect(x+7,y+49,9,1,'paper',2.2,True); s.rect(x+7,y+51,6,1,'paper',1.4,True)
    s.rect(x+4,y+59,26,11,'black',1.6); s.rect(x+4,y+59,26,1,'rust',1.6); s.rect(x+6,y+61,22,7,'black',.6); s.rect(x+6,y+61,22,2,'metal',.6); s.rect(x+6,y+61,22,1,'metal',1.6)      # 取り出し口のふた
    s.rect(x+2,y+72,30,2,'rust',-.2); s.rect(x+2,y+74,30,4,'black',1.0); s.rect(x+3,y+76,3,2,'metal',.6); s.rect(x+28,y+76,3,2,'metal',.6)
    D(P([(x+3,y+57),(x+31,y+57),(x+31,y+72),(x+3,y+72)])&~R(x+4,y+59,x+30,y+70),0)
    D(R(x+3,y+57,x+31,y+72),-1,('rust',)); s.rect(x+8,y+71,5,1,'rust',-.5); s.rect(x+20,y+57,4,2,'paper',.9)                                    # 下は暗い。貼り紙のあと
    s.rect(x+1,y+30,1,14,'rust',2.6); s.rect(x+26,y+66,3,2,'rust',-.6)
    bx=x-12; s.rect(bx,148,10,24,'metal',.5); s.rect(bx,148,2,24,'metal',1.3); s.rect(bx+8,148,2,24,'metal',-.3); s.rect(bx-1,146,12,3,'metal',1.3); s.rect(bx-1,146,12,1,'metal',2.2)      # 空き缶入れ
    s.poly((bx+2,152,bx+7,157),'black',.6,ell=True); s.rect(bx+1,160,8,1,'dark',.4); s.rect(bx+3,163,4,4,'paper',.6); s.rect(bx+3,163,4,1,'teal',.9); s.rect(bx+1,169,2,2,'rust',.6); s.rect(bx+6,145,3,2,'metal',1.8)
def club(s):
    """クラブ。打ち放しの壁、地下へ下りる階段、黒い扉、青緑のネオンの門、ロープの柵、貼り重ねたフライヤー"""
    D=s.D
    s.k=.5; s.rect(404,0,10,FL,'black',.9); s.k=1
    # 打ち放しの壁: 型枠の割り(1枚ずつ少しちがう)、セパ穴、笠木
    s.rect(414,14,158,158,'dark',1.3); r=np.random.RandomState(4)
    xs=[414,454,494,534,572]; ys=[16,42,70,96,172]
    for j in range(4):
        for i in range(4):
            x0,x1,y0,y1=xs[i],xs[i+1],ys[j],ys[j+1]; o=(-1,0,0,0,.3,-.3)[r.randint(6)]; s.rect(x0,y0,x1-x0,y1-y0,'dark',1.3+o); s.rect(x0,y0,x1-x0,1,'dark',.3); s.rect(x0,y0+1,x1-x0,1,'dark',2.3+o); s.rect(x0,y0,1,y1-y0,'dark',.3)
            if j<3:
                for x in (x0+10,x1-10):
                    for y in (y0+7,y1-7): s.rect(x,y,2,2,'black',.8); s.rect(x,y+2,2,1,'dark',2.4)
    s.rect(412,11,162,4,'dark',2.2); s.rect(412,11,162,1,'dark',3.0); s.rect(412,15,162,1,'black',.5)
    for x,y,w0,h0 in ((430,16,3,20),(462,16,2,34),(486,16,3,12),(520,16,2,16),(548,16,3,26),(566,16,2,40),(440,97,2,0),(545,46,2,14),(424,112,2,30)): D(R(x,y,x+w0,y+h0),-1,('dark',))   # 笠木からの雨だれ
    for x,y,w0,h0 in ((468,48,9,5),(522,62,12,4),(540,100,0,0)): D(R(x,y,x+w0,y+h0),-1,('dark',))                                                  # 補修のあと
    # 屋上: 看板の裏の骨組みと給水タンク
    for x in (440,470,500): s.rect(x,0,1,11,'black',1.2); s.line([x,11,x+14,0],'black',1.0)
    s.rect(436,4,72,1,'black',1.2); s.rect(532,0,24,9,'stock',.6); s.rect(532,0,2,9,'stock',1.5); s.rect(554,0,2,9,'stock',-.2); s.rect(530,-1,28,2,'stock',1.4); s.rect(532,4,24,1,'stock',-.2); s.rect(536,9,2,3,'black',1); s.rect(550,9,2,3,'black',1)
    s.rect(444,24,60,1,'dark',2.3); s.rect(444,36,60,1,'dark',.3); s.rect(444,24,1,13,'dark',2.3); s.rect(503,24,1,13,'dark',.3); marks(s,450,27,48,'dark',.5,False,7,8)       # 外した看板の跡
    for x in (446,500): s.rect(x,26,1,1,'rust',1.2); s.rect(x,34,1,1,'rust',1.2); s.rect(x,35,1,9+x%7,'rust',.2)
    t_=np.linspace(0,1,40); s.line([(428+(572-428)*a,58+5*4*a*(1-a)) for a in t_],'black',1.0,1)                                                  # 配線
    s.rect(536,48,8,2,'metal',1.4); s.rect(538,50,6,4,'metal',1.1); s.rect(538,50,6,1,'metal',2); s.rect(540,54,2,3,'metal',.6); s.rect(535,51,3,2,'black',1.6); s.rect(535,51,1,1,'rust',3,True)   # 防犯カメラ
    # 2階: 細い明かり取りと、屋上へのタラップ
    s.rect(515,35,48,11,'metal',.3); s.rect(515,35,48,1,'metal',1.2); s.rect(516,36,46,9,'black',.6); s.k=0; s.rect(518,38,42,5,'teal',1.3); s.rect(518,38,42,1,'teal',.4); s.k=1
    for x in range(524,560,8): s.rect(x,38,1,5,'black',.6)
    s.rect(515,46,48,1,'black',.8); D(R(515,47,563,49),-1,('dark',))
    for x in (557,566): s.rect(x,14,1,58,'metal',.6); s.rect(x,70,1,2,'metal',1.4)
    for y in range(17,70,4): s.rect(558,y,8,1,'metal',.3)
    D(sweep(R(557,14,567,72),2,1)&s.M('dark'),-1)
    # ダクト(つなぎ目の輪、ひじ)
    s.rect(419,15,9,82,'metal',.4); s.rect(419,15,2,82,'metal',1.3); s.rect(426,15,2,82,'metal',-.3)
    for y in (30,56,82): s.rect(418,y,11,2,'metal',1.0); s.rect(418,y,11,1,'metal',1.8); s.rect(418,y+2,11,1,'black',.8)
    s.poly([(419,97),(428,97),(435,104),(435,111),(427,111)],'metal',.4); s.line([419,97,427,111],'metal',1.3); s.rect(427,111,8,1,'black',1); s.rect(428,105,7,5,'black',.8)
    s.rect(422,40,2,3,'rust',.7); s.rect(420,66,3,2,'rust',.6); s.rect(424,88,2,4,'rust',.5)
    D(sweep(R(419,15,428,97),3,1)&s.M('dark'),-1)
    # ネオン: 桃色の小さな字と、階段を囲む青緑の門
    s.rect(437,69,54,20,'metal',.2); s.rect(438,70,52,18,'black',.9); s.rect(437,69,54,1,'metal',1.4); s.rect(444,88,2,6,'metal',.5); s.rect(482,88,2,6,'metal',.5); s.rect(444,64,1,5,'black',1); s.rect(484,62,1,7,'black',1)
    k=text(s,'CLUB',444,74,'neon',3.4,2,gap=2); halo(s,k,'neon',3,.8)
    s.poly([(478,76),(486,76),(482,83)],'teal',3.3,True)
    s.rect(436,96,56,76,'black',1.3)
    g=box(438,98,52,2)|box(438,98,2,70)|box(488,98,2,70)
    # 階段(下り)。奥ほど狭く、暗く。突き当たりに桃色の灯りがもれる扉
    s.k=0; s.rect(442,102,44,68,'black',.8)
    s.poly([(442,102),(486,102),(486,170),(442,170)],'dark',1.3); s.poly([(442,102),(450,110),(457,170),(442,170)],'dark',1.8); s.poly([(442,102),(486,102),(478,110),(450,110)],'dark',.6)
    for y in range(112,168,9): s.line([442,y+3,450+7*(y-110)/60.,y],'dark',1.0)                                                                   # わき壁の目地
    ys=[110,119,127,134,140,146,151,155,159,162,165,168,170]
    for i,(y0,y1) in enumerate(zip(ys,ys[1:])):                                                                                   # 下っていく段。下からの灯りで、下ほど明るい
        f=(y0-110)/60.; xl=int(round(450+7*f)); xr=int(round(478-7*f)); s.rect(xl,y0,xr-xl,y1-y0,'teal',np.floor(-.2+2.2*f**1.3)+.5); s.rect(xl,y0,xr-xl,1,'teal',np.floor(.9+2.4*f**1.2)+.5)
        if y1-y0>3: s.rect(xl,y1-1,xr-xl,1,'black',.8)
    s.rect(458,165,12,5,'neon',1.5); s.rect(460,167,8,3,'neon',2.6)                                                              # 底からもれる桃色
    s.line([444,130,455,168],'metal',2.3,1); s.line([484,130,473,168],'metal',1.6,1); s.rect(444,130,1,40,'metal',1.5); s.rect(484,130,1,40,'metal',1.1)
    for i in range(4): s.rect(446+i*2,138+i*8,1,2,'teal',3.2,True); s.rect(481-i*2,138+i*8,1,2,'teal',2.6,True)                       # 足もと灯が下へ並ぶ
    s.k=1; tube(s,g,'teal',3.5,6,1.1); s.rect(436,170,4,2,'metal',.6); s.rect(488,170,4,2,'metal',.6)
    for x,y in ((438,112),(438,150),(489,112),(489,150),(462,98)): s.rect(x,y,1,2,'metal',2.4,True)                                               # 管の留め金
    s.rect(442,170,44,2,'must',.9)
    for x in range(444,486,6): s.rect(x,170,3,2,'black',.5)                                                                                   # 段鼻の注意の縞
    # 黒い扉(わく、鋲、のぞき窓、取っ手、けり板、ドアクローザー)
    s.rect(497,103,36,69,'metal',.4); s.rect(497,103,36,1,'metal',1.4); s.rect(497,103,1,69,'metal',1.3); s.rect(532,104,1,68,'black',1)
    s.rect(500,106,30,66,'black',2.3); s.rect(500,106,30,1,'black',3.3); s.rect(500,106,1,66,'black',3.0); s.rect(529,106,1,66,'black',1.2)
    D(P([(501,107),(529,107),(529,128),(501,144)]),-1,('black',)); D(P([(501,171),(529,171),(529,160),(501,166)]),-1,('black',))
    for y in (110,136,160):
        for x in (503,526): s.rect(x,y,1,1,'metal',1.0)
    s.rect(510,121,10,4,'metal',.4); s.rect(510,121,10,1,'metal',1.3); s.rect(512,122,6,1,'neon',2.2,True); s.rect(523,136,3,12,'metal',1.0); s.rect(524,138,2,8,'metal',1.8); s.rect(524,138,1,8,'metal',2.6); s.rect(526,139,1,9,'black',.8)
    s.rect(501,162,28,8,'metal',.3); s.rect(501,162,28,1,'metal',1.2); s.rect(504,165,6,1,'black',.8); s.rect(516,167,9,1,'black',.8); s.rect(502,170,26,2,'metal',.7)
    s.rect(503,107,10,3,'metal',.9); s.rect(503,107,10,1,'metal',1.8); s.line([512,109,520,113],'metal',1.2)
    for x,y,w0,h0,m,b in((504,128,6,4,'paper',.9),(508,131,5,5,'must',1.0),(503,146,4,6,'teal',.9),(516,150,7,4,'paper',.7),(506,154,5,3,'neon',.8),(518,128,4,5,'cream',.8)): s.rect(x,y,w0,h0,m,b); s.rect(x,y,w0,1,m,b+.8); s.rect(x+1,y+2,w0-2,1,'black',1.2)
    s.rect(511,97,10,4,'metal',.9); s.rect(511,97,10,1,'metal',1.8); s.rect(514,101,4,2,'rust',3.4,True)                                          # 扉の上の赤い灯
    # 貼り重ねたフライヤー
    r=np.random.RandomState(11); FM=['paper','cream','neon','teal','must','burg','ash','brick','navy','paper','cream']
    s.rect(537,97,34,60,'black',1.4)
    cells=[(538+i*11+r.randint(-1,2),98+j*14+r.randint(-2,2)+(i%2)*3,r.randint(9,12),r.randint(12,15)) for j in range(4) for i in range(3)]+[(540+r.randint(0,20),100+r.randint(0,40),r.randint(8,11),r.randint(10,13)) for _ in range(5)]
    for x,y,w0,h0 in cells:
        w0=min(w0,571-x); h0=min(h0,158-y); m=FM[r.randint(len(FM))]; b=r.uniform(.6,1.2)
        s.rect(x+1,y+1,w0,h0,'black',.8); s.rect(x,y,w0,h0,m,b); s.rect(x,y,w0,1,m,b+.9); s.rect(x+w0-1,y+1,1,h0-1,m,b-.7); k=r.randint(4); m2='dark' if m in('paper','cream','must','ash') else 'paper'; b2=b+.3 if m2=='paper' else .5
        if k==0: s.poly((x+2,y+2,x+w0-3,y+w0-3),m2,b2,ell=True); s.rect(x+2,y+h0-3,w0-4,1,m2,b2)
        elif k==1: s.rect(x+1,y+2,w0-2,h0//3,m2,b2); s.rect(x+2,y+h0-4,w0-5,1,m2,b2)
        else:
            for yy in range(y+2,y+h0-2,2): s.rect(x+1,yy,r.randint(3,w0-1),1,m2,b2)
        if r.rand()<.35: s.poly([(x+w0-4,y+h0),(x+w0,y+h0),(x+w0,y+h0-4)],'black',1.4); s.rect(x+w0-4,y+h0-4,3,1,m,b+1.2)
        s.rect(x+w0//2,y,2,1,'paper',1.6)                                                                                                       # テープ
    for x,y,w0,h0 in ((540,112,5,3),(556,138,7,3),(563,104,4,5)): s.rect(x,y,w0,h0,'black',1.4)                                                    # 破れてのぞく下地
    # ロープの柵(扉の前)
    for x0,x1 in((496,514),(514,532)):
        t=np.linspace(0,1,20); s.line([(x0+1+(x1-x0)*a,153+6*4*a*(1-a)) for a in t],'burg',1.9,2); s.line([(x0+1+(x1-x0)*a,153+6*4*a*(1-a)) for a in t],'burg',2.8,1)
    for x in (496,514,532): s.rect(x,152,2,22,'brass',1.3); s.rect(x,152,1,22,'brass',2.3); s.rect(x-1,150,4,2,'brass',2.4); s.rect(x-1,149,2,1,'brass',3.2); s.rect(x-2,174,6,2,'brass',1.0); s.rect(x-2,174,6,1,'brass',1.9); s.rect(x,154,2,1,'brass',.4)
    s.rect(415,119,14,18,'metal',.5); s.rect(415,119,14,1,'metal',1.6); s.rect(428,120,1,17,'metal',-.2); s.rect(415,136,14,1,'black',1); s.rect(417,123,10,1,'dark',.3); s.rect(417,122,10,1,'metal',1.2); s.rect(425,128,2,3,'black',1); s.rect(417,131,5,3,'must',.6); s.rect(421,137,2,35,'metal',.3); s.rect(421,137,1,35,'metal',1.0)   # 分電盤と管
    pipe(s,430,112,172,2,'metal',.4,24,12)
def flowers(s,x,seed):
    """花のスタンド。三脚の台、花の山(光の当たる左上が明るい)、札とリボン"""
    r=np.random.RandomState(seed)
    s.line([x+11,146,x+3,175],'metal',.9); s.line([x+11,146,x+19,175],'metal',.3); s.line([x+11,146,x+11,173],'black',1.2); s.rect(x+5,162,13,1,'metal',.5); s.rect(x+2,174,3,2,'black',1.4); s.rect(x+18,174,3,2,'black',1.4)
    s.rect(x+7,146,9,2,'metal',.6); s.rect(x+7,146,9,1,'metal',1.5)
    s.poly([(x+11,148),(x-2,124),(x+2,110),(x+11,104),(x+20,110),(x+24,124)],'plant',.4); s.poly((x-1,106,x+23,134),'plant',.9,ell=True); s.poly((x+1,107,x+16,124),'plant',1.7,ell=True)
    for a in range(7): t=-1.57+(a-3)*.42; s.line([x+11,118,x+11+np.cos(t)*16,118+np.sin(t)*16],'plant',1.7 if a<4 else .9)
    for i in range(15):
        a=r.rand()*6.3; d=r.rand()**.5; px=int(x+10+np.cos(a)*d*10); py=int(120+np.sin(a)*d*12); m=['neon','neon','paper','must','burg','cream','neon','paper'][r.randint(8)]; b=1.9-(py>124)*.9-(px>x+14)*.6
        s.rect(px,py,3,3,m,b); s.rect(px+1,py-1,1,5,m,b); s.rect(px-1,py+1,5,1,m,b); s.rect(px,py,2,2,m,b+.9); s.rect(px+1,py+1,1,1,'must' if m!='must' else 'rust',b+1.2)
    s.rect(x+5,138,13,9,'paper',1.4); s.rect(x+5,138,13,1,'paper',2.4); s.rect(x+17,139,1,8,'paper',.5); s.rect(x+7,141,8,1,'rust',1.4); s.rect(x+7,144,6,1,'dark',.6)
    s.rect(x+6,147,3,12,'neon',1.4); s.rect(x+14,147,3,10,'cream',1.3); s.rect(x+6,147,1,12,'neon',2.2); s.poly([(x+6,159),(x+9,159),(x+7,162)],'neon',1.0); s.rect(x+14,147,1,10,'cream',2.1)
def caba(s):
    """キャバクラ。電飾の枠、内照式の看板、出勤パネル、花のスタンド"""
    D=s.D
    s.k=.5; s.rect(572,0,10,FL,'black',.9); pipe(s,576,0,FL,2,'metal',.2,40,14); s.k=1
    # 上の階: 塗り壁を柱形で3つに割る。窓まわりの額縁、軒の蛇腹
    s.rect(582,0,180,FL,'stock',.6); s.rect(582,0,4,FL,'stock',1.2); s.rect(582,0,1,FL,'stock',2.0); s.rect(758,0,4,FL,'stock',-.2)
    for x in (586,638,688,738): s.rect(x,0,6,56,'stock',1.0); s.rect(x,0,1,56,'stock',1.9); s.rect(x+5,0,1,56,'stock',-.4); s.rect(x+6,0,2,56,'stock',-.3)
    s.rect(582,22,180,5,'stock',1.1); s.rect(582,22,180,1,'stock',2.1); s.rect(582,26,180,1,'black',1.0)
    for x in range(586,760,6): s.rect(x,24,3,2,'stock',.1)                                                                                         # 歯形の飾り
    D(R(582,27,762,30),-1,('stock',))
    for i,x in enumerate((596,646,696)):
        s.rect(x-1,-2,40,21,'metal',.4); s.rect(x-1,18,40,1,'metal',1.4); s.k=0; s.rect(x+2,0,34,16,'burg',.9 if i!=1 else 1.5)
        for xx in range(x+3,x+36,4): s.rect(xx,0,1,16,'burg',.3 if i!=1 else .8); s.rect(xx+1,0,1,16,'burg',1.6 if i!=1 else 2.4)                 # カーテンのひだ
        s.rect(x+2,0,34,2,'black',.8)
        s.k=1; s.rect(x+18,0,2,16,'metal',.5); s.rect(x+18,0,1,16,'metal',1.3); s.rect(x-3,19,44,2,'stock',1.4); s.rect(x-3,19,44,1,'stock',2.2); s.rect(x-3,21,44,1,'black',.9)
        if i==2: s.rect(x+24,9,6,7,'black',.8,True); s.rect(x+26,6,2,3,'black',.8,True)                                                         # 窓辺の瓶
        if i==1: s.rect(x+20,0,1,16,'neon',2.0,True)
    ac2(s,736,31,.5,20,14); pipe(s,746,46,96,2,'metal',.4,18,8); D(R(748,48,750,96),-1,('stock',))
    s.rect(589,29,14,24,'brass',.6); s.rect(589,29,14,1,'brass',1.6); s.rect(602,30,1,23,'brass',-.2); s.rect(591,31,10,20,'black',1.2); s.rect(593,34,6,1,'brass',1.4); s.rect(593,38,6,1,'brass',1.2); s.rect(593,42,4,1,'brass',1.2); s.rect(593,46,5,1,'brass',.8)   # 金文字の表札
    for x,y,w0,h0 in ((612,30,2,10),(660,30,2,7),(700,30,2,14),(752,30,2,9),(624,40,14,4),(730,62,6,3)): D(R(x,y,x+w0,y+h0),-1,('stock',))
    # 腰から下はワイン色のタイルと金の縁
    tiles2(s,582,98,180,62,'burg',.6,8,16,12,.16,True,-.7); s.rect(582,96,180,2,'brass',1.0); s.rect(582,96,180,1,'brass',1.9); s.rect(582,98,180,1,'black',.9)
    s.rect(582,160,180,12,'black',1.6); s.rect(582,160,180,1,'brass',1.2); s.rect(582,161,180,1,'black',2.6)
    for x in range(590,760,28): s.rect(x,163,1,9,'black',.8)
    # 内照式の看板と電飾の枠
    s.rect(608,56,112,2,'metal',.4); s.rect(620,48,2,10,'metal',.7); s.rect(706,48,2,10,'metal',.7); s.rect(618,47,6,2,'metal',1.2); s.rect(704,47,6,2,'metal',1.2); s.line([622,50,640,57],'metal',.5); s.line([706,50,688,57],'metal',.5)
    halo(s,box(606,58,116,34),'neon',7,.85); s.rect(610,92,112,3,'black',.8)
    s.rect(606,58,116,34,'brass',.6); s.rect(606,58,116,1,'brass',1.8); s.rect(606,58,1,34,'brass',1.6); s.rect(606,91,116,1,'black',.9); s.rect(722,60,3,32,'brass',-.3); s.rect(721,58,1,34,'brass',-.3)
    s.rect(610,62,108,26,'black',1.6)
    s.k=0; s.rect(611,63,106,24,'neon',2.3); k=R(611,63,717,87); s.grad(k,.001+.9*np.clip(1-np.hypot((X-664)/50,(Y-75)/16),0,1)-.5*np.clip((X-700)/16,0,1)*(Y>78)); s.k=1
    for x,w0,k in((622,9,0),(634,6,1),(643,11,2),(657,7,0),(667,10,1),(680,6,2),(689,10,0)):                                                     # 読めない飾り文字
        s.rect(x,68,w0,2,'cream',4,True); s.rect(x,79,w0,2,'cream',3.6,True); s.rect(x+(w0-2 if k==1 else 0),68,2,13,'cream',4,True)
        if k==2: s.rect(x+w0//2-1,71,2,7,'cream',3.6,True)
        if k==0: s.rect(x+2,73,w0-2,2,'cream',3.6,True)
    s.rect(703,69,8,1,'cream',3,True); s.rect(703,74,6,1,'cream',3,True); s.rect(703,79,7,1,'cream',3,True)
    bulbs=[(x,60) for x in range(609,720,5)]+[(x,89) for x in range(609,720,5)]+[(608,y) for y in range(65,88,5)]+[(719,y) for y in range(65,88,5)]
    for i,(x,y) in enumerate(bulbs): s.rect(x,y,2,2,'lamp',4 if i%3 else 1.6,True)
    s.bulbs=bulbs
    # ひさしの垂れ幕と入口
    s.rect(628,92,74,2,'black',1.2); s.rect(630,92,70,7,'burg',1.3); s.rect(630,92,70,1,'burg',2.3); s.rect(630,97,70,1,'brass',1.4)
    for x in range(630,700,7): s.poly((x,95,x+7,103),'burg',1.3,ell=True); s.rect(x+1,99,2,3,'burg',2.2); s.rect(x+5,98,1,4,'burg',.3); s.rect(x+3,102,1,3,'brass',2.2)
    for x in (630,692):
        s.rect(x,99,8,73,'stock',1.0); s.rect(x,99,1,73,'stock',2.0); s.rect(x+7,99,1,73,'black',1.4); s.rect(x,166,8,6,'brass',.8); s.rect(x,166,8,1,'brass',1.8); s.rect(x,103,8,2,'brass',.8); s.rect(x,103,8,1,'brass',1.7)
        s.rect(x+2,106,4,59,'black',1.6)
    for x in (633,695):
        for i,y in enumerate(range(108,164,7)): s.rect(x,y,2,2,'lamp',4 if (i+x)%2 else 2,True)
    s.rect(638,100,54,72,'brass',.6); s.rect(638,100,54,1,'brass',1.6); s.rect(640,102,50,70,'burg',1.0); s.rect(640,102,50,1,'black',1.2)
    for x in (640,666):                                                                                                                       # 扉2枚: かまち、鏡板、だ円の窓、けり板
        s.rect(x,103,24,65,'burg',1.2); s.rect(x,103,1,65,'burg',2.2); s.rect(x+23,103,1,65,'burg',.2); s.rect(x,103,24,1,'burg',2.2)
        s.rect(x+4,108,16,34,'burg',.6); s.rect(x+4,108,16,1,'black',1.6); s.rect(x+4,108,1,34,'black',1.6); s.rect(x+19,109,1,33,'burg',2.0); s.rect(x+4,141,16,1,'burg',2.0)
        s.k=0; s.poly((x+7,112,x+17,138),'brass',1.0,ell=True); s.poly((x+8,113,x+16,137),'lamp',1.6,ell=True); s.poly((x+10,116,x+14,127),'lamp',2.6,ell=True); s.poly([(x+9,131),(x+15,125),(x+15,128),(x+9,134)],'lamp',2.6); s.k=1
        s.rect(x+4,146,16,18,'burg',.6); s.rect(x+4,146,16,1,'black',1.6); s.rect(x+4,146,1,18,'black',1.6); s.rect(x+19,147,1,17,'burg',2.0); s.rect(x+4,163,16,1,'burg',2.0); s.rect(x+7,149,10,12,'burg',1.2)
    s.rect(664,102,2,70,'lamp',3.0,True); s.rect(663,102,1,70,'black',1.0,True); s.rect(666,102,1,70,'burg',2.6)                                  # 少し開いた扉のすき間
    for x in (659,668): s.rect(x,124,3,26,'brass',1.2); s.rect(x,126,2,22,'brass',2.4); s.rect(x,126,1,22,'brass',3.2); s.rect(x,124,3,2,'brass',1.8); s.rect(x,148,3,2,'brass',.6)
    s.rect(640,168,50,4,'brass',.7); s.rect(640,168,50,1,'brass',1.8); s.rect(640,171,50,1,'black',1.2)
    # 出勤パネル(顔は描かない。色の四角とシルエットだけ)
    s.rect(587,103,42,52,'brass',.7); s.rect(587,103,42,1,'brass',1.9); s.rect(587,103,1,52,'brass',1.7); s.rect(628,104,1,51,'brass',-.2); s.rect(590,106,36,46,'black',1.0)
    s.rect(591,107,34,5,'burg',2.4,True); s.rect(596,109,10,1,'cream',3.4,True); s.rect(609,109,6,1,'cream',3.4,True); s.rect(618,109,3,1,'cream',3.4,True)
    for j in range(2):
        for i in range(3):
            x=592+i*11+(i>0); y=114+j*19; m=[['neon','teal','must'],['lamp','scarf','denim']][j][i]; off=(i,j)==(2,1); lv=1 if off else 3
            s.rect(x,y,10,14,m,lv,True); s.rect(x,y,10,1,m,lv+1,True); s.poly((x+3,y+3,x+7,y+8),m,lv-2 if not off else 0,True,ell=True); s.poly([(x+1,y+14),(x+2,y+10),(x+4,y+9),(x+6,y+9),(x+8,y+10),(x+9,y+14)],m,lv-2 if not off else 0,True)
            s.rect(x+1,y+15,8,2,'paper',3 if not off else 1,True); s.rect(x+2,y+16,5-(i+j)%3,1,'dark',1,True)
    s.rect(586,154,44,3,'brass',.6); s.rect(586,154,44,1,'brass',1.6); s.rect(586,157,44,1,'black',.9); s.rect(603,99,10,5,'metal',.8); s.rect(603,99,10,1,'metal',1.7); s.rect(605,103,6,1,'paper',3.6,True)
    D(sweep(R(587,103,629,157),2,2)&s.M('burg'),-1)
    # 花のスタンドと壁の灯り
    flowers(s,702,3); flowers(s,730,9)
    D(sweep(E((701,106,726,134))|E((729,106,754,134)),4,3)&s.M('burg'),-1)
def hotel(s):
    """ホテル。紺のタイル、ネオンの輪郭、目隠しの塀、料金の看板、空室の灯り"""
    D=s.D
    s.k=.5; s.rect(762,0,10,FL,'black',.9); pipe(s,765,0,FL,2,'metal',.3,44,30); s.k=1
    tiles2(s,772,0,188,84,'navy',1.0,5,10,21,.08,True,-.6,up=False); s.rect(772,0,5,FL,'navy',1.6); s.rect(772,0,1,FL,'navy',2.4)
    # 2階: アーチの窓。よろい戸は閉めてある。額縁とかなめ石、花台の手すり
    for i,x in enumerate((798,850,902)):
        s.poly((x-4,19,x+31,59),'sand',.7,ell=True); s.rect(x-4,39,36,37,'sand',.7); s.put((E((x-4,19,x+31,59))&~E((x-3,20,x+30,58))&(Y<39))|R(x-4,39,x-3,76),'sand',1.7,False); s.rect(x+31,39,1,37,'sand',-.2)
        s.rect(x+11,18,6,5,'sand',1.2); s.rect(x+11,18,6,1,'sand',2.0); s.rect(x+16,19,1,4,'sand',.2)                                              # かなめ石
        s.poly((x,23,x+27,57),'black',1.4,ell=True); s.rect(x,40,28,34,'black',1.4)
        k=(E((x,23,x+27,57))|R(x,40,x+28,74))&(Y<74)
        for y in range(27,74,4): s.put(k&(Y==y),'wood2',1.0,False); s.put(k&(Y==y+1),'wood2',.2,False)
        s.put(k&((X==x)|(X==x+1)),'black',.8,False)
        s.rect(x+13,24,2,50,'sand',.6); s.rect(x+13,24,1,50,'sand',1.4)
        if i==1: s.k=0; s.rect(x+15,30,2,44,'lamp',1.6); s.k=1                                                                                    # 細くもれる灯り
        s.rect(x-6,76,40,3,'sand',1.1); s.rect(x-6,76,40,1,'sand',2.0); s.rect(x-6,79,40,1,'black',1.0); [s.rect(xx,79,3,2,'sand',.4) for xx in (x-3,x+28)]
        for xx in range(x-4,x+33,4): s.rect(xx,66,1,10,'metal',.6)
        s.rect(x-5,65,38,1,'metal',1.3); s.rect(x-5,66,38,1,'black',1.0); s.rect(x-5,71,38,1,'metal',.4); s.rect(x-5,65,1,11,'metal',1.2); s.rect(x+32,65,1,11,'metal',.4)
        if i!=1:
            px=x+4+i*9; s.rect(px-3,71,7,5,'rust',.5); s.rect(px-3,71,7,1,'rust',1.4)
            for a in range(7): t=-1.57+(a-3)*.4; s.line([px,71,px+np.cos(t)*8,71+np.sin(t)*8],'plant',.9+(a%2)*.7)
        D(R(x-4,80,x+32,83),-1,('navy',)); D(R(x+2,83,x+4,83+(6,3,8)[i]),-1,('navy',))
    for x,y,w0,h0 in ((784,0,2,22),(838,0,3,12),(890,0,2,18),(944,0,3,30),(836,40,2,16),(942,52,2,14)): D(R(x,y,x+w0,y+h0),-1,('navy',))
    # 軒の帯とネオンの輪郭
    s.rect(772,84,188,8,'sand',.6); s.rect(772,84,188,1,'sand',1.8); s.rect(772,91,188,1,'sand',-.2); s.rect(772,92,188,2,'black',.9)
    for x in range(790,960,36): s.rect(x,85,1,6,'sand',-.2)
    s.rect(772,94,188,78,'navy',.5); stones(s,772,160,188,12,'stock',.7,26,8)
    tube(s,box(779,87,177,2)|box(779,0,2,89),'neon',3.4,5,1.0)
    for x in range(800,956,36): s.rect(x,86,2,4,'metal',.6); s.rect(x,86,1,4,'metal',1.6)
    for y in (20,54): s.rect(778,y,4,2,'metal',.6); s.rect(778,y,4,1,'metal',1.6)
    # 袖看板 HOTEL(すき間に突き出す)
    s.rect(758,6,16,76,'black',1.0); s.rect(758,6,16,1,'metal',1.2); s.rect(758,6,1,76,'metal',.8); s.rect(773,7,1,75,'black',.4); s.rect(774,14,4,2,'metal',1.0); s.rect(774,70,4,2,'metal',1.0); s.rect(774,16,4,1,'black',.8); s.rect(774,72,4,1,'black',.8)
    k=text(s,'HOTEL',763,11,'neon',3.4,2,True,gap=4); halo(s,k,'neon',2,.9)
    # 車寄せの奥(暗い)と、目隠しののれん
    s.k=.6; s.rect(790,96,160,64,'black',1.2); s.k=0; s.rect(790,96,160,20,'teal',.7); k=R(790,96,950,116); s.grad(k,.001-.4+1.3*np.clip(1-np.hypot((X-918)/60,(Y-100)/22),0,1)); s.k=1
    s.rect(786,94,4,78,'sand',.8); s.rect(786,94,1,78,'sand',1.8); s.rect(789,94,1,78,'sand',-.2); s.rect(950,94,10,78,'navy',.7)
    for i,x in enumerate(range(790,896,6)):
        h0=16+(i*7)%4; m='burg' if i%2 else 'sand'; b=.9 if i%2 else .5; s.rect(x,96,5,h0,m,b); s.rect(x,96,2,h0,m,b+.9); s.rect(x+4,96,1,h0,m,b-.7); s.rect(x,96+h0-1,5,1,m,b-.7); s.rect(x,96,5,2,'black',1.0)
    s.rect(790,94,106,2,'metal',.8); s.rect(790,94,106,1,'metal',1.7)
    # 目隠しの塀: 笠石、積んだブロック、すきま風の穴あきブロック、上の植え込み
    tiles2(s,796,117,98,55,'stock',1.0,7,14,31,.2,True,-.7); s.rect(796,117,98,2,'black',1.2)
    s.rect(794,113,102,4,'sand',1.1); s.rect(794,113,102,1,'sand',2.0); s.rect(794,116,102,1,'sand',.2); s.rect(895,114,1,3,'sand',.2)
    for x in (850,864,878):
        for y in (124,131): s.rect(x+2,y+1,10,5,'black',1.2); s.rect(x+6,y+1,2,5,'stock',1.4); s.rect(x+2,y+3,10,1,'stock',1.4)                    # 穴あきブロック
    r=np.random.RandomState(6)
    for x in range(796,894,3): h0=r.randint(3,8); w0=r.randint(3,6); b=r.choice([.3,.3,1.0,1.6]); s.rect(x,113-h0,w0,h0,'plant',b); s.rect(x,113-h0,2,2,'plant',b+.8)   # 塀の上の植え込み
    for x in (800,886): s.rect(x,168,5,4,'metal',.6); s.rect(x,168,5,1,'metal',1.5); s.rect(x+1,167,3,1,'lamp',3.4,True)                          # 足もとの照明
    for x,y,w0,h0 in ((798,119,2,9),(848,119,3,6),(880,140,2,12),(820,156,10,3),(866,160,14,4)): D(R(x,y,x+w0,y+h0),-1,('stock',))
    s.rect(812,166,8,6,'plant',.4); s.rect(868,168,6,4,'plant',.5); s.rect(840,169,5,3,'plant',.3)                                                 # 根もとの苔
    # 料金の看板(内照式): 箱、ひさし、柱の留め金
    s.rect(805,121,42,34,'metal',.5); s.rect(805,121,42,1,'metal',1.7); s.rect(805,121,1,34,'metal',1.5); s.rect(846,122,1,33,'black',1.0); s.rect(805,154,42,1,'black',1.0); s.rect(804,119,44,2,'metal',.9); s.rect(804,119,44,1,'metal',1.8)
    s.k=0; s.rect(808,124,36,28,'paper',2.7); s.k=1
    s.rect(808,124,36,5,'neon',2.4,True); s.rect(811,126,12,1,'cream',4,True); s.rect(826,126,8,1,'cream',4,True)
    for j,y in enumerate((132,139,146)): s.rect(810,y,9,4,'navy',2.2,True); s.rect(811,y+1,5,1,'paper',3.6,True); marks(s,822,y,20,'rust' if j==1 else 'dark',2 if j==1 else .6,True,4,20+j)
    s.rect(808,137,36,1,'paper',1.6,True); s.rect(808,144,36,1,'paper',1.6,True)
    D(sweep(R(805,121,847,155),2,2)&s.M('stock'),-1)
    # 入口: 奥の自動ドアと、空室/満室の灯り
    s.k=0; s.rect(902,118,40,54,'teal',.9); k=R(902,118,942,172); s.grad(k,.001+.7-.9*np.clip((Y-118)/50,0,1)); s.k=1
    s.rect(921,118,2,54,'black',1.0); s.rect(902,118,40,2,'black',1.0); s.rect(902,140,40,1,'black',1.2); s.rect(920,118,1,54,'metal',1.2); s.rect(923,118,1,54,'metal',.4)
    s.rect(904,122,16,14,'black',1.4,True)                                                                                                    # ガラスごしに見える部屋えらびのパネル
    for j in range(3):
        for i in range(4): on=(i*3+j*5)%4!=1; s.rect(905+i*4,123+j*4,3,3,'lamp' if on else 'navy',(2+(i+j)%2) if on else 1,True)
    s.rect(926,128,12,8,'teal',2.2,True); s.rect(928,130,8,1,'teal',3.4,True); s.rect(928,133,5,1,'teal',3.4,True)
    for x in (918,924): s.rect(x,142,2,12,'metal',1.6); s.rect(x,142,1,12,'metal',2.6)
    s.rect(900,170,44,2,'metal',.8); s.rect(900,170,44,1,'metal',1.8)
    for x in range(904,942,5): s.rect(x,150,1,22,'teal',.2); s.rect(x+1,150,1,22,'teal',1.6)                                                     # 目隠しの縦すだれ
    s.poly([(926,144),(934,144),(924,160),(924,148)],'teal',1.8)                              # ガラスの照り
    s.rect(896,96,6,76,'sand',.9); s.rect(896,96,1,76,'sand',1.9); s.rect(901,96,1,76,'sand',-.2); s.rect(942,96,8,76,'sand',.6); s.rect(942,96,1,76,'sand',1.5); s.rect(949,96,1,76,'black',1)
    for x in (896,942): s.rect(x,164,6 if x<900 else 8,8,'sand',.3); s.rect(x,164,6 if x<900 else 8,1,'sand',1.4)
    s.rect(899,97,46,16,'metal',.4); s.rect(899,97,46,1,'metal',1.5); s.rect(900,98,44,14,'black',1.0)
    s.rect(903,101,18,8,'teal',3.3,True); s.rect(903,101,18,1,'teal',4,True)
    for x in (906,913): s.rect(x,103,5,1,'dark',1,True); s.rect(x+2,103,1,5,'dark',1,True); s.rect(x,107,5,1,'dark',1,True)
    s.rect(924,101,18,8,'burg',1.0); s.rect(927,103,5,1,'burg',2.2); s.rect(929,103,1,5,'burg',2.2); s.rect(934,104,5,1,'burg',2.2); s.rect(934,107,5,1,'burg',2.2)
    # 塀の前の鉢(にせもののヤシ)
    for px in (856,):
        s.rect(px,158,16,16,'sand',.9); s.rect(px,158,16,2,'sand',1.8); s.rect(px,160,3,14,'sand',1.5); s.rect(px+13,160,3,14,'sand',.1); s.rect(px,173,16,1,'black',1.2); s.rect(px+1,160,14,1,'black',1.0)
        s.rect(px+7,134,2,24,'wood2',1.2); s.rect(px+7,134,1,24,'wood2',2.0); [s.rect(px+7,y,2,1,'black',1) for y in range(138,158,4)]
        for a in range(9): t=-1.57+(a-4)*.5; L=17+(a*5)%6; x1=px+8+np.cos(t)*L; y1=136+np.sin(t)*L*.8+abs(a-4)*2.2; s.poly([(px+7,135),((px+8+x1)/2,(135+y1)/2-4),(x1,y1),((px+8+x1)/2,(135+y1)/2-1),(px+9,135)],'plant',.6+(a%3)*.6); s.line([px+8,135,(px+8+x1)/2,(135+y1)/2-3],'plant',1.9)
    D(sweep(R(856,158,872,172),3,1)&s.M('stock'),-1)
    s.rect(778,150,8,22,'rust',.5); s.rect(778,150,8,1,'rust',1.6); s.rect(778,150,1,22,'rust',1.4); s.rect(785,151,1,21,'rust',-.3); s.rect(780,153,4,5,'paper',.7); s.rect(780,160,4,1,'black',1); s.rect(783,162,1,3,'metal',1.6); s.rect(780,144,4,6,'metal',.8); s.rect(780,144,4,1,'rust',3,True)   # 消火栓の箱と赤い灯
def ground(s):
    """濡れた通り: 縁石(石ごとの差と目地)、側溝のふた、舗装の継ぎ、白線。水たまり"""
    D=s.D
    s.rect(0,FL,W,H-FL,'stock',.5)
    r=np.random.RandomState(41); x=-11
    while x<W:                                                                                    # 縁石
        d=26+r.randint(-2,3); o=(-1,0,0,0,.3)[r.randint(5)]; s.rect(x,FL,d,7,'stock',.9+o); s.rect(x,FL+1,d-1,1,'stock',1.9+o); s.rect(x+d-1,FL,1,7,'black',1.2)
        if r.rand()<.3: s.rect(x+r.randint(2,d-8),FL+3,r.randint(3,7),2,'stock',.1)                # 欠け
        x+=d
    s.rect(0,FL,W,1,'black',1.0); s.rect(0,FL+7,W,1,'black',.9)
    for x0 in (228,700):                                                                          # 側溝のふた
        s.rect(x0,FL+1,30,6,'metal',.4); s.rect(x0,FL+1,30,1,'metal',1.4)
        for xx in range(x0+2,x0+29,3): s.rect(xx,FL+3,1,3,'black',.8)
    # 舗装: 大きな継ぎはぎと、掘り返しのあと。歩く帯(190〜205)には置かない
    for x0,y0,w0,h0,o in ((96,FL+9,70,6,-1),(300,206,90,10,-1),(500,FL+9,54,5,-1),(742,207,80,9,-1),(864,FL+9,60,6,-1),(180,207,60,9,1),(610,208,70,8,1)):
        s.rect(x0,y0,w0,h0,'stock',.5+o*.3); s.rect(x0,y0,w0,1,'stock',.1)
    for _ in range(46):                                                                           # 濡れた照り(横に長い塊)。上と下のはしだけ
        y=r.choice([r.randint(FL+9,FL+17),r.randint(206,H)]); x=r.randint(-10,W); w0=r.randint(10,34); s.rect(x,y,w0,1,'stock',r.choice([1.3,1.3,-.4]))
    for x0,x1 in ((210,300),(520,600),(770,860)):                                                 # ひび
        x=x0; y=r.randint(207,213)
        while x<x1: d=r.randint(3,9); s.rect(x,y,d,1,'black',.8); x+=d; y=int(np.clip(y+r.randint(-1,2),206,214))
    for x in range(8,W,64): s.rect(x,209,30,2,'paper',-.3); s.rect(x,209,30,1,'paper',.5); s.rect(x+r.randint(4,20),209,r.randint(3,7),2,'stock',.5)       # かすれた白線
    for cx in (312,598):                                                                          # マンホール(ふちの輪、すべり止めの模様)
        s.poly((cx-18,187,cx+18,196),'black',1.4,ell=True); s.poly((cx-17,187,cx+17,195),'metal',.4,ell=True); s.poly((cx-14,188,cx+14,194),'metal',1.0,ell=True)
        for xx in range(cx-11,cx+12,4): s.rect(xx,189,2,5,'dark',.3)
        s.rect(cx-9,191,18,1,'dark',.3); s.rect(cx-10,188,12,1,'metal',1.9)
    s.rect(636,FL,58,5,'burg',1.2); s.rect(636,FL,58,1,'black',1.4); s.rect(636,FL+4,58,1,'brass',.8); s.rect(640,FL+2,50,1,'burg',2.0)             # 入口の敷物
    pud=np.zeros((H,W),bool)
    for cx,cy,rx,ry in((66,200,26,3),(150,188,30,3),(196,203,22,3),(270,197,18,2),(384,190,28,3),(462,196,38,5),(540,206,22,3),(664,194,44,5),(742,205,24,3),(820,189,26,3),(884,200,36,4),(934,188,16,2)):
        k=((X-cx)/rx)**2+((Y-cy)/ry)**2<1+.25*np.sin(X*.7+cy); pud|=k&(Y>FL+8)
    s.m[pud]=START['night']; s.b[pud]=.4; s.rv[pud]=.55; s.f[pud]=0
    return pud
def props(s):
    """通りの小物(建物ぎわ)。足もとに濃い影、灯りと反対へのびる影"""
    D=s.D; gnd=lambda k: k&(Y>=FL)&(s.m==START['stock'])
    def shade(x0,x1,d=1): D(gnd(R(x0,FL,x1,FL+3)|R(x0+2,FL+3,x1-2,FL+4)),-1)
    def cast(pts): D(gnd(P(pts)),-1)
    # 立て看板(居酒屋の前、黒板): 木のわく、脚、ちょうつがい、チョークの字
    shade(74,96); cast([(75,176),(95,176),(84,187),(58,187)])
    s.poly([(77,146),(93,146),(95,175),(75,175)],'wood2',1.2); s.line([77,146,75,175],'wood2',2.2); s.line([93,146,95,175],'black',1.2); s.rect(77,146,16,1,'wood2',2.4); s.rect(76,145,18,1,'metal',.6)
    s.rect(79,148,12,21,'black',1.8); s.rect(79,148,12,1,'black',.6); s.rect(79,168,12,1,'wood2',1.8); s.rect(75,174,4,2,'wood2',.6); s.rect(91,174,4,2,'wood2',.6)
    s.rect(81,151,8,1,'cream',1.8); s.rect(81,154,6,1,'cream',1.5); s.rect(81,157,7,1,'cream',1.5); s.rect(81,161,5,1,'lamp',2.0); s.rect(81,164,7,1,'neon',1.6); s.rect(87,160,2,3,'cream',1.0)
    # 雑居ビルの前の内照式スタンド看板(おもりの台、コード)
    shade(282,298); s.rect(283,139,14,35,'metal',.4); s.rect(283,139,14,1,'metal',1.5); s.rect(283,139,1,35,'metal',1.3); s.rect(296,140,1,34,'black',1)
    s.rect(285,141,10,26,'paper',2.6,True); s.rect(285,141,10,5,'teal',2.6,True); s.poly([(287,153),(290,149),(293,153)],'rust',2.4,True); s.rect(289,153,2,5,'rust',2.4,True); s.rect(287,161,6,1,'dark',1,True); s.rect(287,164,4,1,'dark',1,True)
    s.rect(282,172,16,4,'black',1.6); s.rect(282,172,16,1,'metal',1.0); s.line([297,174,301,176,306,175],'black',.8)
    shade(354,402); cast([(367,176),(401,176),(404,181),(364,181)]); vend(s)
    # ゴミ袋(電柱の根元)、しばったダンボール、カラスよけの網
    shade(388,440)
    s.rect(388,160,12,15,'knit',.8); s.rect(388,160,12,1,'knit',1.9); s.rect(388,160,2,15,'knit',1.5); s.rect(398,161,2,14,'knit',-.1); s.rect(392,160,1,15,'black',1.2); s.rect(396,160,1,15,'knit',.2); s.rect(388,166,12,1,'paper',1.0); s.rect(389,169,4,3,'paper',.8)
    for cx,cy,rx,ry,b in((420,167,8,8,.6),(431,169,6,6,.3),(424,160,5,5,.8)):
        s.poly((cx-rx,cy-ry,cx+rx,cy+ry),'paper',b,ell=True); s.poly((cx-rx+1,cy-ry+1,cx+1,cy),'paper',b+1,ell=True)
        s.put(E((cx-rx,cy-ry,cx+rx,cy+ry))&~E((cx-rx-1,cy-ry-1,cx+rx-1,cy+ry-1)),'paper',b-1.6,False)
        s.poly((cx,cy+1,cx+rx-1,cy+ry),'paper',b-.8,ell=True); s.rect(cx-1,cy-ry-2,3,3,'paper',b+.4); s.rect(cx,cy-ry-3,1,2,'paper',b+1.4); s.line([cx-rx+3,cy+2,cx+1,cy+ry-2],'ash',.4); s.line([cx+1,cy-ry+2,cx+3,cy],'ash',.4)
    s.rect(414,172,24,3,'navy',.9)
    for x in range(414,438,3): s.rect(x,172,1,3,'navy',1.8)                                                                                     # カラスよけの網のはし
    # 放置自転車(フライヤーの壁の前)
    shade(546,592); D(gnd(E((548,175,592,181))),-1)
    for cx in (556,582):
        s.put(np.abs(np.hypot(X-cx,Y-166)-9)<1.0,'black',2.2,False); s.put((np.abs(np.hypot(X-cx,Y-166)-9)<1.0)&(Y<160)&(X<cx),'black',3.4,False); s.put(np.abs(np.hypot(X-cx,Y-166)-7.6)<.5,'metal',.9,False); s.rect(cx-1,165,2,2,'metal',1.4)
        for a in (0.3,1.35,2.4): s.line([cx-np.cos(a)*7,166-np.sin(a)*7,cx+np.cos(a)*7,166+np.sin(a)*7],'metal',.3)
    s.put((np.abs(np.hypot(X-556,Y-166)-10.5)<.8)&(Y<163)&(X>552),'black',1.2,False)                                                              # 泥よけ
    s.line([556,166,565,152],'teal',1.4,2); s.line([565,152,578,151],'teal',1.4,2); s.line([565,153,569,166],'teal',1.0,2); s.line([569,166,578,151],'teal',1.2,1); s.line([556,166,569,166],'metal',.6,1); s.line([578,151,582,166],'metal',1.2,1); s.line([578,151,577,144],'metal',1.2,1)
    s.line([565,151,578,150],'teal',2.4,1)
    s.rect(562,147,8,2,'black',1.6); s.rect(562,147,8,1,'black',2.6); s.rect(564,149,2,4,'metal',.8); s.line([573,143,580,142],'metal',1.4,1); s.rect(572,142,2,2,'black',1.4)
    s.rect(580,144,10,8,'metal',.5); s.rect(580,144,10,1,'metal',1.5); [s.rect(x,145,1,7,'dark',.3) for x in range(582,590,3)]; s.rect(580,148,10,1,'dark',.3); s.rect(582,146,6,3,'paper',.9)
    s.poly([(548,157),(564,157),(563,159),(549,159)],'teal',.8); s.rect(569,165,2,2,'metal',1.6); s.rect(567,168,5,1,'black',1.2); s.rect(558,160,3,2,'rust',.6); s.rect(574,156,2,2,'rust',.6)
    # タクシー乗り場の札(ホテルの右)
    shade(948,960); s.rect(952,120,2,56,'metal',.7); s.rect(952,120,1,56,'metal',1.6); s.rect(949,174,8,2,'stock',1.2); s.rect(949,174,8,1,'stock',2.0)
    s.rect(944,116,16,16,'black',.6); s.rect(945,117,15,14,'must',1.5); s.rect(945,117,15,1,'must',2.4); s.rect(945,130,15,1,'must',.5); text(s,'T',947,120,'black',.4,2,fix=False); s.rect(954,121,4,2,'black',.4); s.rect(954,125,4,2,'black',.4)
    s.rect(947,136,11,16,'paper',1.0); s.rect(947,136,11,1,'paper',2.0); s.rect(957,137,1,15,'paper',.2); [s.rect(949,y,7-(y%2)*2,1,'dark',.5) for y in range(139,150,3)]; s.rect(946,118,2,2,'rust',.8); s.rect(955,128,3,2,'rust',.8); s.rect(948,148,4,3,'rust',.5)
    # ほかの足もとの影: ビールケース、花のスタンド、ロープの柱、鉢
    shade(200,246); cast([(204,176),(246,176),(262,186),(226,186)]); shade(100,116); shade(56,74,1)
    shade(700,756); cast([(704,177),(722,177),(736,183),(716,183)]); cast([(732,177),(750,177),(764,183),(744,183)])
    for x in (496,514,532): cast([(x-2,176),(x+4,176),(x+12,184),(x+7,184)])
    shade(854,874); cast([(856,176),(874,176),(884,182),(864,182)]); shade(776,788)
    # マンホールの湯気(塊で、上へ細く)
    for y0,cx,w0,l in ((184,598,5,2),(179,600,4,2),(173,597,4,1),(167,600,3,1),(160,602,3,1),(154,600,2,1)):
        k=E((cx-w0,y0-3,cx+w0,y0+2))&~s.fix&(((X+Y)%2==0)|(l==2)&(np.abs(X-cx)<w0-2)); s.m[k]=START['stock']; s.b[k]=1.6+l; s.fix[k]=True
def front(s):
    """手前の電柱と電線"""
    for x0,y0,x1,y1,sag in((408,8,-20,0,22),(408,14,250,40,12),(408,8,980,4,34),(408,20,762,34,22),(408,26,582,22,8)):
        t=np.linspace(0,1,90); s.line([(x0+(x1-x0)*a,y0+(y1-y0)*a+sag*4*a*(1-a)) for a in t],'black',.3,1,True)
    s.rect(405,0,6,176,'stock',1.0); s.rect(405,0,1,176,'stock',2.3); s.rect(406,0,1,176,'stock',1.5); s.rect(410,0,1,176,'black',1.0); s.rect(409,0,1,176,'stock',.3); s.rect(403,172,10,4,'stock',.7); s.rect(403,172,10,1,'stock',1.8)
    for y in (40,76,112,150): s.rect(402+(y//36%2)*9,y,3,1,'metal',1.4); s.rect(402+(y//36%2)*9,y+1,3,1,'black',1)                                # 足場ボルト
    for y,h0 in ((52,8),(98,5),(160,7)): s.rect(407,y,2,h0,'stock',.1)
    s.rect(394,6,28,3,'metal',.6); s.rect(394,6,28,1,'metal',1.6); s.rect(397,2,2,4,'paper',1); s.rect(417,2,2,4,'paper',1); s.rect(397,2,1,4,'paper',2); s.rect(417,2,1,4,'paper',2); s.rect(400,24,16,2,'metal',.6); s.rect(400,24,16,1,'metal',1.5)
    s.rect(412,30,10,18,'metal',.5); s.rect(412,30,10,1,'metal',1.6); s.rect(412,30,1,18,'metal',1.3); s.rect(421,31,1,17,'black',1); s.rect(414,34,6,1,'dark',.3); s.rect(414,40,3,3,'must',.6); s.rect(414,48,1,10,'black',.4)
    for y in (64,118): s.rect(405,y,6,2,'metal',1.2); s.rect(405,y,6,1,'metal',2.0)
    s.poly([(403,84),(414,82),(415,106),(404,108)],'paper',.8); s.line([403,84,404,108],'paper',1.8); s.rect(406,87,6,1,'dark',.5); s.rect(406,90,5,1,'dark',.5); s.rect(406,94,6,5,'neon',1.2); s.rect(406,94,6,1,'neon',2.0); s.rect(406,101,4,1,'dark',.5); s.poly([(411,107),(415,106),(415,102)],'stock',.4)
    s.rect(405,126,6,18,'must',.5); s.rect(405,126,1,18,'must',1.5)
    for y in range(127,144,5): s.poly([(405,y),(411,y+3),(411,y+5),(405,y+2)],'black',.6)
def draw():
    s=G(); sky(s); s.lay=2; s.k=1
    back(s); izakaya(s); zakkyo(s); club(s); caba(s); hotel(s); pud=ground(s); props(s); front(s)
    Lw=np.zeros((H,W)); Lk=np.zeros((H,W)); Lc=np.zeros((H,W)); Lp=np.zeros((H,W))                 # 橙 / 白 / 青緑 / 桃
    def cone(L,cx,cy,r,p,sq=1.0): np.add(L,p*np.clip(1-np.hypot(X-cx,(Y-cy)*sq)/r,0,1)**1.4,out=L)
    def rcone(L,x0,y0,x1,y1,r,p,e=1.4): np.add(L,p*np.clip(1-np.hypot(np.maximum(np.maximum(x0-X,X-x1),0),np.maximum(np.maximum(y0-Y,Y-y1),0))/r,0,1)**e*(Y<FL+2),out=L)   # 四角い光源(戸口、看板)からの明るみ
    def pool(L,cx,rx,p,cy=194,ry=20): np.add(L,(Y>=FL)*p*np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry),0,1),out=L)
    def spill(L,x0,x1,p,n=56,sk=.55): q=(Y-FL)*sk; np.add(L,(Y>=FL+2)*((X>x0-q-8)&(X<x1-q+4))*np.clip(1-(Y-FL)/n,0,1)*p,out=L)
    def drip(L,cx,w0,n,p): np.add(L,(Y>=FL)*p*np.clip(1-np.abs(X-cx)/w0,0,1)*np.clip(1-(Y-FL)/n,0,1),out=L)
    # 居酒屋(橙)
    rcone(Lw,120,104,192,160,66,1.7); pool(Lw,156,70,.5,178,14); cone(Lw,102,118,52,1.6); cone(Lw,219,108,36,1.0); rcone(Lw,203,117,241,145,26,.7); cone(Lw,92,54,40,.6); Lw+=((Y>98)&(Y<FL)&(X>50)&(X<248))*.3
    Lw*=np.where((Y<96)&(X>44)&(X<256),np.clip((Y-62)/30.,.0,1)*.6+.4*(np.hypot(X-92,Y-54)<44),1)                                    # ひさしより上へは、下の灯りはほとんどとどかない
    Lw[:]=np.where(Y<FL,np.minimum(Lw,1.55),Lw)                                                    # 壁は白く飛ばさない
    spill(Lw,120,154,1.6); spill(Lw,158,192,1.6); pool(Lw,150,120,1.4,184,26); drip(Lw,102,8,40,.9)
    cone(Lw,38,96,34,1.5); cone(Lw,28,160,22,1.3); pool(Lw,28,30,.9,180,12)                                              # 路地の奥からの明るみ
    # 雑居ビル(白い蛍光灯)と自販機
    cone(Lk,282,112,44,1.7); cone(Lk,332,112,58,1.6,.9); pool(Lk,300,60,.7,182,12); cone(Lp,350,60,44,.5); cone(Lk,290,150,24,.8)
    cone(Lc,254,6,22,.7); cone(Lp,254,33,22,.7); cone(Lw,254,79,20,.7)
    rcone(Lk,370,98,398,134,40,1.2); pool(Lk,384,52,1.9,184,20)
    # クラブ(青緑の門、桃色の字)
    rcone(Lc,438,98,490,170,40,1.5); pool(Lc,464,84,2.3,186,26); rcone(Lp,444,74,486,84,22,1.0); drip(Lc,439,5,40,.8); drip(Lc,489,5,40,.8); cone(Lw,516,104,18,.6)
    # キャバクラ(桃色の看板、電球の橙)
    rcone(Lp,611,63,717,87,64,2.0); cone(Lw,665,128,64,1.2); cone(Lw,608,126,34,.9); cone(Lw,716,112,26,.8); cone(Lw,744,112,26,.8)
    pool(Lp,664,150,2.3,184,30); spill(Lw,660,670,1.4,40,.3); drip(Lp,664,40,44,.5)
    # ホテル(桃色の輪郭、青緑の空室)
    Lp+=1.25*np.clip(1-np.abs(Y-88)/24,0,1)*np.clip((X-772)/8,0,1)+.9*np.clip(1-np.abs(X-780)/20,0,1)*(Y<88)*(X>=772); cone(Lp,766,44,44,1.1)
    cone(Lw,802,158,18,1.1); cone(Lw,888,158,18,1.1)
    cone(Lc,916,106,48,1.5); rcone(Lk,808,124,844,152,36,1.1); pool(Lp,850,120,1.0,184,22); pool(Lc,922,44,1.4,186,18); pool(Lk,826,34,.8,180,10); spill(Lc,904,940,.9,36,.3)
    r=np.random.RandomState(9); N=np.zeros((H,W))                                                 # 濡れた路面のむら: 横に長い切れはし(段の境目と色のふちが、横の破線になる)
    for y in range(FL+8,H):
        x=-r.randint(12)
        while x<W: d=r.randint(6,22); N[y,max(0,x):x+d]=r.uniform(-.28,.28); x+=d
    for A in (Lw,Lk,Lc,Lp): A+=N*(A>.2)
    L=(Lw+Lk+Lc+Lp)*1.3+.38; L-=np.clip((30-Y)/30,0,1)*.3
    top=np.maximum(np.maximum(Lw,Lk),np.maximum(Lc,Lp))
    def zone(A,th,base):                                                                           # 色に染まる所。壁はふちだけ細い市松、路面は横の切れはし
        return base&(A>=top)&((A>th)|((A>th-.1)&CK&(Y<FL)))
    gr=(Y>=FL)&~pud&~s.fix&np.isin(s.m,[START['stock']])                                           # 濡れた地面は灯りの色に染まる
    s.m[zone(Lw,.95,gr)]=START['floor']
    k=zone(Lk,.95,gr); s.m[k]=START['metal']; s.b[k]-=.9
    k=zone(Lc,.95,gr); s.m[k]=START['scarf']; s.b[k]-=1.0
    k=zone(Lp,.95,gr); s.m[k]=START['burg']; s.b[k]-=.6
    k=pud&(Lw>.55)&(Lw>=top); s.m[k]=START['floor']; s.b[k]=1.5; s.rv[k]=1
    k=pud&(Lk>.5)&(Lk>=top); s.m[k]=START['metal']; s.b[k]=.3; s.rv[k]=1
    k=pud&(Lc>.5)&(Lc>=top); s.m[k]=START['teal']; s.b[k]=.6; s.rv[k]=1
    k=pud&(Lp>.5)&(Lp>=top); s.m[k]=START['neon']; s.b[k]=.1; s.rv[k]=1
    edge=pud&~np.roll(pud,-1,0); s.b[edge]+=1.3
    wl=(Y<FL)&(s.z==2)&~s.fix&(s.rv>.4)                                                             # 壁も、強い色の灯りのそばだけ染まる
    k=zone(Lc,1.0,wl&(s.m==START['dark'])); s.m[k]=START['wall']; s.b[k]-=.5
    k=zone(Lp,1.0,wl&(s.m==START['navy'])); s.m[k]=START['stock']; s.b[k]-=.3
    m=s.bake(L); lv=(m-1)%5
    ok=np.isin((m-1)//5,[NAMES.index(n) for n in ('lamp','brass','neon','teal','rust','paper','cream')])
    src=np.where((s.z==2)&(s.fix|(s.rv==0))&(lv>=3)&(Y<FL)&ok,m,0)                                # 光っているもの
    for y in range(FL+9,H):                                                                       # 水たまりには、そのまま逆さに映る
        dd=y-FL; ys=FL-1-dd*2; r=np.roll(src[ys],int(round(1.5*np.sin(y*1.7)))); on=(r>0)&pud[y]; l0=(r-1)%5
        m[y]=np.where(on,r-l0+np.maximum(l0-1,1),m[y])
    def streak(cx,wd,mat,l,y0,y1,seed=0,gap=(2,7)):
        """濡れた路面の映り込み: 縦にのびる柱。まん中ほど長く、下へ行くほど段が落ち、ところどころ横に切れる"""
        r=np.random.RandomState(int(cx*7+wd+seed)); x=int(cx-wd/2.)
        while x<cx+wd/2.:
            w=r.randint(2,4); t=abs(x+w/2.-cx)/(wd/2.+1); n=int((y1-y0)*(1-.55*t*t)*r.uniform(.55,1)); ph=r.randint(5); ya=y0+(r.randint(0,5) if wd>40 else 0)
            for y in range(ya,min(H,y0+n)):
                f=(y-y0)/float(max(1,n)); lv_=l-(f>.4)-(f>.75)
                if lv_<1 or ((y+ph)%7==0 and f>.25) or (f>.7 and (y+ph)%3==0): continue
                m[y,max(0,x):max(0,min(W,x+w-(f>.5)))]=START[mat]+lv_
            x+=w+r.randint(*gap)
    streak(102,12,'rust',3,177,204); streak(102,5,'lamp',3,176,188); streak(156,30,'lamp',2,177,196); streak(219,34,'rust',2,177,190,1)
    streak(282,8,'paper',1,177,190); streak(384,24,'paper',2,176,196); streak(290,10,'teal',2,177,188,2)
    streak(439,5,'teal',3,176,212); streak(489,5,'teal',3,176,212); streak(464,34,'teal',2,177,204); streak(465,24,'neon',2,177,190,3)
    streak(664,96,'neon',3,177,208,0,(2,6)); streak(634,4,'lamp',3,176,198); streak(696,4,'lamp',3,176,198); streak(665,5,'lamp',4,176,200)
    streak(768,10,'neon',3,177,210); streak(868,150,'neon',1,178,196,5,(5,14)); streak(912,18,'teal',3,176,204); streak(826,26,'paper',2,177,190); streak(932,12,'teal',2,177,196,4)
    return s,L,m
THINGS=[['g_back',6,96,44,76],['g_izakaya',116,98,80,74],['g_zakkyo',268,94,98,78],['g_club',436,70,56,102],['g_caba',606,58,116,114],['g_hotel',796,84,154,88],
        ['g_kanban',75,146,20,30],['g_vend',367,94,34,78],['g_trash',388,158,50,18],['g_bike',546,142,46,34],['g_taxi',944,116,16,60]]
META=dict(w=W,things=THINGS,back=24,roof=[[46,252],[630,700]],flicker=[[442,72,46,14],[245,21,18,24],[760,8,14,74],[210,100,9,13]])
if __name__=='__main__':
    import sys,json,os,tempfile
    s,L,m=draw(); assert m.min()>0 and m.max()<1+5*len(NAMES)
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); from fine_rooms import fine; save(fine('gai',m),O+'/gai.png'); json.dump(META,open(O+'/gai.json','w'),separators=(',',':')); sys.exit()
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(tempfile.gettempdir(),'gai_check.png')
    if len(sys.argv)>3: x0,x1=int(sys.argv[2]),int(sys.argv[3]); view(m[:,x0:x1],4).save(out)
    else: view(m,2).save(out)
    print(out)
