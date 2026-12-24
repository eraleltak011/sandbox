# 描き直した3枚（WAX、国道808、CURB SEASON）を、画像生成を使わずに作る
import numpy as np, glob, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from fontTools.ttLib import TTFont
N='/home/user/fonts/node_modules/@fontsource/';T='/home/user/ttf/'
def ttf(src,out):
    F=TTFont(src);F.flavor=None;F.save(T+out);return T+out
num=ttf(N+'barlow-condensed/files/barlow-condensed-latin-700-normal.woff2','bar.ttf')
def jp(pkg,w,text,out):
    from fontTools.merge import Merger
    from fontTools.subset import Subsetter,Options
    left={ord(c) for c in text};ps=[]
    for f in sorted(glob.glob(N+f'{pkg}/files/*-{w}-normal.woff2')):
        F=TTFont(f);cm=set(F.getBestCmap())&left
        if not cm: continue
        o=Options();o.layout_features=[];s=Subsetter(o);s.populate(unicodes=cm);s.subset(F);F.flavor=None
        for t in('vhea','vmtx','VORG'):
            if t in F: del F[t]
        p=T+f'p{len(ps)}.ttf';F.save(p);ps.append(p);left-=cm
    M=Merger().merge(ps) if len(ps)>1 else TTFont(ps[0]);M.save(T+out);return T+out
O='/mnt/project-files/record-shop-site/絵_元/';S=1092;rng=np.random.default_rng(5)
def noise(s,seed):
    r=np.random.default_rng(seed);k=r.normal(size=(S//s+3,S//s+3)).astype('f');a=np.array(Image.fromarray(k).resize((S+3*s,S+3*s),Image.BICUBIC))[:S,:S];return (a-a.mean())/a.std()
def worn(im,amt=1):   # 紙の端のすれ
    e=np.ones((S,S),'f');d=np.minimum.reduce([np.arange(S)[None,:].repeat(S,0),np.arange(S)[:,None].repeat(S,1),S-1-np.arange(S)[None,:].repeat(S,0),S-1-np.arange(S)[:,None].repeat(S,1)])
    w=np.clip(1-d/(5+4*np.abs(noise(18,3))),0,1)*amt*.55;a=np.array(im).astype('f');a=a*(1-w[...,None])+np.array([226,218,202])*w[...,None];a+=noise(1,9)[...,None]*3.2;return Image.fromarray(np.clip(a,0,255).astype('uint8'))
# ---- WAX: 濃い紺の紙に、縁石の蝋でこすり出した字
dela=jp('dela-gothic-one',400,'WAXCURBSEONTHLDIGK ','dela.ttf')
yy,xx=np.mgrid[0:S,0:S].astype('f')
def word(t,box):
    f=ImageFont.truetype(dela,500);bx=f.getbbox(t);g=Image.new('L',(bx[2]-bx[0],bx[3]-bx[1]),0);ImageDraw.Draw(g).text((-bx[0],-bx[1]),t,font=f,fill=255)
    M=Image.new('L',(S,S),0);M.paste(g.resize((box[2]-box[0],box[3]-box[1]),Image.LANCZOS),box[:2]);return np.array(M.filter(ImageFilter.GaussianBlur(1.6))).astype('f')/255
L=word('WAX',(128,330,964,690));edge=np.clip(L-np.roll(L,(5,5),(0,1)),0,1)
ang=(xx*.42+yy);r2=np.random.default_rng(12);lines=np.interp(ang%1560,np.arange(1560),np.convolve(r2.normal(size=1560),np.ones(7)/7,'same')*2.6)
grain=noise(2,50)*.8+noise(4,51)*.75+noise(11,52)*.35
wob=noise(120,53)*34;inside=np.minimum.reduce([xx-54+wob,1040-xx+wob*.8,yy-236+wob,800-yy-wob*.7])
cover=np.clip(inside/46,-3,1)*.95
v=grain*.62+lines*.55+cover*1.05+L*2.0-1.55+edge*1.2
k=np.clip(v*1.5,0,1)*np.clip(inside/20+1,0,1)
paper=np.array([31,41,66])+noise(1,54)[...,None]*2.4+noise(3,55)[...,None]*1.6
yel=np.array([236,206,104])+noise(5,56)[...,None]*7+L[...,None]*10
out=paper*(1-k[...,None]*.94)+yel*k[...,None]*.94
im=Image.fromarray(np.clip(out,0,255).astype('uint8'));ImageDraw.Draw(im).text((60,1004),'THE LOADING DOCKS',font=ImageFont.truetype(num,36),fill=(236,206,104));worn(im).save(O+'wax.webp',quality=92)
# ---- 国道808: 県道の六角形を、国道のおにぎり形に
im=Image.open('/mnt/project-files/record-shop-site/使わなかった絵/r808.webp').convert('RGB');im.resize((400,400)).save('/home/user/w/r0.jpg')
A=np.array(im).astype('f');x0,x1=292,804
for y in range(222,690):
    l=A[y,x0-14:x0-2].mean(0);r=A[y,x1+2:x1+14].mean(0)
    if y<400: l=r if y>330 else l*0+r
    t=np.linspace(0,1,x1-x0)[:,None];new=l*(1-t)+r*t+noise(1,60)[y,x0:x1,None]*3
    h=abs(y-455)/224;half=int(244-(136*h))+14;m0=max(0,(x1-x0)//2-half);m1=min(x1-x0,(x1-x0)//2+half);A[y,x0+m0:x0+m1]=new[m0:m1]
im=Image.fromarray(np.clip(A,0,255).astype('uint8'))
Z=4;c=(546,int(sys.argv[1]) if len(sys.argv)>1 else 452);R=338
def tri(r,rad):   # 角の丸い逆三角形
    m=Image.new('L',(S*Z//2,S*Z//2),0);d=ImageDraw.Draw(m);z=Z/2
    P=[(c[0]-r*.86,c[1]-r*.60),(c[0]+r*.86,c[1]-r*.60),(c[0],c[1]+r*.80)]
    g=np.array(P).mean(0);Q=[tuple(((np.array(p)-g)*(1-rad*2/r)+g)*z) for p in P];d.polygon(Q,fill=255)
    for i in range(3): d.line([Q[i],Q[(i+1)%3]],fill=255,width=int(rad*2*z))
    for q in Q: d.ellipse([q[0]-rad*z,q[1]-rad*z,q[0]+rad*z,q[1]+rad*z],fill=255)
    return m.resize((S,S),Image.LANCZOS)
sh=tri(R+30,92).filter(ImageFilter.GaussianBlur(16));im=Image.composite(Image.new('RGB',(S,S),(8,10,24)),im,sh.point(lambda v:int(v*.6)))
im=Image.composite(Image.new('RGB',(S,S),(240,238,230)),im,tri(R+18,92));blue=np.array([28,74,158])+noise(40,20)[...,None]*3+noise(2,21)[...,None]*4
im=Image.composite(Image.fromarray(np.clip(blue,0,255).astype('uint8')),im,tri(R,84))
d=ImageDraw.Draw(im);d.text((c[0],c[1]-54),'808',font=ImageFont.truetype(num,216),fill=(243,241,234),anchor='mm');im.save(O+'r808.webp',quality=92)
# ---- CURB SEASON: 緑1色のシルクスクリーン
paper=np.ones((S,S,3))*np.array([238,230,208])+noise(1,30)[...,None]*2.4+noise(60,31)[...,None]*2
Z=2;m=Image.new('L',(S*Z,S*Z),0);d=ImageDraw.Draw(m);z=lambda *a:[v*Z for v in a]
d.rectangle(z(0,846,1092,1092),fill=255);d.rectangle(z(0,860,1092,868),fill=0)
b=Image.new('L',(S*Z,S*Z),0);bd=ImageDraw.Draw(b)
pts=[(112,574),(150,612),(196,642),(250,658),(840,658),(894,642),(940,612),(978,574)]
bd.line(z(*[v for p in pts for v in p]),fill=255,width=44*Z,joint='curve')
for x,y in(pts[0],pts[-1]): bd.ellipse(z(x-22,y-22,x+22,y+22),fill=255)
for x in(318,772):
    bd.polygon(z(x-46,684,x+46,684,x+20,726,x-20,726),fill=255);bd.ellipse(z(x-56,704,x+56,816),fill=255);bd.ellipse(z(x-20,740,x+20,780),fill=0)
b=b.rotate(9,center=(318*Z,760*Z),resample=Image.BICUBIC);b=ImageChops.offset(b,40*Z,30*Z);m=ImageChops.lighter(m,b)
def fit(t,w,y,h):
    f=ImageFont.truetype(dela,400);bx=f.getbbox(t);g=Image.new('L',(bx[2]-bx[0],bx[3]-bx[1]),0);ImageDraw.Draw(g).text((-bx[0],-bx[1]),t,font=f,fill=255);g=g.resize((w*Z,h*Z),Image.LANCZOS);m.paste(255,((S-w)//2*Z,y*Z),g)
fit('CURB',980,60,226);fit('SEASON',980,306,200)
g=Image.new('L',(S*Z,S*Z),0);gd=ImageDraw.Draw(g);gd.text((56*Z,930*Z),'THE LOADING DOCKS',font=ImageFont.truetype(dela,60*Z),fill=255);m=ImageChops.subtract(m,g)
a=np.array(m.resize((S,S),Image.LANCZOS)).astype('f')/255
ink=np.clip(1-.9*(noise(2,40)+.8*noise(9,41)>2.35)-.35*np.clip(noise(150,42)-.9,0,1)*(noise(1,43)>.1),0,1);a*=ink*.96
g=np.array([24,92,66]);out=paper*(1-a[...,None])+g*a[...,None];worn(Image.fromarray(np.clip(out,0,255).astype('uint8'))).save(O+'curb.webp',quality=92)
W=Image.new('RGB',(1500,500))
for i,n in enumerate(('wax','r808','curb')):W.paste(Image.open(O+n+'.webp').resize((496,496)),(i*500,0))
W.save('/home/user/w/e.jpg',quality=88)
