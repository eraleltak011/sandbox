# 題字「歌の五十四分」を描く。「の」は、6分ぶん（36度）欠けた円。python3 tools/logo.py で src/components/Logo.astro ができる
import math,re
W=17
NOW=1
INK='#2B1B17';OR='#DD5B2C'
def P(d,w=W,c='currentColor',cap='butt',join='miter'): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="{join}"/>'
def uta():
    s=''
    # 上の可
    s+=P('M4 14H114')+P('M94 14V78Q94 90 82 90H70')+P('M17 38H61V70H17Z')
    # 下の可
    s+=P('M0 112H116')+P('M94 112V176Q94 191 79 191H64')+P('M17 136H61V170H17Z')
    # 欠
    s+=P('M146 2Q142 36 122 62')+P('M136 41H190Q190 62 178 80')
    s+=P('M160 60V88Q160 160 116 192')+P('M160 96Q166 160 203 192')
    return s
def go(): return P('M6 12H92')+P('M46 12Q42 50 34 88')+P('M12 46H76V88')+P('M0 88H98')
def ju(): return P('M0 42H96')+P('M48 0V97')
def shi(): return P('M8.5 12H91.5V88H8.5Z')+P('M38 12V34Q38 54 20 58')+P('M62 12V44Q62 54 72 54H88')
def fun(): return P('M36 0Q28 34 0 50')+P('M62 0Q70 34 98 50')+P('M18 55H78V74Q78 90 64 90H54')+P('M44 55Q42 82 14 96')
def disc(r=100,no=True,c=OR,bg='var(--ji,#fff)'):
    a=math.radians(36);x=-math.sin(a)*r;y=-math.cos(a)*r
    s=f'<path d="M0 0V{-r}A{r} {r} 0 1 1 {x:.2f} {y:.2f}Z" fill="{c}"/>'
    if no:
        k=r/100
        NO='M3 -50C0 -10 -14 30 -34 42C-52 50 -62 28 -58 6C-54 -30 -26 -54 6 -54C40 -54 60 -30 60 -2C60 32 36 54 6 58'
        s+=f'<g transform="scale({k}) translate(-1 0)">'+P(NO,W/k*NOW,bg)+'</g>'
    return s
def g(x,y,s,k=1): return f'<g transform="translate({x} {y}) scale({k})">{s}</g>'
if __name__=='__main__':
    tate=g(0,0,uta())+g(318,98,disc(100))+g(0,226,go())+g(108,226,ju())+g(214,226,shi())+g(320,226,fun())
    yoko=g(0,0,uta())+g(312,98,disc(96))+g(420,50,go())+g(528,50,ju())+g(634,50,shi())+g(742,50,fun())
    kire=lambda x:re.sub(r'(\d+\.\d\d)\d+',r'\1',x)
    open('src/components/Logo.astro','w').write(f"""---
const {{ yoko = false }} = Astro.props;
---
{{yoko ? <svg class="logo-e" viewBox="-2 -2 846 200" aria-hidden="true" set:html={{`{kire(yoko)}`}} /> : <svg class="logo-e" viewBox="-2 -4 424 332" aria-hidden="true" set:html={{`{kire(tate)}`}} />}}
""")
    open('public/assets/icon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208">'+disc(100,False)+'</svg>')
