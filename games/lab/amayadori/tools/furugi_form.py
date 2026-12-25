"""古着屋の描き直しの道具。自宅(home_form.S3)と同じ考え: 物は「面ごとに同じ明るさ」+部品の段、壁と床だけ灯りの段(境目に細い市松)。
SF: 物を描く前に at(x,y) で「その物の明るさの段」を決める(b=.5 がその段、+1 で1段明るい)。free() で壁・床と同じ「灯りまかせ」に戻す。
s.tag: 物の番号(影を落とすときの形に使う)。s.shw / s.shw2: 壁と床に落とす影(1段 / 2段)。
服: hang() が 3/4 向きに掛かった1着(肩、えり、そで、すそ、ひだ、ハンガーのフック)。GARMENT で種類ごとの部品を足す。"""
from shop import *
from home_depth import _mask,shift,folds
from home_form import minf,grow,CK,R,P,E
BIAS=.2
class SF(Scene):
    def __init__(s,L0):
        Scene.__init__(s); s.f=np.zeros((H,W),int); s.lo=np.zeros((H,W),int); s.la=np.full((H,W),np.nan); s.cur=np.nan; s.L0=L0
        s.tag=np.zeros((H,W),int); s.t=0; s.shw=np.zeros((H,W),bool); s.shw2=np.zeros((H,W),bool)
    def _k(s,k): s.f[k]=0; s.la[k]=s.cur; s.tag[k]=s.t
    def rect(s,x,y,w,h,m,b=.5,fix=False):
        if w<=0 or h<=0: return
        Scene.rect(s,x,y,w,h,m,b,fix); k=np.zeros((H,W),bool); k[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=True; s._k(k)
    def poly(s,pts,m,b=.5,fix=False,ell=False): Scene.poly(s,pts,m,b,fix,ell); s._k(_mask(pts,ell))
    def line(s,pts,m,b=.5,w=1,fix=False):
        Scene.line(s,pts,m,b,w,fix); im=Image.new('1',(W,H)); ImageDraw.Draw(im).line(pts,fill=1,width=w); s._k(np.array(im))
    def px(s,x,y,m,b=.5,fix=False): s.rect(x,y,1,1,m,b,fix)
    def hl(s,x,y,w,m,b=.5,fix=False): s.rect(x,y,w,1,m,b,fix)
    def vl(s,x,y,h,m,b=.5,fix=False): s.rect(x,y,1,h,m,b,fix)
    def add(s,x,y,w,h,d): s.b[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]+=d          # 材質はそのまま、段だけ動かす
    def addk(s,k,d): s.b[k]+=d
    def at(s,x,y,off=0,lo=1,hi=3): s.cur=float(np.clip(np.floor(s.L0[int(y),int(x)]+.5)+off,lo,hi)); return s.cur
    def lv(s,v): s.cur=float(v)
    def free(s): s.cur=np.nan
    def new(s): s.t+=1; return s.t
    def M(s,*names): return np.isin(s.m,[START[n] for n in names])&~s.fix
    def D(s,k,d,only=None):
        k=k&~s.fix
        if only: k=k&s.M(*only)
        s.f[k]+=d
    def bev(s,x,y,w,h,m,b=.5,lit='l',up=1,dn=1):
        """面取りした板: 上と光がわのふちが明るく、下と反対がわが暗い"""
        s.rect(x,y,w,h,m,b); s.hl(x,y,w,m,b+up); s.hl(x,y+h-1,w,m,b-dn)
        s.vl(x if lit=='l' else x+w-1,y,h-1,m,b+up); s.vl(x+w-1 if lit=='l' else x,y+1,h-1,m,b-dn)
    def sink(s,x,y,w,h,m,b=.5,lit='l'):
        """くぼんだ鏡板: 上と光がわの内ふちが影、下と反対がわが光を拾う"""
        s.rect(x,y,w,h,m,b); s.hl(x,y,w,m,b-1); s.hl(x,y+h-1,w,m,b+1)
        s.vl(x+w-1 if lit=='r' else x,y,h,m,b-1); s.vl(x if lit=='r' else x+w-1,y+1,h-1,m,b+1)
    def cast(s,ids,dx,dy,deep=False):
        """番号 ids の物の影を (dx,dy) へ伸ばして壁・床に落とす"""
        k=np.isin(s.tag,ids if isinstance(ids,(list,tuple)) else [ids]); n=max(abs(dx),abs(dy)); o=np.zeros_like(k)
        for i in range(1,n+1): o|=shift(k,int(round(dx*i/float(n))),int(round(dy*i/float(n))))
        if deep: s.shw2|=o&~k
        else: s.shw|=o&~k
    def bake(s):
        nf=~s.fix; fr=np.isnan(s.la)&nf; bg=(s.tag==0)
        s.f[s.shw&bg&fr]-=1; s.f[s.shw2&bg&fr]-=1
        light=np.where(fr,s.L0,np.nan_to_num(s.la)); b=s.b+fr*BIAS
        lv=np.floor(b+np.where(nf,light,0))
        lo=np.floor(b+np.where(Y>=FL,minf(s.L0,1),minf(s.L0,2))); band=fr&(lo<lv)&CK; lv[band]=lo[band]        # 灯りの段の境目だけ細い市松
        f=np.where(nf,s.f,0); lv2=np.clip(lv+f,0,4); lv2=np.where(f<0,np.maximum(lv2,np.minimum(lv,s.lo)),lv2)
        return np.where(s.m>0,s.m+lv2.astype(int),0)

# ── 布
def drape(s,x0,x1,y0,y1,m,b=.5,n=None,seed=0,lit='l',gather=None):
    """上から下がる布(カーテン、掛けた布)。ひだ1本 = 谷(濃い1列) → 影 → 中間 → 光。gather=(y,幅の割合) でしぼる"""
    r=np.random.RandomState(seed+x0); wd=x1-x0; n=n or max(2,int(round(wd/6.))); top=np.linspace(x0,x1,n+1); bot=top+np.r_[0,r.uniform(-2,2,n-1),0]
    t=np.clip((Y-y0)/float(max(1,y1-y0)),0,1); u=np.zeros((H,W)); wdt=np.ones((H,W)); k=np.zeros((H,W),bool)
    for i in range(n):
        a=np.round(top[i]+(bot[i]-top[i])*t); c=np.round(top[i+1]+(bot[i+1]-top[i+1])*t); kk=(X>=a)&(X<c)&(Y>=y0)&(Y<y1); u[kk]=((X-a+.5)/np.maximum(1,c-a))[kk]; wdt[kk]=(c-a)[kk]; k|=kk
    if lit=='r': u=1-u
    lvl=np.where(u*wdt<1.2,-2,np.where(u<.42,-1,np.where(u<.72,0,1)))
    s.m[k]=START[m]; s.fix[k]=False; s.b[k]=(b+lvl)[k]; s._k(k); return k

# ── ハンガーに掛かった服(3/4 向き。見えるのは右の肩とそで。左は手前の服にかくれる)
def hang(s,g,x,first=False,lit=1):
    """g: m=材質, w=見える幅, top=えりの高さ, L=丈, k=種類。光は右上(電球)から"""
    m=g['m']; w=g['w']; top=g['top']; L=g['L']; sm=g.get('sm',m); b=.5
    xl=x-5; xr=x+w-1; hx=x+3; yb=top+L; sd=g.get('sd',4); c=hx+1
    s.lv(3 if abs(hx-150)<44 else 2); s.new()                                     # 電球に近い服ほど明るい
    hm=g.get('hem','flat')
    if hm=='tail': low=[(xr,yb-5),(xr-1,yb-2),(c,yb),(x,yb-1),(xl,yb-4)]         # シャツの丸いすそ
    elif hm=='a': low=[(xr+1,yb),(xl,yb-1)]                                     # すそへ広がるコート
    else: low=[(xr,yb),(xl,yb)]
    pts=[(xl,top+sd),(hx-2,top),(hx+2,top),(xr,top+sd)]+low; body=_mask(pts); s.poly(pts,m,b)
    # 下半分は灯りがとどきにくい。境目は布の落ち方に沿ってななめ
    ys=top+int(L*g.get('shade',.55)); q=g.get('cut',2)
    s.b[body&_mask([(xl,ys-q),(c,ys+q),(xr+1,ys-1),(xr+1,yb+1),(xl,yb+1)])]-=1
    # 肩は電球の光をいちばん受ける: 肩の線に沿った帯を1段明るく
    sy=np.where(X>=hx,top+(X-hx)*sd/float(max(1,xr-hx)),top+(hx-X)*sd/float(hx-xl)); s.b[body&(Y<sy+g.get('cap',5))]+=1
    # ひだ: 谷1本と山1本(影の中だけ)
    xv=x+1+(w-5)//2
    s.b[body&(X==xv)&(Y>=top+sd+int(L*.3))&(Y<yb-1)]-=1
    s.b[body&(X==xv+1)&(Y>ys+q)&(Y<yb-1)]=b
    # 肩の光(電球がわ)。肩先は2ドット
    s.line([hx+1,top,xr,top+sd],m,b+2); s.line([hx-2,top,x,top+2],m,b+2)
    if first: s.line([hx-2,top,xl,top+sd],m,b+2)
    else: s.b[body&(X==x)&(Y>top+sd)]-=1                                         # 手前の服との谷
    return dict(m=m,sm=sm,x=x,w=w,xl=xl,xr=xr,hx=hx,c=c,top=top,yb=yb,sd=sd,ys=ys,b=b,L=L,first=first,g=g,body=body)
def sleeve(s,G,frac=.72,cuff='plain',cm=None):
    """右のそで。肩先から下がり、そで口で止まる。外がわの1列が光、内がわは体との谷"""
    m=G['sm']; b=G['b']; xr=G['xr']; top=G['top']; sd=G['sd']; st=top+sd+2; n=int(G['L']*frac); x0=xr-2; e=st+n
    s.rect(x0,st,4,n,m,b); s.px(xr+1,st,G['m'],b)
    k=min(e,G['ys']+2); s.rect(x0,k,3,max(0,e-k),m,b-1)                         # 下は影
    s.rect(x0,st,4,4,m,b+1); s.vl(xr+1,st+1,max(1,int(n*.7)),m,b+1)                # 肩先と外がわの光
    s.vl(x0-1,st+2,n-2,G['m'],b-1.5)                                             # 体との谷
    if n>14: s.px(x0+1,st+n//2,m,b-1); s.px(x0+2,st+n//2+1,m,b-1); s.px(x0,st+n//2+3,m,b-1)   # ひじのしわ
    cm=cm or m
    if cuff=='rib': s.rect(x0,e-3,4,3,cm,b-1); s.hl(x0,e-3,4,cm,b); s.px(x0+1,e-2,cm,b); s.px(x0+3,e-2,cm,b)
    elif cuff=='turn': s.rect(x0,e-3,4,3,cm,b); s.hl(x0,e-3,4,cm,b+1); s.px(xr,e-2,'brass',.5)
    elif cuff=='strap': s.hl(x0,e-4,4,m,b-1); s.px(xr,e-4,'brass',.5)
    else: s.hl(x0,e-1,4,m,b-1)
    if e<G['yb']-1: s.hl(x0-1,e,5,G['m'],b-2)                                    # そで口の下の影
    G['se']=e; return e
def lsleeve(s,G,frac=.72):
    """いちばん左の1着だけ、左のそでも見える"""
    m=G['sm']; b=G['b']; xl=G['xl']; st=G['top']+G['sd']+2; n=int(G['L']*frac)
    s.rect(xl-1,st,3,n,m,b-1); s.vl(xl+2,st+2,n-2,G['m'],b-1.5); s.hl(xl-1,st+n-1,3,m,b-2); s.vl(xl-1,st+1,n//2,m,b)
def hook(s,G,wood=False):
    """針金のフック。パイプ(y=76,77)をまたぐ"""
    hx=G['hx']; top=G['top']
    if wood: s.hl(hx-1,top-1,3,'wood',1.5)
    s.vl(hx,78,max(1,top-78-(1 if wood else 0)),'metal',1.5)
    return hx
def neck(s,G,kind,inner='black',im=None):
    m=G['m']; b=G['b']; hx=G['hx']; top=G['top']; c=G['c']; yb=G['yb']
    if kind=='shirt':                                                             # とがったえり2枚と、のどの暗がり
        s.vl(hx,top+1,3,inner,.5); s.poly([(hx-2,top),(hx-1,top),(hx-1,top+3),(hx-3,top+2)],m,b+1); s.poly([(hx+1,top),(hx+2,top),(hx+3,top+3),(hx+1,top+4)],m,b+1); s.px(hx+1,top+5,m,b-1); s.px(hx+2,top+4,m,b-1)
    elif kind=='lapel':                                                           # V にあいた前と、折り返したえり
        d=G['g'].get('vd',9); s.poly([(hx-1,top+1),(hx+1,top+1),(c,top+d)],inner,.5)
        s.line([hx-2,top+1,c-1,top+d],m,b+1); s.line([hx+2,top+1,c+1,top+d-1],m,b+1); s.line([hx+3,top+3,c+2,top+d],m,b-1)
        if im: s.vl(hx,top+2,d-4,im,.5)
    elif kind=='round':                                                           # 丸首のリブ
        s.hl(hx-1,top,3,inner,.5); s.line([hx-2,top+1,hx,top+2,hx+2,top+1],m,b-1); s.px(hx,top+1,inner,.5)
    elif kind=='stand':                                                           # 立ちえり
        cm=im or m; s.rect(hx-2,top-1,5,3,cm,b); s.hl(hx-2,top-1,5,cm,b+1); s.vl(hx,top-1,3,inner,.5); s.hl(hx-2,top+2,5,m,b-1)
    elif kind=='hood':
        s.poly([(hx-3,top+1),(hx-1,top-2),(hx+2,top-2),(hx+4,top+2),(hx,top+5)],m,b); s.line([hx-1,top-2,hx+2,top-2,hx+4,top+2],m,b+1); s.poly([(hx-1,top),(hx+1,top),(hx,top+3)],inner,.5)
def front_line(s,G,y0=None,kind='button',bm='cream',step=6,d=-1):
    """前合わせの線と、ボタン/ファスナー"""
    m=G['m']; b=G['b']; c=G['c']; y0=y0 or G['top']+5; yb=G['yb']
    if kind=='zip':
        for y in range(y0,yb-2): s.px(c,y,'metal',.5 if y%3 else 1.5)
    else:
        s.vl(c,y0,yb-y0-1,m,b+d)
        for y in range(y0+2,yb-3,step): s.px(c+1,y,bm,.5 if y<G['ys'] else -.5)
def hem(s,G,kind='flat',cm=None):
    m=G['m']; b=G['b']; x=G['x']; xr=G['xr']; yb=G['yb']; w=G['w']; x0=G['xl'] if G['first'] else x; cm=cm or m
    if kind=='rib':
        s.rect(x0,yb-3,xr-x0+1,3,cm,b-1); s.hl(x0,yb-3,xr-x0+1,cm,b)
        for xx in range(x0+1,xr,2): s.px(xx,yb-2,cm,b-2)
    elif kind=='band': s.rect(x0,yb-4,xr-x0+1,4,cm,b-1); s.hl(x0,yb-4,xr-x0+1,cm,b); s.px(G['c']+1,yb-2,'brass',.5)
    else: s.hl(x0,yb-1,xr-x0+1,m,b-2); s.hl(x0+1,yb-3,xr-x0-1,m,b-2) if kind=='stitch' else None
def tag(s,G,dy=3):
    """そで口から下がる値札(手書き)"""
    xr=G['xr']; e=G['se']; s.vl(xr,e,dy,'metal',-.5); s.rect(xr-1,e+dy,3,4,'paper',.5); s.hl(xr-1,e+dy,3,'paper',1.5); s.px(xr,e+dy+2,'brick',.5)
def pattern(s,G,kind,cm=None,area=None):
    m=G['m']; b=G['b']; x=G['x']; xr=G['xr']; top=G['top']; sd=G['sd']; yb=G['yb']; x0=(G['xl'] if G['first'] else x+1)
    k=(s.tag==s.t)&(s.m==START[m])
    if kind=='check':                                                             # 格子: 横の太い帯と細いたて線。塗りつぶさず、段を1つ下げる
        kk=k&(((Y-top)%6==4)|((Y-top)%6==5))&(X>=x0); s.b[kk]-=1
        kk=k&((X-x)%4==2)&(Y>top+sd+2)&(((Y-top)%6)<4); s.b[kk]-=1
        if cm:
            kk=k&((Y-top)%12==1)&(X>=x0); s.m[kk]=START[cm]
    elif kind=='border':                                                          # 横じま(3ドットの帯)
        kk=k&(((Y-top)%8)>=5)&(Y>top+3); s.m[kk]=START[cm]; s.b[kk]-=1
    elif kind=='wale':                                                            # コール天のうね: 切れ切れのたて線
        r=np.random.RandomState(x)
        for xx in range(x0+1,xr-2,2):
            y=top+sd+4+r.randint(0,4)
            while y<yb-6:
                n=r.randint(3,7)
                if r.rand()<.55: s.b[y:y+n,xx]-=1*k[y:y+n,xx]
                y+=n+r.randint(1,4)
    elif kind=='dots':                                                            # 大きな柄(2〜3ドットの塊)
        r=np.random.RandomState(x+7); cs=cm if isinstance(cm,(list,tuple)) else [cm]
        for i in range(int((yb-top-8)/7)):
            xx=x0+(i*3)%max(1,xr-x0-3); yy=top+sd+4+i*7; mm=cs[i%len(cs)]
            for dx,dy in ((0,0),(1,0),(0,1),(1,1),(2,0),(1,-1)):
                if k[yy+dy,min(xx+dx,W-1)]: s.m[yy+dy,xx+dx]=START[mm]
