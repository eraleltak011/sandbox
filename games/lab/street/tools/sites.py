"""サイトの通り（1040×378）を描く。左から、橋、もどりや、建てかけの家、空き店舗、空き地。
python3 sites.py 元の絵のフォルダ 出力フォルダ [--no-bridge]
元の絵は、コミット 42babf0 の assets/street（建てかけの家と空の倉庫があったころの通り）。
--no-bridge は、分かれ道（kado.py）で折り曲げる元にする絵。橋と掘割を描かない。"""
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
lay(990,1052,650,20); lay(752,1052,372,18)
m=np.ones((378,1344),bool); m[326:,:26]=np.random.RandomState(1).rand(52,26)<np.linspace(0,1,26); p.paste(O,0,224,664,mask=m); lay(569,741,880,10)

# ---- 掘割と橋 ----
BRIDGE='--no-bridge' not in sys.argv
if not BRIDGE: SAVE=[A.copy() for A in (D,N,G)]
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

if not BRIDGE:
    for A,q in zip((D,N,G),SAVE): A[:]=q

# ---- もどりや（靴と傘の修理店）。店の正面だけを立てた看板建築 ----
X0,X1=188,350; C=(X0+X1)//2; och,teal,cream,wood,dark=hx('d2a75c'),hx('2c5f60'),hx('efe2c0'),hx('8a5f3c'),hx('4a342c')
shade((YY>=326)&(YY<334)&(XX>X0-4)&(XX<X1+12-(YY-326)),.74)
# うしろの瓦屋根が少しのぞく
back=poly([(X0+10,206),(X0+26,184),(X1+4,184),(X1+16,206)]); put(back,hx('56657a')*(1+.2*((YY%5)<1)-.24*((YY%5)>=4)-.1*((XX%6)==0))[...,None],6); rim(back)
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

# ---- 建てかけの家: 次のサイト ----
bx=372+(806-752); sg=box(bx+2,262,60,34); put(box(bx,260,64,38),dark); put(sg,hx('f0e4c4')*(1-.05*(noise>.8))[...,None],3); put(box(bx+2,262,60,5),np.where((((XX+YY)//4)%2==0)[...,None],hx('e3b341'),hx('2a2624')),1); light(sg,(24,18,10)); p.text('工事中',bx+8,272,hx('5a2f24'),(10,6,2),bold=True)
# ---- 空き店舗 ----
g0=664; put(box(g0,216,1,112),dark,2); shade(box(g0+1,216,3,112),.8)
sg=box(g0+8,217,76,19); p.text('空き店舗',g0+13,218,hx('6a5a50'),step=17)
# ---- 空き地 ----
lx=880+(603-569); p.text('空き地',lx+3,267,hx('3a2010'),(6,4,2),font=IPA,size=13,step=14,thr=70)
p.save(sys.argv[2])
