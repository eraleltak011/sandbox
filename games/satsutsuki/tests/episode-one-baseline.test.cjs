'use strict';
// Replays real public chapter actions. The refresh command belongs to the pinned
// pre-refactor checkout, not to the refactored implementation. See fixtures/README.md.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const path=require('node:path');
const test=require('node:test');
const fs=require('node:fs');
const {brotliCompressSync,brotliDecompressSync}=require('node:zlib');
const source=process.env.SATSUTSUKI_BASELINE_SOURCE||path.resolve(__dirname,'..');
const M=require(path.join(source,'prize/integration-state'));
const E=require(path.join(source,'psychology-battle/state'));
const D=require(path.join(source,'psychology-battle/dialogue'));
const fixturePath=path.join(__dirname,'fixtures','episode-one-baseline.json.br.base64');
const stable=(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?
  Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])):value;
const bytes=x=>JSON.stringify(x,stable);
const hash=x=>createHash('sha256').update(bytes(x)).digest('hex');
const pin='51260c79bf19e6c0bc17acb41eabd38e3fb2f2b1';

function battleDialogue(){
  const context=(st,event=st.pending)=>({...event,sceneId:st.scenario,history:st.history,
    lives:event?.lifeAfter??st.life,failures:st.failures,actionsLeft:st.actionsLeft,
    remainingActions:st.actionsLeft,trust:st.trust,trustAfter:event?.trustAfter??st.trust,previousCard:st.used.at(-1)});
  const catalog={};
  for(const actor of ['niina','gen','suzu','wataru']){
    const initial=E.start(actor);
    const texts=[D.intro(actor,actor),D.question(actor,context(E.ask(initial)))];
    for(const mind of ['hostile','neutral','friendly']){
      for(const card of E.ids){
        const st=E.start(actor,'fixed',{order:[card,...E.ids.filter(id=>id!==card)],config:{initial:mind,initialTrust:2}});
        texts.push(D.idle(actor,mind,context(st)),D.reaction(actor,card,context(E.play(st,card))));
      }
    }
    const won=E.analyze(initial).route.reduce((st,id)=>{
      const next=id==='shuffle'?E.shuffle(st):id==='ask'?E.ask(st):E.play(st,id);
      if(id==='ask')texts.push(D.question(actor,context(next)));
      return E.settle(next);
    },initial);
    const withdrew=E.withdraw(initial);
    texts.push(D.ending(actor,'success',context(won)),D.ending(actor,'withdrawn',context(withdrew)));
    catalog[actor]=hash(texts);
  }
  return catalog;
}

function replay(){
  const states={}, traces={}, restored={};
  let st, trace;
  function observe(label,before){
    const frame={
      current:st, life:M.life(st), ready:M.ready(st), progress:M.progress(st), intel:M.intel(st),
      actions:Object.fromEntries(['opening','inspect','talk','interview','move','deduce','offer'].map(menu=>[menu,M.actions(st,menu)])),
      events:before?M.intelEvents(before,st):[],
    };
    trace.push([label,hash(frame).slice(0,32)]);
  }
  function start(id){
    trace=traces[id]=[];
    st=M.fresh();
    observe('fresh');
  }
  function step(label,fn){
    const before=st;
    st=fn(st);
    assert.notEqual(st,before,label);
    observe(label,before);
  }
  const action=id=>step(id,st=>M.reduce(st,id));
  function drain(){
    let n=0;
    while(st.scene){assert(++n<100,st.scene);action('advance');}
  }
  const open=id=>{action(id);drain();};
  function snap(label,data=st){
    assert(!Object.hasOwn(states,label),label);
    states[label]=JSON.parse(JSON.stringify(data));
    const clean=M.clean(states[label]);
    restored[label]=hash(clean);
  }
  function reload(){
    st=M.clean(JSON.parse(JSON.stringify(st)));
    observe('reload');
  }
  function travel(id){if(st.location!==id)open('travel:'+id);}
  function inspectAndTalk(){
    for(const menu of ['inspect','talk']){
      // All visible ordinary actions exactly once; no automatic exploration in production.
      for(const {id} of M.actions(st,menu).filter(x=>!x.disabled&&!x.done))open(id);
    }
  }
  function hearing(question){
    open('ask:'+question);assert.equal(st.psychology.active.question,question);
    return E.start(st.psychology.active.scenario,'fixed',{shuffleSeed:2789});
  }
  function battle(e,options={}){
    const payload={version:1,st:e,cursor:0,selected:null,closing:false,revision:1,retries:0,...options};
    step('battle-snapshot:'+e.phase+':'+payload.retries,st=>M.saveBattle(st,payload));
  }
  function win(e,retries=0){
    const {route,possible}=E.analyze(e);assert(possible);
    let work=e;
    for(const id of route){
      // Committed engine phases and real dialogue are both included in the separate static
      // dialogue catalog regression; these traces record rule states and presentation transitions.
      work=id==='shuffle'?E.shuffle(work):E.settle(id==='ask'?E.ask(work):E.play(work,id));
      battle(work,{retries});
    }
    assert.equal(work.result,'success');
    step('confirm:success',st=>M.finishBattle(st,E.summary(work)));
    drain();
  }
  function deduction(){
    assert(M.ready(st));
    action('deduce:start');
    action('deduce:choice:desk');
    action('deduce:file:tag');
    snap('puzzle-in-progress');
    action('deduce:file:crate');
    action('deduce:submit');
    assert.match(st.puzzle.feedback,/見直/);
    action('deduce:exit');snap('puzzle-draft');reload();action('deduce:start');
    action('deduce:file:tag');action('deduce:file:crate');
    for(const q of M.story.questions){
      action('deduce:choice:'+q.answer);
      for(const proof of q.evidence)action('deduce:file:'+proof);
      action('deduce:submit');
    }
    drain();assert(st.done);
  }

  start('tutorial-retry-withdraw-investigation-to-finale');
  action('advance');snap('opening');reload();drain();
  open('inspect:kettle');open('inspect:desk');open('talk:office');open('talk:office');
  open('talk:plan');open('ticket:left');open('talk:cards');snap('tutorial-offer');
  action('practice:start');const practice=E.start('niina','fixed',{shuffleSeed:2789});
  battle(practice);win(practice);
  travel('plaza');inspectAndTalk();open('ask:genSituation');
  step('ack:genSetup',st=>M.readIntel(st,'questions',['genSetup']));
  action('ask:genSetup');snap('hearing-lead-in');
  action('battle:cancel-entry');
  let e=hearing('genSetup');battle(e);
  const pending=E.play(e,e.hand[0]);battle(pending,{cursor:1});
  snap('mid-card-reaction');reload();
  battle(E.settle(pending));
  const withdrawn=E.withdraw(E.settle(pending));
  battle(withdrawn);
  snap('withdrawn-before-result-confirmation');reload();
  battle(e,{retries:1});snap('retry-in-progress');reload();win(e,1);
  travel('office');open('talk:case');
  travel('arcade');inspectAndTalk();open('ask:suzuWitness');
  e=hearing('suzuPromise');battle(e);win(e);
  travel('stock');inspectAndTalk();open('ask:wataruWork');
  open('talk:wataruCarry');
  e=hearing('wataruCrate');battle(e);win(e);deduction();
  snap('ending-cleared');reload();

  start('skip-practice-right-ticket-three-defeats');
  drain();open('talk:cards');action('practice:decline');
  open('ticket:right');open('talk:plan');travel('plaza');inspectAndTalk();
  e=hearing('genSetup');battle(e);
  let legacy;
  for(let retries=0;retries<3;retries++){
    if(retries)battle(e,{retries});
    const miss=E.settle(E.ask(e));battle(miss,{retries});
    const played=E.settle(E.play(miss,miss.hand[0]));battle(played,{retries});
    const loss=E.settle(E.ask(played));assert.equal(loss.result,'failed');
    battle(loss,{retries});
    if(retries===0){
      snap('defeated-before-result-confirmation');
      const {caseLife:_,...old}=st;legacy=old;
    }
  }
  snap('game-over');reload();assert(M.gameOver(st));
  snap('pre-case-life-save-with-terminal-loss',legacy);
  return {pin,saveKey:M.saveKey,story:hash(M.story),dialogue:battleDialogue(),states,restored,traces};
}

if(process.argv.includes('--write-golden')){
  assert(process.env.SATSUTSUKI_BASELINE_SOURCE,'supply the clean archived baseline');
  const packed=brotliCompressSync(JSON.stringify(replay())).toString('base64');
  fs.writeFileSync(fixturePath,packed.match(/.{1,100}/g).join('\n')+'\n');
}else{
  const golden=JSON.parse(brotliDecompressSync(Buffer.from(fs.readFileSync(fixturePath,'utf8'),'base64')));
  test('first episode keeps the complete merged story data and exact save namespace',()=>{
    assert.equal(golden.pin,pin);
    assert.equal(M.saveKey,golden.saveKey);
    assert.equal(hash(M.story),golden.story);
  });
  test('first episode battle dialogue catalog preserves reactions, idle lines and testimony',()=>{
    assert.deepEqual(battleDialogue(),golden.dialogue);
  });
  for(const [label,raw] of Object.entries(golden.states)){
    test('loads saved first-episode state: '+label,()=>{
      assert.equal(hash(M.clean(raw)),golden.restored[label]);
    });
  }
  test('real first-episode actions preserve every baseline state, menu and notification',()=>{
    const actual=replay().traces;
    for(const [name,trace] of Object.entries(golden.traces)){
      assert.equal(actual[name].length,trace.length,name);
      for(const [i,expected] of trace.entries())assert.deepEqual(actual[name][i],expected,`${name} step ${i+1} (${expected[0]})`);
    }
  });
}
