'use strict';
const prizeIntegratedState=(()=>{
  const original=typeof module==='undefined'?prizeStory:require('./story');
  const base=typeof module==='undefined'?prizeState:require('./state');
  const script=typeof module==='undefined'?prizePsychStory:require('./integration-story');
  const content=typeof module==='undefined'?prizeIntelContent:require('./investigation-intel-content');
  const makeIntel=typeof module==='undefined'?createPrizeIntel:require('./investigation-intel');
  const battle=typeof module==='undefined'?psychState:require('../psychology-battle/state');
  const saveKey='satsutsuki:missing-prize:psychology-b:v1',chapterVersion=1,snapshotVersion=1;
  const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
  const list=x=>Array.isArray(x)?x:[];
  const add=(xs,x)=>xs.includes(x)?xs:[...xs,x];
  const option=(id,label,note='',done=false,disabled=false)=>({id,label,note,done,disabled});
  const questions=[
    {id:'genSituation',actor:'gen',label:'一等が出る前の会場の様子',scene:'psychGenSituation'},
    {id:'genSetup',actor:'gen',label:'展示台の設営と留め具について',any:['tag','chip'],scenario:'gen',required:true,allowRetry:true},
    {id:'wataruWork',actor:'wataru',label:'当日は何を担当していたか',scene:'psychWataruWork'},
    {id:'wataruCrate',actor:'wataru',label:'黄色い箱について',any:['crate','record'],scenario:'wataru',required:true,allowRetry:true},
    {id:'suzuWitness',actor:'suzu',label:'会場で何を見たか',scene:'suzuWitness'},
    {id:'suzuPromise',actor:'suzu',label:'航との約束について',any:['witness'],scenario:'suzu',required:true,allowRetry:true},
  ];
  const tutorial={id:'tutorial',actor:'niina',scenario:'niina',allowRetry:true};
  const byId=Object.fromEntries([...questions,tutorial].map(q=>[q.id,q]));
  const outcomes=['success','failed','withdrawn'], empty=()=>({active:null,topic:null,completed:{},tutorial:null});
  const scenes=content.annotate({...original.scenes,...script.scenes});
  // The chapter consumes neither the old cards nor their effect/replenish catalogs.
  const {cards:oldCards,reactions:oldReactions,practice:oldPractice,...narrative}=original;
  const story={...narrative,scenes};
  const required=questions.filter(q=>q.required);
  const maxLife=3; // Episode setting; shared battle runs know nothing about it.
  const emptyCase=()=>({version:1,serial:0,losses:[]});
  const life=st=>Math.max(0,maxLife-st.caseLife.losses.length);
  const gameOver=st=>life(st)===0;
  const resolvedScene=id=>typeof id==='string'&&/^(solve|ending)/.test(id);
  const progress=st=>({evidence:st.files.length,evidenceTotal:Object.keys(story.files).length,
    required:required.length,won:required.filter(q=>questionDone(st,q.id)).length,
    missing:required.filter(q=>!questionDone(st,q.id)).map(q=>({...q,open:questionOpen(st,q)}))});
  const questionDone=(st,id)=>byId[id]?.scenario?st.psychology?.completed?.[id]?.result==='success':st.psychology?.completed?.[id]===true;
  const questionOpen=(st,q)=>!st.opening&&(!q.any||q.any.some(id=>st.files.includes(id))||questionDone(st,q.id));
  const intel=makeIntel({story,content,questions,questionOpen,questionDone});
  const ready=st=>!gameOver(st)&&!st.opening&&Object.keys(story.files).every(id=>st.files.includes(id))&&required.every(q=>questionDone(st,q.id));
  const chapter=st=>{
    // The older reducer still supplies the neutral novel/deduction path, not its card state.
    const {hand,spent,practice,...rest}=st;
    return {...rest,flags:rest.flags.filter(id=>id!=='refilled')};
  };
  const fresh=()=>({...chapter(base.fresh()),chapterVersion,caseLife:emptyCase(),psychology:empty(),investigation:intel.empty()});
  const begin=(st,scene,p={})=>({...st,...p,scene,line:0});
  const setPsych=(st,patch)=>({...st,psychology:{...st.psychology,...patch}});
  const has=(st,id)=>st.flags.includes(id);
  const count=(v,max=99999)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
  const context=st=>({wataruHeard:st.history.includes('ask:wataru'),recordKnown:st.files.includes('record'),
    tagKnown:st.files.includes('tag'),chipKnown:st.files.includes('chip'),repeated:has(st,'cardsExplained')});
  function safeBeat(beat){
    if(!beat||!own(story.people,beat.who)||typeof beat.text!=='string'||!beat.text.trim())return null;
    const text=beat.text.slice(0,1000),out={who:beat.who,text};
    const marks={};
    for(const tone of ['clue','investigation','guide']){
      const matches=list(beat.marks?.[tone]).filter(x=>typeof x==='string'&&x&&text.includes(x)).slice(0,12);
      if(matches.length)marks[tone]=matches;
    }
    if(Object.keys(marks).length)out.marks=marks;
    if(own(content.notes,beat.focus))out.focus=beat.focus;
    const people=list(Array.isArray(beat.personNote)?beat.personNote:[beat.personNote]).filter(x=>own(content.people,x));
    if(people.length)out.personNote=people;
    return out;
  }
  function saveData(raw,q){
    if(raw?.version!==snapshotVersion||raw.st?.scenario!==q.scenario)return null;
    const st=battle.clean(raw.st);
    if(!st||st.actor!==q.actor)return null;
    return {version:snapshotVersion,st,selected:typeof raw.selected==='string'&&battle.canPlay(st,raw.selected)?raw.selected:null,
      cursor:count(raw.cursor,200),intro:raw.intro===true,closing:raw.closing!==false,practiced:raw.practiced===true,
      showLanding:false,historyOpen:raw.historyOpen===true,revision:Number.isSafeInteger(raw.revision)?raw.revision:0,
      readReactions:list(raw.readReactions).filter(x=>typeof x==='string'&&x.length<=120).slice(-96),
      series:null,seriesDone:false,devTest:false,retries:count(raw.retries)};
  }
  function packedResult(raw,q){
    if(raw?.scenario!==q.scenario||raw?.actor!==q.actor||!outcomes.includes(raw.result))return null;
    const keepEvent=event=>{
      if(!event||!['card','question','shuffle','withdraw'].includes(event.type))return null;
      if(!own(battle.states,event.from)||!own(battle.states,event.to))return null;
      const copy={type:event.type,from:event.from,to:event.to};
      for(const k of ['trustBefore','trustAfter','trustDelta','delta','actionsBefore','actionsAfter','lifeBefore','lifeAfter','shufflesBefore','shufflesAfter']){
        if(Number.isSafeInteger(event[k])&&Math.abs(event[k])<=100)copy[k]=event[k];
      }
      for(const k of ['handBefore','handAfter','drawBefore','drawAfter']){
        if(Array.isArray(event[k]))copy[k]=event[k].filter(id=>battle.ids.includes(id)).slice(0,6);
      }
      if(battle.ids.includes(event.card))copy.card=event.card;
      if(typeof event.success==='boolean')copy.success=event.success;
      if(typeof event.hadFailure==='boolean')copy.hadFailure=event.hadFailure;
      if(['truth','lives','no-cards','withdrawal'].includes(event.reason))copy.reason=event.reason;
      return copy;
    };
    const history=list(raw.history).slice(0,18).map(keepEvent).filter(Boolean);
    const psyche=own(battle.states,raw.psyche)?raw.psyche:null;
    return {question:q.id,scenario:q.scenario,actor:q.actor,result:raw.result,
      reason:['truth','lives','no-cards','withdrawal'].includes(raw.reason)?raw.reason:null,psyche,trust:count(raw.trust,32),
      successPsyche:raw.result==='success'?psyche:null,successTrust:raw.result==='success'?count(raw.trust,32):null,
      life:count(raw.life,10),failures:count(raw.failures,10),actionsLeft:count(raw.actionsLeft,10),shufflesLeft:count(raw.shufflesLeft,10),
      used:[...new Set(list(raw.used).filter(x=>battle.ids.includes(x)))],history,shuffleHistory:history.filter(x=>x.type==='shuffle'),
      retries:count(raw.retries)};
  }
  function clean(raw,legacyUnread){
    if(raw?.chapterVersion!==chapterVersion||!raw.psychology||!own(story.locations,raw.location)||!Array.isArray(raw.flags))return fresh();
    let st=chapter(base.clean({...raw,hand:[],spent:[],practice:null,offerPractice:false}));
    const psych=empty(), saved=raw.psychology;
    // Restore only compatible chapter data; old saves are read exclusively by their own keys.
    for(const q of questions){
      const value=own(saved.completed,q.id)?saved.completed[q.id]:null;
      if(q.scenario){
        const packed=packedResult(value,q);
        if(packed?.result==='success')psych.completed[q.id]=packed;
      }else if(value===true)psych.completed[q.id]=true;
    }
    psych.tutorial=packedResult(saved.tutorial,tutorial)??(saved.tutorial?.result==='skipped'?{result:'skipped'}:null);
    const migrated=raw.caseLife?.version!==1;
    const losses=[];
    const savedLife=emptyCase();
    if(!migrated){
      for(const row of list(raw.caseLife.losses)){
        if(losses.length===maxLife)break;
        if(!byId[row?.question]?.scenario||row.question===tutorial.id||!['failed','withdrawn'].includes(row.result)
          ||!Number.isSafeInteger(row.attempt)||row.attempt<1||!Number.isSafeInteger(row.retry)||row.retry<0
          ||losses.some(x=>x.attempt===row.attempt&&x.retry===row.retry))continue;
        losses.push({question:row.question,result:row.result,attempt:row.attempt,retry:row.retry});
      }
      savedLife.serial=Math.max(Number.isSafeInteger(raw.caseLife.serial)?raw.caseLife.serial:0,...losses.map(x=>x.attempt));
    }
    savedLife.losses=losses;
    st={...st,caseLife:savedLife,psychology:psych};
    if(!ready(st)&&!st.done&&!resolvedScene(st.scene)){
      st={...st,puzzleDraft:st.puzzle??st.puzzleDraft,puzzle:null,
        ...(st.scene==='deduceReady'?{scene:null,line:0}:{})};
    }
    const candidate=own(byId,saved.active?.question)?byId[saved.active.question]:null;
    if(!gameOver(st)&&!st.done&&!st.puzzle&&!resolvedScene(st.scene)&&candidate?.scenario&&candidate.actor===story.locations[st.location].actor&&
      (candidate===tutorial||!own(psych.completed,candidate.id)&&questionOpen({...st,psychology:psych},candidate))){
      const mode=saved.active.status==='entry'?'entry':'battle';
      const snapshot=mode==='battle'?saveData(saved.active.snapshot,candidate):null;
      // Do not count a pre-update terminal loss against the new life pool.
      if(!(migrated&&candidate!==tutorial&&snapshot?.st.phase==='ended'&&snapshot.st.result!=='success')){
        const previousAttempt=saved.active.attempt;
        const brokenSnapshot=mode==='battle'&&!!saved.active.snapshot&&!snapshot;
        const attempt=!brokenSnapshot&&Number.isSafeInteger(previousAttempt)&&previousAttempt>0
          ?previousAttempt:Math.max(savedLife.serial,Number.isSafeInteger(previousAttempt)?previousAttempt:0)+1;
        savedLife.serial=Math.max(savedLife.serial,attempt);
        psych.active={attempt,question:candidate.id,scenario:candidate.scenario,status:mode,
          snapshot,allowRetry:candidate.allowRetry,wataruHeard:saved.active.wataruHeard===true,
          entryScene:mode==='entry'?entryScene(st,candidate):null,
          restarted:mode==='battle'&&(saved.active.restarted===true||brokenSnapshot),
          beats:snapshot?list(saved.active.beats).slice(-200).map(safeBeat).filter(Boolean):[],staged:null};
        st={...st,scene:mode==='entry'?psych.active.entryScene:null,line:0,puzzle:null};
      }
    }
    if(!psych.active){
      if(own(byId,saved.topic)){
        const q=byId[saved.topic];
        if(!q.scenario&&!own(psych.completed,q.id)&&q.actor===story.locations[st.location].actor&&raw.scene===q.scene&&questionOpen(st,q)){
          psych.topic=q.id;
        }
      }
      const special=own(script.scenes,raw.scene)?raw.scene:null;
      if(special)st={...st,scene:special,line:0,puzzle:null};
      if(psych.topic&&raw.scene===byId[psych.topic].scene)st={...st,scene:raw.scene,line:0,puzzle:null};
    }
    if(st.scene&&st.scene===raw.scene&&own(scenes,st.scene)&&Number.isSafeInteger(raw.line)){
      const line=migrated&&st.scene==='cardsBrief'&&raw.line>=4?raw.line+2:raw.line;
      st={...st,line:Math.min(Math.max(0,line),scenes[st.scene].length-1)};
    }
    const legacyWataruMiss=st.psychology.completed.wataruCrate?.result!=='success'&&
      ['failed','withdrawn'].includes(saved.completed?.wataruCrate?.result)&&!st.done&&!resolvedScene(st.scene);
    const staleHistory=k=>k==='ask:wataru'&&legacyWataruMiss;
    const history=st.history.filter(k=>!k.startsWith('play:')&&!staleHistory(k));
    const wrapped=[...questions.map(q=>'ask:'+q.id),'ask:wataru','heard:genFixture'];
    for(const k of list(raw.history)){
      const oldFailure=typeof k==='string'&&k.startsWith('ask:')&&byId[k.slice(4)]?.scenario&&!questionDone(st,k.slice(4));
      if(wrapped.includes(k)&&!history.includes(k)&&!oldFailure&&!staleHistory(k))history.push(k);
    }
    if(gameOver(st))st={...st,scene:null,line:0,puzzle:null,puzzleDraft:null};
    if(migrated&&!st.done&&!resolvedScene(st.scene)){
      // The old fallback can no longer run. Previously obtained evidence and its log are not erased.
      if(['psychSuzuFallback','psychGenMiss','psychWataruMiss'].includes(raw.scene))st={...st,scene:null,line:0};
    }
    const offerPractice=!gameOver(st)&&!st.done&&!st.puzzle&&!st.scene&&!psych.active&&st.location==='office'&&has(st,'cardsExplained')&&raw.offerPractice===true;
    const restored=intel.clean({...st,history,offerPractice,chapterVersion,psychology:psych},raw,legacyUnread);
    return settleAttempt(restored);
  }
  function entryScene(st,q){
    // The office card explanation is the chapter's tutorial lead-in.
    return q===tutorial?null:script.entry(q.id,context(st));
  }
  function startBattle(st,q){
    if(!q?.scenario||st.psychology.active||gameOver(st))return st;
    const scene=entryScene(st,q);
    const attempt=st.caseLife.serial+1;
    const active={attempt,question:q.id,scenario:q.scenario,status:scene?'entry':'battle',snapshot:null,allowRetry:q.allowRetry,
      wataruHeard:context(st).wataruHeard,entryScene:scene,restarted:false,beats:[],staged:null};
    return begin(setPsych(st,{active}),scene,{offerPractice:false,caseLife:{...st.caseLife,serial:attempt}});
  }
  function stableInput(st){
    return {...st,hand:[],spent:[],practice:null,offerPractice:false};
  }
  function stableReduce(st,id){
    const input=stableInput(st);
    const next=base.reduce(input,id);
    return next===input?st:chapter(next);
  }
  function actions(st,menu){
    if(gameOver(st)||st.scene||st.puzzle||st.done||st.psychology.active)return [];
    if(st.offerPractice)return menu==='offer'?[option('practice:start','ニイナと心理バトルを試す','練習の勝敗は本番に影響しません。'),option('practice:decline','練習を飛ばす')]:[];
    if(menu==='deduce'&&!st.opening){
      const p=progress(st);
      return [option('deduce:start',st.puzzleDraft?'推理を再開':'推理を始める',
        ready(st)?(st.puzzleDraft?'前の選択を残しています':'集めた事実を整理する'):
          '証拠 '+p.evidence+' / '+p.evidenceTotal+'　・　重要な聞き込み '+p.won+' / '+p.required,
        false,!ready(st))];
    }
    if(['stock','practice','prepare','offer'].includes(menu))return [];
    if(menu==='interview'){
      const actor=story.locations[st.location].actor;
      return questions.filter(q=>q.actor===actor&&questionOpen(st,q)).map(q=>option('ask:'+q.id,q.label,
        questionDone(st,q.id)?'会話ログで読み返せます。':'',questionDone(st,q.id),questionDone(st,q.id)));
    }
    const options=base.actions(stableInput(st),menu);
    if(menu==='talk'&&st.location==='stock'&&!st.opening&&!has(st,'wataruCarried')
      &&(questionDone(st,'wataruWork')||questionDone(st,'wataruCrate'))){
      options.push(option('talk:wataruCarry','折り畳み台を一緒に運ぶ','航の作業を実際に手伝う。'));
    }
    return options;
  }
  function grant(st,file){
    const n=add(st.files,file);
    return n===st.files?st:{...st,files:n};
  }
  function normal(st,q){
    return begin(setPsych(st,{topic:q.id}),q.scene);
  }
  function rules(st,id){
    if(typeof id!=='string'||gameOver(st))return st;
    const psych=st.psychology, active=psych.active;
    if(st.scene){
      if(id==='battle:cancel-entry'&&active?.status==='entry')return begin(setPsych(st,{active:null}),null);
      if(id!=='advance')return st;
      if(active?.status==='entry'){
        if(st.line+1<scenes[st.scene].length)return {...st,line:st.line+1};
        return begin(setPsych(st,{active:{...active,status:'battle',entryScene:null}}),null);
      }
      const special=own(script.scenes,st.scene);
      if(special){
        if(st.line+1<scenes[st.scene].length)return {...st,line:st.line+1};
        let next=begin(st,null);
        if(own(byId,psych.topic)){next=setPsych(next,{topic:null,
          completed:{...psych.completed,[psych.topic]:true}});}
        if(st.scene==='cardsBrief'||st.scene==='cardsAgain')return begin(next,'cardsPrompt');
        if(st.scene==='cardsPrompt')return begin(next,'psychTutorialOffer');
        if(st.scene==='wataruCarry')return {...next,flags:add(st.flags,'wataruCarried')};
        if(st.scene==='psychTutorialOffer'){
          return {...next,flags:add(st.flags,'cardsExplained'),offerPractice:true};
        }
        if(['psychGenExit','psychSuzuExit','psychSuzuExitAfterWataru','psychWataruExit'].includes(st.scene)){
          return begin(next,ready(next)?'deduceReady':null);
        }
        return next;
      }
      if(st.line+1===scenes[st.scene].length&&['solveGenPayoff','solveWinnerResolved'].includes(st.scene)&&has(st,'wataruCarried')&&!has(st,'wataruTrust')){
        return begin(st,'solveWataruCarryPayoff',{location:'stock',visited:add(st.visited,'stock')});
      }
      const result=stableReduce(st,id);
      const next=result.scene==='deduceReady'&&!ready(result)?begin(result,null):result;
      const q=own(byId,psych.topic)?byId[psych.topic]:null;
      return q&&!q.scenario&&st.line+1===scenes[st.scene].length
        ?setPsych(next,{topic:null,completed:{...psych.completed,[q.id]:true}}):next;
    }
    if(active){
      if(id!=='battle:restart'||active.status!=='battle'||active.snapshot?.st.phase==='ended')return st;
      const attempt=st.caseLife.serial+1;
      return setPsych({...st,caseLife:{...st.caseLife,serial:attempt}},
        {active:{...active,attempt,snapshot:null,restarted:true,beats:[],staged:null}});
    }
    if(st.puzzle)return ready(st)?stableReduce(st,id):st;
    if(st.offerPractice){
      if(id==='practice:start')return startBattle(st,tutorial);
      if(id==='practice:decline')return setPsych({...st,offerPractice:false},{tutorial:psych.tutorial??{result:'skipped'}});
      return st;
    }
    if(id.startsWith('ask:')){
      if(!actions(st,'interview').some(x=>x.id===id&&!x.disabled))return st;
      const q=byId[id.slice(4)];
      return q.scenario?startBattle(st,q):normal(st,q);
    }
    if(id==='talk:cards'&&actions(st,'talk').some(x=>x.id===id&&!x.disabled)){
      return begin(st,has(st,'cardsExplained')?'cardsAgain':'cardsBrief',{history:add(st.history,'talk:cards')});
    }
    if(id==='talk:wataruCarry'&&actions(st,'talk').some(x=>x.id===id&&!x.disabled)){
      // The relationship flags come from the actual help offer and completion, not the card used.
      return begin(st,'wataruCarry',{flags:add(st.flags,'wataruHelp'),history:add(st.history,id)});
    }
    if(['opening','inspect','talk','move','deduce'].some(menu=>actions(st,menu).some(a=>a.id===id&&!a.disabled)))return stableReduce(st,id);
    return st;
  }
  const reduce=(st,id)=>intel.advance(st,rules(st,id),id,st.psychology.active?.question??st.psychology.topic);
  function recordBattleBeat(st,beat){
    const a=st.psychology.active;
    if(gameOver(st)||a?.status!=='battle'||!a.snapshot||beat?.sceneId!==a.scenario)return st;
    const staged=safeBeat(beat);
    return staged?setPsych(st,{active:{...a,staged}}):st;
  }
  function saveBattle(st,snapshot){
    const a=st.psychology.active;
    if(gameOver(st)||a?.status!=='battle'||!own(byId,a.question))return st;
    const next=saveData(snapshot,byId[a.question]);
    if(!next)return st;
    if(a.snapshot&&next.retries<a.snapshot.retries)return st;
    const retry=a.snapshot&&next.retries>a.snapshot.retries;
    if(retry&&(!a.allowRetry||a.snapshot.st.phase!=='ended'||a.snapshot.st.result==='success'||
      next.retries!==a.snapshot.retries+1||next.st.history.length||next.st.pending))return st;
    if(a.snapshot&&!retry){
      const before=a.snapshot.st, after=next.st;
      // Ignore a late callback from an older frame; it cannot refill a spent
      // resource or move a confirmed action back into a pending position.
      if(before.seed!==after.seed||before.shuffleSeed!==after.shuffleSeed||
        before.order.join(',')!==after.order.join(',')||before.history.length>after.history.length||
        before.phase==='ended'&&after.phase!=='ended')return st;
      for(let i=0;i<before.history.length;i++){
        if(JSON.stringify(before.history[i])!==JSON.stringify(after.history[i]))return st;
      }
      if(before.pending){
        const event=after.history[before.history.length]??after.pending;
        if(JSON.stringify(before.pending)!==JSON.stringify(event))return st;
      }
    }
    const beats=retry?[]:a.staged?[...a.beats.slice(-199),a.staged]:a.beats;
    return settleAttempt(setPsych(st,{active:{...a,snapshot:next,beats,staged:null}}));
  }
  // One charge per terminal engine attempt, before any retry can begin.
  // The same save write records both the terminal snapshot and the charge.
  function settleAttempt(st){
    const a=st.psychology.active, e=a?.snapshot?.st;
    if(!e||a.question===tutorial.id||e.phase!=='ended'||!['failed','withdrawn'].includes(e.result)||gameOver(st))return st;
    const retry=a.snapshot.retries;
    if(st.caseLife.losses.some(row=>row.attempt===a.attempt&&row.retry===retry))return st;
    const losses=[...st.caseLife.losses,{question:a.question,result:e.result,attempt:a.attempt,retry}];
    const charged={...st,caseLife:{...st.caseLife,losses}};
    return gameOver(charged)?begin(setPsych(charged,{active:null}),null,{puzzle:null,puzzleDraft:null,offerPractice:false}):charged;
  }
  function finishBattle(st,result){
    const a=st.psychology.active;
    if(gameOver(st)||a?.status!=='battle'||a.snapshot?.st.phase!=='ended'||!own(byId,a.question))return st;
    const engineResult=battle.summary(a.snapshot.st), q=byId[a.question];
    if(!result||result.scenario!==engineResult.scenario||result.actor!==engineResult.actor||result.result!==engineResult.result)return st;
    if(q!==tutorial&&questionDone(st,q.id))return st;
    const packed=packedResult({...engineResult,retries:a.snapshot.retries},q);
    if(!packed)return st;
    if(q!==tutorial&&packed.result!=='success')return begin(setPsych(st,{active:null}),null);
    let next=setPsych(st,q===tutorial?{active:null,tutorial:packed}:{active:null,completed:{...st.psychology.completed,[q.id]:packed}});
    const success=packed.result==='success';
    for(const beat of a.beats)next=intel.record(next,beat,{scene:'psychology',question:q.id});
    if(q===tutorial)return begin(next,script.exit(q.id,{outcome:packed.result,wataruHeard:a.wataruHeard}));
    const flags=success?add(st.flags,q.actor+'Trust'):st.flags;
    let history=add(st.history,'ask:'+q.id);
    if(q.id==='wataruCrate')history=add(history,'ask:wataru');
    if(q.id==='genSetup')history=add(history,'heard:genFixture');
    const scene=script.exit(q.id,{outcome:packed.result,wataruHeard:a.wataruHeard});
    next=begin(next,scene,{flags,history});
    if(q.id==='suzuPromise'&&success){
      const earned=grant(next,'promise');
      // The proof arrived at confirmed completion, not during a failed/retried attempt.
      // Record it in the final testimony's log entry if one was heard.
      const index=earned.backlog.findLastIndex(x=>x.scene==='psychology'&&x.question===q.id);
      if(index!==-1&&earned!==next){
        const backlog=[...earned.backlog];
        backlog[index]={...backlog[index],evidence:['promise']};
        next={...earned,backlog};
      }else next=earned;
      if(!scene&&ready(next))next=begin(next,'deduceReady');
    }
    return next;
  }
  return {fresh,clean,actions,reduce,saveBattle,finishBattle,recordBattleBeat,ready,progress,life,maxLife,gameOver,saveKey,chapterVersion,
    story,questions,intel:intel.visible,intelEvents:intel.events,readIntel:(st,...args)=>gameOver(st)?st:intel.mark(st,...args)};
})();
if(typeof module!=='undefined')module.exports=prizeIntegratedState;
