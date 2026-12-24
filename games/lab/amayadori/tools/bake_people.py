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
CL={
 'clerk':{'idle':(4,38,idle),'talk':(4,48,talk),'walk':(8,90,lambda i,n:walk_pose(i/n)),'carry':(8,90,lambda i,n:{**walk_pose(i/n),'arms':((30,-3,68),(30,-3,68)),'hold':1}),'browse':(4,180,lambda i,n:dict(nod=-16,arms=((36+7*(i%2),-4,34),(36+7*((i+1)%2),-4,34)))),'drop':(4,180,lambda i,n:dict(nod=-18,lean=-3,arms=((26,-4,30),(40+[0,8,14,8][i],-8,36)))),'groove':(8,38,groove)},
 'mio':{'walk':(8,90,lambda i,n:walk_pose(i/n,40)),'sit':(4,24,lambda i,n:sit(i,n)),'sittalk':(4,40,lambda i,n:sit(i,n,arms=((22,-2,38,18),(24+8*S(T*i/n),-12,70)),nod=[0,5,-2,3][i])),'sitgroove':(8,24,lambda i,n:sit(i,n,nod=9*C(2*T*i/n)-3,tilt=3*S(T*i/n))),'groove':(8,34,groove)},
 'saeko':{'walk':(8,90,lambda i,n:walk_pose(i/n,40,16,2)),'idle':(4,-34,idle),'talk':(4,-44,talk),'groove':(8,-34,lambda i,n:groove(i,n,.7)),'dance':(8,-20,dance)},
 'kuga':{'walk':(8,90,lambda i,n:walk_pose(i/n,48,12,3)),'idle':(4,-30,lambda i,n:{**idle(i,n),'nod':-9,'arms':((-4,-3,30,16),(-4,-3,30,16))}),'groove':(8,-30,lambda i,n:{**groove(i,n,.35),'arms':((-4,-3,30,16),(-4,-3,30,16))}),
         'idle2':(4,-34,lambda i,n:{**idle(i,n),'hp':'neck','arms':((-4,-3,30,16),(-4,-3,30,16))}),'talk2':(4,-44,lambda i,n:{**talk(i,n),'hp':'neck'}),'groove2':(8,-34,lambda i,n:{**groove(i,n,.7),'hp':'neck'})}}
CATS={'sit':(4,lambda i,n:dict(tail=S(T*i/n)*.8)),'sleep':(2,lambda i,n:dict(sleep=1,br=.4*i)),'nod':(4,lambda i,n:dict(bob=[0,-1.2,-1.8,-.8][i],tail=[-.5,.3,.8,0][i],shut=1))}
def frame(a): w,c,i=a; n,yaw,f=CL[w][c]; k=dict(mouth=[0,1,2,1][i]) if 'talk' in c else {}; k['blink']=('groove' in c); parts,st=WHO[w](f(i,n),**k); return bake_index(parts,(CW,CH),CO,yaw=yaw,stamps=st)
def fcat(a): c,i=a; n,f=CATS[c]; p,st=cat(f(i,n)); return bake_index(p,(40,34),(20,31),yaw=18,pitch=8,stamps=st)
def fport(a): return portrait(*a)
MOODS=('calm','smile','shut','wow','sad','talk')
def go(w):
    from shop import save
    with Pool(5) as p:
        if w=='cat': F=p.map(fcat,[(c,i) for c in CATS for i in range(CATS[c][0])],1); meta={c:CATS[c][0] for c in CATS}; save(np.hstack(F),OUT+'/cat.png')
        elif w.startswith('face_'): who=w[5:]; F=p.map(fport,[(who,m) for m in MOODS],1); save(np.hstack(F),OUT+'/'+w+'.png'); return
        else: F=p.map(frame,[(w,c,i) for c in CL[w] for i in range(CL[w][c][0])],1); meta={c:CL[w][c][0] for c in CL[w]}; save(np.vstack([np.hstack((F[r:r+8]+[np.zeros((CH,CW),int)]*8)[:8]) for r in range(0,len(F),8)]),OUT+'/'+w+'.png')
    o=0; q={}
    for c,n in meta.items(): q[c]=[o,n]; o+=n
    json.dump(q,open(OUT+f'/{w}.json','w'))
if __name__=='__main__':
    for w in sys.argv[1:]: t=time.time(); go(w); print(w,round(time.time()-t,1),flush=True)
