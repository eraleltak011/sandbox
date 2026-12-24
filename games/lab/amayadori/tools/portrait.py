"""会話用の顔。全身と同じ人の頭を大きく作り直す。1単位=体の1ドット、scale 倍で焼く。"""
from people import *
def features(b,skin,brow,lip,mood='calm',lid=0,lash=True,iris='eye',glasses=False,by=0,droop=0,lids=None,ups=None):
    """目・眉・鼻・口。mood: calm smile shut wow sad talk"""
    p=[]; P=lambda f,m,*l:p.append((put(f,b.head,b.Rn),m,*l)); up=(ups or dict(calm=0,smile=.25,shut=0,wow=.8,sad=.1,talk=.2))[mood]; lid=(lids or {}).get(mood,lid)
    for s in(-1,1):
        x=s*2.15; y=-5.8; z=-.55; ex=lambda dx,dz:(x+s*dx,y+.13*dx*dx+(.22*dx if dx>0 else 0),z+dz)
        if mood in('shut','smile'):
            c=.75 if mood=='smile' else -.4
            for u,v in((-1,0),(0,1)): P(capsule(ex(u*1.0,0),ex(v*1.0 if v else 0,c),.22),'black') if u else P(capsule(ex(0,c),ex(1.15,0),.22),'black')
        else:
            o=1.35 if mood=='wow' else 1.0; P(ellipsoid(ex(.05,-.05),(1.0,.26,.5*o)),'tee'); P(ellipsoid((x-s*.02,y-.2,z+.02),(.66,.2,.62*o)),iris); P(sphere((x-.22,y-.4,z+.26),.16),'tee',2)
            P(capsule(ex(-1.0,.42*o),ex(.1,.78*o-lid),.2),'black'); P(capsule(ex(.1,.78*o-lid),ex(1.35 if lash else 1.1,.32*o),.24),'black')
        d=dict(sad=.5,wow=.1).get(mood,-.1); P(capsule(ex(-1.0,1.75+up+d+by),ex(.3,2.05+up+by),.26),brow); P(capsule(ex(.3,2.05+up+by),ex(1.6,1.6+up-d*.4+by-droop),.22),brow)
    if glasses:
        for s in(-1,1): P(cut(ellipsoid((s*2.35,-6.0,-.6),(2.0,.42,1.75)),ellipsoid((s*2.35,-6.0,-.6),(1.68,9,1.42))),'brass',1); P(capsule((s*4.2,-5.4,-.3),(s*5.0,.4,0),.2),'brass')
        P(capsule((-.5,-6.35,-.2),(.5,-6.35,-.2),.2),'brass',1)
    P(blend(.5,capsule((0,-5.9,-.3),(0,-6.9,-2.2),.42,.62),ellipsoid((0,-6.3,-2.5),(.95,.6,.45))),skin,1)
    m=-4.55
    if mood=='talk': P(ellipsoid((0,-5.35,m),(.95,.55,.6)),'black'); P(ellipsoid((0,-5.5,m+.55),(1.0,.4,.24)),lip); P(ellipsoid((0,-5.5,m-.62),(.8,.45,.26)),lip,1)
    elif mood=='wow': P(ellipsoid((0,-5.35,m),(.6,.55,.62)),'black'); P(ellipsoid((0,-5.35,m-.62),(.6,.45,.22)),lip,1)
    else:
        k,w=(.95,1.95) if mood=='smile' else (-.18,1.35) if mood=='sad' else (.16,1.4)
        P(capsule((-w,-5.0,m+k),(-w*.45,-5.65,m+k*.12),.22),'burg'); P(capsule((-w*.45,-5.65,m+k*.12),(w*.45,-5.65,m+k*.12),.22),'burg'); P(capsule((w*.45,-5.65,m+k*.12),(w,-5.0,m+k),.22),'burg'); P(ellipsoid((0,-5.65,m-.42),(.8,.42,.27)),lip,1)
    return p
def clerk_head(parts,b,mood,top_='shirt',hat_=None):
    """店員だけ: 歩く絵と同じ短いくせ毛のボブを顔の大きさに合わせて細かく作り直し、シャツの襟とTシャツの首を足す"""
    r=np.random.RandomState(7); C=[ellipsoid((0,1.2,2.2),(5.4,5.9,5.3))]; n=44
    for i in range(n):
        dz=1-2*(i+.5)/n; q=np.sqrt(1-dz*dz); a=i*2.39996+r.uniform(-.25,.25); dx,dy=np.cos(a)*q,np.sin(a)*q; x,y,z=dx*5.6,1.3+dy*5.9,2.5+dz*5.6; rr=r.uniform(1.8,2.6)
        if z<-3.1 or (dy<-.2 and z<4.6-2.2*abs(dx)**2) or (dy<0 and z<0): continue
        C.append(sphere((x,y,z),rr))
    for x,z,q in((-3.7,3.9,1.5),(-1.8,4.3,1.6),(.3,4.6,1.7),(2.4,5.2,1.5),(4.1,4.4,1.5),(-5.0,2.0,1.4),(5.1,2.0,1.4)): C.append(sphere((x,-4.9+.08*x*x,z),q))
    for s in(-1,1): C+=[sphere((s*5.4,-.2,-.6),1.6),sphere((s*5.5,.9,-1.5),1.4)]
    C+=[sphere(c[:3],c[3]) for c in((-2.2,-.6,8.0,1.7),(2.9,.6,7.6,1.6),(-6.3,1.6,3.4,1.6),(6.4,2.4,1.6,1.6))]
    hair=cut(blend(.7,*C),ellipsoid((.5,-7.4,-1.6),(4.7,5.0,5.6)))
    N=lambda f,m,*l:(put(f,b.neck,b.Rc),m,*l); col=[]
    for s in(-1,1): col.append(put(box((0,0,0),(2.9,.55,1.5),.4),b.neck+b.Rc@V(s*3.3,-3.7,-2.6),b.Rc@rot(2,s*30)@rot(0,-40)@rot(1,s*30)))
    band=cut(cylinder((0,.5,-1.7),4.3,1.6,rd=.5),cylinder((0,.5,-1.7),3.2,4),box((0,-6,-1.7),(1.7,4,4)))
    parts=[(q[0],'c_in',1) if q[1]=='c_in' else q for q in parts if hat_ or q[1]!='hairK']+([] if hat_ else [(put(hair,b.head,b.Rn),'hairK')]);   # 帽子のときは、体の絵と同じ帽子とえり足をそのまま使う
    ring=N(cut(cylinder((0,-.4,-3.6),3.4,.7,rd=.3),cylinder((0,-.4,-3.6),2.5,3)),'c_in',2)
    if top_ in('shirt','coat'): parts+=[N(band,'c_top'),(union(*col),'c_top'),ring]
    if top_=='tee': parts+=[ring]
    if top_=='parka': parts+=[N(cut(cylinder((0,-.2,-3.2),4.0,1.3,rd=.5),cylinder((0,-.2,-3.2),2.7,3)),'c_top',1)]+[N(capsule((s*1.3,-4.4,-3.6),(s*1.6,-5.2,-9),.3),'tee') for s in(-1,1)]
    return parts
CLERK=dict(lids=dict(calm=.2,sad=.2,talk=.12,wow=-.05),ups=dict(calm=-.05,smile=.3,shut=-.15,wow=.5,sad=.15,talk=.2))
LOOK=dict(clerk=dict(yaw=24,skin='skinA',brow='hairK',lip='rust',lid=.2,droop=.45,by=.08,**CLERK),mio=dict(yaw=26,skin='skinA',brow='hairB',lip='neon'),saeko=dict(yaw=30,skin='skinB',brow='hairS',lip='burg',lid=.3,by=.2),kuga=dict(yaw=22,skin='skinC',brow='hairK',lip='skinC',lid=.35,lash=False,by=-.25))
def portrait(who,mood='calm',size=(96,104),scale=4.3,top_='shirt',hat_=None):
    hp='neck' if who=='kuga2' else 'on'; who=who[:4] if who=='kuga2' else who; L=dict(LOOK[who]); yaw=L.pop('yaw'); pose=dict(hp=hp,front=3.5,nod=dict(shut=-6,sad=-8,wow=3).get(mood,0),cock=dict(clerk=2,mio=-6,saeko=4,kuga=0)[who]); fn=WHO[who]; parts,_=fn(pose,**(dict(top_=top_,head_=hat_ or 'curls') if who=='clerk' else {})); b=KEEP['b']
    if who=='clerk': parts=clerk_head(parts,b,mood,top_,hat_)
    z=b.head[2]; parts=parts+features(b,mood=mood,**L); parts=[q for q in parts]
    return bake_index(parts,size,(size[0]*.5,size[1]*.47+z*scale*np.cos(np.radians(3))),yaw=yaw,pitch=3,scale=scale,ss=3,key=(-.55,-.7,.55),rim=(.95,.35,.2),toon=(.12,.42,.78))
