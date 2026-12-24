"""会話用の顔。全身と同じ人の頭を大きく作り直す。1単位=体の1ドット、scale 倍で焼く。"""
from people import *
def features(b,skin,brow,lip,mood='calm',lid=0,lash=True,iris='eye',glasses=False,by=0):
    """目・眉・鼻・口。mood: calm smile shut wow sad talk"""
    p=[]; P=lambda f,m,*l:p.append((put(f,b.head,b.Rn),m,*l)); up=dict(calm=0,smile=.25,shut=0,wow=.8,sad=.1,talk=.2)[mood]
    for s in(-1,1):
        x=s*2.15; y=-5.8; z=-.55; ex=lambda dx,dz:(x+s*dx,y+.13*dx*dx+(.22*dx if dx>0 else 0),z+dz)
        if mood in('shut','smile'):
            c=.75 if mood=='smile' else -.4
            for u,v in((-1,0),(0,1)): P(capsule(ex(u*1.0,0),ex(v*1.0 if v else 0,c),.22),'black') if u else P(capsule(ex(0,c),ex(1.15,0),.22),'black')
        else:
            o=1.35 if mood=='wow' else 1.0; P(ellipsoid(ex(.05,-.05),(1.0,.26,.5*o)),'tee'); P(ellipsoid((x-s*.02,y-.2,z+.02),(.66,.2,.62*o)),iris); P(sphere((x-.22,y-.4,z+.26),.16),'tee',2)
            P(capsule(ex(-1.0,.42*o),ex(.1,.78*o-lid),.2),'black'); P(capsule(ex(.1,.78*o-lid),ex(1.35 if lash else 1.1,.32*o),.24),'black')
        d=dict(sad=.5,wow=.1).get(mood,-.1); P(capsule(ex(-1.0,1.75+up+d+by),ex(.3,2.05+up+by),.26),brow); P(capsule(ex(.3,2.05+up+by),ex(1.6,1.6+up-d*.4+by),.22),brow)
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
LOOK=dict(clerk=dict(yaw=24,skin='skinA',brow='hairK',lip='rust',lid=.12,glasses=True),mio=dict(yaw=26,skin='skinA',brow='hairB',lip='neon'),saeko=dict(yaw=30,skin='skinB',brow='hairS',lip='burg',lid=.3,by=.2),kuga=dict(yaw=22,skin='skinC',brow='hairK',lip='skinC',lid=.35,lash=False,by=-.25))
def portrait(who,mood='calm',size=(96,104),scale=4.3):
    hp='neck' if who=='kuga2' else 'on'; who=who[:4] if who=='kuga2' else who; L=dict(LOOK[who]); yaw=L.pop('yaw'); pose=dict(hp=hp,front=3.5,nod=dict(shut=-6,sad=-8,wow=3).get(mood,0),cock=dict(clerk=2,mio=-6,saeko=4,kuga=0)[who]); fn=WHO[who]; parts,_=fn(pose); b=KEEP['b']
    z=b.head[2]; parts=parts+features(b,mood=mood,**L); parts=[q for q in parts]
    return bake_index(parts,size,(size[0]*.5,size[1]*.47+z*scale*np.cos(np.radians(3))),yaw=yaw,pitch=3,scale=scale,ss=3,key=(-.55,-.7,.55),rim=(.95,.35,.2),toon=(.12,.42,.78))
