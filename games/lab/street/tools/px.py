"""試作通りと同じ描き方の道具。昼 D、夜 N、灯り G の3枚に同時に描く。"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); UNI='/usr/share/fonts/opentype/unifont/unifont_jp.otf'; IPA='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
hx=lambda h: np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
class Px:
    def __init__(s,W,H=378,seed=9):
        s.W,s.H=W,H; s.D,s.N,s.G=(np.zeros((H,W,4)) for _ in range(3)); s.G[...,3]=255
        s.YY,s.XX=np.mgrid[:H,:W]; s.noise=np.random.RandomState(seed).rand(H,W)
    def box(s,x,y,w,h): return (s.XX>=x)&(s.XX<x+w)&(s.YY>=y)&(s.YY<y+h)
    def ell(s,cx,cy,rx,ry): return ((s.XX-cx)/rx)**2+((s.YY-cy)/ry)**2<=1
    def poly(s,p): i=Image.new('L',(s.W,s.H)); ImageDraw.Draw(i).polygon([(round(x),round(y)) for x,y in p],fill=1); return np.array(i)>0
    def line(s,p,w=1): i=Image.new('L',(s.W,s.H)); ImageDraw.Draw(i).line([(round(x),round(y)) for x,y in p],fill=1,width=w); return np.array(i)>0
    @staticmethod
    def grow(m): r=m.copy(); r[1:]|=m[:-1]; r[:-1]|=m[1:]; r[:,1:]|=m[:,:-1]; r[:,:-1]|=m[:,1:]; return r
    def put(s,m,col,amp=5,night=(.36,.39,.5)):
        c=np.broadcast_to(np.asarray(col,float),(s.H,s.W,3)); c=np.clip(np.round((c+((s.noise-.5)*2*amp)[...,None])/4)*4,0,255)
        s.D[m,:3]=c[m]; s.D[m,3]=255; s.N[m,:3]=(c*np.array(night))[m]; s.N[m,3]=255; s.G[m,:3]=0
    def light(s,m,col,k=1.):
        c=np.broadcast_to(np.asarray(col,float),(s.H,s.W,3))*(k[...,None] if isinstance(k,np.ndarray) else k); s.G[m,:3]=np.clip(s.G[m,:3]+c[m],0,255)
    def warm(s,m,k,col=(.72,.50,.24),n=8): s.light(m,s.D[...,:3]*np.array(col),np.clip(np.floor(np.clip(k,0,1)*n+s.noise*.4)/n,0,1))
    def shade(s,m,k): s.D[m,:3]*=k; s.N[m,:3]*=k; s.G[m,:3]*=k
    def rim(s,m,col=(44,36,38)): s.put(s.grow(m)&~m,col,2)
    def near(s,cx,cy,r): return np.exp(-np.hypot(s.XX-cx,s.YY-cy)/r)
    def text(s,t,x,y,col,glow=None,bold=False,font=UNI,size=16,step=None,thr=110):
        f=ImageFont.truetype(font,size); step=step or size
        for n,ch in enumerate(t):
            if font==UNI: i=Image.new('1',(size,size)); ImageDraw.Draw(i).text((0,0),ch,font=f,fill=1); q=np.array(i)
            else: i=Image.new('L',(size+2,size+4)); ImageDraw.Draw(i).text((0,0),ch,font=f,fill=255); q=np.array(i)>thr
            a=np.zeros((s.H,s.W),bool); X=x+n*step; a[y:y+q.shape[0],X:X+q.shape[1]]=q
            if bold: a[:,1:]|=a[:,:-1].copy()
            s.put(a,col,0)
            if glow is not None: s.light(a,glow)
    def paste(s,src,sx0,sx1,dx,y0=0,y1=None,mask=None):
        """src=(D,N,G) の横の範囲を写す"""
        y1=y1 or s.H; w=sx1-sx0; d0=max(0,-dx); w=min(w,s.W-dx)
        a=src[0][y0:y1,sx0+d0:sx0+w,3]>127
        if mask is not None: a&=mask[y0:y1,sx0+d0:sx0+w]
        for A,B in zip((s.D,s.N,s.G),src): A[y0:y1,dx+d0:dx+w][a]=B[y0:y1,sx0+d0:sx0+w][a]
    def sprite(s,a,x,y,k=1.,night=(.36,.40,.52)):
        h,w=a.shape[:2]; m=np.zeros((s.H,s.W),bool); q=np.zeros((s.H,s.W,3)); x0,x1=max(x,0),min(x+w,s.W); a=a[:,x0-x:x1-x]
        m[y:y+h,x0:x1]=a[...,3]>127; q[y:y+h,x0:x1]=a[...,:3]; c=np.clip(q*k,0,255); s.D[m,:3]=c[m]; s.D[m,3]=255; s.N[m,:3]=(c*np.array(night))[m]; s.N[m,3]=255; s.G[m,:3]=0; return m
    def spill(s,cx,top,bottom,wide,col,steps=7,hold=None):
        g=(s.YY>=top)&(s.YY<bottom)&(s.D[...,3]>0)
        if hold is not None: g&=~hold
        k=np.clip(1-np.abs(s.XX-cx)/np.maximum(wide+(s.YY-top)*.9,1),0,1)*np.clip(1-(s.YY-top)/(bottom-top),0,1); k=np.floor(k*steps+s.noise*.6)/steps
        s.G[g,:3]=np.maximum(s.G[g,:3],(k[...,None]*np.asarray(col,float))[g])
    def save(s,o,pre=''):
        for n,A in zip(('day','night','glow'),(s.D,s.N,s.G)): Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save(f'{o}/{pre}{n}.webp',lossless=True,quality=80,method=4)
def load3(d): return [np.array(Image.open(f'{d}/{n}.webp').convert('RGBA')).astype(float) for n in ('day','night','glow')]
def part(p): return np.array(Image.open(p).convert('RGBA')).astype(float)
