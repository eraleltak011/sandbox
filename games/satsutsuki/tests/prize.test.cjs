const {test}=require('node:test');
const a=require('node:assert/strict');
const story=require('../prize/story');
const guide=require('../prize/guides');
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

test('new starts get the phased cinematic intro; current edition resumes by beat',()=>{
  const initial=fresh();
  a.equal(initial.scene,'coldOpen');
  a.deepEqual(story.scenes.coldOpen.map(beat=>beat.backdrop).filter(Boolean),['blackout','street','office']);
  const prior={...initial,scene:'officeIntro',line:3};
  a.deepEqual(snap(prior),prior);
  a.equal(drain(initial).location,'office');
  a.equal(story.scenes.officeIntro[5].prop,'officeSign');
  a.ok(story.scenes.ticketRight.some(beat=>beat.prop==='tempura'&&beat.text.includes('天ぷら')));
  a.equal(story.scenes.incident[0].prop,'prizeList');
});
test('stock first never presumes the torn tag, the ledger or a prior chair conversation',()=>{
  const stock=steps(start(),'travel:stock');
  const initialCrate=reduce(stock,'inspect:crate');
  a.equal(initialCrate.scene,'stockCrate');a.ok(!story.scenes[initialCrate.scene].some(x=>x.text.includes('台に残って')));
  const withTag=steps(stock,'travel:plaza','inspect:tag','travel:stock');
  a.equal(reduce(withTag,'inspect:crate').scene,'stockCrateAfter');
  a.ok(steps(withTag,'inspect:crate').files.includes('crate'));
  const before=reduce(stock,'ask:wataru');
  a.equal(before.scene,'wataruAsk');a.ok(!story.scenes[before.scene].some(x=>/帳面|記録/.test(x.text)));
  const after=steps(stock,'inspect:record');
  a.equal(reduce(after,'ask:wataru').scene,'wataruAskRecord');
  a.ok(!story.scenes[reduce(stock,'play:cry').scene].some(x=>x.text.includes('さっき')));
});
test('damaged kettle only appears after the solved hypothesis and the courier grants permission',()=>{
  const entry=Object.entries(story.scenes).filter(([,beats])=>beats.some(x=>x.prop==='kettleDamaged'));
  a.deepEqual(entry.map(([scene])=>scene),['solveOpen','solveGenPayoff']);
  const beats=story.scenes.solveOpen;
  a.ok(beats.findIndex(beat=>beat.text.includes('開けてください'))<beats.findIndex(beat=>beat.prop==='kettleDamaged'));
  a.equal(story.questions.at(-1).answer,'repair');
  a.deepEqual(story.questions.at(-1).evidence,['chip','promise']);
});
test('gen and wataru each get a distinct payoff, and both payoffs chain without blocking no-card endings',()=>{
  const gen=steps(start(),'play:joke'), wataru=steps(start(),'travel:stock','play:cry'), both=steps(gen,'travel:stock','play:cry');
  const scenesFor=st=>{
    const visited=new Set();
    st=solve(allEvidence(st));
    for(let i=0;st.scene;i++){
      a.ok(i<60);
      visited.add(st.scene);
      const reloaded=snap(st);
      a.deepEqual(reloaded,st);
      st=reduce(st,'advance');
    }
    a.ok(st.done);
    return [...visited].filter(k=>k.endsWith('Payoff'));
  };
  a.deepEqual(scenesFor(start()),[]);
  a.deepEqual(scenesFor(gen),['solveGenPayoff']);
  a.deepEqual(scenesFor(wataru),['solveWataruPayoff']);
  a.deepEqual(scenesFor(both),['solveGenPayoff','solveWataruPayoff']);
});

test('both tickets give a departure cue that fits the route that is actually available',()=>{
  for(const side of ['left','right'])for(const planned of [false,true]){
    const init=drain(fresh());
    const office=planned?drain(reduce(init,'talk:plan')):init;
    let st=reduce(office,'ticket:'+side);
    while(st.scene.startsWith('ticket')&&!st.scene.startsWith('ticketGo'))st=reduce(st,'advance');
    a.equal(st.scene,planned?'ticketGoKnown':'ticketGoPlan');
    a.match(story.scenes[st.scene][0].text,planned?/いつでも行けますね/:/福引が閉まる前に引きに行きたい/);
    while(st.line+1<story.scenes[st.scene].length)st=reduce(st,'advance');
    a.match(guide({st,lines:story.scenes[st.scene]}),planned?/移動/:/今日の予定について/);
    st=drain(st);
    a.equal(actions(st,'move').some(x=>x.id==='travel:plaza'&&!x.disabled),planned);
  }
});
test('optional card practice has a prompt before its choices are revealed',()=>{
  let st=reduce(drain(fresh()),'talk:cards');
  while(st.scene==='cardsBrief')st=reduce(st,'advance');
  a.equal(st.scene,'cardsPrompt');
  a.deepEqual(actions(st,'offer'),[]);
  a.deepEqual(clean(st),st);
  st=drain(st);
  a.deepEqual(actions(st,'offer').map(x=>x.id),['practice:start','practice:decline']);
});

test('each neighbor has a distinct everyday topic that earns no evidence',()=>{
  const incident=start();
  for(const [place,id,scene] of [['plaza','talk:genShop','genShop'],['stock','talk:wataruShift','wataruShift'],['arcade','talk:suzuRibbons','suzuRibbons']]){
    const at=place==='plaza'?incident:steps(incident,'travel:'+place);
    a.ok(actions(at,'talk').some(x=>x.id===id));
    const choice=reduce(at,id);
    a.equal(choice.scene,scene);
    const after=drain(choice);
    a.deepEqual(after.files,at.files);
    a.deepEqual(after.hand,at.hand);
    a.deepEqual(after.flags,at.flags);
  }
});
test('boasting with Wataru unlocks a one-off folding-table favor, not a clue or a new requirement',()=>{
  let at=steps(start(),'play:joke','refill','travel:stock');
  a.equal(reduce(at,'talk:wataruCarry'),at);
  const boast=reduce(at,'play:boast');
  a.equal(boast.scene,'wataruBoast');
  a.ok(!boast.flags.includes('wataruHelp'));
  at=drain(boast);
  a.ok(at.flags.includes('wataruHelp'));
  const away=clean(steps(at,'travel:arcade','travel:stock'));
  a.ok(actions(away,'talk').some(x=>x.id==='talk:wataruCarry'));
  const favor=reduce(away,'talk:wataruCarry');
  a.equal(favor.scene,'wataruCarry');
  a.deepEqual(clean(favor),favor);
  const after=drain(favor);
  a.deepEqual(after.files,at.files);
  a.deepEqual(after.hand,at.hand);
  a.equal(reduce(after,'talk:wataruCarry'),after);
  let solved=solve(allEvidence(after)), visited=[];
  while(solved.scene){
    if(!visited.includes(solved.scene))visited.push(solved.scene);
    solved=reduce(solved,'advance');
  }
  a.ok(visited.includes('solveWataruCarryPayoff'));
  a.ok(!visited.includes('solveWataruPayoff'));
  a.ok(solved.done);
});

test('first travel introduces Wataru and Suzu without granting clues or replaying a visit',()=>{
  const caseOpen=start();
  for(const [at,scene,person] of [['stock','arriveStock','中原航'],['arcade','arriveArcade','三浦すず']]){
    const first=reduce(caseOpen,'travel:'+at);
    a.equal(first.scene,scene);
    a.ok(story.scenes[scene].some(x=>x.text.includes(person)));
    a.deepEqual(snap(first),first);
    a.deepEqual(actions(first,'inspect'),[]);
    const done=drain(first);
    a.deepEqual(done.files,caseOpen.files);
    a.deepEqual(done.hand,caseOpen.hand);
    const revisit=steps(done,'travel:plaza','travel:'+at);
    a.equal(revisit.scene,null);
    a.deepEqual(revisit.visited,done.visited);
  }
});

test('taking a break from deduction retains the question and selected evidence after reload',()=>{
  let st=reduce(allEvidence(start()),'deduce:start');
  const first=story.questions[0], second=story.questions[1];
  for(const id of ['deduce:choice:'+first.answer,...first.evidence.map(x=>'deduce:file:'+x),'deduce:submit','deduce:choice:'+second.answer,'deduce:file:'+second.evidence[0]])st=reduce(st,id);
  a.equal(st.puzzle.index,1);
  const away=snap(reduce(st,'deduce:exit'));
  a.equal(away.puzzle,null);
  a.deepEqual(away.puzzleDraft,st.puzzle);
  a.deepEqual(away.files,st.files);
  a.match(actions(away,'deduce')[0].label,/再開/);
  const changed=steps(away,'travel:office','talk:office','travel:stock');
  a.deepEqual(reduce(snap(changed),'deduce:start').puzzle,st.puzzle);
});
test('out-of-date draft entries are normalized and old saves need no new key',()=>{
  const st=allEvidence(start());
  const old={...st};delete old.puzzleDraft;
  a.equal(snap(old).puzzleDraft,null);
  a.equal(snap({...st,puzzleDraft:{index:98}}).puzzleDraft,null);
  a.equal(snap({...st,puzzleDraft:{index:1},files:[]}).puzzleDraft,null);
  const draft=snap({...st,puzzleDraft:{index:1,choice:'nonsense',selected:['tag','tag','crate','bogus'],feedback:''}}).puzzleDraft;
  a.deepEqual(draft,{index:1,choice:null,selected:['tag','crate'],feedback:''});
});

test('old scene saves restart at the scene entrance, retaining consumed cards and evidence',()=>{
  let before=steps(start(),'inspect:tag','travel:arcade');
  const middle=reduce(reduce(reduce(before,'play:soothe'),'advance'),'advance');
  const {scriptRevision:_,...old}=middle;
  const resumed=snap(old);
  a.equal(resumed.scene,'suzuSoothe');
  a.equal(resumed.line,0);
  for(const key of ['hand','spent','files','flags','history','visited','ticket'])a.deepEqual(resumed[key],middle[key]);
  const progress=({backlog,...rest})=>rest;
  a.deepEqual(progress(drain(resumed)),progress(drain(middle)));
  a.deepEqual(snap(middle),middle);

  before=steps(drain(fresh()),'talk:cards','practice:start');
  const practice=reduce(reduce(before,'practice:soothe'),'advance');
  const {scriptRevision:__,...oldPractice}=practice;
  const practiceResume=snap(oldPractice);
  a.deepEqual(practiceResume.practice,practice.practice);
  a.equal(practiceResume.line,0);
  a.deepEqual(progress(drain(practiceResume)),progress(drain(practice)));

  const puzzle=steps(allEvidence(),'deduce:start','deduce:choice:crate','deduce:file:tag','deduce:exit');
  const {scriptRevision:___,...oldPuzzle}=puzzle;
  a.deepEqual(snap(oldPuzzle),puzzle);
});

test('all twelve character-card reactions work without first doing normal conversation',()=>{
  for(const [character,location] of [['gen','plaza'],['wataru','stock'],['suzu','arcade']]){
    const at=steps(start(),'travel:'+location);
    for(const [card,scene] of Object.entries(story.reactions[character])){
      const ready=card==='boast'?steps(start(),'play:cry','refill','travel:'+location):at;
      const selected=reduce(ready,'play:'+card);
      a.equal(selected.scene,scene);
      a.ok(selected.spent.includes(card));
      a.ok(!selected.hand.includes(card));
      a.deepEqual(snap(selected),selected);
      a.ok(drain(solve(allEvidence(drain(selected)))).done);
    }
  }
});

test('the two conversation callbacks are independent of trust, each plays once and resumes at the right beat',()=>{
  const ready=allEvidence();
  for(const learnedSuzu of [false,true])for(const learnedWataru of [false,true])
  for(const trustSuzu of [false,true])for(const trustGen of [false,true])
  for(const wataru of ['none','trust','helped']){
    const seed={...ready,history:[...ready.history,...(learnedSuzu?['talk:suzu']:[]),...(learnedWataru?['talk:wataruShift']:[])],
      flags:[...ready.flags,...(trustSuzu?['suzuTrust']:[]),...(trustGen?['genTrust']:[]),
        ...(wataru==='none'?[]:wataru==='helped'?['wataruTrust','wataruHelp','wataruCarried']:['wataruTrust'])]};
    const expected=['solveOpen',trustSuzu?'solveSuzu':'solveShima',
      ...(learnedSuzu?['solveSuzuRecall']:[]),'solveClose',trustGen?'solveGenPayoff':'solveWinnerResolved',
      ...(wataru==='none'?[]:[wataru==='helped'?'solveWataruCarryPayoff':'solveWataruPayoff']),
      ...(learnedWataru?['solveWataruRecall']:[]),trustSuzu?'endingSuzu':'endingClose'];
    let st=solve(seed), walked=[];
    for(let i=0;st.scene;i++){
      a.ok(i<90);
      if(st.line===0)walked.push(st.scene);
      a.equal(st.location,/^ending/.test(st.scene)?'office':/^solve(?:GenPayoff|WinnerResolved)$/.test(st.scene)?'plaza':'stock');
      st=snap(st);
      a.deepEqual(st.files,ready.files);a.deepEqual(st.hand,ready.hand);a.deepEqual(st.spent,ready.spent);
      const next=reduce(st,'advance');
      if(next.scene===st.scene)a.equal(next.line,st.line+1);
      st=next;
    }
    a.deepEqual(walked,expected);a.ok(st.done);
    a.deepEqual(snap({...st,scriptRevision:2}),st);
  }
});

test('actual no-card play can get both callbacks, and v2 saves do not replay passed callbacks',()=>{
  const evidence=allEvidence();
  const chatted=steps(evidence,'talk:suzu','travel:stock','talk:wataruShift');
  a.deepEqual(chatted.spent,[]);
  a.ok(chatted.history.includes('talk:suzu'));a.ok(chatted.history.includes('talk:wataruShift'));
  let st=solve(chatted),scenes=[];
  while(st.scene){if(st.line===0)scenes.push(st.scene);st=reduce(st,'advance');}
  a.ok(scenes.includes('solveSuzuRecall')&&scenes.includes('solveWataruRecall'));
  a.equal(st.location,'office');a.ok(st.done);a.deepEqual(st.hand,fresh().hand);

  for(const id of ['solveClose','solveWataruPayoff','endingClose']){
    const location=id==='endingClose'?'office':'stock';
    let resumed=snap({...chatted,scriptRevision:2,scene:id,location,line:1});
    a.equal(resumed.line,0);
    a.equal(resumed.scene,id);
    const visited=new Set();
    while(resumed.scene){visited.add(resumed.scene);resumed=reduce(resumed,'advance');}
    a.ok(!visited.has('solveSuzuRecall'));
    a.equal(visited.has('solveWataruRecall'),id!=='endingClose');
    a.ok(resumed.done);
  }
});

test('a confidence during the investigation still earns only the original clue at the end',()=>{
  const {files}=story;
  const startOf=reduce(steps(start(),'travel:arcade','ask:witness'),'ask:promise');
  a.equal(startOf.scene,'suzuPromise');
  const lines=story.scenes.suzuPromise;
  a.ok(lines.some(b=>b.text.includes('わたしが言ったって')));
  for(let st=startOf;st.scene==='suzuPromise';st=reduce(st,'advance'))a.ok(!st.files.includes('promise'));
  a.deepEqual(drain(startOf).files,['witness','promise']);
  a.match(files.promise.body,/僕が会長に話す。一人のせいにはさせない/);
  a.doesNotMatch(files.promise.body,/泣いちゃう/);
});

test('office offers the desk before departure and only the case consultation after the incident',()=>{
  const office=drain(fresh());
  const option=(st,menu,id)=>actions(st,menu).find(x=>x.id===id);
  a.equal(option(office,'inspect','inspect:desk').label,'机の名刺');
  const desk=reduce(office,'inspect:desk');
  a.equal(desk.scene,'officeDesk');a.deepEqual(drain(desk).files,[]);
  a.equal(option(office,'talk','talk:plan').done,false);
  a.equal(option(office,'talk','talk:case'),undefined);
  const hall=reduce(drain(desk),'talk:office');
  a.equal(hall.scene,'officeTalk');
  const read=snap(drain(hall));
  a.equal(option(read,'talk','talk:office').done,true);
  a.equal(reduce(read,'talk:office').scene,'officeTalkAgain');
  a.ok(story.scenes.officeTalkAgain.length<story.scenes.officeTalk.length);
  const back=steps(read,'ticket:right','talk:plan','travel:plaza','travel:office');
  a.equal(option(back,'talk','talk:plan'),undefined);
  a.equal(reduce(back,'talk:plan'),back);
  a.equal(option(back,'talk','talk:case').label,'事件について相談する');
  a.equal(reduce(back,'talk:case').scene,'officeCase');
  a.equal(reduce(back,'talk:office').scene,'officeTalkAgain');
  const visitedCase=snap(steps(back,'talk:case'));
  a.equal(option(visitedCase,'talk','talk:case').done,true);
  a.ok(visitedCase.history.includes('talk:plan'));
  a.ok(visitedCase.history.includes('talk:case'));
});

test('the promise stays the same clue no matter when the courier was interviewed',()=>{
  for(const mode of ['none','first','with-record','trust']){
    let st=start();
    if(mode!=='none'){
      st=steps(st,'travel:stock');
      if(mode==='with-record')st=steps(st,'inspect:record');
      if(mode==='trust')st=steps(st,'play:cry');
      st=steps(st,'ask:wataru');
    }
    st=steps(st,'travel:arcade','ask:witness');
    const scene=mode==='none'?'suzuPromise':'suzuPromiseAfterWataru';
    let current=reduce(st,'ask:promise');
    a.equal(current.scene,scene);
    a.match(story.scenes[scene][7].text,mode==='none'?/箱のことは私から航さんに聞くよ/:/もう一度私から航さんに確かめるよ/);
    while(current.scene){
      a.ok(!current.files.includes('promise'));
      current=reduce(snap(current),'advance');
    }
    a.deepEqual(current.files,[...st.files,'promise']);
    a.deepEqual(steps(current,'ask:promise').files,current.files);
  }
  const stripReply=beats=>beats.filter((_,i)=>i!==7);
  a.deepEqual(stripReply(story.scenes.suzuPromise),stripReply(story.scenes.suzuPromiseAfterWataru));
});

test('v3 resumes exactly in unchanged scenes and replaces the stale post-incident planning conversation',()=>{
  const back=steps(start(),'travel:office','talk:office');
  const old={...back,scriptRevision:3,scene:'planAgain',line:1};
  const resume=snap(old);
  a.equal(resume.scene,'officeCase');a.equal(resume.line,0);
  for(const k of ['hand','spent','flags','history','files','visited','ticket'])a.deepEqual(resume[k],old[k]);
  const after=snap(drain(resume));
  a.equal(after.scene,null);a.equal(reduce(after,'talk:plan'),after);
  a.equal(actions(after,'talk').find(x=>x.id==='talk:case').done,true);
  const middle={...back,scriptRevision:3,scene:'officeTalk',line:5};
  a.equal(snap(middle).line,5);a.equal(snap(middle).scene,'officeTalk');
  const changed=reduce(steps(start(),'travel:stock'),'inspect:crate');
  a.equal(snap({...changed,scriptRevision:3,line:1}).line,0);
  const clue=drain(snap({...changed,scriptRevision:3,line:1}));
  a.deepEqual(clue.files,['crate']);
});

test('helping with the table concludes without an explicit promise about personal growth',()=>{
  const tail=story.scenes.wataruCarry.slice(-2);
  a.deepEqual(tail.map(b=>b.text),['……すみません。助かりました。','航は少し笑って、軍手を外した。']);
  for(const k of ['stockCrate','stockCrateAfter']){
    a.match(story.scenes[k].at(-1).text,/どうしてそこに入れたか/);
  }
});

test('backlog records only advanced beats, retains names and text across saves, and starts empty for old saves',()=>{
  const old=fresh();delete old.backlog;
  let st=snap(old);
  a.deepEqual(st.backlog,[]);
  const first=story.scenes.coldOpen[0];
  a.equal(reduce(st,'log'),st);
  st=reduce(st,'advance');
  a.deepEqual(st.backlog,[{who:first.who,text:first.text}]);
  a.equal(st.scene,'coldOpen');a.equal(st.line,1);
  const kept=st.backlog;
  a.deepEqual(snap(st).backlog,kept);
  const scene=reduce(start(),'inspect:tag');
  const advanced=reduce(scene,'advance');
  a.deepEqual(scene.files,[]);
  a.deepEqual(advanced.files,[]);
  const fetched=drain(advanced);
  a.deepEqual(fetched.files,['tag']);
  a.equal(reduce(fetched,'log'),fetched);
  a.deepEqual(snap(fetched).files,['tag']);
});

test('backlog is bounded, keeps the latest entries, and normalizes malformed saves',()=>{
  const backlog=Array.from({length:610},(_,i)=>({who:'shima',text:'記録'+i}));
  let st=snap({...fresh(),backlog});
  a.equal(st.backlog.length,600);a.equal(st.backlog[0].text,'記録10');
  st=reduce(st,'advance');
  a.equal(st.backlog.length,600);a.equal(st.backlog[0].text,'記録11');
  a.deepEqual(snap({...fresh(),backlog:[null,{who:'constructor',text:'x'},{who:'shima',text:{}},{who:'niina',text:'  '}]}).backlog,[]);
});

test('all 360 allowed evidence orders and 253 card assignments still resolve the first case',()=>{
  const collect={
    tag:['plaza','inspect:tag'],chip:['plaza','inspect:chip'],
    crate:['stock','inspect:crate'],record:['stock','inspect:record'],
    witness:['arcade','ask:witness'],promise:['arcade','ask:promise'],
  };
  let evidenceOrders=0,cardPlans=0;
  function orders(todo,st){
    if(!todo.length){a.ok(drain(solve(st)).done);evidenceOrders++;return;}
    for(const k of todo){
      if(k==='promise'&&todo.includes('witness'))continue;
      const [loc,act]=collect[k];
      const next=steps(st,...(st.location===loc?[]:['travel:'+loc]),act);
      a.ok(next.files.includes(k));
      orders(todo.filter(x=>x!==k),next);
    }
  }
  orders(Object.keys(collect),start());
  const targets=[null,'plaza','stock','arcade'];
  for(const soothe of targets)for(const joke of targets)for(const cry of targets){
    let st=start();
    for(const [loc,card] of [[soothe,'soothe'],[joke,'joke'],[cry,'cry']]){
      if(loc)st=steps(st,...(st.location===loc?[]:['travel:'+loc]),'play:'+card);
    }
    for(const last of st.spent.length?targets:[null]){
      let end=st;
      if(last)end=steps(end,'refill',...(end.location===last?[]:['travel:'+last]),'play:boast');
      a.ok(drain(solve(allEvidence(end))).done);
      cardPlans++;
    }
  }
  a.equal(evidenceOrders,360);a.equal(cardPlans,253);
});

test('v4 saves keep position in unchanged scenes, and edited scenes restart without duplicating grants or log',()=>{
  const site=allEvidence();
  const unchanged={...site,scriptRevision:4,scene:'solveOpen',line:4,location:'stock'};
  a.equal(snap(unchanged).line,4);
  const v4={...site,scriptRevision:4,scene:'suzuTalk',line:3};
  const migrated=snap(v4);
  a.equal(migrated.line,0);
  for(const key of ['scene','location','history','backlog','files','flags','hand','spent'])a.deepEqual(migrated[key],v4[key]);
  const finished=drain(migrated);
  a.deepEqual(finished.files,site.files);
  a.deepEqual(finished.spent,site.spent);
  a.deepEqual(finished.backlog.slice(0,site.backlog.length),site.backlog);
  a.equal(snap(reduce(migrated,'advance')).line,1);
});

test('new scene connections preserve the starting choice, practical cues, and optional callbacks',()=>{
  const intro=story.scenes.officeIntro;
  const reward=intro.findIndex(beat=>beat.text.includes('ちゃんとお礼'));
  const ticket=intro.findIndex(beat=>beat.text.includes('福引券を二枚'));
  a.ok(reward>=0&&ticket>reward);
  a.equal(intro[ticket].prop,null);
  a.equal(intro[ticket].pose,'beaming');
  a.match(intro.at(-1).text,/どっちが当たりそう/);
  const incident=story.scenes.incident;
  a.deepEqual(incident.filter(b=>b.marks?.guide).map(b=>[b.who,b.marks.guide]),[
    ['gen',['道具棚']],['niina',['休憩ベンチ']]
  ]);
  a.match(incident.at(-1).text,/名刺を渡した/);
  a.match(story.scenes.suzuJoke[1].text,/地球の言葉/);
  a.doesNotMatch(story.scenes.suzuJoke[1].text,/さっき/);
  a.match(story.scenes.solveSuzuRecall[0].text,/袖/);
  a.match(story.scenes.solveGenPayoff.at(-1).text,/控えを受け取って帰っていった/);
  a.ok(drain(solve(allEvidence())).done);
});

test('the four approved optional inspections can be explored without altering evidence, flags, or recalls',()=>{
 const roster=[['office','inspect:kettle','officeKettle','古いやかん'],['plaza','inspect:prizeList','plazaPrizeList','景品一覧'],
   ['stock','inspect:gloves','stockGloves','軍手'],['arcade','inspect:tube','arcadeTube','紙の筒']];
 const asTask=ready=>{
   for(const [loc,id,scene,label] of roster){
     const local=ready.location===loc?ready:steps(ready,'travel:'+loc);
     if(local.location!==loc)continue;
     const before=actions(local,'inspect').find(item=>item.id===id);
     a.equal(before?.label,label);
     const reading=reduce(local,id);a.equal(reading.scene,scene);
     const returned=drain(snap(reading));
     for(const key of ['files','flags','spent','hand','visited'])a.deepEqual(returned[key],local[key]);
     a.ok(actions(returned,'inspect').find(item=>item.id===id).done);
     a.ok(!returned.history.includes('talk:suzu')&&!returned.history.includes('talk:wataruShift'));
   }
 };
 asTask(drain(fresh()));asTask(start());
 const withEverything=steps(start(),'inspect:prizeList','travel:stock','inspect:gloves','travel:arcade','inspect:tube','travel:office','inspect:kettle');
 let st=solve(allEvidence(withEverything)),scenes=[];
 while(st.scene){if(st.line===0)scenes.push(st.scene);st=reduce(st,'advance');}
 a.ok(st.done);
 a.ok(!scenes.includes('solveSuzuRecall')&&!scenes.includes('solveWataruRecall'));
 a.equal(story.scenes.plazaPrizeList[0].prop,'prizeList');
});

test('on v5 saves the new edit restarts only the affected scene without replaying log or progress',()=>{
  const begin=reduce(steps(start(),'travel:stock'),'inspect:gloves');
  const log=[...begin.backlog,{who:'shima',text:'保存済みの台詞。'}];
  const revised=snap({...begin,scriptRevision:5,scene:'stockGloves',line:1,backlog:log});
  a.equal(revised.scene,'stockGloves');a.equal(revised.line,0);
  for(const key of ['files','flags','history','spent','hand'])a.deepEqual(revised[key],begin[key]);
  a.deepEqual(revised.backlog,log);
  const same=snap({...begin,scriptRevision:5,scene:'solveOpen',line:5,backlog:log});
  a.equal(same.line,5);a.deepEqual(same.backlog,log);
  a.deepEqual(snap(reduce(revised,'advance')).backlog.slice(0,log.length),log);
});

test('first or repeat practice reaches the shared choice, and opting out or stopping leaves the real hand unchanged',()=>{
  let st=reduce(drain(fresh()),'talk:cards');
  a.match(story.scenes.cardsBrief.at(-1).text,/私で少し練習/);
  while(st.scene==='cardsBrief')st=reduce(st,'advance');
  a.equal(st.scene,'cardsPrompt');
  a.match(story.scenes.cardsPrompt.at(-1).text,/今の二つ/);
  const offer=drain(st);
  const declined=reduce(offer,'practice:decline');
  a.equal(declined.offerPractice,false);
  const again=reduce(declined,'talk:cards');
  a.equal(again.scene,'cardsAgain');
  st=steps(again,'practice:start','practice:soothe','practice:exit');
  a.equal(st.practice,null);
  a.deepEqual(st.hand,fresh().hand);a.deepEqual(st.spent,[]);
  a.ok(st.flags.includes('cardsExplained'));
});

test('both winner routes include the courier taking responsibility without identifying the person who pulled the ribbon',()=>{
  const trusted=story.scenes.solveGenPayoff;
  const apology=trusted.findIndex(b=>b.who==='wataru'&&b.text.includes('報告しなかった'));
  a.ok(apology>0);
  const {propAt}=require('../prize/props');
  a.equal(propAt(trusted,apology),'kettleDamaged');
  a.equal(propAt(trusted,trusted.length-1),null);
  a.match(story.scenes.solveWinnerResolved[0].text,/航も、報告が遅れたことを自分の言葉で謝っていた/);
  for(const beats of [trusted,story.scenes.solveWinnerResolved])a.ok(beats.every(b=>!b.text.includes('すず')));
  a.equal(propAt(story.scenes.plazaPrizeList,0),'prizeList');
});
