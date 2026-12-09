'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const D=require('../psychology-battle/dialogue');
const E=require('../psychology-battle/state');
const who=new Set(['thought','shima','niina','gen','suzu']);
const roles={shima:new Set(['neutral','exasperated','confused','smug','panic','serious']),
  niina:new Set(['neutral','beaming','pout','surprised','idea','worried'])};
const seen=x=>JSON.stringify(x);
const exemplar=(closeness,heat,overheat=false)=>({position:{closeness,heat},rawHeat:overheat?5:heat,overheat,willGain:false});
function verifyBeats(beats){
  assert(Array.isArray(beats)&&beats.length);
  for(const b of beats){
    assert(who.has(b.who),b.who);
    assert(typeof b.text==='string'&&b.text.trim()===b.text&&b.text);
    if(b.pose){
      assert(roles[b.who]?.has(b.pose),b.who+':'+b.pose);
      assert(fs.existsSync(path.join(__dirname,'../assets/cast',b.who,b.pose+'.webp')));
    }
  }
}
test('all 18 normal reactions are expanded with distinct voices and available expression assets',()=>{
  assert.equal(D.revision,2);
  const unique=new Set();
  for(const actor of Object.keys(E.characters))for(const card of E.ids){
    const beats=D.reaction(actor,card,exemplar(1,1));
    verifyBeats(beats);
    assert.equal(D.variant(actor,card,exemplar(1,1)),'base');
    const common=['listen','wait','press'].includes(card);
    assert(beatCountIn(beats,common?3:5,common?5:8),actor+':'+card+' has '+beats.length);
    assert(beats.some(b=>b.who===actor),actor+':'+card);
    unique.add(seen(beats));
  }
  assert.equal(unique.size,18);
});
function beatCountIn(beats,lo,hi){return beats.length>=lo&&beats.length<=hi}
test('post-action closeness and heat change readings deterministically, and cutoff wins despite high trust',()=>{
  const allVariants=new Set();
  for(const actor of Object.keys(E.characters)){
    for(const card of E.ids){
      const documented=new Map();
      for(let closeness=0;closeness<=4;closeness++)for(let heat=0;heat<=4;heat++){
        const p=exemplar(closeness,heat);
        const v=D.variant(actor,card,p), speech=D.reaction(actor,card,p);
        verifyBeats(speech);
        assert(['base','close','hot','hotClose'].includes(v));
        if(v==='close')assert(closeness>=3);
        if(v==='hot')assert(heat>=3);
        if(v==='hotClose')assert(closeness>=3&&heat>=3);
        if(documented.has(v))assert.deepEqual(speech,documented.get(v),actor+':'+card+':'+v);
        else documented.set(v,speech);
        allVariants.add(v);
      }
      const cut=exemplar(4,4,true);
      assert.equal(D.variant(actor,card,cut),'cutoff');
      verifyBeats(D.reaction(actor,card,cut));
      assert.notDeepEqual(D.reaction(actor,card,cut),D.reaction(actor,card,exemplar(4,4)));
    }
  }
  assert.deepEqual([...allVariants].sort(),['base','close','hot','hotClose']);
});
test('four substantive testimonies stand apart from reaction dialogue, and key gags stay in the battles',()=>{
  for(const actor of ['gen','suzu'])for(const stage of [1,2]){
    const speech=D.truth(actor,stage);
    verifyBeats(speech);
    assert(beatCountIn(speech,5,8));
    assert(speech.filter(x=>x.who===actor).length>=2);
  }
  const dial=(actor,card)=>D.reaction(actor,card,exemplar(1,1)).map(x=>x.text).join(' ');
  assert.match(dial('gen','joke'),/脚|足/);
  assert.match(dial('gen','joke'),/押さえ|修理/);
  assert.match(dial('suzu','joke'),/宇宙人/);
  assert.match(dial('suzu','soothe'),/十歳|四年生/);
  assert.match(dial('niina','soothe'),/いちご/);
  assert.match(dial('niina','joke'),/急須/);
});
test('six-move exhaustion preserves reproducible beats and outcomes on save replay',()=>{
  let witness=null;
  function scan(s){
    if(s.result==='exhausted'&&s.used.length===6){witness=s;return}
    if(s.result||witness)return;
    for(const k of s.hand){
      const play=E.play(s,k);
      const copy=E.clean(JSON.parse(JSON.stringify(play)));
      assert.deepEqual(copy,play);
      assert.deepEqual(D.reaction(s.actor,k,copy.pending.prediction),D.reaction(s.actor,k,play.pending.prediction));
      let next=E.settle(copy);
      if(next.phase==='truth'){
        const same=E.clean(JSON.parse(JSON.stringify(next)));
        assert.deepEqual(D.truth(next.actor,next.stage),D.truth(same.actor,same.stage));
        next=E.settle(next);
      }
      scan(next);
    }
  }
  scan(E.start('suzu','fixed'));
  assert(witness,'fixed active routes permit a six-use finish');
  assert.deepEqual(E.clean(JSON.parse(JSON.stringify(witness))),witness);
});
