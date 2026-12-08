const test=require('node:test');
const a=require('node:assert/strict');
const story=require('../exploration/story');
const {fresh,reduce,clean,actions,saveKey}=require('../exploration/state');
function drain(st){while(st.scene)st=reduce(st,'advance');return st;}
function run(st,...steps){return steps.reduce((prev,id)=>drain(reduce(prev,id)),st);}
const start=()=>drain(fresh());
test('novel blocks arbitrary actions, normal exploration preserves foreign state and hand',()=>{
  const intro=fresh();
  a.equal(reduce(intro,'play:joke'),intro);
  const before=start();
  a.deepEqual(run(before,'inspect:cup','move:window','inspect:sign','move:counter').hand,before.hand);
  a.deepEqual(before.files,[]);
});
test('talk changes the same card and opens an actual search target',()=>{
  const cold=reduce(start(),'play:joke');
  a.equal(cold.scene,'jokeCold');
  a.deepEqual(cold.hand,['soothe','cry']);
  const warm=run(start(),'talk:memory');
  a.deepEqual(warm.hand,['joke','soothe','cry','apologize']);
  a.deepEqual(run(warm,'talk:memory').hand,warm.hand);
  a.equal(reduce(warm,'play:joke').scene,'jokeWarm');
  a.ok(run(warm,'play:joke').files.includes('guest'));
  const atWindow=run(start(),'move:window');
  a.equal(reduce(atWindow,'inspect:clasp'),atWindow);
  const found=run(warm,'move:window','inspect:clasp','move:counter','ask:tag');
  a.ok(found.files.includes('clasp')&&found.files.includes('tag'));
  a.deepEqual(found.hand,warm.hand);
});
test('using no cards or using every card can still reach the end',()=>{
  const dry=run(start(),'play:joke','play:soothe','play:cry');
  a.equal(dry.hand.length,0);
  a.equal(reduce(dry,'ask:plain').scene,'plainWarm');
  for(const st of [dry,start()]){
    a.ok(run(st,'ask:plain','end').flags.includes('finished'));
  }
  a.equal(reduce(start(),'end').flags.includes('finished'),false);
});
test('refill is optional and single-use; spent cards cannot be replayed',()=>{
  const used=run(start(),'play:joke');
  a.equal(reduce(used,'play:joke'),used);
  const filled=run(used,'refill');
  a.deepEqual(filled.hand,['soothe','cry','boast']);
  a.equal(reduce(filled,'refill'),filled);
  a.deepEqual(actions(filled,'stock'),[]);
});
test('save round-trips serializable in-progress branches and rejects unsafe IDs',()=>{
  a.equal(saveKey,'satsutsuki:exploration-prototype:v1');
  const midway=reduce(run(start(),'talk:memory'),'play:joke');
  const saved=reduce(midway,'advance');
  a.deepEqual(clean(JSON.parse(JSON.stringify(saved))),saved);
  a.deepEqual(clean({place:'__proto__'}),fresh());
  a.equal(clean({...saved,scene:'constructor'}).scene,null);
});
test('all authored marks exist in text; every scene has a known speaker',()=>{
  for(const lines of Object.values(story.scenes))for(const line of lines){
    a.ok(story.people[line.who]);
    for(const phrase of Object.values(line.marks??{}).flat())a.ok(line.text.includes(phrase));
  }
});
