// 紹介ページの紙の題字、6人、小窓のこま絵を撮る。node tools/parts.mjs 出力先
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PW ?? import.meta.url)('playwright-core'), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] ?? 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0, () => ok(s)); });
const launch = () => chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const O = (process.argv[2] ?? '.') + '/'; fs.mkdirSync(O, { recursive: true });
const s=await serve(), b=await launch(), p=await b.newPage({viewport:{width:640,height:640},deviceScaleFactor:1}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.HOLD=1;}); await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction('window.step',null,{timeout:90000});
const im=await p.evaluate(async()=>{ const {cut,P}=await import('/js/paper.js'),{text}=await import('/js/letters.js'),{paint}=await import('/js/people.js'); const o={};
 [...'もういいかい'].forEach((c,i)=>{ o['t'+i]=cut([-.72,-.8,.72,.8],(q)=>q.at(0,0,(i%2?-.05:.045),0,()=>{ q.box(-.6,-.68,1.2,1.36,[P.ver,P.must,P.teal,P.cream,P.indL,P.verL][i],{j:.03}); text(q,c,0,0,1.0,i===3?P.verD:i===1?P.brownD:P.white,{w:.17}); }),{k:170,margin:.05}).c.toDataURL(); });
 for(const k of ['miyo','ken','shiro','fuku','nao','mame']) o['k_'+k]=cut([-.5,-.03,.5,1.27],(q)=>paint(q,k),{k:260,margin:.03}).c.toDataURL(); return o; });
for(const k in im) fs.writeFileSync(O+k+'.png',Buffer.from(im[k].split(',')[1],'base64'));
await p.addStyleTag({content:'#ui,nav,#obi,#open,#note,#fin{display:none!important}#c{transition:none!important}'});
await p.evaluate(()=>{ for(const k in play.kids) play.kids[k].d.visible=false; play.setup({}); const pl=book.place.bind(book); window.V={z:1,x:.5,y:.5}; book.place=()=>{pl(); const W=book.w,H=book.h,z=V.z; book.cam.setViewOffset(W*z,H*z,V.x*W*z-W/2,V.y*H*z-H/2,W,H); book.cam.updateProjectionMatrix();}; play.gig=1e9; play.zt=1e9; play.look=()=>{}; play.start(); });
const go=async(sec)=>{for(let i=0;i<sec*2;i++)await p.evaluate(()=>{for(let i=0;i<15;i++)step(1/30,false)})}; await go(12);
const cap=async(f)=>{await p.evaluate(()=>{book.dirty=3;book.n=0;book.draw();book.r.getContext().finish()}); await p.screenshot({path:O+f});};
const view=(z,x,y)=>p.evaluate(([z,x,y])=>{V={z,x,y};step(.001,false)},[z,x,y]);
await view(1,.5,.5); await cap('full.png');
if(process.argv[2]){ // z x y each
 const N=12, st=(n)=>p.evaluate((n)=>{for(let i=0;i<n;i++)step(1/60,false)},n);
 await view(3.5,.315,.655); for(let i=0;i<N;i++){ await cap(`a${String(i).padStart(2,'0')}.png`); if(i===0) await p.evaluate(()=>{play.f.awning.toggle(true)}); await st(4);} await go(1); await cap('a11.png'); await p.evaluate(()=>{play.f.awning.toggle(false)}); await go(2);
 await view(3.2,.58,.73); await p.evaluate(()=>{const c=play.s.cart; window.cx=[c.home,c.x1]; }); console.log(await p.evaluate(()=>[play.s.cart.x0,play.s.cart.x1,play.s.cart.home]));
 for(let i=0;i<N;i++){ await p.evaluate((u)=>{const c=play.s.cart,e=u*u*(3-2*u); c.held=true; c.x=cx[0]+(cx[1]-cx[0])*e; c.v=0; step(1/60,false)},i/(N-1)); await cap(`b${String(i).padStart(2,'0')}.png`);} await p.evaluate(()=>{const c=play.s.cart;c.held=false;c.goHome=true}); await go(2);
 await view(1.75,.5,.3); for(let i=0;i<N;i++){ await p.evaluate((u)=>{book.auto=true;book.timeTo=u;book.setTime(u);step(1/60,false)},i/(N-1)); await cap(`c${String(i).padStart(2,'0')}.png`);} }
await b.close(); s.close();
