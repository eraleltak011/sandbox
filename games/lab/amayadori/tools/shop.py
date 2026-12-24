"""店内の背景。材質番号の絵を「塗り→灯りで段を決める→ディザ」で描く。店の幅 960×216。"""
from palette import *
from PIL import ImageDraw
W,H=960,216; FL=172                                 # 壁と床の境目
rng=np.random.RandomState(21); BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
class Scene:
    def __init__(s):
        s.m=np.zeros((H,W),int); s.b=np.zeros((H,W)); s.fix=np.zeros((H,W),bool)   # 材質 / 地の明るさ(段) / 灯りを受けない
    def rect(s,x,y,w,h,m,b=0,fix=False): X0,Y0=max(0,x),max(0,y); s.m[Y0:max(0,y+h),X0:max(0,x+w)]=START[m]; s.b[Y0:max(0,y+h),X0:max(0,x+w)]=b; s.fix[Y0:max(0,y+h),X0:max(0,x+w)]=fix
    def poly(s,pts,m,b=0,fix=False,ell=False):
        im=Image.new('1',(W,H)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if ell else d.polygon(pts,fill=1)); k=np.array(im); s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix
    def line(s,pts,m,b=0,w=1,fix=False):
        im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); k=np.array(im); s.m[k]=START[m]; s.b[k]=b; s.fix[k]=fix
    def bake(s,light):
        v=s.b+np.where(s.fix,0,light); lv=np.clip(np.floor(v+BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]*np.where(s.fix,0,.62)),0,4).astype(int); return np.where(s.m>0,s.m+lv,0)
Y,X=np.mgrid[0:H,0:W].astype(float)
SPINES=['must','burg','navy','teal','paper','rust','cream','denim','plant','black','stock','brass','neon','wall2']
def spines(s,x,y,w,h,b=.2):
    i=x
    while i<x+w:
        k=min(int(rng.choice([1,1,2,2,3])),x+w-i); m=SPINES[rng.randint(len(SPINES))]; t=rng.randint(0,3) if rng.rand()<.35 else 0; bb=b+rng.uniform(-.5,.5)
        s.rect(i,y+t,k,h-t,m,bb)
        if k>1 and rng.rand()<.6: s.rect(i,y+t+rng.randint(3,max(4,h-6)),k,rng.randint(1,4),'paper',b+.3)
        i+=k
        if rng.rand()<.1: s.rect(i,y,1,h,'dark',0); i+=1
def shelf(s,x,y,w,rows,rh=26,b=.0):
    s.rect(x-3,y-3,w+6,rows*rh+5,'wood',b-.1); s.rect(x-3,y-3,w+6,1,'wood',b+1.1); s.rect(x,y,w,rows*rh,'dark',.2)
    for r in range(rows):
        yy=y+r*rh; c=x
        while c<x+w: q=min(rng.randint(34,60),x+w-c); spines(s,c,yy+3,q-2,rh-6,b); s.rect(c+q-2,yy,2,rh-3,'wood',b+.2); c+=q
        s.rect(x-3,yy+rh-3,w+6,3,'wood',b+.3); s.rect(x-3,yy+rh-3,w+6,1,'wood',b+1.4)
def pendant(s,x,y): s.line([x,0,x,y],'dark',1); s.poly([(x-9,y+7),(x+9,y+7),(x+4,y),(x-4,y)],'brass',.6); s.rect(x-9,y+7,19,1,'brass',2.6); s.rect(x-4,y+8,9,3,'lamp',3.6,True); s.rect(x-2,y+11,5,1,'lamp',3,True)
SLOTS=[(368+i*37,44) for i in range(4)]+[(368+i*37,84) for i in range(4)]     # 壁に飾る8枚
def draw():
    s=Scene()
    # 壁と床
    s.rect(0,0,W,FL,'wall',.35); s.rect(0,0,W,9,'dark',.6); s.rect(0,9,W,2,'wood',.4)
    for x in range(0,W,16): s.rect(x,130,1,FL-130,'wall',-.3)
    s.rect(0,126,W,4,'wood',.3); s.rect(0,126,W,1,'wood',1.1); s.rect(0,FL-6,W,6,'wood',-.1); s.rect(0,FL-6,W,1,'wood',.7)
    s.rect(560,11,400,FL-17,'wall2',.2); s.rect(560,126,400,4,'wood',.3); s.rect(560,126,400,1,'wood',1.1)
    s.rect(0,FL,W,H-FL,'floor',.35)
    yy=FL; k=0
    for hh in (4,6,8,11,15):
        s.rect(0,yy,W,1,'floor',-.5); off=(k*53)%90
        for x in range(-off,W,97+k*13): xx=int(480+(x-480)*1.0); s.rect(xx,yy,1,hh,'floor',-.4)
        for _ in range(26): x=rng.randint(0,W-40); s.rect(x,yy+rng.randint(1,hh),rng.randint(8,36),1,'floor',.7)
        yy+=hh; k+=1
    # 入口のドア(左)と大きな窓。ガラスの向こうは別の絵(透明)
    s.rect(24,34,62,FL-34,'wood',.4); s.rect(24,34,62,1,'wood',1.6); s.m[42:140,32:78]=0; s.rect(32,140,46,FL-146,'wood',-.1); s.rect(36,144,38,FL-154,'wood',.6); s.rect(70,104,3,16,'brass',2); s.rect(32,88,46,2,'wood',.8)
    s.rect(24,FL-4,62,4,'brass',.4); s.rect(98,30,228,102,'wood',.3); s.rect(98,30,228,1,'wood',1.5); s.m[37:124,104:320]=0
    for x in (175,247): s.rect(x,37,4,87,'wood',.4); s.rect(x,37,1,87,'wood',1.3)
    s.rect(98,124,228,3,'wood',1.2)
    # 窓の下のベンチ
    s.rect(112,160,200,5,'wood',.8); s.rect(112,160,200,1,'wood',1.8)
    for x in (118,208,298): s.rect(x,165,5,FL-165+5,'wood',0)
    s.rect(112,154,200,6,'burg',.9); s.rect(112,154,200,1,'burg',2)
    for x in (152,192,232,272): s.rect(x,154,1,6,'burg',0)
    # 傘立て
    s.rect(90,148,16,FL-146,'metal',.2); s.rect(90,148,16,1,'metal',1.6); s.line([94,150,91,124],'navy',1.6,3); s.line([99,150,101,120],'rust',1.4,3); s.line([91,124,89,122,88,125],'wood',2,1); s.line([101,120,103,118,104,121],'wood',2,1)
    # レコードの箱(3台)と、壁の8枚
    for j in range(3):
        x=344+j*62; s.rect(x,138,58,FL-138+6,'wood',.3); s.rect(x,138,58,1,'wood',1.8); s.rect(x+2,146,54,1,'wood',-.4); s.rect(x+2,162,54,1,'wood',-.4)
        for q in range(5):
            m=SPINES[rng.randint(len(SPINES))]; s.rect(x+3+q*11,124+q%2,10,14-q%2,m,.9); s.rect(x+3+q*11,124+q%2,10,1,m,2)
            s.rect(x+5+q*11,128,6,5,'paper' if q%2 else 'cream',.7)
        s.rect(x+17,150,24,7,'cream',.9); s.rect(x+20,153,18,1,'dark',1)
    s.rect(360,76,156,2,'wood',1.4); s.rect(360,116,156,2,'wood',1.4)
    for x,y in SLOTS: s.rect(x-1,y-1,32,33,'dark',.1); s.rect(x,y,30,30,'dark',.8)
    # レジ台とプレーヤー
    shelf(s,566,30,166,3,30,.1)
    s.rect(556,134,190,FL-134+8,'wood',.5); s.rect(552,130,198,5,'wood',1.4); s.rect(552,130,198,1,'wood',2.6)
    for x in range(562,744,30): s.rect(x,140,26,FL-136,'wood',.1); s.rect(x,140,26,1,'wood',-.5); s.rect(x,140,1,FL-136,'wood',-.5)
    # ターンテーブル(天板は少し見下ろし)
    s.rect(612,121,62,9,'wood',1.7); s.rect(612,121,62,1,'wood',3); s.poly((618,115,662,126),'metal',1.2,ell=True); s.poly((619,114,661,124),'black',.8,ell=True); s.rect(614,130,6,2,'dark',0); s.rect(666,130,6,2,'dark',0)
    # アンプ
    s.rect(690,112,48,18,'metal',.7); s.rect(690,112,48,1,'metal',2.4); s.rect(694,116,17,9,'vu',1.6,True); s.rect(714,116,17,9,'vu',1.6,True); s.rect(733,116,3,3,'brass',2); s.rect(733,122,3,3,'brass',2)
    # レジ
    s.rect(566,112,30,18,'rust',.7); s.rect(566,112,30,1,'rust',2); s.poly([(566,112),(596,112),(592,102),(570,102)],'rust',.4); s.rect(573,104,16,6,'teal',2.2,True); s.rect(570,118,22,1,'dark',0)
    # 右: スピーカー、ソファ、床置きランプ、ポスター、植物、階段
    for x in (764,900): s.rect(x,84,36,FL-84+4,'wood',.2); s.rect(x,84,36,1,'wood',1.6); s.rect(x+3,87,30,FL-90,'dark',.5); s.poly((x+6,122,x+30,146),'black',1.4,ell=True); s.poly((x+10,126,x+26,142),'metal',.4,ell=True); s.poly((x+15,131,x+21,137),'black',2,ell=True); s.poly((x+10,96,x+26,112),'black',1.4,ell=True); s.poly((x+15,101,x+21,107),'metal',.8,ell=True); s.rect(x+12,154,12,2,'brass',1.2)
    s.rect(812,120,80,32,'scarf',.4); s.rect(812,120,80,1,'scarf',1.8); s.rect(808,132,10,34,'scarf',.7); s.rect(886,132,10,34,'scarf',.7); s.rect(808,132,10,1,'scarf',2); s.rect(886,132,10,1,'scarf',2); s.rect(818,144,68,12,'scarf',.9); s.rect(818,144,68,1,'scarf',2.2); s.rect(852,121,1,34,'scarf',-.3); s.rect(818,156,68,10,'scarf',.1)
    for x in (812,888): s.rect(x,166,4,8,'wood',.8)
    s.rect(828,30,48,70,'wood',.3); s.rect(830,32,44,66,'cream',1.2); s.poly((838,40,866,68),'rust',1.4,ell=True); s.poly([(830,98),(830,80),(846,66),(858,78),(874,62),(874,98)],'navy',1.2); s.poly([(830,98),(830,90),(850,82),(874,92),(874,98)],'teal',1.3); s.rect(836,36,22,2,'dark',.6)
    s.line([946,FL+4,946,70],'brass',1,2); s.poly([(930,72),(958,72),(952,52),(936,52)],'lamp',2.6,True); s.rect(930,71,29,2,'lamp',4,True); s.rect(938,FL+3,16,3,'brass',.8)
    # ネオンの看板(丸い盤と雨の線)
    s.poly((342,18,366,42),'dark',0,ell=True); 
    for r,m in((11,'neon'),(4,'teal')): 
        k=np.abs(np.hypot(X-354,Y-30)-r)<.7; s.m[k]=START[m]; s.b[k]=3.2; s.fix[k]=True
    # 時計・天井のダクト
    s.poly((534,26,552,44),'cream',1.4,ell=True); s.poly((536,28,550,42),'paper',2,ell=True); s.line([543,35,543,30],'black',0); s.line([543,35,547,37],'black',0)
    for x in (398,470,642,790): pendant(s,x,20 if x!=642 else 16)
    # 植木
    s.poly([(744,FL+6),(762,FL+6),(764,FL-10),(742,FL-10)],'rust',.6)
    for a in range(11): t=-1.57+(a-5)*.27; L=26+(a*7)%15; x1=753+np.cos(t)*L; y1=FL-12+np.sin(t)*L; s.poly([(752,FL-10),(x1-3,y1+5),(x1,y1),(x1+3,y1+6),(755,FL-10)],'plant',.4+(a%3)*.5)
    # 灯り
    L=np.zeros((H,W))
    def cone(cx,cy,r,p,sq=1.0): d=np.hypot((X-cx),(Y-cy)*sq); np.add(L,p*np.clip(1-d/r,0,1)**1.4,out=L)
    for x,y in((398,34),(470,34),(642,30),(790,34)):
        cone(x,y+30,96,1.9,.75); g=np.clip(1-np.abs(X-x)/(8+(Y-y)*.62),0,1)*np.clip((Y-y)/30,0,1)*(Y>y); L+=g*.75; e=np.hypot((X-x)/84,(Y-196)/18); L+=(Y>=FL)*np.clip(1-e,0,1)*2.0
    cone(946,66,86,2.6); e=np.hypot((X-930)/70,(Y-196)/18); L+=(Y>=FL)*np.clip(1-e,0,1)*1.8; cone(354,30,46,.9)
    for x0,x1 in((36,76),(108,172),(180,244),(252,316)): sk=(Y-FL)*1.3; L+=(Y>=FL+3)*((X>x0+sk)&(X<x1+sk))*np.clip(1-(Y-FL)/60,0,1)*.85
    L-=np.clip((26-Y)/26,0,1)*.6; L=L*1.35+.95; return s,L,s.bake(L)
def city():
    """窓の外。雨の夜の通り。320×110"""
    w,h=320,110; m=np.zeros((h,w),int); y,x=np.mgrid[0:h,0:w]; r=np.random.RandomState(8); D=BAY[y%4,x%4]
    g=np.clip(np.floor(.4+y/h*2.6+D),0,4).astype(int); m[:]=START['night']+g
    for z,(b,mat) in enumerate(((52,'night'),(30,'navy'))):
        i=-6
        while i<w:
            bw=r.randint(22,46); top=r.randint(12+z*18,40+z*22); m[top:,max(0,i):i+bw]=START[mat]+(1 if z==0 else 0)
            for wy in range(top+4,h-22,6):
                for wx in range(max(0,i)+3,min(w,i+bw)-3,5):
                    if r.rand()<(.22 if z==0 else .4): m[wy:wy+3,wx:wx+2]=START[['lamp','teal','lamp','neon'][r.randint(4)]]+r.randint(1,3 if z==0 else 4)
            i+=bw+r.randint(-4,8)
    for bx,by,bw,bh,mat in((52,46,9,34,'neon'),(148,38,26,10,'teal'),(214,52,8,30,'lamp'),(276,42,22,9,'neon')):
        m[by-1:by+bh+1,bx-1:bx+bw+1]=START['black']; m[by:by+bh,bx:bx+bw]=START[mat]+1; q=max(bw,bh); 
        for t in range(3,q-3,6):
            if bh>bw: m[by+t:by+t+4,bx+2:bx+bw-2]=START[mat]+3
            else: m[by+2:by+bh-2,bx+t:bx+t+4]=START[mat]+3
    m[92:]=START['night']+1
    for yy in range(92,h):                               # 濡れた路面の映り込み
        k=92-int((yy-92)*2.6)-2; off=int(2*np.sin(yy*1.3)); src=np.roll(m[max(0,k)],off); lit=(src>=START['lamp'])&(src<START['skinA']); m[yy]=np.where(lit&(r.rand(w)<.75),src-((src-1)%5>1),m[yy]-(yy%3==0))
    return m
def jackets():
    """60×60 のジャケット8枚。並びは曲の番号順"""
    out=[]
    def new(m,l): s=np.full((60,60),START[m]+l); return s
    def P(j,pts,m,l,e=False):
        im=Image.new('1',(60,60)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if e else d.polygon(pts,fill=1)); j[np.array(im)]=START[m]+l
    def R(j,x,y,w,h,m,l): j[max(0,y):y+h,max(0,x):x+w]=START[m]+l
    y,x=np.mgrid[0:60,0:60]; D=np.tile(BAY,(15,15))
    j=new('must',3); j[:]=START['rust']+np.clip(np.floor(2+y/20+D),2,4).astype(int); P(j,(16,12,44,40),'lamp',3,True); R(j,0,34,60,26,'scarf',1)          # 夕凪
    for k in range(9): w=30-k*2+(k%2)*8; R(j,30-w//2,35+k*2,w,1,'lamp',3 if k<4 else 2)
    P(j,[(0,60),(0,50),(26,47),(60,54),(60,60)],'black',1); R(j,30,46,14,4,'paper',4); R(j,33,43,7,3,'paper',3); R(j,32,49,3,2,'black',0); R(j,40,50,3,2,'black',0); out.append(j)
    j=new('burg',1); c=np.hypot(x-30,y-27); a=np.arctan2(y-27,x-30); j[((a*8/np.pi).astype(int)%2==0)&(c>16)]=START['neon']+1; q=c<17; u=np.floor(np.arcsin(np.clip((y-27)/17,-1,1))*5); v=np.floor(np.arcsin(np.clip((x-30)/np.maximum(np.sqrt(np.maximum(289-(y-27)**2,1)),1),-1,1))*5)      # ミラーボール
    j[q]=(START['metal']+((u*3+v*5+u*v)%4+1).astype(int))[q]; R(j,29,0,2,10,'metal',2); 
    for px,py in((21,19),(38,31),(26,36)): R(j,px,py-2,1,5,'paper',4); R(j,px-2,py,5,1,'paper',4)
    R(j,0,52,60,8,'black',0); R(j,6,55,48,2,'neon',3); out.append(j)
    j=new('night',1); R(j,20,10,22,44,'paper',2); R(j,20,10,22,1,'paper',4); R(j,20,26,22,1,'paper',0); R(j,38,16,1,7,'paper',0); R(j,38,30,1,10,'paper',0); R(j,41,10,1,44,'paper',1); P(j,[(20,54),(42,54),(56,60),(2,60)],'night',3); R(j,20,26,1,28,'lamp',4); R(j,19,27,1,26,'lamp',2); out.append(j)       # 冷蔵庫
    j=new('paper',3); P(j,(8,12,52,56),'denim',3,True); j[36:]=START['paper']+3                                                                          # 青い傘
    for k in range(4): P(j,(8+k*11,31,19+k*11,41),'paper',3,True)
    P(j,[(30,12),(19,35),(30,33)],'denim',2); P(j,[(30,12),(41,35),(47,30)],'denim',4); R(j,30,8,1,42,'black',1); R(j,25,50,6,1,'black',1); R(j,25,47,1,3,'black',1)
    for px,py in((6,8),(14,4),(48,6),(54,18),(4,24),(56,34)): R(j,px,py,1,4,'denim',2)
    out.append(j)
    j=new('plant',3)                                                                                                                                     # 団地
    for k in range(3): 
        bx=4+k*19; R(j,bx,14-k%2*6,16,46,'cream',3); R(j,bx+14,14-k%2*6,2,46,'cream',1)
        for r in range(7):
            for q in range(3): R(j,bx+2+q*4,18-k%2*6+r*6,3,3,['navy','lamp','rust','navy'][(r*3+q+k*5)%4],2)
    P(j,(36,2,48,14),'neon',3,True); R(j,0,54,60,6,'rust',2); out.append(j)
    j=new('teal',0)                                                                                                                                      # 雨だれ
    c=np.hypot((x-30)*.8,(y-44)*2.4); j[(c%9<2.2)&(c<40)]=START['teal']+3; P(j,(24,20,36,34),'must',3,True); P(j,[(30,6),(25,24),(35,24)],'must',3); R(j,27,24,2,5,'must',4); R(j,0,0,60,3,'plant',3); R(j,0,3,60,2,'must',3); R(j,0,5,60,2,'rust',3); out.append(j)
    j=new('neon',0); st=np.random.RandomState(4)                                                                                                         # 星くずテレビ
    for _ in range(34): R(j,st.randint(60),st.randint(60),1,1,'paper',st.randint(2,5))
    R(j,10,18,40,30,'rust',2); R(j,10,18,40,1,'rust',4); R(j,14,22,26,21,'teal',1); j[22:43,14:40]=START['teal']+np.clip(((x[22:43,14:40]+y[22:43,14:40])//3)%4+1,0,4); R(j,43,24,4,3,'brass',4); R(j,43,30,4,3,'brass',3); R(j,16,48,3,5,'black',1); R(j,41,48,3,5,'black',1); 
    for a,b0 in(((30,18),(20,4)),((30,18),(42,6))): im=Image.new('1',(60,60)); ImageDraw.Draw(im).line([a,b0],fill=1); j[np.array(im)]=START['metal']+4
    out.append(j)
    j=new('navy',1); j[:]=START['navy']+np.clip(np.floor(3.2-y/22+D),0,3).astype(int); P(j,(6,24,48,46),'denim',3,True); P(j,[(40,32),(56,18),(58,24),(52,30),(57,38),(50,40)],'denim',3); P(j,(8,35,42,47),'paper',2,True); R(j,16,33,4,1,'black',0); P(j,(44,4,54,14),'lamp',4,True); P(j,(41,3,50,12),'navy',3,True)  # ねむる鯨
    for px,py in((18,8),(10,14),(30,12),(34,5)): R(j,px,py,1,1,'paper',4)
    out.append(j); return out
def save(m,f): Image.fromarray(m.astype('u1'),'L').save(f,optimize=True)
def logo():
    """題字。文字を小さく描いて二値にする"""
    from PIL import ImageFont
    F='/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc'; o=np.zeros((74,150),int)
    def put(t,size,x,y,m,l,sx=1.0):
        f=ImageFont.truetype(F,size*4); b=f.getbbox(t); im=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8)); ImageDraw.Draw(im).text((4-b[0],4-b[1]),t,font=f,fill=255); im=im.resize((max(1,int(im.width/4*sx)),im.height//4),Image.BOX); k=np.array(im)>118; h,w=k.shape
        for dx,dy,mm,ll in((1,2,'black',0),(0,0,m,l)): v=o[y+dy:y+dy+h,x+dx:x+dx+w]; v[k[:v.shape[0],:v.shape[1]]]=START[mm]+ll
        return x+w
    put('雨やどり',30,2,2,'lamp',4); put('レコード',30,26,37,'neon',3); return o
if __name__=='__main__':
    import sys,json,os
    if sys.argv[1]=='save':
        O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); s,L,m=draw(); save(m,O+'/shop.png'); save(city(),O+'/city.png'); save(np.hstack(jackets()),O+'/jackets.png'); save(logo(),O+'/logo.png')
        json.dump({'names':NAMES,'base':[''.join('%02x'%int(v) for v in c) for c in BASE[:1+5*len(NAMES)]]},open(O+'/palette.json','w')); sys.exit()
    s,L,m=draw(); c=city(); full=m.copy(); z=full[34:144,10:330]; z[z==0]=c[z==0]; import sys; J=jackets()
    for (sx,sy),j in zip(SLOTS,J): full[sy:sy+30,sx:sx+30]=j[::2,::2]
    full=np.vstack([full,np.hstack([np.pad(j,((4,0),(4,56)),constant_values=0) for j in J])]); view(full,2).save(sys.argv[1])
