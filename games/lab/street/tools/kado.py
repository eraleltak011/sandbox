"""分かれ道（1344×378）を描く。ゲームの通りとサイトの通りを、町の角で折り曲げて見せる。
python3 kado.py 元の絵のフォルダ 橋なしのサイトの通りのフォルダ 出力フォルダ
町（town_）と道しるべ（sign_）を別の絵にしてあるので、片方だけ差し替えられる。元の絵は sites.py と同じ。
ゲームの通りは、いまの assets/street をそのまま使う。通りの絵を変えたら、これも作り直す。"""
import os, sys; from px import *
A=load3(os.path.join(HERE,'../../../../assets/street')); B=load3(sys.argv[2]); O=load3(sys.argv[1]); PARTS=os.path.join(HERE,'../parts/'); OUT=sys.argv[3]
# ---- 通りを角で折る ----  点ごとに、壁か地面のどこを見ているかを逆算して色を拾う
W,H=1344,378; CX=672; F=400; NOSE=34; TH=np.radians(38); co,si=np.cos(TH),np.sin(TH); R0=138
SS=4; ys,xs=np.mgrid[:H*SS,:W*SS]; px_=(xs+.5)/SS-CX; py_=(ys+.5)/SS; side=np.where(px_<0,-1,1); ax=np.abs(px_)
# 壁: 点 (NOSE+co*s, F+si*s)。 ax/F = X/Z
s=(ax-NOSE)/(co-ax*si/F); s[(co-ax*si/F)<=0]=1e9; s[s<0]=-1; Z=F+si*np.maximum(s,0)
ty=252+(py_-252)*Z/F; LA=[1343,1040-1]
def sample(T,X,Y): X=np.clip(X.astype(int),0,T.shape[1]-1); Y=np.clip(Y.astype(int),0,H-1); return T[Y,X]
out=[np.zeros((H*SS,W*SS,4)) for _ in range(3)]
nose=s<0; L=side<0
tx=np.where(L,1343-s,R0+s); ok=(~nose)&(ty>=0)&(ty<330)&np.where(L,s<1343,s<1040-R0)
# 地面
zg=F*78/np.maximum(py_-252,.2); gx=ax*zg/F; ground=(py_>252)
# 壁に対する位置: 沿う長さ u と、手前への距離 e
u=(gx-NOSE)*co+(zg-F)*si; e=(gx-NOSE)*si-(zg-F)*co; e=np.where(u<0,np.hypot(np.maximum(gx-NOSE,0),0)*0+(F-zg),e); 
for k in range(3):
    o=out[k]; a=sample(A[k],np.where(L,1343-s,0),ty); b=sample(B[k],np.where(L,0,R0+s),ty); w=np.where(L[...,None],a,b)
    # 地面の色: 通りの絵の歩道と車道の行を、奥行きから引く
    row=252+78*F/np.maximum(F-np.clip(e,0,152),1); row=np.where(e<0,329,row)
    ua=np.where(L,(1343-u)%1344,(R0+u)); ub=700+(np.abs(u)%50 if 1 else 0)
    ga=sample(A[k],np.where(L,1343-np.abs(u)%1343,972+(np.abs(u)%78)),np.minimum(row,364)); far=e>150
    asp=np.array({0:[122,122,114],1:[44,52,62],2:[0,0,0]}[k],float)
    n=np.random.RandomState(3).rand(200,200)[(zg.astype(int)//3)%200,(np.clip(gx,0,9e3).astype(int)//5)%200]
    asph=asp*(1+.05*(n>.86)-.06*(n<.1))[...,None]; ga=ga.copy(); ga[...,:3]=np.where((row>361)[...,None],asph,ga[...,:3])
    sea=(A[k][255:264,1000:1050,:3].mean((0,1))+np.array([[118,146,160],[34,56,92],[0,0,0]][k],float))/2; grass=np.array({0:[128,146,88],1:[46,60,46],2:[0,0,0]}[k],float); conc=np.array({0:[152,150,136],1:[56,62,72],2:[0,0,0]}[k],float)
    ew=e; ga[...,:3]=np.where((ew>330)[...,None],conc,ga[...,:3]); ga[...,:3]=np.where((ew>352)[...,None],sea,ga[...,:3]); ga[...,3]=255
    ln=(np.abs(e-232)<4)&((u%110)<62)&(u>40); ga[...,:3]=np.where(ln[...,None],np.array({0:[206,202,184],1:[82,92,106],2:[0,0,0]}[k],float),ga[...,:3])
    beyond=(~nose)&~ok&ground&(e<0); ga[beyond,:3]=sea
    o[ground]=ga[ground]
    m=ok&(w[...,3]>127); o[m]=w[m]; o[ok&(ty<330)&~m]=0 if k<2 else 0
    # 壁の手前が地面で隠れないよう、壁の下端より上は壁の絵のまま
P=Px(W); 
q=[x.reshape(H,SS,W,SS,4) for x in out]; al=(q[0][...,3]>127).mean((1,3)); 
for k,T in enumerate((P.D,P.N,P.G)):
    w=q[k]; m=(q[0][...,3:]>127); c=(w[...,:3]*m).sum((1,3))/np.maximum(m.sum((1,3)),1); c=np.round(c/6)*6 if k<2 else c
    T[...,:3]=np.where((al>=.5)[...,None],c,0); T[...,3]=np.where(al>=.5,255,0) if k<2 else 255

def tools(q): return q.D,q.N,q.G,q.XX,q.YY,q.noise,q.box,q.ell,q.poly,q.put,q.light,q.line,q.rim,q.shade
p=P; D,N,G,XX,YY,noise,box,ell,poly,put,light,line,rim,shade=tools(p)
C=672
# 角の空き地。うしろに海と堤防
raw=D.copy(); m=np.zeros((378,1344),bool); m[252:331,638:707]=True
hold=np.zeros_like(m)
for A,B in zip((D,N,G),O):
    A[252:331,638:707]=B[252:331,980:1049]
f=np.clip((672-XX)/40,0,1)*(YY>=330); G[...,:3]*=np.where((YY>=330)&(XX>600)&(XX<672),f,1)[...,None]
d=np.random.RandomState(8).rand(378,16)<np.linspace(1,0,16); d[:290]=False; d[331:]=False
for A,B in zip((D,N,G),O): A[:,707:723][d]=B[:,1049:1065][d] if A is not G else A[:,707:723][d]
# 灯台（左の沖）と島（右の沖）
def rock(cx,w,h,seed):
    r=np.random.RandomState(seed); xs=np.arange(cx-w,cx+w+1); hh=h*np.clip(1-((xs-cx)/w)**2,0,1)**.7+np.round(np.cumsum(r.randint(-1,2,len(xs)))*.35); return (np.abs(XX-cx)<=w)&(YY>252-np.interp(XX,xs,np.maximum(hh,0)))&(YY<253)
q=rock(232,34,9,3); put(q,hx('6d7a68')*(1-.02*(YY-243))[...,None]*(1-.18*(noise>.7))[...,None],4)
t=poly([(226,244),(238,244),(236,196),(228,196)]); put(t,np.where((((YY-196)//12)%2==0)[...,None],hx('ece4d0'),hx('b9574a'))*(1.05-.03*(XX-226))[...,None],2); put(box(225,193,15,3),hx('4a4a52')); b=box(228,185,9,8); put(b,hx('d8e4dc')); light(b,(190,160,90)); put(poly([(226,185),(238,185),(232,179)]),hx('b9574a')); put(box(232,176,1,3),hx('4a4a52')); put(box(230,238,4,6),hx('3a3a44')); rim(t)
h=box(240,236,11,9); put(h,hx('ece4d0')); put(poly([(239,236),(252,236),(249,231),(242,231)]),hx('56657a')); w=box(244,239,3,3); put(w,hx('54707c')); light(w,(190,130,60))
for cx,w,hh,sd,c in ((1160,60,17,5,'7d94a0'),(1122,40,9,8,'71897f'),(1226,46,12,11,'8399a4')):
    q=rock(cx,w,hh,sd); put(q,hx(c)*(1-.10*(noise>.75))[...,None],3,(.24,.30,.46))
r=np.random.RandomState(2)
for _ in range(13): x=r.randint(1108,1240); y=r.randint(245,251); w=box(x,y,1,1); light(w&(D[...,3]>0),(200,150,70))
# 通りのはしの松。遠くの町なみの切れ目をかくす
def pine(x,y,h,sd):
    r=np.random.RandomState(sd); t=line([(x,y),(x-2,y-h*.4),(x+1,y-h*.8)],3); put(t,hx('5a4636'),4); m=np.zeros((378,1344),bool)
    for _ in range(9): m|=ell(x+r.uniform(-1,1)*h*.36,y-h*(.5+.5*r.rand()),h*r.uniform(.14,.24),h*.085)
    put(m,hx('4f6b46')*(1+.22*np.roll(~m,2,0)-.16*np.roll(~m,-2,0)+.10*(noise>.7))[...,None],6); rim(m&~t,(34,44,38))
    b=ell(x,y,h*.42,h*.10)|ell(x+h*.2,y+1,h*.36,h*.07); put(b,hx('6d8a4e')*(1+.2*(noise>.7)-.2*(noise<.2))[...,None],6)
for a in ((978,284,46,3),(1000,281,36,5),(992,284,26,8),(301,280,34,4),(288,279,26,7)): pine(*a)
# 根もとの花だんと黒ねこ
s=ell(C,341,31,6)&(YY>=338)|box(C-31,333,63,6); put(s,np.array([150,144,130.])*(1-.2*(((XX-C)%13)==0)+.14*(YY<335))[...,None],6); rim(s)
bush=part(PARTS+'bush.png'); p.sprite(bush,C-29,335-bush.shape[0]); p.sprite(bush[:,::-1],C+3,335-bush.shape[0]); r=np.random.RandomState(6)
for _ in range(30):
    x=C+r.randint(-29,28); y=r.randint(316,332)
    if abs(x-C)<5: continue
    b=box(x,y,2,2); put(b,[hx('f0a0a8'),hx('f6e0a0'),hx('f4efe2')][r.randint(3)],2)
cat=['..x..x.','..xxxx.','..xoxo.','..xxxx.','...xxx.','..xxxx.','.xxxxx.','.xxxxx.','xxxxxx.','x.xxxxx','xx.....'];cxx,cy=C+17,323
for j,row in enumerate(cat):
    for i,ch in enumerate(row):
        if ch!='.': b=box(cxx+i,cy+j,1,1); put(b,hx('24222e') if ch=='x' else hx('f2d060'),0); 
        if ch=='o': light(b,(120,100,40))
p.spill(C,338,366,54,(120,82,40))
p.save(OUT,'town_')

# ---- 道しるべ（別の絵） ----
p=Px(1344); D,N,G,XX,YY,noise,box,ell,poly,put,light,line,rim,shade=tools(p)
# 道しるべ。矢の形の板2枚
wood,dark=hx('a5703f'),hx('4a3228')
post=box(C-3,97,6,236); put(post,wood*.82*(1+.14*(XX<C-1)-.2*(XX>C+1)-.12*((YY%19)==0))[...,None],5); put(poly([(C-4,97),(C+4,97),(C,90)]),wood*1.1); rim(post&(YY>100))
def board(d,y,t,h=24,w=78):
    x0=C+d*5; tip=x0+d*w; a=[(x0,y),(tip-d*12,y),(tip,y+h/2),(tip-d*12,y+h),(x0,y+h)]; m=poly(a); put(m,wood*(1.12-.10*((YY-y)%8==7)+.05*np.sin(XX*.35+(YY-y)//8*2.))[...,None],6); e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1)); put(e,wood*.72,3); put(m&np.roll(~m,1,0),wood*1.4,3); rim(m,(42,28,24))
    tx=(tip+14 if d<0 else x0+5); p.text(t,(x0-64 if d<0 else x0+5),y+2,hx('fff0cc'),(150,126,84),font=IPA,size=19,step=19,thr=95,bold=True)
    lx=x0+d*w*.42; put(line([(lx,y-1),(lx,y-8),(lx+d*4,y-10)]),dark,1); q=poly([(lx-5,y-5),(lx+5,y-5),(lx+3,y-10),(lx-3,y-10)]); put(q,dark*1.1,1); rim(q); light(box(round(lx)-4,y-5,9,1),(220,180,110)); p.warm(m,p.near(lx,y+4,30)*1.25)
board(-1,107,'ゲーム'); board(1,107,'サイト')
G[...,3]=D[...,3]
p.save(OUT,'sign_')
