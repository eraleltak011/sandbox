"""古着屋の店内(夜、雨の日)の背景。幅 480×216、床の線 y=172。
光の物語: ラックの上の裸電球ひとつが主役。上着の肩と鏡の前の床に暖かい光が落ち、レジの上の小さな傘つきの灯りが店番の手もとだけを拾う。
ドアのすりガラスは通りの冷たい色。天井と左右の隅は暗いまま。
描き方(自宅と同じ): 物は部品から組み、面ごとに同じ明るさ+形に沿った段。壁と床だけ灯りの段(境目に細い市松)。道具は furugi_form.py。
python furugi.py save で assets の furugi.png / furugi_front.png(レジ台の前面だけ) / furugi.json、
python furugi.py 出力.png [枠] で色つき3倍の確認画像(2つ目の引数があれば当たり判定の枠も描く)。"""
from shop import *
from furugi_form import *
from home_depth import joint
FW=480
KEEPER=406; MIRROR=232
THINGS=[['f_door',2,44,46,130],['f_rack',60,72,152,108],['f_bulb',143,9,15,47],['f_mirror',215,80,35,100],['f_shoes',251,128,24,50],
        ['f_shelf',277,72,70,106],['f_hat',281,53,62,19],['f_radio',359,116,31,30],['f_counter',354,146,104,35],['f_rug',112,181,150,29]]
INFO=dict(w=FW,things=THINGS,exit=24,start=60,mirror=MIRROR,keeper=KEEPER)
FRONT=(354,146,104,35)                               # レジ台の前面(天板から下)。店番の腰から下を隠す
BULB=(150,49); LX=432
CLOTH=['must','denim','olive','brick','ash','sand','burg','navy','knit','black','scarf','tee','shorts','stock','rainco']
def light():
    bx,by=BULB; lx=LX
    L=np.zeros((H,W)); d=np.hypot(X-bx,(Y-by)*.85); L+=3.1*np.clip(1-d/np.where(Y<FL,185.,165.),0,1)**1.5
    e=np.hypot((X-(bx+18))/125,(Y-191)/27); L+=(Y>=FL)*np.clip(1-e,0,1)**.8*1.9; L-=(Y>=FL)*np.clip((X-300)/160,0,1)*.35   # 床の光のたまり。右へ行くほど沈む
    g=np.clip(1-np.abs(X-lx)/(9+(Y-62)*.62),0,1)*np.clip((Y-58)/14,0,1)*np.clip(1-(Y-62)/150,0,1); L+=g*1.5   # レジの上の傘の灯り
    d2=np.hypot(X-lx,(Y-112)*.8); L+=.8*np.clip(1-d2/64,0,1)**1.4
    e=np.hypot((X-(lx-8))/46,(Y-190)/12); L+=(Y>=180)*np.clip(1-e,0,1)*.8
    d3=np.hypot(X-25,(Y-84)*.8); L+=.55*np.clip(1-d3/44,0,1)                                                   # ドアのガラスのあかり
    sk=(Y-FL)*.5; L+=(Y>=FL+2)*((X>12+sk)&(X<38+sk))*np.clip(1-(Y-FL)/34,0,1)*.7
    L-=np.clip((30-Y)/30,0,1)*.7; L-=np.clip((X-452)/28,0,1)*.5*(Y<178)
    L=L*1.3+.8; L=np.where(Y>=FL,np.maximum(L,.95),L)                                                          # 床のすみも黒くつぶさない
    return np.where((Y<FL)&(d>=22),np.minimum(L,3.25),L)                                                       # 壁がいちばん明るいのは電球のすぐまわりだけ
# ───────────────────────── 部品
def p_room(s,r):
    """天井、壁、腰板、巾木、床"""
    s.rect(0,0,W,FL,'wall',.5); s.rect(0,0,W,9,'dark',.6)
    for x0 in range(-250,760,52): s.line([x0,0,x0+(190-x0)*9/84.,8],'dark',1.1)                              # 天井板の目地
    s.hl(0,8,W,'dark',-.3); s.rect(0,9,W,2,'wood2',.4); s.hl(0,9,W,'wood2',1.2)
    s.rect(0,28,W,2,'wood2',.5); s.hl(0,28,W,'wood2',1.3); s.hl(0,30,W,'wall',-.5); s.hl(0,11,W,'wall',-.5)   # 長押と、その下の影
    for x in (0,57,214,349,470): s.vl(x,31,95,'wall',.15)                                                      # 壁紙のつぎ目
    for x,y,w,h in((70,30,3,22),(262,30,2,34),(352,30,4,18),(471,30,3,50),(200,36,2,14),(122,30,2,9),(398,30,2,26)):   # 雨の染み(長押から下へ、先が細る)
        s.D(P([(x,y),(x+w,y),(x+w-1,y+h-4),(x+w//2,y+h),(x,y+h-6)]),-1)
    s.D(R(304,36,330,37)|R(304,36,305,52)|R(329,36,330,52)|R(304,51,330,52),-1)                                # 額をはずした跡
    for x,y,n in((172,58,5),(180,62,3),(396,84,4),(402,88,6),(52,96,4),(436,112,5),(184,106,4)): s.D(R(x,y,x+n,y+1),-1)   # ぬり壁のかすれ(塊で)
    s.line([196,31,198,38,196,43,199,50],'wall',-.5)                                                           # ひび
    # 腰板
    s.rect(0,128,W,FL-128,'wood2',.45); s.rect(0,126,W,3,'wood2',.9); s.hl(0,126,W,'wood2',1.7); s.hl(0,129,W,'wood2',-.6)
    for i,x in enumerate(range(5,FW,13)):
        s.vl(x,130,FL-135,'wood2',-.55); s.vl(x+1,130,FL-135,'wood2',.75)
        t=(0,-.35,0,.2,0,-.2,.25,0)[(i*5+i//3)%8]; s.add(x+2,130,11,FL-135,t)                                   # 板は1枚ずつ少しちがう
    for x,y in((34,150),(126,158),(300,140),(396,150),(448,160)): s.rect(x,y,2,3,'wood2',-.6)                 # 節
    s.rect(0,FL-5,W,5,'wood2',.2); s.hl(0,FL-5,W,'wood2',1.1); s.hl(0,FL-1,W,'wood2',-.5)
    # 床
    s.rect(0,FL,W,H-FL,'floor',.5)
    yy=FL; k=0
    for hh in (4,6,8,11,15):
        s.hl(0,yy,W,'floor',-.5); off=(k*41)%70; xs=list(range(-off,FW,79+k*12))+[FW]
        for x in xs[:-1]: joint(s,x,yy,hh)
        r.randint(6,size=len(xs)-1)
        for _ in range(4): x=r.randint(0,FW-40); s.add(x,yy+r.randint(1,hh),r.randint(6,16),1,-.6)             # すり傷
        yy+=hh; k+=1
    s.hl(0,FL,W,'floor',-1.2); s.hl(0,FL+1,W,'floor',-.2)                                                      # 壁ぎわ
    s.lo[:]=1; s.lo[30:126]=0                                                                                  # 壁の影は、暗い所でももう1段沈む
def p_rug(s):
    """鏡の前の敷物(平ら)。ふち、ひし形の柄、房、めくれた角、すり切れ"""
    s.poly([(124,182),(250,182),(261,208),(113,208)],'olive',.1); s.poly([(127,184),(247,184),(256,206),(118,206)],'sand',.2); s.poly([(131,186),(243,186),(251,204),(123,204)],'olive',.5)
    s.line([129,185,245,185],'brick',.2); s.line([121,205,253,205],'brick',.2)                                 # 内がわの細い線
    for i in range(7):
        cx=140+i*16; s.poly([(cx,190),(cx+5,195),(cx,200),(cx-5,195)],'brick',.2); s.poly([(cx,190),(cx+5,195),(cx,195),(cx-3,193)],'brick',.8)
        s.rect(cx-1,194,2,2,'sand',.4); s.px(cx-8,195,'sand',.2) if i else None
    for y in range(183,208,2): s.px(int(123-(y-182)*.42)-1,y,'sand',.3); s.px(int(250+(y-182)*.42)+1,y,'sand',.3)   # 房(左右の短い辺)
    s.hl(113,208,149,'olive',-.5)
    s.D(R(200,198,208,199)|R(204,199,214,200)|R(128,202,136,203),-1,('olive',))                             # 踏まれてすり切れた所
    s.poly([(261,208),(252,208),(257,202)],'knit',.9); s.line([252,208,257,202],'knit',1.6); s.D(P([(249,208),(252,208),(256,203),(254,202)]),-1)   # めくれた角(裏が見える)
def p_door(s):
    """ドア(左端)。枠、框、すりガラス4枚、桟、札、鏡板2枚、取っ手、ちょうつがい、けり板、ドアベル"""
    s.lv(1); s.new()
    s.rect(2,44,46,FL-44,'wood2',.5); s.hl(2,44,46,'wood2',1.5); s.vl(47,45,FL-45,'wood2',1.5); s.vl(2,45,FL-45,'wood2',-.5); s.vl(4,47,FL-47,'wood2',-.5); s.hl(4,46,42,'wood2',-.5)
    s.rect(5,47,40,FL-47,'wood',.5); s.hl(5,47,40,'wood',1.5); s.vl(44,48,FL-48,'wood',1.5); s.vl(5,48,FL-48,'wood',-.5)
    # ガラス
    s.rect(10,53,30,54,'wood',-.5); s.hl(10,106,30,'wood',1.5); s.vl(10,54,52,'wood',1.5)
    s.rect(11,54,28,52,'night',2,True)
    r=np.random.RandomState(4)
    for _ in range(26): x=r.randint(11,36); y=r.randint(56,104); s.rect(x,y,r.randint(2,4),r.randint(1,3),'night',3,True)   # すりガラスのむら(塊)
    for _ in range(12): x=r.randint(11,36); y=r.randint(56,104); s.rect(x,y,r.randint(2,4),1,'night',1,True)
    s.poly([(28,82),(37,82),(37,100),(31,104),(27,96)],'night',3,True); s.rect(31,86,4,9,'night',4,True); s.rect(32,95,2,4,'night',4,True)               # 通りの街灯がにじむ
    s.rect(12,60,5,40,'night',3,True); s.rect(13,66,2,22,'night',4,True)
    s.rect(11,54,28,3,'night',1,True); s.rect(37,54,2,52,'night',1,True)                                       # 枠の影
    for x,y,l in((14,58,9),(19,70,13),(30,80,12),(35,62,10),(16,90,8),(27,94,9),(33,98,6),(21,84,7)): s.rect(x,y,1,l,'night',3,True); s.px(x,y+l,'night',4,True)   # ガラスを伝う雨
    s.rect(24,54,2,52,'wood',.5); s.vl(25,54,52,'wood',1.5); s.rect(11,79,28,2,'wood',.5); s.hl(11,80,28,'wood',-.5)   # 桟
    s.px(25,56,'brass',.5); s.line([19,62,25,57,31,62],'metal',.5)                                             # 札(内側からは裏)
    s.rect(17,62,17,9,'paper',1.5); s.hl(17,62,17,'paper',2.5); s.hl(17,70,17,'paper',.5); s.vl(17,63,8,'paper',.5); s.hl(20,65,11,'brick',1.5); s.hl(22,68,7,'dark',1.5); s.px(18,63,'metal',.5); s.px(32,63,'metal',.5)
    # 鏡板2枚(くぼみ)
    for y,h in((114,24),(142,24)):
        s.sink(11,y,28,h,'wood',-.5,lit='r'); s.rect(15,y+4,20,h-8,'wood',.5); s.hl(15,y+4,20,'wood',1.5); s.vl(34,y+4,h-8,'wood',1.5); s.hl(15,y+h-5,20,'wood',-.5); s.vl(15,y+5,h-9,'wood',-.5)
    s.rect(18,150,6,2,'wood',-.5); s.rect(27,121,3,5,'wood',-.5)                                               # 塗りのはげ
    # 取っ手と鍵
    s.rect(38,104,5,18,'brass',.5); s.vl(42,104,18,'brass',1.5); s.vl(38,104,18,'brass',-.5); s.rect(39,108,4,3,'brass',2.5); s.rect(35,109,5,2,'brass',1.5); s.px(35,110,'brass',.5); s.px(40,117,'black',.5); s.px(40,118,'black',.5)
    for y in (56,110,160): s.rect(5,y,2,6,'brass',.5); s.px(5,y,'brass',1.5); s.px(6,y+3,'black',.5)            # ちょうつがい
    s.rect(7,FL-9,36,7,'brass',-.5); s.hl(7,FL-9,36,'brass',.5); s.hl(7,FL-3,36,'brass',-1.5)
    for x in (9,40): s.px(x,FL-7,'brass',1.5); s.px(x,FL-4,'brass',1.5)
    s.rect(14,FL-6,7,1,'brass',.5); s.rect(26,FL-5,9,1,'brass',-1.5)                                           # けり跡
    s.rect(2,FL,46,2,'dark',1.5); s.hl(2,FL,46,'metal',-.5)                                                    # 沓ずり
    # ドアベル(腕と、つりがね)
    s.new(); s.rect(6,34,3,3,'brass',-.5); s.line([8,35,13,35,14,37],'brass',.5); s.poly([(11,42),(17,42),(16,38),(12,38)],'brass',.5); s.hl(10,42,9,'brass',1.5); s.vl(15,38,4,'brass',1.5); s.px(14,37,'brass',1.5); s.px(14,43,'brass',-.5)
def p_sign(s):
    """ラックの上の木の看板(ハンガーの絵)。くさり、板2枚、くぎ、木目"""
    s.at(95,47,hi=3); t=s.new()
    for x in (82,108):
        for y in range(30,38): s.px(x,y,'metal',.5 if y%2 else -.5)
    s.rect(76,38,38,19,'wood2',.5); s.hl(76,38,38,'wood2',1.5); s.vl(113,39,18,'wood2',1.5); s.hl(76,56,38,'wood2',-.5); s.vl(76,39,18,'wood2',-.5)
    s.hl(77,47,36,'wood2',-.5); s.hl(77,48,36,'wood2',1.5)                                                     # 板のつぎ目
    for x,y,n in((79,41,6),(100,43,8),(84,53,7),(104,52,5),(90,40,3)): s.hl(x,y,n,'wood2',-.5)                 # 木目(塊)
    for x,y in((78,40),(111,40),(78,54),(111,54)): s.px(x,y,'metal',1.5)
    s.line([86,52,95,46,104,52],'wood2',-.5); s.line([86,52,104,52],'wood2',-.5)                               # 絵の落ち影
    s.line([86,51,95,45,104,51],'cream',.5); s.line([86,51,104,51],'cream',.5); s.line([95,45,95,42,97,41],'cream',.5); s.px(98,42,'cream',.5)
    s.cast(t,-5,3)
def p_umbrella(s):
    """傘立て(穴のあいた缶)と、傘2本"""
    s.lv(2); t=s.new()
    # 傘: たたんだ布は下へ細る。留めひも、柄
    s.poly([(49,118),(51,118),(54,137),(54,156),(49,156),(47,137)],'navy',.5); s.poly([(51,118),(54,137),(54,156),(52,156),(52,137)],'navy',1.5); s.vl(49,124,30,'navy',-.5); s.hl(47,138,8,'tee',-.5); s.px(53,138,'brass',.5)
    s.line([50,118,49,113,46,113,45,116],'wood',1.5); s.px(45,117,'wood',.5)
    s.poly([(56,124),(58,124),(59,140),(58,156),(54,156),(55,140)],'brick',.5); s.vl(58,126,28,'brick',1.5); s.vl(56,130,24,'brick',-.5); s.hl(55,141,5,'cream',-.5)
    s.line([57,124,58,119,61,119,61,121],'wood',1.5)
    # 缶(丸い胴: 左が影、右に電球の光)
    s.lv(1); s.rect(48,154,11,23,'metal',.5); s.rect(48,155,2,22,'metal',-.5); s.rect(55,155,2,21,'metal',1.5); s.vl(58,155,22,'metal',-.5); s.hl(48,154,11,'metal',1.5); s.hl(49,155,9,'black',.5); s.hl(48,170,11,'metal',-.5); s.hl(49,176,9,'metal',-.5)
    for x,y in((51,159),(53,162),(51,165)): s.rect(x,y,1,2,'black',.5)
    s.rect(49,173,2,2,'rust',.5); s.px(56,174,'rust',.5); s.px(55,160,'metal',2.5); s.px(55,161,'metal',2.5)
    s.cast(t,-3,1)
def p_rackframe(s):
    """ラックの柱、下の横棒、キャスター"""
    s.lv(2); t=s.new()
    for x in (62,208):
        s.rect(x,72,2,105,'metal',.5); s.vl(x+1 if x<150 else x,72,105,'metal',1.5); s.rect(x,70,2,2,'metal',-.5)
        s.rect(x-1,75,4,4,'metal',.5); s.px(x,76,'black',.5)                                                    # つぎ手
        s.rect(x-1,159,4,3,'metal',-.5)
        s.rect(x-3,176,8,2,'metal',.5); s.hl(x-3,176,8,'metal',1.5)
        for cx in (x-3,x+3): s.rect(cx,178,2,3,'black',.5); s.px(cx,178,'metal',.5)                             # キャスター
    s.hl(64,160,144,'metal',.5); s.hl(64,161,144,'metal',-.5)
    return t
def p_trunk(s):
    """ラックの下の古いトランク: 角金、とめ金、革ひも、持ち手、荷札、すり傷"""
    s.lv(1); s.new()
    s.rect(96,148,10,2,'knit',.5); s.rect(98,149,6,1,'dark',.5); s.px(96,150,'brass',.5); s.px(105,150,'brass',.5); s.rect(96,150,10,2,'knit',-.5)   # 持ち手
    s.rect(78,152,44,24,'brick',.5); s.hl(78,152,44,'brick',1.5); s.vl(121,153,23,'brick',1.5); s.vl(78,153,23,'brick',-.5)
    s.poly([(78,166),(122,163),(122,176),(78,176)],'brick',-.5); s.vl(121,164,12,'brick',.5)                   # 下は服の影
    s.hl(78,160,44,'brick',-1.5); s.hl(79,161,42,'brick',1.5)                                                  # ふたの合わせ目
    for x in (84,113):
        s.rect(x,152,3,24,'knit',.5); s.vl(x,152,24,'knit',-.5); s.rect(x,165,3,11,'knit',-.5); s.rect(x,156,3,3,'brass',.5); s.px(x+1,157,'black',.5)   # 革ひもとバックル
    for x in (78,119):
        s.rect(x,152,3,3,'brass',1.5); s.px(x+1,153,'brass',.5); s.rect(x,173,3,3,'brass',.5); s.px(x+1,174,'brass',-.5)
    for x in (92,106): s.rect(x,158,4,6,'brass',.5); s.hl(x,158,4,'brass',1.5); s.px(x+1,162,'black',.5); s.px(x+2,160,'brass',2.5)   # とめ金
    s.rect(97,166,11,7,'cream',-.5); s.hl(97,166,11,'cream',.5); s.hl(99,168,7,'dark',1.5); s.hl(99,170,4,'brick',.5); s.px(97,166,'brick',-.5)           # 荷札
    for x,y,n in((88,155,3),(108,155,4),(89,169,4),(116,167,2)): s.hl(x,y,n,'brick',1.5)                       # すり傷
    s.hl(79,175,42,'brick',-1.5)
def p_boots(s):
    """長靴2足ぶんの片方ずつ(ゴムのつや)と、くつ下のかご"""
    s.lv(2); s.new()
    for x,lean in ((140,0),(151,1)):
        s.rect(x+lean,150,7,22,'olive',.5); s.rect(x+lean,150,7,2,'olive',1.5); s.hl(x+lean,152,7,'olive',-.5); s.vl(x+lean,153,19,'olive',-.5); s.vl(x+lean+5,153,14,'olive',1.5)
        s.px(x+lean+3,149,'olive',-.5); s.px(x+lean+3,148,'olive',.5)                                           # つまみ
        s.line([x+lean+1,165,x+lean+4,167],'olive',-.5); s.line([x+lean+2,168,x+lean+5,169],'olive',-.5)        # 足首のしわ
        s.poly([(x-2,176),(x-2,173),(x,171),(x+8,171),(x+9,173),(x+9,176)],'olive',.5); s.hl(x-1,173,4,'olive',1.5); s.px(x,172,'olive',2.5); s.rect(x-2,175,12,2,'black',.5); s.hl(x+5,176,4,'black',-.5)
    # かご(編み目)と丸めたくつ下
    s.lv(1); s.poly([(166,160),(188,160),(186,176),(168,176)],'sand',.5); s.hl(165,160,24,'sand',1.5); s.hl(166,161,22,'sand',-.5)
    for y in range(163,176,3):
        for x in range(168+(y%2)*2,186,4): s.hl(x,y,2,'sand',1.5)
    for i,(m,x) in enumerate((('burg',167),('must',172),('tee',177),('navy',182))): s.poly((x,155+i%2,x+6,161+i%2),m,.5,ell=True); s.hl(x+2,156+i%2,2,m,1.5); s.px(x+3,159+i%2,m,-.5)
def p_garments(s,r):
    """掛かった上着12着。右から描いて、左の服が右の服に重なる。1着ずつ種類・丈・柄がちがう"""
    RACK=[dict(k='field',m='olive',w=9,top=81,L=62,hem='a',shade=.5),dict(k='flannel',m='brick',w=9,top=82,L=46,hem='tail'),dict(k='denim',m='denim',w=9,top=81,L=40,shade=.6),
          dict(k='border',m='knit',w=8,top=83,L=41),dict(k='stadium',m='burg',sm='sand',w=9,top=81,L=43),dict(k='long',m='navy',w=9,top=80,L=66,hem='a',shade=.48),
          dict(k='cord',m='must',w=8,top=82,L=45),dict(k='aloha',m='ash',w=8,top=83,L=38,hem='tail',shade=.62),dict(k='track',m='scarf',w=8,top=81,L=42),
          dict(k='leather',m='black',w=9,top=82,L=37,shade=.6),dict(k='trench',m='sand',w=9,top=80,L=64,hem='a',shade=.5),dict(k='cardi',m='shorts',w=9,top=83,L=46)]
    x=70; xs=[]
    for g in RACK: xs.append((x,g)); x+=g['w']
    ids=[]; hooks=[]
    for i,(x,g) in list(enumerate(xs))[::-1]:
        G=hang(s,g,x,first=(i==0)); ids.append(s.t); k=g['k']; m=g['m']; b=.5; c=G['c']; top=G['top']; yb=G['yb']; xr=G['xr']; x0=G['xl'] if i==0 else x+1; ys=G['ys']
        if i==0: lsleeve(s,G,.6)
        if k=='field':                                                           # 軍もののコート: 肩章、ベルト、ふたつきポケット
            sleeve(s,G,.6,'strap'); neck(s,G,'lapel','black'); front_line(s,G,top+12,bm='knit',step=17)
            s.hl(xr-3,top+5,3,m,b-1); y=top+29; s.rect(x0-4,y,xr-x0+2,2,m,b-1.5); s.hl(x0-4,y-1,xr-x0+2,m,b+.0); s.rect(c,y,2,2,'brass',.5); s.px(c,y,'brass',1.5)
            s.hl(c+1,top+13,3,m,b-1); s.add(x0-2,y+8,4,1,1); s.add(x0-2,y+9,4,1,-1); hem(s,G); tag(s,G)
        elif k=='flannel':                                                       # ネルのチェックシャツ
            sleeve(s,G,.8,'turn'); pattern(s,G,'check','must'); neck(s,G,'shirt'); front_line(s,G,top+7,bm='cream',step=11); s.add(c+2,top+10,2,1,-1); s.add(c+2,top+13,2,1,-1)
        elif k=='denim':                                                         # デニムの上着: ヨークの縫い目、胸ポケット、すその帯、色落ち
            sleeve(s,G,.9,'turn'); neck(s,G,'shirt'); front_line(s,G,top+6,bm='brass',step=10)
            s.hl(x0,top+9,xr-x0-2,m,b-1)
            for xx in range(x0+1,xr-2,2): s.px(xx,top+10,'must',.5)
            s.hl(c+2,top+13,3,m,b+1); s.px(c+3,top+14,'brass',.5); hem(s,G,'band'); s.rect(x0+1,ys+3,2,7,m,b); tag(s,G,2)
        elif k=='border':                                                        # 横じまのセーター
            sleeve(s,G,.92,'rib'); pattern(s,G,'border','tee'); neck(s,G,'round','black'); hem(s,G,'rib')
        elif k=='stadium':                                                       # スタジャン: 身ごろとそでの色がちがう。リブ、スナップ、胸のワッペン
            sleeve(s,G,.9,'rib'); neck(s,G,'stand','black','sand'); s.hl(G['hx']-2,top,5,'burg',.5); front_line(s,G,top+5,bm='metal',step=11)
            s.rect(c+2,top+10,3,4,'sand',.5); s.px(c+3,top+11,'burg',.5); s.px(c+3,top+13,'burg',.5); hem(s,G,'rib','sand'); s.hl(x0,yb-2,xr-x0+1,'burg',-.5)
        elif k=='long':                                                          # 長いコート。前があいて、れんが色の裏地が見える
            sleeve(s,G,.62); g['vd']=14; neck(s,G,'lapel','brick'); s.rect(c,top+14,2,yb-top-15,'brick',-.5); s.vl(c,top+14,ys-top-12,'brick',.5)
            s.vl(c-1,top+14,yb-top-15,m,b-1.5)
            for y in (top+20,top+32): s.px(c+3,y,'brass',.5)
            s.add(c+3,ys+8,3,1,1); s.add(c+3,ys+9,3,1,-1); hem(s,G); tag(s,G)
        elif k=='cord':                                                          # コール天の上着: うね、ひじ当て
            e=sleeve(s,G,.85); pattern(s,G,'wale'); g['vd']=8; neck(s,G,'lapel','black'); front_line(s,G,top+9,bm='knit',step=8)
            s.rect(xr-1,top+22,3,5,'knit',-.5); s.hl(xr-1,top+22,3,'knit',.5); s.add(x0+1,ys+6,3,1,1); hem(s,G,'stitch')
        elif k=='aloha':                                                         # 半そでの柄シャツ
            sleeve(s,G,.28,'plain'); pattern(s,G,'dots',['brick','scarf']); g['vd']=7; neck(s,G,'lapel','black'); front_line(s,G,top+8,bm='ash',step=40); G['se']=top+16
        elif k=='track':                                                         # ジャージ: 立ちえり、ファスナー、そでの白い線
            e=sleeve(s,G,.9,'rib'); s.vl(xr,top+7,e-top-11,'tee',-.5); neck(s,G,'stand','black'); front_line(s,G,top+2,'zip'); hem(s,G,'rib')
        elif k=='leather':                                                       # 革の上着: ななめのファスナー、すそのベルト、にぶいつや
            e=sleeve(s,G,.96,'strap'); g['vd']=10; neck(s,G,'lapel','stock'); s.line([c+2,top+10,c,yb-6],'metal',.5); s.px(c+1,top+14,'metal',1.5)
            hem(s,G,'band'); s.px(xr-2,top+5,'metal',.5); s.vl(xr,top+8,6,m,b+2); s.px(x0+1,top+7,m,b+1); s.px(x0+2,top+8,m,b+1)
        elif k=='trench':                                                        # トレンチコート: 2列のボタン、ベルト、そでのひも
            sleeve(s,G,.6,'strap'); g['vd']=11; neck(s,G,'lapel','knit'); front_line(s,G,top+11,bm='knit',step=8)
            for y in (top+14,top+22): s.px(c-2,y,'knit',.5)
            s.hl(c+1,top+9,3,m,b-1); y=top+30; s.rect(x0,y,xr-x0+1,2,m,b-1.5); s.rect(c,y-1,2,4,'brass',.5); s.px(c,y,'black',.5); s.vl(c+2,y+2,7,m,b-1.5); hem(s,G); tag(s,G)
        elif k=='cardi':                                                         # カーディガン: 深い V、木のボタン、ポケット
            sleeve(s,G,.9,'rib'); g['vd']=14; neck(s,G,'lapel','dark'); front_line(s,G,top+15,bm='knit',step=9); hem(s,G,'rib')
            s.hl(x0,ys+4,3,m,b); s.vl(x0+3,ys+4,6,m,b-2)
        hooks.append(hook(s,G,wood=k in('long','trench','field','leather')))
    return ids,hooks
def p_raincoat(s):
    """ラックの端に、表を向けて掛けた黄色い雨合羽(ゴム引き。濡れたつや)"""
    s.lv(3); t=s.new(); m='rainco'
    s.poly([(184,84),(198,84),(205,90),(204,144),(178,144),(177,90)],m,.5)
    s.poly([(191,112),(204,118),(204,144),(178,144),(178,126)],m,-.5)                                         # すそは影
    s.poly([(177,90),(182,87),(182,132),(176,134)],m,.5)                # 左そで(電球がわ)
    s.vl(177,92,38,m,1.5); s.vl(182,94,38,m,-1.5); s.rect(177,118,5,14,m,-.5); s.vl(177,118,12,m,.5)
    s.poly([(205,90),(200,87),(200,132),(206,134)],m,-.5); s.vl(200,94,38,m,-1.5); s.vl(205,93,20,m,.5)        # 右そで(影)
    s.line([184,84,177,90],m,1.5); s.line([198,84,205,90],m,1.5); s.line([185,85,179,90],m,1.5)                # 肩
    s.poly([(186,84),(196,84),(191,95)],'black',.5); s.line([186,84,191,95],m,1.5); s.line([196,84,191,95],m,.5); s.poly([(184,84),(187,84),(189,90),(185,91)],m,1.5); s.poly([(198,84),(195,84),(193,90),(197,91)],m,.5)   # えり
    s.rect(190,95,3,49,m,.5); s.vl(190,95,49,m,1.5); s.vl(193,95,49,m,-1.5); s.rect(190,120,3,24,m,-.5)        # 前立て
    for y in (100,111,122,133): s.rect(191,y,2,2,'metal',1.5 if y<118 else .5); s.px(191,y+2,m,-.5)            # スナップ
    for x in (181,195):
        s.rect(x,122,7,3,m,.5 if x<190 else -.5); s.hl(x,122,7,m,1.5 if x<190 else .5); s.hl(x,125,7,m,-1.5); s.vl(x+6,125,10,m,-1.5)   # ポケットのふた
    s.vl(186,100,30,m,-.5)                                             # たてのひだ
    s.vl(185,98,10,m,1.5); s.vl(197,108,30,m,-1.5)
    s.hl(178,143,27,m,-1.5); s.hl(178,141,26,m,-.5); s.rect(176,131,6,3,m,-1.5); s.hl(176,131,6,m,.5); s.rect(200,131,6,3,m,-1.5)
    s.px(180,89,m,2.5); s.px(181,88,m,2.5); s.vl(178,99,5,m,2.5); s.px(188,98,m,2.5)                           # 濡れたつや
    s.line([184,85,191,81,198,85],'wood',1.5); s.vl(191,78,4,'metal',1.5)
    s.line([200,96,202,104],'metal',-.5); s.rect(200,104,5,6,'paper',.5); s.hl(200,104,5,'paper',1.5); s.hl(201,106,3,'brick',.5); s.hl(201,108,2,'dark',1.5)
    return t
def p_pipe(s,hooks):
    s.lv(2); s.new(); s.rect(60,76,152,2,'metal',.5); s.hl(60,76,152,'metal',1.5); s.vl(60,76,2,'black',.5); s.vl(211,76,2,'black',.5)
    s.hl(118,76,58,'metal',2.5)                                                                               # 電球の真下だけ光る
    for hx in hooks+[191]: s.px(hx,77,'metal',-.5); s.px(hx,76,'metal',1.5); s.px(hx+1,75,'metal',1.5); s.px(hx+1,74,'metal',.5); s.px(hx+2,75,'metal',.5)
def p_bulb(s):
    bx,by=BULB; s.lv(2); s.new()
    s.line([bx,9,bx,by-10],'black',1.5); s.rect(bx-3,9,7,2,'dark',1.5); s.hl(bx-3,10,7,'dark',2.5); s.rect(bx-2,by-10,5,5,'brass',.5); s.hl(bx-2,by-10,5,'brass',1.5); s.hl(bx-2,by-8,5,'brass',-.5); s.vl(bx-2,by-10,5,'brass',1.5)
    s.poly((bx-5,by-6,bx+5,by+6),'lamp',3,True,ell=True); s.poly((bx-3,by-4,bx+3,by+4),'lamp',4,True,ell=True); s.rect(bx-1,by-5,3,2,'lamp',2,True)
def p_curtain(s):
    """鏡のわきの試着用カーテン(引きよせてある)。レール、輪、ひだ、たばねるひも"""
    s.at(264,96,lo=1,hi=2); t=s.new()
    s.hl(211,63,66,'metal',.5); s.hl(211,64,66,'metal',-.5); s.rect(208,61,3,6,'brass',.5); s.vl(208,61,6,'brass',1.5); s.px(209,63,'black',.5); s.rect(275,61,2,6,'brass',-.5)   # レールと、壁の受け金
    for x in range(254,275,4): s.px(x,62,'brass',.5); s.px(x,65,'brass',.5)
    for x in (222,236): s.px(x,65,'brass',-.5)                                                                 # あいた輪
    k=drape(s,253,275,66,112,'burg',.5,n=4,seed=3); s.rect(253,66,22,2,'burg',.5); s.hl(253,66,22,'burg',1.5)
    k2=drape(s,256,272,112,116,'burg',.5,n=4,seed=5); s.hl(255,112,18,'sand',.5); s.hl(255,113,18,'sand',-.5); s.px(263,114,'sand',.5); s.px(263,115,'sand',-.5)   # たばねたひも
    drape(s,254,276,116,130,'burg',-.5,n=4,seed=8)
    s.cast(t,3,1)
def p_mirror(s):
    """姿見: 木のわく(面取り)、鏡(向かいの暗い壁、電球、床と敷物)、ななめの光、ふちの曇り、台と足、角のスカーフ"""
    s.at(232,120,lo=2,hi=2); t=s.new()
    s.poly([(226,82),(229,80),(236,80),(239,82)],'wood',.5); s.hl(229,80,7,'wood',1.5)                         # 上のかざり
    s.rect(218,82,29,92,'wood',.5); s.hl(218,82,29,'wood',1.5); s.vl(218,83,91,'wood',1.5); s.vl(246,83,91,'wood',-.5); s.hl(218,173,29,'wood',-.5)
    s.rect(221,85,23,86,'wood',-.5); s.hl(221,170,23,'wood',.5); s.vl(243,86,85,'wood',.5)                     # 内がわの面取り
    for x,y in((219,84),(245,84),(219,171),(245,171)): s.px(x,y,'brass',.5)
    s.rect(222,86,21,84,'metal',-.5)                                                                           # 鏡: 向かいの暗い壁
    s.rect(222,86,21,12,'dark',1.5); s.hl(222,98,21,'metal',-1.5)                                              # 映った天井
    s.rect(222,146,21,24,'floor',.5); s.hl(222,146,21,'wood2',.5); s.poly([(222,156),(243,156),(243,164),(222,164)],'olive',.5); s.hl(222,157,21,'sand',.5); s.hl(222,163,21,'sand',.5)   # 映った床と敷物
    s.poly([(230,150),(243,148),(243,155),(233,155)],'floor',1.5)
    s.poly((224,90,230,97),'metal',.5,ell=True); s.rect(226,92,3,4,'lamp',1,True); s.rect(227,93,1,2,'lamp',3,True)   # 映った電球と、にじみ
    s.poly([(238,100),(242,100),(231,140),(227,140)],'metal',.5); s.poly([(235,112),(237,112),(231,134),(229,134)],'metal',1.5); s.line([242,116,236,140],'metal',.5)   # ガラスの光の筋
    s.vl(222,86,84,'dark',.5); s.hl(222,86,21,'dark',.5)
    for x,y,w in((240,168,3),(238,169,5),(223,166,2),(223,168,3),(240,88,3),(241,90,2),(223,88,2)): s.hl(x,y,w,'dark',1.5)   # ふちの曇り(銀がはげた所)
    s.rect(215,174,35,3,'wood',.5); s.hl(215,174,35,'wood',1.5); s.hl(215,176,35,'wood',-.5); s.rect(215,177,5,3,'wood',-.5); s.rect(245,177,5,3,'wood',-.5); s.vl(215,177,3,'wood',.5); s.vl(245,177,3,'wood',.5)
    # 角に掛けたスカーフ
    s.rect(236,81,7,2,'scarf',.5); s.hl(236,81,7,'scarf',1.5); s.poly([(238,83),(244,83),(245,100),(239,105)],'scarf',.5); s.vl(238,84,19,'scarf',1.5); s.vl(241,84,18,'scarf',-.5); s.vl(244,84,16,'scarf',-.5)
    s.hl(239,97,6,'tee',-.5); s.hl(239,99,5,'tee',-.5); s.px(239,105,'scarf',-.5); s.px(241,103,'scarf',-.5); s.px(243,102,'scarf',-.5)
    s.cast(t,6,2)
def p_boxes(s):
    """靴の箱5つ(ふた、札、つぶれた角、うす紙)と、上のスニーカー"""
    s.at(262,150,lo=1,hi=2); t=s.new()
    for i,(m,o,w) in enumerate((('sand',0,22),('ash',2,20),('brick',-1,22),('sand',1,21),('olive',0,20))):
        y=169-i*8; x=252+o; s.rect(x,y,w,8,m,.5); s.vl(x,y+3,5,m,1.5); s.vl(x+w-1,y+3,5,m,-.5)
        s.rect(x-1,y,w+2,3,m,.5); s.hl(x-1,y,w+2,m,1.5); s.hl(x,y+3,w,m,-1.5); s.vl(x+w,y+1,2,m,-.5)           # ふたと、その下の影
        s.rect(x+w-7,y+4,5,3,'paper',.5); s.hl(x+w-6,y+5,3,'dark',1.5)                                         # 札
        if i==1: s.rect(x+3,y+5,4,2,m,-.5)                                                                     # へこみ
        if i==2: s.poly([(x+2,y),(x+9,y),(x+7,y-2),(x+4,y-1)],'tee',.5); s.px(x+6,y-2,'tee',1.5)                # ずれたふたから、うす紙
    s.px(252,176,'sand',-.5); s.px(273,176,'sand',-.5)
    # スニーカー(ひもだけ新しい)
    s.poly([(254,136),(268,136),(268,133),(262,131),(259,127),(254,127)],'navy',1.5); s.vl(254,128,8,'navy',.5); s.hl(255,127,4,'navy',2.5); s.px(256,130,'metal',.5)   # 布の胴
    s.poly([(263,135),(268,135),(268,133),(265,132),(263,133)],'tee',.5); s.hl(264,132,3,'tee',1.5)                                                # ゴムのつま先
    s.hl(254,136,15,'tee',.5); s.hl(254,137,15,'tee',-.5); s.hl(256,136,10,'brick',.5); s.px(254,135,'tee',.5)                                     # 底
    for x,y in((259,128),(260,129),(261,130),(262,131)): s.px(x,y,'tee',1.5); s.px(x-1,y+1,'tee',1.5)                                            # 新しいひも
    s.px(258,126,'tee',1.5); s.px(257,125,'tee',1.5)
    s.cast(t,3,1)
def _fold(s,x,y,w,t,m,b,pants,r,top=False):
    """たたんだ1枚: 左が折り山(丸く明るい)、右が重なった切り口、下に重なりの影"""
    s.rect(x+1,y,w-2,t,m,b); s.rect(x,y+1,w,t-1,m,b); s.hl(x+1,y,w-2,m,b+1); s.hl(x,y+t-1,w,m,b-1); s.vl(x,y+1,t-2,m,b+1); s.px(x+w-1,y+1,m,b-1)
    if pants:
        s.vl(x+3,y+1,t-2,m,b-1); s.px(x+w-3,y+1,'must',.5) if r.rand()<.6 else None
        if top: s.rect(x+w-6,y,3,2,'knit',.5); s.px(x+5,y,'must',.5); s.px(x+8,y,'must',.5)                     # 革のパッチ、ベルト通し
    elif top: s.hl(x+w//2-2,y,5,m,b-1); s.hl(x+w//2-1,y,3,'dark',1.5); s.rect(x+w-4,y,2,2,'paper',1.5)          # えりぐりと、サイズの札
def p_shelf(s,r):
    """たたんだ服の棚: 側板、棚板4枚、背板(板の影がななめに落ちる)、シャツ、ズボン、靴、値札"""
    s.at(312,120,lo=1,hi=1); t=s.new()
    s.rect(277,72,70,106,'wood',.5); s.hl(277,72,70,'wood',1.5); s.rect(277,73,2,105,'wood',1.5); s.vl(279,75,100,'wood',-.5); s.vl(346,73,105,'wood',-.5); s.hl(277,74,70,'wood',-.5)
    s.rect(280,75,64,100,'wood2',.5)
    TEES=['tee','brick','olive','must','ash','scarf','navy','burg','sand','rainco']; PANTS=['denim','black','sand','olive','navy','shorts','denim','ash']
    for row in range(4):
        yb=97+row*25; y0=yb-22
        s.poly([(280,y0),(344,y0),(344,y0+3),(284,y0+4),(286,yb),(280,yb)],'wood2',-.5)                       # 背板に落ちる影(上の板と左の側板)
        for x in (301,322): s.vl(x,y0,22,'wood2',-.5)                                                           # 背板のつぎ目
        s.rect(277,yb,70,3,'wood',.5); s.hl(277,yb,70,'wood',1.5); s.hl(279,yb+2,66,'wood',-.5)
        x=281; last=None
        for j in range(3):
            w=18+r.randint(0,3); pants=row>=2; n=r.randint(2,5) if pants else r.randint(3,7); tt=4 if pants else 3; y=yb
            if row==1 and j==1: n=1                                                                            # 売れて減った山
            if row==3 and j==2: x+=w+2; continue                                                               # 下の段の右は靴
            for q in range(n):
                m=(PANTS if pants else TEES)[r.randint(8 if pants else 10)]
                while m==last: m=(PANTS if pants else TEES)[r.randint(8 if pants else 10)]
                last=m; o=r.randint(-1,2); ww=w-r.randint(0,3); y-=tt
                if y<yb-19: break
                _fold(s,x+o,y,ww,tt,m,1.5 if q==n-1 or y<yb-12 else .5,pants,r,top=(q==n-1 or y-tt<yb-19))
            x+=w+2
        s.rect(283+row*13%40,yb,7,5,'paper',.5); s.hl(283+row*13%40,yb,7,'paper',1.5); s.hl(284+row*13%40,yb+2,4,'brick',.5); s.px(285+row*13%40,yb+3,'dark',1.5)   # 棚板の値札(手書き)
    # 下の段の右: 革靴ひと組
    for x in (324,334):
        s.poly([(x,172),(x,168),(x+2,166),(x+5,166),(x+5,169),(x+8,170),(x+8,172)],'wood',1.5); s.hl(x+1,166,3,'wood',2.5); s.px(x+6,170,'wood',2.5); s.px(x+3,168,'black',.5); s.px(x+4,169,'cream',-.5)
    s.rect(277,175,70,3,'wood',-.5); s.hl(277,175,70,'wood',.5)
    s.cast(t,5,2); return t
def p_hats(s):
    """棚の上の帽子3つ: 中折れ、ベレー、かんかん帽"""
    s.at(312,66,lo=2,hi=2); t=s.new()
    # 中折れ帽(てっぺんのへこみ、リボン、そったつば)
    s.poly([(289,69),(299,69),(299,62),(297,60),(291,60),(289,62)],'knit',.5); s.vl(289,62,7,'knit',1.5); s.hl(291,60,3,'knit',1.5); s.px(290,61,'knit',1.5); s.rect(297,62,3,5,'knit',-.5); s.vl(294,60,3,'knit',-.5); s.px(295,60,'knit',-.5)
    s.rect(289,66,11,2,'burg',.5); s.hl(289,66,4,'burg',1.5); s.px(298,66,'burg',-.5); s.px(298,67,'burg',-.5)
    s.poly([(284,72),(304,72),(301,69),(287,69)],'knit',.5); s.hl(284,71,21,'knit',1.5); s.hl(288,69,12,'knit',-.5); s.px(284,70,'knit',1.5); s.px(304,70,'knit',.5)
    # ベレー
    s.poly((306,64,325,73),'brick',.5,ell=True); s.poly([(308,66),(312,64),(318,64),(314,66),(310,68)],'brick',1.5); s.poly([(316,70),(324,67),(324,71),(318,72)],'brick',-.5); s.rect(309,71,13,2,'brick',-.5); s.hl(309,72,13,'black',.5); s.px(315,63,'brick',1.5); s.px(315,62,'brick',.5)
    # かんかん帽(麦わらの編み目)
    s.poly([(326,72),(346,72),(343,70),(329,70)],'sand',.5); s.hl(327,71,19,'sand',1.5); s.rect(331,63,10,7,'sand',.5); s.hl(331,63,10,'sand',1.5); s.vl(331,64,3,'sand',1.5); s.vl(340,64,6,'sand',-.5)
    s.rect(331,67,10,2,'navy',1.5); s.hl(331,67,4,'navy',2.5); s.hl(331,70,10,'sand',-.5)
    for x in (329,335,341): s.px(x,72,'sand',-.5)
    s.cast(t,4,2)
def p_wall(s):
    """レジの奥の壁: 小さな棚、時計、貼り紙、隅の段ボール"""
    s.at(372,100,lo=1,hi=2); t=s.new()
    s.rect(358,104,30,2,'wood2',1.5); s.hl(358,104,30,'wood2',2.5); s.hl(358,106,30,'wood2',-.5)
    for x in (361,383): s.poly([(x,106),(x+2,106),(x+2,111)],'wood2',.5)                                       # 腕木
    for i,(m,w) in enumerate((('scarf',22),('burg',20),('sand',23),('navy',19))):
        x=361+(i*3)%4; y=101-i*3; s.rect(x,y,w,3,m,.5); s.hl(x+1,y,w-2,m,1.5); s.hl(x,y+2,w,m,-.5); s.px(x+w-1,y+1,m,1.5)
    s.rect(383,96,4,8,'metal',.5); s.hl(383,96,4,'brass',.5); s.vl(386,97,7,'metal',1.5); s.px(384,100,'brick',.5); s.px(385,102,'cream',.5); s.px(384,102,'navy',1.5)   # ボタンのびん
    s.cast(t,-2,2)
    # 時計
    t=s.new(); s.poly((364,60,382,78),'brass',.5,ell=True); s.poly((365,61,381,77),'brass',-.5,ell=True); s.poly((366,62,380,76),'paper',.5,ell=True)
    k=E((366,62,380,76))&~E((367,64,382,79)); s.addk(k,-1)                                                     # ふちが落とす影
    for x,y in((373,63),(373,75),(367,69),(379,69)): s.px(x,y,'black',.5)
    s.line([373,69,373,65],'black',.5); s.line([373,69,377,71],'black',.5); s.px(373,69,'brick',.5); s.line([377,62,380,65],'brass',1.5); s.px(381,67,'brass',1.5)
    s.cast(t,-3,2)
    # 貼り紙(びょう、折り目、めくれた角)
    s.lv(1); t=s.new()
    s.rect(442,66,26,36,'paper',.5); s.poly([(442,66),(462,66),(442,92)],'paper',1.5); s.hl(442,83,26,'paper',-.5)                    # 傘の灯りがななめに当たる。折り目
    s.poly((448,70,462,84),'brick',1.5,ell=True); s.poly([(449,78),(462,78),(461,82),(456,84),(451,83)],'brick',.5); s.hl(446,89,18,'dark',1.5); s.hl(446,93,12,'dark',1.5); s.hl(446,97,15,'brick',.5)
    s.poly([(463,102),(468,102),(468,96)],'paper',1.5); s.line([463,102,468,96],'paper',-1.5); s.rect(454,64,3,3,'brass',1.5); s.px(455,65,'brass',2.5); s.px(442,101,'paper',-1.5)
    s.cast(t,3,2)
    # 段ボール2つと、はみ出たセーター
    s.at(468,150,lo=1,hi=1); t=s.new()
    s.rect(459,150,21,28,'sand',.5); s.hl(459,150,21,'sand',1.5); s.vl(459,151,27,'sand',1.5); s.rect(468,150,2,28,'cream',-.5); s.rect(461,158,6,3,'dark',1.5); s.poly([(459,178),(480,178),(480,168),(459,174)],'sand',-.5)
    s.rect(472,156,6,4,'paper',-.5); s.hl(473,157,4,'dark',1.5)
    s.rect(461,128,19,22,'sand',.5); s.hl(461,128,19,'sand',1.5); s.vl(461,129,21,'sand',1.5); s.rect(465,134,9,5,'paper',-.5); s.hl(466,136,6,'dark',1.5); s.hl(461,149,19,'sand',-.5); s.poly([(461,150),(480,150),(480,142),(461,147)],'sand',-.5)
    s.poly([(459,128),(463,124),(464,128)],'sand',1.5); s.poly([(476,128),(480,123),(480,128)],'sand',-.5)     # あいたふた
    s.poly([(462,128),(478,128),(476,122),(470,124),(465,121)],'ash',.5); s.line([465,121,470,124,476,122],'ash',1.5); s.vl(468,124,4,'ash',-.5); s.vl(473,124,4,'ash',-.5); s.poly([(462,128),(466,128),(465,134),(462,133)],'ash',.5); s.vl(462,129,4,'ash',1.5)
    s.cast(t,-3,1)
def p_lamp(s):
    """レジの上の小さな灯り(ほうろうの傘)"""
    lx=LX; s.lv(1); s.new()
    s.line([lx,9,lx,52],'black',1.5); s.rect(lx-2,9,5,2,'dark',1.5); s.rect(lx-2,50,5,4,'brass',.5); s.hl(lx-2,50,5,'brass',1.5); s.hl(lx-2,52,5,'brass',-.5)
    s.poly([(lx-9,62),(lx+9,62),(lx+4,53),(lx-4,53)],'olive',.5); s.poly([(lx+2,53),(lx+4,53),(lx+9,62),(lx+4,62)],'olive',-.5); s.poly([(lx-4,53),(lx-2,53),(lx-5,62),(lx-9,62)],'olive',1.5)
    s.hl(lx-9,61,19,'olive',1.5); s.vl(lx-5,55,5,'olive',2.5); s.rect(lx-4,62,9,2,'lamp',3,True); s.rect(lx-2,64,5,1,'lamp',2,True)
def p_counter(s):
    """レジ台。天板(ふちの丸み)、前の板(わくと鏡板3枚)、巾木、貼り紙、ステッカー、ひざのすれ"""
    x0,y0,w0,h0=FRONT; s.new()
    s.free(); s.rect(x0,y0,w0,4,'wood',1.5); s.hl(x0,y0,w0,'wood',2.3); s.hl(x0,y0+3,w0,'wood',.2)            # 天板は灯りまかせ(傘の下だけ明るい)
    s.lv(1); s.rect(x0+2,y0+4,w0-4,h0-5,'wood',.5); s.hl(x0+2,y0+4,w0-4,'wood',-.5); s.hl(x0+2,y0+5,w0-4,'wood',-.5)   # ひさしの影
    s.vl(x0+2,y0+6,h0-7,'wood',1.5); s.vl(x0+w0-3,y0+6,h0-7,'wood',-.5)
    for i,x in enumerate((x0+5,x0+38,x0+71)):
        s.sink(x,y0+8,29,18,'wood',-.5,lit='l'); s.rect(x+3,y0+11,23,12,'wood',1.5); s.hl(x+3,y0+22,23,'wood',.5); s.vl(x+25,y0+11,12,'wood',.5)
        for xx in (x+10,x+18): s.vl(xx,y0+12,10,'wood',.5)                                                     # 板目
    s.rect(x0+2,y0+h0-6,w0-4,5,'wood2',.5); s.hl(x0+2,y0+h0-6,w0-4,'wood2',1.5); s.hl(x0+2,y0+h0-2,w0-4,'wood2',-.5)
    for x,n in((x0+12,5),(x0+50,8),(x0+80,4)): s.hl(x,y0+h0-4,n,'wood2',1.5)                                   # けり跡
    # 貼り紙(テープどめ)
    s.rect(368,157,17,13,'cream',1.5); s.hl(368,157,17,'cream',2.5); s.hl(368,169,17,'cream',.5); s.hl(371,160,11,'brick',1.5); s.hl(371,163,8,'dark',1.5); s.hl(371,166,10,'dark',1.5); s.rect(375,156,3,2,'tee',1.5); s.poly([(382,170),(385,170),(385,167)],'cream',2.5)
    # ステッカー(重ね貼り、はがれかけ)
    s.rect(420,158,12,8,'scarf',1.5); s.hl(420,158,12,'scarf',2.5); s.poly((423,160,429,165),'tee',.5,ell=True); s.rect(435,161,9,7,'must',1.5); s.hl(437,164,5,'black',.5); s.px(443,161,'wood',.5)
    s.rect(424,164,10,6,'paper',1.5); s.hl(425,166,7,'brick',.5); s.hl(425,168,5,'dark',1.5); s.poly([(424,170),(427,170),(424,167)],'paper',2.5)
    s.rect(398,167,6,1,'wood',1.5); s.rect(402,165,4,1,'wood',1.5)           # ひざの当たる所のすれ
def p_radio(s):
    """ラジカセ: 取っ手、アンテナ、ボタン、スピーカー2つ、カセットの窓(手書きのラベル)、目盛り"""
    s.at(374,135,lo=1,hi=2); s.new()
    s.line([363,130,366,124,384,124,387,130],'metal',.5); s.hl(367,124,17,'metal',1.5); s.line([386,131,389,116],'metal',1.5); s.px(389,115,'metal',2.5)
    s.rect(360,130,29,16,'metal',.5); s.hl(360,130,29,'metal',1.5); s.vl(388,131,15,'metal',1.5); s.vl(360,131,15,'metal',-.5); s.rect(360,130,29,3,'black',1.5); s.hl(360,145,29,'metal',-.5)
    for x in range(363,386,4): s.rect(x,129,2,2,'metal',1.5); s.px(x,130,'metal',.5)
    s.px(383,129,'brick',1.5)
    for cx in (364,384):
        s.poly((cx-4,134,cx+4,142),'black',1.5,ell=True); s.poly((cx-3,135,cx+3,141),'black',.5,ell=True); s.poly((cx-1,137,cx+1,139),'metal',.5,ell=True); s.px(cx+2,135,'metal',1.5); s.px(cx+3,136,'metal',1.5); s.px(cx-3,140,'black',-.5)
    s.rect(369,134,11,7,'dark',1.5); s.hl(369,134,11,'black',.5); s.rect(370,135,9,2,'cream',-.5); s.px(372,135,'brick',.5); s.px(374,136,'dark',.5); s.px(376,135,'dark',.5)     # カセットの窓と、手書きのラベル
    s.rect(371,137,7,2,'vu',1.4,True); s.px(372,139,'paper',.5); s.px(376,139,'paper',.5)
    s.rect(370,142,9,2,'brass',.5); s.px(375,142,'brick',1.5); s.px(375,143,'brick',1.5); s.rect(361,145,3,1,'black',.5); s.rect(385,145,3,1,'black',.5)
def p_register(s):
    """レジ: ほうろうの箱、表示窓、キー3段、引き出し、レバー、レシート、値札の束"""
    s.at(441,134,lo=2,hi=2); s.new()
    s.rect(428,130,26,16,'brick',.5); s.hl(428,130,26,'brick',1.5); s.vl(428,131,15,'brick',1.5); s.vl(453,131,15,'brick',-.5)
    s.poly([(428,130),(454,130),(450,122),(432,122)],'brick',.5); s.poly([(428,130),(432,122),(434,122),(431,130)],'brick',1.5); s.hl(432,122,19,'brick',1.5); s.poly([(451,122),(454,130),(451,130),(449,123)],'brick',-.5)
    s.rect(434,123,14,6,'black',.5); s.rect(435,124,12,4,'teal',2,True); s.px(436,125,'teal',4,True); s.px(437,125,'teal',4,True)
    for y in (132,135,138):
        for x in range(431,451,4): s.rect(x,y,2,2,'cream',.5); s.px(x,y,'cream',1.5); s.px(x+1,y+1,'cream',-.5)
    s.px(447,138,'brick',2.5); s.px(448,138,'brick',2.5)
    s.rect(428,141,26,5,'brick',-.5); s.hl(428,141,26,'brick',-1.5); s.rect(438,143,7,1,'metal',1.5); s.px(431,143,'brass',.5)   # 引き出し
    s.rect(454,134,2,6,'metal',.5); s.vl(455,134,6,'metal',1.5); s.rect(455,131,3,3,'black',1.5); s.px(456,131,'metal',.5)
    s.rect(439,116,5,6,'paper',1.5); s.hl(439,116,5,'paper',2.5); s.hl(440,118,3,'dark',1.5); s.hl(440,120,2,'dark',1.5); s.px(443,117,'paper',.5)                   # レシート
    s.rect(446,143,10,3,'paper',.5); s.hl(446,143,10,'paper',1.5); s.px(447,144,'brick',.5); s.vl(455,143,3,'paper',-.5)                                             # 値札の束
    s.rect(355,139,4,7,'tee',-.5); s.vl(355,139,7,'tee',-1.5); s.hl(355,139,4,'tee',.5); s.line([356,138,355,133],'brick',.5); s.line([358,138,359,134],'navy',1.5); s.px(357,136,'must',.5); s.px(357,137,'must',.5)   # ペン立て
def draw():
    L=light(); s=SF(L); r=np.random.RandomState(11)
    p_room(s,r); p_rug(s)
    p_door(s); p_sign(s); p_umbrella(s)
    tf=p_rackframe(s); p_trunk(s); p_boots(s)
    ids,hooks=p_garments(s,r); tr=p_raincoat(s); p_pipe(s,hooks)
    p_bulb(s); p_curtain(s); p_mirror(s); p_boxes(s); p_shelf(s,np.random.RandomState(11)); p_hats(s); p_wall(s); p_lamp(s)
    p_radio(s); p_register(s); p_counter(s)
    # ── 影。服は壁に左下へ影を落とす(電球は右上)。ラックの下は服の影の中
    s.cast(ids+[tr],-3,3); s.shw|=R(64,128,208,FL); s.shw2|=R(64,146,208,FL)
    s.shw|=R(0,31,W,33)|R(48,46,51,FL)                                                                         # 長押の下、ドアの枠のわき
    fl=lambda q: P(q)&(Y>=FL)
    for q in ([(56,176),(214,176),(222,184),(50,184)],[(215,180),(250,180),(266,188),(226,188)],[(251,178),(348,178),(364,187),(266,187)],
              [(352,181),(460,181),(468,187),(360,187)],[(46,177),(59,177),(52,183),(34,183)],[(458,178),(480,178),(480,186),(464,186)],[(2,174),(48,174),(48,176),(2,176)]):
        s.shw|=fl(q)
    for x0,x1,y in ((58,214,176),(213,252,179),(250,348,178),(352,460,180),(47,60,177),(458,480,178)): s.shw2|=R(x0,y,x1,y+2)   # 接地の影
    m=s.bake()[:,:FW]
    # ドアの下の床だけ、通りの青を少し混ぜる(面で置きかえ、端だけ細い市松)
    sk=(Y-FL)*.5; T=((Y>=FL+2)*((X>12+sk)&(X<38+sk))*np.clip(1-(Y-FL)/30,0,1))[:,:FW]
    k=T>.55; k=(k|(grow(k,2)&(T>.3)&CK[:,:FW]))&(s.m[:,:FW]==START['floor']); m[k]=START['navy']+np.clip((m[k]-1)%5+1,0,4)
    return s,L,m
def front(m):
    x,y,w,h=FRONT; f=np.zeros_like(m); f[y:y+4,x:x+w]=m[y:y+4,x:x+w]; f[y+4:y+h-1,x+2:x+w-2]=m[y+4:y+h-1,x+2:x+w-2]; return f   # 天板と、その下の箱だけ
if __name__=='__main__':
    import sys,json,os
    s,L,m=draw()
    if len(sys.argv)>1 and sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); from fine_rooms import fine; m=fine('furugi',m); save(m,O+'/furugi.png'); save(front(m),O+'/furugi_front.png'); json.dump(INFO,open(O+'/furugi.json','w'),separators=(',',':'))
        print(m.shape,int(m.min()),int(m.max()),json.dumps(INFO)); sys.exit()
    D='/private/tmp/claude-503/s/627999617983/scratchpad/ama/furugi'; os.makedirs(D,exist_ok=True); out=sys.argv[1] if len(sys.argv)>1 else D+'/furugi.png'; full=m.copy()
    if len(sys.argv)>2:
        for n,x,y,w,h in THINGS: full[y,x:x+w]=full[y+h-1,x:x+w]=START['neon']+3; full[y:y+h,x]=full[y:y+h,x+w-1]=START['neon']+3
    view(full,3).save(out); view(front(m),3).save(os.path.splitext(out)[0]+'_front.png'); print(out,int(m.min()),int(m.max()))
