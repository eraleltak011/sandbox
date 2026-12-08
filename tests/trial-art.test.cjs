const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const root=path.join(__dirname,'..');
const saveID='nightlight:mio-trial:1';
const files=['reader-effects.js','trial/script.js','trial/reader.js'];

function open(saved){
 const data=new Map([['satsutsuki:instant-text','on']]);
 if(saved)data.set(saveID,JSON.stringify(saved));
 const host={innerHTML:'',addEventListener(){},querySelector:()=>({focus(){}})};
 const c=vm.createContext({document:{querySelector:()=>host},
   Image:class {},window:{scrollTo(){}},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});
 for(const f of files)vm.runInContext(readFileSync(path.join(root,f),'utf8'),c,{filename:f});
 return {host,run:x=>vm.runInContext(x,c),saved:()=>JSON.parse(data.get(saveID))};
}
function picture(html,file){
 assert.ok(html.includes('../assets/'+file));
 assert.equal(readFileSync(path.join(root,'assets',file)).subarray(8,12).toString(),'WEBP');
}
test('trial opening and restored ticket branch have an illustrated office without changing either choice',()=>{
 const g=open();
 g.run("act('office'); while(state.view==='office')act('advance');");
 picture(g.host.innerHTML,'props/trial/ticket-folded.webp');
 picture(g.host.innerHTML,'props/trial/ticket-straight.webp');
 for(const id of ['ticketLeft','ticketRight']){
  g.run("go('ticket'); act('"+id+"')");
  picture(g.host.innerHTML,'bg/trial/office.webp');
  const restored=open(g.saved());
  picture(restored.host.innerHTML,'bg/trial/office.webp');
  restored.run("while(state.view==='"+id+"')act('advance')");
  picture(restored.host.innerHTML,'bg/trial/lottery.webp');
  restored.run("while(state.view==='street')act('advance')");
  picture(restored.host.innerHTML,'bg/cafe.webp');
 }
});
test('actual card choice grants only its related illustrated evidence',()=>{
 for(const [card,id,art] of [[0,'clasp','crescent-clasp'],[5,'key','yellow-ring-key'],[1,'cough',null]]){
  const g=open();
  g.run("act('card"+card+"'); while(state.view==='card"+card+"')act('advance');");
  assert.deepEqual(g.saved().held,[id]);
  if(art)picture(g.host.innerHTML,'props/trial/'+art+'.webp');
  else assert.doesNotMatch(g.host.innerHTML,/class="clue-art"/);
 }
});
