"""python bake_people.py 名前… : 人の動きと顔を ../assets に焼く"""
import sys,os,json,time
from multiprocessing import Pool
from portrait import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); CW,CH,CO=72,104,(36,99); T=2*np.pi; S,C=np.sin,np.cos
idle=lambda i,n:dict(bob=-.45*(1-C(T*i/n)),arms=((3,-7,13),(3,-7,13)))
def talk(i,n): return dict(bob=-.3*(i%2),arms=((3,-7,13),(16+7*S(T*i/n),-9,62+14*S(T*i/n))),nod=[0,5,-2,3][i%4])
def groove(i,n,a=1.0): q=i/n; return dict(bob=-1.7*a*(1-C(2*T*q))*.5-.2,nod=9*a*C(2*T*q)-4,sway=1.6*a*S(T*q),tilt=2.2*a*S(T*q),arms=((8+5*a*S(T*q),-10,40),(8-5*a*S(T*q),-10,40)),feet=((-1,0,0,0),(1,0,1.2*a*max(0,C(2*T*q)),0)))
def dance(i,n): q=i/n; s=S(T*q); return dict(bob=-2.4*(1-C(2*T*q))*.5-.4,twist=24*s,sway=3.4*s,nod=5*C(2*T*q),tilt=5*s,arms=((46+34*s,-30,52),(46-34*s,-30,52)),feet=((-3,-2*s,3.2*max(0,s),0),(3,2*s,3.2*max(0,-s),0)))
def sit(i,n,**k): q=i/n; d=dict(bob=-17.5,hem=16.5,lean=0,feet=((-.6,-14.5+2*S(T*q),0,0),(.6,-14.5-2*S(T*q),0,0)),arms=((22,-2,38,18),(22,-2,38,18)),toe=3); d.update(k); return d
ph=lambda i,n:i/n
# 一服: m=手が口にどれだけ近いか(0〜1)  nod=下向きが正  fire=火の段  puff=煙を吐くコマ
SMK=[(0,5,2,0),(.55,3,2,0),(1,-1,2,0),(1,-5,3,0),(.5,-3,2,0),(0,-9,2,1),(0,-6,2,1),(0,2,2,0)]; PUFF=[i for i,q in enumerate(SMK) if q[3]]
def smoke(i,n):
    m,nod,fire,puff=SMK[i]; e=m*m*(3-2*m); dn=(14,-10,26,4); up=(59,3,137,28); br=[0,.1,.5,.9,.6,-.2,-.4,-.1][i]
    return dict(lean=6,bob=-.8+br*.5,nod=nod,sway=.6,tilt=-1.2,feet=((-1,.8,0,0),(1.6,-1.8,0,0)),arms=((0,-5,9),tuple(a+(c-a)*e for a,c in zip(dn,up))),cig=(e,fire),mouth=puff)
# ---- 店員のしぐさ(部屋と街) ----
def csit(i,n): br=.5*(1-C(T*i/n)); return dict(bob=-22.8,lean=2+1.6*br,nod=3-3*br,feet=((-.4,-19,0,0),(.8,-20.5,0,0)),arms=((26-2*br,-5,52,6),(26-2*br,-5,52,6)),toe=4)
def crouch(i,n): w=[0,1,0,-1][i]; return dict(bob=-24.5,lean=24,nod=10,look=-8,feet=((-2.4,2,1.8,20),(2.6,-4,0,0)),arms=((34,-4,58,16),(46+6*w,-20+6*w,14-8*w,-4)),toe=16)
def gaze(i,n): br=.5*(1-C(T*i/n)); s=S(T*i/n); return dict(bob=-.5*br,sway=.9*s,tilt=1.2*s,nod=-5,look=6,feet=((-1.4,0,0,0),(1.4,0,0,0)),arms=((-26,-5,6,48),(-26,-5,6,48)))
DRK=[(0,2,0),(.55,0,10),(1,-4,34),(1,-13,62),(.5,-2,12),(-.15,3,0)]
def drink(i,n):
    m,nod,tip=DRK[i]; e=m*m*(3-2*m) if m>0 else m; dn=(8,-4,98,10); up=(59,3,137,28)
    return dict(lean=2,bob=-.3*(i==5),nod=nod,arms=((3,-7,13),tuple(a+(c-a)*e for a,c in zip(dn,up))),cup=(max(e,0),tip),blink=(i==3))
STR=[((12,-12,34),0,0,0),((96,-36,74),.4,-3,-4),((166,-20,16),1.5,-6,-12),((171,-25,6),1.9,-7,-15),((98,-52,42),.5,-2,-4),((3,-8,14),-.6,2,4)]
def stretch(i,n): a,up,lean,nod=STR[i]; h=max(up,0); return dict(bob=up,lean=lean,nod=nod,feet=((-1,0,h,9*h),(1,0,h,9*h)),arms=(a,a),blink=i in(2,3))
RCH=[((44,-6,58),0,0),((112,-8,48),.3,-7),((158,-7,24),.8,-13),((168,-5,12),1.1,-16)]
def reach(i,n): a,up,nod=RCH[i]; return dict(bob=up,nod=nod,lean=-2*up,tilt=-1.5*up,feet=((-1,0,up,9*up),(1,0,up,9*up)),arms=((3-4*up,-8,13),a))
UMB=(24,-4,122,12)
def umb(i,n): w=walk_pose(i/n); return {**w,'arms':(w['arms'][0],UMB),'umb':1}
CL={
 'clerk':{'idle':(4,38,idle),'talk':(4,48,talk),'walk':(8,90,lambda i,n:walk_pose(i/n)),'carry':(8,90,lambda i,n:{**walk_pose(i/n),'arms':((30,-3,68),(30,-3,68)),'hold':1}),'browse':(4,180,lambda i,n:dict(nod=-16,arms=((36+7*(i%2),-4,34),(36+7*((i+1)%2),-4,34)))),'drop':(4,180,lambda i,n:dict(nod=-18,lean=-3,arms=((26,-4,30),(40+[0,8,14,8][i],-8,36)))),'groove':(8,38,groove),'smoke':(8,38,smoke),'umb':(8,90,umb),'umbidle':(4,38,lambda i,n:{**idle(i,n),'arms':((3,-7,13),UMB),'umb':1}),
          'sit':(4,24,csit),'crouch':(4,38,crouch),'gaze':(4,200,gaze),'drink':(6,38,drink),'stretch':(6,38,stretch),'reach':(4,38,reach)},
 'mio':{'walk':(8,90,lambda i,n:walk_pose(i/n,40)),'sit':(4,24,lambda i,n:sit(i,n)),'sittalk':(4,40,lambda i,n:sit(i,n,arms=((22,-2,38,18),(24+8*S(T*i/n),-12,70)),nod=[0,5,-2,3][i])),'sitgroove':(8,24,lambda i,n:sit(i,n,nod=9*C(2*T*i/n)-3,tilt=3*S(T*i/n))),'groove':(8,34,groove)},
 'saeko':{'walk':(8,90,lambda i,n:walk_pose(i/n,40,16,2)),'idle':(4,-34,idle),'talk':(4,-44,talk),'groove':(8,-34,lambda i,n:groove(i,n,.7)),'dance':(8,-20,dance)},
 'kuga':{'walk':(8,90,lambda i,n:walk_pose(i/n,48,12,3)),'idle':(4,-30,lambda i,n:{**idle(i,n),'nod':-9,'arms':((-4,-3,30,16),(-4,-3,30,16))}),'groove':(8,-30,lambda i,n:{**groove(i,n,.35),'arms':((-4,-3,30,16),(-4,-3,30,16))}),
         'idle2':(4,-34,lambda i,n:{**idle(i,n),'hp':'neck','arms':((-4,-3,30,16),(-4,-3,30,16))}),'talk2':(4,-44,lambda i,n:{**talk(i,n),'hp':'neck'}),'groove2':(8,-34,lambda i,n:{**groove(i,n,.7),'hp':'neck'})}}
CL['keeper']={'idle':(4,-34,lambda i,n:{**idle(i,n),'arms':((10,-4,62,20),(10,-4,62,20))}),'talk':(4,-40,talk)}
for _m in('girl','uncle'): CL[_m]={'idle':(4,-30,idle),'walk':(8,90,lambda i,n:walk_pose(i/n,42))}
CATS={'sit':(4,lambda i,n:dict(tail=S(T*i/n)*.8)),'sleep':(2,lambda i,n:dict(sleep=1,br=.4*i)),'nod':(4,lambda i,n:dict(bob=[0,-1.2,-1.8,-.8][i],tail=[-.5,.3,.8,0][i],shut=1))}
def cig(img,pose,yaw):
    """タバコを点で描く: 白3ドット+火1ドット。火の位置(x,y)を返す"""
    import people; b=people.KEEP['b']; m,fire=pose['cig']; S_,el,h,f=b.arms[1]; R=rot(2,yaw); p=np.radians(5); u=V(0,np.sin(p),np.cos(p))
    sc=lambda P:V((R@P)[0]+CO[0],CO[1]-(R@P)@u)
    a=h+f*3.2+b.Rc@V(-.4,-.6,0); M=b.head+b.Rn@V(.3,-6.4,-4.4); d0=b.Rc@V(.5,-1,-.75); d1=b.Rn@V(.9,-1,-.3); A=a+(M-a)*m**4; d=d0+(d1-d0)*m; s=sc(A); t=sc(A+d)-s; t/=np.abs(t).max()
    for j in range(4): x,y=np.floor(s+t*j).astype(int); img[y,x]=START['paper']+(4 if j%2==0 else 3) if j<3 else START['neon']+fire
    return int(x),int(y)
def frame(a):
    w,c,i,*fit=a; n,yaw,f=CL[w][c]; k=dict(mouth=[0,1,2,1][i]) if 'talk' in c else {}; k['blink']=('groove' in c); pose=f(i,n); pose['snap']=yaw   # 頭と腰をドットの格子にそろえる(figure.snap)
    if pose.get('mouth'): k['mouth']=pose['mouth']
    if pose.get('blink'): k['blink']=True
    # fit: (上着, ズボン) は体のシート(髪なし)。('h', 髪か帽子) と ('s', 靴, ズボン) は重ね絵で、その材質のドットだけを残す
    lay=fit[0] if fit and fit[0] in('h','s') else None
    if lay=='h': k.update(head_=fit[1])
    elif lay=='s': k.update(top_='tee',bottom=fit[2],shoe_=fit[1],head_=None)
    elif fit: k.update(top_=fit[0],bottom=fit[1],head_=None)
    parts,st=WHO[w](pose,**k); img=bake_index(parts,(CW,CH),CO,yaw=yaw,stamps=() if lay else st)
    if lay:
        keep=np.zeros(256,bool)
        for m in(('hairK','c_hat') if lay=='h' else ('c_shoe',)): keep[START[m]:START[m]+5]=True
        img=np.where(keep[img],img,0)
    elif 'cig' in pose: cig(img,pose,yaw)
    if pose.get('umb'): import people; top=bake_index(people.KEEP['canopy'],(CW,CH),CO,yaw=yaw); img=np.where(top>0,0 if lay else top,img)
    return img
def fcat(a): c,i=a; n,f=CATS[c]; p,st=cat(f(i,n)); return bake_index(p,(40,34),(20,31),yaw=18,pitch=8,stamps=st)
def fport(a): return portrait(*a[:2],top_=a[2],hat_=a[3])
MOODS=('calm','smile','shut','wow','sad','talk')
def go(w):
    from shop import save
    with Pool(7) as p:
        if w=='cat': F=p.map(fcat,[(c,i) for c in CATS for i in range(CATS[c][0])],1); meta={c:CATS[c][0] for c in CATS}; save(np.hstack(F),OUT+'/cat.png')
        elif w.startswith('face_'): who,tp,ht=(w[5:].split('_')+['',''])[:3]; F=p.map(fport,[(who,m,tp or 'shirt',ht or None) for m in MOODS],1); save(np.hstack(F),OUT+'/'+w+'.png'); return
        else: w0,*fit=w.split('_'); fit=fit or (['shirt','wide'] if w0=='clerk' else []); F=p.map(frame,[(w0,c,i,*fit) for c in CL[w0] for i in range(CL[w0][c][0])],1); w0,w=w,w0; meta={c:CL[w][c][0] for c in CL[w]}; save(np.vstack([np.hstack((F[r:r+8]+[np.zeros((CH,CW),int)]*8)[:8]) for r in range(0,len(F),8)]),OUT+'/'+w0+'.png')
    if w0!=w: return
    o=0; q={}
    for c,n in meta.items(): q[c]=[o,n]; o+=n
    if 'smoke' in q:
        o=q['smoke'][0]; q['tip']=[[int(v) for v in np.argwhere((F[o+i]>=START['neon'])&(F[o+i]<START['neon']+5))[0][::-1]] for i in range(q['smoke'][1])]; q['puff']=PUFF
    json.dump(q,open(OUT+f'/{w}.json','w'))
if __name__=='__main__':
    for w in sys.argv[1:]: t=time.time(); go(w); print(w,round(time.time()-t,1),flush=True)
