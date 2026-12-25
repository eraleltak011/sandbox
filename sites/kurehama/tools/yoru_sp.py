import cv2,numpy as np
A=cv2.imread('raw/hero.png');Y=cv2.imread('raw/heroy.png');S=cv2.imread('raw/herosp.png')
g=lambda x:cv2.cvtColor(x,cv2.COLOR_BGR2GRAY)
s=cv2.SIFT_create(8000,contrastThreshold=.01);ka,da=s.detectAndCompute(g(A),None);ks,ds=s.detectAndCompute(g(S),None)
m=[a for a,b in cv2.BFMatcher().knnMatch(da,ds,k=2) if a.distance<.75*b.distance]
P=np.float32([ka[i.queryIdx].pt for i in m]);Q=np.float32([ks[i.trainIdx].pt for i in m])
M,inl=cv2.estimateAffinePartial2D(P,Q,ransacReprojThreshold=6);print(len(m),inl.sum(),M)
w=lambda x,b:cv2.warpAffine(x,M,(1024,1536),flags=cv2.INTER_CUBIC,borderMode=b)
aw,yw=w(A,cv2.BORDER_REPLICATE),w(Y,cv2.BORDER_REPLICATE)
f=cv2.DISOpticalFlow_create(2);f.setFinestScale(0);fl=f.calc(g(S),g(aw),None);fl=cv2.GaussianBlur(fl,(0,0),4)
xx,yy=np.meshgrid(np.arange(1024,dtype=np.float32),np.arange(1536,dtype=np.float32))
yr=cv2.remap(yw,xx+fl[...,0],yy+fl[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
np.savez('/tmp/sp.npz',yr=yr,M=M)
cv2.imwrite('/tmp/a.jpg',np.hstack([cv2.resize(x,(480,720)) for x in (S,aw,yr)]))
S=S.astype(np.float32)/255;yr=np.clip(yr.astype(np.float32)/255,0,1);Yf=Y.astype(np.float32)/255
H,W=1536,1024
# 空: 夜の横長の左がわの色を縦になめらかに
hz=1128; col=Yf[:,60:700].copy()
inv=lambda y:(y-M[1,2])/M[1,1]
ys=np.arange(H);src=inv(ys)
prof=np.stack([np.median(Yf[:,150:460,c],axis=1) for c in range(3)],1);prof=cv2.GaussianBlur(prof,(1,0),0,sigmaY=14) if False else np.stack([np.convolve(np.pad(prof[:,c],25,'edge'),np.ones(51)/51,'valid') for c in range(3)],1)
top=prof[150]
sky=np.stack([np.interp(src,np.arange(1024),prof[:,c]) for c in range(3)],1)
t=np.clip((src-150)/1.0,None,0)/-700. # 上ほど暗く
sky=np.where((src<150)[:,None],top*(1-.45*np.clip(-(src-150)/700,0,1))[:,None],sky)
sky=np.repeat(sky[:,None],W,1).astype(np.float32)
g3=cv2.cvtColor(S,cv2.COLOR_BGR2GRAY);det=lambda s:np.clip((g3+.02)/(cv2.GaussianBlur(g3,(0,0),s)+.02),.7,1.4)[...,None]
# 空の範囲: 建物の外で明るい所
hsv=cv2.cvtColor(S,cv2.COLOR_BGR2HSV);m=((g3>.52)&(np.arange(H)[:,None]<hz)).astype(np.uint8)
seed=np.zeros((H+2,W+2),np.uint8);im=(S*255).astype(np.uint8).copy()
cv2.floodFill(im,seed,(300,400),(0,0,0),(5,5,5),(5,5,5),4|cv2.FLOODFILL_MASK_ONLY|(1<<8));fm=seed[1:-1,1:-1];
fm=cv2.morphologyEx(fm,cv2.MORPH_CLOSE,np.ones((3,3)));sm=cv2.GaussianBlur(fm.astype(np.float32),(0,0),1.1)[...,None]
# 地の部分: 元の写真を青く暗く
amb=S**1.1*np.float32([.44,.31,.28])
yy2,xx2=np.mgrid[0:H,0:W].astype(np.float32)
v=np.clip((yy2-775)/40,0,1)*np.clip((1290-yy2)/70,0,1)
v=v[...,None]
night=yr*(1+(det(2.2)-1)*.6)
# 街灯のあかりが道へおちる
lamp=np.exp(-(((xx2-700)/330)**2+((yy2-1240)/110)**2))[...,None]
amb=amb+S*lamp*np.float32([.05,.22,.42])*np.clip((yy2-1180)/60,0,1)[...,None]
# 上の階: 元から灯っている窓は残す
warm=((S[...,2]-S[...,0])>.35)&(g3>.45)&(xx2>560)&(yy2>640)&(yy2<1080)&(fm==0)
wm=cv2.GaussianBlur(warm.astype(np.float32),(0,0),1.2)[...,None]
amb=amb*(1-wm)+S*np.float32([.55,.8,.95])*wm
for x0,y0,x1,y1 in [(986,686,1024,714),(944,756,996,786)]:
    b=np.zeros((H,W),np.float32);b[y0:y1,x0:x1]=1;b=cv2.GaussianBlur(b,(0,0),1.3)[...,None];d2=np.clip(S/.32,.35,1.25)
    amb=amb*(1-b)+d2*np.float32([.20,.47,.74])*b
amb[:44]*=.3
land=amb*(1-v)+night*v
sea=((yy2>=hz-2)&(yy2<1300)&(xx2<420)&(g3>.42)&(S[...,0]>.45)).astype(np.float32);sea=cv2.GaussianBlur(sea,(0,0),1.2)[...,None]
seac=np.repeat(np.interp(src,np.arange(1024),np.pad(prof[:,0],0))[:,None],W,1)
sc=np.median(Yf[790:850,40:330].reshape(-1,3),0);land=land*(1-sea)+sc*np.clip(.55+S/ S[1150:1200,20:200].mean((0,1))*.45,.7,1.6)*sea
out=land*(1-sm)+sky*1.18*(1+(det(3)-1)*.3)*sm
# 星
for x,y,a in [(170,330,.55),(520,210,.4),(700,470,.5),(330,620,.35),(860,140,.4),(90,560,.3)]:
    out+=(a*np.exp(-((xx2-x)**2+(yy2-y)**2)/1.6))[...,None]
r=cv2.GaussianBlur(np.random.default_rng(4).normal(0,1,(H,W)).astype(np.float32),(0,0),.8);out=np.clip(out+(r*.012)[...,None],0,1)
cv2.imwrite('raw/herospy.png',(out*255).round().astype(np.uint8))
cv2.imwrite('/tmp/a.jpg',np.hstack([cv2.resize(x,(640,960)) for x in ((S*255).astype(np.uint8),(out*255).astype(np.uint8))]))
