"""店内と街の絵を、通り(street_fine.py)と同じ細かさまで描き込む。fine(場面, 絵) が、絵の番号を読んで
  1) 細い線と文字は残す  2) 板・タイル・れんがを1枚ずつ見分けて色を変える  3) 面に、材ごとのむら・木目・角の光を足す
背景の動き(js/life.js)が材質を頼りに動かす所は、その材質の段だけで塗る"""
import os,re; import numpy as np
from street_fine import POOL,erode,grow,LL,C,N,idx,mat,lev,shift,LUT,nz,X,Y,XI,YI,H,W,blur,rnd,SKIP,TEX
JS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','life.js')
def R_(s): return np.array([idx(p[:-1],int(p[-1])) for p in s.split()])
FIX=dict(wall=R_('wall0 dark2 wall1 shorts1 wall2 wall2 wall3 wall3 wall4'),wall2=R_('wall20 stock1 wall21 stock2 wall22 stock3 wall23 floor3 wall24'))
def auto(n):   # 材の5段のあいだに中間色を入れた9段。色みが少しでもずれる色は使わない
    if n in FIX: return FIX[n]
    o=[]
    for l in range(5):
        a=idx(n,l); o.append(a)
        if l<4: mid=(C[a]+C[a+1])/2; c=min(POOL,key=lambda i:np.abs(C[i]-mid).max()+(0 if LL[a]<=LL[i]<=LL[a+1] else 99)); o.append(c if np.abs(C[c]-mid).max()<=9 else a+(l%2))
    return np.array(o)
SOFT=dict(cream=.55,paper=.6,metal=.65,brick=.75,denim=.8,ash=.7,sand=.75,brass=.7,dark=.8)
WALK=.4+.6*np.clip(np.maximum((184-Y)/6,(Y-206)/5),0,1)   # 人が歩く帯は静かに
def guard(scene):   # {材質: その材質のまま塗る所}
    s=open(JS).read(); a=re.search(r'\n    '+scene+r'\(s, c[^\n]*\{\n(.*?)\n    \},',s,re.S).group(1); g={}
    for x,y,w,h,ms in re.findall(r"\[(\d+), (\d+), (\d+), (\d+)\], '([a-zA-Z0-9 ]+)'",a):
        for m in ms.split(): k=g.setdefault(m,np.zeros((H,W),bool)); k[max(0,int(y)-1):int(y)+int(h)+1,max(0,int(x)-1):int(x)+int(w)+1]=True
    for x,y,w,h,ms in re.findall(r"\[(\d+), (\d+), (\d+), (\d+), '([a-z ]+)'\]",a):
        for m in ms.split(): g.setdefault(m,np.zeros((H,W),bool))[int(y):int(y)+int(h),int(x):int(x)+int(w)]=True
    if scene=='gai':   # 水たまりの映り込みのゆれ
        for m in 'teal stock rust'.split(): g.setdefault(m,np.zeros((H,W),bool))[172:]=True
    return g
def ext(a,n,f):   # n×n の最大・最小
    o=a.copy()
    for ax in(0,1):
        b=o.copy()
        for d in range(-(n//2),n-n//2): b=f(b,np.roll(o,d,ax))
        o=b
    return o
def runs3(k): h=k&np.roll(k,1,1)&np.roll(k,-1,1); v=k&np.roll(k,1,0)&np.roll(k,-1,0); h=h|np.roll(h,1,1)|np.roll(h,-1,1); v=v|np.roll(v,1,0)|np.roll(v,-1,0); return h|v
def thin(o):   # 1〜2ドット幅の線(板の継ぎ目、ひび、ふちの光)
    L=LL[o]/255; bh=ext(ext(L,5,np.maximum),5,np.minimum)-L; th=L-ext(ext(L,5,np.minimum),5,np.maximum); return runs3(bh>.012),runs3(th>.012)
def parts(k):   # つながった面に番号をふる
    lab=np.zeros((H,W),int); n=0; done=~k
    for y,x in zip(*np.where(k)):
        if done[y,x]: continue
        n+=1; st=[(y,x)]; done[y,x]=True
        while st:
            a,b=st.pop(); lab[a,b]=n
            for p,q in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=p<H and 0<=q<W and not done[p,q]: done[p,q]=True; st.append((p,q))
    return lab,n
def long(k):   # 横に長い所は True
    def run(k):
        a=np.zeros(k.shape,int); b=a.copy()
        for x in range(k.shape[1]): a[:,x]=np.where(k[:,x],(a[:,x-1] if x else 0)+1,0)
        for x in range(k.shape[1]-1,-1,-1): b[:,x]=np.where(k[:,x],(b[:,x+1] if x<k.shape[1]-1 else 0)+1,0)
        return a+b
    return run(k)>=run(k.T).T
GH=lambda:nz(20,1.15,701)*1.35+nz(7,2.0,702)*.8; GV=lambda:nz(1.35,18,703)*1.35+nz(2.2,7,704)*.8          # 木目
PL=lambda:nz(30,16,705)*1.25+nz(9,6,706)*.8+nz(2.6,2.2,707)*.5; FO=lambda:nz(2.2,14,708)*1.0+nz(5,6,709)*.7  # 塗り壁、布
WOOD=('wood','wood2','floor'); CLOTH=('burg','knit','olive','sand','denim','navy','rainco','brick','scarf','must','shorts','tee','ash')
def fine(scene,m0,amp=1.0,night=False,walls=('wall','wall2'),cloth=True,skip=None):
    """walls: なだらかに塗り直す塗り壁の材質 / skip: 触らない所"""
    w0=m0.shape[1]; o=np.zeros((H,W),int); o[:,:w0]=m0; r=o.copy(); m=mat(o); l=lev(o); dk,lt=thin(o); G=guard(scene)
    ex=np.zeros((H,W),bool) if skip is None else skip
    for i,n in enumerate(N):
        if n in SKIP or n=='eye' or n.startswith(('c_','skin','hair')): continue
        a=(m==i)&~ex
        if n=='paper': a&=grow(grow(erode(erode(a))))   # 文字のすきまの紙は触らない
        if a.sum()<12: continue
        ln=a&(dk|lt); face=a&~dk; big=grow(erode(m==i))&a; g=G.get(n,np.zeros((H,W),bool)); same=np.array([idx(n,min(4,(j+1)//2)) for j in range(9)]); R=same if n in('night','brass','must') or (night and n=='navy') else auto(n)
        if n in walls: body=big&~ln; sg=2.2; t=PL()
        elif n in WOOD: body=big&~dk; sg=.55; t=np.where(long(face),GH(),GV())
        elif n in CLOTH and cloth: body=big&~dk; sg=0; t=FO()
        else: body=big&~dk; sg=0; t=TEX.get(n,lambda:nz(5,4,430)*.9+nz(2.4,2,431)*.5)()
        if sg:   # 網かけの光を、ならしてから段へ
            q=a&~ln; w=blur(q.astype(float),sg); v=np.where(w>.05,blur(l*2.0*q,sg)/(w+1e-6),l*2.0)
        else: v=l*2.0
        lab,cnt=parts(face)
        if cnt: sz=np.bincount(lab.ravel(),minlength=cnt+1); u,f1=np.unique(lab,return_index=True); of=rnd(f1%9973+i,11)*.5*((sz>14)&(sz<(2600 if n in WOOD or n in walls else 420))); v=v+of[lab]*((Y<172)|(n in WOOD))
        ed=body&((Y<172)|(n in WOOD)); up=ed&~(np.roll(face,1,0)&np.roll(face,1,1)); dn=ed&~(np.roll(face,-1,0)&np.roll(face,-1,1))
        v=v+t*amp*SOFT.get(n,.8 if n in walls else 1)*np.where(Y>=172,WALK,1)+(0 if n in walls else up*.7-(dn&~up)*.75); q=np.clip(np.floor(v+.5),0,8).astype(int); r[body]=np.where(g,same[q],R[q])[body]
    D=((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,1),(-1,1),(1,-1))
    for _ in range(2):   # 孤立した1ドットを、となりにそろえる
        nb=np.stack([np.roll(r,d,(0,1)) for d in D]); z=(r!=o)&((nb!=r).sum(0)>=8)
        for q in range(4): c=z&(mat(nb[q])==mat(r)); r[c]=nb[q][c]; z&=~c
        r[z]=o[z]
    r[o==0]=0; return r[:,:w0]
def fine_home(on,off,S,info):
    """自宅は、部分の絵(冷蔵庫、寝ている絵)も同じ描き込みにする。変わった所のまわりだけ差し替え、ほかは部屋と同じドットにして継ぎ目を出さない"""
    kw=({},dict(night=True,walls=('wall','wall2','navy'))); base=(on,off); sk=np.zeros((H,W),bool); sk[43:70,147:175]=sk[59:97,289:316]=True   # 壁のジャケットと暦は、壁に溶けるので触らない
    for k in kw: k['skip']=sk
    F=[fine('home',b,**k) for b,k in zip(base,kw)]; T=S.copy()
    for k,f in info['fx'].items():
        x,y,w,h=f['x'],f['y'],f['w'],f['h']
        for i,n in enumerate(('on','off')):
            for sx,sy in (f[n] if k=='sleep' else [f[n]]):
                t=S[sy:sy+h,sx:sx+w]; full=base[i].copy(); v=full[y:y+h,x:x+w]; v[t>0]=t[t>0]; d=np.zeros((H,W),bool); d[:,:full.shape[1]]=full!=base[i]; d=grow(grow(d))[:,:full.shape[1]]
                q=np.where(d,fine('home',full,**kw[i]),F[i])[y:y+h,x:x+w]; T[sy:sy+h,sx:sx+w]=np.where(t>0,q,0)
    return F[0],F[1],T
