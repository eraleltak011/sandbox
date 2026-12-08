const test=require('node:test');
const a=require('node:assert/strict');
const story=require('../exploration/story');
const {fresh,reduce,clean,actions,saveKey}=require('../exploration/state');
function drain(st){while(st.scene)st=reduce(st,'advance');return st;}
function run(st,...steps){return steps.reduce((prev,id)=>drain(reduce(prev,id)),st);}
const start=()=>run(drain(fresh()),'ticket:left','talk:plan','travel:street');
const legacyOffice=()=>({...fresh(),opening:false,ticket:null,scene:'officeIntro',practice:{hand:['soothe','joke','boast'],spent:[]}});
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

test('optional office tutorial has distinct branches and never spends a real card',()=>{
  const init=fresh(), up=run(drain(init),'talk:cards','practice:start');
  a.equal(init.location,'office');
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
  const skipped=run(drain(legacyOffice()),'practice:exit');
  a.equal(skipped.practice,null);
  a.equal(skipped.flags.includes('tutorialDone'),true);
  const returned=run(skipped,'talk:office','talk:plan','travel:street','travel:cafe','play:joke','travel:office');
  a.equal(returned.practice,null);
  a.deepEqual(returned.spent,['joke']);
  a.equal(actions(returned,'talk').find(x=>x.id==='talk:office').done,true);
  const trained=run(returned,'talk:cards','practice:start','practice:joke','practice:exit');
  a.equal(trained.practice,null);
  a.deepEqual(trained.hand,returned.hand);
  a.deepEqual(trained.spent,returned.spent);
  a.ok(trained.flags.includes('cardsDiscussed'));
});

test('requires street incident before cafe; locations and position are separate; scene transitions never replay on return',()=>{
  let st=run(drain(legacyOffice()),'practice:exit','inspect:desk','talk:plan');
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
  const office=run(end,'travel:office','inspect:desk','talk:office','talk:cards','practice:start','practice:soothe','practice:exit');
  a.ok(office.flags.includes('finished'));
  a.ok(office.history.includes('inspect:desk'));
  a.ok(office.history.includes('talk:office'));
  a.deepEqual(office.hand,end.hand);
  const cafe=run(office,'travel:cafe');
  a.equal(cafe.scene,null);
  a.ok(cafe.flags.includes('metMio'));
  a.ok(!actions(cafe,'move').some(x=>x.id==='end'));
});

test('the original novel text and both ticket branches are shared verbatim; the first exploration gate is after the welcome',()=>{
  const source=require('../trial/script');
  const text=lines=>lines.map(x=>x.text);
  for(const [dest,key] of Object.entries({novelOffice:'office',novelLeft:'ticketLeft',novelRight:'ticketRight',novelStreet:'street'})){
    a.deepEqual(text(story.scenes[dest]),text(source[key].lines));
  }
  a.deepEqual(text(story.scenes.novelMio),text(source.mio.lines.slice(0,story.scenes.novelMio.length)));
  for(const side of ['left','right']){
    const fork=drain(fresh());
    a.deepEqual(actions(fork,'move'),[]);
    a.deepEqual(actions(fork,'opening').slice(0,2).map(x=>x.id),['ticket:left','ticket:right']);
    const choice=reduce(fork,'ticket:'+side);
    a.equal(choice.scene,side==='left'?'novelLeft':'novelRight');
    const paused=drain(choice);
    a.equal(reduce(paused,'travel:street'),paused);
    let st=reduce(run(paused,'talk:plan'),'travel:street');
    const novel=[choice.scene,st.scene];
    while(st.scene){
      a.deepEqual(actions(st,'move'),[]);
      a.deepEqual(clean(JSON.parse(JSON.stringify(st))),st);
      st=reduce(st,'advance');
      if(st.scene&&novel.at(-1)!==st.scene)novel.push(st.scene);
    }
    a.deepEqual(novel.slice(1),['novelStreet','novelMio']);
    a.ok(actions(st,'inspect').length);
    a.ok(actions(st,'move').length);
    a.ok(!st.opening);
    a.equal(st.location,'cafe');
    a.equal(st.ticket,side);
  }
});

test('optional practice returns to the ticket choice and cannot unlock travel early',()=>{
  let st=run(drain(fresh()),'talk:cards','practice:start','practice:soothe','practice:exit');
  a.ok(st.opening);
  a.equal(st.ticket,null);
  a.deepEqual(st.hand,fresh().hand);
  a.equal(reduce(st,'travel:street'),st);
  st=run(st,'ticket:right','talk:plan','travel:street');
  a.equal(st.location,'cafe');
  a.equal(run(st,'travel:office','travel:street','travel:cafe').scene,null);
});

test('new saves start on a resumable blackout; its end continues to the intact office opening',()=>{
  const first=fresh();
  a.equal(first.scene,'coldOpen');
  const second=reduce(first,'advance');
  a.deepEqual(clean(JSON.parse(JSON.stringify(second))),second);
  a.deepEqual(actions(second,'opening'),[]);
  const office=reduce(second,'advance');
  a.equal(office.scene,'novelOffice');
  a.equal(office.line,0);
  a.deepEqual(office.hand,first.hand);
  const prior={...first,scene:'novelOffice',line:5};
  a.deepEqual(clean(prior),prior);
});

test('two optional topics use distinct flags; finished dialogue unlocks travel and persists practice offer',()=>{
  const prev=drain(fresh());
  a.equal(reduce(prev,'practice:start'),prev);
  let st=reduce(prev,'talk:cards');
  a.ok(!st.flags.includes('cardsDiscussed'));
  st=drain(st);
  a.deepEqual(clean(JSON.parse(JSON.stringify(st))),st);
  a.ok(st.offerPractice&&st.flags.includes('cardsDiscussed'));
  st=reduce(st,'practice:decline');
  a.equal(st.offerPractice,false);
  a.deepEqual(actions(st,'move'),[]);
  a.equal(reduce(st,'talk:cards').scene,'cardReminder');
  st=drain(reduce(st,'talk:plan'));
  a.ok(st.flags.includes('planKnown'));
  a.equal(actions(st,'move')[0].label,'商店街');
  a.equal(actions(st,'move')[0].disabled,true);
  a.equal(reduce(st,'travel:street'),st);
  st=run(st,'ticket:right');
  a.equal(actions(st,'move')[0].disabled,false);
  a.equal(reduce(st,'travel:street').scene,'novelStreet');
});
