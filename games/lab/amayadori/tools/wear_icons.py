"""着替えの画面に並べる、服1着ずつの見本。python wear_icons.py で ../assets/wear_icons.png と wear_icons.json を書く
色は服の絵(wear.py)と同じ枠の番号なので、ゲームの中で着ている色に替わる。背中に絵のある上着は、うしろ向きに掛ける"""
import json,sys
from multiprocessing import Pool
import wear as W
from fine_base import *
CW,CH,COLS=56,60,8
def noise(sx,sy,seed):   # なめらかなむら。縦横の大きさは sx sy
    r=np.random.RandomState(seed); h,w=int(CH/sy)+3,int(CW/sx)+3; A=np.array(Image.fromarray(r.uniform(-1,1,(h,w)).astype("f4")).resize((int(w*sx),int(h*sy)),Image.BICUBIC)); return A[:CH,:CW]
BACK=('suka','kasa','disc','line')
NAME=['t_'+k for k in W.TOP]+['i_tee']+['b_'+k for k in W.BOT]+['s_sneaker','s_boots','s_chunky','h_beanie','h_cap','h_beret','h_bucket','a_phones','a_bag','none']
HANG=['.......mm.....','......m..m....','.........m....','........m.....','.......m......']
# 靴は手で描く。0〜4 靴の色の段、w W 白い底、k 影、p 差し色、l ひも
SHOE=dict(sneaker='''
........3334...................
.......32kk23..................
.......32kk123.................
.......3222lw23................
.......32222lw23...............
.......322222lw23..............
......3322222.lw333............
......322212222.32333333.......
......3222122222222223334......
......32221122222222222334.....
......211111112222222222wWW....
......211111111111222222wWWW...
......WWWWWWWWWWWWWWWWWWWWWW...
......wwwwwwwwwwwwwwwwwwwwwk...
.......kkkkkkkkkkkkkkkkkkkk....''',boots='''
.......444333333...............
.......3kkkkkkk2...............
.......432222221...............
.......432222211...............
.......33l222l21...............
.......3222l2221...............
.......33l222l21...............
.......3222l2221...............
.......33l222l211..............
.......32222l22211.............
.......322212222l3333..........
.......3221122222222333........
.......32211222222222233.......
.......211111122222222223......
.......211111111111122222......
.......kkkkkkkkkkkkkkkkkkk.....
.......1111111..0000000000.....
.......kkkkkkk..kkkkkkkkkk.....''',chunky='''
........44333..................
.......43kk233.................
.......32kk1233................
.......3222pp233...............
.......p2222pp233..............
.......pp2222pp2333............
......3pp22222pp23333..........
......33pp222222p2222333.......
......322pp11222222222233......
......32222pp1111222222233.....
......21111111ppp111222222WW...
......WWWWWWWWWWWWWWWWWWWWWWW..
.....WWWwWWWwWWWwWWWwWWWwWWWW..
.....wwwwwwwwwwwwwwwwwwwwwwww..
.....wwkwwwkwwwkwwwkwwwkwwwkk..
......kkkkkkkkkkkkkkkkkkkkkk...''')
def shoe(o,s):
    A=[l for l in SHOE[s].split('\n') if l]; h=len(A)
    for x0,y0,dl in((2,CH-9-h,-1),(16,CH-3-h,0)):   # 奥の片方は1段暗く
        for j,l in enumerate(A):
            for i,c in enumerate(l):
                if c=='.': continue
                n,v={'w':('tee',2),'W':('tee',4),'k':('black',1),'p':('neon',3),'l':('cream',3)}.get(c,('c_shoe',int(c) if c.isdigit() else 0)); o[y0+j,min(CW-1,x0+i)]=idx(n,max(0,v+dl))
def flat_top(kind,s=1.,size=(CW,CH),at=(27.5,5)):
    """平らに掛けたTシャツ。tee 半そで / kasa 大きいTシャツのうしろ+縞の長袖。s は大きさ"""
    W_,H_=size; Y,X=np.mgrid[0:H_,0:W_].astype(float); x=(X-at[0])/s; y=(Y-at[1])/s; a=np.abs(x); o=np.zeros((H_,W_),int); big=kind=='kasa'; m='c_top' if big else 'c_in'
    P=lambda q,n,v:o.__setitem__(q,(idx(n,0)+np.clip(np.broadcast_to(v,o.shape),0,4).astype(int))[q])
    bw,sl,L=(16.5,25.5,46) if big else (14.5,23.5,43); sh=.32*(a-6)               # 肩は少しなで肩
    # そで: 肩の点から外へ下がる四角。d は袖にそった長さ、e は袖の幅
    ux,uy=.66,.75; px,py=bw-2.5,3.2; d=(a-px)*ux+(y-py)*uy; e=-(a-px)*uy+(y-py)*ux; SL=17 if big else 14.5
    body=(a<=bw+(y>30)*.6)&(y>=np.maximum(0,sh))&(y<=L-.018*a*a*.4)&~((a<6)&(y<(2.0 if big else 3.6)*np.sqrt(np.clip(1-(a/6)**2,0,1))))
    arm=(d>=-3)&(d<=SL)&(e>=-.6)&(e<=10.5-.06*d)&(y>=sh)
    if big:   # 長袖: 半そでの口から、まっすぐ下がる
        lo=(np.abs(a-(px+SL*ux-3.4)-(y-16)*.05)<3.7)&(y>12)&(y<43); q=lo&~body; P(q,'navy',2-(x>0)); P(q&(((y-14)%5)<2),'paper',3-(x>0)); P(lo&~body&(y>40.4),'navy',1)
    sleeve=arm&~body
    lv=np.where(x<-bw*.45,3,np.where(x>bw*.62,1,2))+((y<5)&(x<4)); P(body,m,lv); P(sleeve,m,np.where(x<0,3,1)+(e<1.6)*(x>0))
    st=((y-4.5)%6)<2.4
    if not big: P(body&st,'c_in2',lv); P(sleeve&(((d+1)%6)<2.4),'c_in2',np.where(x<0,3,1))
    k=(body|sleeve)
    def dark(q,by=1): q=q&k; o[q]=o[q]-np.minimum(by,(o[q]-1)%5)
    dark(body&(np.abs(a-bw+1.0-(y-14)*.05)<.55)&(y>5)&(y<17))                       # そで付け
    dark(sleeve&(np.abs(d-SL+2.2)<.5)); dark(body&(np.abs(y-L+2.4)<.5))              # そで口と裾のぬい目
    for x0,y0,sx,n in((-bw+1,17,.55,11),(bw-1,18,-.6,9),(-6,L-13,.25,8),(7,L-15,-.2,10)): dark(body&(np.abs(x-x0-(y-y0)*sx)<.6)&(y>y0)&(y<y0+n)&((sx>0)|(x0>0)))   # 布の重みのしわ
    nk=(a<7.6)&(y<(3.4 if big else 5.2)*np.sqrt(np.clip(1-(a/7.6)**2,0,1))+.2)&(y>=np.maximum(-.5,sh-.6)); P(nk&body,m,3)
    inn=(a<6)&(y>=-.4)&(y<(2.0 if big else 3.6)*np.sqrt(np.clip(1-(a/6)**2,0,1)))&~body; P(inn,m,0)
    if big:
        z=1.45*s; c=dict(p=('neon',3),q=('burg',2),w=('paper',3),t=('scarf',2)); A=W.KASA; hh,ww=len(A),len(A[0])
        for j in range(int(hh*z)):
            for i in range(int(ww*z)):
                ch=A[int(j/z)][int(i/z)]
                if ch!='.': o[int(at[1]+13*s)+j,int(round(at[0]-ww*z/2+.5))+i]=idx(*c[ch])
    return o
PANT=dict(wide=(13.0,50),slim=(7.6,50),shorts=(13.2,25),loose=(15.0,51),cargo=(13.4,50),camo=(13.4,50),cord=(10.4,50),track=(11.0,50))
def flat_bot(kind):
    """平らに掛けたズボン。腰の帯、前のあき、ポケット、股の下がある"""
    w,L=PANT[kind]; Y,X=np.mgrid[0:CH,0:CW].astype(float); x=X-27.5; y=Y-7; a=np.abs(x); o=np.zeros((CH,CW),int); m='c_bot'; el=kind=='track'
    P=lambda q,n,v:o.__setitem__(q,(idx(n,0)+np.clip(np.broadcast_to(v,o.shape),0,4).astype(int))[q])
    t=np.clip((y-15)/(50-15),0,1); inn=np.where(y<15,0,.6+2.6*t); out=np.where(y<10,10.6+2.4*np.clip(y/10,0,1)**.7,13+(inn+w-13)*np.clip((y-10)/40,0,1)); q=(y>=0)&(y<=L)&(a<=out)&(a>=inn)
    u=np.where(x<0,(out-a)/np.maximum(1,out-inn),(a-inn)/np.maximum(1,out-inn)); lv=np.where(u<.34,3,np.where(u<.8,2,1))-((x>0)&(u>.55)&(u<.8)&(y>16)); P(q,m,lv)
    if kind=='camo':
        for n,sd,th in(('sand',5,.35),('plant',9,.3),('hairB',14,.42)): P(q&(noise(3.6,3.0,sd)[:CH,:CW]>th),n,lv)
    if kind=='cord': k=q&(np.floor(X+np.sign(x)*(y*.03))%3<1); o[k]-=np.minimum(1,(o[k]-1)%5)
    def dark(k,by=1): k=k&q; o[k]=o[k]-np.minimum(by,(o[k]-1)%5)
    def light(k): k=k&q; o[k]=o[k]+np.minimum(1,4-(o[k]-1)%5)
    light(y<4); dark(np.abs(y-4)<.5,2)
    if el: dark((y<4)&(X%2<1)); P(q&((np.abs(out-a-2.2)<.6)|(np.abs(out-a-4.6)<.6))&(y>4),'paper',np.where(x<0,3,2)); P(q&(np.abs(x-1.5)<.6)&(y>3)&(y<9),'paper',3)
    else:
        for c in(-8,-3,4,8): dark((np.abs(x-c)<.6)&(y<4))                              # ベルト通し
        dark((np.abs(x-.5)<.6)&(y>4)&(y<15)); dark((np.abs(x-3.4+np.clip(y-10,0,4)*.7)<.55)&(y>4)&(y<14)); P(q&(np.abs(x)<1)&(np.abs(y-2)<1),'brass',3)
    dark((np.abs(a-6.5-(y-4)*.75)<.6)&(y>4)&(y<10),2)                                  # ポケットの口
    for sx,y0,n,k in((1,15,7,.8),(-1,15,6,.8),(1,19,5,.6),(-1,20,5,.6)): dark((np.abs(x*sx-1-(y-y0)*-0-(y-y0)*k)<.6)&(y>y0)&(y<y0+n)&(x*sx>0))   # 股から出るしわ
    if kind in('cargo','camo'):
        b=(a>out-7)&(a<out-.2)&(y>22)&(y<34); light(b&(y<26)); dark(b&((np.abs(y-26)<.6)|(np.abs(y-33.4)<.6)|(np.abs(a-out+6.6)<.6)),2)
    if kind=='wide': light(y>L-5); dark(np.abs(y-L+5)<.6,2)
    elif kind=='loose':
        for y0,sl in((L-3,.12),(L-7,-.16),(L-11,.14)): dark(np.abs(y-y0-(a-8)*sl)<.55)
    else: dark(np.abs(y-L+2.2)<.5)
    o[4:7,17:39]=np.where(o[4:7,17:39]>0,o[4:7,17:39],0); o[5:7,17:39]=idx('metal',3); o[6,17:39]=idx('metal',1); o[5:9,18:20]=idx('metal',2); o[5:9,36:38]=idx('metal',2); return o
def one(n):
    o=np.zeros((CH,CW),int); k,_,s=n.partition('_'); m3=idx('metal',3); wd=idx('wood2',3)
    def hook(y=0,x=21):
        for j,r in enumerate(HANG):
            for i,c in enumerate(r):
                if c!='.': o[y+j,x+i]=m3
    if n=='none':
        hook(6)
        for i in range(17): o[11+i//2,28-i:30-i]=wd; o[11+i//2,28+i:30+i]=wd; 
        o[19:21,12:45]=wd; return o
    if k=='s': shoe(o,s); return o
    if k=='a':
        Y,X=np.mgrid[0:CH,0:CW]; P=lambda q,m,v:o.__setitem__(q,(idx(m,0)+np.broadcast_to(v,o.shape))[q])
        if s=='phones':
            r=np.hypot(X-27.5,(Y-32)*.95); P((np.abs(r-17)<1.7)&(Y<34),'metal',np.where(r>17,3,1)); P((np.abs(r-15)<.8)&(Y<22),'black',1)
            for x in(11,44):
                q=np.hypot((X-x)/6.2,(Y-41)/9.5); P(q<1,'teal',np.clip(4-((X-x+6)/4+(Y-33)/7).astype(int),1,4)); P((np.abs(q-.55)<.13),'teal',0); P((np.abs(X-(x+(6 if x<20 else -6)))<1.6)&(np.abs(Y-41)<8),'black',2)
        else:
            q=np.hypot((X-28)/15,(Y-30)/25); P((np.abs(q-1)<.06)&(Y<36),'black',np.where(X<28,3,2)); P((X>=8)&(X<48)&(Y>=33)&(Y<56),'black',np.clip(3-(Y-33)//9,1,3)); P((X>=8)&(X<48)&(Y>=33)&(Y<44),'black',np.where(Y<35,4,3)); P((X>=8)&(X<48)&(Y==44),'black',0)
            for x in(15,38): P((X>=x)&(X<x+3)&(Y>=40)&(Y<49),'metal',1); P((X>=x)&(X<x+3)&(Y>=45)&(Y<47),'metal',4)
        return o
    if n in('i_tee','t_tee','t_kasa'): o=flat_top('kasa' if s=='kasa' else 'tee'); hook(); return o
    if k=='b': o=flat_bot(s); hook(); return o
    b=W.Body(dict(arms=((0,-7,5),(0,-7,5))),hip=44.3)
    q=W.layer(b,n,{})[0]
    if n=='t_disc': q=q+W.headwear(b,'hoodd')
    q=[p for p in q if p[1] not in(W.SK,'hairK')]
    yaw=205 if s in BACK else 28 if k=='h' else 22; sc=dict(t=1.45,h=2.5)[k]*dict(t_coat=.69,t_disc=.97).get(n,1); Z=330
    im=W.bake_index(q,(160,Z),(80,320),yaw=yaw,pitch=12 if k=='h' else 5,scale=sc); 
    ys,xs=np.where(im>0); im=im[ys.min():ys.max()+1,xs.min():xs.max()+1]; h,w=im.shape
    top=5 if k=='t' else max(0,CH-3-h)
    if k=='t': hook()
    if h+top>CH or w>CW: print(n,'はみ出し',w,h)
    im=im[:CH-top,:CW]; h,w=im.shape; x=(CW-w)//2; r=o[top:top+h,x:x+w]; r[im>0]=im[im>0]
    return o
if __name__=='__main__':
    with Pool(7) as p: F=p.map(one,NAME,1)
    n=-(-len(F)//COLS); A=np.zeros((n*CH,COLS*CW),'u1')
    for i,f in enumerate(F): A[i//COLS*CH:i//COLS*CH+CH,i%COLS*CW:i%COLS*CW+CW]=f
    Image.fromarray(A).save(G+'wear_icons.png',optimize=True); json.dump(dict(w=CW,h=CH,cols=COLS,names=NAME),open(G+'wear_icons.json','w'))
    if len(sys.argv)>1:
        r=A.astype(int); 
        for a,c in dict(c_top='rust',c_in='tee',c_in2='navy',c_bot='denim',c_shoe='brick',c_hat='must').items(): k=mat(A)==N.index(a); r[k]=A[k].astype(int)+(N.index(c)-N.index(a))*5
        r[A==0]=idx('stock',1); show(r,sys.argv[1],3)
