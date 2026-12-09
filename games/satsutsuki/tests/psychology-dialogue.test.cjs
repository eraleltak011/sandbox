'use strict';
require('../episodes/01-prize/register-node.cjs');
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
function verifyBeats(beats){assert.ok(Array.isArray(beats)&&beats.length);for(const b of beats)verifyBeat(b)}
function context(s,event=s.pending){
  return {...event,sceneId:s.scenario,history:s.history,lives:event?.lifeAfter??s.life,failures:s.failures,
    actionsLeft:s.actionsLeft,remainingActions:s.actionsLeft,trust:s.trust,trustAfter:event?.trustAfter??s.trust,
    previousCard:event?.type==='card'?s.used.slice(0,s.used.lastIndexOf(event.card)).at(-1):s.used.at(-1)};
}
const textOf=bs=>bs.map(x=>x.text).join(' ');
const clean=s=>E.clean(JSON.parse(JSON.stringify(s)));
test('B has four introductions, real speakers, and a substantive reaction to each of the six cards',()=>{
  assert.ok(D.revision>=4);
  for(const id of actors){
    const intro=D.intro(id,id);verifyBeats(intro);assert.ok(intro.some(x=>x.who===id));
    const seen=new Set();
    for(const card of E.ids){
      const st=E.play(E.start(id,'fixed',{order:[card,...E.ids.filter(x=>x!==card)]}),card);
      const lines=D.reaction(id,card,context(st));verifyBeats(lines);
      assert.ok(lines.some(x=>x.who===id),id+':'+card);
      seen.add(textOf(lines));
    }
    assert.equal(seen.size,6,id);
  }
});
test('higher-stakes reactions differ, but ordinary dialogue does not preview numeric success',()=>{
  const id='gen',key='press',order=[key,...E.ids.filter(x=>x!==key)];
  const neutral=E.play(E.start(id,'fixed',{order}),key);
  const friendly=E.play(E.start(id,'fixed',{order,config:{initial:'friendly',initialTrust:2}}),key);
  const hard=D.reaction(id,key,context(neutral)),open=D.reaction(id,key,context(friendly));
  verifyBeats(hard);verifyBeats(open);assert.notEqual(textOf(hard),textOf(open));
  const before=E.start(id,'fixed',{order,config:{initial:'friendly',initialTrust:2}});
  const pre=D.idle(id,'friendly',context(before));verifyBeat(pre);
  assert.match(pre.text,/遠慮|聞|曖昧|話/);
  assert.doesNotMatch(pre.text+' '+textOf(open),/信頼\s*[+＋-]\s*[0-9０-９]|成功閾値/);
});
test('successful and failed question scenes stay distinct and reproduce the same dialogue after reload',()=>{
  for(const id of actors){
    const st=E.start(id);
    const miss=E.ask(st);assert.equal(miss.pending.success,false);
    const refusal=D.question(id,context(miss));verifyBeats(refusal);
    assert.deepEqual(D.question(id,context(clean(miss))),refusal);
    const goal=E.analyze(st);assert.ok(goal.possible,id);
    let current=st;
    for(const key of goal.route){
      if(key==='ask'){
        current=E.ask(current);
        const lines=D.question(id,context(current));verifyBeats(lines);
        assert.deepEqual(D.question(id,context(clean(current))),lines);
        if(current.pending.success)assert.notEqual(textOf(lines),textOf(refusal));
        current=E.settle(current);
      }else if(key==='shuffle'){current=E.shuffle(current);current=E.settle(current);}
      else{
        current=E.play(current,key);
        const lines=D.reaction(id,key,context(current));verifyBeats(lines);
        assert.deepEqual(D.reaction(id,key,context(clean(current))),lines);
        current=E.settle(current);
      }
    }
    assert.equal(current.result,'success',id);
    verifyBeats(D.ending(id,'withdrawn',context(E.withdraw(st))));
  }
});
test('scripts take prior turns from committed history, with no callbacks for unseen actions',()=>{
  const order=['boast','wait',...E.ids.filter(k=>k!=='boast'&&k!=='wait')],initial=E.start('gen','fixed',{order});
  const fresh=E.play(initial,'wait'), after=E.play(E.settle(E.play(initial,'boast')),'wait');
  assert.doesNotMatch(textOf(D.reaction('gen','wait',context(fresh))),/十分/);
  assert.match(textOf(D.reaction('gen','wait',context(after))),/十分/);
});
