"""サイトの通り（1040×378）を描く。左から、橋、もどりや、留守の間、四階半、空き地。
python3 sites.py 元の絵のフォルダ 出力フォルダ
元の絵は、コミット 42babf0 の assets/street（建てかけの家と空の倉庫があったころの通り）。"""
import os, sys; from px import *
O=load3(sys.argv[1]); PARTS=os.path.join(HERE,'../parts/')
W=1040; p=Px(W); D,N,G,XX,YY,noise=p.D,p.N,p.G,p.XX,p.YY,p.noise; box,ell,poly,put,light,shade,line,rim=p.box,p.ell,p.poly,p.put,p.light,p.shade,p.line,p.rim
def lay(sx0,sx1,dx,fade=14):
    """前の絵に、ざらつきでなじませながら続ける"""
    m=np.ones((378,1344),bool)
    if fade:
        r=np.random.RandomState(sx0).rand(378,fade); m[:,sx0:sx0+fade]=r<np.linspace(0,1,fade); m[:252,sx0:sx0+fade]=True
        hole=p.D[:,dx:dx+fade,3]<128; m[:,sx0:sx0+fade]|=hole
    p.paste(O,sx0,sx1,dx,mask=m)
lay(709,748,0,0); lay(975,1052,14,30); lay(975,1052,70,20); lay(972,1052,120); lay(972,1052,180); lay(980,1052,245); lay(975,1052,305)
lay(975,1052,362,14); lay(972,1052,425); lay(980,1052,490); lay(975,1052,550); lay(972,1052,610); lay(990,1052,650,20)
m=np.ones((378,1344),bool); m[326:,:26]=np.random.RandomState(1).rand(52,26)<np.linspace(0,1,26); m[:326,:116]=False; p.paste(O,0,224,664,mask=m); lay(569,741,880,10)

# ---- 掘割と橋 ----
cx=106; gy=lambda y:55*(y-252)/78
sea=lambda y: O[0][y,1000:1052,:3].mean(0)
row=np.array([sea(min(y,266)) for y in range(378)]); wave=((np.sin(XX*.35+YY*1.7)+np.sin(XX*.13-YY*.9))>1.15)
water=(row[:,None,:]+np.array([0,4,10])*np.clip((YY-258)/20,0,1)[...,None])*(1-.0022*np.clip(YY-262,0,80))[...,None]*(1+.10*wave)[...,None]
hole=(YY>=253)&(YY<331)&(np.abs(XX-cx)<np.maximum(gy(np.maximum(YY,290)),0)); put(hole,water,2)
stone=np.array([132,128,116.])
blocks=lambda s,k: stone*k*(1-.24*(((YY-252)%8)<1)-.18*(((XX+((YY-252)//8)*9)%17)<1))[...,None]
for q,k in (([(cx-55,330),(cx-27,290),(cx-27,308),(cx-39,331)],.62),([(cx+55,330),(cx+27,290),(cx+27,308),(cx+39,331)],.86)): put(poly(q)&(YY<331),blocks(1,k),6)
for q in ([(cx-56,331),(cx-28,290),(cx-25,290),(cx-52,331)],[(cx+56,331),(cx+28,290),(cx+25,290),(cx+52,331)]): put(poly(q)&(YY<331),stone*1.22,6)
for x in (cx-30,cx+25): put(box(x,266,6,25),stone*(1.12 if x<cx else .9),6); put(box(x-1,264,8,3),stone*1.3,4)
# 小舟
boat=poly([(cx-14,296),(cx+15,296),(cx+10,303),(cx-10,303)]); put(boat,hx('8a5f3c')); put(box(cx-14,295,30,2),hx('b98a58')); put(box(cx-3,297,8,2),hx('5f4030')); rim(boat); shade((YY>=304)&(YY<306)&(np.abs(XX-cx)<13),.75)
# らんかん
iron=hx('4d6a5c')
for y,h in ((302,3),(327,2)): put(box(cx-60,y,121,h),iron*(1.2 if y<310 else .9),3)
for x in range(cx-54,cx+56,6): put(box(x,305,1,22),iron*.85,3)
for k in range(5):
    x=cx-48+k*24; a=np.hypot((XX-x)/10.5,(YY-327)/18.); put((a<1)&(a>.86)&(YY<327),iron*1.05,3)
put(box(cx-60,301,121,1),iron*1.6,3)
for x in (cx-66,cx+56):
    put(box(x,290,11,42),stone*1.12*(1-.16*((YY%14)==0)-.22*(XX>x+8)+.10*(XX<x+2))[...,None],6); put(box(x-2,287,15,4),stone*1.34,4); put(box(x-2,331,15,3),stone*.8,4)
    put(box(x+4,276,3,11),hx('3a3034'),2); b=ell(x+5.5,271,5.6,6); put(b,hx('f3e8c8')*(1-.14*(XX>x+7))[...,None],2); light(b,(150,116,60)); rim(b); put(box(x+3,264,6,2),hx('3a3034'),1)
p.spill(cx-60,331,352,26,(130,86,38)); p.spill(cx+61,331,352,26,(130,86,38))

# ---- もどりや（靴と傘の修理店）。店の正面だけを立てた看板建築 ----
X0,X1=188,350; C=(X0+X1)//2; och,teal,cream,wood,dark=hx('d2a75c'),hx('2c5f60'),hx('efe2c0'),hx('8a5f3c'),hx('4a342c')
shade((YY>=326)&(YY<334)&(XX>X0-4)&(XX<X1+12-(YY-326)),.74)
# うしろの瓦屋根が少しのぞく
back=poly([(X0+10,206),(X0+26,184),(X1+4,184),(X1+16,206)]); put(back,hx('56657a')*(1+.2*((YY%5)<1)-.24*((YY%5)>=4)-.1*((XX%6)==0))[...,None],6); rim(back)
side=poly([(X1,188),(X1+23,198),(X1+23,320),(X1,327)]); put(side,och*.60*(1-.07*(((YY-(XX-X1)*.2)%18)<1))[...,None],6); put(side&(XX>=X1+21),och*.46,4); put(side&(YY>=312-(XX-X1)*.28),hx('6f6a62'),6)
for q in ([(X1+7,214),(X1+16,216.5),(X1+16,238),(X1+7,237)],[(X1+7,268),(X1+16,268),(X1+16,288),(X1+7,289)]):
    w=poly(q); put(w,hx('41565f'),3); light(w,(150,100,44)); rim(w,hx('5a4630'))
put(poly([(X1-1,186),(X1+25,196),(X1+25,199),(X1-1,190)]),cream*.66,4); shade(poly([(X1+23,322),(X1+34,322),(X1+20,333),(X1-4,333)]),.72)
body=box(X0,186,X1-X0,142)|poly([(X0,186),(X0,178),(X0+30,178),(X0+30,168),(C-26,168),(C-20,160),(C+20,160),(C+26,168),(X1-31,168),(X1-31,178),(X1-1,178),(X1-1,186)])
streak=.05*np.sin(XX*.9)*np.clip((236-YY)/60,0,1)+.05*(noise>.9)-.10*np.clip((YY-300)/28,0,1)
put(body,och*(1+streak-.10*(XX>X1-7)+.07*(XX<X0+4))[...,None],6)
# 笠木と段の影
edge=body&~np.roll(body,3,0); put(edge,cream*1.0,4); put(np.roll(edge,3,0)&body&~edge,och*.66,4)
for x in (X0,X1-9): put(box(x,188,9,140),och*1.13*(1-.18*((YY-188)%18==0))[...,None],5); put(box(x+8 if x==X0 else x,188,1,140),och*.62,3)
put(box(X0,242,X1-X0,4),cream*.96,4); put(box(X0,246,X1-X0,2),och*.55,3)
# 店名の板。塗りの板に、切り抜いた字
bx,by,bw,bh=C-58,172,116,30; put(box(bx-2,by-2,bw+4,bh+4),dark); put(box(bx,by,bw,bh),teal*(1+.06*((YY-by)%7<1)-.05*((YY-by)%7>5))[...,None],4); put(box(bx+2,by+2,bw-4,1)|box(bx+2,by+bh-3,bw-4,1),hx('c79a4c'),2)
p.text('もどりや',bx+7,by+3,hx('fff0cc'),(150,124,78),font=IPA,size=25,step=26,thr=88,bold=True)
light(box(bx,by,bw,bh),(26,40,38))
# 看板の上の灯り
for x in (C-38,C,C+38): put(line([(x,by-3),(x,by-9),(x+3,by-11)]),hx('3a3034'),1); q=poly([(x-3,by-5),(x+3,by-5),(x+2,by-9),(x-2,by-9)]); put(q,hx('3a3034'),1); light(box(x-3,by-5,7,1),(200,160,90)); 
p.warm(box(bx-6,by-6,bw+12,bh+12),np.maximum.reduce([p.near(x,by,16) for x in (C-38,C,C+38)])*.9)
# 二階の窓
def window(x,y,w,h,who=None):
    put(box(x-3,y-3,w+6,h+6),cream*.95); put(box(x-1,y-1,w+2,h+2),teal*.8); q=box(x,y,w,h); put(q,hx('54707c')*(1+.16*((XX-x+YY-y)%13<4))[...,None],3)
    light(q,np.array([206,142,62.]),1-.012*(YY-y)+.08*noise); c=q&(np.abs(XX-x-w/2+.5)>w*.30+2.4*np.sin((YY-y)/h*2.8)); put(c,hx('e8dcc0')*(1-.12*((XX%3)==0))[...,None],3); light(c,(116,76,34))
    if who: m=q&(ell(x+w*.55,y+h*.52,3.4,4)|ell(x+w*.55,y+h,7,7.5)); G[m,:3]*=.34
    put(box(x+w//2,y,1,h),teal*.8); put(box(x,y+h//2-2,w,1),teal*.8); put(box(x-4,y+h+3,w+8,3),cream*1.04); shade(box(x-4,y+h+6,w+8,1),.7)
window(X0+18,211,24,24); window(C-12,211,24,24,True); window(X1-42,211,24,24)
# 雨どい
put(box(X1-5,190,2,136),hx('6a5a48')*(1-.3*((YY%22)==0))[...,None],3)
# 一階。木の建具
base=box(X0+9,262,X1-X0-18,64); put(base,wood*(1+.10*((XX%9)<1)-.2*((XX%9)>7))[...,None],5); put(box(X0+9,319,X1-X0-18,9),hx('8d877c')*(1-.2*((XX%15)==0))[...,None],6)
def pane(x,y,w,h): put(box(x-2,y-2,w+4,h+4),dark); q=box(x,y,w,h); put(q,hx('5a4636')*(1-.004*(YY-y))[...,None],4); light(q,np.array([196,136,64.]),1-.008*(YY-y)+.05*noise); return q
umb=[hx('2f7f7a'),hx('c8503f'),hx('e3b341'),hx('35507e'),hx('e8dcc0')]
def folded(x,y,h,c,g=(60,40,18)):
    m=poly([(x-2,y+4),(x+2,y+4),(x+3,y+h*.45),(x,y+h),(x-3,y+h*.45)]); put(m,c*(1+.18*(XX<x)-.18*(XX>x))[...,None],2); light(m,g); m=line([(x,y),(x,y+4)]); put(m,hx('d8c8a0'),1); m=line([(x,y),(x+2,y-1),(x+3,y+1)]); put(m,wood*1.2,1); light(m,(50,34,14))
# 左の窓: つるした傘と、直した靴の棚
q=pane(X0+14,266,38,46); rail=box(X0+14,269,38,1); put(rail,hx('d8b46a')); light(rail,(60,40,16))
for i,c in enumerate((0,2,1,3)): folded(X0+20+i*8.6,270,20,umb[c]*.95)
for y in (299,310): b=box(X0+14,y,38,2); put(b,wood*1.15); light(b,(56,36,14))
def shoe(x,y,c,f=1):
    m=np.zeros((378,W),bool)
    for j,r in enumerate(('##.....','###....','######.','#######')):
        for i,ch in enumerate(r[::f]): m[y+j,x+i]=ch=='#'
    put(m,c*(1+.14*(YY<y+2))[...,None],1); light(m,(66,44,22)); s=box(x,y+4,7,1); put(s,hx('2a1f1c'),0)
for i,c in enumerate(('8a3a34','6a4630','2f5f62','c79a4c')): shoe(X0+16+i*9,294,hx(c),1 if i%2 else -1)
# まん中: 引き戸
dx=C-22; put(box(dx-3,262,50,62),dark*.9)
for x in (dx,dx+23):
    put(box(x,264,21,56),teal*1.05); g=box(x+3,268,15,34); put(g,hx('c9c4a6')); light(g,np.array([214,152,70.]),1-.012*(YY-268)); 
    for y in (279,290): put(box(x+3,y,15,1),teal*.8)
    put(box(x+10,268,1,34),teal*.8); light(box(x,303,21,14),(30,24,12))
put(box(dx+21,264,2,56),dark*.8); put(box(dx+18,296,1,5)|box(dx+25,296,1,5),hx('e8c46a'))
card=box(dx+27,282,9,6); put(card,cream); put(box(dx+28,284,7,1),hx('8a3a34'),0); light(card,(90,70,40))
# 右の窓: 直す人の机。手もとの灯りと、うつむく影
q=pane(X1-52,266,38,46); lampx=X1-24
sh=q&(ell(X1-39,285,4.2,4.6)|poly([(X1-48,313),(X1-46,294),(X1-39,289),(X1-32,294),(X1-29,303),(X1-26,305),(X1-26,313)])|line([(X1-34,296),(X1-27,301)],3)); put(sh,hx('3a2c2a'),2); light(sh,(38,24,10))
put(ell(X1-39,282,4.4,2.2)&q&(YY<283),hx('4a5a62'),1)
desk=q&(YY>=305); put(desk,wood*1.2); light(desk,(110,72,32)); put(line([(lampx,266),(lampx,281)]),hx('2a2422'),0); sh=poly([(lampx-5,286),(lampx+5,286),(lampx+2,281),(lampx-2,281)]); put(sh,teal*.9,1); b=box(lampx-3,287,7,2); put(b,hx('fff0c0'),0); light(b,(120,100,60)); p.warm(q,p.near(lampx,298,13)*1.3,(.8,.6,.34))
shoe(lampx-4,300,hx('a8443c'),-1); put(box(X1-50,272,14,1),wood); 
for i,c in enumerate('c8503f e3b341 2f7f7a e8dcc0'.split()): b=box(X1-49+i*4,268,3,4); put(b,hx(c),0); light(b,(50,34,16))
# 日よけ
for k in range(12):
    m=box(X0+6-k//3,250+k,X1-X0-12+2*(k//3),1); put(m,np.where((((XX-X0-6)//9)%2==0)[...,None],teal*1.25,cream)*(1.06-.03*k),3); light(m,(66,44,20),.8)
for x in range(X0+3,X1-3,9): put(ell(x+4.5,262,4.4,3)&(YY>=262),(teal*1.05 if ((x-X0-3)//9)%2==0 else cream*.86),3)
shade(box(X0+9,265,X1-X0-18,3),.66)
# 袖看板: 長ぐつの形
put(box(X0-14,214,15,2),hx('3a3034')); b=poly([(X0-20,219),(X0-10,219),(X0-10,234),(X0-4,237),(X0-4,243),(X0-20,243)]); put(b,hx('e3b341')*(1+.1*(XX<X0-16))[...,None],3); light(b,(120,84,28)); rim(b); put(box(X0-20,241,17,2),hx('6a4630'),1); put(box(X0-20,222,11,2),teal,1); light(box(X0-20,222,11,2),(20,40,40)); put(box(X0-15,216,1,3),hx('3a3034'))
# 店先: 傘立て、長いす、鉢
st=box(X0+4,306,15,20); 
for i,c in enumerate((1,0,3)): folded(X0+7+i*5,298,18,umb[c],(30,20,10))
put(st,hx('6b7470')*(1-.22*((XX%4)==0)+.1*(XX<X0+7))[...,None],3); rim(st)
put(box(X1-50,317,34,3),wood*1.4); put(box(X1-47,320,2,9)|box(X1-20,320,2,9),dark); shoe(X1-44,312,hx('6a4630')); shoe(X1-34,312,hx('6a4630'))
m=p.sprite(part(PARTS+'pot.png'),X1-14,305); p.warm(m,np.full(XX.shape,.35))
put(box(C-28,324,57,5),hx('a49d8e')*(1+.12*(YY<325)-.22*(YY>327))[...,None])

# 屋根の上の大きな傘。黄色いつぎ当ては、直したしるし
ux,uy,r=C,126,54; put(box(ux-1,127,3,37),wood*1.25); put(box(ux+1,127,1,37),wood*.8)
for s in (-1,1): put(line([(ux,144),(ux+s*16,161)],2),hx('5a6066'),2); 
rib=np.linspace(-r,r,7); top=uy-32
dome=(((XX-ux)/r)**2+((YY-uy)/34.)**2<=1)&(YY<=uy+1)
for a,b in zip(rib[:-1],rib[1:]): dome&=~(ell(ux+(a+b)/2,uy+3,(b-a)/2-.5,7))
ut=(XX-ux)/np.maximum(np.sqrt(np.clip(1-((YY-uy)/34.)**2,.02,1)),.1)/r   # 骨にそった横の位置
seg=np.floor((ut+1)*3).astype(int); c=hx('2f7f7a')*(1.16-.09*seg+.10*(seg%2)+.10*np.clip((uy-14-YY)/20,0,1))[...,None]; put(dome,c,4)
d=np.abs((ut+1)*3-np.round((ut+1)*3)); put(dome&(d<.055),hx('1f5654'),2)
put(box(ux-1,top-7,3,6),wood*1.2); put(box(ux-4,top-2,9,3),hx('1f5654'),2)
for x in rib: put(box(round(ux+x)-1,uy,2,2),hx('e8dcc0'),1)
pt=poly([(ux+14,104),(ux+30,107),(ux+28,121),(ux+12,118)]); put(pt,hx('e3b341')*(1+.08*((XX+YY)%4<2))[...,None],3)
e=pt&~(np.roll(pt,1,0)&np.roll(pt,-1,0)&np.roll(pt,1,1)&np.roll(pt,-1,1)); put(e&((XX+YY)%4<2),cream,0); put(e&((XX+YY)%4>=2),hx('8a5a20'),0); rim(dome|pt)
put(line([(ux+1,160),(ux+1,164)],3),wood)
p.warm(dome|pt,np.clip(1.15-(uy-YY)/44,0,1)*.9,(.62,.52,.34)); light(dome&(YY>uy-5),(40,34,18))
put(box(ux-2,uy-1,5,3),hx('ffe9b0'),0); light(box(ux-2,uy-1,5,3),(150,120,70))
p.spill(C,326,352,60,(165,108,46)); p.spill(X0+38,326,346,30,(150,100,44)); p.spill(X1-38,326,346,30,(150,100,44))

# ---- 四階半（架空のセレクトショップ）。まん中に昇降機の通る、細長い百貨店 ----
# 昇降機の箱と観覧車のかごは動くので、street.js の drawShop が描く。ここには通り道と輪だけを描く
Q0,Q1=670,780; M=(Q0+Q1)//2; pink,dk,red,crm=hx('dc8a74'),hx('1c4a45'),hx('c8392b'),hx('f1dfc0'); S1=Q1+27
sl=lambda y: y+(XX-Q1)*(.36*(236-y)/100)                         # 横の壁の、奥へ下がる線
side=(XX>=Q1)&(XX<S1)&(YY>=sl(140))&(YY<sl(328)); put(side,pink*.60*(1-.08*(((XX-Q1)%9)==0))[...,None],6)
for y in (168,196,224,246,276): put(side&(np.abs(YY-sl(y))<1.2),crm*.62,3)
for y,h in ((149,13),(175,14),(202,14),(253,15)):
    for x in (Q1+5,Q1+16): w=side&(XX>=x)&(XX<x+6)&(YY>=sl(y))&(YY<sl(y+h)); put(w,hx('38535a'),3); light(w,(156,104,48))
put(side&(XX>=S1-2),pink*.45,3); shade(poly([(S1,321),(S1+15,321),(S1,334),(Q1,334)]),.70)
face=box(Q0,140,Q1-Q0,188); put(face,pink*(1+.05*np.sin(XX*.8)*(YY<200)-.10*(XX>=Q1-5)+.10*(XX<Q0+3))[...,None],6)
for x in (Q0,Q1-6): put(box(x,140,6,136),pink*1.14*(1-.16*(((YY-140)%14)==0))[...,None],4); put(box(x+5 if x==Q0 else x,140,1,136),pink*.68,2)
# 階ごとの部屋。大きな窓の中が見える
FL=[(144,22,'f0cdb4'),(172,20,'ef7f3f'),(200,22,'eec45c'),(228,16,'9fb58a'),(250,22,'efa593')]   # 上から 5階、四階半の上、4階…（窓の上、高さ、壁の色）
def room(x,w,y,h,col,k=1.):
    put(box(x-1,y-1,w+2,h+2),dk); q=box(x,y,w,h); c=hx(col); put(q,c*.80*(1+.12*(YY-y<3)-.10*(YY>=y+h-3))[...,None],3); light(q,c*np.array([.62,.50,.30])*k,1-.018*(YY-y)); return q
def folk(x,y,c,h=11):                                              # 窓の中の小さな人
    put(ell(x,y-h+2,2,2.2),hx('2a2220'),0); put(box(x-1,y-h+2,3,2),hx('e8b896'),0); m=poly([(x-1,y-h+4),(x+1,y-h+4),(x+2,y-2),(x-2,y-2)]); put(m,hx(c),1); put(box(x-1,y-2,1,2)|box(x+1,y-2,1,2),hx('2a2220'),0); light(ell(x,y-h/2,4,h/2+1)&m,(46,34,20))
L0,R0,WW=Q0+9,M+11,35
for i,(y,h,c) in enumerate(FL):
    room(L0,WW,y,h,c,1.15 if i==1 else 1); room(R0,WW,y,h,c,1.15 if i==1 else 1); f=y+h
    for x in (L0+9,R0+24): put(box(x,y,1,3),dk,0); b=poly([(x-3,y+5),(x+3,y+5),(x+1,y+3),(x-1,y+3)]); put(b,hx('fff2d0'),0); light(b,(60,56,44))
    put(box(Q0+6,f+1,Q1-Q0-12,3),crm*.95,3); put(box(Q0+6,f+4,Q1-Q0-12,1),pink*.6,2)
y,h,_=FL[0]; 
for x in (L0+6,L0+22,R0+8): put(box(x-4,y+14,9,1),crm,0); put(box(x,y+15,1,7),hx('8a5f3c'),0); put(box(x-2,y+11,3,3),hx('c8392b'),0)
folk(L0+14,y+h,'7a2430'); folk(R0+18,y+h,'2f5f9a')
y,h,_=FL[1]; put(box(L0+4,y+6,26,1)|box(L0+4,y+6,1,14)|box(L0+29,y+6,1,14),hx('3a2a24'),0)
for i,c in enumerate(('1c4a45','efe2c4','c8392b','1c4a45','e9dcc0')): m=poly([(L0+7+i*5,y+7),(L0+9+i*5,y+7),(L0+11+i*5,y+16),(L0+5+i*5,y+16)]); put(m,hx(c)*(1+.12*((XX%5)==0))[...,None],1); light(m,(46,30,14))
put(box(R0+3,y+13,15,7),dk,1); put(box(R0+2,y+12,17,1),crm,0); folk(R0+10,y+13,'f0e6d2',8); folk(R0+28,y+h,'2f5f9a')
y,h,_=FL[2]
for j in (5,11): put(box(L0+4,y+j+3,26,1),hx('8a5f3c'),0)
for i in range(6):
    for j,o in ((5,0),(11,2)): put(box(L0+5+i*4,y+j,3,3),hx(('c8392b','2f5f9a','f1dfc0')[(i+o)%3]),0)
coat=box(R0+9,y+6,8,13)|box(R0+7,y+7,2,8)|box(R0+17,y+7,2,8); put(coat,hx('24405a'),1); light(coat,(40,30,16)); put(box(R0+12,y+4,2,2)|box(R0+12,y+19,2,2),hx('6a4630'),0); put(box(R0+12,y+7,1,12),hx('e0a83c'),0); put(box(R0+7,y+21,12,1),crm,0); folk(R0+27,y+h,'c9bfae')
y,h,_=FL[3]; put(box(L0+3,y+9,28,1),hx('8a5f3c'),0)
for i in range(7): put(box(L0+4+i*4,y+5+(i%2),3,4-(i%2)),hx(('c8392b','f1dfc0','e3b341','1c4a45')[i%4]),0)
folk(R0+12,y+h,'c8392b',10); folk(R0+20,y+h,'e3b341',8)
y,h,_=FL[4]
for i in range(3): m=ell(L0+7+i*10,y+8,4.5,3)&(YY<y+9); put(m,hx(('f1dfc0','c8392b','1c4a45')[i]),0); light(m,(40,26,12)); put(box(L0+7+i*10,y+8,1,6),hx('8a5f3c'),0)
folk(R0+9,y+h,'1c4a45'); put(box(R0+17,y+14,14,8),dk,1); put(box(R0+16,y+13,16,1),crm,0)
# 昇降機の通り道
sh=box(M-9,142,19,134); put(sh,dk*.55,2); put(box(M-10,141,1,136)|box(M+10,141,1,136),red,2); put(box(M-5,142,1,134)|box(M+5,142,1,134),dk*1.3,1); light(sh,(8,18,16))
for y in range(150,276,9): put(box(M-5,y,11,1),dk*.95,1)
# 屋上: 手すり、塔屋、観覧車の輪、旗
put(box(Q0-3,136,Q1-Q0+5,5),crm*(1-.18*(YY>138))[...,None],3); put(poly([(Q1+1,136),(S1+2,144.5),(S1+2,148.5),(Q1+1,141)]),crm*.66,3)
for x in range(Q0,Q1,5): put(box(x,128,1,8),crm*.9,1)
put(box(Q0-1,127,Q1-Q0+1,1),crm,1); put(box(M-9,122,20,14),pink*.92,4); put(box(M-11,119,24,4),crm,3); c=ell(M+.5,129,3.6,3.6); put(c,crm,0); light(c,(120,104,70)); put(box(M,127,1,3)|box(M,129,2,1),dk,0)
wx,wy,wr=Q0+24,111,18; d=np.hypot(XX-wx,YY-wy)
for a in (-1,1): put(line([(wx,wy),(wx+a*10,136)],2),red,2)
put((d<wr+.5)&(d>wr-.9),hx('e0a83c'),2); put((d<wr-3.6)&(d>wr-4.7),hx('e0a83c')*.86,2)
for k in range(8): put(line([(wx,wy),(wx+np.cos(k*np.pi/4)*wr,wy+np.sin(k*np.pi/4)*wr)])&(d<wr),crm*.86,1)
put(d<2.4,red,0); ring=(d<wr+.5)&(d>wr-.9)&(((np.degrees(np.arctan2(YY-wy,XX-wx))+360)%30)<11); light(ring,(150,116,60))
folk(M+22,136,'1c4a45',12); folk(M+29,136,'c8392b',9)
# 一階: 店名の板、日よけ、回り扉、飾り窓
put(box(Q0-2,276,Q1-Q0+4,52),dk*(1+.07*((XX%8)<1)-.10*(YY>320))[...,None],4); bd=box(Q0+3,277,Q1-Q0-6,20); put(box(Q0+2,276,Q1-Q0-4,22),crm*.9,2); put(bd,hx('f0ab9a'),3); light(bd,(74,46,32))
p.text('四階',M-34,279,hx('17302f'),(4,6,6),font=IPA,size=16,step=18,thr=84,bold=True); hb=box(M+6,275,22,24); put(hb,red,2); light(hb,(60,14,10)); put(box(M+7,276,20,22)&~box(M+8,277,18,20),hx('f0ab9a'),0); p.text('半',M+9,279,hx('fff0d8'),(120,96,70),font=IPA,size=16,thr=84,bold=True); rim(hb,(60,24,20))
for k in range(7): m=box(Q0+1-k//3,298+k,Q1-Q0-2+2*(k//3),1); put(m,np.where((((XX-Q0)//8)%2==0)[...,None],red,crm)*(1.05-.045*k),3); light(m,(66,42,20),.8)
shade(box(Q0+3,305,Q1-Q0-6,2),.62)
for x,w in ((Q0+5,33),(Q1-38,33)): q=box(x,307,w,15); put(box(x-1,306,w+2,17),crm*.8,2); put(q,hx('5a3a30'),3); light(q,(196,128,62),1-.02*(YY-307)); put(box(x-2,323,w+4,2),crm*.7,2)
bus=box(Q0+10,314,20,6); put(bus,red,1); put(box(Q0+10,314,20,1),crm,0); put(box(Q0+12,315,3,2)|box(Q0+17,315,3,2)|box(Q0+22,315,3,2),hx('bfe0de'),0); light(bus,(60,40,24)); put(ell(Q0+14,320.5,1.6,1.6)|ell(Q0+25,320.5,1.6,1.6),hx('2a2220'),0)
for i,c in enumerate(('24405a','efe2c4','c8392b')): m=poly([(Q1-33+i*10,310),(Q1-30+i*10,310),(Q1-28+i*10,319),(Q1-35+i*10,319)]); put(m,hx(c),1); light(m,(56,40,22))
dr=box(M-12,306,25,22); put(dr,hx('c79a4c'),2); light(dr,(60,40,14))
for x in (M-10,M-3,M+5): q=box(x,308,6,18); put(q,hx('c9c4a6'),2); light(q,(214,152,70))
put(box(M-1,308,2,18),hx('8a5f3c'),1); put(box(M-17,326,35,3),hx('a49d8e')*(1+.12*(YY<327))[...,None],4)
# 袖看板
vb=box(Q0-15,176,13,54); put(box(Q0-3,181,4,2)|box(Q0-3,222,4,2),dk,1); put(vb,red,2); light(vb,(70,16,12)); rim(vb,(60,24,20))
for i,ch in enumerate('四階半'): p.text(ch,Q0-15,178+i*17,hx('fff0d8'),(120,96,70),font=IPA,size=13,thr=84)
p.spill(M,328,354,50,(170,108,52)); p.spill(Q0+20,328,346,24,(150,96,44)); p.spill(Q1-20,328,346,24,(150,96,44))
# 四階半の古び。壁のざらつき、雨だれ、はげ、ひび、根元の汚れと草。部屋の中と看板は汚さない
def soft(seed,n):                                                 # 大きなむら。n マスごとの乱数をなめらかにつなぐ
    r=np.random.RandomState(seed).rand(378//n+2,W//n+2); fy,fx=YY/n,XX/n; y,x=fy.astype(int),fx.astype(int); u,v=fx-x,fy-y; return (r[y,x]*(1-u)+r[y,x+1]*u)*(1-v)+(r[y+1,x]*(1-u)+r[y+1,x+1]*u)*v
def tint(m,k): shade(m,np.round(np.asarray(k)[m]*16)[:,None]/16)
bay=np.zeros_like(face)
for y,h,_ in FL: bay|=box(L0-1,y-1,WW+2,h+2)|box(R0-1,y-1,WW+2,h+2)
wall=face&~bay&~box(M-10,141,21,136)&~box(Q0-3,276,Q1-Q0+6,60); brick=side&(D[...,0]>D[...,2]*1.15); blot=soft(3,9)*.6+soft(4,4)*.4
tint(wall|brick,1+.20*(blot-.5)-.10*(noise>.86)+.07*(noise<.07))
for y,h,_ in FL:                                                  # 窓の下と梁の下に、雨だれと錆
    for x0 in (Q0+1,L0+3,L0+WW-5,R0+2,R0+WW-4,Q1-5):
        for j in range(3):
            x=x0+j*2-(j>1); n=int(5+11*noise[y,x]); tint(box(x,y+h+1,1,n)&face&~bay,.74+.02*(YY-y-h))
for y in (168,196,224,246,276):                                   # 横の壁の段の下も、すすける
    tint(brick&(YY>=sl(y)+1)&(YY<sl(y)+3+6*soft(7,3)),np.full_like(noise,.84))
win=side&~brick; win=p.grow(p.grow(p.grow(win)))
bald=(wall|brick)&~win&(soft(21,7)*.6+soft(5,3)*.4>.735); put(bald,np.where(side[...,None],hx('a98672'),hx('d3b8a4')),7); tint(np.roll(bald,1,0)&~bald&(wall|brick),np.full_like(noise,.72))
for y in range(150,274,5): put(brick&(np.abs(YY-sl(y))<.5)&(blot<.62),pink*.40,3)
for a in ([(Q1-3,152),(Q1-5,160),(Q1-3,166),(Q1-4,173)],[(Q0+2,206),(Q0+4,214),(Q0+2,221)],[(S1-5,206),(S1-8,215),(S1-6,226),(S1-9,233)]): put(line(a)&(face|side)&~bay,pink*.42,2)
top=box(Q0-3,136,Q1-Q0+5,5); tint(top,1-.16*(blot>.55)-.12*(noise>.85)); base=box(Q0-2,298,Q1-Q0+4,30); tint(base,1-.14*(noise>.88)); tint(box(Q0-2,320,Q1-Q0+4,8)|(side&(YY>=sl(316))),.90-.16*blot)
cl=np.where(((XX-Q0)//8%2==1)&(blot>.52)&(YY>=298)&(YY<305),.86,1.); tint(box(Q0-2,298,Q1-Q0+4,7),cl)
R=np.random.RandomState(12); gr=[hx(c) for c in ('5f7a34','7c9340','465f2c','94a552')]
def tuft(x,y,n,h):
    for _ in range(n):
        q,t=x+R.randint(-3,4),R.randint(2,h+1); put(line([(q,y),(q+R.randint(-2,3),y-t)]),gr[R.randint(4)]*(.9+.2*R.rand()),4)
for x,n,h in ((Q0-2,9,8),(Q0+6,4,4),(Q0+27,3,3),(M-19,4,4),(M+19,5,5),(Q1-24,3,3),(Q1-6,5,5),(Q1+2,8,7)): tuft(x,329,n,h)
for x in range(Q1+7,S1+3,5): tuft(x,round(328-(x-Q1)*(328-321)/(S1-Q1)),4,5)
# ---- 留守の間（架空の雑誌）。だれもいない平屋。引き戸は動くので、street.js の drawRusu が描く。ここには戸の奥の土間だけを描く ----
H0,H1=392,574; hc=482; E0,E1=379,587; SE=612; slate,plas,ita,aqua,cream2=hx('5f6d74'),hx('d8cfb8'),hx('5b463a'),hx('6fb9bd'),hx('efe6cf')
# 柿の木（家の右うしろ）
def bough(x,y,a,l,w):
    if l<4: return
    x2,y2=x+np.cos(a)*l,y+np.sin(a)*l; m=line([(x,y),(x2,y2)],w)&(XX<655); put(m,hx('5a4a40'),6)
    if w>1: put(np.roll(m,1,1)&~m&(D[...,3]>0)&(YY>190),hx('41352f'),3)
    for d,k in ((-.55+.3*TR.rand(),.74),(.45+.3*TR.rand(),.68)): bough(x2,y2,a+d,l*k,max(1,w-1))
    tips.append((x2,y2))
TR=np.random.RandomState(6); tips=[]; bough(632,322,-1.62,34,5)
for x,y in tips[::3]:
    if y<275: m=ell(x,y+3,3.1,2.9)&(x<650); put(m,hx('e8862e')*(1.12-.10*(YY-y))[...,None],3); put(box(round(x)-1,round(y),3,1)&(x<650),hx('5f7a34'),0)
# 横の壁と、寄棟の屋根
hs=lambda y: y+(XX-H1)*(.36*(236-y)/100); sw=(XX>=H1)&(XX<SE-10)&(YY>=230)&(YY<hs(322)); put(sw&(YY<258),plas*.62,6); put(sw&(YY>=258),ita*.62*(1-.18*(((XX-H1)%6)==0))[...,None],5); put(sw&(np.abs(YY-hs(258))<1.5),ita*.45,2)
w=poly([(H1+8,266),(H1+20,266),(H1+20,284),(H1+8,285)]); put(w,hx('39474c'),3); rim(w,ita*.45); shade(poly([(SE-10,316),(SE+6,316),(SE-8,331),(H1,331)]),.72)
hip=poly([(548,186),(E1,236),(SE,228)]); put(hip,slate*.62*(1-.22*((((YY-186)*1.0+(XX-548)*.12)%6)<1.4))[...,None],6)
roof=poly([(416,186),(548,186),(E1,236),(E0,236)]); u=(YY-186)/50.; q=(XX-hc)/(66+38*u)                    # 裾へ広がる瓦のすじ
rib=np.abs((q*17)%1-.5); row=(YY-186)%6; put(roof,slate*(1.10-.16*u+.18*(rib>.36)-.26*(row>4.4)-.10*(row<1)+.10*(noise>.93))[...,None],6)
put(box(412,181,140,6),slate*1.28*(1-.30*(YY>184)-.14*((XX%9)==0))[...,None],4); 
for x in (408,549): m=box(x,177,7,11); put(m,slate*1.05,4); rim(m,hx('2f383d'))
for a,z in (((548,188),(E1,235)),((416,188),(E0,235))): put(line([a,z],3),slate*1.22,4)
put(line([(E1,236),(SE,228)],3),slate*.8,3); put(box(E0,234,E1-E0,4),slate*1.2*(1-.34*(((XX+2)%7)<1))[...,None],3); put(box(E0+3,238,E1-E0-6,2),ita*.6,2)
# 正面の壁
hf=box(H0,239,H1-H0,83); put(hf&(YY<260),plas*(1-.22*(YY<244))[...,None],6); put(hf&(YY>=260),ita*(1-.20*(((XX-H0)%8)==0)+.10*(((XX-H0)%8)==1))[...,None],7); put(box(H0,258,H1-H0,3),ita*.72,3)
for x in (H0,H1-5,455,506): put(box(x,239,4 if x in(H0,455,506) else 5,83),ita*.8*(1+.12*((XX-x)==0))[...,None],4)
put(box(H0-3,322,H1-H0+5,7),hx('8d877a')*(1-.20*(((XX-H0)%19)<1)+.12*(YY<324))[...,None],6)
# 題字の板
bd=box(hc-37,240,75,20); put(bd,cream2,3); rim(bd,hx('2f2824')); p.text('留守の間',hc-34,242,hx('1d1a1a'),font=IPA,size=16,step=17,thr=72,bold=True); light(bd,(34,30,24))
# 左の窓: 食堂。二十二時から四時までだけ灯る
wx0,wy0,ww,wh=402,266,46,34; put(box(wx0-3,wy0-3,ww+6,wh+6),ita*.62,3); gl=box(wx0,wy0,ww,wh); put(gl,hx('46585c')*(1.12-.010*(YY-wy0))[...,None],4); put(gl&(((XX-wx0)+(YY-wy0))%23<5),hx('62777a'),3)
light(gl,(232,160,76),1-.012*(YY-wy0)); sil=(box(wx0+7,wy0+17,32,3)|box(wx0+11,wy0+20,2,14)|box(wx0+33,wy0+20,2,14)|box(wx0+15,wy0+11,6,6)|ell(wx0+30,wy0+14,3,3)); G[sil&gl,:3]*=.35; put_cord=box(wx0+22,wy0,1,5); G[put_cord,:3]*=.3; light(ell(wx0+22.5,wy0+7,4,2.4),(60,60,50))
for x in (wx0+15,wx0+30): put(box(x,wy0,1,wh),ita*.7,2)
put(box(wx0,wy0+17,ww,1),ita*.7,2); put(box(wx0-4,wy0+wh+3,ww+8,3),ita*1.3,4)
z=poly([(wx0+6,wy0+wh+1),(wx0+24,wy0+wh+1),(wx0+25,wy0+wh+15),(wx0+5,wy0+wh+15)]); put(z,hx('e59a34')*(1.05-.02*(YY-wy0-wh)+.08*((XX%6)<1))[...,None],4); rim(z,hx('7a4a1c')); put(ell(wx0+15,wy0+wh+8,1.4,1.4),cream2,0)   # 干したままの座ぶとん
# 右の雨戸
ax,ay,aw,ah=524,264,42,56; put(box(ax-2,ay-3,aw+4,ah+4),ita*.6,3); put(box(ax,ay,aw,ah),hx('8b7459')*(1-.22*(((YY-ay)%7)==0)-.10*(((XX-ax)//14)%2)+.05*(noise>.9))[...,None],6)
for x in (ax+13,ax+14,ax+28): put(box(x,ay,1,ah),ita*.8,2)
# 引き戸の奥の土間。戸は street.js
dx0,dy0,dw,dh=460,262,46,60; put(box(dx0-3,dy0-2,dw+6,dh+2),ita*.5,2); dm=box(dx0,dy0,dw,dh); put(dm,hx('2e2826')*(1+.5*(YY>dy0+46))[...,None],3); light(dm,(214,146,70),.55+.45*(YY-dy0)/dh)
for x,c in ((dx0+14,'c8392b'),(dx0+20,'c8392b')): put(box(x,dy0+53,4,2),hx(c),0)
put(box(dx0+9,dy0+44,28,3),hx('8a6a4a'),3); put(box(hc-26,322,52,4),hx('a49d8e')*(1+.12*(YY<324))[...,None],4); put(box(hc-22,326,44,4),hx('8f897c'),4)
# 表札、ふくれた郵便受け、束の新聞
np_=box(510,268,11,25); put(np_,hx('f3ecd8'),2); rim(np_,ita*.5)
for k,ch in enumerate('留守'): p.text(ch,510,269+k*11,hx('2a2220'),font=IPA,size=10,thr=88)
mb=box(449,280,7,11); put(mb,hx('b8412f'),3); rim(mb,hx('4a1f18')); put(poly([(450,274),(453,273),(454,281),(451,281)])|poly([(453,275),(456,275),(456,281),(453,281)]),cream2*.95,3)
for k in range(4): put(box(440-(k%2),326-k*2,15,2),cream2*(.96-.12*(k%2)),3)
put(box(446,319,1,9),hx('8a5a34'),0)
# 猫。屋根の上で留守番
ct=ell(452,177,7,5)|ell(445,172,3.6,3.4)|poly([(442,170),(443,166),(445,169)])|poly([(446,169),(448,166),(449,171)]); put(ct,hx('2f2a2c'),2); put(box(443,172,1,1)|box(446,172,1,1),hx('e3c04a'),0); put(line([(459,179),(464,181),(465,185)],2),hx('2f2a2c'),2)
# 古び
hw=hf&~p.grow(box(wx0-3,wy0-3,ww+6,wh+20))&~box(dx0-3,dy0-2,dw+6,dh+2)&~p.grow(bd)&~box(ax-2,ay-3,aw+4,ah+4)&~p.grow(p.grow(np_))&~p.grow(p.grow(mb))
tint(hw|sw,1+.24*(blot-.5)-.10*(noise>.87)); tint(roof|hip,1+.22*(blot-.5)-.10*(noise>.9)); tint(hw&(YY>308),.86-.10*blot)
moss=(roof|hip)&(soft(31,8)*.6+soft(8,3)*.4>.70)&(YY>204); put(moss,hx('65704a')*(1-.2*(row>4.4))[...,None],7)
bare=hw&(YY<258)&(soft(17,6)>.72); put(bare,hx('a98f6a'),7)
for x in (398,430,470,500,540,566):
    n=int(6+10*noise[245,x]); tint(box(x,244,1,n)&hw,np.full_like(noise,.8)); tint(box(x+2,244,1,n//2)&hw,np.full_like(noise,.86))
for x,n,h in ((H0-2,9,9),(H0+8,5,5),(H0+30,4,4),(510,4,4),(530,5,5),(556,5,6),(H1-2,8,8),(630,12,9),(638,8,7)): tuft(x,330,n,h)
for x in range(H1+6,SE-8,5): tuft(x,round(326-(x-H1)*.22),4,6)
for x,y in ((622,327),(641,329),(648,326)): m=ell(x,y,2.6,2.2); put(m,hx('d9772a'),3); put(box(x,y-2,1,1),hx('5f7a34'),0)
p.spill(wx0+23,330,350,30,(150,104,50)); p.spill(hc,330,350,22,(120,82,40))
# ---- 空き地 ----
lx=880+(603-569); p.text('空き地',lx+3,267,hx('3a2010'),(6,4,2),font=IPA,size=13,step=14,thr=70)
p.save(sys.argv[2])
