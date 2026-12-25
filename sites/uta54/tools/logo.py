# 題字「歌の五十四分」を描く。横線は細く縦線は太く、右へ7度たおす。「の」の円は6分ぶん（36度）欠けている
# python3 tools/logo.py で src/components/Logo.astro と public/assets/icon.svg ができる
import math,re
SHU='#d43a1a'
def kaku(d,k):
    o=[]
    for c,n in re.findall(r'([MHVQZLC])([^MHVQZLC]*)',d):
        v=[float(x) for x in re.findall(r'-?[\d.]+',n)]
        if c=='V': v=[x*k for x in v]
        elif c!='H': v=[x*k if i%2 else x for i,x in enumerate(v)]
        o.append(c+' '.join(f'{x:.4g}' for x in v))
    return ''.join(o)
def pen(tate,yoko):  # 縦線の太さ、横線の太さ
    k=tate/yoko
    return lambda d,c='currentColor':f'<g transform="scale(1 {1/k:.4f})"><path d="{kaku(d,k)}" fill="none" stroke="{c}" stroke-width="{tate:.4g}"/></g>'
UTA=['M4 14H114','M94 14V78Q94 90 82 90H70','M17 38H61V70H17Z','M0 112H116','M94 112V176Q94 191 79 191H64','M17 136H61V170H17Z','M146 2Q142 36 122 62','M136 41H190Q190 62 178 80','M160 60V88Q160 160 116 192','M160 96Q166 160 203 192']
GO=['M6 12H92','M46 12Q42 50 34 88','M12 46H76V88','M0 88H98'];JU=['M0 42H96','M48 0V97'];SHI=['M8.5 12H91.5V88H8.5Z','M38 12V34Q38 54 20 58','M62 12V44Q62 54 72 54H88']
FUN=['M36 0Q28 34 0 50','M62 0Q70 34 98 50','M18 55H78V74Q78 90 64 90H54','M44 55Q42 82 14 96']
NO='M3 -50C0 -10 -14 30 -34 42C-52 50 -62 28 -58 6C-54 -30 -26 -54 6 -54C40 -54 60 -30 60 -2C60 32 36 54 6 58'
def en(r,c=SHU): a=math.radians(36);return f'<path d="M0 0V{-r}A{r} {r} 0 1 1 {-math.sin(a)*r:.2f} {-math.cos(a)*r:.2f}Z" fill="{c}"/>'
g=lambda x,y,s,k=1:f'<g transform="translate({x} {y}) scale({k})">{s}</g>'
def dai(i,sy=.86):
    p=pen(29,15);q=pen(29/1.55,15/1.55)
    s=g(0,0,''.join(map(p,UTA)))+g(308,98,f'<mask id="{i}" maskUnits="userSpaceOnUse" x="-110" y="-110" width="220" height="220"><path d="M-110-110H110V110H-110Z" fill="#fff"/>{pen(21,16)(NO,"#000")}</mask><g mask="url(#{i})">{en(99,"var(--no,"+SHU+")")}</g>')
    x=414
    for f,w in((GO,153),(JU,150),(SHI,155),(FUN,160)): s+=g(x,46,''.join(map(q,f)),1.55);x+=w
    return f'<svg class="logo-e" viewBox="-4 -8 1062 186" aria-hidden="true" set:html={{`<g transform="skewX(-7) translate(22 0) scale(1 {sy})">{s}</g>`.replaceAll("{i}",id)}} />'
if __name__=='__main__':
    open('src/components/Logo.astro','w').write('---\nconst { id = "no" } = Astro.props;\n---\n'+dai('ENID')+'\n')
    open('public/assets/icon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208">'+en(100)+'</svg>')
