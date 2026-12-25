"""レコード屋の店内を「部品から描く・面を段で割る」ための道具。shop.draw() から呼ぶ。
光の物語: 天井のペンダント灯(橙)が4つ。右はスタンド(橙)、左はネオン。窓の外は雨の夜の青(窓わくのふちと床の窓あかりだけ青い)。
描き方: 物は s.base(段) で「正面の段」を決め、b=+1(光)/0/-1(影) の整数で面を割る。壁と床だけが灯り L を受けて段になる(境目だけ細い市松)。"""
from shop import *
from home_depth import _mask,shift,folds,hl,vl,px
from home_form import S3,minf,grow,CK
PEND=[(398,20),(470,20),(642,16),(790,20)]
SOFTS=[START[n] for n in ('wall','wall2','floor')]
MUTE=['navy','burg','teal','knit','brick','stock','must','rust','paper','cream','plant','denim','olive','sand','ash','wood2','teal','rust','must','denim','brick','burg']
def RM(x0,y0,x1,y1): return (X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
def PM(pts): return _mask(pts)
def EM(box): return _mask(box,True)
def sweep(k,dx,dy):
    n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
    for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
    return o
class S4(S3):
    """amb = 物ごとの決まった明るさ(NaN なら灯り L を受ける)"""
    def __init__(s,L): S3.__init__(s); s.amb=np.full((H,W),np.nan); s.A=np.nan; s.L=L
    def base(s,lv): s.A=lv+.5
    def free(s): s.A=np.nan
    def rect(s,x,y,w,h,m,b=0,fix=False): S3.rect(s,x,y,w,h,m,b,fix); s.amb[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=s.A
    def poly(s,pts,m,b=0,fix=False,ell=False): S3.poly(s,pts,m,b,fix,ell); s.amb[_mask(pts,ell)]=s.A
    def line(s,pts,m,b=0,w=1,fix=False):
        S3.line(s,pts,m,b,w,fix); im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); s.amb[np.array(im)]=s.A
    def put(s,k,m,b=0,fix=False): s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix; s.f[k]=0; s.amb[k]=s.A
    def bake(s,L):
        nf=~s.fix; free=np.isnan(s.amb); use=np.where(free,L,s.amb); soft=np.isin(s.m,SOFTS)&nf&free
        lv=np.floor(s.b+np.where(nf,use,0))
        lo=np.floor(s.b+np.where(Y>=FL,minf(L,1),minf(L,2))); band=soft&(lo<lv)&CK; lv[band]=lo[band]
        f=np.where(nf,s.f,0); lv2=np.clip(lv+f,0,4); lv2=np.where(f<0,np.maximum(lv2,np.minimum(lv,s.lo)),lv2)
        return np.where(s.m>0,s.m+lv2.astype(int),0)

# ── 灯り ─────────────────────────────────────────────
def light():
    """(L, 床の窓あかり, 床の橙の強さ)。壁: 遠い壁=1 → かさの下の光=2 → 灯りの近く=3。床: 灯りの真下に楕円の池"""
    Lw=np.full((H,W),1.15); Lf=np.full((H,W),1.2)
    for x,y in PEND:
        ly=y+9; dx=X-x; d=np.hypot(dx,(Y-ly)*.9); edge=ly+1+dx*dx/70.
        Lw=np.maximum(Lw,1.15+(.15+2.3*np.clip(1-d/170.,0,1)**1.2)*np.clip((Y-edge)/16.,0,1))
        e=np.hypot((X-x)/150.,(Y-191)/34.); Lf=np.maximum(Lf,np.minimum(3.9,1.2+3.4*np.clip(1-e,0,1)**.9))
    dx=X-946; d=np.hypot(dx,Y-62); up=Y<50-(np.hypot(dx,10)-10)*.8; dn=Y>74+(np.hypot(dx,12)-12)*.6          # スタンド: かさの上と下へ砂時計の形
    Lw=np.maximum(Lw,1.2+2.6*np.clip(1-np.hypot(dx,(Y-64)*.85)/88.,0,1))
    e=np.hypot((X-934)/120.,(Y-191)/32.); Lf=np.maximum(Lf,np.minimum(3.9,1.2+3.3*np.clip(1-e,0,1)**.9))
    Lw=np.maximum(Lw,np.where(np.hypot(X-354,Y-30)<21,2.1,0))                                               # ネオンのまわり
    Lw-=np.clip((24-Y)/24.,0,1)*.6
    warm=Lf.copy(); pane=np.zeros((H,W))
    for x0,x1 in ((36,76),(108,172),(180,244),(252,316)): sk=(Y-FL)*1.3; pane+=(Y>=FL+3)*((X>x0+2+sk)&(X<x1-2+sk))*np.clip(1-(Y-FL)/30.,0,1)
    Lf+=pane*.7
    return np.where(Y<FL,Lw,Lf),pane,warm

# ── 部屋 ─────────────────────────────────────────────
def p_room(s):
    r=np.random.RandomState(3); R=s.rect
    R(0,0,W,FL,'wall',0); R(560,0,400,FL,'wall2',0)
    # 腰板(左): 板1枚ずつ。みぞ、板ごとの色の差
    for x in range(0,560,16):
        R(x,130,16,FL-136,'wall',-.1); R(x,130,1,FL-136,'wall',-1.2); R(x+1,131,1,FL-138,'wall',.9) if (x//16)%3==1 else None
    R(0,130,560,1,'wall',-1.2)
    R(560,130,400,FL-136,'wall2',-.3); R(560,130,400,1,'wall2',-1.2)
    # 腰の見切りと巾木
    for x0,w,m in ((0,W,'wood'),):
        R(x0,126,w,4,m,0); R(x0,126,w,1,m,1); R(x0,129,w,1,m,-1); R(x0,FL-6,w,6,m,0); R(x0,FL-6,w,1,m,1); R(x0,FL-1,w,1,m,-1)
    for x in range(40,W,112): R(x,FL-5,1,4,'wood',-1)                                   # 巾木の継ぎ目
    # 壁のかど(青い壁と茶の壁のさかい)の柱
    R(557,11,3,FL-11,'wood2',0); R(557,11,1,FL-11,'wood2',1); R(559,11,1,FL-11,'wood2',-1)
    # 天井と回り縁
    s.base(1); R(0,0,W,9,'dark',0)
    for x in range(56,W,112): R(x,0,3,9,'dark',-1); R(x+3,0,1,9,'dark',1)               # 天井の梁
    R(0,9,W,2,'wood',0); R(0,9,W,1,'wood',1); s.free()
    R(0,11,W,1,'wall',-1); R(560,11,400,1,'wall2',-1)
    # 壁の染みと、はがした貼り紙のあと
    # スイッチ(入口のわき)
    s.base(2); R(89,96,6,8,'cream',0); R(89,96,6,1,'cream',1); R(94,97,1,7,'cream',-1); R(91,98,2,3,'cream',-1); px(s,91,98,'paper',1); s.free()
def p_floor(s):
    r=np.random.RandomState(9); R=s.rect
    R(0,FL,W,H-FL,'floor',0)
    yy=FL; k=0
    for hh in (4,6,8,11,15):
        off=(k*53)%90; xs=list(range(-off,W,97+k*13))+[W]
        for x0,x1 in zip(xs,xs[1:]): s.b[yy:yy+hh,max(0,x0):x1]+=(-.3,0,0,.22,-.15,.12)[r.randint(6)]   # 板は1枚ずつ少し色がちがう
        R(0,yy,W,1,'floor',-1)
        for x in xs[:-1]:
            if x>=0: R(x,yy,1,hh,'floor',-1)
        if hh<11:                                                                        # 奥の板だけ、すり傷(人が立つ帯は静かに)
            for _ in range(7): x=r.randint(0,W-30); s.b[yy+r.randint(1,hh),x:x+r.randint(4,10)]+=.5
        yy+=hh; k+=1
    # 入口のマット
    s.poly([(26,175),(84,175),(90,185),(20,185)],'stock',.5); s.poly([(30,177),(80,177),(84,183),(26,183)],'stock',1.2); s.rect(34,179,44,1,'stock',.4); s.rect(32,181,48,1,'stock',.4)

def pendant2(s,x,y):
    R=s.rect; s.base(1)
    R(x,11,1,y-11,'black',1); R(x-2,11,5,2,'brass',0); R(x-2,11,5,1,'brass',1)                              # コードと天井の座
    R(x-2,y-3,5,3,'metal',0); R(x-2,y-3,1,3,'metal',1); R(x+2,y-3,1,3,'metal',-1)                            # ソケット
    s.base(2); s.poly([(x-9,y+7),(x+9,y+7),(x+4,y),(x-4,y)],'brass',0)
    s.poly([(x-9,y+7),(x-5,y+7),(x-2,y),(x-4,y)],'brass',-1); s.poly([(x+4,y+7),(x+9,y+7),(x+4,y),(x+2,y)],'brass',-1)   # 左右は回りこんで暗い
    s.poly([(x-2,y+6),(x,y+6),(x,y+1),(x-1,y+1)],'brass',1)                                                   # ほうろうのつや
    R(x-4,y,9,1,'brass',-1); R(x-9,y+7,19,1,'brass',2); s.free()
    R(x-4,y+8,9,3,'lamp',3,True); R(x-3,y+8,7,2,'lamp',4,True); R(x-2,y+11,5,1,'lamp',3,True)

# ── 入口のドア ───────────────────────────────────────
def p_door(s):
    R=s.rect; s.base(1); N=lambda x,y,w,h,l=3: R(x,y,w,h,'navy',l,True)
    R(24,34,62,FL-34,'wood',0)
    R(24,34,62,1,'wood',1); R(24,35,1,FL-35,'wood',1); R(85,35,1,FL-35,'wood',1)                               # 枠(額縁)
    R(27,37,56,1,'wood',-1); R(27,37,1,FL-37,'wood',-1); R(82,37,1,FL-37,'wood',-1)                             # 枠と戸のすき間
    R(28,38,54,1,'wood',1)
    # 下の鏡板
    R(32,140,46,28,'wood',0); R(32,140,46,1,'wood',1)
    R(36,144,38,21,'wood',-1); R(37,145,36,19,'wood',0); s.poly([(37,152),(50,164),(37,164)],'wood',-1); R(37,164,37,1,'wood',1); R(73,145,1,20,'wood',1)
    R(47,152,16,4,'brass',0); R(47,152,16,1,'brass',1); R(49,154,12,1,'black',0)                                # 郵便受け
    # けり板(真ちゅう)。すり傷
    R(28,168,54,4,'brass',0); R(28,168,54,1,'brass',1); R(28,171,54,1,'brass',-1)
    for x,w in ((34,5),(52,3),(66,6)): R(x,170,w,1,'brass',-1)
    px(s,30,169,'brass',2); px(s,79,169,'brass',2)
    # ちょうつがいとドアクローザー
    for y in (50,98,152): R(28,y,2,5,'metal',1); px(s,28,y+2,'metal',-1)
    R(60,38,18,3,'metal',0); R(60,38,18,1,'metal',1); s.line([60,40,46,36],'metal',0); R(44,35,3,2,'metal',1)
    # ガラス(透明)。中桟と取っ手は残す
    s.m[42:140,32:78]=0
    R(32,88,46,2,'wood',0); N(32,88,46,1,2)
    R(70,104,3,16,'brass',1); R(70,104,1,16,'brass',2); R(72,104,1,16,'brass',0); R(70,104,3,1,'brass',-1); R(70,119,3,1,'brass',-1)
    # ガラスぎわのふちは街の青を拾う
    N(31,42,1,98); N(78,42,1,98,2); N(32,41,46,1,2); N(32,140,46,1)
    s.free()
    s.rect(24,FL,62,1,'brass',1)                                                                               # 敷居

# ── 大きな窓 ─────────────────────────────────────────
def p_window(s):
    R=s.rect; s.base(1); N=lambda x,y,w,h,l=3: R(x,y,w,h,'navy',l,True)
    R(98,30,228,102,'wood',0)
    R(98,30,228,1,'wood',1); R(98,31,1,93,'wood',1); R(325,31,1,93,'wood',1)                                    # 額縁: 上と外のかど
    R(100,32,224,1,'wood',-1); R(100,32,1,92,'wood',-1); R(323,32,1,92,'wood',-1)                                # 段(見付けのみぞ)
    for i in range(5): px(s,98+i,30+i,'wood',-1); px(s,325-i,30+i,'wood',-1)                                     # 留め(かどの斜めの継ぎ目)
    s.m[37:124,104:320]=0
    for x in (175,247):
        R(x,37,4,87,'wood',0); N(x,37,1,87); N(x+3,37,1,87,2)                                                    # たての桟。両がわのふちが青
        R(x+1,78,2,5,'brass',1); px(s,x+1,78,'brass',2)                                                          # 締まり金具
    N(103,37,1,87); N(320,37,1,87,2); N(104,36,216,1,2)
    # 窓台(出っぱり)と、その下の板
    R(96,124,232,3,'wood',1); N(96,124,232,1,3); R(96,126,232,1,'wood',0); R(96,124,1,3,'wood',2); R(327,124,1,3,'wood',-0)
    R(98,127,228,5,'wood',-1); R(98,127,228,1,'wood',-2); R(100,129,224,1,'wood',0)
    for x in (140,212,284): R(x,128,1,4,'wood',-2)
    s.free()

# ── 窓の下のベンチ ───────────────────────────────────
def p_bench(s):
    R=s.rect; s.base(1)
    # 下にしまった箱と雑誌(ベンチの影の中)
    R(236,166,28,12,'sand',0); R(236,166,28,1,'sand',1); R(236,166,1,12,'sand',1); R(263,166,1,12,'sand',-1); R(248,166,4,12,'cream',0); R(236,170,28,1,'sand',-1); R(241,172,5,3,'paper',0)
    for i,m in enumerate(('navy','paper','rust','cream','teal')): R(270+(i%2),176-i*2,20-(i%3),2,m,0); R(270+(i%2),176-i*2,20-(i%3),1,m,1 if i%2 else 0)
    # 脚と貫
    R(123,170,180,2,'wood',-1); R(123,170,180,1,'wood',0)
    for x in (118,208,298): R(x,165,5,13,'wood',0); R(x,165,1,13,'wood',1); R(x+4,165,1,13,'wood',-1); R(x,165,5,1,'wood',-1); R(x,177,5,1,'wood',-1)
    # 座板
    R(112,160,200,5,'wood',0); R(112,160,200,1,'wood',1); R(112,164,200,1,'wood',-1); R(112,160,1,5,'wood',1); R(311,160,1,5,'wood',-1)
    for x in (160,236,290): R(x,161,1,3,'wood',-1)
    # 座ぶとん(5枚)。まんなかが沈み、縫い目とボタン
    s.base(2)
    for i in range(5):
        x=112+i*40; R(x,154,40,6,'burg',0); R(x+1,154,38,1,'burg',1); R(x+5,155,30-(i*7)%9,1,'burg',1); R(x,158,40,2,'burg',-1); R(x+3,158,34,1,'burg',0)
        R(x,154,1,6,'burg',-1); R(x+39,155,1,5,'burg',-1); px(s,x+19,157,'burg',-1); px(s,x+20,156,'burg',1)
    px(s,112,154,'burg',-2); px(s,311,154,'burg',-2)
    s.free()

# ── 傘立て ───────────────────────────────────────────
def p_stand(s):
    R=s.rect; s.base(1)
    # 傘3本(紺、赤、ビニール)
    s.line([94,150,91,124],'navy',0,3); s.line([93,150,90,125],'navy',1,1); s.line([95,150,92,126],'navy',-1,1); R(91,138,3,2,'paper',0); s.line([91,124,89,122,88,125],'wood',1,1)
    s.line([99,150,101,120],'rust',0,3); s.line([98,150,100,121],'rust',1,1); R(99,134,3,2,'cream',0); s.line([101,120,103,118,104,121],'wood',1,1)
    s.line([104,150,105,128],'tee',0,2); s.line([104,150,104,129],'tee',1,1); s.line([105,128,106,125,107,126],'paper',1,1)
    # 筒
    R(90,148,16,26,'metal',0); R(90,148,3,26,'metal',-1); R(99,148,3,26,'metal',1); R(105,148,1,26,'metal',-1)
    R(90,148,16,1,'metal',1); R(91,149,14,1,'black',0)
    s.put(RM(90,148,106,150)&(s.m==START['black'])&False,'black')
    for y in (154,160,166):
        for x in (93,97,102): R(x,y,2,2,'metal',-2)
    R(90,171,16,1,'metal',-1); R(89,173,18,1,'metal',0); R(89,173,3,1,'metal',-1)
    R(90,148,1,25,'navy',3,True)                                                                                 # 入口のガラスの青を拾う
    s.free()
    s.rect(108,176,5,1,'floor',1); s.rect(86,177,3,1,'floor',1)                                                  # しずく

# ── レコードの箱(3台) ────────────────────────────────
ART=[('must','navy'),('teal','cream'),('paper','rust'),('rust','cream'),('navy','paper'),('cream','teal'),('olive','cream'),('burg','must'),('denim','paper'),('sand','rust'),
     ('stock','must'),('paper','navy'),('brick','cream'),('teal','paper'),('ash','burg')]
def _sleeve(s,x,y,w,h,m,c,k,b=0):
    """ジャケット1枚: 上のふち=光、右のふち=影、絵柄はひとつ(丸・帯・山・枠・斜め)"""
    R=s.rect; R(x,y,w,h,m,b); R(x,y,w,1,m,b+1); R(x+w-1,y+1,1,h-1,m,b-1)
    if k==0: s.poly((x+2,y+3,x+7,y+8),c,b,ell=True); px(s,x+3,y+4,c,b+1)
    elif k==1: R(x+1,y+3,w-3,2,c,b); R(x+1,y+7,w-3,2,c,b-1)
    elif k==2: s.poly([(x+1,y+10),(x+4,y+4),(x+8,y+10)],c,b); R(x+6,y+2,2,2,c,b+1)
    elif k==3: R(x+2,y+3,6,6,c,b); R(x+3,y+4,4,4,m,b-1)
    else: s.poly([(x+1,y+2),(x+8,y+2),(x+1,y+10)],c,b)
def p_bins(s):
    R=s.rect; r=np.random.RandomState(31); n=0
    for j in range(3):
        x=344+j*62
        # 奥の列(暗い)と仕切りの札
        s.base(1)
        for q in range(5):
            m=MUTE[r.randint(len(MUTE))]; w=min(10,x+56-(x+7+q*11)); y=120+(q*2)%3; R(x+7+q*11,y,w,138-y,m,0); R(x+7+q*11,y,w,1,m,1)
        tx=x+(18,30,8)[j]; s.base(2); R(tx,119,9,5,'cream',-1); R(tx,119,9,1,'cream',0); R(tx+2,121,5,1,('rust','teal','navy')[j],0)
        # 手前の列
        s.base(2 if j<2 else 2)
        for q in range(5):
            m,c=ART[n%len(ART)]; n+=1; yy=124+q%2; _sleeve(s,x+3+q*11,yy,10,138-yy,m,c,(q+j*2)%5, 0)
            if (q+j)%3==0: R(x+3+q*11+7,yy+1,2,2,'lamp',1,True)                                                 # 値札
            if (q+j)%4==1: R(x+5+q*11,yy-1,6,1,'black',1,True)                                                  # のぞいた盤
        # 箱: 上のわく、かどの柱、横板3枚、札入れ、脚
        s.base(2)
        R(x,138,58,40,'wood',0); R(x,138,58,1,'wood',1); R(x,139,58,2,'wood',0); R(x,141,58,1,'wood',-1)
        for y0 in (152,164): R(x+3,y0,52,1,'wood',-2)
        R(x+3,165,52,11,'wood',-1)
        R(x,141,3,37,'wood',0); R(x,141,1,37,'wood',1); R(x+2,141,1,37,'wood',-1); R(x+55,141,3,37,'wood',-1); R(x+55,141,1,37,'wood',0)
        for y0 in (146,158,170):
            px(s,x+5,y0,'wood',-2); px(s,x+52,y0,'wood',-2)
        for a,b_,w in ((x+8+j*5,144,5),(x+38-j*4,148,4),(x+12+j*9,168,6),(x+34,172,4),(x+44-j*6,160,5)): R(a,b_,w,1,'wood',-1 if b_<164 else -2)   # 木目
        R(x+16,149,26,9,'brass',-1); R(x+16,149,26,1,'brass',0); R(x+17,150,24,7,'cream',0); R(x+17,150,24,1,'cream',1); R(x+41,150,1,8,'brass',-2)
        R(x+20,152,(12,9,14)[j],1,'stock',0); R(x+20,154,(7,13,9)[j],1,'stock',0); R(x+36,152,3,3,('rust','teal','must')[j],0)
        R(x,176,58,2,'wood',-2); R(x+2,177,5,1,'black',0,True); R(x+51,177,5,1,'black',0,True)
    s.free()

# ── 壁の飾り棚(8枚)と掲示板 ─────────────────────────
def p_display(s):
    R=s.rect
    for x,y in SLOTS:
        R(x-1,y-1,32,33,'black',1,True); R(x-1,y-1,32,1,'dark',3,True); R(x,y,30,30,'dark',2,True); R(x+30,y,1,32,'black',0,True)
    s.base(2)
    for y in (76,116):
        R(360,y,156,2,'wood',0); R(360,y,156,1,'wood',1); R(360,y,1,2,'wood',1); R(515,y,1,2,'wood',-1)
        for x in (364,438,511): s.poly([(x,y+2),(x+3,y+2),(x,y+6)],'wood',-1)                                   # 受け金
        for i,(x,_) in enumerate(SLOTS[:4]): R(x+11+(i*3)%5,y,6,2,'cream',0); R(x+12+(i*3)%5,y,3,1,'stock',0)  # 値札
    s.free()
def p_board(s):
    R=s.rect; s.base(2)
    R(522,56,33,43,'wood2',0); R(522,56,33,1,'wood2',1); R(522,57,1,42,'wood2',1); R(554,57,1,42,'wood2',-1); R(522,98,33,1,'wood2',-1)
    s.base(1); R(523,57,31,41,'knit',0); R(523,57,31,1,'knit',-1); R(523,57,1,41,'knit',-1)
    s.base(2)
    def note(x,y,w,h,m,b=0): R(x+1,y+1,w,h,'knit',-2); R(x,y,w,h,m,b); R(x,y,w,1,m,b+1); px(s,x+w//2,y,'rust',1)
    note(525,59,9,12,'cream'); R(527,62,5,1,'stock',0); R(527,64,4,1,'stock',0); R(527,67,5,2,'rust',0)
    note(536,60,10,14,'teal',-1); s.poly((538,63,544,69),'cream',0,ell=True); R(538,71,6,1,'cream',-1)
    note(548,59,5,7,'must',-1)
    note(526,74,11,8,'paper',-1); R(528,76,7,1,'stock',0); R(528,78,5,1,'stock',0)
    note(540,77,8,5,'rust',0); R(542,79,4,1,'cream',0)
    note(544,85,9,10,'navy',0); s.poly((547,87,551,91),'cream',0,ell=True); R(545,92,7,1,'denim',0)
    note(525,85,8,10,'cream',-1); R(527,87,4,4,'burg',0); px(s,532,94,'cream',-2)
    R(535,90,7,6,'sand',0); R(535,90,7,1,'sand',1); px(s,538,90,'brass',1)
    s.free()

# ── 奥の棚 ───────────────────────────────────────────
def _spines(s,r,x0,x1,yb,h,tabs=True,pal=None):
    """レコードの背: 2ドットずつ。同じ色が何枚かつづく。ところどころ仕切りの札"""
    x=x0; m='knit'; b=0; dy=0
    while x<x1:
        if r.rand()<.45: P_=pal or MUTE; m=P_[r.randint(len(P_))]; b=(0,0,-1)[r.randint(3)]; dy=int(r.choice([0,0,1,2]))
        w=min(2,x1-x); s.rect(x,yb-h+dy,w,h-dy,m,b); s.rect(x+w-1,yb-h+dy,1,h-dy,m,b-1)
        if tabs and r.rand()<.07 and x+3<x1: s.rect(x,yb-h-2,3,3,'cream',1)
        x+=w
def _boxes(s,r,x0,x1,yb,h):
    x=x0
    while x<x1:
        w=min(int(r.choice([4,5,6,7])),x1-x); m=MUTE[r.randint(len(MUTE))]; hh=h-int(r.choice([0,1,3])); s.rect(x,yb-hh,w,hh,m,0); s.rect(x,yb-hh,1,hh,m,1); s.rect(x+w-1,yb-hh,1,hh,m,-1)
        if w>=5: s.rect(x+1,yb-hh+4,w-2,5,('cream','paper','sand')[r.randint(3)],0); s.rect(x+2,yb-hh+6,w-4,1,'stock',0)
        x+=w
def p_shelf(s):
    R=s.rect; r=np.random.RandomState(12)
    # 上にのせた物
    s.base(1); R(572,15,20,12,'sand',0); R(572,15,20,1,'sand',1); R(580,15,4,12,'cream',-1); R(591,16,1,11,'sand',-1); R(574,20,5,3,'paper',0)
    for i,m in enumerate(('navy','cream','rust','paper','teal','knit')): R(700+(i%2),25-i*2,24-(i%3)*2,2,m,0 if i%2 else -1)
    R(676,19,10,8,'wood2',1); R(678,21,6,4,'black',1); R(676,19,10,1,'wood2',2)
    # わく
    s.base(2); R(563,27,173,95,'wood',0); s.base(1); R(566,30,166,90,'dark',0)
    cells=[(566,620),(622,676),(678,732)]
    for ri,yy in enumerate((30,60,90)):
        yb=yy+27
        for ci,(a,b_) in enumerate(cells):
            s.base(1); k=ri*3+ci
            if k in (0,5,6,7): _spines(s,r,a+1,b_-1,yb,23)
            elif k==8: _spines(s,r,a+1,a+16,yb,23); s.base(2); _spines(s,r,a+16,b_-1,yb,23,False,['sand','cream','knit','paper','ash','sand','must'])   # 猫のうしろは明るい背(黒猫が沈まないように)
            elif k==1:
                _spines(s,r,a+1,a+30,yb,23); s.poly([(a+31,yb),(a+36,yb),(a+42,yb-22),(a+38,yb-22)],'burg',0); s.line([a+31,yb-1,a+38,yb-22],'burg',1); s.poly([(a+37,yb),(a+41,yb),(a+46,yb-21),(a+43,yb-22)],'navy',-1); _spines(s,r,a+47,b_-1,yb,22,False)
            elif k==2: _boxes(s,r,a+1,a+30,yb,22); R(a+33,yb-12,14,12,'wood2',1); R(a+33,yb-12,14,1,'wood2',2); R(a+35,yb-9,10,7,'stock',1); s.poly((a+37,yb-9,a+43,yb-3),'black',1,ell=True); px(s,a+39,yb-7,'metal',1); R(a+48,yb-18,4,18,'teal',0); R(a+48,yb-18,1,18,'teal',1)   # 小さなラジオとびん
            elif k==3:
                _spines(s,r,a+1,a+22,yb,23); R(a+24,yb-24,25,24,'navy',0); R(a+24,yb-24,25,1,'navy',1); R(a+48,yb-23,1,23,'navy',-1); s.poly((a+29,yb-20,a+43,yb-6),'must',0,ell=True); s.poly((a+33,yb-16,a+39,yb-10),'navy',0,ell=True); R(a+26,yb-4,12,1,'cream',0)   # 表を見せた1枚
                for i,m in enumerate(('paper','rust','cream')): R(a+50,yb-2-i*2,4,2,m,0)
            elif k==4:
                _spines(s,r,a+1,a+18,yb,23); R(a+19,yb-23,1,23,'black',0); _spines(s,r,a+26,b_-1,yb,23); s.poly([(a+20,yb),(a+24,yb),(a+26,yb-20),(a+23,yb-21)],'cream',0)
        # 棚板と仕切り
        s.base(2); R(563,yy+27,173,3,'wood',0); R(563,yy+27,173,1,'wood',1); R(563,yy+29,173,1,'wood',-1)
    for a in (620,676): R(a,30,2,90,'wood',0); R(a,30,1,90,'wood',1); R(a+1,30,1,90,'wood',-1)
    R(563,27,173,3,'wood',0); R(563,27,173,1,'wood',1); R(563,29,173,1,'wood',-1)
    R(563,28,3,94,'wood',0); R(563,28,1,94,'wood',1); R(565,30,1,90,'wood',-1); R(732,28,4,94,'wood',0); R(732,30,1,90,'wood',1); R(735,28,1,94,'wood',-1)
    R(563,120,173,2,'wood',-1)
    s.free()
    # 光: ペンダントの形で1段明るい。板の下は影
    cont=RM(566,30,732,120)
    lit=(s.L>=2.25)&RM(563,27,736,122); s.f[lit]+=1
    for yy in (30,60,90):
        for a,b_ in cells: s.f[PM([(a,yy),(b_,yy),(b_,yy+2),(a+4,yy+4),(a,yy+4)])&cont&(s.m!=START['wood'])]-=1

# ── レジ台と、のっている物 ───────────────────────────
def p_counter(s):
    R=s.rect; s.base(2)
    R(556,134,190,46,'wood',0)
    for i in range(6):
        x=562+30*i; R(x,140,26,32,'wood',-1); R(x,140,26,1,'wood',-2); R(x,140,1,32,'wood',-2); R(x+25,141,1,31,'wood',0); R(x+1,171,25,1,'wood',0)
        R(x+4,144,18,24,'wood',-1); R(x+4,144,18,1,'wood',0); R(x+4,144,1,24,'wood',0); R(x+21,145,1,23,'wood',-2); R(x+5,167,17,1,'wood',-2)
    R(556,134,190,2,'wood',-2); R(556,174,190,6,'wood',-2); R(556,174,190,1,'wood',-1)                          # 天板のかげ、けこみ
    for x,w in ((580,7),(640,4),(668,9),(712,5)): R(x,177,w,1,'wood',-1)
    R(556,136,1,38,'wood',1); R(745,136,1,38,'wood',-1)
    # 天板
    R(552,130,198,5,'wood',0); R(552,130,198,2,'wood',1); R(552,134,198,1,'wood',-1); R(552,130,1,5,'wood',1); R(749,131,1,4,'wood',-1)
    # 正面に貼った紙とシール
    R(598,147,8,10,'paper',-1); R(598,147,8,1,'paper',0); R(600,150,4,1,'stock',0); R(600,152,3,1,'stock',0); R(606,150,7,9,'cream',-1); R(606,150,7,1,'cream',0); R(608,153,3,3,'rust',-1)
    R(716,148,6,5,'must',-1); R(716,148,6,1,'must',0); R(723,151,6,4,'teal',-1); R(718,156,7,3,'paper',-1); R(719,157,4,1,'stock',0)
    s.free()
    front=RM(591,136,679,174)&~np.isin(s.m,[START[n] for n in ('paper','cream','must','teal','burg','rust','stock')]); s.f[front]+=1
    for i in range(6):                                                                                           # 鏡板: 灯りのがわの下の角が1段明るい(斜めの切り口)
        x=562+30*i; q=[(x+13,167),(x+21,167),(x+21,157)] if x+13<642 else [(x+5,157),(x+5,167),(x+13,167)]; s.f[PM(q)&RM(x+5,145,x+21,167)&(s.m==START['wood'])]+=1
    s.f[RM(590,130,694,132)]+=1                                                                                  # 灯りの真下の天板
def p_register(s):
    R=s.rect; s.base(2)
    R(589,100,3,4,'paper',1); R(589,100,1,4,'paper',0); px(s,591,100,'paper',-1)                                    # レシート
    s.poly([(566,112),(596,112),(592,102),(570,102)],'rust',0); R(570,102,23,1,'rust',1); s.line([570,102,566,112],'rust',1); s.line([592,103,596,112],'rust',-1)
    R(572,103,18,8,'black',1,True); R(573,104,16,6,'teal',2,True); R(573,104,16,1,'teal',1,True)
    for x in (576,580,585): R(x,106,2,3,'teal',4,True)
    R(566,112,30,18,'rust',0); R(566,112,30,1,'rust',-1); R(566,113,1,17,'rust',1); R(595,113,1,17,'rust',-1)
    for y in (114,116,118):
        for x in range(570,592,4): R(x,y,2,1,'cream',0 if y<118 else -1)
    R(593,114,2,1,'cream',1)
    R(566,121,30,1,'rust',1); R(566,122,30,8,'rust',0); R(567,124,28,1,'rust',-1); R(566,129,30,1,'rust',-1); R(566,122,1,8,'rust',1); R(595,122,1,8,'rust',-1)
    R(577,126,8,2,'brass',0); R(577,126,8,1,'brass',1)
    s.line([596,116,598,113],'brass',0); px(s,598,112,'black',1)                                                 # ハンドル
    # ペン立て
    R(601,124,5,6,'metal',-1); R(601,124,5,1,'metal',0); R(601,124,1,6,'metal',0); R(602,120,1,4,'rust',0); R(604,121,1,3,'paper',0); px(s,603,122,'navy',0)
    s.free()
def p_deck(s):
    R=s.rect; s.base(3)
    R(612,121,62,9,'wood',-1); R(612,121,62,1,'wood',0); R(612,129,62,1,'wood',-2); R(612,122,1,7,'wood',0); R(673,122,1,8,'wood',-2)
    s.poly([(612,121),(673,121),(670,116),(615,116)],'wood',0); R(615,116,56,1,'wood',1)
    R(616,124,2,2,'brass',0); px(s,616,124,'brass',1); R(621,125,3,2,'black',1,True); R(626,125,3,2,'black',1,True); R(662,125,8,1,'black',1,True); R(665,124,2,3,'metal',0)
    R(632,125,1,1,'rust',3,True)
    # 盤をのせる皿: 金属のふち、ゴムのマット、まんなかの軸
    s.base(2); s.poly((618,115,662,126),'metal',0,ell=True)
    for x in range(624,658,6): R(x,125-(1 if abs(x-640)>12 else 0),2,1,'metal',1)
    s.poly((619,114,661,124),'black',-1,ell=True)
    e=np.hypot((X-640)/21.,(Y-119)/5.); s.put((e<.86)&(e>.62)&(Y<119)&(X<648),'black',0); s.put((e<.42)&(e>.3),'black',0); s.put(e<.14,'metal',0); px(s,640,119,'metal',2)
    # アームの台、おもり、受け
    R(666,115,5,5,'metal',0); R(666,115,5,1,'metal',1); R(670,116,1,4,'metal',-1); R(671,116,3,3,'metal',-1); R(671,116,3,1,'metal',0); R(663,114,1,3,'metal',0)
    R(614,130,6,2,'black',0,True); R(666,130,6,2,'black',0,True)
    # ヘッドホン(天板の上)
    R(677,127,4,3,'black',2,True); R(684,127,4,3,'black',2,True); R(677,127,4,1,'black',3,True); R(684,127,4,1,'black',3,True); s.line([679,126,680,123,685,123,686,126],'black',2,1,True)
    s.free()
def p_amp(s):
    R=s.rect; s.base(2)
    R(690,112,48,18,'metal',0); R(690,112,48,1,'metal',1); R(690,113,1,17,'metal',1); R(737,113,1,17,'metal',-1); R(690,129,48,1,'metal',-1)
    for x in (700,712,724): R(x,112,6,1,'metal',2)
    for vx in (694,714):
        R(vx-1,115,19,11,'black',1,True); R(vx,116,17,9,'vu',1,True); R(vx+2,119,13,6,'vu',2,True); R(vx+5,121,7,4,'vu',3,True)
        for k in (3,6,9): R(vx+k,118,1,1,'black',1,True)
        R(vx+12,118,3,1,'rust',3,True)
    R(733,116,3,3,'brass',0); px(s,733,116,'brass',1); px(s,735,118,'brass',-1); R(733,122,3,3,'brass',0); px(s,733,122,'brass',1); px(s,735,124,'brass',-1)
    R(694,127,3,1,'black',1,True); R(700,127,3,1,'black',1,True); R(706,127,2,1,'lamp',2,True); R(716,127,8,1,'metal',-1)
    s.free()

# ── 右: スピーカー、ソファ、ポスター、スタンド、植木 ─
def p_speaker(s,x):
    R=s.rect; s.base(2)
    R(x,84,36,92,'wood',0); R(x,84,36,1,'wood',1); R(x,85,1,91,'wood',-1); R(x+35,85,1,91,'wood',1); R(x+1,85,34,1,'wood',0)
    R(x+2,86,32,1,'wood',-1); R(x+2,86,1,84,'wood',-1); R(x+33,87,1,83,'wood',-1); R(x,174,36,2,'wood',-2); R(x+2,170,32,1,'wood',1)
    R(x+3,87,30,83,'dark',0); R(x+3,87,30,3,'dark',-1); R(x+3,87,2,83,'dark',-1)
    for cy,r0 in ((134,12),(104,8)):
        d=np.hypot(X-(x+18),Y-cy); u=(X-(x+18))-(Y-cy)                                                          # u>0 = 右上(光のくる側)
        s.put(d<=r0+.3,'metal',-1); s.put((d<=r0+.3)&(d>r0-1.2)&(u>r0*.5),'metal',0)
        s.put(d<=r0-1,'black',0); s.put(d<=r0-3,'black',-1); s.put((d<=r0-3)&(d>r0*.35)&(u<-r0*.45),'black',0)  # へこんだコーン: 光は左下の内がわに当たる
        s.put(d<=r0*.3,'metal',-1); s.put((d<=r0*.3)&(u>0),'metal',0)
    for dx,dy in ((6,122),(29,122),(6,145),(29,145)): px(s,x+dx,dy,'metal',0)
    R(x+12,154,12,2,'brass',0); R(x+12,154,5,1,'brass',1)
    R(x+11,160,14,5,'black',1,True); R(x+11,164,14,1,'black',2,True); R(x+11,160,1,5,'black',2,True)
    s.free()
def p_sofa(s):
    R=s.rect; s.base(2); m='scarf'
    # 脚
    for x in (812,888): R(x,166,4,8,'wood',-1); R(x,166,1,8,'wood',0); R(x,173,4,1,'wood',-2)
    R(816,166,72,3,'black',1,True)
    # 背
    s.poly([(814,120),(889,120),(891,122),(891,144),(812,144),(812,122)],m,0)
    for a,b_ in ((813,851),(853,891)):
        R(a+1,120,b_-a-2,1,m,1); k=RM(a,121,b_,144)&~EM((a-4,108,b_+8,141)); s.put(k,m,-1); R(a,121,2,23,m,-1); R(a+3,123,b_-a-12,1,m,1) if a>850 else None
    R(852,121,1,23,m,-2); R(851,124,1,18,m,-1)
    # 座
    R(818,144,68,12,m,0); R(818,144,68,3,m,1); R(818,144,68,1,m,-1); R(818,154,68,2,m,-1); R(852,144,1,12,m,-2); R(851,146,1,9,m,-1); R(818,145,7,2,m,0)
    for x,w in ((830,9),(864,12)): R(x,150,w,1,m,-1)                                                           # 座のしわ
    R(818,156,68,10,m,-1); R(818,156,68,1,m,-2); R(818,165,68,1,m,-2)
    # ひじ掛け(丸い)
    for x in (808,886):
        s.poly([(x+1,132),(x+8,132),(x+9,134),(x+9,166),(x,166),(x,134)],m,0); R(x+1,132,8,1,m,1); R(x+1,133,8,1,m,1 if x>850 else 0); R(x,160,10,6,m,-1)
        R(x+9 if x<850 else x,135,1,31,m,-1)
    R(895,134,1,26,m,1)
    # クッション
    s.poly([(820,132),(832,129),(836,142),(824,146)],'knit',0); s.line([820,132,832,129],'knit',1); s.poly([(824,146),(836,142),(835,139),(823,143)],'knit',-1); s.line([823,136,833,133],'cream',-1); s.line([824,139,834,136],'cream',-1)
    s.free()
def p_poster(s):
    R=s.rect; s.base(2)
    R(828,30,48,70,'wood',0); R(828,30,48,1,'wood',1); R(875,31,1,69,'wood',1); R(828,31,1,69,'wood',-1); R(828,99,48,1,'wood',-1); R(829,31,46,1,'wood',-1); R(829,31,1,68,'wood',-1)
    R(830,32,44,66,'cream',0)
    s.poly((838,40,866,68),'rust',0,ell=True); R(838,58,29,1,'cream',0); R(838,62,29,1,'cream',0); R(838,65,29,1,'cream',0)
    s.poly([(830,98),(830,80),(846,66),(858,78),(874,62),(874,98)],'navy',0); s.poly([(846,66),(852,72),(849,76),(846,73),(842,76)],'paper',0); s.poly([(874,62),(874,70),(870,72),(868,68)],'paper',0)
    s.poly([(846,66),(858,78),(858,98),(846,98)],'navy',-1)
    s.poly([(830,98),(830,90),(850,82),(874,92),(874,98)],'teal',0); s.poly([(830,98),(830,94),(848,88),(866,98)],'teal',-1)
    R(836,36,22,2,'stock',0); R(836,40,12,1,'stock',0); R(834,95,10,1,'cream',0); R(848,95,6,1,'cream',0)
    s.free()
    k=RM(830,32,874,98); s.f[k]+=1; s.f[k&PM([(830,98),(830,58),(858,98)])]-=1; s.f[k&(Y<34)]-=1            # スタンドに近い右上が明るく、左下は1段沈む
def p_lamp(s):
    R=s.rect; s.base(2)
    R(945,73,2,103,'brass',0); R(945,73,1,40,'brass',1); R(946,112,1,64,'brass',-1); R(944,104,4,2,'brass',1); R(944,142,4,2,'brass',0)
    R(940,175,12,1,'brass',1); R(938,176,16,1,'brass',0); R(939,177,14,1,'brass',-1)
    s.line([954,177,959,175],'black',-1)
    R(945,48,2,4,'brass',1); R(952,73,1,8,'brass',0); px(s,952,81,'brass',1)
    s.free()
    s.poly([(930,72),(958,72),(952,52),(936,52)],'lamp',2,True)
    s.poly([(930,72),(934,72),(938,52),(936,52)],'lamp',1,True); s.poly([(955,72),(958,72),(952,52),(951,52)],'lamp',1,True)
    s.poly((938,56,952,72),'lamp',3,True,ell=True); R(936,52,17,1,'lamp',1,True); R(936,53,17,1,'lamp',2,True)
    for x in (938,942,950,954): s.line([x,71,945+(x-945)*.55,54],'lamp',1 if abs(x-945)>6 else 2,1,True)       # ひだ
    R(930,71,29,2,'lamp',4,True); R(930,72,29,1,'lamp',3,True)
def p_neon(s):
    s.rect(354,11,1,8,'black',1,True)
    s.poly((342,18,366,42),'dark',1,True,ell=True)
    d=np.hypot(X-354,Y-30); s.put((d<12.6)&(d>11.9)&((X-354)+(Y-30)<0),'dark',3,True)
    s.put((d<10.2)&(d>9.2),'neon',0,True)
    for r,m in ((11,'neon'),(4,'teal')): s.put(np.abs(d-r)<.7,m,3.2,True)
def p_clock(s):
    s.base(2); d=np.hypot(X-542.5,Y-34.5); u=(X-542.5)+(Y-34.5)
    s.poly((534,26,552,44),'brass',0,ell=True); s.put((d<=9.6)&(d>7)&(u<-5),'brass',1); s.put((d<=9.6)&(d>7)&(u>6),'brass',-1)
    s.poly((536,28,550,42),'cream',1,ell=True); s.put((d<=7.4)&(d>5)&(u<-3.5),'cream',0)
    for x,y in ((543,29),(548,35),(543,40),(537,35)): px(s,x,y,'stock',0)
    s.line([543,35,543,31],'black',0); s.line([543,35,546,37],'black',0); px(s,543,35,'rust',0)
    s.free()
def p_plant(s):
    s.base(2)
    for a in (0,10,1,9,2,8,3,7,4,6,5):
        t=-1.57+(a-5)*.27; L=26+(a*7)%15; x1=753+np.cos(t)*L; y1=FL-12+np.sin(t)*L; b=(-1,0,0)[a%3]; nx,ny=-np.sin(t),np.cos(t)
        mx,my=(753+x1)/2,(FL-10+y1)/2
        s.poly([(752,FL-10),(mx-nx*3.5,my-ny*3.5),(x1,y1),(mx+nx*3.5,my+ny*3.5),(755,FL-10)],'plant',b)
        s.poly([(753,FL-10),(mx,my),(x1,y1),(mx+nx*3.5,my+ny*3.5),(755,FL-10)] if a<=5 else [(753,FL-10),(mx,my),(x1,y1),(mx-nx*3.5,my-ny*3.5),(752,FL-10)],'plant',b-1)
        if b==0: s.line([753,FL-12,(mx+x1)/2,(my+y1)/2],'plant',1)
    R=s.rect
    s.poly([(744,FL+6),(762,FL+6),(764,FL-7),(742,FL-7)],'rust',0); s.poly([(744,FL+6),(749,FL+6),(747,FL-7),(742,FL-7)],'rust',-1); R(760,FL-7,2,12,'rust',1)
    R(741,FL-10,24,3,'rust',0); R(741,FL-10,24,1,'rust',1); R(741,FL-8,24,1,'rust',-1); R(741,FL-10,5,3,'rust',-1); R(743,FL-11,20,1,'stock',0)
    R(741,FL+5,24,2,'rust',-1); R(747,FL+5,14,1,'rust',0)
    s.free()

# ── 影(描きおえたあと) ───────────────────────────────
def form(s):
    D=s.D; wall=s.M('wall','wall2')&np.isnan(s.amb); fl=s.M('floor')&(Y>=FL)&np.isnan(s.amb)
    s.lo[wall]=0; s.lo[fl]=0
    W_=lambda k,dx,dy: D(sweep(k,dx,dy)&wall,-1)
    for i,(x,y) in enumerate(SLOTS): W_(RM(x-1,y-1,x+31,y+32),(-3,3)[i%2],3)                                    # ジャケットの影は灯りから外へ
    for y in (78,118): D(RM(360,y,516,y+2)&wall,-1)
    W_(EM((534,26,552,44)),3,2); W_(RM(522,56,555,99),3,2)
    W_(RM(828,30,876,100),-3,2); W_(RM(764,84,800,172),-4,2); W_(RM(900,84,936,172),-5,1); W_(RM(808,132,896,166)|RM(812,120,892,144),-4,0)
    D(RM(563,122,736,125)&wall,-1); W_(RM(563,27,736,122),0,0)
    D((RM(402,138,406,172)|RM(464,138,468,172)|RM(526,138,530,172)|RM(340,138,344,172))&wall,-1)
    D(RM(112,165,312,172)&wall,-1); W_(RM(90,148,106,172),-4,0); D(RM(548,135,556,172)&wall,-1); D(RM(746,135,752,172)&wall,-1)
    D(RM(86,34,89,172)&wall,-1); D(RM(326,30,329,132)&wall,0)
    # 床: 物の下の濃い影(灯りは手前の上なので、影は壁ぎわに短く)
    for x0,x1,y0,y1 in ((344,526,178,181),(556,746,180,183),(764,800,176,179),(900,936,176,179),(808,896,172,177),(112,314,172,179),(88,108,174,177),(936,956,178,180)): D(RM(x0,y0,x1,y1)&fl,-1)
    D(EM((736,176,770,184))&fl,-1); D(RM(0,FL,W,FL+1)&fl,-1)
    for x0,x1,y0,y1 in ((346,400,178,179),(408,462,178,179),(470,524,178,179),(560,742,180,181),(814,890,172,174)): D(RM(x0,y0,x1,y1)&fl,-1)
def post(s,m,pane,warm):
    """窓あかりが落ちる床は夜の青。ぬれた窓台と金物に細い光"""
    k=(s.m==START['floor'])&np.isnan(s.amb)&~s.fix&(pane>.36)&(warm<2.0)&(Y>=FL); m[k]=START['navy']+2                               # 主人公のデニムより暗い青にとどめる
    k2=(s.m==START['floor'])&np.isnan(s.amb)&~s.fix&(pane>.26)&(pane<=.36)&(warm<2.0)&(Y>=FL)&CK; m[k2]=START['navy']+2
    return m

def p_aircon(s):
    """窓の上の古いエアコンと、壁をおりる管"""
    R=s.rect; s.base(1)
    R(196,14,66,14,'ash',0); R(196,14,66,1,'ash',1); R(196,15,1,13,'ash',1); R(261,15,1,13,'ash',-1); R(197,17,64,1,'ash',-1)
    R(199,23,60,1,'black',1,True); R(199,25,60,2,'ash',-1); R(199,25,60,1,'ash',0); R(196,27,66,1,'ash',-1)
    R(250,19,6,2,'black',1,True); R(252,19,2,1,'plant',3,True); R(202,19,10,2,'ash',-1)
    R(262,19,70,2,'ash',0); R(262,20,70,1,'ash',-1); R(330,19,2,107,'ash',0); R(331,21,1,105,'ash',-1)
    for y in (48,88,120): R(329,y,4,2,'metal',0)
    R(280,18,2,4,'metal',0)
    s.free()
