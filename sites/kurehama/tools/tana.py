# 鍵掛けの写真から: 表紙の左右2枚と、鍵棚の升に置く1本ずつ（まわりの板へなじませる）。python3 -I tools/tana.py 写真のフォルダ
import sys,numpy as np
from PIL import Image
D=sys.argv[1];im=Image.open(f'{D}/tana.png').convert('RGB')
for n,x in (('tana-l',0),('tana-r',768)): im.crop((x,40,x+768,950)).save(f'public/img/{n}.webp',quality=86,method=6)
# 升の絵。鍵の左右は、横に流れる木目を作ってうめ、写真のふちの明るさからなだらかにつなぐ
import cv2
X=[108,307,497,682,863,1041,1227,1414];W,H=860,1100;A=np.asarray(im).astype(np.float32);R=np.random.default_rng(6)
n=cv2.GaussianBlur(R.normal(size=(H,W)).astype('f4'),(0,0),sigmaX=36,sigmaY=.9)+1.3*cv2.GaussianBlur(R.normal(size=(H,W)).astype('f4'),(0,0),sigmaX=90,sigmaY=4)
g=(1+.34*n/n.std()).clip(.35,2)[...,None];B=np.array((27,16,12),'f4')
def dasu(a,nm): Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((430,550),3).save(f'public/img/{nm}.webp',quality=84,method=6)
for no,c in zip(['201','208','212','301','704','802','906','1201'],X):
    x0,x1=max(0,c-92),min(1536,c+112);a=A[45:965,x0:x1];h,w=a.shape[:2];k=W//2-(c-x0);y=22
    f=lambda q: cv2.GaussianBlur(np.repeat(np.pad(q.mean(1),((y,H-h-y),(0,0)),'edge')[:,None],9,1),(0,0),40)[:,:1]
    l,r=f(a[:,:14]),f(a[:,-14:]);xs=np.arange(W);tl=np.exp(-np.maximum(0,k-xs)/90)[None,:,None];tr=np.exp(-np.maximum(0,xs-k-w)/90)[None,:,None]
    lo=np.where(xs[None,:,None]<W/2,l*tl+B*(1-tl),r*tr+B*(1-tr));up=np.clip((H-np.arange(H))/200,.55,1)[:,None,None];o=lo*g*up
    e=np.clip(np.minimum(np.arange(w),np.arange(w)[::-1])/24,0,1);v=np.clip(np.minimum(np.arange(h)+6,np.arange(h)[::-1])/40,0,1);m=np.outer(v,e)[...,None]
    o[y:y+h,k:k+w]=o[y:y+h,k:k+w]*(1-m)+a*m;dasu(o,f'masu-{no}')
dasu(B*.85*g*np.ones((H,W,3),'f4'),'masu')
