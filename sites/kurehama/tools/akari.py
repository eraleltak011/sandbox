# 夜の写真から「まだ窓が灯っていない夜」を作る。夕方から灯っている窓と街灯は残す
import cv2,numpy as np
for a,y,o,box,L in (('hero','heroy','herok',(740,60,1440,720),(868,430,970,505)),('herosp','herospy','herospk',(560,640,1024,1110),(630,880,720,945))):
    A,Y=[cv2.imread(f'raw/{n}.png').astype(np.float32)/255 for n in (a,y)]
    w=lambda x,t:((x[...,2]-x[...,0]>t)&(x[...,2]>.38)).astype(np.uint8)
    on=w(Y,.16);was=((A[...,2]-A[...,0]>.42)&(A[...,2]>.62)).astype(np.uint8)
    B=np.zeros_like(on);B[box[1]:box[3],box[0]:box[2]]=1;on&=B;was&=B
    on=cv2.morphologyEx(on,cv2.MORPH_CLOSE,np.ones((7,7)));on=cv2.dilate(on,np.ones((5,5)))
    on[L[1]:L[3],L[0]:L[2]]=0;on[500:,872:902]*=(a!="hero");n,lab,st,_=cv2.connectedComponentsWithStats(on);keep=np.zeros_like(on)
    for i in range(1,n):
        m=lab==i
        if was[m].mean()>.22 or st[i,4]<40: keep[m]=1
    of=((on==1)&(keep==0)).astype(np.uint8);near=cv2.dilate(of,np.ones((19,19)));of=((of==1)|((near==1)&(keep==0)&(Y[...,2]-Y[...,0]>.13)&(B==1))).astype(np.uint8);of[L[1]:L[3],L[0]:L[2]]=0;of[480:,872:902]*=(a!="hero");z=(1222,528,1310,590) if a=='hero' else (925,975,1000,1015);of[z[1]:z[3],z[0]:z[2]]=0;off=cv2.GaussianBlur(of.astype(np.float32),(0,0),1.4)[...,None]
    g=cv2.cvtColor(Y,cv2.COLOR_BGR2GRAY)[...,None];K=Y*(1-off)+(g*.10+.022)*np.float32([1.5,1.15,1.0])*off
    cv2.imwrite(f'raw/{o}.png',(np.clip(K,0,1)*255).round().astype(np.uint8));print(o,n)
