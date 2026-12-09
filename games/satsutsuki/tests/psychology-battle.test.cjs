'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const model=require('../psychology-battle/state');
const {ids,preview,play,settle,withdraw,clean,start,effect,characters}=model;
const first=(st,id)=>settle(play(st,id));
const complete=(st,id)=>{
  const next=first(st,id);
  return next.phase==='truth'?settle(next):next;
};
const reloaded=st=>clean(JSON.parse(JSON.stringify(st)));
const permutations=(xs)=>xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>j!==i)).map(tail=>[x,...tail])):[[]];
const point=(closeness,heat)=>({closeness,heat});

test('psychology battle uses the specified fixed openings and exact effective card deltas',()=>{
  assert.notEqual(model.saveKey,'satsutsuki:missing-prize:v1');
  assert.notEqual(model.saveKey,'satsutsuki:missing-prize:card-system-v2:v1');
  assert.deepEqual(ids,['listen','wait','press','soothe','joke','boast']);
  const values=actor=>ids.map(k=>{
    const x=effect(actor,k);
    return [x.closeness,x.resetHeat?'zero':x.heat];
  });
  assert.deepEqual(values('niina'),[[1,0],[0,-1],[2,1],[1,-2],[-1,'zero'],[1,2]]);
  assert.deepEqual(values('gen'),[[1,0],[0,-1],[2,1],[-1,-2],[1,'zero'],[1,2]]);
  assert.deepEqual(values('suzu'),[[1,0],[0,-1],[-1,1],[-2,2],[1,-1],[2,1]]);
  for(const [actor,opening,second,points] of [
    ['gen','joke','listen',[point(2,0),point(3,0)]],
    ['suzu','boast','listen',[point(3,2),point(4,2)]],
    ['niina','wait','listen',[point(1,1),point(2,1)]],
  ]){
    const s=start(actor);
    assert.equal(s.hand.length,3);assert.equal(s.draw.length,3);
    assert.deepEqual(s.order,characters[actor].fixed);
    let n=first(s,opening);
    assert.deepEqual(n.position,points[0]);assert.equal(n.stage,1);assert.equal(n.phase,'truth');
    assert.equal(n.hand.length,3);assert.equal(n.draw.length,2);
    n=first(settle(n),second);
    assert.equal(n.stage,2);assert.deepEqual(n.position,points[1]);
    assert.equal(n.hand.length,2);assert.equal(n.draw.length,2);
    assert.equal(settle(n).result,'success');
  }
});

test('preview is nonmutating; heat 4 is playable; heat 5 is cutoff ahead of a goal',()=>{
  let s=start('gen','fixed',{config:{goals:[{closenessMin:3,heatMin:4,heatMax:4},{closenessMin:4,heatMin:4,heatMax:4}]}});
  const initial=JSON.stringify(s);
  assert.deepEqual(preview(s,'press'),{position:point(3,4),rawHeat:4,overheat:false,willGain:true});
  assert.equal(JSON.stringify(s),initial);
  const prediction=preview(s,'boast');
  assert.equal(prediction.overheat,true);assert.equal(prediction.willGain,false);
  const aborted=complete(s,'boast');
  assert.equal(aborted.result,'cutoff');assert.equal(aborted.stage,0);
  assert.equal(aborted.draw.length,3);
  s=complete(s,'press');assert.equal(s.result,null);assert.equal(s.phase,'ready');
  assert.equal(s.stage,1);
  assert.equal(complete(s,'boast').stage,1);
  assert.equal(complete(s,'boast').result,'cutoff');
});

test('a turn can award only one truth; the next can gain a second truth even at same coordinates',()=>{
  const order=['wait','listen','press','soothe','joke','boast'];
  const config={initial:point(4,0),goals:Array.from({length:2},()=>({closenessMin:3,heatMin:0,heatMax:1}))};
  let s=start('gen','fixed',{order,config});
  const t1=first(s,'wait');assert.equal(t1.stage,1);assert.deepEqual(t1.position,point(4,0));
  s=settle(t1);
  const t2=first(s,'listen');assert.equal(t2.stage,2);assert.deepEqual(t2.position,point(4,0));
  assert.equal(settle(t2).result,'success');
});

test('exhaustion and withdrawal retain acquired truths; six cards never return mid-match',()=>{
  const config={initial:point(1,0),goals:[{closenessMin:1,heatMin:0,heatMax:0},{closenessMin:4,heatMin:4,heatMax:4}]};
  let s=start('gen','fixed',{order:['joke','listen','wait','press','soothe','boast'],config});
  s=complete(s,'joke');
  assert.equal(s.stage,1);
  const left=withdraw(s);
  assert.equal(left.stage,1);assert.equal(left.result,'withdrawn');assert.equal(left.phase,'ended');assert.deepEqual(reloaded(left),left);
  for(const id of ['listen','wait','press','soothe','boast'])s=complete(s,id);
  assert.equal(s.phase,'ended');
  assert.equal(s.stage,1);assert.equal(s.result,'exhausted');assert.equal(s.used.length,6);
  assert.deepEqual(s.hand,[]);assert.deepEqual(s.draw,[]);
  assert.equal(play(s,'joke'),s);
  assert.deepEqual(start('gen','fixed').hand,characters.gen.fixed.slice(0,3));
});

test('save replay resumes before and after the transaction without duplicates or a reshuffle',()=>{
  const a=start('gen','random',{seed:131313}), b=start('gen','random',{seed:131313});
  assert.deepEqual(a,b);
  const s=start('gen','fixed');
  let d=play(s,'joke');
  assert.deepEqual(d.position,s.position);
  assert.equal(d.hand.length,s.hand.length-1);
  assert.equal(play(d,'press'),d);assert.equal(play(d,'joke'),d);
  assert.deepEqual(reloaded(d),d);
  d=settle(reloaded(d));
  assert.equal(d.phase,'truth');assert.equal(d.history.length,1);assert.equal(d.pending.gainedStage,1);
  assert.deepEqual(reloaded(d),d);
  const next=settle(d);
  assert.deepEqual(reloaded(next),next);
  assert.equal(next.history.length,1);assert.equal(next.stage,1);
  assert.equal(clean({...next,used:['joke','joke']}),null);
  assert.equal(clean({...next,order:next.order.slice(1)}),null);
  assert.deepEqual(clean({...next,position:point(4,4),draw:['joke']}),next);
});

test('balance settings are snapshotted before play and explicit seeds/replay orders preserve the deck',()=>{
  const options={seed:17,config:{handSize:4,initial:point(2,1),baseEffects:{listen:{closeness:2,heat:-2}},effects:{boast:{closeness:3,heat:0}}}};
  const a=start('gen','random',options);
  options.config.initial.heat=4;options.config.effects.boast.heat=4;
  assert.equal(a.position.heat,1);assert.equal(a.hand.length,4);assert.equal(a.draw.length,2);
  assert.deepEqual(effect(a,'listen'),{closeness:2,heat:-2});
  assert.deepEqual(effect(a,'boast'),{closeness:3,heat:0});
  assert.deepEqual(start('gen','random',{seed:1,order:a.order}).order,a.order);
  assert.deepEqual(reloaded(a),a);
});

test('all 720 possible deals for each opponent match the shortest-route distribution and preview',()=>{
  const orders=permutations(ids);
  assert.equal(orders.length,720);
  assert.equal(new Set(orders.map(o=>o.join(','))).size,720);
  const tally={};
  for(const [actor,expected] of [['gen',{2:324,3:276,4:120}],['suzu',{2:288,3:222,4:210}]]){
    const shortest={}, hiddenDraw=new Map();
    let explored=0, startsWithTrap=0, startsWithImmediateCutoff=0;
    for(const order of orders){
      const root=start(actor,'random',{order,seed:0});
      let cutoff=false;
      const finish=s=>{
        explored++;
        assert.deepEqual([...s.hand,...s.draw,...s.used].sort(),[...ids].sort());
        if(s.result)return s.result==='success'?s.used.length:Infinity;
        return Math.min(...s.hand.map(id=>{
          const proof=preview(s,id), next=complete(s,id);
          assert.deepEqual(next.position,proof.position);
          assert.equal(next.stage-s.stage,Number(proof.willGain));
          assert.equal(next.result==='cutoff',proof.overheat);
          if(!s.used.length&&proof.overheat)cutoff=true;
          return finish(next);
        }));
      };
      const outcomes=root.hand.map(id=>{
        const p=preview(root,id);
        if(p.overheat)cutoff=true;
        return finish(complete(root,id));
      });
      const best=Math.min(...outcomes);
      assert(best<Infinity,actor+': '+order);
      shortest[best]=(shortest[best]??0)+1;
      const handKey=[...root.hand].sort().join(',');
      const optimal=root.hand.filter((_,i)=>outcomes[i]===best);
      hiddenDraw.set(handKey,hiddenDraw.has(handKey)
        ?hiddenDraw.get(handKey).filter(id=>optimal.includes(id)):optimal);
      if(outcomes.some(x=>x===Infinity))startsWithTrap++;
      if(cutoff)startsWithImmediateCutoff++;
    }
    assert.deepEqual(shortest,expected,actor+' distribution');
    assert.equal(hiddenDraw.size,20);
    const openingSetsWithoutGuaranteedFastestChoice=[...hiddenDraw].filter(([,optimal])=>!optimal.length).map(([k])=>k);
    tally[actor]={shortest,explored,startsWithTrap,startsWithImmediateCutoff,openingSetsWithoutGuaranteedFastestChoice};
  }
  console.log('Psychology battle verification:',JSON.stringify(tally));
});
