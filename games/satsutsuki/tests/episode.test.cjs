const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const source=file=>readFileSync(path.join(__dirname,'..',file),'utf8');
const checkpoint='nightlight:mio-trial:3';

function open({storage=new Map(),random=0,portrait=false}={}) {
  function element(){
    const children=new Map();
    return {innerHTML:'',textContent:'',attrs:{},dataset:{},open:false,
      querySelector(selector){
        if(!children.has(selector))children.set(selector,element());
        return children.get(selector);
      },
      setAttribute(name,value){this.attrs[name]=value},
      getAttribute(name){return this.attrs[name]},
      addEventListener(){},
      focus(){},
      showModal(){this.open=true},
      close(){this.open=false},
    };
  }
  const page=element(),host=page.querySelector('#stage');
  const overlay=page.querySelector('#case-overlay');
  const stage=host.querySelector('.visual-novel'),panel=host.querySelector('.episode-panel');
  const ctx=vm.createContext({random,
    document:{querySelector:selector=>page.querySelector(selector)},
    window:{scrollTo(){},confirm:()=>true,matchMedia:query=>({matches:query.includes("orientation")?portrait:true})},
    localStorage:{getItem:id=>storage.get(id)??null,setItem:(id,value)=>storage.set(id,value),removeItem:id=>storage.delete(id)},
  });
  vm.runInContext('Math.random=()=>random',ctx);
  for(const file of ['reader-effects.js','cards-ui.js','trial/script.js','trial/characters.js','trial/cards.js',
    'trial/evidence.js','trial/episode.js','trial/progress.js','trial/audio.js','trial/reader.js']) {
    vm.runInContext(source(file),ctx,{filename:file});
  }
  const run=js=>vm.runInContext(js,ctx);
  const get=js=>JSON.parse(run('JSON.stringify('+js+')'));
  const act=action=>run('act('+JSON.stringify(action)+')');
  function throughScene(){
    for(let limit=0;limit<120&&get('state.view')==='read';limit++){
      act(overlay.open?'close-overlay':'advance');
    }
    assert.notEqual(get('state.view'),'read','scene should reach the next interactive step');
  }
  return {run,get,act,throughScene,stage,panel,status:host.querySelector('#investigation-feedback'),overlay,storage};
}

function reachMio(game) {
  game.act('start');
  game.throughScene();
  assert.equal(game.get('state.view'),'ticket');
  game.act('ticket:ticketLeft');
  game.throughScene();
  assert.equal(game.get('state.scene'),'mio');
  assert.equal(game.get('state.view'),'investigate');
}
function cut(game,id) {
  game.act('select:'+id);
  game.act('play');
  assert.equal(game.get('state.scene'),'reaction');
  game.throughScene();
}

test('direct draws keep unplayed cards, replace one slot, and exclude spent cards',()=>{
  const first=open(), second=open({random:0.99});
  reachMio(first);reachMio(second);
  const hand=first.get('state.interviews.mio.hand');
  assert.equal(hand.length,3);
  assert.equal(new Set(hand).size,3);
  assert.notDeepEqual(hand,second.get('state.interviews.mio.hand'));
  assert.deepEqual(first.get("drawCards(['a','b','a'],3,()=>0.99)"),['b','a']);
  cut(first,'floor');
  assert.equal(first.get('state.scene'),'mioTopic2');
  assert.deepEqual(first.get('state.interviews.mio.hand'),['spoon',...hand.slice(1)]);
  assert.deepEqual(first.get('state.interviews.mio.used'),['floor']);
  assert.equal(first.get('state.interviews.mio.remaining'),2);
  first.act('select:floor');first.act('play');
  assert.equal(first.get('state.scene'),'mioTopic2');
  first.act('exchange');
  const exchanged=first.get('state.interviews.mio');
  assert.equal(exchanged.exchanges,0);
  assert.equal(exchanged.remaining,2);
  assert.deepEqual(exchanged.hand,['spoon','sound','acting']);
  first.act('exchange');
  assert.deepEqual(first.get('state.interviews.mio'),exchanged);
  cut(first,'sound');cut(first,'spoon');
  assert(first.get('state.interviews.mio.complete'));
  assert.equal(first.get('state.scene'),'mioClose');
  assert.doesNotMatch(first.panel.innerHTML,/この札を切る/);
  assert.match(first.panel.innerHTML,/放送室へ行く/);
});

test('a short scene pool can run out of cards and still close the interview',()=>{
  const g=open();
  g.run("investigationData.mio.candidates=['tea']");
  reachMio(g);
  assert.deepEqual(g.get('state.interviews.mio.hand'),['tea']);
  g.act('exchange');
  assert.equal(g.get('state.interviews.mio.exchanges'),1);
  cut(g,'tea');
  assert.deepEqual(g.get('state.interviews.mio.hand'),[]);
  assert(g.get('state.interviews.mio.complete'));
});

test('first appearances pause the exact line and the notebook shows only introduced people and earned updates',()=>{
  const g=open();
  g.act('start');
  assert(g.overlay.open);
  assert.match(g.overlay.innerHTML,/志摩/);
  assert.match(g.overlay.innerHTML,/assets\/cast\/shima\/neutral\.webp/);
  assert.deepEqual(g.get('state.seen'),[]);
  g.act('advance');
  assert.equal(g.get('state.at'),0);
  const restored=open({storage:g.storage});
  assert(restored.overlay.open);
  assert.match(restored.overlay.innerHTML,/志摩/);
  restored.act('close-overlay');
  assert.equal(restored.get('state.at'),0);
  assert.match(restored.get('personAdded.textContent'),/志摩 が人物録に追加/);
  assert.equal(open({storage:restored.storage}).get('personAdded.textContent'),'');
  restored.act('advance');
  assert.match(restored.overlay.innerHTML,/ニイナ/);
  restored.act('close-overlay');
  restored.throughScene();
  restored.act('ticket:ticketRight');
  restored.throughScene();
  assert.deepEqual(restored.get('state.seen'),['shima','niina','mio']);
  restored.act('journal');
  assert.match(restored.overlay.innerHTML,/水瀬 澪/);
  assert.doesNotMatch(restored.overlay.innerHTML,/久世 蓮|古賀 志乃/);
  restored.act('gallery');
  assert.match(restored.overlay.innerHTML,/person-card/);
  assert.doesNotMatch(restored.overlay.innerHTML,/久世 蓮|古賀 志乃/);
  restored.act('profile:mio');
  assert.match(restored.overlay.innerHTML,/character-sheet/);
  assert.doesNotMatch(restored.overlay.innerHTML,/通報履歴を見せて/);
  restored.act('close-overlay');
  cut(restored,'tea');
  assert.match(restored.status.textContent,/人物録に追記：水瀬 澪/);
  restored.act('journal');
  restored.act('profile:mio');
  assert.match(restored.overlay.innerHTML,/通報履歴を見せて/);
});

test('selected hand, consumption, and reaction position survive reload and repeated input',()=>{
  const g=open();
  reachMio(g);
  assert.equal(g.stage.querySelector('.speech-box p').textContent,g.get('trialScenes.mio.lines.at(-1).text'));
  assert.equal(g.stage.hidden,false);
  assert.match(g.panel.innerHTML,/class="card-emblem"/);
  g.act('exchange');
  const hand=g.get('state.interviews.mio.hand');
  assert.equal(hand.at(-1),'spoon');
  g.act('select:spoon');
  const restored=open({storage:g.storage,random:0.99});
  assert.deepEqual(restored.get('state.interviews.mio.hand'),hand);
  assert.equal(restored.get('state.selectedCard'),'spoon');
  restored.act('play');
  const used=restored.get('state.interviews.mio');
  assert.deepEqual(used.hand,['floor','sound','confess']);
  assert.deepEqual(used.used,['spoon']);
  assert.doesNotMatch(restored.panel.innerHTML,/この札を切る/);
  restored.act('play');restored.act('exchange');restored.act('select:floor');
  assert.deepEqual(restored.get('state.interviews.mio'),used);
  const immediate=open({storage:g.storage});
  assert.equal(immediate.get('state.scene'),'reaction');
  assert.deepEqual(immediate.get('state.interviews.mio'),used);
  immediate.act('advance');
  const mid=open({storage:g.storage,random:0});
  assert.equal(mid.get('state.at'),1);
  assert.deepEqual(mid.get('state.interviews.mio'),used);
  mid.throughScene();
  assert.deepEqual(mid.get('state.held'),['schedule']);
  assert.equal(mid.get('state.scene'),'mioTopic2');
  assert.match(mid.status.textContent,/手帳に記録/);
  assert.equal(mid.stage.querySelector('.speech-box p').textContent,mid.get('currentScene(state).lines[0].text'));
});

function move(game,site) {
  game.act('site:'+site);
  game.throughScene();
  assert.equal(game.get('state.visit'),site);
  assert(game.get(`state.seen.includes('${site}')`));
}
function solve(game,timeProof) {
  game.act('deduce');
  assert.equal(game.get('state.view'),'deduce');
  game.act('answer:sound:choice:broadcast');game.act('answer:sound:0:splice');game.act('answer:sound:1:'+timeProof);
  game.act('answer:person:choice:koga');game.act('answer:person:0:admission');game.act('answer:person:1:incident');
  game.act('submit');
  const visited=[];
  for(let limit=0;limit<30&&game.get('state.view')==='read';limit++){
    visited.push(game.get('state.scene'));game.act('advance');
  }
  assert(visited.includes('resolution'));
  assert(visited.includes('epilogue'));
  assert.equal(game.get('state.view'),'end');
  assert.match(game.panel.innerHTML,/仮エンディング/);
  assert.equal(open({storage:game.storage}).get('state.view'),'end');
}

test('normal play forms an optional hypothesis, resumes the combination, and solves the case',()=>{
  const g=open();
  reachMio(g);
  g.act('site:ren');g.act('site:koga');g.act('deduce');
  assert.equal(g.get('state.scene'),'mio');
  cut(g,'floor');cut(g,'sound');cut(g,'spoon');
  g.act('combine');
  g.act('combine-file:clasp');g.act('combine-file:cough');g.act('check');
  assert.match(g.panel.innerHTML,/新しい仮説を立てられなかった/);
  assert.deepEqual(g.get('state.held'),['clasp','incident','cough','schedule']);
  g.act('combine-file:clasp');
  const resumed=open({storage:g.storage});
  assert.deepEqual(resumed.get('state.files'),['cough']);
  resumed.act('combine-file:schedule');resumed.act('check');
  assert.equal(resumed.get('state.scene'),'hypothesis');
  const hypothesis=open({storage:g.storage});
  assert.deepEqual(hypothesis.get('state.hypotheses'),['recording']);
  hypothesis.throughScene();
  assert.equal(hypothesis.get('state.scene'),'mioClose');
  hypothesis.act('combine');hypothesis.act('check');
  assert.deepEqual(hypothesis.get('state.hypotheses'),['recording']);
  move(hypothesis,'ren');
  cut(hypothesis,'floor');
  hypothesis.act('select:sound');hypothesis.act('play');
  assert.match(hypothesis.get('currentScene(state).lines[0].text'),/澪ちゃんが昨日も咳を二回/);
  hypothesis.throughScene();
  cut(hypothesis,'spoon');
  assert.equal(hypothesis.get("state.held.filter(id=>id==='schedule').length"),1);
  assert(hypothesis.get("state.flags.includes('scheduleVerified')"));
  hypothesis.act('combine');hypothesis.act('combine-file:splice');hypothesis.act('combine-file:schedule');hypothesis.act('check');
  assert.deepEqual(hypothesis.get('state.proven'),['recording']);
  hypothesis.run('Math.random=()=>0.99');
  move(hypothesis,'koga');
  cut(hypothesis,'confess');cut(hypothesis,'tea');cut(hypothesis,'sound');
  assert.equal(hypothesis.get("state.held.filter(id=>id==='admission').length"),1);
  assert.doesNotMatch(hypothesis.panel.innerHTML,/event:review/);
  hypothesis.act('deduce');
  hypothesis.act('answer:sound:choice:broadcast');hypothesis.act('answer:sound:0:splice');
  hypothesis.act('answer:sound:1:splice');
  hypothesis.act('answer:person:choice:koga');hypothesis.act('answer:person:0:admission');
  hypothesis.act('answer:person:1:incident');
  const final=open({storage:g.storage});
  assert.deepEqual(final.get('state.answers.sound.grounds'),['splice','splice']);
  final.act('submit');
  assert.equal(final.get('state.view'),'deduce');
  assert.match(final.panel.innerHTML,/音の一致と/);
  final.act('return-investigation');
  solve(final,'schedule');
});

test('poor draws and misses still progress; missing proofs unlock finite, resumable follow-ups',()=>{
  const g=open();
  reachMio(g);
  assert(!g.get("state.interviews.mio.hand.includes('spoon')"));
  g.act('event:reviewRecording');
  assert.equal(g.get('state.scene'),'mio');
  cut(g,'tea');cut(g,'sound');cut(g,'acting');
  assert.deepEqual(g.get('state.hypotheses'),[]);
  move(g,'ren');
  cut(g,'floor');
  assert.match(g.status.textContent,/新しい資料は得られなかった/);
  assert.equal(g.get('state.interviews.ren.remaining'),2);
  cut(g,'tea');
  assert.match(g.status.textContent,/相手が警戒しました/);
  assert.deepEqual(g.get('state.interviews.ren.used'),['floor','tea']);
  cut(g,'acting');
  move(g,'koga');
  cut(g,'floor');cut(g,'spoon');cut(g,'acting');
  assert.match(g.panel.innerHTML,/event:reviewRecording/);
  assert.match(g.panel.innerHTML,/event:reviewAdmission/);
  g.act('deduce');
  g.act('answer:sound:choice:broadcast');g.act('answer:sound:0:pin');
  g.act('submit');
  assert.match(g.panel.innerHTML,/data-action="submit" disabled/);
  g.act('answer:sound:1:pin');
  g.act('answer:person:choice:mio');g.act('answer:person:0:pin');g.act('answer:person:1:pin');g.act('submit');
  assert.equal(g.get('state.view'),'deduce');
  assert.match(g.panel.innerHTML,/音の一致と/);
  g.act('return-investigation');
  const interviews=g.get('state.interviews');
  g.act('event:reviewRecording');g.act('advance');
  const resumed=open({storage:g.storage});
  assert.equal(resumed.get('state.scene'),'renReview');
  assert.equal(resumed.get('state.at'),1);
  resumed.throughScene();
  assert.equal(resumed.get('state.view'),'review');
  const reviewing=open({storage:g.storage});
  assert.equal(reviewing.get('state.view'),'review');
  reviewing.act('review:time');
  assert.match(reviewing.panel.innerHTML,/何が流れたかまでは分からない/);
  assert(!reviewing.get("state.held.includes('splice')"));
  reviewing.act('review:compare');reviewing.throughScene();
  reviewing.act('event:reviewRecording');
  assert.equal(reviewing.get('state.scene'),'kogaClose');
  assert.deepEqual(reviewing.get('state.events'),['reviewRecording']);
  reviewing.act('event:reviewAdmission');reviewing.throughScene();
  reviewing.act('review:pull');reviewing.throughScene();
  reviewing.act('event:reviewIncident');reviewing.throughScene();
  reviewing.act('review:floor');reviewing.throughScene();
  assert.deepEqual(reviewing.get('state.interviews'),interviews);
  assert.doesNotMatch(reviewing.panel.innerHTML,/event:review/);
  solve(reviewing,'schedule');
});

test('existing trial checkpoints resume on the same line or continue from the old demo ending',()=>{
  const old='nightlight:mio-trial:1';
  const first=open({storage:new Map([[old,JSON.stringify({view:'card3',at:1,held:[]})]])});
  assert.equal(first.get('state.reaction.card'),'spoon');
  assert.equal(first.get('state.at'),1);
  first.throughScene();
  assert.deepEqual(first.get('state.held'),['schedule']);
  const other=open({storage:new Map([[old,JSON.stringify({view:'end',at:0,held:['schedule','cough'],hypothesis:true})]])});
  assert.equal(other.get('state.scene'),'ren');
  assert.deepEqual(other.get('state.held'),['schedule','cough']);
  assert.deepEqual(other.get('state.hypotheses'),['recording']);
});

test('v2 deduce progress merges the old timer ID and keeps valid evidence selections',()=>{
  const old='nightlight:mio-trial:2';
  const checkpointData={
    view:'deduce',scene:'koga',at:0,held:['timer','schedule','admission'],
    seen:['shima','niina','mio','ren','koga'],attempts:{mio:1,ren:1,koga:1},
    answers:{sound:{choice:'broadcast',file:'timer'}},
  };
  const g=open({storage:new Map([[old,JSON.stringify(checkpointData)]])});
  assert.equal(g.get('state.view'),'deduce');
  assert.deepEqual(g.get('state.held'),['schedule','admission']);
  assert.deepEqual(g.get('state.answers.sound.grounds'),[null,'schedule']);
  assert(g.get("state.flags.includes('scheduleVerified')"));
  assert(g.get('siteIds.every(site=>state.interviews[site].complete)'));
  assert.match(g.panel.innerHTML,/data-action="submit" disabled/);
});

test('a broken checkpoint is preserved until the player confirms reset',()=>{
  const saved='{"view":"read","scene":"missing","at":0}';
  const g=open({storage:new Map([[checkpoint,saved]])});
  assert.match(g.panel.innerHTML,/保存データを再開できません/);
  g.act('start');
  assert.equal(g.storage.get(checkpoint),saved);
  g.act('clear-save');
  assert(!g.storage.has(checkpoint));
  reachMio(g);
});

test('scenario cards, nodes, evidence, people, and progression references are valid',()=>{
  const g=open();
  const data=g.get('({actionCards,characters,episodeFiles,testimonyIds,episodeScenes,investigationData,'+
    'interviewRules,interviewFlow,investigationEvents,investigationRoutes,hypothesisRecipes,finalDeduction})');
  const node=id=>assert(Object.hasOwn(data.episodeScenes,id),`unknown node ${id}`);
  const file=id=>assert(Object.hasOwn(data.episodeFiles,id),`unknown file ${id}`);
  const hypothesis=id=>assert(Object.hasOwn(data.hypothesisRecipes,id),`unknown hypothesis ${id}`);
  const site=id=>assert(Object.hasOwn(data.investigationData,id),`unknown interview ${id}`);
  const person=id=>assert(Object.hasOwn(data.characters,id),`unknown person ${id}`);
  const card=id=>assert(Object.hasOwn(data.actionCards,id),`unknown card ${id}`);
  const transition=id=>{
    if(!['ticket','cards','complete-interview','resume-investigation','review-choice','resume-office','end'].includes(id))node(id);
  };
  function effects(value={}){
    (value.files??[]).forEach(file);
    [...(value.hypotheses??[]),...(value.proven??[])].forEach(hypothesis);
  }
  function requirements(value={}){
    effects(value);
    (value.completed??[]).forEach(site);
  }
  function outcome(value){
    assert(['effective','partial','miss','backfire'].includes(value.type));
    assert(value.lines.length);
    value.lines.filter(line=>!['thought','radio'].includes(line.voice)).forEach(line=>person(line.voice));
    effects(value);
    if(value.next)node(value.next);
    for(const variant of value.variants??[]){
      if(variant.after)card(variant.after);
      requirements(variant.requires);outcome(variant);
    }
  }
  for(const [id,scene] of Object.entries(data.episodeScenes)){
    person(scene.partner);
    assert(scene.lines.length,id);
    scene.lines.filter(line=>!['thought','radio'].includes(line.voice)).forEach(line=>person(line.voice));
    if(scene.site)site(scene.site);
    transition(scene.next);
    for(const [cardId,result] of Object.entries(scene.outcomes??{})){card(cardId);outcome(result)}
    for(const cardId of scene.candidates??[]){
      card(cardId);
      assert(data.investigationData[scene.site??id]?.outcomes[cardId],`missing default outcome for ${id}:${cardId}`);
    }
    effects(scene.effects);
    for(const branch of scene.branches??[]){requirements(branch.requires);transition(branch.next)}
  }
  for(const [id,interview] of Object.entries(data.investigationData)){
    node(id);
    const flow=data.interviewFlow[id];
    assert(flow.topics.length>=({ ...data.interviewRules,...interview.rules }).actions-1);
    for(const next of [...flow.topics,flow.close]){
      node(next);
      assert.equal(data.episodeScenes[next].site,id);
    }
    for(const [id,result] of Object.entries(interview.outcomes)){card(id);outcome(result)}
    for(const cardId of interview.candidates??[]){card(cardId);assert(interview.outcomes[cardId])}
  }
  for(const {to,from,requires} of data.investigationRoutes){from.forEach(site);site(to);requirements(requires)}
  data.testimonyIds.forEach(file);
  for(const {recipes} of Object.values(data.hypothesisRecipes)){
    for(const recipe of recipes){
      effects(recipe);effects(recipe.effects);requirements(recipe.requires);
      (recipe.from??[]).forEach(site);
      (recipe.testimony??[]).forEach(id=>assert(data.testimonyIds.includes(id)));
      if(recipe.scene)node(recipe.scene);
    }
  }
  const final=data.finalDeduction;
  node(final.scene);requirements(final.requires);effects(final.effects);
  for(const question of final.questions){
    assert(question.choices.some(([id])=>id===question.answer));
    for(const combination of question.combinations){
      assert.equal(combination.length,question.grounds.length);
      combination.forEach(id=>Object.hasOwn(data.hypothesisRecipes,id)?hypothesis(id):file(id));
    }
    Object.values(question.proofRequires??{}).forEach(requirements);
  }
  for(const event of Object.values(data.investigationEvents)){
    node(event.scene);requirements(event.requires);(event.from??[]).forEach(site);
    if(event.missingFile)file(event.missingFile);
    if(event.missingProof)assert(final.questions.some(q=>q.id===event.missingProof));
    if(event.check){
      node(event.check.success);
      assert(event.check.options.some(([id])=>id===event.check.answer));
    }
  }
});

test('Mio hears the same sound card differently depending on whether her position was checked first',()=>{
  const early=open();
  reachMio(early);
  cut(early,'sound');cut(early,'tea');cut(early,'acting');
  assert(early.get("state.held.includes('cough')"));
  assert(!early.get("state.held.includes('speaker')"));

  const prepared=open({random:0.99});
  reachMio(prepared);
  cut(prepared,'acting');
  assert.match(prepared.panel.innerHTML,/通りのスピーカー/);
  prepared.act('exchange');
  assert(prepared.get("state.interviews.mio.hand.includes('sound')"));
  prepared.act('select:sound');prepared.act('play');
  const resumed=open({storage:prepared.storage});
  assert.match(resumed.get('currentScene(state).lines.at(-1).text'),/スピーカーを見上げました/);
  resumed.throughScene();
  assert(resumed.get("state.held.includes('speaker')"));
});

test('a backfire leaves Mio guarded and changes later card results, while a miss adds no new penalty',()=>{
  const g=open();
  reachMio(g);
  cut(g,'floor');
  g.act('exchange');
  cut(g,'acting');
  assert.match(g.status.textContent,/相手が警戒しました/);
  assert(g.get("state.flags.includes('mioGuarded')"));
  assert.match(g.panel.innerHTML,/コップを握ったまま/);
  const repaired=open({storage:new Map(g.storage)});
  cut(g,'sound');
  assert.match(g.status.textContent,/新しい資料は得られなかった/);
  assert.deepEqual(g.get('state.flags'),['mioGuarded']);
  assert(!g.get("state.held.includes('cough')"));
  cut(repaired,'tea');
  assert(!repaired.get("state.flags.includes('mioGuarded')"));
  assert(repaired.get("state.held.includes('call')"));
});

test('new hypotheses unlock distinct follow-ups and a topic-specific card effect',()=>{
  const g=open();
  reachMio(g);
  cut(g,'tea');cut(g,'spoon');cut(g,'acting');
  g.act('combine');g.act('combine-file:sight');g.act('combine-file:call');g.act('check');
  assert.deepEqual(g.get('state.hypotheses'),['timeWindow']);
  assert.match(g.panel.innerHTML,/event:mioTiming/);
  g.act('event:mioTiming');g.throughScene();
  assert(g.get("state.events.includes('mioTiming')"));
  move(g,'ren');
  cut(g,'floor');cut(g,'tea');cut(g,'acting');
  assert(g.get("state.flags.includes('scheduleVerified')"));

  const other=open();
  reachMio(other);
  cut(other,'floor');cut(other,'tea');cut(other,'spoon');
  move(other,'ren');
  cut(other,'floor');cut(other,'tea');cut(other,'acting');
  assert(!other.get("state.flags.includes('scheduleVerified')"));
  move(other,'koga');
  cut(other,'floor');
  other.act('combine');other.act('combine-file:clasp');other.act('combine-file:pin');other.act('check');
  assert(other.get("state.hypotheses.includes('canConnection')"));
  assert.match(other.panel.innerHTML,/event:kogaMetal/);
  const session=other.get('state.interviews.koga');
  other.act('event:kogaMetal');other.throughScene();
  assert.deepEqual(other.get('state.interviews.koga'),session);
});

test('the optional opening practice resumes the exact office line without spending an interview action',()=>{
  const g=open();
  g.act('start');
  for(let i=0;i<9&&!g.panel.innerHTML.includes('practice:floor');i++){
    g.act(g.overlay.open?'close-overlay':'advance');
  }
  assert.match(g.panel.innerHTML,/practice:floor/);
  const at=g.get('state.at');
  g.act('practice:floor');
  const resumed=open({storage:g.storage});
  assert.equal(resumed.get('state.scene'),'officePracticeFloor');
  while(resumed.get('state.scene')==='officePracticeFloor')resumed.act('advance');
  assert.equal(resumed.get('state.scene'),'office');
  assert.equal(resumed.get('state.at'),at);
  assert.deepEqual(resumed.get('state.interviews'),{});
  assert.doesNotMatch(resumed.panel.innerHTML,/practice:floor/);
});

test('a follow-up changes with the previous card and the same line survives reloading',()=>{
  const game=open();
  reachMio(game);
  cut(game,'floor');game.act('advance');
  while(game.get('state.scene')==='reaction')game.act('advance');
  assert.equal(game.get('state.scene'),'mioTopic2');
  const line=game.get('currentScene(state).lines[0].text');
  assert.match(line,/金具はここに置いとく/);
  const resumed=open({storage:game.storage});
  assert.equal(resumed.get('currentScene(state).lines[0].text'),line);
  assert.equal(resumed.get('state.at'),0);
});

test('pre-deduction dialogue stays within the evidence and leaves the fall for resolution',()=>{
  const game=open();
  const data=game.get('({investigationData,episodeScenes,episodeFiles,finalDeduction})');
  for(const choice of ['tea','confess']){
    const result=data.investigationData.koga.outcomes[choice];
    assert.ok(result.files.includes('admission'));
    assert.doesNotMatch(result.lines.map(l=>l.text).join('\n'),/倒れた|よろけて|頭を打った/);
  }
  assert.match(data.episodeFiles.schedule[1],/実際に回ったリールや、何が録ってあったかはここからは分からない/);
  assert.match(data.episodeFiles.incident[1],/誰が外したか、何時に外れたかは分からない/);
  assert.match(data.finalDeduction.questions[1].prompt,/誰に何を聞く/);
  assert.match(data.episodeScenes.resolution.lines.map(l=>l.text).join('\n'),/椅子に足を取られた/);
});

test('opening clarifies the queue with Niina’s pose and anchors the sound to Nightlight’s storefront',()=>{
 const g=open();
 g.act('start');
 assert.match(g.stage.querySelector('.scene-stage').querySelector('.scene-bg').src,/trial\/office\.webp$/);
 const next=()=>g.act(g.overlay.open?'close-overlay':'advance');
 for(let i=0;i<12&&!(g.stage.querySelector('.scene-stage').querySelector('.position-right').src??'').includes('queue-sign');i++)next();
 assert.match(g.stage.querySelector('.scene-stage').querySelector('.position-right').src,/niina\/queue-sign\.webp$/);
 g.throughScene();
 g.act('ticket:ticketLeft');
 while(g.get('state.scene')==='ticketLeft')next();
 assert.match(g.stage.querySelector('.scene-stage').querySelector('.scene-bg').src,/trial\/lottery\.webp$/);
 for(let i=0;i<20&&!(g.stage.querySelector('.scene-stage').querySelector('.scene-bg').src??'').includes('nightlight');i++)next();
 assert.match(g.stage.querySelector('.scene-stage').querySelector('.scene-bg').src,/trial\/nightlight\.webp$/);
 g.act('back');
 assert.match(g.stage.querySelector('.scene-stage').querySelector('.scene-bg').src,/trial\/lottery\.webp$/);
 g.act('advance');
 for(let i=0;i<24&&!(g.stage.querySelector('.scene-stage').querySelector('.position-left').src??'').includes('check-watch');i++)next();
 assert.match(g.stage.querySelector('.scene-stage').querySelector('.position-left').src,/shima\/check-watch\.webp$/);
 assert.match(g.stage.querySelector('.speech-box p').textContent,/九時十五分/);
 const restored=open({storage:g.storage});
 assert.match(restored.stage.querySelector('.scene-stage').querySelector('.scene-bg').src,/trial\/nightlight\.webp$/);
 assert.match(restored.stage.querySelector('.scene-stage').querySelector('.position-left').src,/shima\/check-watch\.webp$/);
 restored.throughScene();
 assert.match(restored.stage.querySelector('.scene-stage').querySelector('.scene-bg').src,/bg\/cafe\.webp$/);
});

test('old opening saves map past new dialogue inserts without skipping a story beat',()=>{
 const g=open();
 const base=g.get('fresh()');
 const migrate=(scene,at)=>{
  const raw={...base,view:'read',scene,at,seen:['shima','niina']};
  delete raw.openingRevision;
  delete raw.castIntroRevision;
  const one=open({storage:new Map([[checkpoint,JSON.stringify(raw)]])});
  const two=open({storage:one.storage});
  assert.equal(two.get('state.at'),one.get('state.at'));
  return one;
 };
 const street=migrate('street',14);
 assert.equal(street.get('state.at'),20);
 assert.match(street.stage.querySelector('.speech-box p').textContent,/腕時計/);
 const office=migrate('office',10);
 assert.equal(office.get('state.at'),12);
 assert.match(office.stage.querySelector('.speech-box p').textContent,/撮るんですね/);
});

test('journal adds actions only once completed and reveals drawings only for held evidence',()=>{
 const game=open();reachMio(game);
 game.act('journal');
 assert.match(game.overlay.innerHTML,/操作を見返す/);
 assert.match(game.overlay.innerHTML,/福引で選んだ券/);
 assert.doesNotMatch(game.overlay.innerHTML,/crescent-clasp\.webp|schedule\.webp/);
 game.act('close-overlay');
 game.act('select:floor');game.act('play');
 assert.equal(game.get('state.journalLog.length'),1);
 const resumed=open({storage:game.storage});
 resumed.throughScene();
 assert.equal(resumed.get('state.journalLog.length'),2);
 assert.deepEqual(resumed.get('state.journalLog.at(-1).found'),['clasp','incident']);
 resumed.act('journal');
 assert.match(resumed.overlay.innerHTML,/澪：床に寝転がる/);
 assert.match(resumed.overlay.innerHTML,/crescent-clasp\.webp/);
 assert.match(resumed.overlay.innerHTML,/blue-tin\.webp/);
 assert.doesNotMatch(resumed.overlay.innerHTML,/schedule\.webp|tape-label\.webp/);
 const reload=open({storage:game.storage});reload.act('journal');
 assert.equal(reload.get('state.journalLog.length'),2);
 assert.match(reload.overlay.innerHTML,/選んだ行動を見返す（2件）/);
});

test('new names arrive in character dialogue without resolving the mystery early',()=>{
 const g=open();
 const scenes=g.get('episodeScenes');
 for(const [name,voice,scene] of [
  ['助手・ニイナ','niina','office'],['水瀬澪です','mio','mio'],
  ['久世蓮です','ren','ren'],['古賀志乃','koga','koga'],
 ])assert(scenes[scene].lines.some(line=>line.voice===voice&&line.text.includes(name)));
 assert.doesNotMatch(scenes.koga.lines.map(l=>l.text).join('\n'),/妹|蓋を引いた|倒れた/);
});

test('old journals keep evidence and add no speculative history',()=>{
 const game=open();reachMio(game);cut(game,'floor');
 const saved=JSON.parse(game.storage.get(checkpoint));delete saved.journalLog;
 const restored=open({storage:new Map([[checkpoint,JSON.stringify(saved)]])});
 assert.deepEqual(restored.get('state.journalLog'),[]);
 restored.act('journal');
 assert.match(restored.overlay.innerHTML,/crescent-clasp\.webp/);
 assert.doesNotMatch(restored.overlay.innerHTML,/澪：床に寝転がる/);
});

test('investigation goals follow real routes and distinguish missing files from ready deductions',()=>{
  const g=open();
  reachMio(g);
  assert.match(g.panel.innerHTML,/いまの目的.*澪が何を見聞きしたか/);
  assert.doesNotMatch(g.panel.innerHTML,/次の行き先：放送室/);
  cut(g,'tea');cut(g,'sound');cut(g,'acting');
  assert.match(g.panel.innerHTML,/次の行き先：放送室へ行く/);
  move(g,'ren');
  assert.match(g.panel.innerHTML,/いつ・どうやって流したのか/);
  cut(g,'floor');cut(g,'tea');cut(g,'acting');
  assert.match(g.panel.innerHTML,/次の行き先：花屋へ行く/);
  move(g,'koga');
  assert.match(g.panel.innerHTML,/志乃が店を訪ねたか/);
  cut(g,'floor');cut(g,'spoon');cut(g,'acting');
  assert.match(g.panel.innerHTML,/通りで聞こえた音と店の中で起きたことの資料が足りない/);

  g.act('deduce');
  assert.match(g.panel.innerHTML,/class="deduction-recovery"/);
  g.act('answer:sound:choice:live');
  g.act('return-investigation');
  assert.equal(g.get('state.view'),'investigate');
  g.act('event:reviewRecording');g.throughScene();g.act('review:compare');g.throughScene();
  assert.match(g.panel.innerHTML,/店の中で起きたことの資料が足りない/);
  assert.doesNotMatch(g.panel.innerHTML,/通りで聞こえた音と店の中で起きたことの資料が足りない/);
  g.act('event:reviewAdmission');g.throughScene();g.act('review:pull');g.throughScene();
  if(!g.get("state.held.includes('incident')")){
    g.act('event:reviewIncident');g.throughScene();g.act('review:floor');g.throughScene();
  }
  assert.match(g.panel.innerHTML,/必要な資料がそろった/);
  g.act('deduce');
  assert.equal(g.get('state.answers.sound.choice'),'live');
  assert.doesNotMatch(g.panel.innerHTML,/class="deduction-recovery"/);
  assert.match(g.panel.innerHTML,/data-action="submit" disabled/);
  assert.match(open({storage:g.storage}).panel.innerHTML,/二つの問いに答えを一つ、根拠を二つずつ/);
});

test('the first hand explains commitment and separates selection, use and evidence feedback',()=>{
  const g=open();
  reachMio(g);
  assert.match(g.panel.innerHTML,/初めての札/);
  assert.match(g.panel.innerHTML,/ここで初めて残り行動が1回減ります/);
  assert.match(g.panel.innerHTML,/data-action="play" disabled/);
  g.act('select:floor');
  assert.match(g.panel.innerHTML,/選択中：.*床に寝転がる/);
  assert.match(g.panel.innerHTML,/まだ行動は使っていません/);
  assert.equal(g.get('state.interviews.mio.remaining'),3);
  g.act('select:floor');
  assert.doesNotMatch(g.panel.innerHTML,/class="card-preview"/);
  g.act('select:floor');g.act('play');
  assert.match(g.status.textContent,/札を切った：床に寝転がる.*残り行動 2 回/);
  assert.equal(g.status.dataset.event,'card-cut');
  const restored=open({storage:g.storage});
  assert.equal(restored.status.dataset.event,'card-cut');
  restored.throughScene();
  assert.match(restored.status.textContent,/手帳に記録/);
  assert.equal(restored.status.dataset.event,'found');
  assert.doesNotMatch(restored.panel.innerHTML,/初めての札/);
});

test('deck reference and committed stage card preserve the current hand and progress',()=>{
  const g=open();
  reachMio(g);
  const before=g.get('state');
  const badge=g.stage.querySelector('.scene-stage').querySelector('.stage-card');
  assert.equal(badge.hidden,true);
  g.act('deck');
  assert.match(g.overlay.innerHTML,/今日の先生の札/);
  assert.equal((g.overlay.innerHTML.match(/data-card-state="手札"/g)??[]).length,3);
  assert.match(g.overlay.innerHTML,/data-card-state="候補"/);
  assert.deepEqual(g.get('state'),before);
  g.act('close-overlay');
  g.act('select:floor');g.act('play');
  assert.equal(badge.hidden,false);
  assert.equal(badge.dataset.card,'floor');
  assert.match(badge.innerHTML,/床に寝転がる/);
  g.act('deck');
  assert.match(g.overlay.innerHTML,/data-card-state="使用済み"/);
  g.act('close-overlay');
  const loaded=open({storage:g.storage});
  assert.equal(loaded.stage.querySelector('.scene-stage').querySelector('.stage-card').dataset.card,'floor');
  assert.equal(loaded.get('state.interviews.mio.remaining'),2);
  loaded.throughScene();
  assert.equal(loaded.stage.querySelector('.scene-stage').querySelector('.stage-card').hidden,true);
});

test('recording-room cards preview situational intent without spending or exposing an outcome',()=>{
  const g=open();
  reachMio(g); cut(g,'floor'); cut(g,'sound'); cut(g,'spoon');
  move(g,'ren');
  assert.match(g.panel.innerHTML,/放送卓には大事な機材がある/);
  const oldHand=g.get('state.interviews.ren.hand');
  g.act('select:tea');
  assert.match(g.panel.innerHTML,/放送卓には大事な機材がある。 まだ行動は使っていません。/);
  assert.deepEqual(g.get('state.interviews.ren.hand'),oldHand);
  assert.equal(g.get('state.interviews.ren.remaining'),3);
  assert.doesNotMatch(g.panel.innerHTML,/手帳に記録|確認灯もＢ/);
  g.act('select:tea');cut(g,'tea');
  assert(g.get("state.flags.includes('renGuarded')"));
  assert.match(g.get("investigationCardHint('ren','sound')"),/テープを手放していない/);
  assert.equal(g.get("investigationCardHint('mio','sound')"),g.get('actionCards.sound.hint'));
});

test('portrait reading chooses its dedicated opening art while desktop keeps the existing art',()=>{
  const phone=open({portrait:true}), desktop=open();
  phone.act('start');desktop.act('start');
  const source=g=>g.stage.querySelector('.scene-stage').querySelector('.scene-bg').src;
  assert.match(source(phone),/office-phone[.]webp$/);
  assert.match(source(desktop),/office[.]webp$/);
});

test('authored dialogue marks retain exact words, including overlaps and absent phrases',()=>{
  const g=open();
  const phrase='「九時十五分」<札>';
  const runs=g.get(`dialogueMarkRuns(${JSON.stringify(phrase)}, {clue:['九時十五分','十五分','未取得'],guide:['<札>']})`);
  assert.equal(runs.map(run=>run.text).join(''),phrase);
  assert.deepEqual(runs.filter(run=>run.tone).map(run=>[run.text,run.tone]),[['九時十五分','clue'],['<札>','guide']]);
  assert(g.get(`Object.values(episodeScenes).flatMap(scene=>scene.lines).some(line=>line.marks?.clue?.includes('九時十五分'))`));
  assert(g.get(`Object.values(episodeScenes).flatMap(scene=>scene.lines).some(line=>line.marks?.guide?.includes('靴の絵の紙'))`));
});
