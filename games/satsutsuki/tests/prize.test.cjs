const {test}=require('node:test');
const a=require('node:assert/strict');
const story=require('../prize/story');
const {fresh,clean,actions,reduce,saveKey}=require('../prize/state');
const snap=x=>clean(JSON.parse(JSON.stringify(x)));
function drain(st){for(let i=0;st.scene;i++){a.ok(i<90);st=reduce(st,'advance');}return st;}
function steps(st,...ids){for(const id of ids)st=drain(reduce(st,id));return st;}
const start=(side='left')=>steps(drain(fresh()),'ticket:'+side,'talk:plan','travel:plaza');
function allEvidence(st=start()){
  return steps(st,'travel:plaza','inspect:tag','inspect:chip','travel:stock','inspect:record','inspect:crate','travel:arcade','ask:witness','ask:promise');
}
function solve(st){
  st=reduce(st,'deduce:start');
  for(const q of story.questions){
    st=reduce(st,'deduce:choice:'+q.answer);
    for(const f of q.evidence)st=reduce(st,'deduce:file:'+f);
    st=reduce(st,'deduce:submit');
  }
  return st;
}

test('office choices and plan gating preserve both ticket branches and do not demand practice',()=>{
  for(const side of ['left','right']){
    let st=drain(fresh());
    a.equal(reduce(st,'travel:plaza'),st);
    st=steps(st,'talk:plan');
    a.ok(actions(st,'move')[0].disabled);
    st=steps(st,'ticket:'+side);
    const at=reduce(st,'travel:plaza');
    a.equal(at.scene,'incident');
    a.equal(at.ticket,side);
    a.deepEqual(snap(at),at);
    const cafe=drain(at);
    a.equal(cafe.opening,false);a.equal(cafe.practice,null);
    a.equal(reduce(steps(cafe,'travel:office'),'travel:plaza').scene,null);
  }
});
test('practice is optional and keeps distinct cases; real hand and save survive',()=>{
  let st=steps(drain(fresh()),'talk:cards');
  a.ok(st.offerPractice);
  a.deepEqual(snap(st),st);
  a.ok(!reduce(st,'practice:decline').offerPractice);
  st=reduce(st,'practice:start');
  const before=st.hand;
  for(const [card,scene] of Object.entries(story.practice)){
    const used=reduce(st,'practice:'+card);a.equal(used.scene,scene);
    a.deepEqual(used.hand,before);a.deepEqual(snap(used),used);
    st=drain(used);
    a.equal(reduce(st,'practice:'+card),st);
  }
  a.deepEqual(steps(st,'practice:exit','talk:cards','practice:start').practice.hand,Object.keys(story.practice));
  a.equal(steps(st,'practice:exit').practice,null);
});
test('prop beats are authored independently of evidence; common material never goes into the ledger',()=>{
  let st=reduce(start(),'inspect:tag');
  a.equal(story.scenes[st.scene][0].prop,'tag');a.deepEqual(st.files,[]);
  const collected=drain(st);
  a.deepEqual(collected.files,['tag']);
  a.equal(steps(collected,'inspect:tag').files.length,1);
  for(const scene of ['incident','ticketLeft','ticketRight'])a.ok(story.scenes[scene].some(x=>x.prop!==undefined));
});
test('entire deduction flow is solvable with no card and with an empty hand',()=>{
  const cases=[start(),steps(start(),'play:soothe','travel:stock','play:joke','travel:arcade','play:cry')];
  a.equal(cases[1].hand.length,0);
  for(const startAt of cases){
    const st=allEvidence(startAt);a.equal(st.files.length,6);
    const found=solve(st);a.equal(found.scene,'solveOpen');a.deepEqual(snap(found),found);
    a.ok(drain(found).done);
  }
});
test('deduction requires matching items, preserves mid-question save, and cannot be forced early',()=>{
  const waiting=start();
  a.equal(reduce(waiting,'deduce:start'),waiting);
  let st=reduce(allEvidence(),'deduce:start');
  st=reduce(st,'deduce:choice:crate');st=reduce(st,'deduce:file:tag');st=reduce(st,'deduce:file:promise');
  st=reduce(st,'deduce:submit');a.ok(st.puzzle.feedback);a.equal(st.puzzle.index,0);
  a.deepEqual(snap(st),st);
  st=reduce(st,'deduce:file:promise');st=reduce(st,'deduce:file:crate');st=reduce(st,'deduce:submit');
  a.equal(st.puzzle.index,1);a.deepEqual(st.puzzle.selected,[]);
});
test('same card has a different character reaction, hand spans locations, and choices change the ending',()=>{
  const starts={gen:start(),wataru:steps(start(),'travel:stock'),suzu:steps(start(),'travel:arcade')};
  for(const [who,st] of Object.entries(starts))a.equal(reduce(st,'play:soothe').scene,story.reactions[who].soothe);
  const used=steps(starts.suzu,'play:soothe','travel:stock');
  a.deepEqual(used.spent,['soothe']);a.equal(reduce(used,'play:soothe'),used);
  const endings=[start(),used].map(x=>{
    let st=solve(allEvidence(x)), seen=[];
    while(st.scene){seen.push(st.scene);st=reduce(st,'advance');}
    return seen;
  });
  a.ok(endings[0].includes('endingClose'));a.ok(endings[1].includes('endingSuzu'));
});
test('new case save does not touch the archived case and all authored marks match the rendered lines',()=>{
  a.notEqual(saveKey,require('../exploration/state').saveKey);
  for(const beats of Object.values(story.scenes))for(const beat of beats){
    a.ok(story.people[beat.who]);
    for(const mark of Object.values(beat.marks??{}).flat())a.ok(beat.text.includes(mark));
  }
  a.deepEqual(clean({location:'__proto__'}),fresh());
});
