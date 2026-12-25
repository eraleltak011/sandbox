"""三階の服屋(ストリート)。繁華街の雑居ビルの3階。幅 480x216、床の線 y=172。
光の物語: 白い蛍光灯の線が、コンクリートとラックだけを冷たく照らす。色は壁の傘のネオン(桃)と、窓の下の街の灯りだけ。
ラックとマネキンの服は、店員が着る服(wear.py)をそのまま焼いて掛ける。 python sangai.py save で assets/sangai.png, sangai_front.png, sangai.json"""
import sys,json
import wear as Wr
from fine_furugi import *
SW=480; FL=172
RAMP.update(conc=R_('black3 dark2 ash0 conc0 paper0 conc1 ash1 conc2 paper1 conc3 ash2 conc4 paper2 ash3 paper3'),steel=R_('black1 dark1 metal0 dark3 metal1 conc1 metal2 paper1 ash2 metal3 ash3 metal4 paper4'),
 pink=R_('neon0 neon1 neon2 neon3 neon4'),tube=R_('paper2 metal4 paper4 tee4'),tealg=R_('black1 teal0 teal1 teal2 teal3 teal4'),white=R_('ash0 paper0 ash1 paper1 ash2 paper2 tee2 paper3 tee3 paper4 tee4'),orange=R_('rust0 rust1 rust2 rust3 rust4 neon4'))
THINGS=[['n_door',4,48,44,124],['n_window',56,36,78,84],['n_bench',56,136,78,36],['n_neon',182,30,40,34],['n_rack',140,74,134,70],['n_mirror',281,74,26,98],['n_dummy',314,80,36,92],['n_shoes',356,58,50,84],['n_boxes',356,144,50,28],['n_boards',418,36,50,52],['n_counter',412,138,66,42]]
INFO=dict(w=SW,things=THINGS,exit=26,start=60,mirror=294,keeper=450,keeperY=180,flicker=[[284,12,96,5]],tubes=[[58,12,84],[164,12,96],[284,12,96]],tv=[421,121,18,12],glass=[60,40,70,76],neon=[182,30,40,34])
def piece(kind,yaw,cols,scale=1.,arms=((0,-8,6),(0,-8,6)),what=None,size=(72,104)):
    """服だけを焼く(体は抜く)。cols: 枠→材質"""
    b=Wr.Body(dict(arms=arms),hip=44.3); q=[]
    for w in what or ['t_'+kind]: q+=Wr.layer(b,w,{})[0]
    q=[p for p in q if p[1]!=Wr.SK]; im=Wr.bake_index(q,size,(size[0]//2,99),yaw=yaw,pitch=5,scale=scale); r=im.copy()
    for a,c in cols.items(): k=mat(im)==N.index(a); r[k]=im[k]+(N.index(c)-N.index(a))*5
    return r
def stamp(o,im,x,y):
    ys,xs=np.where(im>0); im=im[ys.min():ys.max()+1,xs.min():xs.max()+1]; h,w=im.shape; q=o[y:y+h,x:x+w]; q[im>0]=im[im>0]; return h,w
def draw():
    s=Pic(); fine=noise(2.4,2.1,1); med=fb(9,7,2); big=fb(40,26,3)
    # 灯り: 蛍光灯3本。壁は上から下へ落ち、床に細長い池
    tl=np.zeros((H,W))
    for x,y,w in INFO['tubes']: dx=np.maximum(np.maximum(x-X,X-x-w),0); tl=np.maximum(tl,np.clip(1.08-np.hypot(dx/70,(Y-y)/135),0,1))
    pk=np.clip(1-np.hypot((X-202)/54,(Y-47)/40),0,1)
    # ── 壁: 打ち放し。型枠の割り、穴、しみ、下のふきあとのむら
    k=box(0,0,SW,FL); pan=np.floor(X/60)+np.floor((Y-20)/50)*3; rr=np.random.RandomState(5).uniform(-.45,.45,99); s.p(k,'conc',2.9+tl*6.0+rr[(pan.astype(int)+9)%99]+big*.75+med*.55+fine*.28-np.clip((Y-130)/42,0,1)*.5)
    s.v[k&((X%60)<1)]-=1.3; s.v[k&((X%60)>=1)&((X%60)<2)]+=.5; s.v[k&(((Y-20)%50)<1)]-=1.2
    for x in range(12,SW,30):
        for y in(32,58,82,108,132,156): q=poly((x,y,x+2,y+2),True); s.v[q]-=1.8; s.v[box(x+1,y+3,1,1)]+=1.0
    q=k&(noise(4,46,61)>.66)&(Y>24)&(Y<120); s.v[q]-=.8
    for pts in([(276,20),(279,34),(277,50),(280,62)],[(408,100),(411,112),(409,124),(412,140)]): q=line(pts)&k; s.v[q]-=1.8; s.v[np.roll(q,1,1)]+=.7
    # 天井: 黒く塗った配管むき出し
    k=box(0,0,SW,11); s.p(k,'dark',1.0+noise(30,3,62)*.6); 
    for y,h in((3,3),(8,2)): q=box(0,y,SW,h); s.p(q,'steel',2.2-(Y-y)*.8+noise(24,2,63)*.6)
    for x in range(20,SW,72): s.p(box(x,2,3,9),'steel',3.2-(X-x)*.8)
    s.v[box(0,11,SW,2)&(s.r==s.names.index('conc'))]-=2
    for x,y,w in INFO['tubes']:                                                              # 蛍光灯: 鉄の箱と、白い管1本
        for a in(x+8,x+w-9): s.p(box(a,8,1,5),'steel',4)
        q=box(x,12,w,3); s.p(q,'steel',4.4-(Y-12)*1.0); s.p(box(x+2,15,w-4,2),'tube',np.where(Y<16,2.8,3.0),True); s.p(box(x,15,2,2),'steel',5); s.p(box(x+w-2,15,2,2),'steel',5)
    # 巾木
    q=box(0,167,SW,5); s.p(q,'dark',1.8+noise(20,2,64)*.5); s.v[box(0,167,SW,1)]+=1.6
    # ── エレベーター
    q=box(2,42,48,130); s.p(q,'steel',3.0+noise(2,24,65)*.6+tl*1.2); s.edge(q,1.4,1.6); i=box(7,50,38,122); s.p(i,'dark',.4)
    for j,x in enumerate((8,26)): d=box(x,51,18,121); s.p(d,'steel',5.4-np.abs(X-x-6)*.16+noise(1.6,40,66+j)*.8+tl*1.4-(Y-51)*.012); s.v[box(x,51,1,121)]+=1.3; s.v[box(x+17,51,1,121)]-=1.8
    q=box(8,146,36,26)&(noise(3,2,67)>.45); s.v[q]-=1.5
    for x,y,rp,v in((12,96,'red',5),(15,99,'white',8),(33,112,'tealg',4),(35,82,'must',7)): q=box(x,y,6,5); s.p(q,rp,v+fine*.7); s.edge(q,.8,1.2)       # 貼られたステッカー
    q=box(18,36,15,8); s.p(q,'dark',0); [s.p(box(x,y,1,1),'pink',3,True) for x,y in((24,38),(25,38),(26,38),(26,39),(25,40),(26,40),(26,41),(24,42),(25,42),(26,42))]
    q=box(51,100,4,11); s.p(q,'steel',7-(Y-100)*.2); s.p(box(52,102,2,2),'glow',3,True); s.p(box(52,106,2,2),'dark',1)
    # ── 窓: 3階から見下ろす街。ガラスの外は雨の夜
    q=box(56,36,78,84); s.p(q,'dark',2.2+noise(12,12,68)*.4); s.edge(q,1.8,1); g=box(60,40,70,76); s.p(g,'night',2.2-(Y-40)*.018+big*.5)
    r=np.random.RandomState(8)
    for bx,bw,bt in((60,17,66),(79,14,54),(95,20,74),(117,13,60)):
        q=box(bx,bt,bw,116-bt)&g; s.p(q,'dark',1.6+(bx%3)*.5+np.where(X<bx+2,.8,0))
        for yy in range(bt+4,112,6):
            for xx in range(bx+3,bx+bw-2,4):
                if r.rand()<.42: c=('glow','amber','night','tealg')[r.choice(4,p=[.35,.3,.25,.1])]; s.p(box(xx,yy,2,3)&g,c,2.2 if c!='amber' else 7,True)
    q=box(83,60,5,24); s.p(q,'pink',1.4,True); [s.p(box(84,y,3,3),'pink',3,True) for y in(62,68,74,79)]; q=box(100,84,13,6); s.p(q,'tealg',2,True); s.p(box(102,86,9,2),'tealg',4.4,True)
    q=box(60,106,70,10); s.v[q]+=.6; s.p(q&(noise(5,1.6,69)>.2),'pink',.9+noise(4,2,70)*.9,True)                                                                 # 下の通りの灯り
    for x in(94,): s.p(box(x,40,3,76),'dark',2.6-(X-x)*.8)
    s.p(box(60,78,70,2),'dark',2.4); s.p(box(54,120,82,4),'steel',5.6-(Y-120)*1.1+tl); 
    # ── 窓下の長いす: コンクリートブロックと板。たたんだTシャツ
    q=box(56,146,78,5); s.p(q,'wood',6.0+noise(18,1.6,71)*1.1-(Y-146)*.7+tl); s.v[box(56,146,78,1)]+=1.6
    for x in(62,112):
        q=box(x,151,18,21); s.p(q,'conc',5.0+fine*.8+med*.5-(Y-151)*.05); s.edge(q,1.0,1.4); [s.p(box(x+dx,155,5,12),'dark',.8) for dx in(3,10)]
    s.shadow(box(56,146,78,5),0,4,1.8,s.r==s.names.index('conc'))
    for j,(x,w,L) in enumerate(((60,20,('white','grey','white','olive')),(84,19,('blue','dark','red')),(107,21,('white','tealg','white','must','white')))):
        for i,rp in enumerate(L): y=143-i*3; q=box(x+(i*5+j)%2,y,w-(i%2),3); s.p(q,rp,(6.4 if rp=='white' else 3.4)-(Y-y)*.9+noise(5,2,80+i+j*7)*.6); s.v[box(x+(i*5+j)%2,y,2,3)]+=.6
    # ── 傘のネオン(桃)と、壁へのにじみ
    k=(s.r==s.names.index('conc'))&(pk>.12); s.add(k,-.6)
    pw=(s.r==s.names.index('conc')); BY=np.tile(BAY,(H//4+1,W//4+1))[:H,:W]; kk=pw&(pk>.42)&((pk-.42)/.2>BY); s.p(kk,'pink',.1+(pk-.42)*1.75+(BY-.5)*.5,True)
    arc=np.abs(np.hypot((X-202)/1.15,Y-50)-15)<.85; dome=arc&(Y<=50); tubes=dome.copy()
    for cx in(-11.5,0,11.5): e=(np.abs(np.hypot((X-(202+cx))/ (5.75),(Y-50)/3.4)-1)<.2)&(Y<=50); tubes|=e
    tubes|=line([(202,51),(202,62)],1)|line([(202,62),(204,64),(207,64),(208,62)],1); s.p(tubes,'pink',3.2,True); s.p(tubes&(noise(5,5,72)>-.1),'pink',4,True)
    for x,y in((186,56),(192,60),(213,57),(220,61),(196,66)): s.p(box(x,y,1,3),'tealg',4.6,True)
    s.p(line([(217,48),(228,40),(228,12)]),'dark',1)
    # ── つり下げのラック(鉄の丸棒)
    for x in(150,264): s.p(box(x,11,1,67),'steel',6-(Y-11)*.02)
    s.p(box(142,78,130,2),'steel',8.6-(Y-78)*3+tl)
    # ── 姿見: 鉄のわく、立てかけ
    q=poly([(281,74),(306,74),(308,172),(279,172)]); s.p(q,'steel',3.2+noise(2,14,73)*.7); s.edge(q,2,1.4); i=poly([(284,77),(303,77),(305,168),(282,168)]); s.p(i,'steel',5.0+tl*1.5-(Y-77)*.018+noise(14,20,74)*.6)
    for c,w in((330,3),(338,1.4)): e=i&(np.abs(X-c+(Y-77)*.42)<w); s.v[e]+=2.0
    s.shadow(q,4,0,1.6,s.r==s.names.index('conc'))
    # ── 靴の壁: 光る棚4段
    q=box(354,56,54,88); s.p(q,'dark',1.4+noise(9,9,75)*.4); s.edge(q,1.8,1)
    cs=('white','red','dark','tealg','must','grey','white','olive','blue','pink','white','brown','grey','red','white','tealg')
    for j in range(4):
        y=58+j*21; c=box(356,y,50,19); s.p(c,'conc',7.6-(Y-y)*.32+noise(8,8,76)*.3); s.p(box(357,y,48,1),'tube',2.6,True); s.p(box(355,y+18,52,2),'steel',8.4-(Y-y-18)*3.4)
        for i in range(4):
            x=358+i*12; rp=cs[(j*4+i)]; b0=dict(white=7.4,pink=2.4,must=6,dark=2.2,red=4.6,tealg=3,blue=3.8,grey=4.8).get(rp,3.6)
            up=poly([(x,y+16),(x,y+12),(x+1,y+9),(x+4,y+9),(x+5,y+11),(x+9,y+13),(x+10,y+15),(x+10,y+16)]); s.p(up,rp,b0-(Y-y-10)*.22+np.where(X<x+3,-.5,.3),rp=='pink'); s.p(box(x,y+16,11,2),'white',9.4-(Y-y-16)*2.6); s.p(line([(x+4,y+11),(x+6,y+12)]),'white',8 if rp!='white' else 3); s.p(box(x+1,y+9,3,1),'dark',1)
    # ── 靴の箱の山
    for x,y,w,h,rp,b0 in((357,162,24,10,'orange',2.7),(382,163,23,9,'white',6.4),(359,152,23,10,'white',7),(384,154,20,9,'dark',2.6),(364,144,20,8,'orange',3.1)):
        q=box(x,y,w,h); s.p(q,rp,b0-(Y-y)*.05+noise(6,3,int(x+y))*.4); s.edge(q,.7,1.2); s.v[box(x,y+3,w,1)]-=1.0; s.p(box(x+w-8,y+5,5,2),'white' if rp!='white' else 'dark',7 if rp!='white' else 2)
    # ── 板(スケートボード)3枚。壁に縦に掛ける
    for i,x in enumerate((420,436,452)):
        q=poly((x,36,x+11,50),True)|poly((x,72,x+11,86),True)|box(x,43,12,37); s.shadow(q,2,2,1.8,s.r==s.names.index('conc')); s.p(q,('dark','tealg','must')[i],(2.4,3.0,5.6)[i]+noise(9,6,90+i)*.6+np.where(X<x+2,.8,np.where(X>x+9,-.9,0)))
        if i==0:                                                                           # 三日月と雨
            e=(np.hypot(X-x-5.5,Y-50)<4)&~(np.hypot(X-x-7.2,Y-49)<3.4); s.p(e&q,'white',9); [s.p(box(x+a,b,1,4),'pink',3) for a,b in((3,60),(6,64),(9,59),(4,71),(8,72))]
        if i==1:                                                                           # 波と目
            for y in(48,54,60): s.p(q&(np.abs(Y-y-1.6*np.sin(X*1.0))<.9),'white',8)
            e=np.hypot((X-x-5.5)/1.4,Y-72)<3.2; s.p(e,'white',9.6); s.p(np.hypot(X-x-5.5,Y-72)<1.5,'dark',0)
        if i==2:                                                                           # レコードの溝
            for y in(49,61,73): d=np.hypot(X-x-5.5,Y-y); s.p(q&(d<4.6),'dark',1.0); s.p(q&(d<1.7),'pink',2.6); s.p(q&(np.abs(d-3.2)<.4),'dark',3)
        for y in(45,77): s.p(box(x+3,y,1,1),'steel',9); s.p(box(x+8,y,1,1),'steel',9)
    # ── マネキンの台
    q=box(312,164,40,8); s.p(q,'white',7.6-(Y-164)*.35+noise(16,2,77)*.4+tl); s.v[box(312,164,40,1)]+=2
    # ── 床: みがいたコンクリート。目地、テープ
    k=box(0,FL,SW,44); s.p(k,'conc',3.6+big*.9+noise(12,3,78)*.7+fine*.2-(Y-172)*.01)
    for x,y,w in INFO['tubes']: s.add(k,np.clip(1-np.hypot(np.maximum(np.maximum(x-X,X-x-w),0)/46,(Y-190)/19),0,1)*4.0)
    s.v[box(0,172,SW,1)]-=2; s.v[box(0,184,SW,1)]-=1.1; s.v[box(0,202,SW,1)]-=1.1
    for c in range(-3,9): x0=c*72+20; q=line([(240+(x0-240)*.94,172),(240+(x0-240)*1.18,216)])&k; s.v[q]-=1.1
    q=poly([(52,186),(92,186),(94,189),(53,189)])&k; s.p(q,'must',5.4+noise(5,2,79)*1.0); q=poly([(92,183),(101,187.5),(94,192)])&k; s.p(q,'must',5.6)
    for x0,x1,d in((54,136,1.4),(276,312,1.8),(310,354,1.8),(354,408,1.8)): s.add(k&(X>x0)&(X<x1)&(Y<176),-d)
    # ── レジの台: 打ち放しの箱と鉄の天板
    ct=np.zeros((H,W),bool); q=box(412,140,68,40); ct|=q; s.p(q,'conc',5.4+med*.9+fine*.5-(Y-140)*.045+np.clip(1-(X-412)/40,0,1)*.8); s.v[box(412,140,1,40)]+=1.4; q=q&(np.hypot((X-446)/10,(Y-160)/8)<1)
    um=(np.abs(np.hypot(X-446,(Y-160)*1.05)-8)<.9)&(Y<=160)|box(438,160,17,1)|box(446,160,1,7)|box(447,167,3,1); s.p(um,'pink',2.0)
    q=box(410,136,70,4); ct|=q; s.p(q,'steel',9-(Y-136)*2.0+noise(20,1.4,91)*.6)
    q=box(418,118,24,18); ct|=q; s.p(q,'dark',2.6); s.edge(q,1.4,1); s.p(box(421,121,18,12),'tealg',1.2,True); s.p(box(426,136,8,1),'dark',1)
    for x,h,rp,b0 in((466,7,'white',7),(471,10,'orange',3)): q=box(x,136-h,5,h); ct|=q; s.p(q,rp,b0-(X-x)*.3)
    base=np.full((H,W),idx('black',1)); o=s.bake(base)
    # ── 実物の服をラックへ。奥(左)から手前へ重ねる
    HG=[('line',204,dict(c_top='plant')),('naka',206,dict(c_top='rust',c_in='tee',c_in2='tee')),('kasa',202,dict(c_top='black')),('disc',200,dict(c_top='ash'))]
    for i,(kd,yaw,c) in enumerate(HG):
        im=piece(kd,yaw,c); x=144+i*32; hh,ww=im.shape
        if kd=='kasa':   # Tシャツは、着た形ではなく平らに掛ける
            from wear_icons import flat_top; im=flat_top('kasa',.68,(40,44),(19.5,1)); r=im.copy(); k=mat(im)==N.index('c_top'); r[k]=im[k]+(N.index('black')-N.index('c_top'))*5; im=r
        o[80:84,x+15]=idx('metal',3); stamp(o,im,x,84)
    # マネキン: 首なし。中綿、太いデニム、厚底
    im=piece('',28,dict(c_top='scarf',c_in='black',c_in2='black',c_bot='denim',c_shoe='tee',c_hat='rust'),what=['b_loose','s_chunky','t_naka','a_bag']); ys,xs=np.where(im>0); y0=165-(ys.max()-ys.min())-1; x0=333-(xs.max()-xs.min())//2-1
    o[y0-5:y0+4,330:336]=idx('paper',2); o[y0-6,331:335]=idx('paper',3); o[y0-5:y0+4,330]=idx('paper',3); o[y0-5:y0+4,335]=idx('paper',1); stamp(o,im,x0,y0)
    # 床の映り込み: 上の絵を縦に縮めて、明るい所だけ
    u=o.copy(); jit=np.round(noise(200,1.6,90)[:,0]*1.4).astype(int)
    for y in range(175,216):
        sy=int(171-(y-174)*1.5)
        if sy<0: break
        row=np.roll(o[sy],jit[y]); L=np.convolve(LUT[row]@np.array([.3,.59,.11])/255,np.ones(5)/5,'same'); keep=(L>.27+(y-174)/41*.24)&(np.arange(W)<SW)&(noise(22,1.3,92)[y]>-.25+(y-174)/60); m=mat(row); own=np.isin(m,[N.index(q) for q in('conc','ash','paper','black','dark')]); u[y][keep&~own]=shift(row,-2)[keep&~own]; u[y][keep&own]=shift(o[y],1)[keep&own]
    u[ct]=o[ct]; u=u[:,:SW]; fr=np.where(ct[:,:SW],u,0); return u,fr
def sign():
    """繁華街の絵(gai.png)の雑居ビルに、店の看板を足す。灯りの消えていた看板と、入口の立て看板。gai.py save のあとに、もう一度かける"""
    o=ld('gai'); A=lambda x,y,n,l:o.__setitem__((y,x),idx(n,l))
    o[49:64,247:261]=idx('black',1); o[49:64,247]=o[49:64,260]=idx('neon',1); o[49,247:261]=o[63,247:261]=idx('neon',1)
    U=['...ppppp...','..ppqpqpp..','.ppqpppqpp.','ppppppppppp','p..p.p..p.p','.....w.....','.....w.....','.....w.w...','.....www...']
    for j,r in enumerate(U):
        for i,c in enumerate(r):
            if c!='.': A(249+i-(i>10),52+j,'neon',{'p':3,'q':2,'w':4}[c])
    T=['.ppppp.','ppppppp','p.pwp.p','...w...','...ww..']
    for j,r in enumerate(T):
        for i,c in enumerate(r):
            if c!='.': A(287+i,143+j,'neon',2 if c=='p' else 3)
    return o
def check(m): used=sorted({N[i] for i in np.unique(mat(m)) if i>=0}); bad=[n for n in used if n.startswith('c_')]; assert not bad,bad; assert m.max()<=5*len(N); return used
if __name__=='__main__':
    m,f=draw(); check(m)
    if sys.argv[1:]==['save']: from shop import save; save(m,G+'sangai.png'); save(f,G+'sangai_front.png'); save(sign(),G+'gai.png'); json.dump(INFO,open(G+'sangai.json','w'),separators=(',',':'))
    else: show(m,sys.argv[1],3)
