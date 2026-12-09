'use strict';
const createEpisodeChapter=(episode)=>{
  const node=typeof module!=='undefined';
  const novel=node?require('./novel'):episodeNovel;
  const makeIntel=node?require('./intel'):createEpisodeIntel;
  const makeDeduction=node?require('./deduction'):createEpisodeDeduction;
  const makeSave=node?require('./save'):createEpisodeSave;
  const makeInvestigation=node?require('./investigation'):createEpisodeInvestigation;
  const makeCaseLife=node?require('./case-life'):createCaseLife;
  const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
  const list=x=>Array.isArray(x)?x:[];
  const add=(xs,x)=>xs.includes(x)?xs:[...xs,x];
  const option=(id,label,note='',done=false,disabled=false)=>({id,label,note,done,disabled});
  const {story,script,intelContent:content,rules,saveKey,chapterVersion}=episode;
  const {scenes}=story;
  const questions=rules.interviews, tutorial=rules.tutorial??null;
  const byId=Object.fromEntries([...questions,...(tutorial?[tutorial]:[])].map(q=>[q.id,q]));
  const required=questions.filter(q=>q.required);
  const battleFor=q=>q?.battleType?episode.battleAdapters?.[q.battleType]:
    (episode.battleAdapters?.[episode.defaultBattleType]??episode.battleAdapter);
  const mountBattle=(host,options)=>battleFor(byId[options.active.question]).mount(host,options);
  const ending=rules.deduction;
  const empty=()=>({active:null,topic:null,completed:{},tutorial:null});
  const {begin,api}=novel;
  const deduction=makeDeduction(story.questions,st=>ending.win(st,api(st)));
  const base=makeSave(story,rules,novel,deduction);
  const exploration=makeInvestigation(story,rules,novel);
  const maxLife=episode.rules.investigationLives;
  const caseLife=makeCaseLife(maxLife,tutorial?.id,byId);
  const {life,gameOver}=caseLife;
  const resolvedScene=id=>rules.resolvedScene?.(id)??false;
  const readyScene=ending.readyScene??null;
  const questionLocation=q=>q.location??Object.keys(story.locations).find(key=>story.locations[key].actor===q.actor);
  const onExit=(q,active,result)=>script.exit?.(q.id,{...active,outcome:result})??null;
  const progress=st=>({evidence:st.files.length,evidenceTotal:Object.keys(story.files).length,
    required:required.length,won:required.filter(q=>questionDone(st,q.id)).length,
    missing:required.filter(q=>!questionDone(st,q.id)).map(({onSuccess,...q})=>({...q,open:questionOpen(st,q)}))});
  const questionDone=(st,id)=>byId[id]?.scenario?st.psychology?.completed?.[id]?.result==='success':st.psychology?.completed?.[id]===true;
  const questionOpen=(st,q)=>!st.opening&&(questionDone(st,q.id)||
    ((!q.any||q.any.some(id=>st.files.includes(id)))&&(!q.unlock?.evidence||q.unlock.evidence.every(id=>st.files.includes(id)))&&
      (!q.unlock?.questions||q.unlock.questions.every(id=>questionDone(st,id)))&&(q.unlock?.when?.(st)??true)));
  const intel=makeIntel({story,content,questions,questionOpen,questionDone,destinationsFor:rules.intelDestinations});
  const ready=st=>!gameOver(st)&&!st.opening&&
    (ending.requiresEvidence??Object.keys(story.files)).every(id=>st.files.includes(id))&&
    required.every(q=>questionDone(st,q.id))&&(ending.canStart?.(st)??true);
  const fresh=()=>({...base.fresh(),chapterVersion,caseLife:caseLife.empty(),psychology:empty(),investigation:intel.empty()});
  const setPsych=(st,patch)=>({...st,psychology:{...st.psychology,...patch}});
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
  function clean(raw,legacyUnread){
    if(raw?.chapterVersion!==chapterVersion||!raw.psychology||!own(story.locations,raw.location)||!Array.isArray(raw.flags))return fresh();
    let st=base.clean(raw);
    const psych=empty(), saved=raw.psychology;
    // Restore only compatible chapter data; old saves are read exclusively by their own keys.
    for(const q of questions){
      const value=own(saved.completed,q.id)?saved.completed[q.id]:null;
      if(q.scenario){
        const packed=battleFor(q).cleanResult(value,q);
        if(packed?.result==='success')psych.completed[q.id]=packed;
      }else if(value===true)psych.completed[q.id]=true;
    }
    psych.tutorial=tutorial?(battleFor(tutorial).cleanResult(saved.tutorial,tutorial)??(saved.tutorial?.result==='skipped'?{result:'skipped'}:null)):null;
    const migrated=raw.caseLife?.version!==1;
    const savedLife=caseLife.clean(raw.caseLife);
    const compat=rules.saveCompat??{};
    st={...st,caseLife:savedLife,psychology:psych};
    if(!ready(st)&&!st.done&&!resolvedScene(st.scene)){
      st={...st,puzzleDraft:st.puzzle??st.puzzleDraft,puzzle:null,
        ...(readyScene&&st.scene===readyScene?{scene:null,line:0}:{})};
    }
    const candidate=own(byId,saved.active?.question)?byId[saved.active.question]:null;
    if(!gameOver(st)&&!st.done&&!st.puzzle&&!resolvedScene(st.scene)&&candidate?.scenario&&questionLocation(candidate)===st.location&&
      (candidate===tutorial||!own(psych.completed,candidate.id)&&questionOpen({...st,psychology:psych},candidate))){
      const battle=battleFor(candidate);
      const mode=saved.active.status==='entry'?'entry':'battle';
      const snapshot=mode==='battle'?battle.cleanSnapshot(saved.active.snapshot,candidate):null;
      // Do not count a pre-update terminal loss against the new life pool.
      if(!(migrated&&candidate!==tutorial&&battle.terminal(snapshot)&&battle.terminal(snapshot).result!=='success')){
        const previousAttempt=saved.active.attempt;
        const brokenSnapshot=mode==='battle'&&!!saved.active.snapshot&&!snapshot;
        const attempt=!brokenSnapshot&&Number.isSafeInteger(previousAttempt)&&previousAttempt>0
          ?previousAttempt:Math.max(savedLife.serial,Number.isSafeInteger(previousAttempt)?previousAttempt:0)+1;
        savedLife.serial=Math.max(savedLife.serial,attempt);
        psych.active={attempt,question:candidate.id,scenario:candidate.scenario,status:mode,
          snapshot,allowRetry:candidate.allowRetry,...rules.restoreBattleContext?.(saved.active),
          entryScene:mode==='entry'?entryScene(st,candidate):null,
          restarted:mode==='battle'&&(saved.active.restarted===true||brokenSnapshot),
          beats:snapshot?list(saved.active.beats).slice(-200).map(safeBeat).filter(Boolean):[],staged:null};
        st={...st,scene:mode==='entry'?psych.active.entryScene:null,line:0,puzzle:null};
      }
    }
    if(!psych.active){
      if(own(byId,saved.topic)){
        const q=byId[saved.topic];
        if(!q.scenario&&!own(psych.completed,q.id)&&questionLocation(q)===st.location&&raw.scene===q.scene&&questionOpen(st,q)){
          psych.topic=q.id;
        }
      }
      const special=own(script.scenes,raw.scene)?raw.scene:null;
      if(special)st={...st,scene:special,line:0,puzzle:null};
      if(psych.topic&&raw.scene===byId[psych.topic].scene)st={...st,scene:raw.scene,line:0,puzzle:null};
    }
    if(st.scene&&st.scene===raw.scene&&own(scenes,st.scene)&&Number.isSafeInteger(raw.line)){
      const line=compat.restoreLine?.(st,raw,migrated)??raw.line;
      st={...st,line:Math.min(Math.max(0,line),scenes[st.scene].length-1)};
    }
    const staleHistory=k=>compat.staleHistory?.(st,saved,k)??false;
    const history=st.history.filter(k=>!staleHistory(k));
    const wrapped=[...questions.map(q=>'ask:'+q.id),...(compat.extraHistory??[])];
    for(const k of list(raw.history)){
      const oldFailure=typeof k==='string'&&k.startsWith('ask:')&&byId[k.slice(4)]?.scenario&&!questionDone(st,k.slice(4));
      if(wrapped.includes(k)&&!history.includes(k)&&!oldFailure&&!staleHistory(k))history.push(k);
    }
    if(gameOver(st))st={...st,scene:null,line:0,puzzle:null,puzzleDraft:null};
    if(migrated&&!st.done&&!resolvedScene(st.scene)){
      // The old fallback can no longer run. Previously obtained evidence and its log are not erased.
      if(compat.legacyScenes?.includes(raw.scene))st={...st,scene:null,line:0};
    }
    const offerPractice=!gameOver(st)&&!st.done&&!st.puzzle&&!st.scene&&!psych.active&&(compat.allowOffer?.(st)??!!tutorial)&&raw.offerPractice===true;
    const restored=intel.clean({...st,history,offerPractice,chapterVersion,psychology:psych},raw,legacyUnread);
    return settleAttempt(restored);
  }
  function entryScene(st,q){
    // Practice enters the same renderer directly unless a chapter script already introduced it.
    return q===tutorial?null:q.entryScene??script.entry?.(q.id,rules.context?.(st)??{})??null;
  }
  function startBattle(st,q){
    if(!q?.scenario||st.psychology.active||gameOver(st))return st;
    const scene=entryScene(st,q);
    const attempt=st.caseLife.serial+1;
    const active={attempt,question:q.id,scenario:q.scenario,status:scene?'entry':'battle',snapshot:null,allowRetry:q.allowRetry,
      ...rules.captureBattle?.(st),entryScene:scene,restarted:false,beats:[],staged:null};
    return begin(setPsych(st,{active}),scene,{offerPractice:false,caseLife:{...st.caseLife,serial:attempt}});
  }
  function actions(st,menu){
    if(gameOver(st)||st.scene||st.puzzle||st.done||st.psychology.active)return [];
    if(st.offerPractice)return menu==='offer'?[option('practice:start',rules.practiceLabel??'練習を試す','練習の勝敗は本番に影響しません。'),option('practice:decline','練習を飛ばす')]:[];
    if(menu==='deduce'&&!st.opening){
      const p=progress(st);
      return [option('deduce:start',st.puzzleDraft?'推理を再開':'推理を始める',
        ready(st)?(st.puzzleDraft?'前の選択を残しています':'集めた事実を整理する'):
          '証拠 '+p.evidence+' / '+p.evidenceTotal+'　・　重要な聞き込み '+p.won+' / '+p.required,
        false,!ready(st))];
    }
    if(['stock','practice','prepare','offer'].includes(menu))return [];
    if(menu==='interview'){
      return questions.filter(q=>questionLocation(q)===st.location&&questionOpen(st,q)).map(q=>option('ask:'+q.id,q.label,
        questionDone(st,q.id)?'会話ログで読み返せます。':'',questionDone(st,q.id),questionDone(st,q.id)));
    }
    return [...exploration.actions(st,menu),...(rules.additionalActions?.(st,menu,questionDone,option)??[])];
  }
  function grant(st,file){
    const n=add(st.files,file);
    return n===st.files?st:{...st,files:n};
  }
  function normal(st,q){
    return begin(setPsych(st,{topic:q.id}),q.scene);
  }
  function step(st,id){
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
        return rules.specialExit?.(st,next,{begin,add,ready})??next;
      }
      if(st.line+1<scenes[st.scene].length)return {...st,line:st.line+1};
      const custom=rules.beforeBaseExit?.(st,{begin,add});
      const pre=custom??rules.sceneExit?.(st,api(st));
      const grantIDs=Array.isArray(rules.grants[st.scene])?rules.grants[st.scene]:
        rules.grants[st.scene]?[rules.grants[st.scene]]:[];
      const next=pre??grantIDs.reduce(grant,begin(st,null));
      const result=readyScene&&grantIDs.length&&ready(next)&&!ready(st)?begin(next,readyScene):next;
      const q=own(byId,psych.topic)?byId[psych.topic]:null;
      return q&&!q.scenario&&st.line+1===scenes[st.scene].length
        ?setPsych(result,{topic:null,completed:{...psych.completed,[q.id]:true}}):result;
    }
    if(active){
      if(id!=='battle:restart'||active.status!=='battle'||battleFor(byId[active.question]).terminal(active.snapshot))return st;
      const attempt=st.caseLife.serial+1;
      return setPsych({...st,caseLife:{...st.caseLife,serial:attempt}},
        {active:{...active,attempt,snapshot:null,restarted:true,beats:[],staged:null}});
    }
    if(st.puzzle)return ready(st)?deduction.reduce(st,id):st;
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
    if(['opening','inspect','talk','move','deduce'].some(menu=>actions(st,menu).some(a=>a.id===id&&!a.disabled))){
      if(id==='deduce:start')return deduction.reduce(st,id);
      return rules.startTopic?.(st,id,{begin,add})??exploration.reduce(st,id);
    }
    return st;
  }
  const reduce=(st,id)=>intel.advance(st,step(st,id),id,st.psychology.active?.question??st.psychology.topic);
  function recordBattleBeat(st,beat){
    const a=st.psychology.active;
    if(gameOver(st)||a?.status!=='battle'||!a.snapshot||!battleFor(byId[a.question]).acceptsBeat(beat,byId[a.question]))return st;
    const staged=safeBeat(beat);
    return staged?setPsych(st,{active:{...a,staged}}):st;
  }
  function saveBattle(st,snapshot){
    const a=st.psychology.active;
    if(gameOver(st)||a?.status!=='battle'||!own(byId,a.question))return st;
    const battle=battleFor(byId[a.question]);
    const next=battle.cleanSnapshot(snapshot,byId[a.question]);
    if(!next||!battle.acceptsUpdate(a.snapshot,next,a.allowRetry))return st;
    const retry=a.snapshot&&battle.attemptIndex(next)>battle.attemptIndex(a.snapshot);
    const beats=retry?[]:a.staged?[...a.beats.slice(-199),a.staged]:a.beats;
    return settleAttempt(setPsych(st,{active:{...a,snapshot:next,beats,staged:null}}));
  }
  // One charge per terminal engine attempt, before any retry can begin.
  // The same save write records both the terminal snapshot and the charge.
  function settleAttempt(st){
    const a=st.psychology.active, terminal=a&&battleFor(byId[a.question]).terminal(a.snapshot);
    if(!terminal)return st;
    const charged=caseLife.charge(st,a,terminal.result,terminal.retry);
    return gameOver(charged)?begin(setPsych(charged,{active:null}),null,{puzzle:null,puzzleDraft:null,offerPractice:false}):charged;
  }
  function finishBattle(st,result){
    const a=st.psychology.active;
    if(gameOver(st)||a?.status!=='battle'||!own(byId,a.question))return st;
    const q=byId[a.question];
    if(q!==tutorial&&questionDone(st,q.id))return st;
    const packed=battleFor(q).completed(a.snapshot,result,q);
    if(!packed)return st;
    if(q!==tutorial&&packed.result!=='success')return begin(setPsych(st,{active:null}),null);
    let next=setPsych(st,q===tutorial?{active:null,tutorial:packed}:{active:null,completed:{...st.psychology.completed,[q.id]:packed}});
    for(const beat of a.beats)next=intel.record(next,beat,{scene:'psychology',question:q.id});
    if(q===tutorial)return begin(next,onExit(q,a,packed.result));
    const effects=q.onSuccess??{};
    const flags=(effects.setFlags??[]).reduce(add,st.flags);
    const history=['ask:'+q.id,...(effects.history??[])].reduce(add,st.history);
    const scene=onExit(q,a,packed.result)??effects.nextScene??null;
    next=begin(next,scene,{flags,history});
    const earned=(effects.grantEvidence??[]).reduce(grant,next);
    const evidence=earned.files.filter(id=>!next.files.includes(id));
    const index=evidence.length?earned.backlog.findLastIndex(x=>x.scene==='psychology'&&x.question===q.id):-1;
    if(index!==-1){
      const backlog=[...earned.backlog];
      backlog[index]={...backlog[index],evidence};
      next={...earned,backlog};
    }else next=earned;
    if(evidence.length&&!scene&&ready(next)&&readyScene)next=begin(next,readyScene);
    return next;
  }
  return {fresh,clean,actions,reduce,saveBattle,finishBattle,recordBattleBeat,ready,progress,life,maxLife,gameOver,saveKey,chapterVersion,
    episode,story,questions,mountBattle,briefing:episode.briefing,intel:intel.visible,intelEvents:intel.events,readIntel:(st,...args)=>gameOver(st)?st:intel.mark(st,...args)};
};
if(typeof module!=='undefined')module.exports=createEpisodeChapter;
