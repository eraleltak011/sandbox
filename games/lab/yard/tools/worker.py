import sys,time; from sdfsprite import *
M=dict(skin=hexs('8a4b3c','c47a5a','e8a878','f7c89a','ffe0bb'),helm=hexs('9a5a1c','d18a24','f2b632','ffd75a','fff0a8'),shirt=hexs('7a3030','a8433c','d2604a','ea8262','f7ac84'),
 pant=hexs('1c2440','2a3760','3a4c80','5068a0','7088bc'),belt=hexs('3a2218','5c3824','805034','a06c48','c08c60'),boot=hexs('1a1a26','2a2a3a','3c3c50','54546c','74748c'),
 steel=hexs('4a5266','727c92','9aa6ba','c4ceda','eef4f8'),wood=hexs('5a3820','835430','ac7844','ca985c','e4ba80'),eye=hexs(*['1c1420']*5),hair=hexs('2a1a18','40281f','5a3a2a','74503a','906a50'))
def ik(a,b,l0,l1,hint):
    d=b-a; L=np.linalg.norm(d); d=d/L; L=np.clip(L,abs(l0-l1)+.01,l0+l1-.01); c=(l0*l0+L*L-l1*l1)/(2*l0*L); h=hint-(hint@d)*d; h/=np.linalg.norm(h); return a+d*l0*c+h*l0*np.sqrt(max(0,1-c*c))
def worker(ph,walk=1.0,hammer=True,swing=None):
    """ph: 0..1 の歩きの位相。正面は -y。walk=0 で立ち。swing: 0..1 のハンマー振り"""
    T=2*np.pi; parts=[]; ST=19*walk; duty=.6; hz=13.6+.5*walk*np.cos(2*T*ph+np.pi)-(0 if walk else .35*np.sin(T*ph)); tw=9*np.cos(T*ph)*walk
    Rt=rot(2,tw); Rs=rot(2,-tw)
    for i,s in((0,-1),(1,1)):
        p=(ph+i*.5)%1
        if p<duty: y=-ST*(duty/2-p); z=0
        else: k=(p-duty)/(1-duty); e=k*k*(3-2*k); y=ST*duty*(.5-e); z=3.4*np.sin(np.pi*k)*walk
        hip=V(s*2.9,0,hz)@Rt.T; ank=V(s*3.1,y,z+2.4); kn=ik(hip,ank,6.2,6.2,V(0,-1,0))
        tilt=(-22*np.sin(np.pi*(p-duty)/(1-duty)) if p>=duty else 0)*walk
        parts+=[(blend(1.2,capsule(hip,kn,3.3,3.5),capsule(kn,ank+V(0,0,1.2),3.5,2.7)),'pant'),
                (put(blend(.8,ellipsoid((0,-1.4,-.4),(2.5,3.9,2.0)),cylinder((0,.2,1),2.2,1.6)),ank,rot(0,tilt)),'boot')]
        # 腕
        sh=V(s*5.4,0,hz+9.6)@Rs.T; a=s*np.cos(T*ph)*.62*walk+.06
        if swing is not None and i==1: a=np.interp(swing,[0,.35,.55,.7,1],[.2,2.6,.75,.8,.1])
        hd=sh+V(s*1.5,-np.sin(a)*8-1.0,-np.cos(a)*7.6); el=ik(sh,hd,4.6,4.6,V(s*.5,1,0))
        parts+=[(capsule(sh,el,2.3,2.1),'shirt'),(capsule(el,hd,1.75,1.6),'skin'),(sphere(hd,2.05),'skin')]
        if hammer and i==1:
            Rh=rot(0,-20+np.degrees(a)); parts+=[(put(capsule((0,2,0),(0,-8,0),.85),hd,Rh),'wood'),(put(box((0,-8,0),(1.5,1.5,3.1),.3),hd,Rh),'steel')]
    tz=hz
    parts+=[(put(ellipsoid((0,0,0),(4.9,3.9,3.4)),(0,0,tz+.3),Rt),'pant'),(put(cylinder((0,0,0),4.75,1.15,rd=.5),(0,0,tz+2.6),Rt),'belt'),
      (put(box((0,-4.6,0),(1.2,.7,1.2),.2),(0,0,tz+2.6),Rt),'steel'),(put(box((4.4,1,-1.4),(1.5,2.2,2.2),.6),(0,0,tz+2.6),Rt),'belt'),
      (put(blend(2,ellipsoid((0,0,0),(5.0,3.8,5.2)),ellipsoid((0,0,3.6),(5.6,3.6,3.0))),(0,0,tz+6.4),Rs),'shirt')]
    hc=V(0,-.3,tz+18.2); HR=rot(0,-10)
    parts+=[(put(ellipsoid((0,0,0),(7.4,6.9,7.0)),hc,HR),'skin'),(put(cut(ellipsoid((0,.9,.3),(7.9,7.3,7.3)),box((0,-6.4,-3),(9,6.4,7.2))),hc,HR),'hair'),
      (put(both(ellipsoid((0,.5,3.2),(8.5,8.1,6.6)),box((0,0,10.0),(12,12,6))),hc,HR),'helm'),
      (put(both(ellipsoid((0,-1.0,4.3),(8.6,8.9,.9)),box((0,-6,4),(12,6,3))),hc,HR),'helm'),
      (put(both(ellipsoid((0,.5,3.6),(1.5,8.6,7.2)),box((0,0,10.0),(12,12,6))),hc,HR),'helm')]
    for s in(-1,1): parts+=[(put(ellipsoid((s*2.7,-6.5,-2.0),(.8,.9,1.45)),hc,HR),'eye'),(put(sphere((s*7.2,.4,-1.4),1.5),hc,HR),'skin')]
    return parts
