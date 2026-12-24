# 白地に黒の版下から、輪郭だけのSVGの線（path）を作る。python3 -I tools/logo.py 版下のフォルダ
import cv2,sys,json,numpy as np
D=sys.argv[1]
def trace(f,box,eps=.32,S=4):
    a=cv2.imread(f,0);x,y,w,h=box;a=a[y:y+h,x:x+w]
    a=cv2.GaussianBlur(cv2.resize(a,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(0,0),1.6);b=(a<128).astype('uint8')*255
    cs,_=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);cs=[c for c in cs if cv2.contourArea(c)>S*S*5]
    p=np.concatenate([c[:,0] for c in cs]);x0,y0=p.min(0);x1,y1=p.max(0);d=''
    for c in cs:
        q=cv2.approxPolyDP(c,eps*S,True)[:,0]
        d+='M'+'L'.join(f'{(u-x0)/S:.1f} {(v-y0)/S:.1f}' for u,v in q)+'Z'
    return {'v':f'0 0 {(x1-x0)/S:.0f} {(y1-y0)/S:.0f}','d':d}
J=D+'/logo_jp.png'
out={'daiji':trace(J,(100,95,1150,215)),'neon':trace(J,(70,630,1215,200)),'mon':trace(D+'/logo3.png',(40,250,490,440)),'eiji':trace(D+'/logo3.png',(530,240,800,450))}

# スマホ用に、題字を「暮浜」と「グランドホテル」に分ける
def part(o,lo,hi):
    ps=[[tuple(map(float,q.split())) for q in p[1:].split('L')] for p in o['d'].split('Z')[:-1]]
    ps=[p for p in ps if lo<=min(x for x,_ in p)<hi];x0=min(x for p in ps for x,_ in p);y0=min(y for p in ps for _,y in p)
    return {'v':f'0 0 {max(x for p in ps for x,_ in p)-x0:.0f} {max(y for p in ps for _,y in p)-y0:.0f}','d':''.join('M'+'L'.join(f'{x-x0:.1f} {y-y0:.1f}' for x,y in p)+'Z' for p in ps)}
out['kure']=part(out['daiji'],0,290);out['gra']=part(out['daiji'],290,9999)
open('src/lib/logo.json','w').write(json.dumps(out,separators=(',',':')))
for k,v in out.items(): print(k,v['v'],len(v['d']))
