'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fixture=require('./fixture-episode/episode');
const engine=require('../psychology-battle/state');
const dialogue=require('../psychology-battle/dialogue');

for(const {id,actor} of Object.values(fixture.battles.scenarios)){
  test(id+' only reveals the truth on a successful question',()=>{
    const start=engine.start(id,'fixed',{shuffleSeed:2});
    const failed=engine.ask(start);
    assert.equal(failed.pending.success,false);
    const render=pending=>dialogue.question(actor,{sceneId:id,...pending});
    const truth=dialogue.truth(actor,id);
    assert.equal(truth.length,1);
    const refusal=render(failed.pending);
    assert.equal(refusal.length,1);
    assert.notDeepEqual(refusal,truth);
    assert.deepEqual(render(),refusal);
    const restored=engine.clean(JSON.parse(JSON.stringify(failed)));
    assert.deepEqual(render(restored.pending),refusal);
    const plan=engine.analyze(start);
    assert(plan.possible);
    let playing=start;
    for(const action of plan.route){
      if(action==='ask'){
        playing=engine.ask(playing);
        if(playing.pending.success)break;
        playing=engine.settle(playing);
      }else{
        playing=action==='shuffle'?engine.shuffle(playing):engine.settle(engine.play(playing,action));
      }
    }
    assert.equal(playing.pending.success,true);
    assert.deepEqual(render(playing.pending),truth);
    for(const result of ['failed','withdrawn']){
      assert(!dialogue.ending(actor,result,{sceneId:id}).some(line=>line.text===truth[0].text));
    }
  });
}
