const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const source=file=>readFileSync(path.join(__dirname,'..',file),'utf8');
const key='night-market:shrimp:v1';
function open(storage=new Map()){
  const app={innerHTML:''};
  const ctx=vm.createContext({
    document:{querySelector:q=>q==='#app'?app:null},
    window:{scrollTo(){}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
  });
  for(const file of ['dialogue.js','case.js','app.js'])vm.runInContext(source(file),ctx,{filename:file});
  const run=js=>vm.runInContext(js,ctx), get=js=>JSON.parse(run('JSON.stringify('+js+')'));
  return {run,get,app,storage};
}
test('opening creates a recoverable reading checkpoint and visible separate background/actors',()=>{
 const first=open();assert.match(first.app.innerHTML,/受付に座る/);first.run('begin();turnPage(1)');
 assert.equal(first.get('state.page'),1);
 assert.match(first.app.innerHTML,/assets\/bg\/cafe\.webp/);
 assert.match(first.app.innerHTML,/assets\/cast\/shima\.webp/);
 assert.match(first.app.innerHTML,/assets\/cast\/niina\.webp/);
 const second=open(first.storage);assert.match(second.app.innerHTML,/続きから遊ぶ/);
 second.run('resume()');assert.equal(second.get('state.page'),1);
 second.run('turnPage(1); turnPage(1);');assert.equal(second.get('state.screen'),'map');
});
test('an unconfirmed card does not spend a visit; selected evidence and hand survive reload',()=>{
 const first=open();first.run("begin();turnPage(1);turnPage(1);turnPage(1);investigate('ren');turnPage(1);turnPage(1);");
 const hand=first.get('state.hand');assert.equal(hand.length,3);
 assert.match(first.app.innerHTML,/scene-radio/);assert.match(first.app.innerHTML,/portrait-ren/);
 first.run('selectCard(state.hand[0]);selectEvidence("slip")');
 assert.equal(first.get('state.left'),4);assert.match(first.app.innerHTML,/切る札/);assert.match(first.app.innerHTML,/預かり票/);
 const resumed=open(first.storage);resumed.run('resume()');
 assert.deepEqual(resumed.get('state.hand'),hand);assert.equal(resumed.get('state.selectedCard'),hand[0]);
 assert.equal(resumed.get('state.selectedFile'),'slip');resumed.run('confirmCard()');
 assert.equal(resumed.get('state.left'),3);assert.equal(resumed.get('state.readKind'),'played');
 const result=open(first.storage);result.run('resume();turnPage(1);turnPage(1);');
 assert.equal(result.get('state.screen'),'map');assert.equal(result.get('state.reserve.length'),2);
});
test('carry a reserved card, exchange rightmost without spending a visit, and keep unique deck indices',()=>{
 const {run,get,app}=open();
 run("begin();turnPage(1);turnPage(1);turnPage(1);investigate('mio');turnPage(1);turnPage(1);selectCard(state.hand[0]);confirmCard();turnPage(1);turnPage(1);");
 const kept=get('state.reserve[0]');run('keepCard('+kept+');investigate("koga");turnPage(1);turnPage(1);');
 assert.equal(get('state.hand[0]'),kept);assert.match(app.innerHTML,/持ち越し/);
 run('state.editing=true;selectCard(state.hand[2]);exchange(state.deck[0]??state.discard[0]);');
 assert.equal(get('state.selectedCard'),null);assert.equal(get('state.film'),1);assert.equal(get('state.left'),3);
 assert.equal(get('new Set([...state.hand,...state.reserve,...state.deck,...state.discard]).size'),6);
});
test('complete four investigations, resume deduction, and retry without losing evidence',()=>{
 const g=open();
 g.run(`begin();turnPage(1);turnPage(1);turnPage(1);
 for(const k of ['mio','ren','koga','ren']){
  investigate(k);turnPage(1);turnPage(1);selectCard(state.hand[0]);confirmCard();turnPage(1);turnPage(1);
 }`);
 assert.equal(g.get('state.screen'),'deduce');assert.equal(g.get('state.left'),0);
 const reopened=open(g.storage);reopened.run('resume()');
 assert.equal(reopened.get('state.screen'),'deduce');
 const before=reopened.get('state.clues');
 reopened.run("choose('use','messages');choose('useFile','slip');choose('person','koga');choose('personFile','slip');finish();turnPage(1);turnPage(1);");
 assert.equal(reopened.get('state.screen'),'end');assert.match(reopened.app.innerHTML,/同じメモで考え直す/);
 reopened.run('deduce()');assert.deepEqual(reopened.get('state.clues'),before);assert.equal(reopened.get('state.answer.use'),null);
 reopened.run('restart()');assert.equal(g.storage.has(key),false);
});
test('invalid state is rejected; saved narrative strings are escaped',()=>{
 const first=open();first.run('begin();');
 const d=JSON.parse(first.storage.get(key));
 d.pages[0][0]='<img src=x onerror=alert(1)>';first.storage.set(key,JSON.stringify(d));
 const second=open(first.storage);second.run('resume()');assert.match(second.app.innerHTML,/&lt;img src=x/);assert.doesNotMatch(second.app.innerHTML,/<img src=x/);
 d.hand=[0];first.storage.set(key,JSON.stringify(d));
 const third=open(first.storage);assert.doesNotMatch(third.app.innerHTML,/続きから遊ぶ/);
});
test('starting again never overwrites a checkpoint before confirmation',()=>{
 const g=open();g.run('begin();turnPage(1)');
 const save=g.storage.get(key), reopened=open(g.storage);
 reopened.run('requestNewCase()');assert.match(reopened.app.innerHTML,/途中の記録が置き換わります/);
 assert.equal(g.storage.get(key),save);
 reopened.run('cancelNewCase();resume()');assert.equal(reopened.get('state.page'),1);
 const newRun=open(g.storage);newRun.run('requestNewCase();begin()');
 assert.equal(newRun.get('state.page'),0);assert.notEqual(g.storage.get(key),save);
});

test('the dialogue surface advances a single line, restores it, and steps back across beats',()=>{
 const g=open();
 g.run('begin()');
 assert.match(g.app.innerHTML,/onclick="stepLine\(1\)"/);
 assert.doesNotMatch(g.app.innerHTML,/母：夕飯/);
 g.run('stepLine(1)');
 assert.match(g.app.innerHTML,/nameplate">家族のグループチャット<\/strong>\s*<p>母：夕飯/);
 const resumed=open(g.storage);
 resumed.run('resume()');
 assert.equal(resumed.get('state.line'),1);
 assert.match(resumed.app.innerHTML,/母：夕飯/);
 resumed.run('while(state.page===0)stepLine(1);stepLine(-1)');
 assert.equal(resumed.get('readingFrame().voice'),'niina');
 resumed.run('while(state.screen==="read")stepLine(1);investigate("mio")');
 resumed.run('while(state.page===0)stepLine(1)');
 assert.equal(resumed.get('readingFrame().voice'),'narrator');
 resumed.run('while(state.screen==="read")stepLine(1)');
 assert.equal(resumed.get('state.screen'),'hand');
 assert.equal(resumed.get('state.left'),4);
});
test('a checkpoint from the page-based reader opens on its first line',()=>{
 const g=open();
 g.run('begin();turnPage(1)');
 const old=JSON.parse(g.storage.get(key));delete old.line;
 g.storage.set(key,JSON.stringify(old));
 const reopened=open(g.storage);
 reopened.run('resume()');
 assert.equal(reopened.get('state.line'),0);
 assert.match(reopened.app.innerHTML,/エビは軽い/);
});

test('the focus follows the voice in both directions and keeps listeners in the scene during narration',()=>{
 const g=open();
 g.run('begin()');
 assert.equal(g.get('readingFrame().mode'),'narration');
 g.run('stepLine(1)');
 assert.equal(g.get('readingFrame().mode'),'offstage');
 g.run('while(readingFrame().voice!=="niina")stepLine(1)');
 assert.match(g.app.innerHTML,/is-speaking portrait-niina/);
 g.run('startReading([["会話",me("見せて。"),hina("どうぞ。"),n("雨が止んだ。")]],"opening","進む")');
 assert.match(g.app.innerHTML,/is-speaking portrait-shima/);
 g.run('stepLine(1)');
 assert.match(g.app.innerHTML,/is-speaking portrait-mio/);
 g.run('stepLine(1)');
 assert.equal(g.get('readingFrame().partner'),'mio');
 assert.match(g.app.innerHTML,/data-mode="narration"/);
 assert.doesNotMatch(g.app.innerHTML,/is-speaking/);
 g.run('stepLine(-1)');
 assert.match(g.app.innerHTML,/is-speaking portrait-mio/);
});

test('a click reveals the whole line before advancing; instant text persists independently of the case',()=>{
  const g=open();
  g.run(`begin();
    window.CSS={highlights:new Map()};
    window.Highlight=class {};
    window.matchMedia=()=>({matches:false});
    globalThis.performance={now:()=>0};
    let pending;
    globalThis.requestAnimationFrame=fn=>{pending=fn;return 1};
    globalThis.cancelAnimationFrame=()=>{pending=null};
    let offset=0;
    document.createRange=()=>({selectNodeContents(){},setStart(node,n){offset=n}});
    const text={data:'猫、🐾。',length:5};
    const cue={textContent:'次へ ▸'};
    const surface={label:'次へ',getAttribute(){return this.label},setAttribute(_,v){this.label=v}};
    const reader={querySelector:q=>q==='.speech-box p'?{firstChild:text}:q==='.advance-cue'?cue:surface};
    revealLine(reader);pending(0);`);
  assert.equal(g.get('offset'),1);
  g.run('stepLine(1)');
  assert.equal(g.get('state.line'),0);
  assert.equal(g.get('window.CSS.highlights.size'),0);
  assert.equal(g.get('cue.textContent'),'次へ ▸');
  g.run('stepLine(1);revealLine(reader);pending(2000)');
  assert.equal(g.get('stopReveal===null'),true);
  g.run('revealLine(reader);toggleInstant(surface)');
  assert.equal(g.get('window.CSS.highlights.size'),0);
  assert.equal(open(g.storage).get('instantText'),true);
});

test('every investigation approach has a voiced exchange that survives save and replay',()=>{
 const game=open();
 for(const who of ['mio','ren','koga']){
  for(let visit=0;visit<2;visit++){
   for(const kind of ['eye','ear','heart']){
    const result=game.get(`(()=>{const [, ...story]=visits['${who}'][${visit}].outcomes['${kind}'];
      const turns=dialogueLines(['result',...story]);
      return {voices:[...new Set(turns.map(t=>t.voice))],length:turns.length};})()`);
    assert(result.voices.includes(who));
    assert(result.voices.includes('narrator'));
    assert(result.voices.length>=2 && result.length>=3);
   }
  }
 }
 game.run("begin();while(state.screen==='read')turnPage(1);investigate('mio');while(state.screen==='read')turnPage(1);play(state.hand[0]);");
 const expected=game.get('state.pages.map(dialogueLines)');
 const resumed=open(game.storage);resumed.run('resume()');
 assert.deepEqual(resumed.get('state.pages.map(dialogueLines)'),expected);
 assert.match(resumed.app.innerHTML,/人物メモ/);
});

test('identical words and quoted speech keep their authored speaker',()=>{
 const g=open();
 const text='「待って」と言いました。';
 const result=g.get(`dialogueLines(['窓際',hina('${text}'),me('${text}') ,n('${text}')])`);
 assert.deepEqual(result,['mio','shima','narrator'].map(voice=>({voice,text})));
});

test('the intended handover uses both clues and the invitation unlocks the reunion',()=>{
 const g=open();
 for(const [clues,title] of [[['names','tag'],'助手席のエビフライ'],[['names','tag','invite'],'全員、入った']]){
   const end=g.get(`handover({use:'messages',useFile:'names',person:'koga',personFile:'tag'},${JSON.stringify(clues)})`);
   assert.equal(end.title,title);
   assert(end.pages.every(p=>p.slice(1).every(line=>line.voice && line.text)));
 }
});
