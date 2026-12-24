(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)'),by=Object.fromEntries(ARTS.map(a=>[a.id,a]));

/* 刷る */
const cs=$$('canvas[data-p]').map(c=>({c,id:c.dataset.p,ink:CATS[c.dataset.c],s:{ox:0,oy:0,rv:[0,0,0],lens:0,mx:0,my:0},t:null,go:0,dirty:true,see:false}));
let shake=0,last=0,vel=0,run=0,white='#fff';const kick=()=>{if(!run){run=1;last=performance.now();requestAnimationFrame(tick)}};
const base=()=>{white=getComputedStyle(root).getPropertyValue('--n').trim();cs.forEach(o=>o.dirty=true);kick()};
function tick(now){const dt=Math.min(50,now-last);last=now;let more=false;vel*=.88;if(Math.abs(vel)<.02)vel=0;if(shake>0){shake-=dt;more=true}
 for(const o of cs){if(!o.see||!o.t)continue;const s=o.s;if(!o.go)o.go=now;
  if(s.rv[2]<1){const e=calm.matches?1e9:now-o.go;s.rv=[Math.min(1,e/420),Math.min(1,Math.max(0,(e-170)/420)),Math.min(1,Math.max(0,(e-340)/420))];o.dirty=true;if(s.rv[2]<1)more=true}
  const tr=shake>0&&!calm.matches,gx=(o.px||0)+(tr?(Math.random()-.5)*9:0),gy=(o.py||0)+Math.max(-7,Math.min(7,vel*.16))+(tr?(Math.random()-.5)*5:0),nx=s.ox+(gx-s.ox)*(tr?.7:.2),ny=s.oy+(gy-s.oy)*(tr?.7:.2),L=o.hot?1:0,nl=s.lens+(L-s.lens)*.22;
  if(Math.abs(nx-s.ox)+Math.abs(ny-s.oy)+Math.abs(nl-s.lens)>.01){s.ox=nx;s.oy=ny;s.lens=nl<.01&&!L?0:nl;o.dirty=true;more=true}
  if(o.dirty){Riso.draw(o.c,o.t,[...o.ink,'#16161c',white],s);o.dirty=false}}
 if(vel)more=true;run=0;if(more)kick()}
let gl=false;try{gl=Riso.init()}catch(e){}
if(!gl)cs.forEach(o=>{const i=new Image;i.src=`img/${o.id}-st.webp`;i.alt='';i.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover';o.c.replaceWith(i)});
else{const io=new IntersectionObserver(es=>es.forEach(e=>{const o=cs.find(x=>x.c==e.target);o.see=e.isIntersecting;if(o.see){if(!o.t)Riso.load(o.id).then(t=>{o.t=t;o.dirty=true;kick()});kick()}}),{rootMargin:'60px'});
 cs.forEach(o=>{io.observe(o.c);new ResizeObserver(()=>{o.dirty=true;kick()}).observe(o.c);const h=o.c.closest('button');
  h.addEventListener('pointermove',e=>{if(e.pointerType=='touch'||calm.matches)return;const r=o.c.getBoundingClientRect();o.s.mx=e.clientX-r.left;o.s.my=e.clientY-r.top;o.hot=o.s.my<r.height;o.px=(o.s.mx/r.width-.5)*9;o.py=(o.s.my/r.height-.5)*7;o.dirty=true;kick()});
  h.addEventListener('pointerleave',()=>{o.hot=false;o.px=o.py=0;kick()})});
 let y0=scrollY;addEventListener('scroll',()=>{if(!calm.matches)vel+=(scrollY-y0)*.25;vel=Math.max(-50,Math.min(50,vel));y0=scrollY;kick()},{passive:true})}

/* 時刻で色が変わる */
const say={asa:'始発　5時12分',hiru:'昼間は8分おき',yu:'ただいま混み合っています',yoru:'下り　各駅停車がまいります',ato:'本日の電車は終わりました'};
const hour=h=>{root.dataset.h=h;$$('[data-h]',$('.hr')).forEach(b=>b.setAttribute('aria-pressed',b.dataset.h==h));$('#led').textContent=say[h];base()};
$('.hr').onclick=e=>{const b=e.target.closest('[data-h]');if(b)hour(b.dataset.h)};hour(root.dataset.h);

/* 電車を通す */
let ac,out;const audio=()=>{ac=ac||new(window.AudioContext||webkitAudioContext)();if(!out){out=ac.createGain();out.gain.value=.5;out.connect(ac.destination)}ac.resume();return ac};
let nb;const noise=()=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const s=ac.createBufferSource();s.buffer=nb;s.loop=true;return s};
const train=$('#train'),hd=$('header');let ta;const pass=snd=>{if(calm.matches&&!snd)return;const W=innerWidth;ta&&ta.cancel();if(!calm.matches)ta=train.animate([{transform:'translateX(-360px)'},{transform:`translateX(${W+40}px)`}],{duration:2600,easing:'linear'});
 shake=calm.matches?0:2300;hd.classList.add('shake');clearTimeout(pass.t);pass.t=setTimeout(()=>hd.classList.remove('shake'),calm.matches?0:2300);kick();
 if(snd)try{audio();const t=ac.currentTime,s=noise(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.setValueAtTime(90,t);f.frequency.linearRampToValueAtTime(420,t+1.2);f.frequency.linearRampToValueAtTime(80,t+2.6);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55,t+1.1);g.gain.linearRampToValueAtTime(0,t+2.7);s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+2.8);
  for(let i=0;i<6;i++)for(const d of[0,.11]){const c=noise(),b=ac.createBiquadFilter(),v=ac.createGain(),k=t+.35+i*.36+d;b.type='bandpass';b.frequency.value=950;v.gain.setValueAtTime(.3,k);v.gain.exponentialRampToValueAtTime(.001,k+.06);c.connect(b).connect(v).connect(out);c.start(k);c.stop(k+.07)}}catch(e){}};
$('#pass').onclick=()=>pass(true);setTimeout(()=>pass(false),1300);
const prog=$('#prog'),pg=()=>{prog.style.transform=`scaleX(${scrollY/Math.max(1,root.scrollHeight-innerHeight)})`};addEventListener('scroll',pg,{passive:true});pg();

/* 記事は、押した行のすぐ下でひらく */
let box=null,from=null;const G=$('#arts');
const hold=(el,f)=>{const y=el.getBoundingClientRect().top;f();const d=el.getBoundingClientRect().top-y;if(Math.abs(d)>.5)scrollBy({top:d,behavior:'instant'})};
const shut=()=>{if(box){box.remove();from.setAttribute('aria-expanded','false');box=from=null}};
const open=b=>{const same=b==from;hold(b,()=>{shut();if(same)return;from=b;b.setAttribute('aria-expanded','true');const a=by[b.dataset.open],li=b.closest('.c'),nx=ARTS[(ARTS.indexOf(a)+1)%ARTS.length];
 box=document.createElement('li');box.className='open';box.style.cssText=`--a:${CATS[a.cat][0]};--b:${CATS[a.cat][1]}`;
 box.innerHTML=`<div><span class="tag">${a.cat}</span><span class="ser">連載「${a.ser}」</span><h3>${a.t}</h3><p>${a.by}　${a.min}分</p></div><div class="bd">${a.b.map(p=>`<p>${p}</p>`).join('')}<p class="end">見本なので、ここまでです。</p><button class="nx" type="button" data-go="${nx.id}">つぎ　${nx.t}</button></div><button class="x" type="button" data-shut aria-label="とじる">×</button>`;
 const bot=li.getBoundingClientRect().bottom;let at=li;for(const n of G.children)if(n!=box&&n.offsetParent&&n.getBoundingClientRect().top<bot-30)at=n;at.after(box)});
 if(box){const r=box.getBoundingClientRect(),o=r.top+Math.min(r.height,300)-innerHeight;if(o>0)scrollBy({top:o,behavior:calm.matches?'auto':'smooth'})}};
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let o;if(o=q('[data-open]'))open(o);
 if(q('[data-shut]')){const f=from;hold(f,shut);f.focus({preventScroll:true})}
 if(o=q('[data-go]')){const n=$(`[data-open="${o.dataset.go}"]`);if(!n.offsetParent)filter('');shut();n.scrollIntoView({block:'start',behavior:'instant'});open(n);n.focus({preventScroll:true})}});
addEventListener('keydown',e=>{if(e.key=='Escape'&&box){const f=from;hold(f,shut);f.focus({preventScroll:true})}});

/* 種類でしぼる */
const filter=c=>{const f=()=>{shut();let n=0;G.classList.toggle('f',!!c);$$('.c',G).forEach(l=>{const o=!c||l.dataset.cat==c;l.style.display=o?'':'none';n+=o});let m=0;$$('#news li').forEach(l=>{const o=!c||l.dataset.cat==c;l.style.display=o?'':'none';m+=o});
 $$('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f==c));$('#cnt').textContent=c?`${c}の記事${n}本、速報${m}本`:''};
 const st=()=>{if(G.getBoundingClientRect().top<0)scrollTo({top:G.getBoundingClientRect().top+scrollY-($('.bar').offsetHeight),behavior:'instant'})};
 if(document.startViewTransition&&!calm.matches)document.startViewTransition(()=>{f();st()});else{f();st()}};
$('.cats').onclick=e=>{const b=e.target.closest('[data-f]');if(b)filter(b.dataset.f)};

/* 連載 */
$$('.rack button').forEach(b=>b.onclick=()=>hold(b,()=>$$('.rack button').forEach(x=>x.setAttribute('aria-expanded',x==b))));

/* カセット: 音はコードで鳴らす */
const S=[{bpm:74,ch:[[45,60,64,67],[41,57,60,64],[48,55,59,64],[43,55,59,62]],mel:[76,0,74,0,71,0,0,67,0,69,0,0,71,0,0,0],w:'triangle'},{bpm:96,ch:[[40,55,59,62],[45,55,60,64],[38,57,60,65],[43,59,62,65]],mel:[0,71,74,0,79,0,76,74,0,0,71,0,69,0,71,0],w:'square'},{bpm:60,ch:[[48,55,64,71],[45,55,60,72],[41,57,60,67],[43,55,62,69]],mel:[79,0,0,0,76,0,0,0,74,0,0,72,0,0,0,0],w:'sine'}];
const lv=$$('.lv path'),w=$$('.reel>g'),st=$('#st');let cur=-1,step=0,next=0,tm,an,rot=0,q;const hz=n=>440*2**((n-69)/12);
const note=(f,t,d,v,ty,ct)=>{const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=ty;o.frequency.value=f;o.detune.value=Math.sin(t*3)*7;l.type='lowpass';l.frequency.value=ct;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(l).connect(g).connect(an);o.start(t);o.stop(t+d+.05)};
const sched=()=>{const s=S[cur],d=60/s.bpm/4;while(next<ac.currentTime+.2){const c=s.ch[(step>>4)%4],i=step%16,sw=i%2?d*.18:0,t=next+sw;
 if(i==0)c.slice(1).forEach(n=>note(hz(n),t,d*15,.055,'triangle',900));if(i==0||i==7||i==10)note(hz(c[0]),t,d*3.4,.26,'sine',400);const m=s.mel[i];if(m&&(step>>4)%4!=3)note(hz(m),t,d*4,.05,s.w,1500);
 if(i%8==0){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(40,t+.14);g.gain.setValueAtTime(.42,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(an);o.start(t);o.stop(t+.22)}
 if(i%8==4||i%2==0){const n=noise(),f=ac.createBiquadFilter(),g=ac.createGain(),b=i%8==4;f.type=b?'bandpass':'highpass';f.frequency.value=b?1700:7000;g.gain.setValueAtTime(b?.16:.035,t);g.gain.exponentialRampToValueAtTime(.001,t+(b?.13:.04));n.connect(f).connect(g).connect(an);n.start(t,Math.random());n.stop(t+.15)}
 next+=d;step++}};
const vis=()=>{if(cur<0){lv.forEach(p=>p.style.transform='');return}const d=new Uint8Array(32);an.getByteFrequencyData(d);if(!calm.matches){rot+=2.2;w.forEach(g=>g.setAttribute('transform',`rotate(${rot})`))}lv.forEach((p,i)=>p.style.transform=`scaleY(${Math.max(.08,d[i+1]/235)})`);q=requestAnimationFrame(vis)};
const stop=()=>{clearInterval(tm);cancelAnimationFrame(q);cur=-1;$$('[data-t]').forEach(b=>b.setAttribute('aria-pressed','false'));if(an){an.disconnect();an=null}lv.forEach(p=>p.style.transform='')};
$('.trk').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;const i=+b.dataset.t,was=cur;stop();if(was==i){st.textContent='止めました';return}try{audio();an=ac.createAnalyser();an.fftSize=64;an.connect(out);cur=i;step=0;next=ac.currentTime+.08;tm=setInterval(sched,60);sched();b.setAttribute('aria-pressed','true');st.textContent='「'+b.lastChild.textContent+'」を鳴らしています。もう一度押すと止まります';vis()}catch(x){st.textContent='この環境では音を出せませんでした'}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cur>=0){stop();st.textContent='止めました'}});
})();
