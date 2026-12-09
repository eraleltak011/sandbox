'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../prize/integration-state');
const E=require('../psychology-battle/state');
const Base=require('./legacy/prize-state');
const restore=s=>M.clean(JSON.parse(JSON.stringify(s)));
const act=(s,id)=>M.reduce(s,id);
const exhaust=st=>{
  let remain=260;
  while(st.scene&&remain-->0){
    const next=act(st,'advance');assert.notEqual(next,st,st.scene);
    st=next;
  }
  assert(remain>0,'no cyclic dialogue');
  return st;
};
const open=(st,id)=>{const n=act(st,id);assert.notEqual(n,st,id);return exhaust(n);};
const toPlaza=st=>{
  st=exhaust(st);
  st=open(st,'ticket:left');st=open(st,'talk:plan');
  return open(st,'travel:plaza');
};
const place=(st,loc)=>st.location===loc?st:open(st,'travel:'+loc);
const questionLocation={genSetup:'plaza',suzuPromise:'arcade',wataruCrate:'stock'};
const questionForLocation={plaza:'genSetup',stock:'wataruCrate',arcade:'suzuPromise'};
const snap=(e,{retries=0,cursor=0,selected=null,closing=false}={})=>({version:1,st:e,cursor,selected,closing,revision:1,retries});
const eact=(e,id)=>id==='shuffle'?E.shuffle(e):E.settle(id==='ask'?E.ask(e):E.play(e,id));
const winner=e=>{
  const {route,possible}=E.analyze(e);
  assert(possible);
  return route.reduce(eact,e);
};
function result(e,outcome){
  if(outcome==='success')return winner(e);
  if(outcome==='withdrawn')return E.withdraw(e);
  e=eact(e,'ask');e=eact(e,e.hand.find(x=>x==='press')??e.hand[0]);e=eact(e,'ask');
  assert.equal(e.result,'failed');return e;
}
function finish(st,e,retries=0){
  st=M.saveBattle(st,snap(e,{retries}));
  return M.finishBattle(st,{...E.summary(e),retries});
}
function startHearing(st,q){
  st=place(st,questionLocation[q]);
  st=open(st,'ask:'+q);
  assert.equal(st.psychology.active.question,q);
  const opening=E.start(st.psychology.active.scenario,'fixed',{shuffleSeed:2789});
  return [M.saveBattle(st,snap(opening)),opening];
}
function playBattle(st,q,outcome,{retry=false}={}){
  const startingLife=M.life(st);
  let [current,opening]=startHearing(st,q);
  if(retry){
    current=M.saveBattle(current,snap(result(opening,'failed')));
    assert.equal(M.life(current),startingLife-1);
    assert.equal(current.psychology.completed[q],undefined);
    current=M.saveBattle(restore(current),snap(opening,{retries:1}));
  }
  const final=result(opening,outcome);
  current=finish(current,final,retry?1:0);
  const expectedLife=startingLife-Number(retry)-Number(outcome!=='success');
  assert.equal(M.life(current),expectedLife);
  assert.equal(current.psychology.completed[q]?.result,outcome==='success'?outcome:undefined);
  if(outcome==='success')assert.equal(current.psychology.completed[q].retries,retry?1:0);
  assert.equal(M.finishBattle(current,E.summary(final)),current,'terminal callbacks are idempotent');
  if(q==='suzuPromise'&&outcome!=='success')assert(!current.files.includes('promise'));
  return exhaust(current);
}
function evidence(st,loc,flip=false){
  st=place(st,loc);
  const route=loc==='plaza'?['inspect:tag','inspect:chip']:loc==='stock'?['inspect:crate','inspect:record']:['ask:suzuWitness'];
  for(const id of flip?route.reverse():route)st=open(st,id);
  return st;
}
function solve(st){
  assert(M.ready(st));st=act(st,'deduce:start');
  assert(st.puzzle);
  st=act(st,'deduce:choice:desk');st=act(st,'deduce:file:tag');st=act(st,'deduce:file:crate');st=act(st,'deduce:submit');
  assert.match(st.puzzle.feedback,/見直/);
  st=act(st,'deduce:exit');assert(st.puzzleDraft);st=restore(st);st=act(st,'deduce:start');assert.equal(st.puzzle.choice,'desk');
  st=act(st,'deduce:file:tag');st=act(st,'deduce:file:crate');
  for(const q of M.story.questions){
    st=act(st,'deduce:choice:'+q.answer);
    for(const key of q.evidence)st=act(st,'deduce:file:'+key);
    st=act(st,'deduce:submit');
  }
  return exhaust(st);
}

test('chapter, old main, V2 and B practice use isolated saves and never offer old card controls',()=>{
  assert.equal(new Set([M.saveKey,E.saveKey,Base.saveKey,'satsutsuki:missing-prize:card-system-v2:v1']).size,4);
  assert.deepEqual(M.clean({...Base.fresh(),hand:['cry']}),M.fresh());
  assert.deepEqual(M.clean({...Base.fresh(),v2:{deck:['cry','boast','joke']}}),M.fresh());
  const st=toPlaza(M.fresh());
  assert(!st.v2&&!st.hand&&!st.practice);
  assert(!M.story.cards);
  assert.deepEqual(M.actions(st,'prepare'),[]);assert.deepEqual(M.actions(st,'stock'),[]);
  for(const id of ['refill','play:cry','deck:start','ask:gen'])assert.equal(act(st,id),st);
});

test('the office offers optional practice with success, failure, explicit skip, and no resource carryover',()=>{
  for(const outcome of ['success','failed','withdrawn','skipped']){
    const fresh=exhaust(M.fresh());
    const offer=open(fresh,'talk:cards');
    assert(offer.offerPractice);
    let st=offer;
    if(outcome==='skipped'){
      st=act(st,'practice:decline');
      assert.equal(st.psychology.tutorial.result,'skipped');
    }else{
      st=open(st,'practice:start');
      const e=E.start('niina','fixed',{shuffleSeed:118});
      st=finish(st,result(e,outcome));
      assert.equal(st.psychology.tutorial.result,outcome);
      st=exhaust(st);
    }
    assert(!st.offerPractice);assert.equal(M.life(st),3);
    assert.deepEqual(st.files,[]);
    assert.deepEqual(st.psychology.completed,{});
    st=toPlaza(st);
    st=evidence(st,'plaza');
    st=open(st,'ask:genSetup');
    const main=E.start(st.psychology.active.scenario);
    assert.deepEqual([main.trust,main.life,main.actionsLeft,main.shufflesLeft],[0,2,4,1]);
  }
});

test('all wins, one retry, or two losses still let every route clear with six proofs and three wins',()=>{
  const orders=[['plaza','stock','arcade'],['arcade','plaza','stock'],['stock','arcade','plaza'],
    ['plaza','arcade','stock'],['arcade','stock','plaza'],['stock','plaza','arcade']];
  for(const route of orders){
    for(const mode of ['allWin','sameDealRetry','twoLosses']){
      let st=toPlaza(M.fresh());
      for(const [i,loc] of route.entries()){
        st=evidence(st,loc,i%2===0);
        if(mode==='twoLosses'&&i<2)st=restore(playBattle(st,questionForLocation[loc],'failed'));
        st=restore(playBattle(st,questionForLocation[loc],'success',{retry:mode==='sameDealRetry'&&i===0}));
      }
      assert.equal(M.life(st),({allWin:3,sameDealRetry:2,twoLosses:1})[mode]);
      assert.deepEqual([...st.files].sort(),Object.keys(M.story.files).sort());
      st=solve(st);
      assert(st.done);
      assert.equal(st.location,'office');
      assert.deepEqual(restore(st),st);
    }
  }
});

test('carry stays a separate choice, independent of trust, and reaches its payoff',()=>{
  let st=toPlaza(M.fresh());
  st=evidence(st,'stock');st=playBattle(st,'wataruCrate','failed');st=open(st,'ask:wataruWork');
  assert(!st.flags.includes('wataruTrust'));
  assert(!st.flags.includes('wataruHelp'));assert(!st.flags.includes('wataruCarried'));
  st=act(st,'talk:wataruCarry');
  assert.equal(st.scene,'wataruCarry');
  assert(st.flags.includes('wataruHelp'));assert(!st.flags.includes('wataruCarried'));
  st=exhaust(restore(st));
  assert(st.flags.includes('wataruCarried'));
  assert(!M.actions(st,'talk').some(a=>a.id==='talk:wataruCarry'));
  st=playBattle(st,'wataruCrate','success');
  st=evidence(st,'plaza');st=playBattle(st,'genSetup','success');
  st=evidence(st,'arcade');st=playBattle(st,'suzuPromise','success');
  st=solve(st);
  assert(st.backlog.some(x=>x.scene==='solveWataruCarryPayoff'));assert(st.done);
});

test('one in-battle miss is free; terminal failure is paid once before retry or exploration',()=>{
  let [st,e]=startHearing(evidence(toPlaza(M.fresh()),'plaza'),'genSetup');
  e=eact(e,'ask');
  st=restore(M.saveBattle(st,snap(e)));
  assert.equal(M.life(st),3);assert.equal(st.psychology.active.snapshot.st.life,1);
  e=eact(e,e.hand[0]);const pending=E.ask(e);
  st=restore(M.saveBattle(st,snap(pending)));
  assert.equal(st.psychology.active.snapshot.st.phase,'question');
  assert.equal(M.life(st),3);
  e=E.settle(pending);assert.equal(e.result,'failed');
  st=M.saveBattle(st,snap(e));
  assert.equal(M.life(st),2);
  st=restore(M.saveBattle(restore(st),snap(e)));
  assert.equal(M.life(st),2);
  const returned=restore(M.finishBattle(st,E.summary(e)));
  assert.equal(M.life(returned),2);
  assert.equal(returned.psychology.completed.genSetup,undefined);
  assert(!returned.flags.includes('genTrust'));assert.equal(returned.scene,null);
  assert(M.actions(returned,'interview').some(q=>q.id==='ask:genSetup'&&!q.disabled));
});

test('same-person and cross-person third losses are permanent game over until a fresh game',()=>{
  let st=evidence(toPlaza(M.fresh()),'plaza');
  let e;
  [st,e]=startHearing(st,'genSetup');
  const lost=result(e,'failed');
  for(let i=0;i<3;i++){
    if(i)st=M.saveBattle(st,snap(e,{retries:i}));
    st=restore(M.saveBattle(st,snap(lost,{retries:i})));
    assert.equal(M.life(st),2-i);
  }
  assert(M.gameOver(st));assert.equal(st.psychology.active,null);
  assert.equal(M.saveBattle(st,snap(e,{retries:3})),st);
  for(const action of ['travel:stock','ask:genSetup','deduce:start','advance','inspect:tag','talk:gen','battle:restart'])assert.equal(act(st,action),st);
  for(const menu of ['move','talk','inspect','interview','deduce'])assert.deepEqual(M.actions(st,menu),[]);
  assert.deepEqual(restore(st),st);
  assert.equal(M.life(M.fresh()),3);
  st=toPlaza(M.fresh());
  for(const [i,loc] of ['plaza','arcade','stock'].entries()){
    st=evidence(st,loc);st=restore(playBattle(st,questionForLocation[loc],i===1?'withdrawn':'failed'));
    assert.equal(M.life(st),2-i);
  }
  assert(M.gameOver(st));assert(!st.files.includes('promise'));
  assert.deepEqual(st.caseLife.losses.map(x=>x.question),['genSetup','suzuPromise','wataruCrate']);
});

test('canceling the lead-in is free; withdrawing supports retries with an independent case charge',()=>{
  let st=evidence(toPlaza(M.fresh()),'arcade');
  st=act(st,'ask:suzuPromise');
  st=act(st,'battle:cancel-entry');assert.equal(st.scene,null);assert.equal(M.life(st),3);
  let e;
  [st,e]=startHearing(st,'suzuPromise');
  st=restore(M.saveBattle(st,snap(E.withdraw(e))));
  assert.equal(M.life(st),2);assert(!st.files.includes('promise'));
  st=M.saveBattle(st,snap(e,{retries:1}));
  assert.equal(st.psychology.active.snapshot.retries,1);
  assert.deepEqual(st.psychology.active.snapshot.st.order,e.order);
  const won=winner(e);
  st=restore(M.saveBattle(st,snap(won,{retries:1})));
  const final=exhaust(M.finishBattle(st,E.summary(won)));
  assert.equal(M.life(final),2);
  assert.equal(final.files.filter(x=>x==='promise').length,1);
  assert(final.flags.includes('suzuTrust'));
  assert.equal(final.backlog.filter(x=>x.focus==='promise').length,1);
});

test('deduction requires both the six proofs and the three wins, including when restored',()=>{
  let st=toPlaza(M.fresh());
  for(const loc of ['plaza','arcade','stock'])st=evidence(st,loc);
  st=playBattle(st,'suzuPromise','success');
  assert.equal(st.files.length,6);assert(!M.ready(st));
  assert(M.actions(st,'deduce')[0].disabled);assert.equal(act(st,'deduce:start'),st);
  st=restore({...st,scene:'deduceReady',line:0});
  assert.equal(st.scene,null);
  for(const q of ['genSetup','wataruCrate'])st=playBattle(st,q,'success');
  assert(M.ready(st));
  const missing=restore({...st,files:st.files.filter(x=>x!=='chip')});
  assert(!M.ready(missing));assert.equal(act(missing,'deduce:start'),missing);
});

test('PR #46 legacy progress, proofs and finished routes survive without retroactive life charges',()=>{
  let st=toPlaza(M.fresh());
  for(const loc of ['plaza','arcade','stock'])st=evidence(st,loc);
  st=playBattle(st,'genSetup','success');
  const {caseLife,...old}=st;
  old.location='arcade';
  old.files=[...old.files,'promise'];
  old.puzzle={index:0,choice:'desk',selected:['tag'],feedback:''};
  const terminal=E.withdraw(E.start('suzu','fixed'));
  old.psychology={...old.psychology,completed:{...old.psychology.completed,suzuPromise:E.summary(terminal)}};
  const resumed=restore(old);
  assert.equal(M.life(resumed),3);assert(resumed.files.includes('promise'));
  assert(resumed.psychology.completed.genSetup);assert(!resumed.psychology.completed.suzuPromise);
  assert.equal(resumed.puzzle,null);assert.equal(resumed.puzzleDraft.choice,'desk');
  assert.equal(act(resumed,'deduce:start'),resumed);
  assert(M.actions(resumed,'interview').some(q=>q.id==='ask:suzuPromise'&&!q.disabled));
  let retry=playBattle(resumed,'suzuPromise','success');
  retry=playBattle(retry,'wataruCrate','success');
  assert.equal(act(retry,'deduce:start').puzzle.choice,'desk');
  const finished=restore({...old,done:true,puzzle:null,location:'office'});
  assert(finished.done);assert.equal(M.life(finished),3);assert(finished.files.includes('promise'));
  const active=restore({...old,puzzle:null,psychology:{...old.psychology,active:{question:'suzuPromise',status:'battle',snapshot:snap(terminal)}}});
  assert.equal(active.psychology.active,null);assert.equal(M.life(active),3);
});

test('intel unlocks by evidence, not deck setup; acknowledgment, notes and actual beats survive reload',()=>{
  let st=exhaust(M.fresh());
  assert.equal(M.intel(st).questions.length,0);
  st=toPlaza(st);
  const visible=M.intel(st);
  assert.deepEqual(visible.questions.map(x=>x.id),['genSituation','wataruWork','suzuWitness']);
  assert(!visible.questions.some(x=>x.id==='genSetup'));
  assert(visible.unread.destinations.includes('stock'));
  const after=act(st,'ask:genSituation');
  assert.equal(after.scene,'psychGenSituation');
  assert(!M.intel(after).notes.some(x=>x.id==='morning'));
  st=exhaust(after);
  assert(st.psychology.completed.genSituation===true);
  assert(M.intel(st).notes.some(x=>x.id==='morning'));
  const before=st;
  st=open(st,'inspect:tag');
  let events=M.intelEvents(before,st);
  assert(events.some(x=>x.kind==='files'));
  assert(events.some(x=>x.kind==='questions'&&x.lines.some(s=>s.includes('留め具'))));
  assert(M.intel(st).unread.questions.includes('genSetup'));
  st=M.readIntel(st,'questions',['genSetup']);
  assert(!M.intel(st).unread.questions.includes('genSetup'));
  st=restore(st);
  assert(!M.intel(st).unread.questions.includes('genSetup'));
  assert(M.intel(st).unread.files.includes('tag'));
  assert.equal(st.backlog.some(x=>x.scene==='plazaTag'&&x.marks?.clue),true);
  const inspectionAgain=open(st,'inspect:tag');
  assert.equal(M.intelEvents(st,inspectionAgain).some(x=>x.kind==='files'),false);
  st=open(place(st,'stock'),'ask:wataruWork');
  assert(M.intel(st).people.some(x=>x.id==='wataruWork'));
  assert(!M.intel(st).notes.some(x=>x.id==='promise'));
  assert.deepEqual(restore(st),st);
});

test('battle persistence is atomic across staged beats, shuffle, fail, and result confirmation; invalid version restarts one battle',()=>{
  let st=evidence(toPlaza(M.fresh()),'plaza');
  st=act(st,'ask:genSetup');st=restore(st);
  assert.equal(st.psychology.active.status,'entry');
  st=exhaust(st);
  const e=E.start('gen','fixed',{shuffleSeed:852});
  st=M.saveBattle(st,snap(e,{selected:'joke'}));
  assert.equal(restore(st).psychology.active.snapshot.selected,'joke');
  assert.equal(act(st,'travel:stock'),st);
  assert.equal(M.finishBattle(st,{scenario:'gen',actor:'gen',result:'success'}),st);
  const pending=E.play(e,'joke');
  st=M.saveBattle(st,snap(pending,{cursor:1}));
  assert.equal(restore(st).psychology.active.snapshot.st.phase,'reaction');
  const staged=M.recordBattleBeat(st,{who:'gen',text:'テストの台詞',sceneId:'gen',marks:{clue:['台詞']}});
  assert.equal(restore(staged).psychology.active.staged,null);
  const afterCard=E.settle(pending);
  st=M.saveBattle(staged,snap(afterCard));
  assert.equal(restore(st).psychology.active.beats.length,1);
  const shuffled=E.shuffle(afterCard);
  st=M.saveBattle(st,snap(shuffled));
  assert.deepEqual(restore(st).psychology.active.snapshot.st,shuffled);
  const miss=E.ask(shuffled);assert(!miss.pending.success);
  st=M.saveBattle(st,snap(E.settle(miss)));
  assert.equal(restore(st).psychology.active.snapshot.st.life,1);
  const newer=JSON.parse(JSON.stringify(st));
  newer.psychology.active.snapshot.st.rulesVersion=1000;
  const rescued=M.clean(newer);
  assert.deepEqual(rescued.files,st.files);assert.equal(rescued.psychology.active.snapshot,null);
  assert(rescued.psychology.active.restarted);
  const victory=winner(E.settle(miss));
  st=M.saveBattle(st,snap(victory));
  st=restore(st);
  assert.equal(st.psychology.active.snapshot.st.result,'success');
  assert(!st.flags.includes('genTrust'));
  st=M.finishBattle(st,E.summary(victory));
  assert(st.flags.includes('genTrust'));
  assert.equal(st.backlog.filter(x=>x.scene==='psychology'&&x.question==='genSetup'&&x.marks?.clue).length,1);
  assert.deepEqual(restore(st),st);
});

test('an incompatible retry snapshot can restart only the encounter, not evade its previous charge',()=>{
  let [st,e]=startHearing(evidence(toPlaza(M.fresh()),'plaza'),'genSetup');
  const loss=result(e,'failed');
  st=M.saveBattle(st,snap(loss));
  assert.equal(act(st,'battle:restart'),st,'no silent restart from a terminal result');
  st=M.saveBattle(st,snap(e,{retries:1}));
  const bad=JSON.parse(JSON.stringify(st));
  bad.psychology.active.snapshot.st.rulesVersion=999;
  st=restore(bad);
  assert.equal(M.life(st),2);
  assert.equal(st.psychology.active.snapshot,null);
  const next=M.saveBattle(M.saveBattle(st,snap(e)),snap(loss));
  assert.equal(M.life(next),1);
  assert.notEqual(next.caseLife.losses[0].attempt,next.caseLife.losses[1].attempt);
});

test('unsuccessful inquiry exits no longer generate special story scenes or the substitute testimony',()=>{
  assert(!Object.hasOwn(M.story.scenes,'psychSuzuFallback'));
  const st=playBattle(evidence(toPlaza(M.fresh()),'arcade'),'suzuPromise','withdrawn');
  assert(!st.flags.includes('suzuTrust'));assert(!st.files.includes('promise'));
  assert(!M.intel(st).notes.some(x=>x.id==='promise'));
  assert(M.intel(st).questions.some(q=>q.id==='suzuPromise'&&!q.done));
});
