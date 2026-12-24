"""繁華街の通り。レコード屋の先の路地を抜けた所。雨の夜。作り方は street.py と同じ(材質を塗る→灯りで段を決める→ディザ)。960×216。
光の物語: 左の居酒屋の提灯(橙)から始まり、右へ行くほど冷たく艶っぽくなる。主役のネオンは3つだけ
(クラブの青緑の門、キャバクラの桃色の看板、ホテルの桃色の輪郭)。建物の上のほうと、建物のすき間は暗いまま残す。
python gai.py save … assets/gai.png と gai.json を書く / python gai.py [出力.png [x0 x1]] … 色つきの確認画像"""
from street import *                                 # St, cloth と、shop / palette 一式
import street as _st
rng=np.random.RandomState(77); _st.rng=np.random.RandomState(78)      # St.wear は street 側の乱数を使う
D=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]
FONT=dict(H='101 101 111 101 101',O='111 101 101 101 111',T='111 010 010 010 010',E='111 100 110 100 111',L='100 100 100 100 111',C='111 100 100 100 111',U='101 101 101 101 111',B='110 101 110 101 110')
def box(x,y,w,h): k=np.zeros((H,W),bool); k[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=True; return k
def grow(k):
    o=k.copy(); o[1:]|=k[:-1]; o[:-1]|=k[1:]; o[:,1:]|=k[:,:-1]; o[:,:-1]|=k[:,1:]; return o
def halo(s,k,mat,R=5,p=1.0):
    """ネオンのまわりのにじみ。壁の材質を、近いほど濃く、その色の暗い段に置き換える"""
    d=np.full((H,W),99); c=k.copy()
    for i in range(1,R+1): n=grow(c); d[n&~c]=i; c=n
    ok=(s.z==2)&~s.fix&(d<=R)&(Y<FL); a=ok&(D+.47<(1-d/(R+1.))*1.3*p-.08); s.m[a]=START[mat]; s.b[a]=0; s.fix[a]=True; s.b[a&(d<=2)&(D+.47<.75*p)]=1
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
    """灯りのついた窓の中。外の灯りは受けず、中の灯りの丸い明るみだけを持つ"""
    s.k=0; s.rect(x,y,w,h,m,b); g=(slice(max(0,y),y+h),slice(x,x+w)); cx=x+w/2 if cx is None else cx; cy=y+h*.3 if cy is None else cy
    s.b[g]=b+p*np.clip(1-np.hypot((X[g]-cx)/r,(Y[g]-cy)/r),0,1)-.45*np.clip((Y[g]-(y+h*.6))/(h*.4),0,1); s.k=1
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
    s.k=.6; s.rect(0,0,10,FL,'wall2',.3)
    for y in range(6,170,12): s.rect(0,y,10,1,'wall2',.05)
    s.k=0; s.rect(18,60,16,96,'night',1.6); q=(slice(60,156),slice(18,34)); s.b[q]=1.0+(Y[q]-60)/96*2.4                                     # 路地の奥(向こうの通りの明るみ)
    s.rect(18,84,7,72,'navy',1,True); s.rect(28,70,6,86,'night',1,True); s.rect(20,92,2,3,'lamp',1,True); s.rect(30,80,2,3,'lamp',2,True); s.rect(21,104,2,3,'teal',1,True)
    s.rect(18,138,16,18,'wall2',1.6,True); s.rect(18,138,16,1,'dark',1,True); s.rect(18,148,16,8,'floor',2.6,True); s.rect(21,152,10,4,'floor',3.4,True)   # 向こうの通りの灯りと電柱
    for r0,m,b in((3.2,'neon',3),(1,'teal',3)): s.put((np.abs(np.hypot(X-29,Y-122)-r0)<.8)&(X>=18)&(X<34),m,b,True)                             # 遠くの丸いネオン
    s.k=.5; s.poly([(10,0),(18,0),(18,156),(10,172)],'dark',1.2); s.k=.9; s.poly([(34,0),(48,0),(48,172),(34,156)],'wood2',.1); s.k=.5
    s.k=.9; s.poly([(10,172),(18,156),(34,156),(48,172)],'stock',.7); s.line([20,156,32,156],'floor',1.8); s.line([24,158,22,171],'dark',.3); s.rect(28,163,9,1,'dark',.3); s.k=.5
    for y in range(8,150,11): s.rect(10,y,8,1,'dark',.6)
    s.k=.9
    for y in range(4,160,7): s.rect(34,y,14,1,'wood2',-.3)
    s.k=.5
    s.rect(12,0,2,152,'metal',.6); s.rect(11,70,4,2,'metal',1.3); s.rect(15,24,1,120,'dark',.3)                                                  # 雨どい
    s.line([18,34,34,44],'black',0,1,True); s.line([18,18,34,10],'black',0,1,True); s.line([18,50,34,47],'black',0,1,True)
    s.rect(36,86,5,3,'metal',1.0); s.rect(37,89,3,3,'lamp',3.4,True); s.rect(38,92,1,1,'lamp',2,True)                                                                             # 裏口の小さな灯り
    s.k=.8; s.rect(40,118,5,10,'metal',.7); s.rect(40,118,5,1,'metal',1.6); s.rect(42,128,1,36,'metal',.4)
    s.rect(38,100,9,14,'paper',.4); s.rect(40,103,5,1,'dark',.3); s.rect(40,106,4,1,'dark',.3); s.poly([(42,114),(47,114),(47,109)],'dark',.5)   # はがれかけの貼り紙
    s.rect(1,96,8,12,'navy',.9); s.poly([(7,100),(3,102),(7,104)],'paper',1.4); s.rect(1,96,8,1,'navy',1.8)                                       # 戻る矢印の札
    s.k=1; s.rect(2,150,7,22,'metal',.4); s.rect(2,150,2,22,'metal',1.2); s.rect(3,146,5,4,'metal',.2); s.wear(0,0,10,170,10,-.5,vert=True,only='wall2')
def lantern(s,cx,y,w,h,lit=True):
    """赤提灯。上下の黒い輪、横の骨、まん中の明るみ"""
    b=3 if lit else 1; s.poly((cx-w//2,y,cx+w//2,y+h),'rust',b,lit,ell=True); s.rect(cx-w//2+2,y+2,w-3,h-3,'rust',b,lit) if w<9 else None
    if lit: s.poly((cx-w//4,y+h//5,cx+w//4,y+h-h//5),'rust',4,True,ell=True)
    for yy in range(y+3,y+h-1,3): k=box(cx-w//2,yy,w+1,1)&(s.m==START['rust'])&(Y>=y); s.b[k]-=.9 if w>=9 else 0
    s.rect(cx-w//4,y-1,w//2+1,2,'black',1.2); s.rect(cx-w//4,y+h-1,w//2+1,2,'black',1.2); s.rect(cx,y-4,1,3,'black',.6)
def izakaya(s):
    """居酒屋。瓦のひさし、のれん、すりガラスの引き戸、赤提灯、品書きの札、ビールケース"""
    s.poly([(44,12),(254,12),(250,24),(48,24)],'dark',1.2); s.rect(44,10,210,3,'dark',2.0)
    for x in range(48,252,6): s.rect(x,13,1,11,'dark',.5)
    s.rect(50,24,198,58,'wood2',.5); s.rect(50,24,198,3,'dark',.2)
    for y in range(30,80,7): s.rect(50,y,198,1,'wood2',0)
    for x in (50,146,245): s.rect(x,24,3,58,'wood2',1.1)
    # 2階: 障子あかりの窓と、閉めた雨戸、縦の木の看板、換気扇
    s.rect(62,34,62,40,'wood2',1.0); glass(s,65,37,56,34,'cream',2.0,84,46,1.0,30)
    for x,y,w0,h0 in((100,58,8,13),(101,56,6,2),(103,50,2,6),(102,49,4,1),(73,64,10,7),(72,63,12,1),(110,66,5,5),(111,65,3,1)): s.rect(x,y,w0,h0,'cream',1,True)   # 障子に映る一升瓶、鉢、湯のみ
    for a in range(5): t_=-1.57+(a-2)*.5; s.line([78,63,78+np.cos(t_)*9,63+np.sin(t_)*9],'cream',1,1,True)
    for x in range(72,121,8): s.rect(x,37,1,34,'wood2',1.3,True)
    for y in (48,59): s.rect(65,y,56,1,'wood2',1.3,True)
    s.rect(92,37,2,34,'wood2',.9,True); s.rect(60,74,66,3,'wood2',1.5)
    s.rect(160,34,58,40,'wood2',1.0); s.rect(163,37,52,34,'dark',.9)
    for y in range(39,70,4): s.rect(163,y,52,1,'wood2',.5)
    s.rect(188,37,2,34,'wood2',1.1); s.rect(158,74,62,3,'wood2',1.5); s.rect(204,37,11,34,'burg',.5); s.rect(204,37,1,34,'burg',1.3)             # 少し開いた雨戸の奥のカーテン
    s.rect(132,28,12,48,'wood',.5); s.rect(132,28,12,1,'wood',1.5); s.rect(133,29,1,46,'wood',1.1)
    for y in (33,43,53,63): s.rect(135,y,6,1,'cream',1.0); s.rect(137,y+1,2,6,'cream',1.0); s.rect(135,y+4,6,1,'cream',.8)
    s.rect(137,24,2,4,'metal',.8)
    s.rect(224,40,20,16,'metal',.5); s.rect(224,40,20,1,'metal',1.5)
    for y in range(43,55,3): s.rect(226,y,16,1,'dark',.3)
    s.wear(224,56,20,24,10,-.7,vert=True); s.wear(224,40,20,16,5,.3,'rust',only='metal')                                                          # 換気扇の下の油じみ
    # ひさし
    s.poly([(46,82),(252,82),(256,86),(256,95),(42,95)],'dark',1.2)
    for x in range(44,256,7): s.line([x+3,83,x,94],'dark',.5)
    s.rect(46,81,206,2,'dark',2.1); s.rect(42,95,214,3,'wood2',1.4); s.rect(42,95,214,1,'wood2',2.3)
    # 1階
    s.rect(50,98,198,74,'wood',.3); s.rect(50,98,198,3,'wood',-.5)
    for x in range(54,248,9): s.rect(x,101,1,61,'wood',-.2)
    s.rect(50,162,198,10,'stock',.6); s.rect(50,162,198,1,'stock',1.4)
    for x in (50,245): s.rect(x,98,3,74,'wood2',1.1)
    for x in (52,240): s.poly([(x,98),(x+3,98),(x+3,110),(x,104)],'wood2',1)
    # 引き戸(すりガラス)
    s.rect(116,100,80,72,'wood2',.9); s.rect(116,100,80,1,'wood2',1.9); glass(s,120,104,72,56,'brass',1.9,156,122,1.5,40)
    s.k=0
    for cx,w0,h0 in((132,10,16),(146,7,22),(170,12,14),(182,6,20)): s.poly((cx-w0//2,160-h0,cx+w0//2,162),'brass',1.3,ell=True)             # すりガラスごしの人いきれ(ぼやけた影)
    s.rect(120,146,72,14,'brass',1.2); s.k=1
    for x in range(120,192,6): s.rect(x,104,1,56,'wood2',1.4,True)
    for y in (120,142): s.rect(120,y,72,1,'wood2',1.4,True)
    for x in (154,): s.rect(x,104,4,68,'wood2',1.0,True); s.rect(x,104,1,68,'wood2',1.8,True)
    s.rect(120,160,72,10,'wood',1.2,True); s.rect(120,160,72,1,'wood',2.2,True); s.rect(120,170,72,2,'metal',.9); s.rect(150,130,2,9,'dark',.4,True); s.rect(160,130,2,9,'dark',.4,True)
    s.rect(112,170,88,2,'stock',1.6)
    # のれん
    s.rect(114,99,84,2,'wood',1.6)
    for i in range(5):
        x=118+i*16; h0=(20,22,21,22,20)[i]; s.rect(x,101,15,h0,'navy',1.5 if i%2 else 1.9); s.rect(x,101,15,2,'navy',.8); s.rect(x,101+h0-1,15,1,'navy',.7); s.rect(x+14,103,1,h0-2,'navy',.8)
    s.put(np.abs(np.hypot(X-157.5,Y-111)-6)<1.1,'cream',2.2,False)
    for x in (122,138,170,186): s.rect(x,106,7,1,'cream',2.0); s.rect(x+3,106,1,10,'cream',2.0); s.rect(x,112,7,1,'cream',1.8)
    # 赤提灯(大)と、軒下の小さな提灯の列
    lantern(s,102,104,18,30)
    for j,row in enumerate(('#.#######','.#..#.#..','..#######','#.#.#.#.#','.##.#.#.#','..##...##','#.#######','#.#.....#','#.#######')):
        for i,c in enumerate(row):
            if c=='#': s.rect(98+i,114+j,1,1,'black',0,True)
    for i,x in enumerate((204,214,224,234)): s.rect(x,98,1,4,'black',.6); lantern(s,x,102,7,10,i!=2)
    s.line([200,100,238,100],'black',.6)
    # 品書きの札
    s.rect(56,106,32,2,'wood2',1.4)
    for i,x in enumerate(range(57,87,5)):
        if i==4: continue
        h0=16+(i*3)%4; m='cream' if i%3 else 'paper'; s.rect(x,108,4,h0,m,1.1); s.rect(x,108,4,1,m,1.9)
        for y in range(111,104+h0,3): s.rect(x+1,y,2,2 if (y+i)%2 else 1,'dark',.6)
        s.rect(x+1,105+h0,2,2,'rust',1.4)
    s.rect(77,126,5,9,'cream',.7); s.wear(56,108,32,20,5,-.5)                                                                                   # 落ちかけの1枚
    # 格子窓とビールケース
    s.rect(200,114,44,34,'wood2',1.0); glass(s,203,117,38,28,'brass',1.5,222,124,.9,24)
    for x in range(204,241,3): s.rect(x,117,1,28,'wood2',1.3,True)
    s.rect(203,130,38,1,'wood2',1.3,True); s.rect(198,148,48,2,'wood2',1.6)
    for x,y,m in((202,150,'must'),(202,161,'must'),(224,161,'rust')):
        s.rect(x,y,20,11,m,.9); s.rect(x,y,20,1,m,2.0); s.rect(x+2,y+3,16,2,'dark',.3); s.rect(x+2,y+7,16,2,'dark',.3); s.rect(x+9,y+1,1,10,m,1.3); s.wear(x,y,20,11,3,-.6,only=m)
    for x in range(226,243,4): s.rect(x,157,2,4,'wood2',.9); s.rect(x,156,2,1,'brass',1.8)                                                       # 空き瓶の口
    s.rect(206,146,5,4,'metal',1.2); s.rect(206,146,5,1,'metal',2.2)                                                                             # 灰皿がわりの缶
    # 傘立て、盛り塩、メーター
    s.rect(104,150,10,22,'metal',.5); s.rect(104,150,10,1,'metal',1.7); s.line([108,152,106,132],'navy',1.4,3); s.line([106,132,104,130,103,133],'wood',1.6,1); s.line([111,152,113,136],'paper',1.2,2)
    s.poly([(197,172),(199,168),(201,172)],'paper',2.0)
    s.rect(60,140,12,14,'metal',.6); s.rect(60,140,12,1,'metal',1.5); s.poly((63,143,69,149),'dark',.3,ell=True); s.rect(65,154,2,8,'metal',.3)
    pot(s,39,9,8,9,.6)
    s.wear(50,26,198,54,40,-.5,vert=True,only='wood2'); s.wear(50,26,198,54,24,-.4,only='wood2'); s.wear(50,101,198,60,26,-.5,vert=True,only='wood'); s.wear(50,101,198,60,16,-.4,only='wood'); s.wear(50,101,198,60,8,.5,only='wood')
def zakkyo(s):
    """雑居ビル。縦に並ぶ袖看板、狭い階段、郵便受け、エレベーター"""
    s.k=.5; s.rect(250,0,12,FL,'dark',.4); s.rect(256,0,2,FL,'metal',.4); s.rect(255,110,4,2,'metal',1.1); s.rect(251,128,5,9,'metal',.7); s.k=1    # すき間
    s.rect(262,0,142,FL,'wall',.45); tiles(s,262,0,142,92,'wall',.25,6,12); s.rect(262,0,6,FL,'wall',.85); s.rect(398,0,6,FL,'wall',.2)
    for y in (30,88): s.rect(262,y,142,4,'stock',.9); s.rect(262,y,142,1,'stock',1.7); s.rect(262,y+4,142,2,'dark',.2)
    # 3階(上は画面の外): ブラインドの下りた暗い窓
    s.rect(298,0,100,22,'metal',.3); s.rect(300,0,96,20,'dark',.7)
    for y in range(1,14,2): s.rect(300,y,96,1,'metal',.1)
    for x in (332,364): s.rect(x,0,2,20,'metal',.5)
    glass(s,302,9,28,11,'denim',.8,316,15,1.2,16); s.rect(302,9,28,1,'metal',.6); s.rect(308,13,4,7,'black',1.0,True); s.rect(306,15,2,2,'black',1.0,True); s.rect(312,14,2,2,'black',1.0,True); s.rect(318,16,9,4,'black',1.0,True)
    s.rect(370,6,18,11,'paper',.5); s.rect(372,8,10,1,'rust',.9); s.rect(372,11,13,1,'dark',.4); s.rect(372,14,8,1,'dark',.4)                     # 空き部屋の貼り紙
    s.rect(272,0,16,22,'metal',.3); s.rect(274,0,12,20,'dark',.9)
    # 2階: スナック。ワイン色のカーテンごしの灯り、窓辺の瓶、ガラスの切り文字
    s.rect(298,40,100,40,'metal',.3); s.rect(298,40,100,1,'metal',1.2); glass(s,300,42,96,36,'burg',1.6,350,50,1.1,36)
    s.k=0
    for x in range(302,396,7): s.rect(x,42,1,36,'burg',1.0)
    s.poly([(300,42),(316,42),(306,78),(300,78)],'burg',.9); s.poly([(380,42),(396,42),(396,78),(390,78)],'burg',.9)
    s.k=1; s.rect(349,42,1,5,'dark',0,True); s.poly([(345,50),(354,50),(352,46),(347,46)],'brass',1.2,True); s.rect(347,51,6,2,'lamp',3.6,True)
    for i,x in enumerate(range(304,330,4)): h0=6+(i*5)%5; s.rect(x,78-h0,2,h0,'dark',.6+(i%2)*.6,True); s.rect(x,77-h0,1,2,'dark',1.2,True)
    for x in (332,364): s.rect(x,42,2,36,'metal',.5); s.rect(x,42,1,36,'metal',1.2)
    marks(s,368,56,26,'cream',2.4,True,8,3); s.rect(298,80,100,2,'metal',1.1)
    s.rect(272,40,16,40,'metal',.3); glass(s,274,42,12,36,'paper',1.0,280,44,.6,20); s.rect(274,60,12,1,'metal',.6); s.line([274,78,286,62],'metal',.9)   # 階段室の窓
    ac(s,304,22,.5); s.rect(322,34,1,54,'metal',.4); s.wear(322,36,3,50,6,-.6,vert=True)
    # 1階: 階段の入口
    s.rect(262,92,142,80,'stock',.55); s.rect(268,94,28,78,'metal',.25)
    s.k=.75; s.rect(270,96,24,76,'dark',.5)
    for i in range(10): y=167-i*5; s.rect(271+i//2,y,22-i,1,'stock',2.3-i*.15); s.rect(271+i//2,y+1,22-i,4,'stock',1.0-i*.08)
    s.rect(270,96,24,18,'dark',.1); s.line([292,158,287,112],'metal',1.2,1); s.line([272,160,276,116],'metal',.6,1)
    s.k=1; s.rect(275,98,14,2,'paper',3.7,True); s.rect(274,97,16,1,'metal',1.0)
    s.rect(270,168,24,4,'stock',1.3); s.rect(270,168,24,1,'must',1.2)
    # ロビー: 案内板、郵便受け、エレベーター
    s.k=.85; s.rect(296,94,70,78,'stock',.7); s.rect(296,94,70,5,'dark',.2); s.rect(296,166,70,6,'stock',1.2); s.rect(296,166,70,1,'stock',2.0); tiles(s,296,99,70,67,'stock',.5,11,14)
    s.rect(299,102,30,14,'dark',.8); s.rect(299,102,30,1,'metal',1.2)
    for j,(m,b) in enumerate((('neon',2),('teal',2),('lamp',1),('paper',2))): s.rect(301,104+j*3,2,2,m,b,True); s.rect(305,104+j*3,10+(j*7)%9,1,'paper',.9)
    s.rect(299,120,31,31,'metal',.3); s.rect(299,120,31,1,'metal',1.6)
    for j in range(3):
        for i in range(3):
            x=300+i*10; y=122+j*9; s.rect(x,y,9,8,'metal',1.0); s.rect(x,y,9,1,'metal',1.9); s.rect(x+2,y+2,5,1,'dark',0); s.rect(x+2,y+5,4,2,'paper' if (i+j)%2 else 'cream',.7)
    s.rect(301,119,7,5,'paper',1.1); s.rect(322,128,5,7,'cream',1.2); s.rect(311,138,5,6,'paper',1.0); s.rect(304,151,6,3,'paper',.8); s.wear(299,120,31,31,4,.2,'rust',only='metal')
    s.rect(334,102,30,64,'metal',.4); s.rect(336,106,26,60,'metal',1.0); s.rect(336,106,26,1,'metal',1.9); s.rect(348,106,2,60,'dark',.3); s.rect(336,106,1,60,'metal',1.7); s.rect(350,106,1,60,'metal',1.6)
    s.rect(342,97,14,6,'black',.6); s.rect(345,98,2,4,'teal',3.4,True); s.rect(348,98,1,1,'teal',3.4,True); s.rect(348,101,1,1,'teal',3.4,True); s.poly([(351,101),(353,98),(355,101)],'lamp',2.6,True)
    s.wear(336,106,26,60,10,-.5,vert=True,only='metal'); s.rect(338,140,8,5,'paper',.7); s.rect(339,142,5,1,'rust',.9)
    s.k=1; s.rect(330,128,3,7,'metal',1.3); s.rect(331,130,1,1,'lamp',3,True)
    # シャッターの下りた店
    s.rect(366,94,34,78,'metal',.35); s.rect(366,94,34,5,'metal',.9); s.rect(366,94,34,1,'metal',1.7)
    for y in range(101,172,3): s.rect(366,y,34,1,'metal',-.1)
    s.wear(262,0,142,92,26,-.5,vert=True,only='wall'); s.wear(262,0,142,92,16,-.4,only='wall'); s.wear(262,96,8,70,6,-.5,only='stock')
    # 袖看板(すき間に突き出す。1階ごとに別の店)
    s.rect(262,0,1,90,'metal',.9)
    for y,h0,m,b,gm,gb,seed in((-6,24,'teal',1,'teal',3,1),(22,22,'neon',1,'neon',3,2),(48,18,'ash',.9,'dark',.5,3),(70,18,'lamp',1,'black',0,4)):
        lit=m!='ash'; s.rect(245,y-1,18,h0+2,'black',.8); s.rect(245,y,2,h0,'metal',.5); s.rect(247,y,15,h0,m,b,lit); s.rect(247,y,15,1,m,b+1,lit); s.rect(247,y+h0-1,15,1,m,b-1,lit); s.rect(261,y,1,h0,m,b-1,lit)
        s.rect(262,y+2,3,1,'metal',1.2); s.rect(262,y+h0-3,3,1,'metal',1.2); r=np.random.RandomState(seed)
        for j in range(y+3,y+h0-6,7):
            k=r.randint(3); s.rect(250,j,8,1,gm,gb,lit); s.rect(250,j+4,8,1,gm,gb,lit); s.rect(250+(7 if k==1 else 0),j,1,5,gm,gb,lit)
            if k==2: s.rect(254,j+1,1,3,gm,gb,lit)
            else: s.rect(252,j+2,4,1,gm,gb,lit)
    s.wear(247,48,15,18,5,.3,'rust')
def vend(s,x=367,y=94):
    """自販機(赤い胴)"""
    s.rect(x,y,34,78,'rust',.4); s.rect(x,y,34,2,'rust',1.6); s.rect(x,y,2,78,'rust',1.2); s.rect(x+32,y+2,2,76,'rust',-.2)
    s.rect(x+3,y+4,28,36,'paper',3.0,True); s.rect(x+3,y+4,28,1,'paper',4,True)
    for j in range(3):
        yy=y+6+j*11; s.rect(x+3,yy+9,28,2,'metal',2.2,True)
        for i in range(6): m=['teal','must','rust','navy','cream','plant','neon'][(i*3+j*5)%7]; s.rect(x+5+i*4+(i>2),yy+(i+j)%2,3,9-(i+j)%2,m,2.4,True); s.rect(x+5+i*4+(i>2),yy+3,3,3,'paper' if (i+j)%3 else m,3.2,True)
    for i in range(6): s.rect(x+5+i*4+(i>2),y+41,3,2,'teal' if (i*5)%7 else 'rust',3.4 if (i*5)%7 else 2.6,True)
    s.rect(x+3,y+45,28,11,'rust',.9); s.rect(x+23,y+47,6,7,'metal',1.3); s.rect(x+25,y+49,2,1,'teal',3.4,True); s.rect(x+5,y+47,15,6,'rust',1.4); s.rect(x+7,y+49,9,1,'paper',2.2,True)
    s.rect(x+5,y+60,22,9,'dark',.3); s.rect(x+5,y+60,22,1,'rust',1.4); s.rect(x+7,y+63,18,4,'black',.4); s.rect(x+2,y+74,30,4,'dark',.3)
    s.wear(x,y,34,78,10,-.6,only='rust'); s.wear(x,y+44,34,32,8,-.5,vert=True,only='rust')
    s.rect(x-12,148,10,24,'metal',.4); s.rect(x-13,146,12,3,'metal',1.3); s.poly((x-10,152,x-6,156),'dark',0,ell=True); s.wear(x-12,148,10,24,5,.3,'rust',only='metal')      # 空き缶入れ
def club(s):
    """クラブ。打ち放しの壁、地下へ下りる階段、黒い扉、青緑のネオンの門、ロープの柵、貼り重ねたフライヤー"""
    s.k=.5; s.rect(404,0,10,FL,'dark',.3); s.k=1
    s.rect(414,14,158,158,'dark',1.25); s.rect(412,11,162,4,'dark',2.2); s.rect(412,15,162,1,'black',.5)
    for x in (454,494,534): s.rect(x,16,1,80,'dark',.7)
    for y in (42,70,96): s.rect(414,y,158,1,'dark',.7)
    for y in range(22,96,14):
        for x in range(424,570,20): s.rect(x,y,1,1,'dark',.4)
    s.wear(414,16,158,150,34,-.5,vert=True,only='dark'); s.wear(414,16,158,150,18,-.4,only='dark'); s.wear(414,16,158,150,10,.4,only='dark')
    # 屋上: 看板の裏の骨組みと給水タンク
    for x in (440,470,500): s.rect(x,0,1,11,'black',1.2); s.line([x,11,x+14,0],'black',1.0)
    s.rect(436,4,72,1,'black',1.2); s.rect(532,0,24,9,'stock',.6); s.rect(530,-1,28,2,'stock',1.4); s.rect(536,9,2,3,'dark',0); s.rect(550,9,2,3,'dark',0)
    s.rect(444,24,60,1,'dark',1.8); s.rect(444,36,60,1,'dark',.6); s.rect(444,24,1,13,'dark',1.8); s.rect(503,24,1,13,'dark',.6); marks(s,450,27,48,'dark',.75,False,7,8)       # 外した看板の跡
    for x in (446,500): s.rect(x,26,1,1,'rust',1.2); s.rect(x,34,1,1,'rust',1.2); s.rect(x,35,1,9+x%7,'black',1.2)
    t_=np.linspace(0,1,40); s.line([(428+(572-428)*a,58+5*4*a*(1-a)) for a in t_],'black',1.0,1); s.rect(538,50,6,4,'metal',1.1); s.rect(540,54,2,3,'metal',.6); s.rect(535,51,3,2,'black',1.6); s.rect(535,51,1,1,'rust',3,True)   # 配線と防犯カメラ
    # 2階: 細い明かり取りとダクト
    s.rect(516,36,46,9,'black',.6); s.k=0; s.rect(518,38,42,5,'teal',1.3); s.k=1
    for x in range(524,560,8): s.rect(x,38,1,5,'black',.6)
    s.rect(420,15,7,82,'metal',.35); s.rect(420,15,2,82,'metal',1.1)
    for y in (30,56,82): s.rect(419,y,9,2,'metal',.9)
    s.poly([(420,97),(427,97),(434,104),(434,110),(427,110)],'metal',.3); s.wear(420,15,7,82,8,.3,'rust',only='metal')
    # ネオン: 桃色の小さな字と、階段を囲む青緑の門
    s.rect(438,70,52,18,'black',.9); s.rect(438,70,52,1,'dark',1.6); s.rect(444,88,2,6,'metal',.5); s.rect(482,88,2,6,'metal',.5)
    k=text(s,'CLUB',444,74,'neon',3.4,2,gap=2); halo(s,k,'neon',3,.8)
    s.poly([(478,76),(486,76),(482,83)],'teal',3.3,True)
    s.rect(436,96,56,76,'black',1.3)
    g=box(438,98,52,2)|box(438,98,2,70)|box(488,98,2,70)
    # 階段(下り)。奥ほど狭く、暗く。突き当たりに桃色の灯りがもれる扉
    s.k=0; s.rect(442,102,44,68,'black',.8)
    s.poly([(442,102),(486,102),(486,170),(442,170)],'dark',1.3); s.poly([(442,102),(450,110),(457,170),(442,170)],'dark',1.8); s.poly([(442,102),(486,102),(478,110),(450,110)],'dark',.6)
    ys=[110,119,127,134,140,146,151,155,159,162,165,168,170]
    for i,(y0,y1) in enumerate(zip(ys,ys[1:])):                                                                                   # 下っていく段。下からの灯りで、下ほど明るい
        f=(y0-110)/60.; xl=int(round(450+7*f)); xr=int(round(478-7*f)); s.rect(xl,y0,xr-xl,y1-y0,'teal',-.2+2.2*f**1.3); s.rect(xl,y0,xr-xl,1,'teal',.9+2.4*f**1.2)
    s.rect(458,165,12,5,'neon',1.5); s.rect(460,167,8,3,'neon',2.6)                                                              # 底からもれる桃色
    s.line([444,130,455,168],'metal',2.3,1); s.line([484,130,473,168],'metal',1.6,1); s.rect(444,130,1,40,'metal',1.5); s.rect(484,130,1,40,'metal',1.1)
    for i in range(4): s.rect(446+i*2,138+i*8,1,2,'teal',3.2,True); s.rect(481-i*2,138+i*8,1,2,'teal',2.6,True)                       # 足もと灯が下へ並ぶ
    s.k=1; tube(s,g,'teal',3.5,6,1.1); s.rect(436,170,4,2,'metal',.6); s.rect(488,170,4,2,'metal',.6)
    s.rect(442,170,44,2,'must',.9)
    for x in range(444,486,6): s.rect(x,170,3,2,'black',.5)                                                                                   # 段鼻の注意の縞
    # 黒い扉
    s.rect(498,104,34,68,'metal',.3); s.rect(500,106,30,66,'black',2.3); s.rect(500,106,30,1,'black',3.3); s.rect(500,106,1,66,'black',3.0); s.rect(529,106,1,66,'black',1.2)
    for y in (110,136,166):
        for x in (503,526): s.rect(x,y,1,1,'metal',1.0)
    s.rect(511,122,8,2,'metal',.4); s.rect(512,122,6,1,'neon',2.2,True); s.rect(524,138,2,8,'metal',1.4); s.rect(502,170,26,2,'metal',.7)
    for x,y,w0,h0,m,b in((504,128,6,4,'paper',.9),(508,131,5,5,'must',1.0),(503,146,4,6,'teal',.9),(516,150,7,4,'paper',.7),(506,154,5,3,'neon',.8),(520,158,4,5,'cream',.8)): s.rect(x,y,w0,h0,m,b); s.rect(x,y,w0,1,m,b+.8)
    s.rect(512,98,8,3,'metal',.9); s.rect(514,101,4,2,'rust',3.4,True)                                                                          # 扉の上の赤い灯
    # 貼り重ねたフライヤー
    r=np.random.RandomState(11); FM=['paper','cream','neon','teal','must','burg','ash','brick','navy','paper','cream']
    s.rect(537,97,34,60,'dark',.8)
    cells=[(538+i*11+r.randint(-1,2),98+j*14+r.randint(-2,2)+(i%2)*3,r.randint(9,12),r.randint(12,15)) for j in range(4) for i in range(3)]+[(540+r.randint(0,20),100+r.randint(0,40),r.randint(8,11),r.randint(10,13)) for _ in range(5)]
    for x,y,w0,h0 in cells:
        w0=min(w0,571-x); h0=min(h0,158-y); m=FM[r.randint(len(FM))]; b=r.uniform(.6,1.2)
        s.rect(x,y,w0,h0,m,b); s.rect(x,y,w0,1,m,b+.7); s.rect(x+w0-1,y+1,1,h0-1,m,b-.5); k=r.randint(4); m2='dark' if m in('paper','cream','must','ash') else 'paper'; b2=b+.3 if m2=='paper' else .5
        if k==0: s.poly((x+2,y+2,x+w0-3,y+w0-3),m2,b2,ell=True); s.rect(x+2,y+h0-3,w0-4,1,m2,b2)
        elif k==1: s.rect(x+1,y+2,w0-2,h0//3,m2,b2); s.rect(x+2,y+h0-4,w0-5,1,m2,b2)
        else:
            for yy in range(y+2,y+h0-2,2): s.rect(x+1,yy,r.randint(3,w0-1),1,m2,b2)
        if r.rand()<.35: s.poly([(x+w0-4,y+h0),(x+w0,y+h0),(x+w0,y+h0-4)],'dark',1.0)
    s.wear(538,98,34,56,10,-.6,vert=True); s.wear(538,98,34,56,8,-.5)
    # ロープの柵(扉の前)
    for x0,x1 in((496,514),(514,532)):
        t=np.linspace(0,1,20); s.line([(x0+1+(x1-x0)*a,153+6*4*a*(1-a)) for a in t],'burg',1.9,2); s.line([(x0+1+(x1-x0)*a,153+6*4*a*(1-a)) for a in t],'burg',2.8,1)
    for x in (496,514,532): s.rect(x,152,2,22,'brass',1.3); s.rect(x,152,1,22,'brass',2.3); s.rect(x-1,150,4,2,'brass',2.4); s.rect(x-2,174,6,2,'brass',1.0)
    s.rect(416,120,12,16,'metal',.5); s.rect(416,120,12,1,'metal',1.5); s.rect(418,124,8,1,'dark',.3); s.rect(421,136,2,36,'metal',.3); s.rect(430,112,1,60,'metal',.5)   # 分電盤と管
def flowers(s,x,seed):
    """花のスタンド。三脚、花の山、札とリボン"""
    r=np.random.RandomState(seed)
    s.line([x+11,146,x+3,175],'metal',.9); s.line([x+11,146,x+19,175],'metal',.6); s.line([x+11,146,x+11,173],'metal',.3); s.rect(x+5,162,13,1,'metal',.5)
    s.poly([(x+11,148),(x-2,124),(x+2,110),(x+11,104),(x+20,110),(x+24,124)],'plant',.7); s.poly((x-1,106,x+23,134),'plant',1.0,ell=True)
    for a in range(7): t=-1.57+(a-3)*.42; s.line([x+11,118,x+11+np.cos(t)*16,118+np.sin(t)*16],'plant',1.7)
    for i in range(22):
        a=r.rand()*6.3; d=r.rand()**.5; px=int(x+10+np.cos(a)*d*10); py=int(120+np.sin(a)*d*12); m=['neon','neon','paper','must','burg','cream','neon','paper'][r.randint(8)]; b=r.uniform(1.5,2.3)-(py>126)*.6
        s.rect(px,py,3,3,m,b); s.rect(px+1,py-1,1,5,m,b); s.rect(px-1,py+1,5,1,m,b); s.rect(px+1,py+1,1,1,'must' if m!='must' else 'rust',b+.9)
    s.rect(x+5,138,13,9,'paper',1.4); s.rect(x+5,138,13,1,'paper',2.4); s.rect(x+7,141,8,1,'rust',1.4); s.rect(x+7,144,6,1,'dark',.6)
    s.rect(x+6,147,3,12,'neon',1.4); s.rect(x+14,147,3,10,'cream',1.3); s.rect(x+6,147,1,12,'neon',2.2)
def caba(s):
    """キャバクラ。電飾の枠、内照式の看板、出勤パネル、花のスタンド"""
    s.k=.5; s.rect(572,0,10,FL,'dark',.3); s.k=1
    s.rect(582,0,180,FL,'stock',.45); s.rect(582,0,4,FL,'stock',1.0); s.rect(758,0,4,FL,'stock',.1)
    for x in range(598,760,16): s.rect(x,0,1,56,'stock',.15)
    s.rect(582,24,180,2,'stock',1.1)
    # 上の階: 目張りした窓。1つだけ桃色がもれる
    for i,x in enumerate((596,646,696)):
        s.rect(x,-2,38,20,'metal',.3); s.k=0; s.rect(x+2,0,34,16,'burg',.9 if i!=1 else 1.5)
        for xx in range(x+3,x+36,4): s.rect(xx,0,1,16,'burg',.3 if i!=1 else .8)                                                               # カーテンのひだ
        s.k=1; s.rect(x+18,0,2,16,'metal',.4); s.rect(x-2,18,42,2,'stock',1.3); s.rect(x-2,20,42,1,'dark',.2)
        if i==2: s.rect(x+24,9,6,7,'black',.8,True); s.rect(x+26,6,2,3,'black',.8,True)                                                         # 窓辺の瓶
        if i==1: s.rect(x+20,0,1,16,'neon',2.0,True)
    ac(s,736,30,.5); s.rect(746,46,1,50,'metal',.4)
    s.rect(590,30,12,22,'brass',.5); s.rect(591,31,10,20,'black',1.2); s.rect(593,34,6,1,'brass',1.4); s.rect(593,38,6,1,'brass',1.2); s.rect(593,42,4,1,'brass',1.2)   # 金文字の表札
    s.wear(582,0,180,56,26,-.5,vert=True,only='stock'); s.wear(582,0,180,56,14,-.4,only='stock')
    # 腰から下はワイン色のタイルと金の縁
    s.rect(582,98,180,74,'burg',.45); tiles(s,582,98,180,62,'burg',.15,8,16); s.rect(582,96,180,2,'brass',.9); s.rect(582,160,180,12,'black',1.4); s.rect(582,160,180,1,'brass',1.0)
    s.wear(582,98,180,62,12,.5,only='burg')
    # 内照式の看板と電飾の枠
    s.rect(608,56,112,6,'metal',.3); s.rect(620,50,2,8,'metal',.6); s.rect(706,50,2,8,'metal',.6)
    halo(s,box(606,58,116,34),'neon',7,.85); s.rect(610,92,112,3,'black',.8)
    s.rect(606,58,116,34,'brass',.5); s.rect(606,58,116,1,'brass',1.5); s.rect(606,91,116,1,'black',.5); s.rect(722,60,3,32,'brass',-.2)
    s.k=0; s.rect(611,63,106,24,'neon',2.3); g=(slice(63,87),slice(611,717)); s.b[g]=2.2+.9*np.clip(1-np.hypot((X[g]-664)/50,(Y[g]-75)/16),0,1)-.5*np.clip((X[g]-700)/16,0,1)*(Y[g]>78); s.k=1
    for x,w0,k in((622,9,0),(634,6,1),(643,11,2),(657,7,0),(667,10,1),(680,6,2),(689,10,0)):                                                     # 読めない飾り文字
        s.rect(x,68,w0,2,'cream',4,True); s.rect(x,79,w0,2,'cream',3.6,True); s.rect(x+(w0-2 if k==1 else 0),68,2,13,'cream',4,True)
        if k==2: s.rect(x+w0//2-1,71,2,7,'cream',3.6,True)
        if k==0: s.rect(x+2,73,w0-2,2,'cream',3.6,True)
    s.rect(703,69,8,1,'cream',3,True); s.rect(703,74,6,1,'cream',3,True); s.rect(703,79,7,1,'cream',3,True)
    bulbs=[(x,60) for x in range(609,720,5)]+[(x,89) for x in range(609,720,5)]+[(608,y) for y in range(65,88,5)]+[(719,y) for y in range(65,88,5)]
    for i,(x,y) in enumerate(bulbs): s.rect(x,y,2,2,'lamp',4 if i%3 else 1.6,True)
    s.bulbs=bulbs
    # ひさしの垂れ幕と入口
    s.rect(630,92,70,7,'burg',1.3); s.rect(630,92,70,1,'burg',2.3)
    for x in range(630,700,7): s.poly((x,95,x+7,103),'burg',1.3,ell=True); s.rect(x+3,102,1,2,'brass',2.2)
    for x in (630,692): s.rect(x,99,8,73,'stock',1.0); s.rect(x,99,1,73,'stock',1.9); s.rect(x,166,8,6,'brass',.8)
    for x in (633,695):
        for i,y in enumerate(range(108,164,7)): s.rect(x,y,2,2,'lamp',4 if (i+x)%2 else 2,True)
    s.rect(638,100,54,72,'brass',.5); s.rect(640,102,50,70,'burg',1.0); s.rect(640,102,50,1,'burg',2.0)
    s.rect(664,102,2,70,'lamp',3.0,True); s.rect(663,102,1,70,'burg',.2); s.rect(666,102,1,70,'burg',2.2)                                         # 少し開いた扉のすき間
    for x in (644,670): s.rect(x,108,16,58,'burg',.5); s.rect(x,108,16,1,'burg',-.3); s.k=0; s.poly((x+4,114,x+12,138),'lamp',1.6,ell=True); s.poly((x+6,117,x+10,128),'lamp',2.6,ell=True); s.k=1; s.rect(x+2,146,12,16,'burg',1.1)
    s.rect(660,126,2,22,'brass',2.4); s.rect(668,126,2,22,'brass',2.4); s.rect(640,168,50,4,'brass',.7); s.rect(640,168,50,1,'brass',1.6)
    # 出勤パネル(顔は描かない。色の四角とシルエットだけ)
    s.rect(588,104,40,50,'brass',.7); s.rect(588,104,40,1,'brass',1.8); s.rect(590,106,36,46,'black',1.0)
    s.rect(591,107,34,5,'burg',2.4,True); s.rect(596,109,10,1,'cream',3.4,True); s.rect(609,109,6,1,'cream',3.4,True); s.rect(618,109,3,1,'cream',3.4,True)
    for j in range(2):
        for i in range(3):
            x=592+i*11+(i>0); y=114+j*19; m=[['neon','teal','must'],['lamp','scarf','denim']][j][i]; off=(i,j)==(2,1); lv=1 if off else 3
            s.rect(x,y,10,14,m,lv,True); s.rect(x,y,10,1,m,lv+1,True); s.poly((x+3,y+3,x+7,y+8),m,lv-2 if not off else 0,True,ell=True); s.poly([(x+1,y+14),(x+2,y+10),(x+4,y+9),(x+6,y+9),(x+8,y+10),(x+9,y+14)],m,lv-2 if not off else 0,True)
            s.rect(x+1,y+15,8,2,'paper',3 if not off else 1,True); s.rect(x+2,y+16,5-(i+j)%3,1,'dark',1,True)
    s.rect(586,154,44,3,'brass',.6); s.rect(604,100,8,4,'metal',.8); s.rect(605,103,6,1,'paper',3.6,True)
    # 花のスタンドと壁の灯り
    flowers(s,702,3); flowers(s,730,9)
def hotel(s):
    """ホテル。紺のタイル、ネオンの輪郭、目隠しの塀、料金の看板、空室の灯り"""
    s.k=.5; s.rect(762,0,10,FL,'dark',.3); s.rect(765,0,2,FL,'metal',.3); s.k=1
    s.rect(772,0,188,FL,'navy',.9); tiles(s,772,0,188,84,'navy',.55,5,10); s.rect(772,0,5,FL,'navy',1.5)
    # 2階: アーチの窓。内側の戸は閉めてある
    for i,x in enumerate((798,850,902)):
        s.poly((x-3,20,x+30,58),'sand',.6,ell=True); s.rect(x-3,39,34,37,'sand',.6); s.poly((x,23,x+27,57),'dark',.9,ell=True); s.rect(x,40,28,34,'dark',.9)
        for y in range(28,74,4): k=box(x,y,28,1)&(s.m==START['dark']); s.put(k,'wood2',.4,False)
        s.rect(x+13,24,2,50,'sand',.5)
        if i==1: s.k=0; s.rect(x+15,30,2,44,'lamp',1.6); s.k=1                                                                                    # 細くもれる灯り
        s.rect(x-5,76,38,3,'sand',1.0); s.rect(x-5,76,38,1,'sand',1.8)
        for xx in range(x-4,x+33,4): s.rect(xx,66,1,10,'metal',.6)
        s.rect(x-5,65,38,1,'metal',1.1)
        if i!=1:
            for a in range(7): t=-1.57+(a-3)*.4; s.line([x+4+i*9,67,x+4+i*9+np.cos(t)*7,67+np.sin(t)*7],'plant',.9+(a%2)*.6)
    s.wear(772,0,188,84,30,-.5,vert=True,only='navy'); s.wear(772,0,188,84,16,-.5,only='navy')
    # 軒の帯とネオンの輪郭
    s.rect(772,84,188,8,'sand',.5); s.rect(772,84,188,1,'sand',1.5); s.rect(772,92,188,2,'dark',.3)
    s.rect(772,94,188,78,'navy',.5); s.rect(772,160,188,12,'stock',.6); s.rect(772,160,188,1,'stock',1.4)
    tube(s,box(779,87,177,2)|box(779,0,2,89),'neon',3.4,5,1.0)
    for x in range(800,956,36): s.rect(x,86,2,4,'metal',.6)
    # 袖看板 HOTEL(すき間に突き出す)
    s.rect(758,6,16,76,'black',1.0); s.rect(758,6,16,1,'metal',1.2); s.rect(758,6,1,76,'metal',.8); s.rect(774,14,4,2,'metal',1.0); s.rect(774,70,4,2,'metal',1.0)
    k=text(s,'HOTEL',763,11,'neon',3.4,2,True,gap=4); halo(s,k,'neon',2,.9)
    # 車寄せの奥(暗い)と、目隠しの塀
    s.k=.6; s.rect(790,96,160,64,'black',1.2); s.k=0; s.rect(790,96,160,20,'teal',.7); g=(slice(96,116),slice(790,950)); s.b[g]=.3+1.3*np.clip(1-np.hypot((X[g]-918)/60,(Y[g]-100)/22),0,1); s.k=1
    s.rect(786,94,4,78,'sand',.7); s.rect(950,94,10,78,'navy',.7)
    for i,x in enumerate(range(790,896,6)): h0=16+(i*7)%4; m='burg' if i%2 else 'sand'; s.rect(x,96,5,h0,m,.5 if i%2 else .2); s.rect(x,96,1,h0,m,1.0)   # 車寄せの目隠しののれん
    s.rect(790,94,106,2,'metal',.8)
    s.rect(796,116,98,56,'stock',1.5); s.rect(794,113,102,4,'sand',1.0); s.rect(794,113,102,1,'sand',1.9); tiles(s,796,117,98,55,'stock',.8,7,14); s.rect(796,117,98,2,'stock',.4)
    r=np.random.RandomState(6)
    for x in range(796,894,3): h0=r.randint(3,8); s.rect(x,113-h0,r.randint(3,6),h0,'plant',r.choice([.5,1.0,1.5]))                              # 塀の上の植え込み
    for x in (800,886): s.rect(x,168,5,4,'metal',.6); s.rect(x+1,167,3,1,'lamp',3.4,True)                                                        # 足もとの照明
    s.wear(796,117,98,55,16,-.5,vert=True,only='stock'); s.wear(796,150,98,22,14,.3,'plant',only='stock')
    # 料金の看板(内照式)
    s.rect(806,122,40,32,'metal',.4); s.rect(806,122,40,1,'metal',1.5); s.k=0; s.rect(808,124,36,28,'paper',2.7); s.k=1
    s.rect(808,124,36,5,'neon',2.4,True); s.rect(811,126,12,1,'cream',4,True); s.rect(826,126,8,1,'cream',4,True)
    for j,y in enumerate((132,139,146)): s.rect(810,y,9,4,'navy',2.2,True); s.rect(811,y+1,5,1,'paper',3.6,True); marks(s,822,y,20,'rust' if j==1 else 'dark',2 if j==1 else .6,True,4,20+j)
    # 入口: 奥の自動ドアと、空室/満室の灯り
    s.k=0; s.rect(902,118,40,54,'teal',.9); g=(slice(118,172),slice(902,942)); s.b[g]=1.6-.9*np.clip((Y[g]-118)/50,0,1); s.k=1
    s.rect(921,118,2,54,'black',1.0); s.rect(902,118,40,2,'black',1.0); s.rect(902,140,40,1,'black',1.2)
    s.rect(904,122,16,14,'black',1.4,True)                                                                                                    # ガラスごしに見える部屋えらびのパネル
    for j in range(3):
        for i in range(4): on=(i*3+j*5)%4!=1; s.rect(905+i*4,123+j*4,3,3,'lamp' if on else 'navy',(2+(i+j)%2) if on else 1,True)
    s.rect(926,128,12,8,'teal',2.2,True); s.rect(928,130,8,1,'teal',3.4,True); s.rect(928,133,5,1,'teal',3.4,True); s.rect(919,142,2,10,'metal',1.6); s.rect(923,142,2,10,'metal',1.6); s.rect(900,170,44,2,'metal',.8)
    for x in range(904,942,5): s.rect(x,150,1,22,'teal',.2)                                                                                       # 目隠しの縦すだれ
    s.rect(896,96,6,76,'sand',.8); s.rect(896,96,1,76,'sand',1.7); s.rect(942,96,8,76,'sand',.6)
    s.rect(900,98,44,14,'black',1.0); s.rect(900,98,44,1,'metal',1.3)
    s.rect(903,101,18,8,'teal',3.3,True); s.rect(903,101,18,1,'teal',4,True)
    for x in (906,913): s.rect(x,103,5,1,'dark',1,True); s.rect(x+2,103,1,5,'dark',1,True); s.rect(x,107,5,1,'dark',1,True)
    s.rect(924,101,18,8,'burg',1.0); s.rect(927,103,5,1,'burg',2.2); s.rect(929,103,1,5,'burg',2.2); s.rect(934,104,5,1,'burg',2.2); s.rect(934,107,5,1,'burg',2.2)
    # 塀の前の鉢(にせもののヤシ)
    for px in (856,):
        s.rect(px,158,16,16,'sand',.9); s.rect(px,158,16,2,'sand',1.8); s.rect(px+7,134,2,24,'wood2',1.2)
        for a in range(9): t=-1.57+(a-4)*.5; L=17+(a*5)%6; x1=px+8+np.cos(t)*L; y1=136+np.sin(t)*L*.8+abs(a-4)*2.2; s.poly([(px+7,135),((px+8+x1)/2,(135+y1)/2-4),(x1,y1),((px+8+x1)/2,(135+y1)/2-1),(px+9,135)],'plant',.8+(a%3)*.5)
    s.rect(778,150,8,22,'metal',.4); s.rect(778,150,8,1,'metal',1.5); s.rect(780,144,4,6,'metal',.8)                                             # 消火栓の箱
def ground(s):
    s.rect(0,FL,W,H-FL,'stock',.5); s.rect(0,FL,W,7,'stock',.85); s.rect(0,FL,W,1,'dark',.3); s.rect(0,FL+7,W,1,'dark',.4)
    for x in range(-11,W,26): s.rect(x,FL+1,1,6,'stock',.3)
    for _ in range(170):
        y=rng.randint(FL+9,H); x=rng.randint(-10,W); s.rect(x,y,rng.randint(6,30+(y-FL)),1,'stock',rng.choice([.95,1.2,.15]))
    for x0,x1 in((210,300),(520,600),(770,860)):
        x=x0; y=rng.randint(186,206)
        while x<x1: d=rng.randint(3,9); s.rect(x,y,d,1,'dark',.3); x+=d; y+=rng.randint(-1,2)
    for x in range(8,W,64): s.rect(x,209,30,2,'paper',-.3); s.wear(x,209,30,2,5,-.4)
    for cx in (312,598): s.poly((cx-18,187,cx+18,196),'metal',.3,ell=True); s.poly((cx-15,188,cx+15,195),'metal',.8,ell=True); s.rect(cx-8,191,16,1,'dark',.3); [s.rect(x,189,1,5,'dark',.3) for x in range(cx-12,cx+13,4)]
    for x0 in (228,700): s.rect(x0,FL+1,30,5,'metal',.3); [s.rect(x,FL+2,1,3,'dark',0) for x in range(x0+2,x0+29,3)]
    s.rect(636,FL,58,5,'burg',1.2); s.rect(636,FL,58,1,'burg',.4); s.rect(636,FL+4,58,1,'brass',.8)                                               # 入口の敷物
    pud=np.zeros((H,W),bool)
    for cx,cy,rx,ry in((66,200,26,3),(150,188,30,3),(196,203,22,3),(270,197,18,2),(384,190,28,3),(462,196,38,5),(540,206,22,3),(664,194,44,5),(742,205,24,3),(820,189,26,3),(884,200,36,4),(934,188,16,2)):
        k=((X-cx)/rx)**2+((Y-cy)/ry)**2<1+.25*np.sin(X*.7+cy); pud|=k&(Y>FL+8)
    s.m[pud]=START['night']; s.b[pud]=.4; s.rv[pud]=.55
    return pud
def props(s):
    """通りの小物(建物ぎわ)"""
    def shade(x0,x1,d=.8): s.b[FL:FL+3,x0:x1]-=d; s.b[FL+3,x0+2:x1-2]-=d*.5
    # 立て看板(居酒屋の前、黒板)
    shade(74,96); s.poly([(77,146),(93,146),(95,175),(75,175)],'wood2',1.0); s.rect(79,148,12,20,'black',1.6); s.rect(77,146,16,1,'wood2',2.0)
    s.rect(81,151,8,1,'cream',1.8); s.rect(81,154,6,1,'cream',1.5); s.rect(81,157,7,1,'cream',1.5); s.rect(81,161,5,1,'lamp',2.0); s.rect(81,164,7,1,'neon',1.6)
    # 雑居ビルの前の内照式スタンド看板
    shade(282,298); s.rect(284,140,12,34,'metal',.3); s.rect(285,141,10,26,'paper',2.6,True); s.rect(285,141,10,5,'teal',2.6,True); s.poly([(287,153),(290,149),(293,153)],'rust',2.4,True); s.rect(289,153,2,5,'rust',2.4,True); s.rect(287,161,6,1,'dark',1,True); s.rect(287,164,4,1,'dark',1,True); s.rect(283,173,14,2,'dark',.3)
    shade(354,402); vend(s)
    # ゴミ袋(電柱の根元)とダンボール
    shade(388,428)
    s.rect(388,160,12,15,'knit',.7); s.rect(388,160,12,1,'knit',1.6); s.rect(393,160,1,15,'knit',.2); s.rect(389,164,4,3,'paper',.8)
    for cx,cy,rx,ry,b in((420,167,8,8,.9),(431,169,6,6,.6),(424,160,5,5,1.1)):
        s.poly((cx-rx,cy-ry,cx+rx,cy+ry),'paper',b,ell=True); s.poly((cx-rx+2,cy-ry+1,cx+1,cy),'paper',b+.8,ell=True); s.rect(cx-1,cy-ry-2,3,3,'paper',b+.4); s.line([cx-rx+3,cy+2,cx+2,cy+ry-2],'ash',.4)
    s.rect(414,172,24,3,'navy',.9)
    for x in range(414,438,3): s.rect(x,172,1,3,'navy',1.8)                                                                                     # カラスよけの網のはし
    # 放置自転車(フライヤーの壁の前)
    shade(546,592,.6)
    for cx in (556,582):
        s.put(np.abs(np.hypot(X-cx,Y-166)-9)<1.0,'black',2.2,False); s.put(np.abs(np.hypot(X-cx,Y-166)-7.6)<.5,'metal',.9,False); s.rect(cx-1,165,2,2,'metal',1.4)
        for a in (0.3,1.35,2.4): s.line([cx-np.cos(a)*7,166-np.sin(a)*7,cx+np.cos(a)*7,166+np.sin(a)*7],'metal',.3)
    s.line([556,166,565,152],'teal',1.4,2); s.line([565,152,578,151],'teal',1.4,2); s.line([565,153,569,166],'teal',1.0,2); s.line([569,166,578,151],'teal',1.2,1); s.line([556,166,569,166],'metal',.6,1); s.line([578,151,582,166],'metal',1.2,1); s.line([578,151,577,144],'metal',1.2,1)
    s.rect(562,147,8,2,'black',1.6); s.rect(564,149,2,4,'metal',.8); s.line([573,143,580,142],'metal',1.4,1); s.rect(572,142,2,2,'black',1.4)
    s.rect(580,144,10,8,'metal',.5); s.rect(580,144,10,1,'metal',1.5); [s.rect(x,145,1,7,'dark',.3) for x in range(582,590,3)]; s.rect(582,146,6,3,'paper',.9)
    s.poly([(548,157),(564,157),(563,159),(549,159)],'teal',.8); s.wear(548,144,44,30,8,.2,'rust',only='teal'); s.rect(569,165,2,2,'metal',1.6)
    # タクシー乗り場の札(ホテルの右)
    shade(948,960); s.rect(952,120,2,56,'metal',.7); s.rect(952,120,1,56,'metal',1.5); s.rect(949,174,8,2,'stock',1.2)
    s.rect(944,116,16,16,'black',.6); s.rect(945,117,15,14,'must',1.5); s.rect(945,117,15,1,'must',2.4); text(s,'T',947,120,'black',.4,2,fix=False); s.rect(954,121,4,2,'black',.4); s.rect(954,125,4,2,'black',.4)
    s.rect(947,136,11,16,'paper',1.0); [s.rect(949,y,7-(y%2)*2,1,'dark',.5) for y in range(139,150,3)]; s.wear(945,117,15,36,5,.3,'rust')
    # マンホールの湯気
    for y in range(150,189):                                                                                                                # ふたのすき間から上がる、うすい湯気
        t=(188-y)/38.; cx=598+4*np.sin(y/5.)+3*t; w0=2+4*t; k=(np.abs(X-cx)<w0)&(Y==y)&(D<.18-t*.5)&~s.fix
        s.m[k]=START['stock']; s.b[k]=3.2-t*1.4; s.fix[k]=True
def front(s):
    """手前の電柱と電線"""
    for x0,y0,x1,y1,sag in((408,8,-20,0,22),(408,14,250,40,12),(408,8,980,4,34),(408,20,762,34,22),(408,26,582,22,8)):
        t=np.linspace(0,1,90); s.line([(x0+(x1-x0)*a,y0+(y1-y0)*a+sag*4*a*(1-a)) for a in t],'black',.3,1,True)
    s.rect(405,0,6,176,'stock',.9); s.rect(405,0,1,176,'stock',1.9); s.rect(410,0,1,176,'dark',.4); s.rect(403,172,10,4,'stock',.7)
    s.rect(394,6,28,3,'metal',.6); s.rect(397,2,2,4,'paper',1); s.rect(417,2,2,4,'paper',1); s.rect(400,24,16,2,'metal',.6)
    s.rect(412,30,10,18,'metal',.5); s.rect(412,30,10,1,'metal',1.5); s.rect(414,48,1,10,'black',.4)
    for y in (64,118): s.rect(405,y,6,2,'metal',1.2)
    s.poly([(403,84),(414,82),(415,106),(404,108)],'paper',.8); s.rect(406,87,6,1,'dark',.5); s.rect(406,90,5,1,'dark',.5); s.rect(406,94,6,5,'neon',1.2); s.rect(406,101,4,1,'dark',.5)
    s.rect(405,126,6,18,'must',.5)
    for y in range(127,144,5): s.poly([(405,y),(411,y+3),(411,y+5),(405,y+2)],'black',.6)
    s.wear(405,0,6,172,14,-.5,only='stock')
def draw():
    s=St(); sky(s); s.lay=2; s.k=1
    back(s); izakaya(s); zakkyo(s); club(s); caba(s); hotel(s); pud=ground(s); props(s); front(s)
    Lw=np.zeros((H,W)); Lk=np.zeros((H,W)); Lc=np.zeros((H,W)); Lp=np.zeros((H,W))                 # 橙 / 白 / 青緑 / 桃
    def cone(L,cx,cy,r,p,sq=1.0): np.add(L,p*np.clip(1-np.hypot(X-cx,(Y-cy)*sq)/r,0,1)**1.4,out=L)
    def pool(L,cx,rx,p,cy=194,ry=20): np.add(L,(Y>=FL)*p*np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry),0,1),out=L)
    def spill(L,x0,x1,p,n=56,sk=.55): q=(Y-FL)*sk; np.add(L,(Y>=FL+2)*((X>x0-q-8)&(X<x1-q+4))*np.clip(1-(Y-FL)/n,0,1)*p,out=L)
    def drip(L,cx,w0,n,p): np.add(L,(Y>=FL)*p*np.clip(1-np.abs(X-cx)/w0,0,1)*np.clip(1-(Y-FL)/n,0,1),out=L)
    # 居酒屋(橙)
    cone(Lw,156,128,92,1.9,.85); cone(Lw,102,118,52,1.6); cone(Lw,219,108,36,1.0); cone(Lw,222,130,34,.6); cone(Lw,92,54,40,.6); Lw+=((Y>98)&(Y<FL)&(X>50)&(X<248))*.3
    spill(Lw,120,154,1.6); spill(Lw,158,192,1.6); pool(Lw,150,120,1.4,184,26); drip(Lw,102,8,40,.9)
    cone(Lw,38,96,34,1.5); cone(Lw,28,160,22,1.3); pool(Lw,28,30,.9,180,12)                                              # 路地の奥からの明るみ
    # 雑居ビル(白い蛍光灯)と自販機
    cone(Lk,282,112,44,1.7); cone(Lk,332,112,58,1.6,.9); pool(Lk,300,60,.7,182,12); cone(Lp,350,60,44,.5); cone(Lk,290,150,24,.8)
    cone(Lc,254,6,22,.7); cone(Lp,254,33,22,.7); cone(Lw,254,79,20,.7)
    cone(Lk,384,118,56,1.4,.9); pool(Lk,384,52,1.6,186,20)
    # クラブ(青緑の門、桃色の字)
    cone(Lc,464,126,78,2.1,.9); pool(Lc,464,84,2.0,188,26); cone(Lp,464,79,36,1.0); drip(Lc,439,5,40,.8); drip(Lc,489,5,40,.8); cone(Lw,516,104,18,.6)
    # キャバクラ(桃色の看板、電球の橙)
    cone(Lp,664,76,104,2.0,.8); cone(Lw,665,128,64,1.2); cone(Lw,608,126,34,.9); cone(Lw,716,112,26,.8); cone(Lw,744,112,26,.8)
    pool(Lp,664,150,2.0,186,30); spill(Lw,660,670,1.4,40,.3); drip(Lp,664,40,44,.5)
    # ホテル(桃色の輪郭、青緑の空室)
    Lp+=1.25*np.clip(1-np.abs(Y-88)/24,0,1)*np.clip((X-772)/8,0,1)+.9*np.clip(1-np.abs(X-780)/20,0,1)*(Y<88)*(X>=772); cone(Lp,766,44,44,1.1)
    cone(Lw,802,158,18,1.1); cone(Lw,888,158,18,1.1)
    cone(Lc,916,106,48,1.5); cone(Lk,826,138,44,1.1); pool(Lp,850,120,1.0,184,22); pool(Lc,922,44,1.4,186,18); pool(Lk,826,34,.8,180,10); spill(Lc,904,940,.9,36,.3)
    L=(Lw+Lk+Lc+Lp)*1.3+.38; L-=np.clip((30-Y)/30,0,1)*.3
    gr=(Y>=FL)&~pud&~s.fix&np.isin(s.m,[START['stock']]); top=np.maximum(np.maximum(Lw,Lk),np.maximum(Lc,Lp)); th=.75+D*.5      # 濡れた地面は灯りの色に染まる
    s.m[gr&(Lw>th)&(Lw>=top)]=START['floor']
    k=gr&(Lk>th)&(Lk>=top); s.m[k]=START['metal']; s.b[k]-=.9
    k=gr&(Lc>th)&(Lc>=top); s.m[k]=START['scarf']; s.b[k]-=1.0
    k=gr&(Lp>th)&(Lp>=top); s.m[k]=START['burg']; s.b[k]-=.6
    k=pud&(Lw>.55)&(Lw>=top); s.m[k]=START['floor']; s.b[k]=1.5; s.rv[k]=1
    k=pud&(Lk>.5)&(Lk>=top); s.m[k]=START['metal']; s.b[k]=.3; s.rv[k]=1
    k=pud&(Lc>.5)&(Lc>=top); s.m[k]=START['teal']; s.b[k]=.6; s.rv[k]=1
    k=pud&(Lp>.5)&(Lp>=top); s.m[k]=START['neon']; s.b[k]=.1; s.rv[k]=1
    edge=pud&~np.roll(pud,-1,0); s.b[edge]+=1.3
    wl=(Y<FL)&(s.z==2)&~s.fix&(s.rv>.4)                                                             # 壁も、強い色の灯りのそばだけ染まる
    k=wl&(s.m==START['dark'])&(Lc>.55+D*.6)&(Lc>=top); s.m[k]=START['wall']; s.b[k]-=.5
    k=wl&(s.m==START['navy'])&(Lp>.7+D*.6)&(Lp>=top); s.m[k]=START['stock']; s.b[k]-=.3
    m=s.bake(L); lv=(m-1)%5
    ok=np.isin((m-1)//5,[NAMES.index(n) for n in ('lamp','brass','neon','teal','rust','paper','cream')])
    src=np.where((s.z==2)&(s.fix|(s.rv==0))&(lv>=3)&(Y<FL)&ok,m,0)                                # 光っているもの
    col=rng.rand(W); dash=(np.floor(Y/3+col[None]*9)%3>0)
    for y in range(FL+3,H):                                                                       # 濡れた面に映す(縦の破線にして、にじませる)
        dd=y-FL; ys=FL-1-dd*2
        r=np.roll(src[ys],int(round(1.5*np.sin(y*1.7)))); on=(r>0)&((col>.55+dd/90)&dash[y]&(dd<34)|pud[y]); l0=(r-1)%5
        m[y]=np.where(on,r-l0+np.maximum(l0-np.where(pud[y],1,2),1),m[y])
    def ripple(cx,wd,mat,l,y0,y1):                                                                # 高い所の灯りは、横に切れた縦長のにじみで
        y=y0
        while y<y1:
            f=(y-y0)/(y1-y0); w=max(2,int(wd*(1-.5*f)*rng.uniform(.45,1))); x=int(cx-w/2+rng.randint(-1,2))
            if rng.rand()>.15+.35*f: m[y,max(0,x):x+w]=START[mat]+max(1,l-(f>.45))
            y+=int(rng.choice([2,2,3,4]))
    ripple(102,12,'rust',3,178,206); ripple(102,6,'lamp',2,177,192); ripple(156,30,'lamp',1,180,200); ripple(219,10,'rust',2,178,196)
    ripple(282,8,'paper',2,177,192); ripple(384,22,'paper',2,177,198); ripple(384,10,'paper',3,176,186)
    ripple(439,4,'teal',3,177,214); ripple(489,4,'teal',3,177,214); ripple(464,30,'teal',2,180,206); ripple(464,18,'neon',2,196,214)
    ripple(664,60,'neon',2,182,214); ripple(640,14,'neon',3,180,204); ripple(690,14,'neon',3,180,204); ripple(634,3,'lamp',3,177,200); ripple(696,3,'lamp',3,177,200); ripple(665,4,'lamp',3,177,196)
    ripple(768,8,'neon',2,180,212); ripple(840,50,'neon',1,184,208); ripple(900,40,'neon',1,186,206); ripple(912,14,'teal',3,177,204); ripple(826,20,'paper',2,177,190)
    return s,L,m
THINGS=[['g_back',6,96,44,76],['g_izakaya',116,98,80,74],['g_zakkyo',268,94,98,78],['g_club',436,70,56,102],['g_caba',606,58,116,114],['g_hotel',796,84,154,88],
        ['g_kanban',75,146,20,30],['g_vend',367,94,34,78],['g_trash',388,158,50,18],['g_bike',546,142,46,34],['g_taxi',944,116,16,60]]
META=dict(w=W,things=THINGS,back=24,roof=[[46,252],[630,700]],flicker=[[442,72,46,14],[245,21,18,24],[760,8,14,74],[210,100,9,13]])
if __name__=='__main__':
    import sys,json,os,tempfile
    s,L,m=draw(); assert m.min()>0 and m.max()<1+5*len(NAMES)
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); save(m,O+'/gai.png'); json.dump(META,open(O+'/gai.json','w'),separators=(',',':')); sys.exit()
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(tempfile.gettempdir(),'gai_check.png')
    if len(sys.argv)>3: x0,x1=int(sys.argv[2]),int(sys.argv[3]); view(m[:,x0:x1],4).save(out)
    else: view(m,2).save(out)
    print(out)
