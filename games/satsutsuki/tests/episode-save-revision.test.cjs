'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const createChapter=require('../core/chapter');
const prize=require('../episodes/01-prize/episode');
const old=createChapter(prize);
const roundTrip=state=>JSON.parse(JSON.stringify(state));
const drain=(model,state)=>{while(state.scene)state=model.reduce(state,'advance');return state;};
const act=(state,id)=>drain(old,old.reduce(state,id));

test('a new script revision restarts an edited scene but resumes compatible lines, without resetting progress',()=>{
  const state=old.reduce(act(drain(old,old.fresh()),'ticket:left'),'talk:plan');
  assert.equal(state.scene,'plan');
  const saved=roundTrip(old.reduce(state,'advance'));
  const insert={who:'thought',text:'台本更新で先頭に加えた一行。'};
  const edited=createChapter({...prize,story:{...prize.story,scenes:{...prize.story.scenes,
    plan:[insert,...prize.story.scenes.plan]}},rules:{...prize.rules,
    scriptRevision:7,sameLines:(raw,scene)=>scene!=='plan'&&prize.rules.sameLines(raw,scene)}});
  const resumed=edited.clean(saved);
  assert.deepEqual(resumed,{...old.clean(saved),scriptRevision:7,line:0});
  assert.equal(edited.story.scenes[resumed.scene][resumed.line],insert);
  const unedited=roundTrip(old.reduce(old.fresh(),'advance'));
  assert(sameReadingPosition(edited.clean(unedited),unedited));
  const now=edited.reduce(resumed,'advance');
  assert.equal(edited.clean(roundTrip(now)).line,1);
});
function sameReadingPosition(restored,saved){
  return restored.scene===saved.scene&&restored.line===saved.line&&saved.line>0;
}

test('scene line revision applies to battle introductions, ordinary interview topics, and special scenes',()=>{
  let visit=drain(old,old.fresh());
  const special=old.reduce(old.reduce(visit,'talk:cards'),'advance');
  visit=act(act(visit,'ticket:left'),'talk:plan');
  visit=act(visit,'travel:plaza');
  const topic=old.reduce(old.reduce(visit,'ask:genSituation'),'advance');
  visit=act(visit,'inspect:chip');
  const entry=old.reduce(old.reduce(visit,'ask:genSetup'),'advance');
  assert.equal(special.scene,'cardsBrief');
  assert.equal(topic.psychology.topic,'genSituation');
  assert.equal(entry.psychology.active?.status,'entry');
  const future=createChapter({...prize,rules:{...prize.rules,scriptRevision:7,sameLines:()=>false}});
  for(const state of [special,topic,entry]){
    const saved=roundTrip(state);
    assert(sameReadingPosition(old.clean(saved),state));
    const restored=future.clean(saved);
    assert.equal(restored.scene,state.scene);
    assert.equal(restored.line,0);
    assert.deepEqual(restored.psychology,old.clean(saved).psychology);
  }
});

test('existing first-episode line migrations keep unchanged scenes and only remap known pre-life cardsBrief saves',()=>{
  const opening=old.reduce(old.fresh(),'advance');
  assert.equal(old.clean({...opening,scriptRevision:5}).line,opening.line);
  const cards=old.reduce(drain(old,old.fresh()),'talk:cards');
  const preLife={...cards,caseLife:undefined,line:4};
  assert.equal(old.clean(roundTrip(preLife)).line,6);
  assert.equal(old.clean(roundTrip({...preLife,scriptRevision:5})).line,0);
  assert.equal(old.clean({...cards,line:4}).line,4);
  const relocated=old.clean({...cards,scene:'plan',line:3,flags:['caseOpened']});
  assert.equal(relocated.scene,'officeCase');
  assert.equal(relocated.line,0);
});
