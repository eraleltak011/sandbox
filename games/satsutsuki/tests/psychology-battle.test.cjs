'use strict';
require('../episodes/01-prize/register-node.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../psychology-battle/state');
const {evaluate,solver}=require('../psychology-battle/balance.cjs');
const move=(s,id)=>id==='shuffle'?E.shuffle(s):E.settle(id==='ask'?E.ask(s):E.play(s,id));
const run=(s,...steps)=>steps.reduce(move,s);
const reload=s=>E.clean(JSON.parse(JSON.stringify(s)));
const ids=['listen','wait','press','rely','joke','boast'];
const actors=['niina','gen','suzu','wataru'];
const numeric = (row) => row.split(' ').map(cell=>({to:({H:'hostile',N:'neutral',F:'friendly'})[cell[0]],delta:Number(cell.slice(1))}));
const specified={
 gen:['N+1 N+1 H-1 N0 F0 H-1','F0 N0 H-1 N0 F0 N0','F+1 F+2 F+2 N+1 N0 F+1'],
 suzu:['N+1 N0 H-1 N+1 N0 F+1','N+1 N0 H-1 F+1 F+1 F0','F+1 N0 H-1 F+2 N0 F+2'],
 wataru:['F0 N+1 H-1 H-1 N0 H-1','F+1 F0 H-1 N0 F+1 N0','F+1 F+1 F+1 F+1 N0 N+1']
};

test('B opens on six unique cards; the full published matrix is preserved',()=>{
  assert.deepEqual(E.ids,ids);
  assert.deepEqual(Object.keys(E.characters),actors);
  assert.deepEqual(Object.keys(E.scenarios),actors);
  assert.deepEqual(Object.keys(E.states),['hostile','neutral','friendly']);
  for(const id of actors){
    const s=E.start(id);
    assert.equal(s.life,2);
    assert.equal(s.actionsLeft,4);
    assert.equal(s.shufflesLeft,1);
    assert.equal(s.trust,0);assert.equal(s.psyche,'neutral');
    assert.equal(s.hand.length,3);assert.equal(s.draw.length,3);
    assert.deepEqual([...new Set(s.order)].sort(),[...ids].sort());
    assert(!E.canShuffle(s));
    assert.deepEqual(s.rules.modifiers,{hostile:null,neutral:0,friendly:-1});
    if(id!=='niina'){
      assert.equal(s.rules.threshold,4);
      Object.keys(E.states).forEach((state,index)=>assert.deepEqual(
        ids.map(card=>s.rules.transitions[state][card]),numeric(specified[id][index])));
    }
  }
  assert.notEqual(E.saveKey,'satsutsuki:psychology-battle:approach-a:v1');
  assert.notEqual(E.saveKey,'satsutsuki:psychology-battle:beta:v1');
  assert.equal(E.clean({actor:'gen',position:{heat:3,closeness:1},stage:1}),null);
});

test('trust is independent of state, clamped, and neither friendliness nor a named card is required',()=>{
  let s=E.start('gen','fixed',{config:{initialTrust:4}});
  assert.equal(s.psyche,'neutral');assert(E.canSucceed(s));assert.equal(move(s,'ask').result,'success');
  s=E.start('gen','fixed',{config:{initialTrust:3,initial:'friendly'}});
  assert(E.canSucceed(s));
  const atCap=run(s,'boast','press');assert.equal(atCap.trust,4);
  const blocked=E.start('gen','fixed',{config:{initialTrust:4,initial:'hostile'}});
  assert(!E.canSucceed(blocked));
  s=run(E.start('gen'),'joke');
  assert.equal(s.trust,0);assert.equal(s.psyche,'friendly');assert(!E.canSucceed(s));
  s=run(E.start('gen'),'press');
  assert.equal(s.trust,0);assert.equal(s.psyche,'hostile');
});

test('fixed examples succeed; Gen has a path without Press',()=>{
  const paths={niina:['wait','rely'],gen:['joke','press','boast'],suzu:['rely','boast'],wataru:['listen','wait','rely']};
  for(const id of actors){
    const a=run(E.start(id),...paths[id]);
    assert.equal(a.phase,'ready',id);assert.equal(a.result,null,id);
    assert.equal(a.used.length,paths[id].length,id);
    const pending=E.ask(a);
    assert.equal(pending.pending.success,true,id);
    assert.equal(pending.result,null,id);
    assert.equal(E.ask(pending),pending);
    const won=E.settle(pending);
    assert.equal(won.result,'success');assert.equal(E.summary(won).successPsyche,a.psyche);
    assert.deepEqual(won.used,paths[id]);assert.deepEqual(won.hand,a.hand);
  }
  const withoutPress=run(E.start('gen'),'joke','listen','boast','wait','ask');
  assert.equal(withoutPress.result,'success');
  assert(!withoutPress.used.includes('press'));
});

test('failed question costs one chance only; shuffle and reload do not unlock another question',()=>{
  let s=run(E.start('gen'),'joke');
  const miss=E.ask(s);assert.equal(miss.pending.success,false);assert.equal(miss.life,1);
  assert.equal(E.ask(miss),miss);assert.deepEqual(reload(miss),miss);
  const failed=E.settle(miss);
  assert.equal(failed.trust,s.trust);assert.equal(failed.psyche,s.psyche);
  assert.equal(failed.actionsLeft,s.actionsLeft);assert(!E.canAsk(failed));
  const mixed=E.shuffle(failed);assert.notEqual(mixed,failed);assert(!E.canAsk(mixed));
  assert.deepEqual(reload(mixed),mixed);assert(!E.canAsk(reload(mixed)));
  assert(E.canAsk(move(mixed,mixed.hand[0])));
  s=run(E.start('gen'),'ask','press','ask');
  assert.equal(s.result,'failed');assert.equal(s.reason,'lives');assert.equal(s.life,0);
  const special=E.start('gen','fixed',{config:{initialTrust:1,threshold:4,failure:{to:'hostile',delta:-1}}});
  const failedSpecial=move(special,'ask');
  assert.equal(failedSpecial.trust,0);assert.equal(failedSpecial.psyche,'hostile');
});

test('shuffle prioritizes old draw; probabilities sum to one and reload cannot reroll',()=>{
  const initial=E.start('suzu','fixed',{seed:41,shuffleSeed:104});
  assert.equal(E.shuffle(initial),initial);
  const s=move(initial,'rely');
  assert.equal(s.draw.length,2);assert.equal(s.hand.length,3);
  const outcomes=E.shuffleOutcomes(s);
  assert.equal(outcomes.length,3);
  assert.ok(Math.abs(outcomes.reduce((p,o)=>p+o.probability,0)-1)<1e-9);
  for(const {state,probability} of outcomes) {
    assert.ok(Math.abs(probability-1/3)<1e-9);
    assert(s.draw.every(card=>state.hand.includes(card)));assert(!state.hand.includes('rely'));
    assert.deepEqual([...state.hand,...state.draw].sort(),[...s.hand,...s.draw].sort());
    assert.equal(state.actionsLeft,s.actionsLeft);assert.equal(state.trust,s.trust);
    assert.equal(state.psyche,s.psyche);assert.equal(state.life,s.life);
    assert.equal(state.shufflesLeft,s.shufflesLeft-1);
  }
  const mixed=E.shuffle(s);
  assert(outcomes.some(o=>JSON.stringify(o.state.hand)===JSON.stringify(mixed.hand)));
  assert.equal(E.shuffle(mixed),mixed);
  assert.deepEqual(reload(mixed),mixed);
  assert.deepEqual(E.shuffle(reload(s)),mixed);
});

test('the fourth card consumes budget, not the final question; snapshots restore terminal history',()=>{
  const order=['joke','press','boast','listen','rely','wait'];
  const old=E.start('gen','fixed',{order,shuffleSeed:10});
  const a=run(old,'joke','press','boast','listen');
  assert.equal(a.phase,'ready');assert.equal(a.actionsLeft,0);
  assert.equal(a.used.length,4);assert(a.hand.length>0);assert(E.canAsk(a));assert(!E.canShuffle(a));
  assert.equal(E.play(a,a.hand[0]),a);
  const won=run(a,'ask');assert.equal(won.result,'success');assert.deepEqual(reload(won),won);
  const min=E.start('gen','fixed',{order,config:{threshold:5,modifiers:{friendly:0}}});
  const capped=run(min,'joke','press','boast','listen');
  assert.equal(E.ask(capped).pending.success,false);
  const missed=run(capped,'ask');
  assert.equal(missed.result,'failed');assert.equal(missed.life,1);assert.deepEqual(reload(missed),missed);
});

test('snapshots replay card/shuffle/question effects while rejecting duplicate transactions',()=>{
  let a=E.start('gen','random',{seed:41,shuffleSeed:612,order:['press','joke','boast','listen','rely','wait']});
  assert.deepEqual(reload(a),a);
  a=E.play(a,'joke');
  assert.equal(a.phase,'reaction');assert.deepEqual(reload(a),a);
  assert.equal(E.play(a,'joke'),a);assert.equal(E.shuffle(a),a);
  a=E.settle(a);assert.equal(a.hand.length,3);assert.equal(a.draw.length,2);
  const mixed=E.shuffle(a);assert.deepEqual(reload(mixed),mixed);
  assert.equal(E.play(mixed,'joke'),mixed);
  assert.equal(E.clean({...mixed,history:[...mixed.history,mixed.history.at(-1)]}),null);
  assert.deepEqual(E.clean({...mixed,psyche:'hostile',life:50,hand:[]}),mixed);
  assert.equal(E.clean({...mixed,order:mixed.order.slice(1)}),null);
  assert.deepEqual(reload(E.withdraw(mixed)),E.withdraw(mixed));
});

test('known-deal ceiling is never below hidden-deal win probability; all 720 permutations are covered',()=>{
  const shortest={niina:{2:684,3:36},gen:{3:576,4:144},suzu:{2:576,3:144},wataru:{3:576,4:144}};
  for(const id of actors){
    const known=evaluate(id,{}, {mode:'oracle'}), hidden=evaluate(id), recovered=evaluate(id,{}, {firstMiss:true});
    assert.equal(known.deals,720);assert.equal(hidden.deals,720);
    assert(known.win>=hidden.win);
    assert.equal(hidden.win,recovered.win); // default failure leaves score/state unchanged.
    assert.equal(known.possible,720);
    assert.equal(hidden.guaranteed,720);
    assert.equal(recovered.guaranteed,720);
    assert.deepEqual(known.shortest,shortest[id]);
  }
});

test('the hidden solver is invariant to unseen draw order',()=>{
  const evaluateFrom=solver();
  const a=E.start('gen','fixed',{order:['press','joke','boast','listen','rely','wait']});
  const b=E.start('gen','fixed',{order:['press','joke','boast','wait','listen','rely']});
  assert.deepEqual(evaluateFrom(a),evaluateFrom(b));
});
