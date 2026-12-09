'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../prize/integration-state');
const E=require('../psychology-battle/state');
const Base=require('../prize/state');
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
function playBattle(st,q,outcome,{retry=false}={}){
  st=place(st,questionLocation[q]);
  st=open(st,'ask:'+q);
  const a=st.psychology.active;
  assert.equal(a.question,q);assert.equal(a.status,'battle');
  const opening=E.start(a.scenario,'fixed',{shuffleSeed:2789});
  let st0=M.saveBattle(st,snap(opening));
  if(retry){
    const failed=result(opening,'failed');
    st0=M.saveBattle(st0,snap(failed));
    assert.equal(st0.psychology.completed[q],undefined);
    st0=M.saveBattle(st0,snap(opening,{retries:1}));
  }
  const final=result(opening,outcome);
  st0=finish(st0,final,retry?1:0);
  assert.equal(st0.psychology.completed[q]?.result,outcome);
  assert.equal(st0.psychology.completed[q].retries,retry?1:0);
  assert.equal(M.finishBattle(st0,E.summary(final)),st0,'terminal callbacks are idempotent');
  if(q==='suzuPromise'&&outcome!=='success')assert(!st0.files.includes('promise'),'fact must be heard in fallback first');
  return exhaust(st0);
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
    assert(!st.offerPractice);
    assert.deepEqual(st.files,[]);
    assert.deepEqual(st.psychology.completed,{});
    st=toPlaza(st);
    st=evidence(st,'plaza');
    st=open(st,'ask:genSetup');
    const main=E.start(st.psychology.active.scenario);
    assert.deepEqual([main.trust,main.life,main.actionsLeft,main.shufflesLeft],[0,2,4,1]);
  }
});

test('all-success, all-failure, mixed and withdrawal routes clear all six clues, every deduction, and epilogue',()=>{
  const orders=[['plaza','stock','arcade'],['arcade','plaza','stock'],['stock','arcade','plaza']];
  for(const [scenario,answers] of Object.entries({
    allWin:['success','success','success'],allLose:['failed','failed','failed'],
    mixed:['success','withdrawn','failed'],allWithdraw:['withdrawn','withdrawn','withdrawn'],
  })){
    for(const [orderIndex,route] of orders.entries()){
      let st=toPlaza(M.fresh());
      for(const [local,loc] of route.entries()){
        st=evidence(st,loc,orderIndex%2===0);
        st=playBattle(st,questionForLocation[loc],answers[local],{retry:scenario==='allWin'&&loc==='plaza'});
        st=restore(st);
      }
      assert.deepEqual([...st.files].sort(),Object.keys(M.story.files).sort(),scenario);
      for(const q of Object.values(questionForLocation)){
        const outcome=st.psychology.completed[q].result;
        assert.equal(st.flags.includes(st.psychology.completed[q].actor+'Trust'),outcome==='success');
      }
      st=solve(st);
      assert(st.done,scenario);
      assert.equal(st.location,'office');
      assert.deepEqual(restore(st),st);
    }
  }
});

test('carry is distinct from trust and visibly reaches the warm payoff after unsuccessful asking',()=>{
  let st=toPlaza(M.fresh());
  st=evidence(st,'stock');st=playBattle(st,'wataruCrate','failed');
  assert(!st.flags.includes('wataruTrust'));
  assert(!st.flags.includes('wataruHelp'));assert(!st.flags.includes('wataruCarried'));
  st=act(st,'talk:wataruCarry');
  assert.equal(st.scene,'wataruCarry');
  assert(st.flags.includes('wataruHelp'));assert(!st.flags.includes('wataruCarried'));
  st=exhaust(restore(st));
  assert(st.flags.includes('wataruCarried'));
  assert(!M.actions(st,'talk').some(a=>a.id==='talk:wataruCarry'));
  st=evidence(st,'plaza');st=playBattle(st,'genSetup','failed');
  st=evidence(st,'arcade');st=playBattle(st,'suzuPromise','failed');
  st=solve(st);
  assert(st.backlog.some(x=>x.scene==='solveWataruCarryPayoff'));assert(st.done);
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
