'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const v=require('../prize/card-v2-state'), base=require('../prize/state');
const end=s=>{for(let i=0;s.scene&&i<200;i++)s=v.reduce(s,'advance');assert.equal(s.scene,null);return s};
const act=(s,id)=>{const n=v.reduce(s,id);assert.notEqual(n,s,id);return n};
const go=(s,id)=>end(act(s,id));
const restore=s=>{const next=v.clean(JSON.parse(JSON.stringify(s)));assert.deepEqual(next,s);return next};
const legal=(s,key)=>v.actions(s,key).filter(a=>!a.disabled).map(a=>a.id);
function preparation(){
  let s=end(v.fresh());
  for(const id of ['ticket:left','talk:plan','travel:plaza'])s=go(s,id);
  assert(v.preparing(s));
  return s;
}
function start(deck,st=preparation()){
  for(const card of deck)st=act(st,'deck:toggle:'+card);
  return act(st,'deck:start');
}
const using=(s,question,card)=>{
  s=go(s,'ask:'+question);
  s=act(s,'play:'+card);
  return end(s);
};
const combinations=xs=>xs.flatMap((a,i)=>xs.slice(i+1).flatMap((b,j)=>xs.slice(i+j+2).map(c=>[a,b,c])));
function solve(s){
  s=act(s,'deduce:start');
  for(const q of v.story.questions){
    if(s.puzzle.index===1){s=act(s,'deduce:exit');s=restore(s);s=act(s,'deduce:start');}
    s=act(s,'deduce:choice:'+q.answer);
    for(const k of q.evidence)s=act(s,'deduce:file:'+k);
    s=go(s,'deduce:submit');
  }
  assert(s.done);
  return s;
}
test('separate save key, explicit three distinct cards only; draft reload and no edits once locked',()=>{
  assert.notEqual(v.saveKey,base.saveKey);
  assert.deepEqual(v.clean(base.fresh()),v.fresh());
  let s=preparation();
  assert.equal(v.reduce(s,'deck:start'),s);
  s=restore(act(s,'deck:toggle:joke'));
  assert.deepEqual(s.v2.draft,['joke']);
  s=act(s,'deck:toggle:joke');
  s=start(['cry','boast','flatter'],s);
  assert.equal(v.reduce(s,'deck:toggle:silence'),s);
  assert.equal(v.reduce(s,'refill'),s);
  assert.deepEqual(s.hand,['cry','boast','flatter']);
});
test('question introductions, all 36 reactions, all 20 decks and 360 varied six-ask playthroughs',()=>{
  const allDecks=combinations(v.deckCards), seen=new Set,vary=v.questions.map(x=>x.id);
  assert.equal(allDecks.length,20);
  for(const deck of allDecks){
    for(let turn=0;turn<18;turn++){
      let s=start(deck);
      // With no clues, only its initial question is advertised per actor.
      assert.deepEqual(legal(s,'interview'),['ask:genSituation']);
      const field=[['plaza','tag','chip'],['stock','record','crate']];
      if(turn%2)field.reverse();
      for(const [where,...items] of field){
        if(s.location!==where)s=go(s,'travel:'+where);
        for(const key of items)s=go(s,'inspect:'+key);
      }
      // Rotate the question order and allow the witness before the dependent promise.
      const pivot=Math.floor(turn/3);
      const order=[...vary.slice(pivot),...vary.slice(0,pivot)];
      if(order.indexOf('suzuPromise')<order.indexOf('suzuWitness')){
        order.splice(order.indexOf('suzuPromise'),1);
        order.splice(order.indexOf('suzuWitness')+1,0,'suzuPromise');
      }
      for(const [i,id] of order.entries()){
        const actor=v.questions.find(q=>q.id===id).actor;
        const where=Object.keys(v.story.locations).find(k=>v.story.locations[k].actor===actor);
        if(s.location!==where)s=go(s,'travel:'+where);
        const card=deck[(i+turn)%3];
        assert.equal(s.hand.length,3-i%3);
        s=using(s,id,card);
        assert.equal(s.v2.completed[id],card);
        assert.equal(v.reduce(s,'ask:'+id),s);
        seen.add(id+':'+card);
      }
      assert.equal(s.v2.cycles,2);
      assert.equal(s.files.length,6);
      assert(v.ready(s));
      solve(s);
    }
  }
  assert.equal(seen.size,36);
});
test('save at intro, card select, confirmation and testimony; no rerun or early recovery',()=>{
  let s=start(['soothe','joke','boast']);
  const first=act(s,'ask:genSituation');
  assert.equal(v.reduce(s,'play:soothe'),s);
  assert.equal(v.reduce(first,'travel:stock'),first);
  s=restore(end(restore(first)));
  assert.equal(v.reduce(s,'travel:stock'),s);
  s=act(s,'interview:cancel');
  assert.deepEqual(s.hand,['soothe','joke','boast']);
  s=using(s,'genSituation','soothe');
  s=go(s,'inspect:tag');
  s=go(s,'ask:genSetup');
  assert.equal(v.reduce(s,'play:soothe'),s);
  s=act(s,'play:joke');
  assert.equal(v.reduce(s,'play:joke'),s);
  assert.deepEqual(restore(s).v2.resting,['soothe','joke']);
  s=end(s);
  s=go(s,'travel:stock');
  s=go(s,'talk:wataru');
  s=go(s,'inspect:gloves');
  s=go(s,'travel:office');
  assert.deepEqual(restore(s).hand,['boast']);
  s=go(s,'travel:stock');
  s=go(s,'ask:wataruWork');
  s=restore(act(s,'play:boast'));
  assert.equal(s.hand.length,0);
  assert.equal(s.v2.cycles,0);
  for(let i=0;s.scene;i++){
    assert(i<200);
    s=restore(act(s,'advance'));
    if(s.v2.active)assert.equal(s.hand.length,0);
  }
  assert.deepEqual(s.hand,['soothe','joke','boast']);
  assert.equal(s.v2.cycles,1);
  assert(s.flags.includes('wataruHelp'));
  s=go(s,'talk:wataruCarry');
  assert(s.flags.includes('wataruCarried'));
});
test('practice is independent, optional conversations preserved, and full evidence is insufficient without six interviews',()=>{
  let s=start(['soothe','flatter','silence']);
  s=go(s,'travel:office');s=go(s,'talk:cards');
  s=act(s,'practice:start');s=go(s,'practice:joke');
  assert.equal(s.v2.cycles,0);assert.equal(s.hand.length,3);
  s=act(s,'practice:exit');
  s=go(s,'travel:plaza');s=go(s,'inspect:tag');s=go(s,'inspect:chip');
  s=go(s,'travel:stock');s=go(s,'inspect:record');s=go(s,'inspect:crate');
  s=go(s,'travel:arcade');
  assert(!legal(s,'interview').includes('ask:suzuPromise'));
  s=using(s,'suzuWitness','silence');
  s=using(s,'suzuPromise','flatter');
  assert.equal(s.files.length,6);
  assert.equal(v.reduce(s,'deduce:start'),s);
  assert(v.actions(s,'deduce')[0].disabled);
});

test('every reachable interview/inspection combination can still reach deduction',()=>{
  let checked=0;
  for(const deck of combinations(v.deckCards)){
    const memo=new Map();
    const travel=(s,where)=>s.location===where?s:end(v.reduce(s,'travel:'+where));
    const sig=s=>[Object.keys(s.v2.completed).sort().join(','),s.files.slice().sort().join(','),s.spent.slice().sort().join(',')].join('|');
    function check(s){
      const key=sig(s);
      if(memo.has(key))return memo.get(key);
      checked++;
      const next=[];
      if(v.ready(s)){
        assert(legal(s,'deduce').includes('deduce:start'));
        memo.set(key,true);
        return true;
      }
      for(const [where,inspect] of [['plaza',['tag','chip']],['stock',['record','crate']],['arcade',[]]]){
        const here=travel(s,where);
        assert.equal(here.location,where);
        for(const file of inspect)if(!s.files.includes(file))next.push(go(here,'inspect:'+file));
        for(const id of legal(here,'interview')){
          const question=go(here,id);
          for(const card of legal(question,'interview').filter(x=>x.startsWith('play:')))next.push(go(question,card));
        }
      }
      // Locations, optional conversations and the exact content of the log do not gate actions.
      // All successor states here add one clue or complete one question, so this graph is acyclic.
      assert(next.length, key);
      const viable=next.every(check);
      memo.set(key,viable);
      return viable;
    }
    assert(check(start(deck)));
  }
  assert(checked>10000, String(checked));
  console.log('Progression states checked across 20 decks:',checked);
});
