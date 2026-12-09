'use strict';

// The retired coordinate/heat checks are preserved with the beta engine at 5b274e0.
// Its cutoff, two-stage truth, coordinate clamping and preview expectations do not
// describe A: this suite tests categorical transitions and the new explicit ask.
const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('../psychology-battle/state');
const {ids,cards,states,characters,scenarios,start,ask,canAsk,play,preview,settle,withdraw,clean,summary,balance}=m;
const act=(s,id)=>settle(id==='ask'?ask(s):play(s,id));
const run=(s,...steps)=>steps.reduce(act,s);
const reload=s=>clean(JSON.parse(JSON.stringify(s)));

test('scenarios use complete categorical data without old coordinate or goal windows',()=>{
  assert.deepEqual(ids,['listen','wait','press','soothe','joke','boast']);
  assert.deepEqual(Object.keys(characters),['niina','gen','suzu','wataru']);
  assert.deepEqual(Object.keys(scenarios),['niina','gen','suzu','wataru']);
  for(const [id,scenario] of Object.entries(scenarios)){
    assert.equal(scenario.id,id);
    assert(characters[scenario.actor]);
    assert.equal(scenario.initial,'neutral');
    assert(!scenario.success.includes('neutral'));
    assert(scenario.states.includes(scenario.failure));
    for(const state of scenario.states){
      assert(states[state]);assert.deepEqual(Object.keys(scenario.transitions[state]),ids);
      for(const card of ids)assert(scenario.states.includes(scenario.transitions[state][card]));
    }
    const s=start(id);
    assert.equal(s.life,2);assert.equal(s.hand.length,3);assert.equal(s.draw.length,3);
    for(const prop of ['position','stage','heat','closeness','goals'])assert(!Object.hasOwn(s,prop));
    assert.deepEqual([...new Set(s.order)].sort(),[...ids].sort());
    for(const card of Object.values(cards))assert(!Object.hasOwn(card,'effect'));
  }
  assert.notEqual(m.saveKey,'satsutsuki:psychology-battle:beta:v1');
  assert.notEqual(m.saveKey,'satsutsuki:missing-prize:card-system-v2:v1');
  assert.equal(clean({actor:'gen',position:{heat:3,closeness:1},stage:1}),null);
});

test('all four fixed tutorials have at least two routes; a good state alone never grants truth',()=>{
  const paths={
    niina:[['wait','listen'],['soothe','listen']],
    gen:[['joke','listen'],['boast','press']],
    suzu:[['boast','listen'],['wait','listen']],
    wataru:[['listen','wait'],['joke','listen']],
  };
  for(const [who,routes] of Object.entries(paths)){
    for(const path of routes){
      const a=run(start(who),...path);
      assert.equal(a.phase,'ready');assert.equal(a.result,null);
      assert.equal(a.life,2);assert.equal(a.used.length,2);
      const pending=ask(a);
      assert.equal(pending.pending.success,true);
      assert.equal(pending.result,null);
      assert.equal(ask(pending),pending);
      const won=settle(pending);
      assert.equal(won.result,'success');assert.equal(summary(won).successPsyche,a.psyche);
      assert.deepEqual(won.used,path);assert.deepEqual(won.hand,a.hand);
    }
  }
});

test('extra card loses the opportunity; identical cards depend on psyche, person and interview overrides',()=>{
  const s=run(start('gen'),'joke','listen');
  assert.equal(s.psyche,'resolve');
  assert.equal(ask(s).pending.success,true);
  const worsened=run(s,'press');
  assert.equal(worsened.psyche,'resistance');
  assert.equal(ask(worsened).pending.success,false);
  const order=['joke','listen','boast','soothe','press','wait'];
  assert.notEqual(preview(start('gen','fixed',{order}),'joke').to,preview(start('suzu','fixed',{order}),'joke').to);
  const config={initial:'wary',life:3,failure:'wary',success:['neutral','regret'],transitions:{wary:{joke:'regret'}}};
  const special=start('gen','fixed',{order,config});
  assert.equal(special.life,3);assert.equal(special.psyche,'wary');
  assert.deepEqual(special.config.success,['regret']);
  assert.equal(preview(special,'joke').to,'regret');
  config.transitions.wary.joke='resolve';
  assert.equal(preview(special,'joke').to,'regret'); // engine snapshots published/configured data.
});

test('miss spends only one life, locks re-questioning, and a resolved card reopens the question',()=>{
  for(const scenario of Object.keys(scenarios)){
    const s=start(scenario), pending=ask(s);
    assert.equal(pending.pending.success,false);
    assert.equal(pending.life,1);
    assert.equal(ask(pending),pending);
    const failed=settle(pending);
    assert.equal(failed.psyche,scenarios[scenario].failure);
    assert.equal(failed.phase,'ready');assert.equal(failed.life,1);
    assert(!canAsk(failed));assert.equal(ask(failed),failed);
    assert.deepEqual(failed.hand,s.hand);
    assert.deepEqual(reload(failed),failed);
    const restoring=play(failed,failed.hand[0]);
    assert(!canAsk(restoring));assert(canAsk(settle(restoring)));
  }
  const s=run(start('gen'),'ask','press','ask');
  assert.equal(s.result,'failed');assert.equal(s.reason,'lives');assert.equal(s.life,0);
});

test('sixth card still leaves one question; a missed last chance ends if cardless, a good one wins',()=>{
  const order=['joke','listen','boast','press','soothe','wait'];
  const a=run(start('gen','fixed',{order,config:{success:['resolve']}}),...order);
  assert.equal(a.phase,'ready');assert.equal(a.used.length,6);
  assert.deepEqual(a.hand,[]);assert.deepEqual(a.draw,[]);
  assert.equal(play(a,order[0]),a);assert(canAsk(a));
  const missed=run(a,'ask');
  assert.equal(missed.result,'failed');assert.equal(missed.reason,'no-cards');assert.equal(missed.life,1);
  assert.deepEqual(reload(missed),missed);
  const withLastTruth=run(start('gen','fixed',{order,config:{success:['calm']}}),...order,'ask');
  assert.equal(withLastTruth.result,'success');
  const stopped=withdraw(run(start('gen'),'joke','ask'));
  assert.equal(stopped.reason,'withdrawal');assert.equal(stopped.result,'withdrawn');
  assert.deepEqual(reload(stopped),stopped);
});

test('restore canonical progress at every transaction boundary and reject duplicate history',()=>{
  let a=start('gen','random',{seed:41,order:['press','joke','boast','listen','soothe','wait']});
  assert.deepEqual(reload(a),a);
  a=ask(a);
  assert.equal(a.phase,'question');assert.equal(a.life,1);assert.deepEqual(reload(a),a);
  a=settle(a);assert.deepEqual(reload(a),a);
  a=play(a,'joke');
  assert.equal(a.phase,'reaction');assert.deepEqual(reload(a),a);
  assert.equal(play(a,'joke'),a);assert.equal(play(a,'press'),a);
  a=settle(a); assert.equal(a.hand.length,3); assert.equal(a.draw.length,2);assert.deepEqual(reload(a),a);
  assert.equal(play(a,'joke'),a);
  assert.equal(clean({...a,history:[...a.history,...a.history]}),null);
  a=run(a,'listen');a=ask(a);
  assert.equal(a.pending.success,true);assert.deepEqual(reload(a),a);
  a=settle(a);assert.deepEqual(reload(a),a);
  assert.deepEqual(clean({...a,psyche:'wary',life:5,hand:['listen']}),a);
  assert.equal(clean({...a,order:a.order.slice(1)}),null);
  assert.deepEqual(start('suzu','random',{seed:0}),start('suzu','random',{seed:0}));
});

test('720 permutations per scene: every deal solvable and recoverable after an opening miss; no one-card wins',()=>{
  const expected={niina:{2:720},gen:{2:636,3:84},suzu:{2:564,3:132,4:24},wataru:{2:636,3:84}};
  for(const scenario of Object.keys(scenarios)){
    const a=balance(scenario);
    assert.equal(a.deals,720);
    assert.equal(a.possible,720);
    assert.equal(a.recovered,720);
    assert.equal(a.oneMove,0);
    assert.deepEqual(a.shortest,expected[scenario]);
    assert(Object.keys(a.routes).length>4);
  }
});
