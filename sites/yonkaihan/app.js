(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const by=Object.fromEntries(ITEMS.map(x=>[x.id,x])),yen=n=>'¥'+n.toLocaleString('en');
const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* 昇降機: 四階から上がって、四階半で止まる */
const sc=$('#scene'),half=$('#half'),say=$('#say');let timer=[];
const go=at=>{sc.dataset.at=at;half.style.transform=at=='h'?'':at=='5'?'translateY(-50%)':'translateY(46%)'};
const after=(ms,f)=>timer.push(setTimeout(f,calm.matches?0:ms));
let ac;const bell=()=>{try{ac=ac||new(window.AudioContext||webkitAudioContext)();const t=ac.currentTime;[[1320,.16],[2650,.07],[3960,.03]].forEach(([f,v])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+1.5)})}catch(e){}};
go('4');half.style.transform='';after(700,()=>{go('h');after(1100,()=>sc.classList.add('bright'))});
$$('[data-floor]').forEach(b=>b.onclick=()=>{timer.forEach(clearTimeout);timer=[];const f=b.dataset.floor;$$('.call button').forEach(x=>x.classList.toggle('go',x==b));
 sc.classList.remove('bright');go(f);say.textContent=f+'階へまいります';
 after(1900,()=>{go('h');after(1450,()=>{bell();sc.classList.add('bright');b.classList.remove('go');say.textContent='四階半です'})})});

/* あかりの向き: 同じ品物を5つの向きのあかりで撮ってあり、あいだを混ぜて見せる */
const five=(el,id)=>{if(el._f)return el._f;const f=[];for(let i=0;i<5;i++){if(i==2){f.push($('img',el));continue}const m=new Image;m.alt='';m.src=`img/${id}_${i}.webp`;f.push(m)}
 el.append(f[0],f[1],f[3],f[4]);el._o=[f[2],f[0],f[1],f[3],f[4]];return el._f=f};
const light=(el,t)=>{const f=el._f;if(!f)return;t=Math.max(0,Math.min(4,t));let a=Math.floor(t),b=Math.min(4,a+1),k=t-a;
 if(!f[a].complete||!f[b].complete)return;for(const m of f)if(m!=f[2])m.style.opacity=0;
 const set=(i,v)=>{if(i!=2)f[i].style.opacity=v};
 if(a==2){set(3,k)}else if(b==2){set(1,1-k)}else if(a==0){set(0,1);set(1,k)}else{set(3,1);set(4,k)}};
const lits=$$('.lit[data-lit]'),seen=new Set;
const io=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?(seen.add(e.target),calm.matches||five(e.target,e.target.dataset.lit)):seen.delete(e.target);kick()}),{rootMargin:'20%'});
lits.forEach(e=>{io.observe(e);const host=e.closest('button')||e;e._t=2;
 host.addEventListener('pointermove',v=>{if(v.pointerType=='touch'||calm.matches)return;const r=e.getBoundingClientRect();e._p=(v.clientX-r.left)/r.width*4;kick()});
 host.addEventListener('pointerleave',()=>{e._p=null;kick()})});

/* 上着の見どころと、針 */
const st=$$('.steps section'),pins=$$('.pins button'),w=$('#wimg'),needle=$('#needle'),ch=$('#ch'),dial=$('#dial'),chs=$$('[data-ch]'),menu=$('#menu');let cur=-1;
const step=i=>{if(i==cur)return;cur=i;const s=st[i];const[x,y]=s.dataset.o.split(' '),z=+s.dataset.z;
 w.style.transformOrigin=x+' '+y;w.style.transformOrigin='50% 50%';w.style.transform=`scale(${z}) translate(${(50-parseFloat(x))*(1-1/z)}%,${(48-parseFloat(y))*(1-1/z)}%)`;
 pins.forEach((p,k)=>k==i?p.setAttribute('aria-current','true'):p.removeAttribute('aria-current'))};step(0);
pins.forEach((p,i)=>p.onclick=()=>{const r=st[i].getBoundingClientRect(),n=innerWidth<=760?$('.stick').offsetHeight:0;scrollTo({top:scrollY+r.top-n+(n?0:(r.height-innerHeight)/2),behavior:calm.matches?'auto':'smooth'})});
let raf=0;const kick=()=>{if(!raf)raf=requestAnimationFrame(tick)};
function tick(){raf=0;const H=innerHeight;let again=false;
 for(const e of seen){if(calm.matches)break;const r=e.getBoundingClientRect(),goal=e._p!=null?e._p:4*(1-Math.max(0,Math.min(1,(r.top+r.height/2)/H)));
  e._t+=(goal-e._t)*.16;if(Math.abs(goal-e._t)>.01)again=true;light(e,e._t)}
 const mid=innerWidth<=760?H*.72:H*.5;let b=0;st.forEach((s,i)=>{if(s.getBoundingClientRect().top<mid)b=i});step(b);
 const max=document.documentElement.scrollHeight-H,p=Math.min(1,scrollY/max);needle.style.transform=`rotate(${-77+p*154}deg)`;dial.classList.toggle('on',scrollY>H*.5);$('.mini').classList.toggle('on',scrollY>H*.5);
 let c=null;chs.forEach(s=>{if(s.getBoundingClientRect().top<H*.45)c=s});ch.textContent=c?c.dataset.ch:'表紙';
 $$('a',menu).forEach(a=>{const on=c?a.hash=='#'+c.id:a.hash=='#top';on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')});
 if(again)kick()}
addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);kick();
const openMenu=v=>{menu.hidden=!v;dial.setAttribute('aria-expanded',v)};dial.onclick=()=>openMenu(menu.hidden);menu.onclick=e=>e.target.closest('a')&&openMenu(false);
addEventListener('keydown',e=>{if(e.key=='Escape'&&!menu.hidden){openMenu(false);dial.focus()}});document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#menu,#dial'))openMenu(false)});

/* 棚をしぼる */
const kan=['〇','一','二','三','四','五','六','七','八','九','十','十一','十二'],test=[()=>1,l=>l.dataset.k=='服',l=>l.dataset.k=='道具',l=>+l.dataset.p<=10000,l=>l.dataset.s];
const lis=$$('#grid li');lis.forEach(l=>l.style.viewTransitionName='s-'+l.dataset.id);
$$('[data-f]').forEach(b=>b.onclick=()=>{const f=()=>{shut();let n=0;lis.forEach(l=>{const o=!!test[b.dataset.f](l);l.hidden=!o;l.style.display=o?'':'none';n+=o});$('#cnt').textContent=kan[n]+'点';$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x==b))};document.startViewTransition&&!calm.matches?document.startViewTransition(f):f()});

/* 品物は、押したすぐ下でひらく。読んでいる場所は動かさない */
let bag=[];try{bag=JSON.parse(localStorage.getItem('yonkaihan')||'[]').filter(b=>by[b.id])}catch(e){}
const B=$('#bag'),G=$('#big'),slot=$('#it-l'),lamp=$('#lamp');let tray=null,from=null;
const hold=(el,f)=>{const y=el.getBoundingClientRect().top;f();const d=el.getBoundingClientRect().top-y;if(Math.abs(d)>.5)scrollBy({top:d,behavior:'instant'})};
const shut=()=>{if(!tray)return;tray.remove();from.setAttribute('aria-expanded','false');tray=from=null};
const make=x=>{const t=document.createElement('div');t.className=from.closest('#grid')?'tray in':'tray';t.style.setProperty('--bg',x.bg);
 t.innerHTML=`<div class="ti"><button class="tp" type="button" data-big="${x.id}"><img src="img/${x.id}_2.webp" width="720" height="900" alt="${x.n}"><span>大きく見る</span></button><div class="tb"><h3>${x.n}</h3><p>${x.t}</p><p class="mat">${x.m}</p>${x.st&&!from.closest('#'+x.st)?`<a href="#${x.st}">この品物が出てくる話「${x.sn}」</a>`:''}</div>
 <form class="buy" data-buy="${x.id}"><p class="price">${yen(x.p)}<small>${x.left?'のこり'+x.left:'売切れ'}</small></p>${x.s.length>1?`<fieldset><legend class="vh">大きさ</legend>${x.s.map((s,i)=>`<label><input type="radio" name="s" value="${s}"${i==1?' checked':''}><span>${s}</span></label>`).join('')}</fieldset>`:`<input type="hidden" name="s" value="${x.s[0]}">`}<button class="btn"${x.left?'':' disabled'}>${x.left?'かばんに入れる':'いまは売切れ'}</button></form><button class="x" type="button" data-shut aria-label="とじる">×</button></div>`;return t};
const open=b=>{const same=b==from;hold(b,()=>{shut();if(same)return;from=b;b.setAttribute('aria-expanded','true');tray=make(by[b.dataset.open]);
 const li=b.closest('#grid li');if(li)li.append(tray)
 else(b.closest('.news li')||b.closest('.tale p')).append(tray)});
 if(tray&&b.closest('.tale')){const p=b.closest('p');p.after(tray)}
 if(tray&&!tray.classList.contains('in')){const r=tray.getBoundingClientRect(),o=r.top+Math.min(r.height,230)-innerHeight;if(o>0)scrollBy({top:o,behavior:calm.matches?'auto':'smooth'})}kick()};
const big=id=>{slot._f=null;slot.innerHTML=`<img src="img/${id}_2.webp" width="720" height="900" alt="${by[id].n}">`;five(slot,id);lamp.value=2;G.showModal()};
lamp.oninput=()=>light(slot,+lamp.value);
slot.addEventListener('pointermove',e=>{if(calm.matches||e.pointerType=='touch')return;const r=slot.getBoundingClientRect();lamp.value=(e.clientX-r.left)/r.width*4;light(slot,+lamp.value)});
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let o;if(o=q('[data-open]'))open(o);if(o=q('[data-big]'))big(o.dataset.big);if(q('[data-shut]')){const f=from;hold(f,shut);f.focus({preventScroll:true})}
 if(q('[data-bag]')){draw();$('#pk').textContent='';B.showModal()}if(q('[data-close]')||e.target==G||e.target==B)q('dialog').close()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&tray&&!document.querySelector('dialog[open]')&&menu.hidden){const f=from;hold(f,shut);f.focus({preventScroll:true})}});
const save=()=>{$('.mini').hidden=!bag.length;$$('.cn').forEach(n=>n.textContent=bag.length);try{localStorage.setItem('yonkaihan',JSON.stringify(bag))}catch(e){}};
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(!f.dataset.buy)return;bag.push({id:f.dataset.buy,s:new FormData(f).get('s')});save();const b=$('.btn',f);b.textContent='入れました';b.classList.add('in');clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent='もうひとつ入れる';b.classList.remove('in')},1600);
 if(!$('.seeb',f)&&!f.closest('.in')){const s=document.createElement('button');s.type='button';s.className='seeb';s.dataset.bag='';s.innerHTML='かばんを見る（<b class="cn"></b>）';f.append(s);save()}});
const draw=()=>{$('#bl').innerHTML=bag.map((b,i)=>`<li><img src="img/${b.id}_2.webp" alt=""><span><b>${by[b.id].n}</b>${b.s}　${yen(by[b.id].p)}</span><button type="button" data-rm="${i}">出す</button></li>`).join('');$('#bs').textContent=bag.length?'あわせて '+yen(bag.reduce((a,b)=>a+by[b.id].p,0)):'まだ何も入っていません。';$('#pay').disabled=!bag.length};
$('#bl').onclick=e=>{const r=e.target.closest('[data-rm]');if(r){bag.splice(+r.dataset.rm,1);save();draw();($('#bl button')||$('#bag .x')).focus()}};
$('#pay').onclick=()=>$('#pk').textContent='見本なので、ここまでです。注文は送られていません。';
save();
})();
