"""python build.py : 立体の定義から ../assets の絵をぜんぶ焼き直す。通信・GPU・画像生成なし。"""
import json,os,time
from multiprocessing import Pool
import worker as w, props as p
from sdfsprite import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); PITCH=30
CW,CH,CO=72,68,(26,56)                              # 作業員の1コマと足もとの位置
CLIPS=[('walk',8),('idle',4),('hit',6)]
P=dict(house=(p.house,30,24),frame=(p.frame,30,24),crane=(p.crane,30,11),tree=(p.tree,0,5),lamp=(p.lamp,0,4),crate=(p.crate,30,11),barrel=(p.barrel,20,10),cone=(p.cone_,20,8),table=(p.table,-28,13),mixer=(p.mixer,30,13),fence=(p.fence,0,0),bricks=(p.bricks,-28,10),planks=(p.planks,25,14))
def man(a):
    clip,i,n,d=a; q=w.worker(i/n) if clip=='walk' else w.worker(i/n,0) if clip=='idle' else w.worker(0,0,swing=i/(n-1))
    k=dict(size=(CW,CH),origin=CO,yaw=d*45,pitch=PITCH); return bake(q,w.M,soft=('skin',),flat=('eye',),**k)[0],cast_shadow(q,**k)
def prop(n):
    f,yaw,r=P[n]; q=f(); S=(230,200); O=(90,150); k=dict(size=S,origin=O,yaw=yaw,pitch=PITCH); a=bake(q,p.M,**k)[0]; b=cast_shadow(q,**k); o=[]
    for im in(a,b): x0,y0,x1,y1=im.getbbox(); o.append((im.crop((x0,y0,x1,y1)),O[0]-x0,O[1]-y0))
    return n,r,o
if __name__=='__main__':
    t=time.time(); os.makedirs(OUT,exist_ok=True)
    with Pool(6) as pool:
        jobs=[(c,i,n,d) for d in range(8) for c,n in CLIPS for i in range(n)]; F=pool.map(man,jobs,4); R=pool.map(prop,P,1)
    c=sum(n for _,n in CLIPS); sheet([f[0] for f in F],c).save(OUT+'/man.png',optimize=True); sheet([f[1] for f in F],c).save(OUT+'/man_shadow.png',optimize=True)
    # 物は1枚に詰める
    items=[(n,k,*o[k]) for n,r,o in R for k in(0,1)]; items.sort(key=lambda q:-q[2].height); W=512; x=y=h=0; at={}
    for q in items:
        if x+q[2].width>W: x=0; y+=h+1; h=0
        at[q[0],q[1]]=(x,y); x+=q[2].width+1; h=max(h,q[2].height)
    A=Image.new('RGBA',(W,y+h)); meta={}
    for n,k,im,ox,oy in items: A.paste(im,at[n,k]); meta.setdefault(n,{'r':P[n][2]})['shadow' if k else 'img']=[*at[n,k],im.width,im.height,ox,oy]
    A.save(OUT+'/props.png',optimize=True)
    json.dump({'man':{'w':CW,'h':CH,'ox':CO[0],'oy':CO[1],'clips':{c:[sum(n for _,n in CLIPS[:i]),n] for i,(c,n) in enumerate(CLIPS)}},'props':meta},open(OUT+'/sprites.json','w'))
    # 地面: 値ノイズを段階化してディザ。草地の中に土の作業場と道
    GW,GH=560,400; rng=np.random.RandomState(11); B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
    def noise(sx,sy): g=rng.rand(GH//sy+3,GW//sx+3); Y,X=np.mgrid[0:GH,0:GW]; u,v=X/sx,Y/sy; i,j=u.astype(int),v.astype(int); a,b=u-i,v-j; a,b=a*a*(3-2*a),b*b*(3-2*b); return (g[j,i]*(1-a)+g[j,i+1]*a)*(1-b)+(g[j+1,i]*(1-a)+g[j+1,i+1]*a)*b
    Y,X=np.mgrid[0:GH,0:GW]; D=np.tile(B,(GH//4+1,GW//4+1))[:GH,:GW]; n1=noise(46,23)*.6+noise(14,7)*.4; n2=noise(22,11)*.6+noise(8,4)*.4
    G=hexs('3c6c4c','4a7e50','5c9156','72a45e'); S=hexs('9a7650','b08c5e','c4a271','d6b784')
    edge=np.minimum(1-((np.abs(X-285)/205)**4+(np.abs(Y-215)/118)**4),9); edge=np.maximum(edge,np.where(Y>300,(26-np.abs(X-285+14*np.sin(Y/30)))/26,-9)); soil=edge+(n2-.5)*1.1+D*.3>0
    q=lambda C,n,k:C[np.clip((n*k+D*.8).astype(int),0,len(C)-1)]; img=np.where(soil[...,None],q(S,n1,4.4),q(G,n2,4.6))
    rim=soil&~np.roll(soil,1,0); img[rim]=hexs('7c5c42')[0]
    for _ in range(420):                                 # 草の葉と小石
        x,y=rng.randint(3,GW-3),rng.randint(4,GH-2)
        if soil[y-2:y+1,x-1:x+2].all(): img[y,x]=hexs('8a6a4a')[0]; img[y-1,x]=hexs('ead2a0')[0]
        elif not soil[y-3:y+1,x-1:x+2].any(): img[y-2:y+1,x]=hexs('8cbc68')[0]; img[y-1,x+1]=hexs('30583f')[0]
    Image.fromarray(img.astype('u1')).quantize(32,dither=0).save(OUT+'/ground.png',optimize=True)
    print(len(F),'コマ',len(P),'物',round(time.time()-t,1),'秒',{f:os.path.getsize(OUT+'/'+f)//1024 for f in os.listdir(OUT)})
