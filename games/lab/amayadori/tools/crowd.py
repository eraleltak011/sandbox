"""雑踏(背景のモブ)の部品を焼く。体(髪なし)と、頭の重ね絵(髪と帽子だけ)を別のシートにし、ゲームが組み合わせて色を置き換える。
python crowd.py save [名前…]    : ../assets に crowd_<体つき>_<服>.png / crowd_h_<体つき>_<頭>.png / crowd.json / palette.json を書く(名前を省くと全部)
python crowd.py sheet 出力.png [種] : ゲームと同じ置き換えをまねて、20人を色ちがいで並べる
python crowd.py strip 体つき 服 頭 出力.png : 1人の全コマを並べる(重ね絵のずれを見る)"""
import sys,os,json,time,warnings; warnings.filterwarnings("ignore")
from multiprocessing import Pool
import people as P
from people import *
from palette import NAMES,BASE,view
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); CW,CH,CO,COLS=72,104,(36,99),8; T=2*np.pi; S,C=np.sin,np.cos
# 体つき: (Body の寸法, 体の横・奥・縦の倍率, 頭の倍率)
BUILDS=dict(
 a=(dict(hip=44),(1,1,1),1),
 b=(dict(hip=41,thigh=20.5,shin=19,torso=22.5,sh=7.3,hw=3.8,ua=12.8,fa=11.8),(.9,.92,1),.96),
 c=(dict(hip=46,thigh=23,shin=21.6,torso=26,sh=9.3,hw=4.7,ua=14.5,fa=13.5),(1.14,1.16,1),1.05))
FITS=dict(a=['tee_slim','shirt_wide','parka_shorts','coat_slim','suit','dress','blouse_skirt'],b=['tee_slim','shirt_wide','parka_shorts','coat_slim','dress','blouse_skirt'],c=['tee_slim','shirt_wide','parka_shorts','coat_slim','suit'])
HEADS=['short','part','bob','long','bun','thin','beanie','cap']; HATS=['beanie','cap']; SKIRT=['dress','blouse_skirt']; REF='shirt_wide'   # REF=頭の重ね絵で、髪をかくす体に使う服
def wear(b,fit,legs_=True):
    k='c_skin'
    if fit=='dress': return (P.bare_legs(b,k,'c_shoe') if legs_ else [])+P.dress(b,k)
    if fit=='blouse_skirt': return (P.bare_legs(b,k,'c_shoe') if legs_ else [])+P.blouse_skirt(b,k)
    if fit=='suit': return (P.legs(b,k,'c_shoe','straight') if legs_ else [])+P.jacket(b,k)
    t,bt=fit.split('_'); return (P.legs(b,k,'c_shoe',bt) if legs_ else [])+P.top(b,k,t)
# ---- しぐさ。f(コマ, コマ数, 体の寸法) -> 姿勢。動きは小さく ----
REST=(3,-7,13); POCKET=(-4,-3,30,16); SEAT=26.0
def stand(i,n,B): br=.5*(1-C(T*i/n)); return dict(bob=-.5*br,sway=.7,tilt=-1.0,nod=1.5*br,feet=((-1,0,0,0),(1.8,-1.2,0,0)),arms=(REST,REST))
def lean(i,n,B): br=.5*(1-C(T*i/n)); return dict(lean=-4,bob=-1.0-.4*br,sway=-.8,nod=5-2*br,cock=1.5*S(T*i/n),feet=((-1,0,0,0),(-5.4,-3.4,0,0)),toe=8,arms=((36,2,92+2*br,64),(30,2,100+2*br,58)))
def phone(i,n,B): d=[0,1,0,-1][i]; return dict(bob=-.3*(i==2),sway=-.5,nod=17+2*(i==1),look=-5,feet=((-1.4,0,0,0),(1.2,-.8,0,0)),arms=(POCKET,(24,-2,112+3*d,24+2*d)),phone=1,blink=(i==3))
def talk(i,n,B): s=S(T*i/n); return dict(bob=-.3*(i%2),sway=.4*s,arms=((10,-8,58-8*s,8),(18+8*s,-10,64+14*s)),nod=[0,5,-2,3][i],cock=2*s,mouth=[0,1,2,1][i])
DRK=[(0,2,0),(.55,0,10),(1,-4,34),(1,-13,62),(.5,-2,12),(-.12,3,0)]
def sip(i): m,nod,tip=DRK[i]; e=m*m*(3-2*m) if m>0 else m; dn=(8,-4,98,10); up=(59,3,137,28); return nod,tuple(a+(c-a)*e for a,c in zip(dn,up)),(max(e,0),tip)
def drink(i,n,B): nod,arm,g=sip(i); return dict(lean=1,bob=-.3*(i==5),sway=.5,nod=nod,feet=((-1,0,0,0),(1.6,-1,0,0)),arms=(POCKET,arm),glass=g,blink=(i==3))
def dance(i,n,B): q=i/n; s=S(T*q); return dict(bob=-1.9*(1-C(2*T*q))*.5-.3,twist=10*s,sway=2.2*s,nod=6*C(2*T*q)-2,tilt=3*s,arms=((24+12*s,-14,92-8*s,10),(24-12*s,-14,92+8*s,10)),feet=((-1.5,-1*s,2*max(0,s),0),(1.5,1*s,2*max(0,-s),0)),blink=(i in(1,5)))
def sit(i,n,B,**k): br=.5*(1-C(T*i/n)); fy=B.get('thigh',21.5)*.68; d=dict(bob=SEAT-B['hip']-.3*br,lean=1+br,nod=2-br,feet=((-.6,-fy,0,0),(.6,-fy+1.6,0,0)),arms=((22,-2,38,18),(22,-2,38,18)),toe=3); d.update(k); return d
def sitdrink(i,n,B): nod,arm,g=sip(i); return sit(0,4,B,nod=nod+2,arms=((22,-2,38,18),arm),glass=g,blink=(i==3))
def back(i,n,B): br=.5*(1-C(T*i/n)); return sit(i,n,B,lean=7+br,nod=6,cock=2.5*S(T*i/n),arms=((46,-12,52,10),(46,-12,52,10)))
CLIPS=dict(stand=(4,32,stand),lean=(4,32,lean),phone=(4,32,phone),talk=(4,32,talk),drink=(6,32,drink),dance=(8,32,dance),sit=(4,24,sit),sitdrink=(6,24,sitdrink),back=(4,158,back))
ORDER=[(c,i) for c in CLIPS for i in range(CLIPS[c][0])]
def sc(f,s):
    s=V(*s)
    if (s==1).all(): return f
    k=s.min(); return lambda Q:f(Q/s)*k
def figure(build,fit,head_,clip,i,legs_=True):
    """(部品, 顔の点, 頭の位置) を返す。体は倍率で太らせ、頭は位置だけ合わせて別の倍率にする"""
    bp,s,hs=BUILDS[build]; n,yaw,f=CLIPS[clip]; pose=f(i,n,bp); b=Body(pose,**bp); s=V(*s); c=b.head; c2=c*s
    body=wear(b,fit,legs_) if fit else []
    if 'glass' in pose: body+=P.glass(b,*pose['glass'])
    if pose.get('phone'): body+=P.phone(b)
    hd=P.head(b,'c_skin')+(P.hair(b,head_) if head_ else [])
    hsc=lambda g:(lambda Q:g((Q-c2)/hs+c)*hs)
    parts=[(sc(q[0],s),*q[1:]) for q in body]+[(hsc(q[0]),*q[1:]) for q in hd]
    st=[(c2+hs*(p-c),*r) for p,*r in P.face(b,'c_skin',mouth=pose.get('mouth',0),blink=bool(pose.get('blink')))]
    return parts,st,c2,yaw
def fbody(a):
    build,fit,clip,i=a; parts,st,c,yaw=figure(build,fit,None,clip,i); return bake_index(parts,(CW,CH),CO,yaw=yaw,stamps=st)
def fhead(a):
    """頭の重ね絵。頭のまわりだけを焼いて、c_hair と c_hat のドットだけ残す"""
    build,hd,clip,i=a; parts,st,c,yaw=figure(build,REF if REF in FITS[build] else FITS[build][0],hd,clip,i,legs_=False)
    p=np.radians(5); q=rot(2,yaw)@c; x=q[0]+CO[0]; y=CO[1]-q@V(0,np.sin(p),np.cos(p)); x0,x1=max(0,int(x)-18),min(CW,int(x)+19); y0,y1=max(0,int(y)-17),min(CH,int(y)+25)
    m=bake_index(parts,(x1-x0,y1-y0),(CO[0]-x0,CO[1]-y0),yaw=yaw); keep=np.zeros(256,bool)
    for k in('c_hair','c_hat'): keep[START[k]:START[k]+5]=True
    img=np.zeros((CH,CW),int); img[y0:y1,x0:x1]=np.where(keep[m],m,0); return img
def grid(F): return np.vstack([np.hstack((F[r:r+COLS]+[np.zeros((CH,CW),int)]*COLS)[:COLS]) for r in range(0,len(F),COLS)])
def meta():
    o=0; q={}
    for c in CLIPS: q[c]=[o,CLIPS[c][0]]; o+=CLIPS[c][0]
    return dict(cw=CW,ch=CH,ox=CO[0],oy=CO[1],cols=COLS,clips=q,fits=FITS,heads=HEADS,hats=HATS,skirt=SKIRT,yaw={c:CLIPS[c][1] for c in CLIPS})
def names(): return [f'{b}_{f}' for b in FITS for f in FITS[b]]+[f'h_{b}_{h}' for b in FITS for h in HEADS]
def save(todo):
    from shop import save as wr
    json.dump({'names':NAMES,'base':[''.join('%02x'%int(v) for v in c) for c in BASE[:1+5*len(NAMES)]]},open(OUT+'/palette.json','w')); json.dump(meta(),open(OUT+'/crowd.json','w'),separators=(',',':'))
    with Pool(7) as p:
        for w in todo:
            t=time.time(); h=w.startswith('h_'); b,k=(w[2:] if h else w).split('_',1); F=p.map(fhead if h else fbody,[(b,k,c,i) for c,i in ORDER],1); wr(grid(F),OUT+f'/crowd_{w}.png'); print(w,round(time.time()-t,1),flush=True)
# ---- 確認。ゲームと同じく、枠の番号を実際の材質の番号へ置き換える ----
SKINS=['skinA','skinA','skinB','skinB','skinC']; HAIRS=['hairK','hairK','hairB','hairB','hairS','wood2','knit']; CLOTH=['navy','olive','brick','ash','sand','black','cream','denim','burg','tee','knit','must','stock']
def lut(m):
    L=np.arange(256)
    for k,v in m.items(): L[START[k]:START[k]+5]=np.arange(START[v],START[v]+5)
    return L
def load(n): return np.array(Image.open(OUT+f'/crowd_{n}.png'))
def cell(a,k): return a[k//COLS*CH:(k//COLS+1)*CH,k%COLS*CW:(k%COLS+1)*CW]
def person(r):
    b=r.choice(list(FITS),p=[.45,.3,.25]); f=r.choice(FITS[b]); h=r.choice(HEADS); col=list(r.choice(CLOTH,5,replace=False))
    return b,f,h,dict(c_skin=r.choice(SKINS),c_hair=r.choice(HAIRS),c_top=col[0],c_in=col[1],c_bot=col[2],c_hat=col[3],c_shoe=r.choice(['black','tee','knit','stock','brick']))
def compose(b,f,h,m,k): L=lut(m); a=cell(load(f'{b}_{f}'),k); o=cell(load(f'h_{b}_{h}'),k); return L[np.where(o>0,o,a)]
def sheet(out,seed=1,n=20,z=3):
    r=np.random.RandomState(seed); M=meta()['clips']; cl=list(M); rows=[]; sil=[]
    for j in range(n):
        b,f,h,m=person(r); c=cl[j%len(cl)]; k=M[c][0]+r.randint(M[c][1]); g=compose(b,f,h,m,k); rows.append(g); sil.append(np.where(g>0,START['paper']+2,0))
    ck=np.array(Image.open(OUT+'/clerk.png'))[:CH,:CW]; ck=np.where(np.array(Image.open(OUT+'/clerk_h_curls.png'))[:CH,:CW]>0,np.array(Image.open(OUT+'/clerk_h_curls.png'))[:CH,:CW],ck); rows.append(lut(dict(c_top='must',c_in='tee',c_bot='denim',c_hat='brick',c_shoe='tee'))[ck]); sil.append(np.where(ck>0,START['lamp']+2,0))
    R=lambda L:np.hstack(L); w=11; G=[R((rows[i:i+w]+[np.zeros((CH,CW),int)]*w)[:w]) for i in range(0,len(rows),w)]+[R((sil[i:i+w]+[np.zeros((CH,CW),int)]*w)[:w]) for i in range(0,len(sil),w)]
    view(np.vstack(G),z,bg=(14,18,30)).save(out)
def strip(b,f,h,out,z=3,seed=3):
    r=np.random.RandomState(seed); m=person(r)[3]; N=len(ORDER); F=[compose(b,f,h,m,k) for k in range(N)]; view(grid(F),z,bg=(14,18,30)).save(out)
if __name__=='__main__':
    a=sys.argv[1:]
    if a[0]=='save': t=time.time(); save(a[1:] or names()); print('all',round(time.time()-t,1))
    elif a[0]=='sheet': sheet(a[1],int(a[2]) if len(a)>2 else 1)
    elif a[0]=='strip': strip(a[1],a[2],a[3],a[4])
