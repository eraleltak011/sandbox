"""F の描き方を通り全体へ。灯りの当たりは元の絵から読み、面のむら・板1枚ずつの差・布のしわ・葉を描き足す"""
import fine_furugi as P0
_n=P0.noise
P0.noise=lambda a,b,s:_n(a,b,s)*.45
P0.fb=lambda a,b,s:.6*P0.noise(a,b,s)+.4*P0.noise(a/2.2,b/2.2,s+50)
from fine_furugi import *
RAMP.update(plank=R_('black1 stock0 stock1 wood1 wood22 floor2 wood23 floor3 wood24 sand2 cream2'), wood5=R_('black1 wood0 stock2 wood1 wood22 wood2 brass1 wood3 knit2 wood4'), block=R_('black1 stock0 floor0 stock1 floor1 stock2 wall22 stock3 wood23 stock4'), cold=R_('black1 dark2 wall1 metal1 wall2 wall3 metal2 paper2 metal3 metal4'), slate=R_('black0 black1 dark1 dark2 dark3 metal1 dark4 metal2'))
old=ld('street'); LUM=(LUT[old]@np.array([.3,.59,.11]))/255; YI,XI=Y.astype(int),X.astype(int)
M=lambda *n:np.isin(mat(old),[N.index(q) for q in n])
def blur(a,sg):
    r=int(sg*3)+1; g=np.exp(-np.arange(-r,r+1)**2/(2*sg*sg)); g/=g.sum()
    for ax in(0,1): a=np.apply_along_axis(lambda v:np.convolve(np.pad(v,r,mode='edge'),g,'valid'),ax,a)
    return a
def light(ramp,src,sg=2.6):   # 元の絵の明るさ(src だけ)をならして、その色の並びの段へ
    w=blur(src.astype(float),sg); w2=blur(src.astype(float),14)+1e-6; a=blur(LUM*src,sg)/(w+1e-6); b=blur(LUM*src,14)/w2; l=np.where(w>.04,a,b)
    rl=(LUT[np.array(RAMP[ramp])]@np.array([.3,.59,.11]))/255; return np.interp(l,rl,np.arange(len(rl)))
def rnd(i,s=0): return np.random.RandomState(4099).rand(6000)[(np.asarray(i).astype(int)*37+s*101)%6000]*2-1
def planksH(s,k,ramp,src,y0,step,gap=0,amp=1.0,cuts=None):   # 横板: 1枚ごとの色、上の角の光、木目、節
    n=(YI-y0)//step; r=(YI-y0)%step; c=cuts if cuts is not None else 47
    seg=(XI+(rnd(n,3)*40).astype(int)+400)//c; v=light(ramp,src)+rnd(n*13+seg,1)*.55*amp+noise(26,1.3,201)*1.5*amp+noise(9,2.2,202)*.9*amp
    s.p(k,ramp,v); s.v[k&(r==0)]-=1.9; s.v[k&(r==1)]+=.75; s.v[k&(r==step-1)]-=.35
    j=k&((XI+(rnd(n,3)*40).astype(int)+400)%c==0)&(r>0); s.v[j]-=1.3
def planksV(s,k,ramp,src,x0,step,amp=1.0):
    n=(XI-x0)//step; r=(XI-x0)%step; v=light(ramp,src)+rnd(n,5)*.6*amp+noise(1.4,24,211)*1.5*amp+noise(2.4,8,212)*.9*amp
    s.p(k,ramp,v); s.v[k&(r==0)]-=1.8; s.v[k&(r==1)]+=.7; s.v[k&(r==step-1)]-=.3
def plaster(s,k,ramp,src,seed,drip=1.0,top=60):
    d=np.clip(_n(3.4,44,seed),0,1)*np.clip((top+46-Y)/46,0,1)*2.2*drip; s.p(k,ramp,light(ramp,src)+fb(34,16,seed+1)*1.0+noise(9,5,seed+2)*.55-d*.8)
def leafy(s,cx,by,n,R,seed,b,rp='leaf',tilt=1.25):
    r=np.random.RandomState(seed); L=sorted([(r.uniform(-tilt,tilt),r.uniform(.65,1.05)*R) for _ in range(n)],key=lambda t:-abs(t[0]))
    for i,(a,l) in enumerate(L):
        bx=cx+a*1.6; ex,ey=bx+np.sin(a)*l,by-np.cos(a)*l+abs(a)*l*.2; mx,my=(bx+ex)/2+np.sin(a)*1.4,(by+ey)/2-1.3; nx,ny=np.cos(a),np.sin(a); wd=1.7+l*.055
        q=poly([(bx,by),(mx-nx*wd,my-ny*wd),(ex,ey),(mx+nx*wd,my+ny*wd)]); sd=(X-mx)*nx+(Y-my)*ny; t=np.clip((by-Y)/l,0,1); s.p(q,rp,b+i*.09+np.where(sd<0,.8,-.8)-1.3*(1-t)); s.v[(np.abs(sd)<.5)&q]+=.8
def potted(s,x,w,h,R,n,seed,b,lit=0):
    cx=x+w/2; q=poly([(x,172-h),(x+w-1,172-h),(x+w-2,171),(x+1,171)]); s.p(q,'red',3.4+lit-(X-cx)*.42*(1 if lit>=0 else .6)+noise(3,3,seed)); q=box(x-1,172-h,w+2,2); s.p(q,'red',4.6+lit-(X-cx)*.3-(Y-172+h)*1.5); leafy(s,cx,172-h,n,R,seed,b)
def cloth(s,x,y,w,h,ramp,b,seed,n=3,src=None):   # つるした布: 太い折り目と、下ほど強いしわ
    k=box(x,y,w,h); r=np.random.RandomState(seed); u=(X-x)/w; q=(Y-y)/h; f=sum(np.cos((u*(i+2)+r.rand()+q*.12*r.uniform(-1,1))*np.pi*2)*r.uniform(.5,1) for i in range(n))/n**.5; s.p(k,ramp,b+f*(1.0+.5*q)-q*.6+(.5-u)*.6); return k
def scene2():
    s=Pic(); s.names=list(RAMP)
    # ── アパート: モルタル、腰の石、タオル、カーテン、戸
    k=(M('wall2')|M('plant'))&box(0,56,134,94); plaster(s,k,'wall',M('wall2')&box(0,56,131,94),220); s.v[k&(Y<60)]-=.6
    for pts in([(113,62),(114,68),(112,73),(115,79)],[(50,62),(51,69),(49,75)]): q=line(pts)&k; s.v[q]-=1.6; s.v[np.roll(q,1,1)&k&~q]+=.7
    k=(M('stock')|M('plant'))&box(0,150,131,22)&~box(100,168,31,4); n=(XI+((YI-150)//11)*13)//26; s.p(k,'block',light('block',M('stock')&box(0,150,131,22))+rnd(n+(YI-150)//11*9,2)*.6+fb(9,4,225)*1.4); s.v[k&((YI-150)%11==0)]+=.9; s.v[k&((YI-150)%11==10)]-=1.4; s.v[k&((XI+((YI-150)//11)*13)%26==0)]-=1.4
    k=M('navy')&box(104,84,24,88); s.p(k,'blue',light('blue',k,1.4)+.8*(np.interp(LUM,[0,.3],[0,6])-np.interp(blur(LUM*k,3)/(blur(k*1.,3)+1e-6),[0,.3],[0,6]))+noise(3,18,226)*1.1)
    q=M('paper')&box(57,18,20,18)&~M('navy'); s.p(q,'grey',3.0+np.cos((X-57)*.95+np.sin(Y*.25)*.5)*.9-(Y-18)*.05)
    q=M('burg')&box(87,5,12,34); s.p(q,'red',2.6+np.cos((X-87)*1.55)*1.1-(Y-5)*.02)
    potted(s,119,13,12,13,10,231,3.7,-.7)
    # ── ブロック塀: 1つずつの色と面取り、しみ
    reg=box(134,109,238,63); row=(YI-109)//9; off=np.where(row%2==0,138,147); bx=(XI-off)%18; by=(YI-109)%9; hole=(box(236,119,17,17)|box(330,119,17,17))
    for m,rp in((('stock',),'block'),(('metal','wall'),'cold')):
        k=reg&M(*m)&~hole&~box(274,106,8,66)
        if rp=='cold': k&=box(150,109,24,63)|box(216,109,30,63); k&=~box(219,143,20,29)&~box(152,122,20,28)
        v=light(rp,k&(bx!=0)&(by!=0),2.2)+rnd((XI-off)//18*7+row*31,4)*.65+noise(6,4,240)*1.3+noise(2.4,2,241)*.7-np.clip(_n(3.2,30,242),0,1)*np.clip((150-Y)/40,0,1)*1.0
        s.p(k,rp,v); s.v[k&((bx==0)|(by==0))]-=1.7; s.v[k&((bx==1)|(by==1))&(bx!=0)&(by!=0)]+=.75; s.v[k&((bx==17)|(by==8))]-=.5
    k=M('stock')&box(134,105,238,4); s.p(k,'block',light('block',k,1.0)+noise(12,1.2,243)*1.3)
    k=M('wood2')&box(284,150,66,6); s.p(k,'plank',light('plank',k,.8)+noise(14,1.0,244)*1.6)
    for i in range(12):                                                                       # 地ぎわの草とこけ
        r=np.random.RandomState(300+i); x=r.randint(238,368); q=box(x,172-r.randint(1,4),r.randint(2,6),4)&(M('stock','plant')); s.p(q,'leaf',1.6+noise(2,2,245)*2)
    for x,sd in((243,1),(302,3),(362,6)): leafy(s,x,172,4,5,310+sd,2.6,tilt=.8)
    # 木: 葉のかたまりを上から光で
    k=M('plant')&box(328,60,46,48); T=np.zeros((H,W)); r=np.random.RandomState(8)
    bd=k&~(np.roll(k,2,0)&np.roll(k,1,1)); lo=k&~np.roll(k,-2,0); s.p(k,'leaf',1.9+noise(3.2,2.2,250)*3.4+lev(old)*.75); s.v[bd]+=.8; s.v[lo]-=.7
    # ── 木の家: 下見板、すだれ、ほうき、鉢
    k=(M('wood2')|M('plant'))&box(561,37,153,123)&~box(563,45,62,38)&~box(644,44,64,128)&~box(616,104,18,26); planksH(s,k,'plank',M('wood2')&box(561,37,75,123)&~box(563,45,62,38)|M('wood2')&box(637,86,7,74)|M('wood2')&box(637,37,77,8),43,7)
    for x,y in((575,99),(600,92),(607,139),(570,132),(630,97),(593,145)): q=k&(np.hypot((X-x)/2.4,(Y-y)/1.3)<1); s.v[q]-=1.5; s.v[k&(np.abs(np.hypot((X-x)/3.8,(Y-y)/2.1)-1)<.2)]+=.6
    k=M('wood2')&box(653,47,48,34); s.p(k,'plank',light('plank',k,2)+noise(1.6,18,251)*1.8+rnd((XI-653)//8,7)*.5); s.v[k&((XI-653)%8==0)]-=1.2
    k=M('knit')&box(566,48,56,20); s.p(k,'plank',light('plank',k,2.0)+np.where((YI-48)%3==0,-1.3,np.where((YI-48)%3==1,.8,0))+noise(3,1,252)*1.6+rnd(XI//2+YI*3,8)*.35)
    k=(M('stock')|M('plant'))&box(558,160,158,12)&~box(590,163,40,6)&~box(644,160,64,12); s.p(k,'block',light('block',M('stock')&k)+fb(9,4,253)*1.8); s.v[k&(Y<161)]+=.8; s.v[k&((XI-558)%22==0)]-=1.2
    k=M('wood2')&box(648,158,56,12); s.p(k,'plank',light('plank',k,.9)+noise(12,1.1,254)*1.6)
    k=M('knit')&box(604,160,15,12); s.p(k,'plank',light('plank',k,1.5)+np.where((XI+(YI-160)//5)%3==0,-1.3,np.where((XI+(YI-160)//5)%3==1,.9,0))-(Y-160)*.05); s.p(box(607,161,7,1),'red',4)
    k=M('denim')&box(596,163,10,9); s.p(k,'blue',4.6-(X-600)*.5+noise(3,3,255)); s.v[k&(Y<164)]+=1.3
    potted(s,562,9,8,11,9,261,5.0,.6); potted(s,572,7,6,10,8,262,5.4,.7); potted(s,692,10,9,12,10,263,3.6,-.7)
    # ── レコード屋: 2階のしっくい、たて板、軒、カーテン、窓の中の壁、箱
    k=M('wall2')&box(718,0,242,57); plaster(s,k,'wall',k,270,1,22)
    k=M('burg')&box(887,7,18,34); s.p(k,'red',3.3+np.cos((X-887)*1.25+np.sin(Y*.12)*.6)*1.3-(Y-7)*.03+np.clip((X-896)/8,0,1)*.6)
    k=(M('wood')|M('plant'))&box(718,80,242,80)&~box(756,82,118,64)&~box(876,80,48,92)&~box(789,150,28,22)&~box(725,86,29,54); planksV(s,k,'wood5',M('wood')&box(718,81,242,79)&~box(756,82,118,64)&~box(878,80,46,92),722,9)
    k=(M('wood2')|M('plant'))&box(718,160,242,12)&~box(878,160,46,12)&~box(840,146,24,26); s.p(k,'plank',light('plank',M('wood2')&k,2)+noise(16,1.2,271)*1.7); s.v[k&(Y<161)]+=.8; s.v[k&(YI==166)]-=1.4
    k=M('brass')&box(763,90,104,36)&(lev(old)>=1)&~poly([(782,97),(795,97),(791,92),(786,92)])&~poly([(836,97),(849,97),(845,92),(840,92)])&~box(763,113,32,13); g=np.minimum(np.hypot((X-788)/30,(Y-99)/24),np.hypot((X-842)/30,(Y-99)/24)); s.p(k,'amber',9.8-g*3.0+noise(8,8,273)*1.0); s.v[k&((XI-763)%13==0)]-=.7; q=k&(np.abs((X-763)%52+(Y-87)*.7-40)<1.4); s.v[q]+=.9
    k=M('brass')&box(888,90,26,36); s.p(k,'amber',9.8-(Y-90)*.09+noise(7,8,274)); 
    k=M('wood')&box(764,126,103,13); s.p(k,'brown',light('brown',k,.8)+noise(10,1.0,275)*1.7)
    k=M('wood')&box(789,155,28,17); s.p(k,'wood5',light('wood5',k,.9)+noise(10,1.0,276)*1.6)
    potted(s,943,10,9,11,10,281,3.5,-.6); s.p(box(953,140,1,1),'metal',3)
    # 古着屋の右、柱の間と屋根の瓦
    k=M('dark')&box(552,22,168,12); s.p(k,'slate',light('slate',k,.6)+noise(7,3,278)*.6)
    return s
def build():
    s,_=scene(); s.r[~box(368,34,190,138)]=-1; o=s.bake(old)
    keep=box(390,149,36,23)|(box(386,102,62,50)&~box(390,106,54,42))|box(384,152,66,3)|(box(450,102,38,49)&~box(453,105,15,41)&~box(470,105,15,41))|box(382,93,108,8)|box(368,34,152,33)|box(533,34,25,138)&~box(520,140,28,32)
    keep|=(box(389,106,55,42)&(Y<107))|box(465,126,2,13)|box(471,126,3,13)|box(540,132,18,18); o[keep]=old[keep]
    t=scene2(); return t.bake(o)
