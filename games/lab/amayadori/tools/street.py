"""店までの通り。雨の夜、アパートからレコード屋まで。作り方は shop.py と同じ(材質を塗る→灯りで段を決める→ディザ)。960×216。
python street.py save … assets/street.png と street.json を書く / python street.py 出力.png [x0 x1] … 色つきの確認画像"""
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
def far(s):
    """空と遠くのビル。灯りは受けない"""
    s.lay=0; s.k=0; s.m[:]=START['night']; s.b[:]=.55+np.clip(Y/110,0,1.4)*1.7+1.0*np.clip(np.sin(X/61+2.2*np.sin(Y/19+X/150))*np.sin(Y/8+X/83),0,1)*(Y<80); s.rv[:]=0
    r=np.random.RandomState(8)
    for zi,(mat,b,lo,hi) in enumerate((('night',1,6,52),('navy',0,40,96))):
        i=112
        while i<740:
            bw=r.randint(20,44); top=r.randint(lo,hi); s.rect(i,top,bw,FL-top,mat,b,True)
            if r.rand()<.45: s.rect(i+r.randint(2,bw-8),top-r.randint(3,8),r.randint(3,7),8,mat,b,True)
            for wy in range(top+4,FL-6,6):
                for wx in range(i+3,i+bw-3,5):
                    if r.rand()<(.2 if zi==0 else .3): s.rect(wx,wy,2,3,['lamp','teal','lamp','neon','lamp'][r.randint(5)],r.randint(1,3 if zi==0 else 4),True)
            i+=bw+r.randint(-4,8)
    for bx,by,bw,bh,mat in((246,30,7,26,'neon'),(432,14,20,7,'teal'),(650,6,6,14,'lamp')):
        s.rect(bx-1,by-1,bw+2,bh+2,'black',0,True); s.rect(bx,by,bw,bh,mat,1,True)
        for t in range(2,max(bw,bh)-3,6): (s.rect(bx+2,by+t,bw-4,4,mat,3,True) if bh>bw else s.rect(bx+t,by+2,4,bh-4,mat,3,True))
def mid(s):
    """塀の向こう。倉庫、家、木"""
    s.lay=1; s.k=.3
    s.rect(150,72,92,100,'dark',.7); s.rect(148,70,96,3,'dark',1.5)
    for x in range(152,242,5): s.rect(x,73,1,99,'dark',.2)
    s.rect(222,60,3,12,'dark',.6); s.rect(218,58,11,3,'dark',1.2)
    s.poly([(280,66),(326,42),(376,68),(376,72),(280,72)],'dark',1.3); s.rect(286,72,90,100,'wall2',.2); s.line([280,67,326,43,376,69],'dark',2.2)
    s.rect(306,80,22,18,'wood2',.6); s.rect(308,82,18,14,'brass',1.2,True); s.rect(316,82,1,14,'wood2',.4,True); s.rect(308,88,18,1,'wood2',.4,True); s.rect(308,82,7,14,'brass',.6,True)
    s.wear(286,72,90,40,14,-.5,vert=True,only='wall2')
    for cx,cy,r0 in((352,84,16),(364,96,14),(340,98,12),(358,72,10)):                      # 塀ごしの木
        for _ in range(26): a=rng.rand()*6.3; d=rng.rand()*r0; px=int(cx+np.cos(a)*d); py=int(cy+np.sin(a)*d*.8); s.rect(px,py,rng.randint(2,6),rng.randint(2,4),'plant',rng.choice([0,.6,1.2])+(1.2 if py<cy-4 else 0))
def home(s):
    """アパート(左端)。外階段、集合ポスト、玄関灯"""
    s.rect(0,0,134,FL,'wall2',.35); s.rect(132,0,2,FL,'wall2',-.2)
    for y in range(6,150,12): s.rect(0,y,132,1,'wall2',.1)
    s.rect(0,150,132,22,'stock',.5); s.rect(0,150,132,1,'stock',1.3)
    for x in range(6,132,14): s.rect(x,151,1,21,'stock',0)
    # 2階の廊下と手すり、灯りのついた窓
    s.rect(84,2,30,40,'wood2',.5); s.rect(87,5,24,30,'brass',1.4,True); s.rect(87,5,10,30,'burg',1.6,True); s.rect(98,5,1,30,'wood2',1,True); s.rect(87,19,24,1,'wood2',1,True)
    s.rect(22,0,26,46,'wood2',.2); s.rect(25,0,20,44,'wood2',.7); s.rect(41,24,2,5,'brass',1.2)
    s.rect(0,46,134,7,'stock',.9); s.rect(0,46,134,1,'stock',1.8); s.rect(0,53,134,3,'dark',.2)
    for x in range(1,134,5): s.rect(x,16,1,30,'metal',.5)
    s.rect(0,14,134,2,'metal',1.1); s.rect(0,30,134,1,'metal',.5)
    s.rect(56,22,22,14,'paper',.5); s.rect(58,22,5,14,'navy',.8); s.line([54,18,80,18],'metal',.9)          # 干しっぱなしのタオル
    # 1階のドアと窓
    s.rect(102,82,28,90,'wood2',.3); s.rect(104,84,24,88,'navy',.5); s.rect(104,84,24,1,'navy',1.5); s.rect(108,90,16,20,'dark',.5); s.rect(107,126,18,1,'navy',-.2); s.rect(124,128,2,6,'brass',1.4); s.rect(110,116,10,4,'paper',.8)
    s.rect(100,170,32,2,'stock',1.4)
    # 集合ポストと玄関灯
    s.rect(60,106,38,31,'metal',.3); s.rect(60,106,38,1,'metal',1.6)
    for j in range(3):
        for i in range(3):
            x=61+i*12; y=108+j*9; s.rect(x,y,11,8,'metal',.75); s.rect(x,y,11,1,'metal',1.5); s.rect(x+2,y+2,7,1,'dark',0); s.rect(x+3,y+5,4,2,'paper' if (i+j)%2 else 'cream',.7)
    s.rect(62,105,8,5,'paper',1.1); s.rect(87,113,6,7,'cream',1.2); s.rect(74,123,5,6,'paper',1)                       # はみ出したチラシ
    s.wear(60,106,38,31,9,.2,'rust',only='metal')
    s.rect(64,76,12,3,'metal',1.2); s.rect(65,79,10,7,'lamp',3.4,True); s.rect(66,86,8,1,'lamp',2,True); s.rect(64,79,1,8,'metal',.4); s.rect(75,79,1,8,'metal',.4)
    s.rect(78,90,18,12,'paper',.3); s.rect(80,93,13,1,'dark',.4); s.rect(80,96,9,1,'dark',.4); s.rect(80,99,11,1,'rust',.8)   # 貼り紙
    # 外階段(左へ上がる)。下にプロパンのボンベ
    s.k=.55; s.poly([(0,100),(54,172),(0,172)],'dark',.5); s.k=1
    for x in (6,20): s.rect(x,138,11,34,'metal',.45); s.rect(x,138,2,34,'metal',1.4); s.rect(x+2,133,7,5,'metal',.2); s.rect(x+4,130,3,3,'brass',.9); s.rect(x,150,11,1,'metal',-.2); s.rect(x+2,160,7,6,'rust',.5)
    s.poly([(0,88),(0,100),(54,172),(62,172),(62,170)],'metal',.35); s.line([0,88,62,170],'metal',1.3)
    for i in range(11): x=55-i*6; y=163-i*8; s.rect(x-3,y,10,2,'metal',1.5); s.rect(x-3,y+2,10,1,'dark',0)
    s.line([0,52,62,134],'metal',1.0,2); s.line([0,53,62,135],'metal',.2,1); s.rect(61,134,2,38,'metal',.9)
    for x in range(8,62,13): yt=int(52+x*82/62); s.rect(x,yt,1,int(88+x*82/62)-yt,'metal',.6)
    s.wear(0,50,64,122,46,.3,'rust',only='metal'); s.wear(0,56,134,96,34,-.5,vert=True,only='wall2'); s.wear(0,56,134,96,26,-.4,only='wall2'); s.wear(0,56,134,96,12,.5,only='wall2')
    s.rect(127,0,3,150,'metal',.3); s.rect(126,60,5,2,'metal',1); s.rect(126,120,5,2,'metal',1); s.wear(127,0,3,150,8,.2,'rust',only='metal')   # 雨どい
    s.poly([(118,172),(120,160),(130,160),(132,172)],'rust',.5)
    for a in range(7): t=-1.57+(a-3)*.36; L=10+(a*5)%8; x1=125+np.cos(t)*L; y1=160+np.sin(t)*L; s.poly([(124,160),(x1-2,y1+3),(x1,y1),(x1+2,y1+4),(126,160)],'plant',.3+(a%3)*.5)
def wall(s):
    """ブロック塀、自販機、バス停"""
    s.rect(134,108,238,64,'stock',.55); s.rect(134,106,238,3,'stock',1.2); s.rect(134,109,238,1,'stock',0)
    for j,y in enumerate(range(118,172,9)):
        s.rect(134,y,238,1,'stock',.15)
        for x in range(138+(j%2)*9,372,18): s.rect(x,y-8,1,8,'stock',.2)
    for x in (236,330):                                                                        # 透かしブロック
        for j in range(2): s.rect(x,119+j*9,17,8,'dark',.2); s.poly((x+4,120+j*9,x+12,125+j*9),'stock',.7,ell=True)
    s.wear(134,110,238,62,40,-.5,vert=True,only='stock'); s.wear(134,110,238,62,34,-.4,only='stock'); s.wear(134,110,238,62,14,.5,only='stock'); s.wear(134,160,238,12,26,.3,'plant',only='stock')
    s.rect(152,122,18,26,'paper',.2); s.rect(152,122,18,1,'paper',.9); s.rect(155,126,12,8,'burg',.6); s.rect(155,137,11,1,'dark',.4); s.rect(155,140,7,1,'dark',.4); s.poly([(162,148),(170,148),(170,140)],'stock',.3)   # はがれたポスター
    s.rect(352,128,14,10,'cream',.2); s.rect(354,131,9,1,'rust',.6)
    # 自販機
    s.rect(174,82,42,90,'teal',.3); s.rect(174,82,42,2,'teal',1.6); s.rect(174,82,2,90,'teal',1.2); s.rect(214,84,2,88,'teal',-.2)
    s.rect(178,87,34,44,'paper',3.3,True); s.rect(178,87,34,1,'paper',4,True)
    for j in range(3):
        y=89+j*14; s.rect(178,y+11,34,2,'metal',2.2,True)
        for i in range(7): m=['rust','teal','must','navy','teal','neon','cream','plant'][(i*3+j*5)%8]; s.rect(180+i*4+(i>3),y+(i+j)%2,3,11-(i+j)%2,m,2.4,True); s.rect(180+i*4+(i>3),y+4,3,3,'paper' if (i+j)%3 else m,3.2,True)
    for i in range(7): s.rect(180+i*4+(i>3),132,3,2,'teal',3.4 if (i*5)%7 else 1,True)
    s.rect(178,136,34,12,'teal',.9); s.rect(203,138,7,8,'metal',1.3); s.rect(205,140,3,1,'teal',3.4,True); s.rect(205,143,3,1,'dark',0); s.rect(180,138,20,7,'teal',1.4); s.rect(182,140,12,1,'paper',2.2,True); s.rect(182,142,8,1,'paper',1.6,True)
    s.rect(180,152,26,10,'dark',.3); s.rect(180,152,26,1,'teal',1.4); s.rect(182,155,22,5,'black',.4); s.rect(176,168,38,4,'dark',.3)
    s.wear(174,82,42,90,12,.3,'rust',only='teal'); s.wear(174,134,42,36,8,-.5,vert=True,only='teal')
    s.rect(220,146,13,26,'metal',.4); s.rect(219,144,15,3,'metal',1.3); s.poly((222,150,226,154),'dark',0,ell=True); s.poly((227,150,231,154),'dark',0,ell=True); s.wear(220,146,13,26,6,.3,'rust',only='metal')   # 空き缶入れ
    s.rect(235,167,4,5,'metal',1.2); s.rect(236,167,2,1,'rust',1.4)
    # バス停の標識(かたむいている)とベンチ
    s.rect(256,166,18,6,'stock',1.0); s.rect(256,166,18,1,'stock',1.8)
    s.line([266,168,261,82],'metal',.7,2); s.line([267,168,262,82],'metal',.1,1)
    s.poly((249,56,275,82),'paper',1.1,ell=True); s.poly((252,59,272,79),'navy',1.4,ell=True); s.poly([(251,66),(273,64),(273,71),(251,73)],'paper',1.4)
    for x in range(254,271,3): s.rect(x,68,2,2,'dark',.6)
    s.rect(255,86,13,22,'paper',.9); s.rect(255,86,13,1,'paper',1.7)
    for y in range(89,106,3): s.rect(257,y,9-(y%2)*3,1,'dark',.5)
    s.rect(259,108,7,6,'rust',.7); s.wear(249,56,26,54,7,.4,'rust');
    s.rect(288,146,2,26,'metal',.5); s.rect(344,146,2,26,'metal',.5); s.rect(316,154,2,18,'metal',.3)
    s.rect(286,132,62,14,'scarf',.5); s.rect(286,132,62,1,'scarf',1.7); s.rect(296,135,30,8,'paper',.5); s.rect(299,137,18,1,'burg',.9); s.rect(299,140,24,1,'dark',.5)
    s.rect(284,151,66,4,'wood2',1.0); s.rect(284,151,66,1,'wood2',2.3); s.rect(284,155,66,1,'dark',.2)
    s.wear(286,132,62,14,10,-.5); s.wear(284,151,66,4,6,-.5); s.rect(334,146,4,5,'metal',1.4); s.rect(334,146,4,1,'rust',1.6)   # 置き忘れた缶
def cloth(s,x,y,w,h,m,b,fix=True,slv=True):
    """ハンガーに掛かった服1着。肩を落とし、片側を1段暗くする"""
    s.rect(x+w//2,y-2,1,2,'metal',b+.6,fix); s.rect(x+1,y,w-2,1,m,b+.5,fix); s.rect(x,y+1,w,h-1,m,b,fix); s.rect(x,y+1,1,h-1,m,b-.7,fix)
    if slv: s.rect(x+w-1,y+1,1,h*2//3,m,b+.6,fix); s.rect(x+w//2,y+1,1,h-3,m,b-.4,fix)
def furugi(s):
    """古着屋。上がったシャッター、ショーウィンドウ、ガラスの引き戸、軒先のワゴンとハンガー掛け"""
    global rng
    keep=rng; rng=np.random.RandomState(52)                                                      # 汚れの乱数は別に持つ(右隣の絵を変えないため)
    s.rect(372,40,148,132,'wall',.45); s.rect(370,36,152,5,'stock',1.0); s.rect(370,36,152,1,'stock',1.9); s.rect(372,41,148,2,'dark',.3)
    s.rect(462,18,22,18,'stock',.6); s.rect(460,16,26,3,'stock',1.4); s.rect(466,34,2,3,'dark',0); s.rect(478,34,2,3,'dark',0)                     # 屋上のタンクとアンテナ
    s.line([404,36,404,8],'metal',.6); s.line([396,12,412,12],'metal',.6); s.line([398,17,410,17],'metal',.6); s.line([400,22,408,22],'metal',.6)
    # 看板の板(塗り直した赤茶に、砂色の手書き)
    s.rect(380,46,132,18,'brick',.6); s.rect(380,46,132,1,'brick',1.6); s.rect(380,63,132,1,'dark',.3); s.rect(382,48,128,14,'brick',.2)
    s.line([392,57,398,52,404,57],'sand',1.5); s.rect(398,50,1,2,'sand',1.5); s.rect(391,58,14,1,'sand',1.5)                                   # ハンガーの絵
    for x,w0,k in((414,8,0),(425,5,1),(433,9,2),(445,6,0),(454,8,1),(466,5,2),(474,9,0)):
        s.rect(x,51,w0,2,'sand',1.4); s.rect(x,57,w0,2,'sand',1.2); s.rect(x+(w0-2 if k==1 else 0),51,2,8,'sand',1.4)
        if k==2: s.rect(x+w0//2,53,2,4,'sand',1.2)
    s.rect(490,52,16,1,'sand',.9); s.rect(490,55,12,1,'sand',.9); s.rect(490,58,14,1,'sand',.9)
    s.wear(380,46,132,18,12,-.5,only='brick'); s.wear(380,46,132,18,8,-.5,vert=True,only='brick')
    # テント(オリーブと砂色の縞)
    for i,x in enumerate(range(368,524,13)): s.poly([(x+4,68),(x+17,68),(x+13,86),(x,86)],'sand' if i%2 else 'olive',.5 if i%2 else .9)
    s.rect(372,66,148,2,'metal',1.0); s.rect(368,86,156,3,'olive',.3)
    for x in range(368,524,6): s.rect(x+1,89,4,2,'olive',.7)
    s.wear(368,68,156,18,14,-.5,vert=True)
    # 店先の壁と、巻き上げたシャッター
    s.rect(372,91,148,81,'wall2',.5); s.rect(372,91,2,81,'wall2',1.2); s.rect(372,160,148,12,'stock',.6); s.rect(372,160,148,1,'stock',1.4)
    s.rect(382,92,108,6,'metal',.8); s.rect(382,92,108,1,'metal',1.7); s.rect(384,98,104,3,'metal',.2); s.rect(384,99,104,1,'metal',1.0); s.rect(384,101,104,1,'dark',.2)
    s.rect(384,101,2,71,'dark',.6); s.rect(486,101,2,71,'dark',.6)
    # ショーウィンドウ
    s.rect(386,102,62,50,'sand',.1); s.rect(386,102,62,1,'sand',1.1); s.rect(386,103,1,49,'sand',.9); s.rect(388,104,58,46,'dark',.3)
    s.k=0; s.rect(389,105,56,44,'brass',1.6)
    g=(slice(105,149),slice(389,445)); s.b[g]=1.45+1.35*np.clip(1-np.hypot((X[g]-424)/30,(Y[g]-110)/30),0,1)-.4*np.clip((Y[g]-126)/20,0,1)
    s.rect(389,105,56,2,'wood2',1.5,True)
    s.rect(391,109,31,1,'metal',2.6,True)                                                        # ハンガーの棒
    for i,(m,h,b) in enumerate((('olive',19,2.2),('brick',16,2.3),('denim',22,2.2),('sand',15,2.6),('must',18,2.0),('ash',21,2.4))): cloth(s,391+i*5,111,5,h,m,b)
    s.rect(424,105,1,2,'dark',0,True); s.poly([(421,109),(428,109),(426,107),(423,107)],'brass',1,True); s.rect(423,110,4,1,'lamp',4,True)   # 吊り灯り
    s.rect(389,144,56,5,'wood',1.6,True); s.rect(389,144,56,1,'wood',2.8,True)                     # 飾り台
    s.rect(435,138,2,6,'metal',2.0,True); s.rect(432,143,8,1,'metal',2.6,True)                     # トルソー
    s.poly([(429,117),(442,117),(443,121),(443,137),(428,137),(428,121)],'olive',2.3,True); s.rect(428,121,2,16,'olive',1.4,True); s.rect(442,121,1,14,'olive',3,True)
    s.poly([(433,117),(438,117),(436,127),(435,127)],'sand',2.8,True); s.rect(434,113,3,4,'cream',2.6,True); s.rect(434,112,3,1,'cream',3.4,True)
    s.rect(435,129,1,1,'brass',3.4,True); s.rect(435,133,1,1,'brass',3.4,True); s.rect(428,137,15,1,'olive',1.2,True)
    for j,m in enumerate(('denim','sand','brick','ash')): s.rect(393,140-j*2+2,11,2,m,2.0+(j%2)*.5,True)   # たたんだ服
    s.rect(408,139,4,5,'rust',1.6,True); s.rect(408,142,7,2,'rust',1.6,True); s.rect(408,139,4,1,'rust',2.6,True)   # 靴
    s.rect(418,141,6,3,'paper',2.6,True); s.rect(419,142,4,1,'brick',2.0,True)                   # 値札
    s.k=1
    gl=np.zeros((H,W),bool); gl[105:149,389:445]=True; gl[105:146,453:485]=True; gl&=(~s.fix)&((np.abs((X-389)%38+(Y-105)*.8-30)<1.6)|(np.abs((X-389)%38+(Y-105)*.8-36)<.6)); s.b[gl]+=.7   # ガラスの照り
    s.rect(384,152,64,2,'sand',.4); s.rect(384,152,64,1,'sand',1.4)
    s.rect(386,154,62,18,'stock',.8)                                                            # 腰のタイル
    for y in range(154,172,5): s.rect(386,y,62,1,'stock',.2)
    for x in range(386,448,6): s.rect(x,154,1,18,'stock',.2)
    # ガラスの引き戸
    s.rect(450,102,38,70,'sand',.1); s.rect(450,102,38,1,'sand',1.1); s.rect(450,103,1,69,'sand',.9); s.rect(452,104,34,60,'dark',.3)
    s.k=0; s.rect(453,105,32,58,'brass',1.6); g=(slice(105,163),slice(453,485)); s.b[g]=1.5+1.0*np.clip(1-(Y[g]-105)/46,0,1)
    s.rect(453,150,32,10,'wood',1.4,True); s.rect(453,150,32,1,'wood',2.4,True)                    # 奥の床
    s.rect(455,119,28,1,'wood2',1.2,True)                                                       # 奥の服の列(影)
    for i,(m,h,b) in enumerate((('wood',17,1.3),('brick',14,1.5),('wood2',19,1.5),('olive',15,1.7),('wood',18,1.2),('navy',13,1.8),('brick',17,1.3))): s.rect(455+i*4,120,3,h,m,b,True); s.rect(455+i*4,120,3,1,m,b+.8,True)
    s.rect(469,105,1,3,'dark',0,True); s.rect(467,108,5,2,'lamp',3.6,True)
    s.k=1
    s.rect(467,104,4,68,'sand',.1); s.rect(469,104,1,68,'dark',.4); s.rect(467,104,1,68,'sand',.9); s.rect(453,146,32,2,'sand',.3); s.rect(453,146,32,1,'sand',1.1); s.rect(453,160,32,12,'sand',.1); s.rect(453,160,32,1,'sand',1.2); s.rect(455,163,11,6,'sand',-.5); s.rect(472,163,11,6,'sand',-.5); s.rect(453,170,32,2,'metal',.9)
    s.rect(465,128,1,9,'brass',2.2); s.rect(472,128,1,9,'brass',2.2)
    s.rect(456,113,9,6,'paper',2.2,True); s.rect(458,115,5,1,'brick',1.6,True); s.rect(458,117,3,1,'brick',1.6,True); s.line([457,113,460,110,464,113],'dark',.6,1,True)   # 札
    s.rect(446,170,46,2,'stock',1.6)
    # 右の壁。メーターと管、軒先のハンガー掛け
    s.rect(500,95,12,13,'metal',.6); s.rect(500,95,12,1,'metal',1.5); s.poly((503,98,509,104),'dark',.3,ell=True); s.rect(505,108,2,10,'metal',.3)
    s.rect(494,120,26,1,'metal',1.8); s.rect(495,120,1,50,'metal',1.2); s.rect(518,120,1,50,'metal',.8); s.rect(495,164,24,1,'metal',.6); s.rect(494,170,3,2,'dark',.2); s.rect(517,170,3,2,'dark',.2)
    for i,(m,h,b) in enumerate((('brick',26,2.0),('ash',31,1.6),('olive',24,2.2),('denim',34,2.0),('sand',28,1.7))): cloth(s,497+i*4,123,4,h,m,b,True,False); s.rect(497+i*4,123+h-1,4,1,m,b-1,True)
    # ワゴン(窓の下)。脚つきの木箱に、たたまずに積んだ服
    s.rect(390,154,36,12,'dark',.2)
    s.rect(393,165,2,6,'wood',1.2); s.rect(421,165,2,6,'wood',1.2); s.rect(395,168,26,1,'wood',.5); s.rect(392,170,4,2,'black',.4); s.rect(420,170,4,2,'black',.4)
    s.rect(391,156,34,9,'wood',1.3); s.rect(391,156,34,1,'wood',2.4); s.rect(391,164,34,1,'wood',.4); s.rect(391,156,1,9,'wood',2.0)
    for x,w0,h0,m,b in((392,8,4,'olive',1.9),(399,7,6,'sand',2.1),(405,9,5,'brick',2.0),(413,6,7,'denim',2.0),(418,7,4,'ash',2.1)):
        s.rect(x,156-h0,w0,h0,m,b); s.rect(x+1,155-h0,w0-2,1,m,b+.8); s.rect(x,156-h0,1,h0,m,b-.8)
    s.rect(402,158,11,6,'paper',1.9); s.rect(404,160,7,1,'brick',1.6); s.rect(404,162,4,1,'dark',.8)
    s.wear(372,91,12,81,8,-.5,only='wall2'); s.wear(372,43,148,24,12,-.5,vert=True,only='wall')
    # 乱数を、前のシャッターの絵が使った分だけ進める(この先の絵を1ドットも変えないため)
    rng=keep
    for w0,h0,n,vert in((132,18,16,0),(132,18,7,0),(156,18,20,1),(104,75,30,1),(104,32,36,0),(104,44,10,0),(148,50,16,1),(12,82,10,0),(24,80,10,0)):
        for _ in range(n):
            rng.randint(w0); rng.randint(h0)
            if vert: rng.randint(4,16)
            else: rng.randint(2,6); rng.randint(1,4)
    s.k=1
def alley(s):
    """路地のすき間。奥に室外機と植木鉢"""
    s.k=0; g=(slice(0,92),slice(533,547)); s.m[g]=START['night']; s.b[g]=1.6+Y[g]/92*1.2; s.rect(536,60,11,32,'navy',1,True); s.rect(533,74,6,18,'night',1,True); s.rect(540,66,2,3,'lamp',2,True); s.rect(543,78,2,3,'teal',2,True); s.rect(535,80,2,3,'lamp',1,True)
    s.k=.5; s.poly([(520,0),(533,0),(533,158),(520,172)],'dark',1.1); s.poly([(547,0),(558,0),(558,172),(547,158)],'dark',.5); s.rect(533,92,14,66,'dark',1.5); s.rect(533,90,14,2,'stock',1.6)
    s.poly([(520,172),(533,158),(547,158),(558,172)],'stock',.9); s.line([533,158,547,158],'dark',.3)
    for y in range(8,150,11): s.rect(520,y,13,1,'dark',.5); s.rect(547,y+5,11,1,'dark',.1)
    s.rect(535,104,10,54,'wood2',1.2); s.rect(537,108,6,8,'teal',1.4,True); s.rect(543,130,1,4,'brass',1.5)                                         # 奥の戸
    s.rect(538,97,4,2,'teal',3.3,True)
    s.rect(522,0,2,150,'metal',.6); s.rect(521,84,4,2,'metal',1.3); s.rect(526,30,1,120,'dark',.2)
    s.line([533,40,547,48],'black',0,1,True); s.line([533,22,547,16],'black',0,1,True)
    s.k=.8
    s.rect(543,134,15,18,'metal',.8); s.rect(543,134,15,1,'metal',1.8); s.poly((545,137,555,149),'dark',.5,ell=True); s.poly((548,141,552,145),'metal',1.2,ell=True); s.rect(544,152,2,12,'metal',.3); s.rect(555,152,2,14,'metal',.3); s.rect(542,152,16,2,'metal',1.0)   # 室外機
    s.rect(556,96,1,38,'metal',.6); s.wear(543,134,15,18,6,.3,'rust',only='metal')
    for px,pw,ph,L0 in((521,11,10,13),(532,7,6,8)):                                                   # 植木鉢
        s.poly([(px,FL-ph),(px+pw,FL-ph),(px+pw-2,FL),(px+2,FL)],'rust',.9); s.rect(px,FL-ph,pw,2,'rust',1.7)
        for a in range(6): t=-1.57+(a-2.5)*.42; L=L0+(a*5)%6; x1=px+pw/2+np.cos(t)*L; y1=FL-ph+np.sin(t)*L; s.poly([(px+pw/2-1,FL-ph),(x1-2,y1+3),(x1,y1),(x1+2,y1+4),(px+pw/2+1,FL-ph)],'plant',.8+(a%3)*.6)
    s.k=1
def house(s):
    """古い木造の家と街灯"""
    s.poly([(552,24),(720,24),(716,34),(556,34)],'dark',1.1); s.rect(552,22,168,3,'dark',1.9)
    for x in range(556,718,6): s.rect(x,25,1,9,'dark',.5)
    s.rect(558,34,158,138,'wood2',.5); s.rect(558,34,158,3,'dark',.2)
    for y in range(40,160,7): s.rect(558,y,158,1,'wood2',0)
    for x in (558,636,714): s.rect(x,34,3,138,'wood2',1.1)
    s.rect(558,160,158,12,'stock',.6); s.rect(558,160,158,1,'stock',1.4)
    s.rect(650,44,54,40,'wood2',1.0); s.rect(653,47,48,34,'dark',.9)                                                   # 2階の雨戸
    for y in range(49,80,4): s.rect(653,y,48,1,'wood2',.5)
    s.rect(676,47,2,34,'wood2',1.1); s.rect(648,84,58,3,'wood2',1.4)
    s.rect(566,48,56,30,'knit',.3); s.rect(566,48,56,1,'knit',1.2)                                                     # すだれ
    for y in range(50,78,3): s.rect(566,y,56,1,'knit',-.3)
    s.poly([(600,70),(622,66),(622,78),(604,78)],'wood2',.4)
    s.rect(644,90,64,82,'wood2',1.0); s.rect(648,94,56,78,'dark',.9); s.rect(675,94,2,78,'wood2',1.0)                   # 格子戸
    for x in range(650,704,4): s.rect(x,94,1,66,'wood2',.9)
    for y in (112,136,160): s.rect(648,y,56,2,'wood2',.9)
    s.rect(646,170,60,2,'stock',1.5)
    s.rect(616,104,14,22,'rust',.5); s.rect(616,104,14,1,'rust',1.5); s.rect(619,109,8,1,'cream',.8); s.rect(619,113,8,1,'cream',.8); s.rect(619,118,5,3,'cream',.8)   # 琺瑯の看板
    s.rect(626,140,12,10,'rust',.9); s.rect(626,140,12,1,'rust',1.8); s.rect(628,144,8,1,'dark',.2); s.rect(631,150,2,22,'metal',.5)   # 郵便受け
    s.wear(558,37,158,123,50,-.5,vert=True,only='wood2'); s.wear(558,37,158,123,40,-.4,only='wood2'); s.wear(558,37,158,123,16,.5,only='wood2'); s.wear(616,104,14,22,5,-.6,only='rust')
    for px,pw,ph in((562,9,8),(572,7,6),(692,10,9)):
        s.poly([(px,FL-ph),(px+pw,FL-ph),(px+pw-2,FL),(px+2,FL)],'rust',.6); s.rect(px,FL-ph,pw,2,'rust',1.3)
        for a in range(6): t=-1.57+(a-2.5)*.4; L=8+(a*5)%7; x1=px+pw/2+np.cos(t)*L; y1=FL-ph+np.sin(t)*L; s.poly([(px+pw/2-1,FL-ph),(x1-2,y1+3),(x1,y1),(x1+2,y1+4),(px+pw/2+1,FL-ph)],'plant',.4+(a%3)*.5)
    # 街灯
    s.rect(584,56,3,120,'metal',.5); s.rect(584,56,1,120,'metal',1.4); s.rect(582,166,7,10,'metal',.3); s.rect(582,166,7,1,'metal',1.3)
    s.line([585,56,588,44,600,40],'metal',.9,2); s.poly([(592,40),(610,40),(607,35),(595,35)],'metal',.8); s.rect(592,40,19,1,'metal',2); s.rect(595,41,13,3,'lamp',3.8,True); s.rect(597,44,9,1,'lamp',3,True)
    s.rect(583,110,5,9,'paper',.7); s.rect(584,112,3,1,'dark',.4); s.wear(584,56,3,120,8,.3,'rust',only='metal')
def record(s):
    """レコード屋(右端)。軒、暖かい窓、木のドア、丸いネオン、灰皿"""
    s.rect(718,0,242,FL,'wall2',.35); s.rect(716,0,3,FL,'wood2',.9)
    for x in (790,870,956): s.rect(x,0,3,60,'wood2',.9)
    s.rect(718,20,242,2,'wood2',.8)
    s.rect(884,4,48,40,'wood2',1.1); s.rect(887,7,42,34,'brass',2,True); s.rect(887,7,16,34,'burg',2.2,True); s.rect(903,7,2,34,'burg',1.2,True); s.rect(907,7,1,34,'wood2',1,True); s.rect(887,23,42,1,'wood2',1,True); s.rect(882,44,52,3,'wood2',1.6)   # 2階の窓
    s.wear(718,0,242,60,24,-.5,vert=True,only='wall2'); s.wear(718,0,242,60,16,-.4,only='wall2')
    # 下の階は板張り
    s.rect(718,76,242,96,'wood',.25)
    for x in range(722,960,9): s.rect(x,76,1,86,'wood',-.25)
    s.rect(718,160,242,12,'wood2',.7); s.rect(718,160,242,1,'wood',1.3)
    s.wear(718,78,242,82,34,-.5,vert=True,only='wood'); s.wear(718,78,242,82,24,-.4,only='wood'); s.wear(718,78,242,82,12,.5,only='wood')
    # 看板の板と丸いネオン
    s.rect(796,34,66,18,'wood2',1.0); s.rect(796,34,66,1,'wood2',2); s.rect(796,51,66,1,'dark',.3)
    for x,w0 in((802,7),(811,4),(817,8),(829,5),(836,9),(848,7)): s.rect(x,39,w0,2,'cream',1.6); s.rect(x,43,2,5,'cream',1.6); s.rect(x+w0-2,42,2,4,'cream',1.4)
    s.rect(730,32,12,2,'metal',.8); s.rect(718,24,3,20,'metal',.8)
    s.poly((736,14,776,54),'black',.6,ell=True); s.poly((738,16,774,52),'dark',.5,ell=True)
    for r0 in (8,11,14): s.put(np.abs(np.hypot(X-756,Y-34)-r0)<.6,'dark',1.3,False)                              # 盤の溝
    h=(np.abs(np.hypot(X-756,Y-34)-19)<6+BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]*7)&(s.m!=START['black'])&(s.m!=START['dark'])&(Y<57); s.m[h]=START['neon']; s.b[h]=-.4   # 壁に落ちる桃色
    s.ring(756,34,17,'neon',3.4,1.5); s.ring(756,34,6,'teal',3.3,.9); s.rect(755,33,2,2,'paper',3,True)
    # 軒
    s.poly([(728,58),(956,58),(960,62),(960,74),(722,74)],'dark',1.2)
    for x in range(724,960,7): s.line([x+3,59,x,73],'dark',.5)
    s.rect(726,57,234,2,'dark',2.2); s.rect(722,74,238,3,'wood2',1.4); s.rect(722,74,238,1,'wood2',2.3); s.rect(722,77,238,3,'wood',-.5)
    for x in (726,876,952): s.poly([(x,77),(x+3,77),(x+3,90),(x,84)],'wood2',1)
    # 窓(中が見える)
    s.rect(758,82,114,62,'wood',1.0); s.rect(758,82,114,1,'wood',2)
    s.k=0; s.rect(763,87,104,52,'brass',2.0)
    g=(slice(87,139),slice(763,867)); s.b[g]=2.1+sum(1.5*np.clip(1-np.hypot((X[g]-cx)/30,(Y[g]-98)/24),0,1) for cx in (788,842))-.5*np.clip((Y[g]-118)/20,0,1)
    s.rect(763,87,104,3,'wood2',1.5,True)
    s.rect(834,94,30,26,'wood',1.2,True)                                                                           # 奥の棚
    for j in range(2):
        for x in range(836,862,2): s.rect(x,96+j*12,2,9,SPINES[rng.randint(len(SPINES))],2,True)
        s.rect(834,105+j*12,30,2,'wood',2.4,True)
    s.rect(808,96,16,20,'cream',2.6,True); s.poly((811,99,821,109),'rust',2,True,ell=True); s.rect(808,110,16,6,'navy',1.6,True)      # ポスター
    for cx in (788,842): s.rect(cx,87,1,6,'dark',0,True); s.poly([(cx-6,97),(cx+7,97),(cx+3,93),(cx-2,93)],'brass',1,True); s.rect(cx-3,98,7,2,'lamp',4,True)
    s.rect(763,126,104,13,'wood',1.4,True); s.rect(763,126,104,1,'wood',2.6,True)                                     # 箱の列
    for x in range(766,864,6): m=SPINES[rng.randint(len(SPINES))]; s.rect(x,120+(x%4),5,6-(x%4),m,2.2,True); s.rect(x,120+(x%4),5,1,m,3.2,True)
    s.rect(766,131,98,1,'wood',.8,True)
    s.k=1
    for x in (796,830): s.rect(x,87,3,52,'wood',.9); s.rect(x,87,1,52,'wood',1.8)
    s.rect(756,139,118,4,'wood',1.6); s.rect(756,139,118,1,'wood',2.8)
    s.rect(842,146,20,26,'wood2',.9); s.rect(844,148,16,18,'dark',1.0); s.rect(847,151,10,1,'cream',1.4); s.rect(847,155,7,1,'cream',1.2); s.rect(847,159,9,1,'neon',1.6); s.rect(842,146,20,1,'wood2',1.9)   # 立て看板
    # ドア
    s.rect(878,80,46,92,'wood2',.9); s.rect(882,84,38,88,'wood',1.0); s.rect(882,84,38,1,'wood',2.3)
    s.k=0; s.rect(888,90,26,44,'brass',2.3); g=(slice(90,134),slice(888,914)); s.b[g]=2.5+.9*np.clip(1-(Y[g]-90)/40,0,1); s.rect(888,126,26,8,'wood',1.6,True); s.rect(894,104,14,8,'paper',2.6,True); s.rect(896,107,10,1,'rust',2,True); s.line([896,104,901,99,906,104],'dark',1,1,True); s.k=1
    s.rect(900,90,2,44,'wood',1.1); s.rect(888,134,26,1,'wood',2); s.rect(888,140,26,24,'wood',.5); s.rect(890,142,22,20,'wood',1.1); s.rect(884,108,3,16,'brass',1.6); s.rect(882,166,38,6,'brass',.6); s.rect(882,166,38,1,'brass',1.5)
    s.rect(874,170,54,2,'stock',1.6)
    s.rect(866,62,2,10,'dark',.3,True); s.poly([(860,78),(874,78),(870,72),(864,72)],'brass',.9); s.rect(863,79,8,3,'lamp',3.8,True)       # 軒の灯り
    # 傘立てと植木、雨どい
    s.rect(930,148,14,24,'metal',.5); s.rect(930,148,14,1,'metal',1.7); s.line([935,150,933,126],'navy',1.4,3); s.line([933,126,931,124,930,127],'wood',1.6,1)
    s.rect(950,76,3,96,'metal',.5); s.rect(949,120,5,2,'metal',1.2); s.wear(950,76,3,96,6,.3,'rust',only='metal')
    # 灰皿スタンドと牛乳箱
    s.rect(722,156,18,16,'must',.9); s.rect(722,156,18,2,'must',2.0); s.rect(724,160,14,3,'dark',.3); s.rect(724,166,14,3,'dark',.3); s.rect(730,158,1,14,'must',1.3); s.wear(722,156,18,16,4,-.6,only='must')
    s.rect(747,150,2,20,'metal',1.0); s.rect(743,146,10,4,'metal',1.3); s.rect(743,146,10,1,'metal',2.6); s.rect(744,170,8,2,'metal',.8); s.rect(745,145,3,1,'paper',2); s.rect(748,147,2,1,'rust',1.6); s.rect(741,152,4,6,'rust',.9); s.rect(742,153,2,1,'cream',1.4)
def ground(s):
    s.rect(0,FL,W,H-FL,'stock',.5); s.rect(0,FL,W,7,'stock',.85); s.rect(0,FL,W,1,'dark',.3); s.rect(0,FL+7,W,1,'dark',.4)
    for x in range(-7,W,26): s.rect(x,FL+1,1,6,'stock',.3)
    for _ in range(150):                                                                       # 濡れた面の筋
        y=rng.randint(FL+9,H); x=rng.randint(-10,W); s.rect(x,y,rng.randint(6,30+(y-FL)),1,'stock',rng.choice([.95,1.2,.15]))
    for x0,x1 in((60,170),(380,470),(640,760)):                                                # ひび
        x=x0; y=rng.randint(186,206)
        while x<x1: d=rng.randint(3,9); s.rect(x,y,d,1,'dark',.3); x+=d; y+=rng.randint(-1,2)
    for x in range(20,W,64): s.rect(x,209,30,2,'paper',-.3); s.wear(x,209,30,2,5,-.4)                # かすれた線
    s.poly((436,188,472,197),'metal',.3,ell=True); s.poly((439,189,469,196),'metal',.8,ell=True)
    for x in range(442,468,4): s.rect(x,190,1,5,'dark',.3)
    s.rect(446,192,16,1,'dark',.3)
    s.rect(524,FL+1,30,5,'metal',.3)
    for x in range(526,553,3): s.rect(x,FL+2,1,3,'dark',0)
    pud=np.zeros((H,W),bool)
    for cx,cy,rx,ry in((104,199,24,3),(142,188,13,2),(206,196,30,4),(318,186,26,3),(372,204,34,4),(506,198,22,3),(606,202,36,4),(668,187,18,2),(790,200,40,4),(866,188,22,2),(928,206,20,3)):
        k=((X-cx)/rx)**2+((Y-cy)/ry)**2<1+.25*np.sin(X*.7+cy); pud|=k&(Y>FL+8)
    s.m[pud]=START['night']; s.b[pud]=.4; s.rv[pud]=.55
    return pud
def front(s):
    """手前の電柱と電線"""
    for x0,y0,x1,y1,sag in((144,10,-20,4,6),(144,16,560,30,26),(144,10,720,2,30),(144,22,372,38,10)):
        t=np.linspace(0,1,80); s.line([(x0+(x1-x0)*a,y0+(y1-y0)*a+sag*4*a*(1-a)) for a in t],'black',.3,1,True)
    s.rect(141,0,6,182,'stock',.9); s.rect(141,0,1,182,'stock',1.9); s.rect(146,0,1,182,'dark',.4); s.rect(139,176,10,6,'stock',.7)
    s.rect(130,8,28,3,'metal',.6); s.rect(133,4,2,4,'paper',1); s.rect(153,4,2,4,'paper',1); s.rect(136,26,16,2,'metal',.6)
    s.rect(148,20,9,14,'metal',.5); s.rect(148,20,9,1,'metal',1.5)
    for y in (66,120): s.rect(141,y,6,2,'metal',1.2)
    s.poly([(139,92),(150,90),(151,110),(140,112)],'paper',.8); s.rect(142,95,6,1,'dark',.5); s.rect(142,98,5,1,'dark',.5); s.rect(142,103,6,3,'rust',.9)   # 巻かれた広告
    s.rect(141,128,6,18,'must',.5)
    for y in range(129,146,5): s.poly([(141,y),(147,y+3),(147,y+5),(141,y+2)],'black',.6)
    s.wear(141,0,6,176,14,-.5,only='stock')
WARM=('lamp','neon','brass','vu'); COLD=('teal','paper')
def draw():
    s=St(); far(s); mid(s); s.lay=2; s.k=1
    home(s); wall(s); furugi(s); alley(s); house(s); record(s); pud=ground(s); front(s)
    Lw=np.zeros((H,W)); Lc=np.zeros((H,W))
    def cone(L,cx,cy,r,p,sq=1.0): np.add(L,p*np.clip(1-np.hypot(X-cx,(Y-cy)*sq)/r,0,1)**1.4,out=L)
    def pool(L,cx,rx,p,cy=194,ry=20): np.add(L,(Y>=FL)*p*np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry),0,1),out=L)
    cone(Lw,70,98,68,1.9); pool(Lw,72,62,1.5,188,20)                                          # 玄関灯
    cone(Lc,195,128,84,2.0,.9); pool(Lc,195,70,2.0,186,22)                                   # 自販機
    cone(Lc,540,104,20,.9)
    Lw+=np.clip(1-np.abs(X-601)/(12+(Y-44)*.55),0,1)*np.clip((Y-44)/20,0,1)*(Y>44)*(Y<FL)*1.3; cone(Lw,601,70,60,1.0); pool(Lw,601,84,2.1)     # 街灯
    cone(Lw,815,112,104,2.0,.8); cone(Lw,878,100,60,1.7); cone(Lw,756,34,46,1.3); cone(Lw,908,26,40,.8); Lw+=((Y>76)&(Y<FL)&(X>722))*.35                # 店の窓、軒の灯り、ネオン
    for x0,x1 in((763,796),(799,830),(833,867),(888,914)): sk=(Y-FL)*.55; Lw+=(Y>=FL+2)*((X>x0-sk-8)&(X<x1-sk+4))*np.clip(1-(Y-FL)/56,0,1)*1.7
    pool(Lw,836,150,1.5,184,28)
    Lf=np.zeros((H,W)); cone(Lf,418,124,62,1.15,.9); cone(Lf,469,130,46,1.0); Lf+=((Y>90)&(Y<FL)&(X>372)&(X<520))*.4     # 古着屋(レコード屋より一段弱く)
    Lw+=Lf*np.clip((X-360)/14,0,1)*np.clip((531-X)/12,0,1)                                       # 隣の壁には届かせない
    for x0,x1 in((389,445),(453,485)): sk=(Y-FL)*.55; Lw+=(Y>=FL+2)*((X>x0-sk-8)&(X<x1-sk+4))*np.clip(1-(Y-FL)/44,0,1)*1.15
    pool(Lw,436,96,.9,184,24)
    for cx,w0,n,p in((601,9,46,1.0),(867,7,40,.9),(70,7,30,.7),(756,20,44,.5)): Lw+=(Y>=FL)*p*np.clip(1-np.abs(X-cx)/w0,0,1)*np.clip(1-(Y-FL)/n,0,1)   # 縦のにじみ
    L=(Lw+Lc)*1.3+.38; L-=np.clip((30-Y)/30,0,1)*.3
    gr=(Y>=FL)&~pud; d=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]                       # 濡れた地面は灯りの色に染まる
    s.m[gr&(Lw>.75+d*.5)]=START['floor']; s.m[gr&(Lc>.75+d*.5)&(Lc>Lw)]=START['metal']; s.b[gr&(Lc>.75+d*.5)&(Lc>Lw)]-=.9
    k=pud&(Lw>.55); s.m[k]=START['floor']; s.b[k]=1.5; s.rv[k]=1; k=pud&(Lc>.5)&(Lc>Lw); s.m[k]=START['teal']; s.b[k]=.6; s.rv[k]=1
    edge=pud&~np.roll(pud,-1,0); s.b[edge]+=1.3                                                  # 水たまりのふち
    m=s.bake(L); lv=(m-1)%5
    ok=np.isin((m-1)//5,[NAMES.index(n) for n in ('lamp','brass','neon','teal')])
    src=np.where((s.z==2)&(s.fix|(s.rv==0))&(lv>=3)&(Y<FL)&ok,m,0)                            # 光っているもの
    col=rng.rand(W); dash=(np.floor(Y/3+col[None]*9)%3>0)
    for y in range(FL+3,H):                                                                   # 濡れた面に映す(縦の破線にして、にじませる)
        dd=y-FL; ys=FL-1-dd*2
        r=np.roll(src[ys],int(round(1.5*np.sin(y*1.7)))); on=(r>0)&((col>.55+dd/90)&dash[y]&(dd<34)|pud[y]); l0=(r-1)%5
        m[y]=np.where(on,r-l0+np.maximum(l0-np.where(pud[y],1,2),1),m[y])
    def ripple(cx,wd,mat,l,y0,y1):                                                            # 高い所の灯りは、横に切れた縦長のにじみで
        y=y0
        while y<y1:
            f=(y-y0)/(y1-y0); w=max(2,int(wd*(1-.5*f)*rng.uniform(.45,1))); x=int(cx-w/2+rng.randint(-1,2))
            if rng.rand()>.15+.35*f: m[y,x:x+w]=START[mat]+max(1,l-(f>.45))
            y+=int(rng.choice([2,2,3,4]))
    ripple(601,12,'lamp',2,178,214); ripple(70,8,'lamp',1,181,200); ripple(867,8,'lamp',2,177,204)
    ripple(740,4,'neon',2,183,214); ripple(772,4,'neon',2,183,214); ripple(756,6,'teal',2,190,210); ripple(195,26,'teal',2,177,206); ripple(195,16,'paper',2,180,196); ripple(195,10,'teal',3,176,186)
    ripple(422,11,'lamp',1,177,202); ripple(467,6,'lamp',1,177,196); ripple(404,6,'brass',2,179,194)                 # 古着屋の灯り(ほかのにじみの後に足す)
    return s,L,m
THINGS=[['s_home',36,74,68,98],['s_vend',174,82,42,90],['s_bus',248,56,102,116],['s_furugi',450,102,38,70],['s_fwindow',386,102,62,50],['s_fwagon',390,150,36,22],['s_frack',494,118,26,54],['s_alley',520,88,38,84],['s_light',580,34,32,142],['s_sign',736,14,40,40],['s_ash',720,144,34,28],['s_shop',878,80,46,92]]
META=dict(w=W,things=THINGS,smoke=764,roof=[724,958],home=72,shop=901,furugi=469)
if __name__=='__main__':
    import sys,json,os
    s,L,m=draw(); assert m.min()>0
    if sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); save(m,O+'/street.png'); json.dump(META,open(O+'/street.json','w'),separators=(',',':')); sys.exit()
    if len(sys.argv)>3: x0,x1=int(sys.argv[2]),int(sys.argv[3]); view(m[:,x0:x1],4).save(sys.argv[1])
    else: view(m,2).save(sys.argv[1])
