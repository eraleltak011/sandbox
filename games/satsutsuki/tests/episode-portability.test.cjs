'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const chapter=require('../core/chapter'), validate=require('../core/validate-episode');
const prize=require('../episodes/01-prize/episode');
const fixture=require('./fixture-episode/episode');
const data=require('../psychology-battle/psych-data'), engine=require('../psychology-battle/state');
const labDialogue=require('../psychology-battle/dialogue');
const M=chapter(fixture), home='reading-room', archive='archive-room', q1='fixture-ask-catalog',q2='fixture-ask-signature';
const save=s=>JSON.stringify(s),restore=s=>M.clean(JSON.parse(save(s)));
const reduce=(s,id)=>{const next=M.reduce(s,id);assert.notEqual(next,s,id);return next;};
const drain=s=>{for(let i=0;s.scene&&i<30;i++)s=reduce(s,'advance');assert.equal(s.scene,null);return s;};
const walk=(s,id)=>drain(reduce(s,id));
const warm=()=>walk(walk(drain(M.fresh()),'inspect:catalog'),'travel:'+archive);
const snapshot=(st,retries=0)=>({version:1,st,retries,revision:1,closing:true});
const start=(s,q)=>{s=walk(s,'ask:'+q);const e=engine.start(s.psychology.active.scenario,'fixed',{shuffleSeed:2});return [M.saveBattle(s,snapshot(e)),e];};
const action=(e,id)=>id==='shuffle'?engine.shuffle(e):engine.settle(id==='ask'?engine.ask(e):engine.play(e,id));
const finish=(s,e,retries=0)=>M.finishBattle(M.saveBattle(s,snapshot(e,retries)),engine.summary(e));
test('both episode definitions and asset references validate; bad references are rejected with context',()=>{
  const assetExists=(group,p)=>fs.existsSync(path.join(__dirname,'..',group,p));
  assert.deepEqual(validate(prize,{assetExists}),[]);
  assert.deepEqual(validate(fixture,{assetExists}),[]);
  const bad={...fixture,rules:{...fixture.rules,interviews:[...fixture.rules.interviews,{...fixture.rules.interviews[0],
    entryScene:'not-there',scenario:'bad-match',unlock:{evidence:['missing-proof']},actor:'extra'}]}};
  const errors=validate(bad);
  for(const pattern of [/duplicate ID/,/not-there/,/bad-match/,/missing-proof/,/extra/])assert(errors.some(e=>pattern.test(e)));
  assert.throws(()=>data.registerEpisode({id:'broken-cards',scenarios:{x:{...fixture.battles.scenarios['fixture-catalog-battle'],id:'x',transitions:{}}}}),/hostile.*listen/);
});
test('a different case loads two battles for the same actor, with distinct lab prompts and reactions',()=>{
  const [a,b]=Object.values(fixture.battles.scenarios);
  assert.equal(a.actor,b.actor);assert.notEqual(a.id,b.id);
  assert.notEqual(a.threshold,b.threshold);
  assert.notDeepEqual(labDialogue.reaction(a.actor,'listen',{sceneId:a.id}),labDialogue.reaction(b.actor,'listen',{sceneId:b.id}));
  assert.deepEqual(fixture.battles.lab.series.ids,[a.id,b.id]);
  assert(data.episodes[fixture.id]);
});
test('different episode adds locations, prerequisites, three proofs, two wins, one deduction, one ending and resume',()=>{
  const boot=M.fresh();assert.equal(boot.location,home);assert.equal(M.life(boot),2);
  assert.notEqual(M.saveKey,prize.saveKey);
  const p=chapter(prize);assert.deepEqual(M.clean(p.fresh()),boot);
  assert.deepEqual(p.clean(boot),p.fresh());
  let s=warm();assert.deepEqual(M.actions(s,'interview').map(q=>q.id),['ask:'+q1]);
  s=walk(s,'inspect:paper');assert.deepEqual(M.actions(s,'interview').map(q=>q.id),['ask:'+q1]);
  for(const q of [q1,q2]){
    let e;[s,e]=start(s,q);assert.equal(restore(s).psychology.active.question,q);
    s=restore(s);
    const plan=engine.analyze(e);
    assert(plan.possible);e=plan.route.reduce(action,e);
    s=drain(finish(s,e));assert.equal(s.psychology.completed[q].result,'success');
  }
  assert(s.flags.includes('catalog-confirmed'));
  assert.deepEqual(s.files,['blue-catalog','rough-paper','signed-slip']);
  assert.equal(M.progress(s).evidenceTotal,3);
  assert(M.ready(s));s=reduce(s,'deduce:start');
  for(const id of ['deduce:choice:curator','deduce:file:rough-paper','deduce:file:signed-slip'])s=reduce(s,id);
  s=restore(reduce(s,'deduce:exit'));s=reduce(s,'deduce:start');
  assert.equal(s.puzzle.selected.length,2);
  s=drain(reduce(s,'deduce:submit'));assert.equal(s.done,true);assert.equal(restore(s).done,true);
});
test('fixture withdrawal and defeat use its own two-life ledger; failing awards neither evidence nor flags',()=>{
  let s=warm(),e;[s,e]=start(s,q1);
  const terminal=M.saveBattle(s,snapshot(engine.withdraw(e)));
  assert.equal(M.life(terminal),1);s=restore(terminal);assert.equal(M.life(s),1);
  s=M.saveBattle(s,snapshot(e,1));assert.equal(M.life(s),1);
  const lost=[...e.hand].find(id=>id!=='press')??e.hand[0];
  e=['ask',lost,'ask'].reduce(action,e);assert.equal(e.result,'failed');
  s=M.saveBattle(s,snapshot(e,1));assert(M.gameOver(s));assert(M.gameOver(restore(s)));
  assert(!s.psychology.completed[q1]);assert(!s.flags.includes('catalog-confirmed'));assert(!s.files.includes('signed-slip'));
});
