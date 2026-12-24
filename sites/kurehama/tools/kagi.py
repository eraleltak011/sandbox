# 白地の鍵の絵から、1本ずつ切り抜く。外につながる白と、輪の中の白だけを透かす
import sys,cv2,numpy as np
from PIL import Image
D=sys.argv[1];a=np.hstack([cv2.imread(f'{D}/key1.png')[:,:,:3],cv2.imread(f'{D}/key2.png')[:,:,:3]])
w=(a.min(2)>=246).astype('uint8');n,lab,st,_=cv2.connectedComponentsWithStats(w,connectivity=4)
bg=np.zeros(w.shape,bool)
for i in range(1,n):
    x,y,W,H,s=st[i]
    if x==0 or y==0 or (s>40 and y+H<515): bg|=lab==i
m=(~bg).astype('uint8')*255
k,l2,s2,_=cv2.connectedComponentsWithStats(m)
ks=sorted([i for i in range(1,k) if s2[i][4]>20000],key=lambda i:s2[i][0]);print(len(ks))
for name,i in zip(['shinchu','momo','mizu','kohaku','toumei'],ks):
    x,y,W,H,_=s2[i];q=np.where(l2==i,255,0).astype('uint8');q=cv2.erode(q,np.ones((3,3)));q=cv2.GaussianBlur(q,(0,0),.8)
    im=np.dstack([a[:,:,::-1],q])[y:y+H,x:x+W];o=Image.fromarray(im);o=o.resize((round(W*640/H),640),Image.LANCZOS);o.save(f'public/img/kagi-{name}.webp',quality=86,method=6);print(name,o.size)
