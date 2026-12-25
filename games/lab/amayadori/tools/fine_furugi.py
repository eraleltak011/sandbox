"""古着屋の前を、面の丸み・布のしわ・材のむらを連続の明るさで作ってから色の段へ落とす描き方で描き直す"""
from fine_base import *
import warnings; warnings.filterwarnings('ignore')
H,W=216,960; Y,X=np.mgrid[0:H,0:W].astype(float)
def R_(s): return [idx(p[:-1],int(p[-1])) for p in s.split()]
RAMP=dict(
 wall=R_('black1 stock0 stock1 stock2 wall22 stock3 wall23 stock4 floor4 cream2'), brick=R_('black1 stock0 stock1 wood1 wood22 floor2 wood2 floor3 wood3 cream1'),
 olive=R_('black1 olive0 olive1 olive2 olive3 olive4'), cream=R_('black2 sand0 wall22 wood23 sand1 cream1 sand2 cream2 sand3 cream3'),
 metal=R_('black1 black3 metal0 metal1 wall3 paper1 metal2 ash2 metal3 metal4'), wood=R_('black1 brass0 wood1 brass1 wood23 knit2 brass2 knit3 brass3 knit4 brass4'),
 red=R_('black1 rust0 rust1 brick1 rust2 brick2 rust3 brick3 rust4 brick4'), blue=R_('black1 navy1 denim1 navy2 denim2 navy3 denim3 navy4 denim4'),
 leaf=R_('black1 plant0 plant1 plant1 plant2 plant2 plant3 plant3 plant4'), amber=R_('wood21 wood1 brass1 wood2 vu1 must1 wood3 brass2 must2 vu2 brass3 lamp2 lamp3'),
 road=R_('black0 black1 stock0 floor0 stock1 floor1 stock2 floor2 stock3 floor3 floor4'), dark=R_('black0 black1 dark1 dark2 dark3 dark4 metal1'), grey=R_('black2 ash0 metal1 ash1 paper1 ash2 paper2 ash3 paper3'),
 must=R_('must0 brass0 brass1 must1 vu1 brass2 must2 vu2 must3 lamp2 must4'), brown=R_('black1 wood0 wood1 rust1 wood22 wood2 wood23 wood3 wood24 wood4'), night=R_('night0 night1 navy1 night2 navy2 night3'), glow=R_('lamp0 lamp1 lamp2 lamp3 lamp4'))
def noise(sx,sy,seed):
    r=np.random.RandomState(seed); gh,gw=int(H/sy)+3,int(W/sx)+3; g=r.rand(gh,gw); y,x=Y/sy,X/sx; i,j=y.astype(int),x.astype(int); f=lambda t:t*t*(3-2*t); u,v=f(y-i),f(x-j)
    return (g[i,j]*(1-u)*(1-v)+g[i+1,j]*u*(1-v)+g[i,j+1]*(1-u)*v+g[i+1,j+1]*u*v)*2-1
fb=lambda sx,sy,s:.6*noise(sx,sy,s)+.4*noise(sx/2.2,sy/2.2,s+50)
def poly(pts,ell=False):
    im=Image.new('1',(W,H)); d=ImageDraw.Draw(im); (d.ellipse(pts,fill=1) if ell else d.polygon(pts,fill=1)); return np.array(im)
def line(pts,w=1): im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); return np.array(im)
box=lambda x,y,w,h:(X>=x)&(X<x+w)&(Y>=y)&(Y<y+h)
class Pic:
    def __init__(s): s.r=np.full((H,W),-1); s.v=np.zeros((H,W)); s.em=np.zeros((H,W),bool); s.names=list(RAMP)
    def p(s,k,ramp,v,em=False): s.r[k]=s.names.index(ramp); s.v[k]=(np.broadcast_to(v,(H,W)))[k]; s.em[k]=em
    def add(s,k,v): s.v[k]+=(np.broadcast_to(v,(H,W)))[k]
    def shadow(s,k,dx,dy,v,only=None): q=np.roll(np.roll(k,dy,0),dx,1)&~k; q=q&only if only is not None else q; s.v[q]-=v
    def edge(s,k,lt=1.2,dk=1.2):
        t=k&~(np.roll(k,1,0)&np.roll(k,1,1)); b=k&~(np.roll(k,-1,0)&np.roll(k,-1,1)); s.v[t]+=lt; s.v[b&~t]-=dk
    def bake(s,base,clean=True):
        o=base.copy()
        for i,n in enumerate(s.names): k=s.r==i; a=np.array(RAMP[n]); o[k]=a[np.clip(np.floor(s.v[k]+.5),0,len(a)-1).astype(int)]
        if clean:
            D=((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,1),(-1,1),(1,-1))
            for _ in range(2):
                nb=np.stack([np.roll(o,d,(0,1)) for d in D]); nr=np.stack([np.roll(s.r,d,(0,1)) for d in D]); lone=((nb!=o).sum(0)>=8)&(s.r>=0)&~s.em
                for q in range(4): z=lone&(nr[q]==s.r); o[z]=nb[q][z]; lone&=~z
        return o
def garment(s,x,y,w,h,ramp,seed,b=4,slv=True,light=-1,coat=False):
    """ハンガーの服。肩のまるみ、下へ広がるしわ、そで、すそのゆれ"""
    r=np.random.RandomState(seed); cx=x+w/2; hem=[(x+w*t,y+h+r.randint(-1,2)) for t in(1,.75,.5,.25,0)]; sh=min(3,h*.12)
    k=poly([(cx-w*.16,y),(cx+w*.16,y),(x+w*.93,y+sh),(x+w,y+sh+3),(x+w+(w>9),y+h*.6)]+hem+[(x-(w>9),y+h*.6),(x,y+sh+3),(x+w*.07,y+sh)]); u=(X-cx)/(w/2+.01); q=np.clip((Y-y)/h,0,1)
    f=0
    for i in range(3 if w>9 else 1): c=r.uniform(-.8,.8); a=r.uniform(.5,1.1)*(.5+q)*(1 if w>9 else 1.3); f=f+a*np.cos((u-c*(1+.25*q))*r.uniform(5,8)+r.rand()*6)*.75
    v=b+light*u*1.25-u*u*1.0+f*(.45+.7*q)-q*.9+noise(3,6,seed+3)*.5; s.p(k,ramp,v)
    if slv and w>6:
        a=k&(np.abs(X-(x+w*.2+(Y-y)*.02))<.6)&(Y>y+h*.2); s.v[a]-=1.7; a=k&(np.abs(X-(x+w*.8-(Y-y)*.02))<.6)&(Y>y+h*.2); s.v[a]-=1.5
    n=k&(np.hypot((X-cx)/2.2,(Y-y)/1.8)<1); s.v[n]-=2.2
    if coat: a=k&(np.abs(X-cx)<.6)&(Y>y+3); s.v[a]-=1.8; [s.p(box(int(cx)+1,int(y+h*t),1,1),'cream',7) for t in(.35,.5,.65,.8)]
    s.v[k&~np.roll(k,1,1)]+=.9; s.v[k&~np.roll(k,-1,1)]-=1.0; return k
def scene():
    s=Pic(); src=ld('street'); fine=noise(2.6,2.2,1); med=fb(9,7,2); big=fb(34,22,3); FL=172
    # ── 壁(しっくい): 雨だれ、はがれ、灯りの当たり
    k=box(372,86,148,86); drip=np.clip(noise(3.2,40,8),0,1)*np.clip((132-Y)/40,0,1); s.p(k,'wall',4.2+big*1.0+med*.7+fine*.35-drip*2.2)
    lit=np.maximum(np.clip(1.1-np.hypot((X-418)/72,(Y-128)/52),0,1),np.clip(1-np.hypot((X-469)/42,(Y-135)/50),0,1)); s.add(k,lit*2.4-.6)
    # 腰のタイル: 1枚ずつ色と丸みがちがう
    for j,y in enumerate(range(150,FL,6)):
        for i in range(-1,16):
            x=372+i*11+(j%2)*5; r=np.random.RandomState(j*31+i+5); q=box(x,y,11,6)&k; e=box(x+1,y+1,10,5)&k; s.p(q,'brick',.9); u=(X-x-5.5)/5.5; w=(Y-y-3)/3; s.p(e,'brick',3.1+r.uniform(-1,1.1)-w*.9-u*.35+fine*.6+med*.5+lit*2.3); t=box(x+1,y+1,9,1)&k; s.v[t]+=.8
            if r.rand()<.16: s.v[box(x+7,y+2,4,4)&k]-=1.8
    s.v[box(372,166,148,6)&k]-=1.0+noise(6,3,71)[box(372,166,148,6)&k]*.9
    for x0,n in((374,5),(432,4),(510,4)):                                                         # 根もとのこけ
        q=k&(Y>FL-3-3*noise(4,30,77))&(np.abs(X-x0-8)<9); s.p(q,'leaf',1.6+noise(2.2,2,12)*1.3)
    # ひび、はがれ
    for pts in([(376,96),(378,104),(376,110),(379,118),(378,126)],[(508,112),(505,119),(507,127),(504,133)]): q=line(pts)&k; s.v[q]-=2.4; s.v[np.roll(q,1,1)&k]+=.8
    q=k&(poly([(372,138),(376,137),(380,139),(382,143),(381,149),(372,149)])); s.p(q,'brick',3.4+np.where((Y%4<1)|((X+(Y//4)*3)%7<1),-1.2,0)+fine*.6); e=k&~q&np.roll(q,1,1); s.v[e]+=1.2; e=q&~np.roll(q,1,0); s.v[e]-=1.2
    # ── 屋根まわり
    k=box(370,34,150,8); s.p(k,'brown',2.6+noise(12,2,14)*1.0-(Y-34)*.28); s.v[box(370,34,150,1)]+=1.3
    k=box(372,42,148,24); s.p(k,'dark',2.4+noise(5,16,15)*1.1+(Y-42)*.03)
    # 看板: 板3枚、ペンキのはげ、字の盛り上がり
    k=box(380,46,132,17); pl=((Y-46)//6); s.p(k,'red',2.7+noise(26,1.7,16)*.8+med*.5+np.where(pl==0,.7,np.where(pl==2,-.5,0))+np.clip(1-np.abs(X-440)/80,0,1)*.5); s.v[k&((Y-46)%6<1)]-=1.4
    fr=k&~box(382,48,128,13); s.p(fr,'red',4.4+noise(9,2,18)*1.0); s.v[box(380,46,132,1)]+=1.5; s.v[box(380,62,132,1)]-=1.8
    let=np.zeros((H,W),bool); let[49:61,384:509]=np.isin(mat(src[49:61,384:509]),[N.index('sand'),N.index('knit'),N.index('cream'),N.index('wood2')])&(lev(src[49:61,384:509])>=1)
    s.v[np.roll(np.roll(let,1,0),1,1)&k]-=1.6; s.p(let,'cream',6.6-(Y-50)*.22+noise(4,3,19)*1.5); ch=k&~fr&(noise(5,3,20)>.62); s.p(ch&~let,'wood',2.6+fine)
    for x in(383,508): s.p(box(x,54,1,1),'metal',7)
    # ── 日よけ: 布のたるみと、骨ごとの張り、垂れの波
    a=np.clip((Y-68)/17,0,1); left=372-a*4; u=(X-left)/(520-left)*7; seam=np.abs((u%1)-.5)*2; pan=np.floor(u); k=(Y>=67)&(Y<85)&(X>=left)&(X<520); stripe=((np.floor(u*2)%2)==0)
    sag=np.cos(((u%1)-.5)*np.pi)*1.1; vv=3.6-a*1.1+noise(5,14,21)*.55+fine*.15+sag*(1-a)*1.1-np.clip(seam-.86,0,1)*9+np.sin((u%1)*np.pi*3+a*2.4)*.45+np.clip(1-np.abs(X-425)/60,0,1)*a*1.0
    s.p(k&stripe,'olive',vv*.62+.55); s.p(k&~stripe,'cream',vv+.9); s.v[box(372,67,148,1)]+=1.6; q=k&(noise(6,4,23)>.6)&(a>.4); s.v[q]-=1.0
    q=k&(np.hypot((X-478)/7,(Y-77)/4.5)<1); s.p(q,'cream',4.6+fine*.8+np.where((X.astype(int)+Y.astype(int))%5==0,-.8,0)); s.edge(q,.9,1.6)              # つぎあて
    for i in range(22):                                                                                                        # 垂れ
        x0=368+i*7; q=poly([(x0,85),(x0+6.4,85),(x0+6.4,89),(x0+5,91+(i*5)%2),(x0+1.5,91+(i*3)%2),(x0,89)])&(X<520); g=(i%2==0); uu=(X-x0-3)/3.2; s.p(q,'olive' if g else 'cream',(3.2 if g else 5.0)-uu*1.1-(Y-85)*.32+noise(3,3,24)*.6+np.clip(1-np.abs(X-425)/55,0,1)*1.1)
    s.v[box(368,92,152,3)&(s.r==s.names.index('wall'))]-=2.4
    # ── シャッターの箱
    k=box(382,93,108,8); s.p(k,'metal',5.2-np.abs(((Y-93)%4)-1)*1.0-(Y-93)*.18+noise(22,2,25)*.9+np.clip(1-np.abs(X-425)/50,0,1)*.7); s.v[box(382,93,108,1)]+=1.6; s.v[box(382,100,108,1)]-=2.0
    for x0,w,h in((398,3,7),(441,4,8),(476,5,6)): q=k&(np.abs(X-x0)<w*(.4+.6*(Y-93)/8))&(noise(2.4,5,26)>-.25); s.p(q,'red',3.2+noise(2,3,27)*1.4)
    s.shadow(k,0,3,1.6,s.r==s.names.index('wall'))
    # ── 飾り窓
    fx,fy,fw,fh=386,102,62,50; k=box(fx,fy,fw,fh); inn=box(fx+3,fy+3,fw-6,fh-6); g=np.hypot((X-424)/36,(Y-110)/32)
    s.p(inn,'amber',8.6-g*5.4+noise(9,7,28)*.7+fine*.3); s.v[inn&(((X-389)%9)<1)]-=.8                                      # 奥の板壁(灯りからの落ち方)
    q=box(389,142,56,7); s.p(q,'brown',4.6+noise(14,1.6,29)*.9-(Y-142)*.55+np.clip(1-np.abs(X-424)/24,0,1)*1.5); s.v[box(389,142,56,1)]+=1.4
    # 奥の棚とたたんだ服
    for y0 in(120,):
        q=box(425,y0,19,2); s.p(q,'brown',5); 
    s.p(line([(391,109),(420,109)])&inn,'metal',7.5)
    for i,(x,w,h,rp,b) in enumerate(((391,8,20,'olive',3.0),(399,7,17,'red',4.4),(406,8,22,'blue',4.2),(414,7,18,'cream',5.6))): s.p(line([(x+w/2,109),(x+w/2,111)])&inn,'metal',7); garment(s,x,111,w,h,rp,40+i,b,False,1)
    for i,(w,rp,b) in enumerate(((13,'blue',4.2),(14,'cream',5.8),(12,'red',4.6))): q=poly([(392+i%2,142-i*3),(392+i%2+w,142-i*3),(392+i%2+w-1,139-i*3),(393+i%2,139-i*3)]); s.p(q,rp,b-(Y-(139-i*3))*.7+np.where(X>392+w-1,-1.5,0)+noise(3,2,60+i)*.6)
    q=poly([(408,141),(409,138),(412,137),(413,139),(418,140),(419,142),(408,142)]); s.p(q,'red',4.2-(Y-138)*.6+(413-X)*.12); s.p(box(408,142,11,1),'dark',1)
    # 人台とコート
    s.p(box(434,142,2,1),'metal',5); s.p(line([(435,136),(435,143)],2)&inn,'metal',5); s.p(poly((429,142,441,145),True)&inn,'metal',4.5)
    q=poly([(432,113),(433,111),(437,111),(438,113),(438,118),(432,118)]); s.p(q,'cream',7.2-(X-434)*.6-np.where(Y>=116,1.6,0)); s.p(box(433,110,4,1),'brown',6)
    k2=garment(s,427,116,16,22,'olive',52,3.5,True,-1); q=poly([(432,116),(438,116),(436,127),(434,127)]); s.p(q,'cream',6.4-(X-434)*.5-(Y-116)*.12)
    for sgn in(-1,1): q=poly([(435+sgn*3,116),(435+sgn*6,118),(435+sgn*1,128),(435+sgn*1,124)]); s.p(q,'olive',(4.3 if sgn<0 else 3.2)-(Y-116)*.1); s.edge(q,.4,1.2)
    s.p(box(429,129,4,1),'olive',1.4); s.p(box(438,129,4,1),'olive',1.2); [s.p(box(435,y,1,1),'must',9) for y in(130,134)]
    # 電球のかさ
    s.p(box(424,105,1,3),'dark',0); q=poly([(420,111),(422,108),(427,108),(429,111)]); s.p(q,'brown',5.2-(X-424)*.5); s.p(box(422,111,5,1),'glow',4.4,True)
    # ガラス: 斜めの映り込みと、下のくもり、雨つぶ
    for c,w in((372,4),(380,1.6)): q=inn&(np.abs(X-c-(150-Y)*.72)<w); s.v[q]+=.9
    q=inn&(Y>140-3*noise(7,30,30)); s.v[q]+=.35
    r=np.random.RandomState(3)
    for i in range(16): x,y=r.randint(389,444),r.randint(106,140); s.v[y,x]+=1.7; s.v[min(y+1,147),x]+=.9 if i%2 else 0
    fr=k&~inn; s.p(fr,'wood',5.0+np.where((X<fx+3)|(X>=fx+fw-3),noise(2,13,31),noise(13,2,32))*1.2+fine*.3+np.where(Y<fy+3,.6,0)); o=fr&~box(fx+1,fy+1,fw-2,fh-2); s.v[o]-=1.8; s.v[box(fx,fy,fw,1)]+=2.6; i2=box(fx+2,fy+2,fw-4,fh-4)&~inn; s.v[i2]-=2.2; s.v[box(fx+2,fy+fh-3,fw-4,1)]+=3.6
    q=box(384,152,66,3); s.p(q,'wood',6.4+noise(11,2,34)*1.0-(Y-152)*1.7); s.shadow(q,0,3,1.8)
    # ── 入口の戸
    dx=450; k=box(dx,102,38,70); s.p(k,'wood',4.0+noise(2.2,15,35)*1.2+fine*.3-(X-dx)*.02); s.v[box(dx,102,1,70)]+=1.6; s.v[box(dx,102,38,1)]+=2; s.v[box(dx+37,102,1,70)]-=2
    for i,x in enumerate((453,470)):
        gl=box(x,105,15,41); g=np.hypot((X-466)/26,(Y-109)/34); s.p(gl,'amber',8.8-g*4.2+noise(7,8,36)*.8); s.v[gl&(np.abs(X-x-3-(146-Y)*.35)<1.6)]+=1.0; q=gl&~box(x+1,106,14,40); s.v[q]-=3.4
        for j,(a,w,h,rp) in enumerate(((1,4,17,'red'),(5,5,13,'blue'),(10,4,18,'brown')) if i==0 else ((1,4,15,'olive'),(6,4,12,'blue'),(10,5,17,'red'))): garment(s,x+a,120,w,h,rp,70+i*5+j,3.4,False,1)
        s.p(line([(x+1,119),(x+13,119)]),'dark',1.4); q=gl&(Y>137); s.p(q,'brown',3.4+noise(8,2,37)*.8-(Y-137)*.12)
        pn=box(x,151,15,17); s.p(pn,'wood',3.5+noise(2,14,38+i)*1.0); s.v[box(x,151,15,1)]-=2.2; s.v[box(x,151,1,17)]-=1.7; s.v[box(x+14,152,1,16)]+=1.3; s.v[box(x+1,167,14,1)]+=1.6; e=box(x+3,154,9,11); s.v[e]+=.7; s.edge(e,1.1,1.3)
    s.p(box(468,104,2,64),'wood',2.0+noise(2,12,39)); s.v[box(468,104,1,64)]+=1.3
    for x in(465,472): q=box(x,126,2,12); s.p(q,'must',7.4-(X-x)*2.4-np.abs(Y-131)*.18); s.p(box(x,126,2,1),'must',10); s.p(box(x+1,138,2,1),'dark',1)
    q=poly([(456,113),(465,112),(465,119),(456,119)]); s.p(q,'grey',6.8-(Y-112)*.25+noise(4,3,41)*.6); s.edge(q,.8,1.3); s.p(line([(457,113),(460,109),(464,113)]),'dark',1); s.p(box(458,115,5,1),'red',5); s.p(box(458,117,3,1),'red',4)
    q=box(448,170,43,2); s.p(q,'metal',4.6+noise(8,2,42)-(Y-170)*1.6)
    # ── 右の壁: メーター、管
    k=box(500,95,12,12); s.p(k,'metal',4.6+noise(4,4,43)*1.0-(X-505)*.14-(Y-100)*.12); s.edge(k,1.5,1.7); q=poly((503,97,510,104),True); s.p(q,'dark',1.3+np.where((X-506)+(Y-100)<-2,2.6,0)); s.p(box(504,101,4,1),'red',6); s.shadow(k,2,2,1.4,s.r==0)
    q=box(505,107,2,11); s.p(q,'metal',4.4-(X-505)*1.6+noise(2,5,44)); q=box(515,90,2,82); s.p(q,'metal',4.2-(X-515)*1.8+noise(2,9,45)*1.1); s.p(box(514,110,4,2),'metal',5.4-(Y-110)*2); s.p(box(514,150,4,2),'metal',4.6-(Y-150)*2)
    # ── 軒先のラック
    s.p(box(495,121,2,51),'metal',5-(X-495)*2+noise(2,8,46)); s.p(box(517,121,2,51),'metal',4.4-(X-517)*2); s.p(box(493,120,28,1),'metal',7); s.p(box(495,164,24,1),'metal',4.4)
    for i,(x,w,h,rp,b) in enumerate(((497,6,28,'red',4.7),(502,5,32,'grey',4.0),(506,6,26,'olive',3.3),(511,5,34,'blue',4.7),(515,5,29,'cream',4.8))): s.p(line([(x+w/2,120),(x+w/2,123)]),'metal',7); garment(s,x,123,w,h,rp,90+i,b,False,-1)
    # ── ワゴン
    k=box(391,157,34,9); s.p(k,'brown',5.8+noise(13,1.8,47)*1.2-(Y-157)*.42); s.v[box(391,161,34,1)]-=2; s.v[box(391,157,34,1)]+=1.8; s.v[box(391,165,34,1)]-=1.6; s.p(box(393,166,2,6),'brown',4.6); s.p(box(421,166,2,6),'brown',4); s.p(box(393,168,30,1),'brown',3.4)
    for x in(392,421): q=poly((x,169,x+3,172),True); s.p(q,'dark',1.4); s.p(box(x+1,170,1,1),'metal',5)
    for i,(x,w,h,rp,b) in enumerate(((392,8,5,'olive',3.4),(399,7,7,'cream',7.2),(405,8,5,'red',6),(412,7,8,'blue',5.6),(418,7,5,'grey',6.6))):
        q=box(x,157-h,w,h)&~((Y<158-h)&((X<x+1)|(X>=x+w-1))); s.p(q,rp,b-(X-x-w/2)*.22-((Y-157+h)%3)*.85+noise(4,2,100+i)*.35); s.v[box(x+1,157-h,w-2,1)]+=1.1; s.v[box(x+w-1,158-h,1,h-1)]-=1.4
    q=box(402,159,11,6); s.p(q,'grey',7.4-(Y-159)*.25+noise(4,3,48)*.4); s.p(box(404,161,7,1),'red',6); s.p(box(404,163,4,1),'dark',2)
    s.shadow(box(391,157,34,9),2,3,1.4,s.r==s.names.index('brick'))
    # ── 路地
    k=box(520,34,38,138); s.p(k,'dark',1.6+noise(4,30,49)*.8+big*.6+np.where(X<534,.5,0)); keep=box(534,34,14,56); s.r[keep]=-1; q=box(520,34,13,138); s.p(q,'dark',1.9+noise(3,24,50)*1.0-(X-520)*.06); s.v[box(531,34,2,138)]-=1; s.v[box(522,34,1,138)]+=1.2
    for y in(52,88,126): s.p(box(519,y,15,3),'metal',2.6-(Y-y)*.9+noise(5,2,51))
    q=box(535,104,10,68); s.p(q,'brown',1.7+noise(2,12,52)*.9); s.edge(q,1,1); q=box(537,108,6,8); s.p(q,'night',3.2+noise(3,3,53)*1.4); s.v[box(540,108,1,8)]-=2; q=box(537,97,5,2); s.p(q,'leaf',8,True); s.r[box(537,97,5,2)]=-1; s.add(box(533,99,14,12)&(s.r>=0),.8)
    k=box(542,134,16,18); s.p(k,'metal',4.3+noise(5,4,54)*1.1-(Y-140)*.10); s.edge(k,1.5,1.5); d=np.hypot(X-551.5,Y-142.5); q=d<7; s.p(q&k,'dark',2.2-(Y-142)*.12); an=np.arctan2(Y-142.5,X-551.5); q=(d<5.6)&(d>1.5); s.p(q&k,'metal',2.6+1.9*np.cos(an*4+d*.5)); s.p((np.abs(d-6.6)<.6)&k,'metal',5.2-(Y-142)*.25); s.p((np.abs(d-3.6)<.4)&k,'dark',1); s.p((d<1.6)&k,'metal',6)
    q=k&(noise(3,4,55)>.55)&((X<545)|(Y>148)); s.p(q,'red',3+fine); s.p(box(541,152,18,2),'metal',4-(Y-152)*2); s.p(box(544,154,2,18),'metal',2.6)
    # ── 鉢植え: 葉を1枚ずつ
    def plant(cx,by,n,R,seed,b,pw,rp='leaf'):
        r=np.random.RandomState(seed); q=poly([(cx-pw,by-9),(cx+pw,by-9),(cx+pw-2,by),(cx-pw+2,by)]); s.p(q,'red',4.2-(X-cx)*.42-(Y-by+9)*.12+noise(3,3,seed)*.7); q=box(int(cx-pw-1),by-10,int(pw*2+2),2); s.p(q,'red',5.2-(X-cx)*.35-(Y-by+10)*1.4)
        L=sorted([(r.uniform(-1.25,1.25),r.uniform(.65,1.05)*R) for _ in range(n)],key=lambda t:-abs(t[0])*1.0+t[1]*.02)
        for i,(a,l) in enumerate(L):
            bx,by2=cx+a*1.6,by-10; ex,ey=bx+np.sin(a)*l,by2-np.cos(a)*l+abs(a)*l*.18; mx,my=(bx+ex)/2+np.sin(a)*1.5,(by2+ey)/2-1.4; nx,ny=np.cos(a),np.sin(a); wd=2.1+l*.05
            q=poly([(bx,by2),(mx-nx*wd,my-ny*wd),(ex,ey),(mx+nx*wd,my+ny*wd)]); sd=((X-mx)*nx+(Y-my)*ny); t=np.clip((by2-Y)/l,0,1); s.p(q,rp,b+i*.09+np.where(sd<0,.9,-.9)-1.4*(1-t)+noise(2.5,2.5,seed+i)*.5); s.v[(np.abs(sd)<.5)&q]+=.9
    plant(526,172,11,17,5,3.6,6); plant(536,172,9,12,6,4.9,4)
    # ── 道: 歩道のふち、ぬれたアスファルト、上の絵の映り込み
    k=box(330,172,240,44); s.p(k,'road',2.6+fb(26,5,80)*1.0+noise(5,2,81)*.6-(Y-172)*.012)
    for i in range(12): x=330+i*21; q=box(x,172,20,7); r=np.random.RandomState(i); s.p(q,'road',4.7+r.uniform(-.5,.5)+noise(5,2.5,82)*.8-(Y-172)*.28); s.v[box(x,172,20,1)]+=1.2; s.v[box(x+19,172,1,7)]-=1.5
    s.p(box(330,179,240,1),'road',.6)
    lit=np.clip(1.15-np.hypot((X-430+(Y-172)*.55)/62,(Y-172)/30),0,1); sh=np.abs(X-(452-(Y-172)*.5))<3; s.add(k,lit*5.4*np.where(sh,.35,1)); s.add(k,np.clip(1-np.hypot((X-601)/75,(Y-192)/22),0,1)*4)
    pud=fb(30,4.5,84)-np.abs(Y-199)/26; pu=k&(Y>181)&(pud>.12); s.v[pu&(lit<.3)]-=1.3; s.v[pu&~np.roll(pu,1,0)]+=1.4
    return s,pu
def finish(src=None):
    s,pu=scene(); base=ld('street'); region=box(340,34,218,182); s.r[~region]=-1; o=s.bake(base); u=o.copy(); rs=np.random.RandomState(9); jit=np.round(noise(200,1.6,90)[:,0]*2.2).astype(int)
    for y in range(180,216):                                                       # ぬれた路面: 上の絵を縦に縮めて映す。明るい所ほど残る
        sy=int(171-(y-179)*2.05)
        if sy<0: break
        row=np.roll(o[sy],jit[y]); row=row[(np.arange(W)//4)*4+1]; L=np.convolve(LUT[row]@np.array([.3,.59,.11])/255,np.ones(9)/9,'same'); dep=(y-179)/36
        keep=(L>.17+dep*.10)&(np.arange(W)>340)&(np.arange(W)<558)&(noise(26,1.3,92)[y]>-.05+dep*.35-(pu[y]*.3)); m=mat(row); row=np.where(np.isin(m,[N.index(q) for q in('wall','wall2','stock','black','dark')]),o[y],row)
        u[y][keep]=np.where(row==o[y],row,shift(row,-1))[keep]
    return u
