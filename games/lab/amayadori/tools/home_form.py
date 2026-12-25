"""自宅の「形と光で面を割る」(案2)を、部品から描き直した部屋(案3)に重ねる。
s.f = 焼いたあとに足す段(整数)。部品の細部(つまみ、ちょうつがい、本の背)は材質をしぼって段だけ動かすので、つぶれない。
光源はふたつ: 机のスタンド(橙、LX,LY)と窓の街あかり(青)。消灯のときは窓(左)からの光で面を割る。"""
from shop import *
from home_depth import S2,_mask,shift,folds
LX,LY=248,129
CK=((X+Y)%2==0)                                          # 境目の細い網(市松)
def R(x0,y0,x1,y1): return (X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
def P(pts): return _mask(pts)
def E(box): return _mask(box,True)
def minf(a,r=2):
    o=a.copy()
    for d in range(1,r+1):
        o[:, d:]=np.minimum(o[:, d:],a[:, :-d]); o[:, :-d]=np.minimum(o[:, :-d],a[:, d:])
    a2=o.copy()
    for d in range(1,r+1):
        o[d:]=np.minimum(o[d:],a2[:-d]); o[:-d]=np.minimum(o[:-d],a2[d:])
    return o
def grow(k,r=1): return ~minf(~k,r)
SOFT=('wall2','floor','dark','burg','navy')
BIAS=.2                                                  # 網をやめたぶん沈まないよう、壁と床は少し持ち上げる
class S3(S2):
    def __init__(s):
        S2.__init__(s); s.f=np.zeros((H,W),int); s.lo=np.zeros((H,W),int)          # lo=影でもこれより下げない段
    def rect(s,x,y,w,h,m,b=0,fix=False): S2.rect(s,x,y,w,h,m,b,fix); s.f[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=0
    def poly(s,pts,m,b=0,fix=False,ell=False): S2.poly(s,pts,m,b,fix,ell); s.f[_mask(pts,ell)]=0
    def line(s,pts,m,b=0,w=1,fix=False):
        S2.line(s,pts,m,b,w,fix); im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); s.f[np.array(im)]=0
    def M(s,*names): return np.isin(s.m,[START[n] for n in names])&~s.fix
    def D(s,k,d,only=None):
        k=k&~s.fix
        if only: k=k&s.M(*only)
        s.f[k]+=d
    def bake(s,light):
        nf=~s.fix; soft=np.isin(s.m,[START[n] for n in SOFT])&nf; b=s.b+soft*BIAS
        lv=np.floor(b+np.where(nf,light,0))
        lo=np.floor(b+np.where(nf,np.where(Y>=FL,minf(light,1),minf(light,2)),0)); band=soft&(lo<lv)&CK; lv[band]=lo[band]     # 灯りの段の境目だけ細い市松(壁は2ドット、床は1ドット)
        f=np.where(nf,s.f,0); lv2=np.clip(lv+f,0,4); lv2=np.where(f<0,np.maximum(lv2,np.minimum(lv,s.lo)),lv2)
        return np.where(s.m>0,s.m+lv2.astype(int),0)

def wall_light(s,L,key):
    """壁の光。くっきりした輪1本にしない: 遠い壁(1) → 広くうすいまわりこみ(2) → かさの形の光(3) → かさの真下(4)。
    かさのふちが壁に引く線は、外へ行くほど下がる(かさの口の形)。"""
    dx=X-LX; dy=Y-LY; dd=np.hypot(dx,dy*1.1)
    ds=np.hypot(np.maximum(np.abs(X-250)-52,0)*.8,(Y-142)*1.2)                        # 机の上からのまわりこみ: 机の幅をもった丸い四角(輪にしない)
    broad=np.clip(1-ds/190.,0,1); Lw=.45+3.9*broad**3.3+key*.3                    # 段は3本(机から 16・38・70 ドットあたり)
    edge=LY-1+(np.hypot(dx,26)-26)*.42-dx*.03
    c=np.clip(1-dd/150.,0,1); Ls=1.6+2.6*c**1.1; cone=np.clip((Y-edge)/4.+.5,0,1)
    Lw=Lw+(np.maximum(Lw,Ls)-Lw)*cone
    Lw-=np.clip((30-Y)/30.,0,1)*.7
    Lw=np.where(R(227,158,271,FL),.7,Lw)                                              # 机の下は天板の影
    Lw-=.6*R(286,139,322,177)                                                         # ラジカセの正面は白く飛ばさない
    Lw=np.where((s.m==START['rust'])&R(232,110,264,129),2.2,Lw)                       # かさは自分の3面で見せる
    for x0,x1 in ((322,347),(347,372),(372,398)): Lw[129:178,x0:x1]=min(1.9,max(1.5,np.round(Lw[140,(x0+x1)//2]*2)/2))   # 流しの扉は1枚ずつ同じ明るさ。面の段は form が形で入れる
    return np.where(Y<FL,Lw,L)
def night_wall(s,L):
    """消灯: 壁は窓のまわりから段で暗くなる(窓ぎわ → 部屋のまんなか → 台所)"""
    g=np.clip(1-np.hypot(X-78,(Y-96)*1.15)/300.,0,1)**1.7; k=s.m==START['wall2']
    return np.where(k,.15+2.2*g-np.clip((30-Y)/30.,0,1)*.4,L)

def form(s,lamp=True,sleep=None):
    """物を描きおえたあとに、面の中を形に沿って割る"""
    D=s.D; M=s.M
    wall=M('wall2'); lit=1 if lamp else 0
    def sweep(k,dx,dy):
        n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
        for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
        return o
    s.lo[M('paper','cream')&R(322,84,396,122)]=1; s.lo[M('floor','burg')&(Y>=FL)]=1; s.lo[M('wall2')]=1 if lamp else 0;
    # ── 壁: 天井の近くは部屋のすみへ向かって深く沈む。物の影は形のまま壁に落ちる
    D((Y<36+9*((X-235)/235.)**2)&(X<321),-1,('wall2',))
    if lamp: D((X>=321)&(np.hypot(np.maximum(np.abs(X-250)-52,0)*.8,(Y-142)*1.2)<88)&(Y>40),+1,('wall2',))       # 台所の壁にも、うすいまわりこみのつづきがとどく
    spk=R(182,96,207,116); stk=R(146,104,181,116); shirt=M('ash')&R(250,30,286,70); cal=R(290,60,314,94)
    bl=M('denim','plant','paper')&R(8,128,142,160)
    if lamp:
        D(sweep(spk,-8,-4)&wall,-1); D(sweep(stk,-6,-2)&wall,-1)
        for x,y in ((148,44),(178,50)): D(sweep(R(x,y,x+24,y+24),-2,-2)&wall,-1)
        D(sweep(cal,2,-2)&wall,-1); D(sweep(shirt,1,-3)&wall,-1)
        D(sweep(bl,-7,-3)&wall&(Y>118),-1)
    else:                                                                             # 消灯: 影は窓と反対の右へ
        D(sweep(spk,7,2)&wall,-1); D(sweep(R(142,111,213,176),6,1)&wall,-1)
        for x,y in ((148,44),(178,50)): D(sweep(R(x,y,x+24,y+24),3,1)&wall,-1)
        D(sweep(cal,3,1)&wall,-1); D(sweep(shirt,4,1)&wall,-1); D(sweep(R(360,42,395,76),4,1)&wall,-1)
    # ── タイル: 流しの左下から光がまわる。上と右は沈む。1枚ずつの色の差(案3)はそのまま
    tile=R(322,84,396,122)
    if lamp:
        D(tile&~E((262,98,382,158)),-1,('paper','cream'))                             # 明るいのは左下の弧の中だけ(白く飛ばさない)
        D(sweep(E((371,106,387,120)),5,-3)&tile,-1,('paper','cream'))                 # やかんの影
        D(sweep(M('metal')&R(330,104,346,120),3,-1)&tile,-1,('paper','cream'))        # 蛇口の影(管の形のまま)
    else: D(tile&(X>340+(Y-84)*.8),-1,('paper','cream'))                              # 消灯: 柱の影がななめに落ちる
    # ── 流し台: ひさしの影、ラジカセの影、床ぎわ。鏡板・つまみ・引き出しは材質をしぼって残す
    D(R(322,129,396,132),-1,('cream',))
    if lamp:
        D(P([(322,133),(339,136),(334,174),(322,174)]),-1,('cream','tee','rust')); D(P([(339,134),(346,134),(346,150),(337,172),(335,172)]),1,('cream',))   # ラジカセの影と、そのわきをぬける光
        D(R(322,132,396,174)&(np.hypot(X-LX,(Y-LY)*1.7)>146)&(Y<174-(X-322)*.07),-1,('cream',))   # 遠い右下の角は、スタンドを中心にした弧で沈む
    else: D(P([(322,132),(396,132),(396,150),(322,166)]),-1,('cream',))               # 消灯: 上は天板のかげ、床ぎわに青い光がとどく
    D(P([(322,174),(396,174),(396,167),(322,171)]),-1,('cream',))
    # ── 冷蔵庫(2ドア): ほうろうのつや
    fr=R(398,116,424,176)&M('paper')
    D(fr&(X>=420-2*np.exp(-(Y-116)/2.5)-2*np.exp(-(173-Y)/2.5)),-1)                    # 右の角の丸み
    D(fr&P([(398,174),(424,174),(424,163),(398,169)]),-1)                              # 下の暗がり(斜めの切り口)
    D(fr&P([(404,138),(407,138),(407,165),(404,167)]),+1); D(fr&R(404,117,405,134),+1) # たての明るい帯(取っ手と貼り紙のあいだ)
    D(fr&R(404,123,406,135),-1); D(fr&R(404,141,405,157),0)                            # 取っ手のくぼみの落ち影(上の扉)
    k=R(399,172,421,174)&M('paper'); s.m[k]=START['stock']; s.b[k]+=1.6; s.f[k]=0      # 敷物の赤と床の照り返し
    D(P([(424,116),(430,111),(430,171),(424,176)]),-1,('paper',))                      # 側面は影
    for x,y in ((399,174),(400,175),(420,174),(421,175),(422,174)): s.m[y,x]=START['rust']; s.b[y,x]=.9   # 足もとの錆(案1から、控えめに)
    # ── 玄関のドア: 上は光のとどかない暗がり、左下は冷蔵庫と傘の影。部品(郵便受け・ノブ・けり板)は金属なので動かない
    dr=R(442,48,476,172)&M('wall')
    D(dr&P([(442,48),(476,48),(476,86),(442,100)]),-1)
    D(dr&P([(442,104),(464,172),(442,172)]),-1)
    # ── ラジカセ: 左の帯と右・下の暗がり(スピーカーの輪と部品はさける)
    rd=R(286,144,322,176)&M('metal')&(np.hypot(X-295,Y-166)>8)&(np.hypot(X-312,Y-166)>8)
    D(rd&R(287,145,289,174),+1); D(rd&R(319,145,322,176),-1); D(rd&P([(286,176),(322,176),(322,171),(286,174)]),-1)
    # ── 棚: 点灯=スタンドは右(右の側面が明るく、板の影は右上から)。消灯=窓は左(左上から)
    side=P([(208,116),(213,111),(213,172),(208,177)])&M('wood2')
    if lamp: D(side,2); D(side&(Y<125+(X-208)*.2),-1); D(R(205,119,208,176),1,('wood2',))
    for x0,x1 in ((145,174),(176,205)):
        for y0,y1 in ((119,145),(148,173)):
            q=[(x0,y0),(x1,y0),(x1,y1),(x1-4,y1),(x1-2,y0+3),(x0,y0+2)] if lamp else [(x0,y0),(x1,y0),(x1,y0+2),(x0+2,y0+3),(x0+4,y1),(x0,y1)]
            D(P(q),-1)
    if lamp: D(P([(145,150),(160,173),(145,173)]),-1)
    D(P([(204,98),(206,96),(206,114),(204,116)]),lit*2,('wood',))                      # スピーカーの右の面
    # ── 机: 天板のひさしが前板に落とす影。天板は、かさの真下だけがいちばん明るい
    D(R(218,153,280,158),-1,('wood',)); D(R(218,154,280,155),-1,('wood',))
    top=P([(218,153),(279,153),(283,149),(222,149)])&M('wood')&(Y<153)
    if lamp: D(top&~E((228,146,272,156)),-1); D(R(219,152,222,153)|R(231,152,234,153)|R(272,152,276,153),-1,('wood',))
    for x in (224,271): D(R(x,158,x+3,181),-1,('wood',))
    # ── 枕: 下に三日月の影(頭のへこみは案3のまま)
    pl=E((10,138,46,155))&M('paper'); D(pl&~shift(pl,-2,-4) if lamp else pl&~shift(pl,3,-4),-1)
    # ── 換気扇の箱: 下と左の面が光を拾う。壁には影
    D(P([(360,74),(392,74),(394,76),(362,76)]),lit,('cream',))
    if lamp:
        D(sweep(R(360,42,395,76),4,-3)&wall,-1); D(sweep(R(324,60,356,74),3,-2)&wall,-1); D(sweep(R(450,14,470,26),3,-2)&wall,-1)
        D(sweep(R(400,82,426,116),4,-2)&wall,-1)                                       # 冷蔵庫の上の物
    # ── 床に落ちる影(スタンドから放射)。y=195 までで止める
    fl=M('floor','burg','dark')&(Y>=FL)
    if lamp:
        Q=([(221,181),(277,181),(287,187),(211,187)],[(221,186),(228,186),(206,195),(197,195)],[(270,186),(277,186),(301,195),(292,195)],   # 机の天板と脚
           [(287,179),(322,179),(356,188),(306,188)],[(399,179),(430,179),(450,187),(412,187)],[(322,179),(399,179),(412,184),(330,184)],   # ラジカセ、冷蔵庫、流し台
           [(204,179),(210,179),(196,188),(186,188)],[(150,181),(176,181),(168,186),(138,186)],                                             # 立てかけた盤、雑誌
           [(142,179),(206,179),(196,183),(128,183)],[(10,181),(136,181),(124,185),(4,185)])                                                # 棚、ベッド
    else:
        Q=([(142,179),(210,179),(222,185),(154,185)],[(222,182),(278,182),(292,188),(236,188)],[(286,179),(322,179),(336,185),(300,185)],
           [(322,179),(430,179),(440,184),(332,184)],[(10,181),(136,181),(146,185),(20,185)])
    for q in Q: D(P(q)&fl,-1)
def last2(s): pass
def post(s,m,lamp):
    """焼いたあとに置く: 金属・ガラス・ほうろうの細い光、窓の青が拾うふち、流し台の影の色"""
    def px(x,y,w,h,mat,l,only=None):
        v=m[y:y+h,x:x+w]; k=v>0
        if only: k&=np.isin((v-1)//5*5+1,[START[n] for n in only])
        v[k]=START[mat]+l
    b=2 if lamp else 3
    for x,y,h in ((138,36,90),(142,117,58),(182,99,16),(2,131,46)): px(x,y,1,h,'navy',b+1,('wood2','wood'))      # 柱・棚・スピーカー・頭板の窓がわのふち
    px(20,117,84,1,'navy',b+1,('wood2',))                                                                          # 窓台の上は街あかりを拾う
    k=R(322,129,398,174)&(m==START['cream']+1); m[k]=START['knit']+2                                               # 流し台の影は、くすんだ紫ではなく茶に
    if lamp:
        px(405,141,1,9,'paper',3,('paper',)); px(405,153,1,3,'paper',3,('paper',))    # ほうろうのつや(切れ切れ)
        px(444,109,1,2,'brass',4,('brass',)); px(61,110,1,2,'metal',4,('metal',)); px(334,65,1,5,'teal',4,('teal',)); px(327,63,1,6,'dark',4,('dark',)); px(422,105,1,8,'teal',3,('teal',))
    else:
        px(404,138,1,30,'denim',3,('paper',)); px(287,145,1,12,'denim',3,('metal',)); px(323,133,1,38,'denim',2,('cream',))    # 消灯: 窓の青が家具の左のかどを拾う

# ── 布: 大きな山と谷を3段で
def curtain(s,x0,x1,yb,right=True):
    """right=光が右から。ひだ1本 = 谷(濃い1列) → 影 → 中間 → 光。上でつまんで下へ開く"""
    n=x1-x0; nf=max(2,int(round(n/8.))); r=np.random.RandomState(x0+3)
    top=np.linspace(x0,x1,nf+1); bot=top+np.r_[0,r.uniform(-3,3,nf-1),0]; t=np.clip((Y-34)/(yb-34.),0,1)**1.6
    u=np.zeros((H,W)); wd=np.ones((H,W))
    for i in range(nf):
        a=np.round(top[i]+(bot[i]-top[i])*t); b=np.round(top[i+1]+(bot[i+1]-top[i+1])*t); kk=(X>=a)&(X<b); u[kk]=((X-a+.5)/np.maximum(1,b-a))[kk]; wd[kk]=(b-a)[kk]
    if not right: u=1-u
    lv=np.where(u*wd<1.2,-2,np.where(u<.45,-1,np.where(u<.74,0,1)))
    hem=yb-2+np.where((u>.3)&(u<.85),2,0)
    k=R(x0,33,x1,yb+3)&(Y<hem); s.m[k]=START['knit']; s.fix[k]=False; s.b[k]=.9; s.f[k]=lv[k]
    s.f[k&(Y>=hem-1)]-=1                                                   # すその折り返し
    s.f[k&(Y==hem-5)&(lv>=0)]-=1                                           # すその縫い目(案3)
    s.rect(x0,33,n,2,'knit',1.5); s.rect(x0,35,n,1,'knit',-.2)             # 上の芯地
    for a in top[1:-1]: s.rect(int(a),35,1,4,'knit',-.6)                   # つまみひだ(案3)
    for x in range(x0+2,x1-1,5): s.rect(x,32,1,2,'metal',1.6)              # フック
def _cloth(s,k,z,base,right,t1):
    gy,gx=np.gradient(z); lum=(-gx*.9+gy*.5) if right else (gx*.7+gy*.8)
    s.b[k]=base; s.f[k]=np.where(lum>t1,1,np.where(lum<-t1,-1,0))[k]
def blanket2(s,sleep,right=True):
    k=(s.m==START['denim'])&(X<142)&(Y>126)&(Y<178)
    if sleep is None:
        Rg=[(52,142,62,166,8,3.0,.2),(80,137,90,168,9,3.4,.2),(112,138,124,168,8,3.0,.2),(66,148,74,168,4,-1.5,.2),(98,146,106,168,4,-1.5,.2),(40,166,136,171,5,1.4,0)]
    else:
        Rg=[(48,138,76,138,9,4.5,0),(76,138,104,145,8,4.2,0),(104,145,132,152,7,3.4,.2),(70,146,78,166,5,1.8,.4),(96,150,92,168,5,1.8,.4),(40,166,136,171,5,1.4,0)]
    _cloth(s,k,folds(Rg),1.3 if right else 1.2,right,.11)
    s.f[k&P([(38,160),(52,168),(70,165),(92,171),(108,166),(124,172),(136,168),(134,161),(120,165),(106,160),(92,165),(70,159),(52,162)])]=-1   # たれた下の影
    e=k&~shift(k,0,1); s.f[e]=1; s.b[e]=1.2
def jacket2(s,right=True):
    k=(s.m==START['plant'])&(X>=112)&(X<142)&(Y>=136)&(Y<178)
    _cloth(s,k,folds([(118,141,134,145,6,3,0),(134,145,137,172,5,2.6,.2),(122,150,126,172,4,-1.6,.2)]),.7 if right else .9,right,.11)
    e=k&~shift(k,0,1); s.f[e]=1
