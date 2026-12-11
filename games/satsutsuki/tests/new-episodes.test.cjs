'use strict';
// Story episodes built on shared/episode-kit.js: definitions, battle balance and a full playthrough each.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const chapter=require('../core/chapter'), validate=require('../core/validate-episode');
const engine=require('../psychology-battle/state');
const prize=require('../episodes/01-prize/episode');
const episodes=['02-witness','03-umbrella','04-reply']
  .filter(id=>fs.existsSync(path.join(__dirname,'../episodes',id,'episode.js')))
  .map(id=>require('../episodes/'+id+'/episode'));
const assetExists=(group,p)=>fs.existsSync(path.join(__dirname,'..',group,p));
const snapshot=(st,retries=0)=>({version:1,st,retries,revision:1,closing:true});
const action=(e,id)=>id==='shuffle'?engine.shuffle(e):engine.settle(id==='ask'?engine.ask(e):engine.play(e,id));

function play(ep){
  const M=chapter(ep);
  const restore=s=>M.clean(JSON.parse(JSON.stringify(s)));
  const reduce=(s,id)=>{const next=M.reduce(s,id);assert.notEqual(next,s,ep.id+' '+id);return next;};
  const drain=s=>{for(let i=0;s.scene&&i<80;i++)s=reduce(s,'advance');assert.equal(s.scene,null,ep.id+' scene did not end');return s;};
  let s=drain(M.fresh()), battles=0;
  const locations=Object.keys(ep.story.locations);
  for(let round=0;round<12&&!M.ready(s);round++){
    for(const loc of locations){
      if(s.location!==loc)s=drain(reduce(s,'travel:'+loc));
      for(const menu of ['inspect','talk','interview']){
        for(const option of M.actions(s,menu)){
          if(option.done||option.disabled||M.ready(s))continue;
          s=reduce(s,option.id);
          if(s.psychology.active){
            s=drain(s);
            const e0=engine.start(s.psychology.active.scenario,'fixed',{shuffleSeed:2});
            s=restore(M.saveBattle(s,snapshot(e0)));
            const plan=engine.analyze(e0);assert(plan.possible,ep.id+' battle not winnable: '+option.id);
            const e=plan.route.reduce(action,e0);
            s=M.finishBattle(M.saveBattle(s,snapshot(e)),engine.summary(e));battles++;
          }
          s=drain(s);
        }
      }
    }
  }
  assert(M.ready(s),ep.id+' never became ready; files '+s.files.join(','));
  assert.equal(s.files.length,Object.keys(ep.story.files).length);
  assert.equal(battles,ep.rules.interviews.filter(q=>q.scenario).length);
  s=reduce(s,'deduce:start');
  // A wrong answer is rejected with feedback and can be revised.
  const first=ep.story.questions[0], wrong=first.choices.find(c=>c.id!==first.answer);
  for(const id of ['deduce:choice:'+wrong.id,...first.evidence.map(e=>'deduce:file:'+e),'deduce:submit'])s=reduce(s,id);
  assert.equal(s.puzzle.index,0);assert(s.puzzle.feedback);
  for(const q of ep.story.questions){
    if(s.puzzle.selected.length)for(const e of [...s.puzzle.selected])s=reduce(s,'deduce:file:'+e);
    for(const id of ['deduce:choice:'+q.answer,...q.evidence.map(e=>'deduce:file:'+e)])s=reduce(s,id);
    s=reduce(s,'deduce:submit');
  }
  s=drain(restore(s));
  assert.equal(s.done,true,ep.id+' did not reach the end');
  assert.equal(restore(s).done,true);
  return s;
}

for(const ep of episodes){
  test(ep.id+' validates with its assets and has its own save key',()=>{
    assert.deepEqual(validate(ep,{assetExists}),[]);
    assert.notEqual(ep.saveKey,prize.saveKey);
    assert.equal(new Set([prize,...episodes].map(x=>x.saveKey)).size,episodes.length+1);
    for(const q of ep.story.questions)for(const e of q.evidence)assert(Object.hasOwn(ep.story.files,e));
  });
  test(ep.id+' highlighted words and person notes still match their lines',()=>{
    for(const [scene,beats] of Object.entries(ep.story.scenes)){
      for(const beat of beats){
        for(const words of Object.values(beat.marks??{}))for(const w of words)assert(beat.text.includes(w),scene+': 「'+w+'」 is not in 「'+beat.text+'」');
        for(const id of [beat.personNote].flat().filter(Boolean))assert(Object.hasOwn(ep.intelContent.people,id),scene+': unknown person note '+id);
      }
    }
  });
  test(ep.id+' opens in the detective office and moves to the case location',()=>{
    const stages=ep.presentation.onBackdrop, intro=ep.story.scenes.intro;
    for(const [scene,beats] of Object.entries(ep.story.scenes))for(const beat of beats){
      if(beat.backdrop===undefined)continue;
      assert(Object.hasOwn(stages,beat.backdrop),scene+': unknown backdrop '+beat.backdrop);
      const stage=stages[beat.backdrop];
      for(const p of [stage.bg,stage.phoneBg].filter(Boolean))assert(assetExists('assets',p),'missing '+p);
    }
    assert.equal(stages.agency.label,'志摩探偵事務所');
    assert.equal(intro[0].backdrop,'agency');
    assert.equal(intro.at(-1).backdrop,undefined,'exploration should start at the case location');
    // Only Shima and Niina speak in the office part of the intro.
    const office=intro.slice(0,intro.findIndex(b=>b.backdrop!=='agency'));
    assert(office.length>=8);
    for(const b of office)assert(['thought','shima','niina'].includes(b.who),b.text);
  });
  test(ep.id+' keeps progress from an older save but restarts a half-read scene',()=>{
    const M=chapter(ep);
    const old={...M.fresh(),scriptRevision:1,scene:'intro',line:5};
    const s=M.clean(JSON.parse(JSON.stringify(old)));
    assert.equal(s.scene,'intro');assert.equal(s.line,0);
    assert(ep.rules.scriptRevision>=2);
  });
  test(ep.id+' plays from the opening to the ending',()=>{play(ep);});
  test(ep.id+' battles need several cards and stay winnable on most deals',()=>{
    for(const [id] of Object.entries(ep.battles.scenarios)){
      const fixed=engine.analyze(engine.start(id,'fixed',{shuffleSeed:2}));
      assert(fixed.possible,id);assert(fixed.minCards>=2,id+' is won with '+fixed.minCards+' card(s)');
      let wins=0;const tries=60;
      for(let seed=1;seed<=tries;seed++)if(engine.analyze(engine.start(id,'random',{seed:seed*7919,shuffleSeed:seed})).possible)wins++;
      assert(wins/tries>=0.6,id+' winnable on '+wins+'/'+tries+' random deals');
    }
  });
}
test('a defeat costs one life and grants nothing',()=>{
  const ep=episodes[0], M=chapter(ep);
  let s=M.fresh();
  const q=ep.rules.interviews.find(x=>x.scenario);
  const location=q.location??Object.keys(ep.story.locations).find(k=>ep.story.locations[k].actor===q.actor);
  const st={...s,scene:null,location,files:Object.keys(ep.story.files).filter(f=>(q.unlock?.evidence??[]).includes(f))};
  let t=M.reduce(st,'ask:'+q.id);
  assert(t.psychology.active,'battle did not start');
  for(let i=0;t.scene&&i<20;i++)t=M.reduce(t,'advance');
  let e=engine.start(q.scenario,'fixed',{shuffleSeed:2});
  t=M.saveBattle(t,snapshot(e));
  e=['ask',e.hand[0],'ask'].reduce(action,e);
  assert.equal(e.result,'failed');
  t=M.saveBattle(t,snapshot(e));
  assert.equal(M.life(t),M.maxLife-1);
  assert(!q.onSuccess.grantEvidence.some(f=>t.files.includes(f)));
});

// 第二話：任意会話を一つも読まずに、調べる順番を変えても最後まで通る。初対面の会話は一度だけ。
{
  const ep=episodes.find(e=>e.id==='02-witness');
  if(ep)test('02-witness clears with required steps only, in either order, and introductions play once',()=>{
    const M=chapter(ep);
    const run=steps=>{
      const seen=[];
      const drain=s=>{for(let i=0;s.scene&&i<99;i++){if(s.line===0)seen.push(s.scene);s=M.reduce(s,'advance');}return s;};
      let s=drain(M.fresh());
      for(const id of steps){
        s=M.reduce(s,id);
        if(s.psychology.active){
          s=drain(s);
          const e0=engine.start(s.psychology.active.scenario,'fixed',{shuffleSeed:2});
          const e=engine.analyze(e0).route.reduce(action,e0);
          s=M.finishBattle(M.saveBattle(s,snapshot(e)),engine.summary(e));
        }
        s=drain(s);
      }
      assert(M.ready(s),'not ready: '+s.files.join(','));
      return seen;
    };
    const A=['inspect:frame','inspect:tube','inspect:board','ask:fumieWitness','travel:reception','inspect:slip','travel:archive','inspect:ledger','travel:reception','ask:saeSlip','travel:archive','ask:kidoSeal'];
    const B=['travel:archive','inspect:ledger','travel:reception','inspect:slip','ask:saeSlip','travel:gallery','inspect:board','inspect:tube','inspect:frame','travel:archive','ask:kidoSeal','travel:gallery','ask:fumieWitness'];
    for(const route of [A,B]){
      const seen=run(route);
      for(const intro of ['arriveReception','arriveArchive'])assert.equal(seen.filter(x=>x===intro).length,1,intro);
      for(const optional of ['fumieTalk','saeTalk','kidoTalk','archiveShelf'])assert(!seen.includes(optional));
    }
  });
}
