"""自宅の立体と影の道具。光は人物と同じ左上の手前から: 上の面=明るい、正面=中間、右の側面=暗い。影は右と下へ落ちる。"""
from shop import *
HW=480; VP=(248,84)                                    # 消失点(敷物の台形と合わせた)
def _sh(s,x,y,w,h,d): s.b[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]-=d
def _mask(pts,ell=False):
    im=Image.new('1',(W,H)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if ell else d.polygon(pts,fill=1)); return np.array(im)
def shp(s,pts,d): s.b[_mask(pts)]-=d                    # 多角形の影
def ball(s,box,amt=.9):
    """丸い物: 左上を明るく、右下を暗く(地の明るさだけ動かす)"""
    x0,y0,x1,y1=box; k=_mask(box,True); cx,cy=(x0+x1)/2.,(y0+y1)/2.; g=-((X-cx)/max(1,(x1-x0)/2.)*.6+(Y-cy)/max(1,(y1-y0)/2.)*.6)*amt; s.b[k]+=g[k]
def faces(s,x,y,w,h,m,top,side,d=3,dy=None):
    """箱の上の面(明るい)と右の側面(暗い)を、斜めに d ドットぶん見せる。正面は元の絵のまま"""
    dy=d if dy is None else dy
    s.poly([(x,y),(x+w-1,y),(x+w-1+d,y-dy),(x+d,y-dy)],m,top); s.poly([(x+w,y),(x+w+d-1,y-dy+1),(x+w+d-1,y+h-dy),(x+w,y+h-1)],m,side)
PIL_=[(138,4),(316,5)]                          # 柱(左端, 幅)
def back(s):
    # 天井板: 消失点へ集まる線
    for x0 in range(-250,760,52):
        x1=x0+(VP[0]-x0)*9/84.; s.line([x0,0,x1,8],'dark',1.9)
    s.rect(0,8,W,1,'dark',-.3)
    # 台所と玄関は一段奥。上に垂れ壁と梁
    s.rect(321,31,159,FL-31,'wall2',-.15)
    for i in range(10): _sh(s,321,31+i,159,1,.5*(1-i/10.))
    for i in range(7): _sh(s,321+i,31,1,FL-31,.5*(1-i/7.))
    for x,w in PIL_:
        s.rect(x,11,w,FL-11,'wood2',.85); s.rect(x,11,1,FL-11,'wood2',1.9); s.rect(x+w-1,11,1,FL-11,'wood2',-.25)
def back2(s):
    """長押の下の影と、壁に落ちる物の影(物を描く前に壁へ)"""
    _sh(s,0,31,W,1,.45); _sh(s,0,32,W,1,.2)
    for x,w in PIL_[:1]: _sh(s,x+w,32,2,FL-37,.5); _sh(s,x+w+2,32,2,FL-37,.2)
    _sh(s,22,122,112,2,.5); _sh(s,106,124,33,3,.4); _sh(s,14,126,18,2,.4)     # 窓台の下、カーテンの右と下
    for x,y in ((148,44),(178,50)): _sh(s,x+2,y+24,24,2,.5); _sh(s,x+24,y+2,2,22,.5)                       # 貼った2枚
    _sh(s,314,63,2,33,.5); _sh(s,292,94,24,2,.5)                                                         # カレンダー
    _sh(s,213,124,1,50,.55); _sh(s,206,102,3,12,.45); _sh(s,8,132,3,20,.35)                              # 棚、スピーカー、ベッドの頭板
    _sh(s,247,24,3,8,.3); _sh(s,222,31,26,2,.3)                                                           # 天井の灯りの笠
def joint(s,x,yy,hh):
    x1=x+(x-VP[0])*hh/float(yy-VP[1]); s.line([x,yy,x1,yy+hh-1],'floor',-.4)
def floor2(s):
    _sh(s,0,FL,434,1,.55); _sh(s,0,FL+1,434,1,.25)                                                       # 壁と床の境
    s.rect(0,FL-1,W,1,'wood2',-.3)                                                                        # 巾木の下の線
def rug2(s):
    s.line([204,180,192,206],'burg',1.9); s.line([296,180,306,206],'burg',-.2); s.line([192,206,306,206],'burg',-.3)
def window2(s):
    s.rect(26,40,2,76,'wood2',-.3); s.rect(28,38,96,2,'wood2',-.3); s.rect(124,40,2,76,'wood2',1.5); s.rect(77,40,1,76,'wood2',-.3)   # 枠の厚み
    s.rect(130,34,1,88,'wood2',-.2)
def sill_pre(s): pass
def sill2(s):
    ball(s,(86,96,98,110),1.1); s.rect(94,108,2,8,'rust',-.2); s.rect(88,108,2,8,'rust',1.5); s.rect(64,110,1,6,'metal',.2); _sh(s,96,114,4,2,.5); _sh(s,65,114,3,2,.5)
def bed2(s):
    s.rect(7,129,1,31,'wood2',-.25); s.rect(2,128,1,50,'wood2',1.5)
    # ベッドの下を抜く: 手前の横木、奥の暗がり、脚、床が奥へ続く
    s.rect(8,160,128,6,'wood2',.9); s.rect(8,160,128,1,'wood2',1.9); s.rect(8,165,128,1,'wood2',-.3)
    s.rect(13,166,118,6,'dark',-.3); s.rect(13,170,118,2,'wood2',-.6); s.rect(13,172,118,6,'floor',-.7); s.rect(13,172,118,1,'floor',-1.6)
    for x in (8,131): s.rect(x,166,5,12,'wood2',.7); s.rect(x+4,166,1,12,'wood2',-.4)
    for x in (22,120): s.rect(x,166,3,8,'wood2',-.5)                                                      # 奥の脚
def shelf2(s):
    faces(s,142,116,66,61,'wood2',2.1,-.6,5); s.rect(142,117,1,59,'wood2',1.3); s.rect(203,119,2,54,'dark',-.2)
def shelf3(s):
    for x in (145,176): _sh(s,x,119,29,2,.7); _sh(s,x,148,29,2,.6); _sh(s,x,119,2,54,.35)
def speaker2(s):
    faces(s,182,98,22,18,'wood',2.3,-.5,2); ball(s,(186,101,200,113),.9)
def ceil2(s):
    ball(s,(218,18,246,30),.8)
    s.rect(316,97,5,6,'cream',1.3); s.rect(316,97,5,1,'cream',2.4); s.rect(320,97,1,6,'cream',.2); s.rect(318,99,1,2,'dark',1)   # スイッチ
def desk2(s):
    for x in (229,266): s.rect(x,158,3,20,'wood',-.5)                                                      # 奥の脚
    for x in (224,271): s.rect(x,158,3,23,'wood',.6); s.rect(x+2,158,1,23,'wood',-.5)
    s.poly([(218,153),(279,153),(283,149),(222,149)],'wood',2.4); s.line([222,149,283,149],'wood',1.4)
    s.rect(218,153,62,5,'wood',1.0); s.rect(218,153,62,1,'wood',2.9); s.rect(218,157,62,1,'wood',-.2)
    s.poly([(280,153),(283,150),(283,154),(280,157)],'wood',-.4); _sh(s,224,158,50,2,.5)
def shade2(s):
    s.poly([(238,118),(245,116),(241,128),(234,128)],'rust',1.9); s.poly([(256,112),(262,128),(253,128),(251,114)],'rust',.1); s.line([238,118,256,112],'rust',2.4)
def radio2(s):
    s.poly([(286,138),(321,138),(325,134),(290,134)],'metal',2.3); s.line([295,135,299,129,313,129,317,135],'metal',.9); s.line([296,134,299,130],'metal',2.2)
def radio3(s):
    for cx in (295,313): ball(s,(cx-7,157,cx+7,171),1.0); s.rect(cx-4,160,2,1,'metal',2.2)
    s.rect(286,139,1,37,'metal',1.5)
def fan2(s):
    s.poly([(392,42),(394,44),(394,76),(392,74)],'cream',-1.2); s.poly([(360,74),(392,74),(394,76),(362,76)],'cream',-1.0); s.rect(360,42,1,32,'cream',.8)
    _sh(s,395,46,3,32,.4); s.rect(363,45,26,2,'dark',-.2); s.rect(363,45,2,26,'dark',-.2)
def rack2(s):
    s.rect(324,73,32,1,'wood2',-.2); s.rect(324,71,32,1,'wood2',2.0); _sh(s,326,74,32,2,.5)
    for x,w in ((326,5),(333,6),(342,7),(350,4)): _sh(s,x+w-1,64,1,8,.6)
def counter2(s):
    _sh(s,321,84,4,42,.5); _sh(s,326,133,4,43,.5)                                                        # 柱とラジカセの影
    s.poly([(322,138),(325,135),(325,173),(322,176)],'metal',-.9); s.line([322,138,325,135],'metal',.6)
    for x0,x1 in ((323,346),(348,371),(373,395)):                                                         # 扉の面取り: 左と上が明るく、右と下が暗い
        s.rect(x0+1,133,x1-x0-1,1,'cream',1.5); s.rect(x0+1,133,1,40,'cream',1.5); s.rect(x1-1,134,1,39,'cream',-.5); s.rect(x0+1,172,x1-x0-1,1,'cream',-.5)
        _sh(s,x0+21,152,1,6,.6)
    s.rect(290,94,24,1,'paper',-.3); s.rect(313,68,1,26,'paper',.2)                                       # カレンダーの紙の厚み
    s.rect(396,129,2,47,'cream',-.4); _sh(s,356,121,3,5,.4)
def kettle(s):
    _sh(s,385,112,7,9,.45); _sh(s,392,116,4,5,.3)
    s.poly((371,106,387,120),'brass',.6,ell=True); ball(s,(371,106,387,120),1.2); s.rect(374,109,3,2,'brass',2.4)
def fridge_pre(s):
    s.poly([(398,116),(424,116),(430,111),(404,111)],'paper',2.3)
def fridge2(s):
    s.poly([(424,116),(430,111),(430,171),(424,176)],'paper',-.4); s.line([424,136,430,131],'dark',.6); _sh(s,431,120,5,58,.5); s.rect(424,176,6,2,'dark',-.2); s.rect(398,117,1,59,'paper',1.5)
    s.rect(398,137,26,1,'paper',1.6); _sh(s,402,129,1,6,.5); _sh(s,402,140,1,10,.5)
def box2(s):
    faces(s,400,98,20,18,'knit',2.0,-.5,3); _sh(s,423,104,3,8,.4); s.rect(419,92,1,6,'metal',-.2); s.rect(425,104,1,12,'teal',-.5)
def door2(s):
    _sh(s,442,48,34,3,.7); _sh(s,442,48,3,FL-49,.7)                                                       # 枠の内側の影(ドアは枠より奥)
    s.rect(438,45,1,FL-45,'wood2',1.6); s.rect(441,45,1,FL-45,'wood2',-.1); s.rect(476,48,4,FL-48,'wood2',1.3)
def last2(s):
    """床に落ちる影(右へ)と、物の右側の暗がり"""
    shp(s,[(136,178),(142,176),(150,178),(150,182),(138,182)],.5)
    shp(s,[(274,179),(282,175),(290,178),(280,184)],.7); shp(s,[(326,178),(334,176),(338,180),(328,184)],.5); shp(s,[(227,179),(232,177),(235,179),(229,183)],.5)
    shp(s,[(232,176),(238,174),(240,178),(234,181)],.5)
    for x0,x1,y in ((10,140,181),(144,214,180),(288,328,180),(324,400,181),(400,432,181)):               # 物の影は床の右下へ
        shp(s,[(x0+3,y),(x1+2,y),(x1+7,y+4),(x0+8,y+4)],.45)
    _sh(s,192,207,115,1,.5); _sh(s,307,182,2,25,.3)
    shp(s,[(320,186),(330,183),(336,186),(322,190)],.5)
    shp(s,[(456,183),(462,182),(462,187),(456,187)],.4)
def light2(L): return L
FLAT=0; CLOTH=('denim',); FLATC=0     # 硬い物はほぼ面、布は少し網                                               # 物の面の網の強さ(壁と床は .62 のまま)
SOFT=('wall2','floor','dark','burg')                   # 灯りのぼかしを網で見せる材質
class S2(Scene):
    def bake(s,light):
        amp=np.where(np.isin(s.m,[START[n] for n in SOFT]),.62,np.where(np.isin(s.m,[START[n] for n in CLOTH]),FLATC,FLAT))*np.where(s.fix,0,1)
        v=s.b+np.where(s.fix,0,light); lv=np.clip(np.floor(v+BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]*amp),0,4).astype(int); return np.where(s.m>0,s.m+lv,0)
def shift(k,dx,dy):
    o=np.zeros_like(k); h,w=k.shape; o[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=k[max(0,-dy):h+min(0,-dy),max(0,-dx):w+min(0,-dx)]; return o
def cast_(s,A,shade=.5,rim=.5,top=0):
    """A のあとに描いた物(材質が変わった所)の輪郭: 左のふちを明るく、右と下のふちを暗く"""
    k=(s.m!=A)&(s.m>0); nf=~s.fix
    if shade: s.b[k&~shift(k,-1,0)&nf]-=shade; s.b[k&~shift(k,0,-1)&nf]-=shade*.6
    if rim: s.b[k&~shift(k,1,0)&nf]+=rim
    if top: s.b[k&~shift(k,0,1)&nf]+=top
def underdesk(s):
    """A から: 机の下の紙袋と本の山(机の影の中)"""
    s.b[158:180,227:271]-=.6; A=s.b.copy()
    s.poly([(234,180),(257,180),(256,160),(235,161)],'black',.3)
    s.poly([(232,180),(255,180),(253,163),(233,164)],'cream',-.5); s.line([233,164,253,163],'cream',.5); s.line([232,180,233,164],'cream',.3)
    s.rect(239,166,8,1,'cream',-1.3); s.rect(238,166,1,2,'cream',-1.3); s.rect(247,166,1,2,'cream',-1.3)
    s.poly((238,170,248,178),'rust',-.6,ell=True); s.poly((241,172,245,176),'cream',-.4,ell=True)
    s.line([251,165,253,179],'cream',-1.1)
    for i,(m,x,w,b) in enumerate((('navy',258,12,-.3),('paper',259,10,-.2),('rust',258,11,-.5),('teal',260,10,-.4),('paper',259,11,-.1))):
        y=178-i*2; s.rect(x,y,w,2,m,b); s.rect(x,y,w,1,m,b+.6)
    k=np.zeros((H,W),bool); k[158:181,227:271]=True; k&=(s.b!=A)|True; s.b[k]-=.7
def notes(s):
    """A から: 冷蔵庫の貼り紙とマグネット"""
    s.rect(402,119,22,14,'paper',.75)
    s.rect(404,120,8,6,'cream',1.5); s.rect(405,126,8,6,'cream',1.5); s.rect(407,118,3,2,'rust',1.6)
    s.line([406,123,411,122],'rust',1.0); s.line([406,126,411,125],'dark',1.6); s.line([406,128,410,128],'dark',1.6); s.rect(406,132,7,1,'paper',-.1)
    s.rect(416,122,7,6,'paper',2.5); s.rect(417,124,5,1,'dark',1.6); s.rect(417,126,3,1,'dark',1.6); s.rect(419,121,2,2,'teal',1.8); s.rect(416,128,7,1,'paper',-.1)
    s.rect(400,128,2,6,'metal',1.6)
def boots(s):
    """A から: 玄関の革のブーツ"""
    s.rect(470,162,6,12,'wood',1.5); s.rect(470,162,6,1,'wood',2.5); s.rect(470,163,1,10,'wood',2.5); s.rect(475,163,1,11,'wood',.5)
    s.poly([(463,177),(463,174),(466,172),(470,172),(470,174),(476,174),(476,177)],'wood',1.5); s.line([464,173,467,172],'wood',2.5)
    s.rect(463,177,14,1,'black',1.5); s.rect(473,165,1,1,'brass',1.5); s.rect(473,168,1,1,'brass',1.5); s.rect(473,171,1,1,'brass',1.5)
    s.b[178:180,464:480]-=.5
def spec(s):
    """金属だけに細い光の筋(左上から)。しずくとネオンは入れない"""
    F=lambda x,y,w,h,m,l: s.rect(x,y,w,h,m,l,True)
    F(374,108,3,1,'brass',4); F(373,109,1,3,'brass',4)
    F(334,112,1,10,'metal',4); F(259,150,6,1,'metal',4)
def post(s,m,lamp):
    if not lamp: return
    pass

# ── 布。しわの山と谷を高さで置き、左上からの光で段を決める(平行な帯で塗らない)
def _seg(x0,y0,x1,y1):
    dx,dy=x1-x0,y1-y0; t=np.clip(((X-x0)*dx+(Y-y0)*dy)/float(dx*dx+dy*dy),0,1); return np.hypot(X-(x0+t*dx),Y-(y0+t*dy)),t
def folds(R):
    """R=[(x0,y0,x1,y1,太さ,高さ,先の細り)]。高さの場を返す"""
    z=np.zeros((H,W))
    for x0,y0,x1,y1,wd,ht,tp in R:
        d,t=_seg(x0,y0,x1,y1); z+=ht*np.exp(-(d/(wd*(1-tp*t)))**2)*(1-tp*t*.6)
    return z
def shade(s,k,z,base,amp=1.,lo=-1.2,hi=1.5,keep=0):
    """keep=もとの塗り(.65 を中間とする)をどれだけ残すか"""
    gy,gx=np.gradient(z); s.b[k]=(base+np.clip((gx*.8+gy*.9)*amp,lo,hi)+np.clip(s.b-.65,-1.2,2)*keep)[k]
def curtain(s,x0,x1,yb):
    """上でつまんだひだが、下へ少し開く。ひだの幅は不ぞろい。すそは波うつ"""
    n=x1-x0; R=[]; x=x0+1.5; i=0
    while x<x1-1:
        wdt=(4.5,6.5,5,7.5,4,6)[(i+x0)%6]; R.append((x+.3*wdt,34,x+wdt*.5+(x-(x0+x1)/2.)*.06,yb,wdt*.42,2.6,-.25)); x+=wdt; i+=1
    z=folds(R); hem=yb-2+np.round(np.interp(np.arange(W),np.arange(W),z[yb-6])*.9).astype(int)
    k=(X>=x0)&(X<x1)&(Y>=33)&(Y<hem[None,:]); s.m[k]=START['knit']; s.fix[k]=False; shade(s,k,z,.55,2.4,-1.7,1.5)
    s.b[k&(Y>=hem[None,:]-1)]-=.5                                                        # すその折り返し
    s.b[k&(X==x1-1)]-=.6; s.b[k&(X==x0)]+=.3
    s.rect(x0,33,n,2,'knit',1.5); s.rect(x0,35,n,1,'knit',-.2)                           # 上の芯地
    for x in range(x0+2,x1-1,5): s.rect(x,32,1,2,'metal',1.6)                            # フック
    r=np.random.RandomState(x0)
    for _ in range(n//3): x=r.randint(x0+1,x1-2); y=r.randint(40,yb-8); s.b[y,x:x+2]-=.35*k[y,x:x+2]   # 織りのふし
def blanket2(s,sleep):
    k=(s.m==START['denim'])&(X<142)&(Y>126)&(Y<178)
    if sleep is None:                                                                    # はねのけた布団: めくれた角から右下へ流れるしわ
        R=[(52,141,66,145,5,3.2,0),(66,145,80,136,5,3.4,0),(80,136,98,141,5,3.2,0),(98,141,112,137,5,3.0,0),(112,137,128,144,5,2.6,0),
           (66,146,76,166,4,2.4,.5),(82,138,90,160,4.5,2.6,.5),(99,142,96,166,4,2.2,.5),(112,139,122,165,4.5,2.6,.5),(54,144,60,164,4,1.8,.5),
           (72,154,60,166,3,-1.6,.3),(92,150,104,168,3,-1.8,.3),(118,150,110,168,3,-1.4,.3),(40,163,136,170,5,1.6,0)]
    else:                                                                                # 寝ている: 体の山がひとつ、足もとへ細いしわ
        R=[(48,138,76,138,9,4.5,0),(76,138,104,145,8,4.2,0),(104,145,132,152,7,3.4,.2),(70,146,78,166,4,1.8,.5),(96,150,92,168,4,1.8,.5),
           (116,154,124,168,3.5,1.6,.5),(84,152,90,166,3,-1.5,.3),(106,156,104,170,3,-1.3,.3),(40,163,136,170,5,1.6,0)]
    z=folds(R); shade(s,k,z,.75,.8,-.9,1.0,.75)
    e=k&~shift(k,0,1); s.b[e]=np.maximum(s.b[e],1.9)                                     # 上のふちは光を拾う
    e=k&~shift(k,0,-1); s.b[e]-=.5
def jacket2(s):
    k=(s.m==START['plant'])&(X>=112)&(X<142)&(Y>=136)&(Y<178)
    z=folds([(118,140,134,144,5,3,0),(134,144,138,172,4,2.4,.3),(121,146,125,160,3,-1.6,.3),(130,148,133,172,2.5,-1.4,.2),(124,158,131,174,3.5,1.6,.4)])
    shade(s,k,z,.65,.7,-.8,.9,.8); e=k&~shift(k,0,1); s.b[e]=np.maximum(s.b[e],1.5)
