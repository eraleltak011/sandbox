const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const source=file=>readFileSync(path.join(__dirname,'..',file),'utf8');
const key='satsutsuki-stage:case1:v1';
function open(storage=new Map()){
  const app={innerHTML:''};
  const ctx=vm.createContext({
    document:{querySelector:q=>q==='#app'?app:null},
    window:{scrollTo(){}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
  });
  for(const file of ['dialogue.js','case.js','reader-effects.js','cards-ui.js','app.js'])vm.runInContext(source(file),ctx,{filename:file});
  const run=js=>vm.runInContext(js,ctx), get=js=>JSON.parse(run('JSON.stringify('+js+')'));
  return {run,get,app,storage};
}
test('opening creates a recoverable reading checkpoint and visible separate background/actors',()=>{
 const first=open();assert.match(first.app.innerHTML,/事件簿を開く/);first.run('begin();turnPage(1)');
 assert.equal(first.get('state.page'),1);
 assert.match(first.app.innerHTML,/assets\/bg\/cafe\.webp/);
 assert.match(first.app.innerHTML,/assets\/cast\/shima\/neutral\.webp/);
 assert.match(first.app.innerHTML,/assets\/cast\/niina\/neutral\.webp/);
 const second=open(first.storage);assert.match(second.app.innerHTML,/捜査を再開する/);
 second.run('resume()');assert.equal(second.get('state.page'),1);
 second.run('turnPage(1); turnPage(1);');assert.equal(second.get('state.screen'),'map');
});
test('an unconfirmed card does not spend a visit; selected evidence and hand survive reload',()=>{
 const first=open();first.run("begin();turnPage(1);turnPage(1);turnPage(1);investigate('ren');turnPage(1);turnPage(1);");
 const hand=first.get('state.hand');assert.equal(hand.length,3);
 assert.match(first.app.innerHTML,/scene-radio/);assert.match(first.app.innerHTML,/portrait-ren/);
 first.run('selectCard(state.hand[0]);selectEvidence("report")');
 assert.equal(first.get('state.left'),4);assert.match(first.app.innerHTML,/切る札/);assert.match(first.app.innerHTML,/救急隊の引継ぎ/);
 const resumed=open(first.storage);resumed.run('resume()');
 assert.deepEqual(resumed.get('state.hand'),hand);assert.equal(resumed.get('state.selectedCard'),hand[0]);
 assert.equal(resumed.get('state.selectedFile'),'report');resumed.run('confirmCard()');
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
 assert.equal(get('new Set([...state.hand,...state.reserve,...state.deck,...state.discard,...state.spent]).size'),6);
});
test('complete four investigations, resume deduction, and retry without losing evidence',()=>{
 const g=open();
 g.run(`begin();turnPage(1);turnPage(1);turnPage(1);
 for(const k of ['mio','ren','koga','ren']){
  investigate(k);turnPage(1);turnPage(1);
  if(state.hand.length!==3||state.hand.some(index=>state.spent.includes(index)))throw Error('Invalid hand');
  selectCard(state.hand[0]);confirmCard();turnPage(1);turnPage(1);
 }`);
 assert.equal(g.get('state.screen'),'deduce');assert.equal(g.get('state.left'),0);
 assert.equal(g.get('new Set(state.spent).size'),4);
 const reopened=open(g.storage);reopened.run('resume()');
 assert.equal(reopened.get('state.screen'),'deduce');
 assert.deepEqual(reopened.get('state.spent'),g.get('state.spent'));
 const before=reopened.get('state.clues');
 reopened.run("choose('sound','broadcast');choose('soundFile','report');choose('person','koga');choose('personFile','report');finish();turnPage(1);turnPage(1);");
 assert.equal(reopened.get('state.screen'),'end');assert.match(reopened.app.innerHTML,/同じ資料でもう一度推理する/);
 reopened.run('deduce()');assert.deepEqual(reopened.get('state.clues'),before);assert.equal(reopened.get('state.answer.sound'),null);
 reopened.run('restart()');assert.equal(g.storage.has(key),false);
});

test('an old checkpoint removes a previously used card even if it was dealt again',()=>{
 const g=open();
 g.run("begin();while(state.screen==='read')turnPage(1);investigate('mio');while(state.screen==='read')turnPage(1);play(state.hand[0]);while(state.screen==='read')turnPage(1);investigate('ren');while(state.screen==='read')turnPage(1);");
 const legacy=JSON.parse(g.storage.get(key));
 const spent=legacy.spent[0];
 legacy.discard.push(legacy.hand[0]);
 legacy.hand[0]=legacy.selectedCard=spent;
 delete legacy.spent;
 g.storage.set(key,JSON.stringify(legacy));
 const reopened=open(g.storage);
 reopened.run('resume()');
 assert.deepEqual(reopened.get('state.spent'),[spent]);
 assert.equal(reopened.get('state.hand.length'),3);
 assert.equal(reopened.get('state.hand.includes(state.spent[0])'),false);
 assert.equal(reopened.get('state.selectedCard'),null);
 assert.match(reopened.app.innerHTML,/使用済み 1 \/ 6 枚/);
 reopened.run('state.editing=true;exchange(state.spent[0]);play(state.spent[0])');
 assert.equal(reopened.get('state.film'),2);
 assert.equal(reopened.get('state.left'),3);
});

test('invalid state is rejected; saved narrative strings are escaped',()=>{
 const first=open();first.run('begin();');
 const d=JSON.parse(first.storage.get(key));
 d.pages[0][0]='<img src=x onerror=alert(1)>';first.storage.set(key,JSON.stringify(d));
 const second=open(first.storage);second.run('resume()');assert.match(second.app.innerHTML,/&lt;img src=x/);assert.doesNotMatch(second.app.innerHTML,/<img src=x/);
 d.hand=[0];first.storage.set(key,JSON.stringify(d));
 const third=open(first.storage);assert.doesNotMatch(third.app.innerHTML,/捜査を再開する/);
});
test('starting again never overwrites a checkpoint before confirmation',()=>{
 const g=open();g.run('begin();turnPage(1)');
 const save=g.storage.get(key), reopened=open(g.storage);
 reopened.run('requestNewCase()');assert.match(reopened.app.innerHTML,/途中の捜査が置き換わります/);
 assert.equal(g.storage.get(key),save);
 reopened.run('cancelNewCase();resume()');assert.equal(reopened.get('state.page'),1);
 const newRun=open(g.storage);newRun.run('requestNewCase();begin()');
 assert.equal(newRun.get('state.page'),0);assert.notEqual(g.storage.get(key),save);
});

test('the dialogue surface advances a single line, restores it, and steps back across beats',()=>{
 const g=open();
 g.run('begin()');
 assert.match(g.app.innerHTML,/onclick="stepLine\(1\)"/);
 assert.doesNotMatch(g.app.innerHTML,/こちら夜灯/);
 g.run('stepLine(1)');
 assert.match(g.app.innerHTML,/nameplate">街頭放送<\/strong>\s*<p aria-hidden="true">こちら夜灯/);
 const resumed=open(g.storage);
 resumed.run('resume()');
 assert.equal(resumed.get('state.line'),1);
 assert.match(resumed.app.innerHTML,/こちら夜灯/);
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
 assert.match(reopened.app.innerHTML,/救急車が店主を運び出した/);
});

test('the focus follows the voice in both directions and keeps listeners in the scene during narration',()=>{
 const g=open();
 g.run('begin()');
 assert.equal(g.get('readingFrame().mode'),'narration');
 g.run('stepLine(1)');
 assert.equal(g.get('readingFrame().mode'),'offstage');
 g.run('while(readingFrame().voice!=="niina")stepLine(1)');
 assert.match(g.app.innerHTML,/is-speaking portrait-niina/);
 g.run("startReading([['表情',shima('どこだ？','confused'),niina('見つけました','beaming'),n('雨が止んだ。')]],'opening','進む')");
 assert.match(g.app.innerHTML,/assets\/cast\/shima\/confused\.webp/);
 g.run('stepLine(1)');
 assert.match(g.app.innerHTML,/assets\/cast\/niina\/beaming\.webp/);
 assert.match(g.app.innerHTML,/assets\/cast\/shima\/neutral\.webp/);
 const resumed=open(g.storage);
 resumed.run('resume()');
 assert.match(resumed.app.innerHTML,/assets\/cast\/niina\/beaming\.webp/);
 resumed.run('stepLine(-1)');
 assert.match(resumed.app.innerHTML,/assets\/cast\/shima\/confused\.webp/);
 assert.equal(g.get("portraitPath('shima','../other')"),'assets/cast/shima/neutral.webp');
 g.run('startReading([["会話","「そこ、見てもいいか。」「音がして、戻ったら倒れてた」雨が止んだ。"]],"opening","進む")');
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
    window.matchMedia=()=>({matches:false});
    globalThis.performance={now:()=>0};
    let pending;
    globalThis.requestAnimationFrame=fn=>{pending=fn;return 1};
    globalThis.cancelAnimationFrame=()=>{pending=null};
    document.createTextNode=data=>({data});
    document.createElement=()=>({textContent:''});
    const paragraph={textContent:'が、👩‍👩‍👦。',replaceChildren(visible,hidden){this.visible=visible;this.hidden=hidden}};
    const cue={textContent:'次へ ▸'};
    const surface={label:'次へ',getAttribute(){return this.label},setAttribute(_,v){this.label=v}};
    const reader={querySelector:q=>q==='.speech-box p'?paragraph:q==='.advance-cue'?cue:surface};
    revealLine(reader);`);
  assert.equal(g.get('paragraph.visible.data'),'が');
  g.run('pending(23)');
  assert.equal(g.get('paragraph.visible.data'),'が、');
  g.run('pending(97)');
  assert.equal(g.get('paragraph.hidden.textContent'),'👩‍👩‍👦。');
  g.run('pending(98)');
  assert.equal(g.get('paragraph.visible.data'),'が、👩‍👩‍👦');
  g.run('stepLine(1)');
  assert.equal(g.get('state.line'),0);
  assert.equal(g.get('paragraph.textContent'),'が、👩‍👩‍👦。');
  assert.equal(g.get('stopReveal===null'),true);
  assert.equal(g.get('cue.textContent'),'次へ ▸');
  g.run('stepLine(1);revealLine(reader);pending(23);pending(98);pending(121)');
  assert.equal(g.get('stopReveal===null'),true);
  g.run('revealLine(reader);toggleInstant(surface);revealLine(reader)');
  assert.equal(g.get('stopReveal===null'),true);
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
 assert.match(resumed.app.innerHTML,/人物手帳/);
});

test('identical words and quoted speech keep their authored speaker',()=>{
 const g=open();
 const text='「待って」と言いました。';
 const result=g.get(`dialogueLines(['窓際',mio('${text}'),shima('${text}'),n('${text}')])`);
 assert.deepEqual(result,['mio','shima','narrator'].map(voice=>({voice,text})));
});

test('a saved interview with legacy speaker tags restores the speaker and line',()=>{
 const g=open();
 g.run('begin()');
 const save=JSON.parse(g.storage.get(key));
 save.pages=[['以前の会話','雨。そこへ二人。','【mio】「見えました」【shima】「どこから？」']];
 save.line=2;
 g.storage.set(key,JSON.stringify(save));
 const next=open(g.storage);
 next.run('resume()');
 assert.equal(next.get('readingFrame().voice'),'shima');
 assert.equal(next.get('readingFrame().text'),'どこから？');
});
