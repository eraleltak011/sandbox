// 紹介動画のこまを撮る。node tools/film.mjs wide|tall 出力先 何番目/何台 （4台で分けるなら 0/4 から 3/4 を同時に）
// できた jpg を 24こま/秒でつなぐ。CHROME= と PW= は playthrough.mjs と同じ
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PW ?? import.meta.url)('playwright-core'), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] ?? 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0, () => ok(s)); });
const launch = () => chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const [,,kind,out,wk,every='1',scale='1']=process.argv; const [k,of]=wk.split('/').map(Number); fs.mkdirSync(out,{recursive:true});
const S=kind==='wide'?{w:1600,h:900,z:1.0,sx:.185,sy:-.005}:{w:900,h:1200,z:.86,sx:.085,sy:.0}; const sc=+scale;
const s=await serve(), b=await launch(), p=await b.newPage({viewport:{width:Math.round(S.w*sc),height:Math.round(S.h*sc)},deviceScaleFactor:1});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.HOLD=1; let a=7; Math.random=()=>{a=(a*1103515245+12345)&0x7fffffff;return a/0x7fffffff};});
await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction('window.step',null,{timeout:90000});
await p.addStyleTag({content:`#hand,nav,#obi,#open,#note,#fin,#ring{display:none!important}#c{transition:none!important}.say{animation:none!important;font-size:${kind==='wide'?25*sc:32*sc}px;max-width:none;padding:.55em .95em}.say.hit{font-size:${kind==='wide'?34*sc:44*sc}px}`});
await p.evaluate(S=>{ const pl=book.place.bind(book); book.place=()=>{pl(); const c=book.cam,W=book.w,H=book.h,z=S.z*(window.Z??1),fw=W*z,fh=H*z,sx=S.sx*(window.SX??1); c.setViewOffset(fw,fh,-(W-fw)/2+sx*W,-(H-fh)/2+S.sy*H,W,H); c.updateProjectionMatrix();}; play.zt=1e9; play.gig=1e9; play.look=()=>{}; window.ZZ=S.w>S.h?.5:.62; window.cam=(z,x,y,zz)=>{book.zoomTo=z;book.focusTo.set(x,y,zz)}; },S);
const F=24; let n=0,fr=0;
const tick=()=>p.evaluate(()=>{step(1/48,false);step(1/48,false)});
const rec=async(sec,each)=>{ const N=Math.round(sec*F); for(let i=0;i<N;i++){ if(each) await p.evaluate(each,i/N); await tick(); if(n>=+(process.env.FROM??0)&&n%of===k&&(n/of|0)%+every===0){ await p.evaluate(()=>{book.dirty=3;book.n=0;ui&&0;book.draw();book.r.getContext().finish()}); await p.screenshot({path:`${out}/${String(n).padStart(4,'0')}.jpg`,type:'jpeg',quality:93}); fr++; } n++; } };
const until=async(f,max=60)=>{ for(let i=0;i<max*F;i++){ if(await p.evaluate(f)) return; await tick(); } console.log('timeout',f.toString()); };
const skip=async(sec)=>{for(let i=0;i<sec*F;i++) await tick();};
const go=(f)=>p.evaluate(f); const mark=(m)=>console.log(m,(n/F).toFixed(1));
await p.evaluate(()=>{window.ui=0});
// 1 閉じた本がひらく
mark('open'); await rec(1.0); await go(()=>{play.start()}); await rec(4.9);
await until(()=>play.state==='seek'); await skip(1.6); await go(()=>{for(const b of document.querySelectorAll('.say')) b.style.opacity=0}); 
// 2 店をめくる
mark('flaps'); await go(()=>{cam(ZZ,-1.7,1.9,5)}); await rec(.7); await go(()=>{play.f.awning.toggle(true)}); await rec(1.5); await go(()=>{cam(ZZ,-1.7,4.0,4)}); await rec(.5); await go(()=>{play.f.barber.toggle(true)}); await rec(1.9);
// 3 のれんの中
mark('find'); await go(()=>{for(const b of document.querySelectorAll('.say')) b.style.opacity=0;cam(ZZ+.08,1.9,1.5,5.6)}); const hush=()=>{for(const b of document.querySelectorAll('.say')) if(/くすくす/.test(b.textContent)) b.style.opacity=0}; await rec(1.0,hush); await go(()=>{play.f.norenR.toggle(true)}); await rec(3.0,hush);
// 4 日が沈む
mark('sunset'); await go(()=>{cam(0,0,3.4,2.6); play.f.awning.toggle(false);play.f.barber.toggle(false)}); await rec(.9); await rec(3.0,(u)=>{book.auto=true;const e=u*u*(3-2*u);book.timeTo=e;book.setTime(e)}); await go(()=>{book.timeTo=1;book.setTime(1)}); await rec(.9);
// 5 みんなで帰る
await go(()=>{for(const q of [...play.left]) play.find(q)}); await skip(+(process.env.SK??9)); console.log('state',await go(()=>play.state)); await go(()=>{for(const b of document.querySelectorAll('.say')) b.style.opacity=0;book.timeTo=1;cam(.3,0,1.9,5)});
mark('home'); await rec(6.0);
if(process.env.STOP) process.exit(0); await until(()=>play.state==='last',60); await go(()=>{play.f.door.toggle(true)}); await until(()=>play.state==='done'||play.state==='fin',60); await skip(3); await go(()=>{cam(0,0,3.4,2.6);book.azTo=0;book.elTo=0}); await skip(2);
// 6 本をとじる
if(process.env.STOP) process.exit(0); mark('close'); await rec(.5); await go(()=>{play.close()}); await rec(3.6,(u)=>{ if(u>.25){book.timeTo=0;} });
mark('end'); console.log('frames',n,'drawn',fr,'state',await go(()=>play.state)); await b.close(); s.close();
