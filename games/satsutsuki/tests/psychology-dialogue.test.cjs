'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const D=require('../psychology-battle/dialogue');
const E=require('../psychology-battle/state');
const actors=['niina','gen','suzu','wataru'];
const who=new Set(['thought','shima',...actors]);
const roles={shima:new Set(['neutral','exasperated','confused','smug','panic','serious']),
  niina:new Set(['neutral','beaming','pout','surprised','idea','worried'])};
function verifyBeat(b){
  assert.ok(b&&who.has(b.who),JSON.stringify(b));
  assert.ok(typeof b.text==='string'&&b.text.trim()===b.text&&b.text);
  if(b.pose){
    assert.ok(roles[b.who]?.has(b.pose),b.who+':'+b.pose);
    assert.ok(fs.existsSync(path.join(__dirname,'../assets/cast',b.who,b.pose+'.webp')));
  }
}
function verifyBeats(beats){
  assert.ok(Array.isArray(beats)&&beats.length);
  for(const b of beats)verifyBeat(b);
}
test('all four introductions and all four talkers have real script and expression assets',()=>{
  for(const actor of actors){const beats=D.intro(actor,actor);verifyBeats(beats);assert.ok(beats.some(b=>b.who===actor));}
  assert.ok(D.revision>=3);
});
function ctx(s,event=s.pending){
  return {...event,sceneId:s.scenario,history:s.history,lives:event?.lifeAfter??s.life,failures:s.failures,
    previousCard:event?.type==='card'?s.used.slice(0,s.used.lastIndexOf(event.card)).at(-1):s.used.at(-1)};
}
function reload(s){return E.clean(JSON.parse(JSON.stringify(s)))}
function settledCard(s,c){return E.settle(E.play(s,c))}
const textOf=bs=>bs.map(x=>x.text).join(' ');
test('every card has its own substantive reaction for all four characters',()=>{
  const seen=new Set();
  for(const id of actors)for(const k of E.ids){
    const order=[k,...E.ids.filter(x=>x!==k)];
    const s=E.play(E.start(id,'fixed',{order}),k),beats=D.reaction(id,k,ctx(s));
    verifyBeats(beats);assert.ok(beats.length>=3,id+':'+k);
    assert.ok(beats.some(b=>b.who===id),id+':'+k);
    seen.add(textOf(beats));
  }
  assert.equal(seen.size,24);
  const dial=(id,k)=>{
    const s=E.play(E.start(id,'fixed',{order:[k,...E.ids.filter(x=>x!==k)]}),k);
    return textOf(D.reaction(id,k,ctx(s)));
  };
  assert.match(dial('gen','joke'),/脚|足/);
  assert.match(dial('suzu','joke'),/宇宙/);
  assert.match(dial('suzu','soothe'),/十歳|四年生/);
  assert.match(dial('niina','joke'),/急須/);
});
test('all question endings and observed card histories are script-safe across fixed routes and saves',()=>{
  for(const id of actors){
    const initial=E.start(id);
    const pendingFailure=E.ask(initial);
    const miss=D.question(id,ctx(pendingFailure));
    verifyBeats(miss);
    assert.deepEqual(D.question(id,ctx(reload(pendingFailure))),miss);
    const recovery=E.settle(pendingFailure);
    assert.ok(!E.canAsk(recovery));
    const wins=[initial,recovery].map(start=>{
      let s=start, heard=null;
      for(const key of E.analyze(start).route){
        if(key==='ask'){
          s=E.ask(s);
          assert.ok(s.pending.success,id);
          heard=D.question(id,ctx(s));
          verifyBeats(heard);
          assert.ok(heard.filter(b=>b.who===id).length>=2,id);
          assert.deepEqual(D.question(id,ctx(reload(s))),heard);
        }else{
          s=E.play(s,key);const a=D.reaction(id,key,ctx(s));
          verifyBeats(a);assert.deepEqual(D.reaction(id,key,ctx(reload(s))),a);
        }
        s=E.settle(s);
      }
      assert.equal(s.result,'success',id);return heard;
    });
    assert.notEqual(textOf(wins[0]),textOf(miss),id);
    verifyBeats(D.ending(id,'withdrawn',ctx(E.withdraw(initial))));
  }
});
test('a callback is not replayed as if an unplayed card occurred',()=>{
  const s=E.start('gen');
  const a=E.play(settledCard(s,'boast'),'wait');
  // Use a custom opening hand when Wait is not yet in the fixed hand.
  const custom=E.start('gen','fixed',{order:['listen','boast','wait','press','joke','soothe']});
  const after=E.play(settledCard(custom,'boast'),'wait');
  const fresh=E.play(custom,'wait');
  assert.equal(a.phase,'ready');assert.equal(after.phase,'reaction');
  assert.match(textOf(D.reaction('gen','wait',ctx(after))),/十分/);
  assert.doesNotMatch(textOf(D.reaction('gen','wait',ctx(fresh))),/十分/);
  assert.notEqual(D.variant('gen','wait',ctx(after)),D.variant('gen','wait',ctx(fresh)));
});
