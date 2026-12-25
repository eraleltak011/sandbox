"""通りを細かく描き込むための下ごしらえ(色の表、段の足し引き)。下絵は street.py の draw()"""
import os; import json; import numpy as np; from PIL import Image, ImageDraw
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','')
P=json.load(open(G+'palette.json')); N=P['names']; hx=lambda h:np.array([int(h[i:i+2],16) for i in(0,2,4)])/255
base=np.array([[0,0,0]]+[hx(h) for h in P['base'][1:]])
def lut(dark='0c1822',light='ffe9c8',mix=.1,sat=.9,gain=1):
    D,L=hx(dark),hx(light); keep={'skinA','skinB','skinC','eye','tee','neon','lamp','vu'}; out=np.zeros((256,3))
    for i in range(1,len(base)):
        c=base[i]; y=c@[.3,.59,.11]; m=mix*(.45 if N[(i-1)//5] in keep else 1); s=y+(c-y)*sat; t=D*(.35+y*1.3)+L*y*y*1.2 if y<.5 else D*.1+L*(.2+y*.8); out[i]=np.clip((s*(1-m)+t*m)*gain,0,1)
    return (out*255).astype(np.uint8)
LUT=lut()
idx=lambda n,l:1+N.index(n)*5+l
mat=lambda a:np.where(a>0,(a-1)//5,-1); lev=lambda a:np.where(a>0,(a-1)%5,0)
def shift(a,n): return np.where(a>0,a-lev(a)+np.clip(lev(a)+n,0,4),0)
WEAR=dict(c_top='must',c_in='tee',c_in2='tee',c_bot='denim',c_shoe='tee',c_hat='brick')
def hero(n=56,wear=WEAR,fit=('body','b_wide','s_sneaker','t_shirt','h_curls')):   # 着せた1コマ。服の絵(w_*.png)を、近い順(緑)に重ねる
    out=np.zeros((104,72),int); z=out.copy()
    for f in fit:
        a=np.array(Image.open(G+'w_'+f+'.png')).astype(int)[(n>>3)*104:(n>>3)*104+104,(n%8)*72:(n%8)*72+72]; k=(a[...,0]>0)&(a[...,1]>z); out[k]=a[k][:,0]; z[k]=a[k][:,1]
    r=out.copy()
    for a,b in wear.items(): k=mat(out)==N.index(a); r[k]=out[k]+(N.index(b)-N.index(a))*5
    return r
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
def bay(h,w): return np.tile(BAY,(h//4+1,w//4+1))[:h,:w]
def put(f,s,x,y):
    H,W=f.shape; h,w=s.shape; x0,y0=max(0,x),max(0,y); x1,y1=min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    q=s[y0-y:y1-y,x0-x:x1-x]; r=f[y0:y1,x0:x1]; r[q>0]=q[q>0]
def show(a,f,z=3,l=None): Image.fromarray((LUT if l is None else l)[a]).resize((a.shape[1]*z,a.shape[0]*z),0).save(f)

_under=None
def ld(n):   # 'street' は描き込む前の下絵
    global _under
    if n!='street': return np.array(Image.open(G+n+'.png').convert('L')).astype(int)
    if _under is None: import street; _under=np.asarray(street.draw()[2]).astype(int)
    return _under.copy()
