const test=require('node:test');
const a=require('node:assert/strict');
const story=require('../exploration/story');
const {fresh,reduce,clean,actions,saveKey}=require('../exploration/state');
function drain(st){while(st.scene)st=reduce(st,'advance');return st;}
function run(st,...steps){return steps.reduce((prev,id)=>drain(reduce(prev,id)),st);}
const start=()=>run(drain(fresh()),'practice:exit','travel:street','travel:cafe');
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

test('office tutorial opens quickly and every practice card has its own branch but never spends a real card',()=>{
  const init=fresh(), up=drain(init);
  a.equal(init.location,'office');
  a.ok(story.scenes.officeIntro.length<=6);
  a.equal(reduce(up,'travel:street'),up);
  a.deepEqual(actions(up,'practice').map(x=>x.id),['practice:soothe','practice:joke','practice:boast','practice:exit']);
  const branches={soothe:'practiceSoothe',joke:'practiceJoke',boast:'practiceBoast'};
  let st=up;
  for(const [key,scene] of Object.entries(branches)){
    const selection=reduce(st,'practice:'+key);
    a.equal(selection.scene,scene);
    a.equal(selection.practice.hand.includes(key),false);
    a.deepEqual(selection.hand,init.hand);
    a.deepEqual(selection.spent,init.spent);
    a.deepEqual(clean(JSON.parse(JSON.stringify(selection))),selection);
    st=drain(selection);
    a.equal(reduce(st,'practice:'+key),st);
  }
  a.equal(st.practice.hand.length,0);
  a.equal(st.practice.spent.length,3);
  a.deepEqual(reduce(st,'practice:exit').hand,init.hand);
});

test('skip, return and replay practice without repeating first guidance or spending a real card',()=>{
  const skipped=run(drain(fresh()),'practice:exit');
  a.equal(skipped.practice,null);
  a.equal(skipped.flags.includes('tutorialDone'),true);
  const returned=run(skipped,'talk:office','travel:street','travel:cafe','play:joke','travel:office');
  a.equal(returned.practice,null);
  a.deepEqual(returned.spent,['joke']);
  a.equal(actions(returned,'talk').find(x=>x.id==='talk:office').done,true);
  const trained=run(returned,'practice:start','practice:joke','practice:exit');
  a.deepEqual(trained,returned);
});

test('requires street incident before cafe; locations and position are separate; scene transitions never replay on return',()=>{
  let st=run(drain(fresh()),'practice:exit','inspect:desk');
  a.equal(reduce(st,'travel:cafe'),st);
  let step=reduce(st,'travel:street');
  a.equal(step.scene,'streetArrival');
  a.equal(step.location,'street');
  a.deepEqual(clean(JSON.parse(JSON.stringify(step))),step);
  a.equal(reduce(step,'travel:office'),step);
  step=reduce(drain(step),'travel:cafe');
  a.equal(step.scene,'cafeArrival');
  st=run(drain(step),'talk:memory','move:window','inspect:clasp','travel:office','travel:street');
  a.equal(st.scene,null);
  a.equal(st.location,'street');
  a.equal(st.place,'arcade');
  st=run(st,'travel:cafe');
  a.equal(st.scene,null);
  a.equal(st.location,'cafe');
  a.equal(st.place,'counter');
  a.deepEqual(st.visited,['office','street','cafe']);
  a.ok(st.files.includes('clasp'));
  a.ok(st.flags.includes('warm'));
  a.equal(actions(st,'talk').find(x=>x.id==='talk:memory').done,true);
  st=run(st,'move:window');
  a.equal(st.location,'cafe');
  a.equal(actions(st,'inspect').find(x=>x.id==='inspect:clasp').done,true);
  a.equal(run(st,'inspect:clasp').files.filter(x=>x==='clasp').length,1);
});

test('v1 café-only save and its old in-progress scene are migrated without changing what the player earned',()=>{
  const old={place:'window',hand:['soothe'],spent:['joke','cry'],flags:['warm','foundClasp'],files:['clasp'],scene:'intro',line:2};
  const st=clean(old), drained=drain(st);
  a.equal(st.location,'cafe');
  a.equal(st.scene,'intro');
  a.equal(st.line,2);
  a.equal(st.place,old.place);
  a.deepEqual(st.hand,old.hand);
  a.deepEqual(st.spent,old.spent);
  a.deepEqual(st.files,old.files);
  a.equal(st.practice,null);
  a.ok(st.history.includes('talk:memory'));
  a.ok(st.history.includes('inspect:clasp'));
  a.ok(st.history.includes('play:joke'));
  a.ok(!reduce(drained,'travel:street').scene);
  a.ok(!run(drained,'travel:office').practice);
});

test('finishing the case does not block revisiting office exploration and practice or replay the endpoint',()=>{
  const end=run(start(),'ask:plain','end');
  a.equal(reduce(end,'end'),end);
  const office=run(end,'travel:office','inspect:desk','talk:office','practice:start','practice:soothe','practice:exit');
  a.ok(office.flags.includes('finished'));
  a.ok(office.history.includes('inspect:desk'));
  a.ok(office.history.includes('talk:office'));
  a.deepEqual(office.hand,end.hand);
  const cafe=run(office,'travel:cafe');
  a.equal(cafe.scene,null);
  a.ok(cafe.flags.includes('metMio'));
  a.ok(!actions(cafe,'move').some(x=>x.id==='end'));
});
