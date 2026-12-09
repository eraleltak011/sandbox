'use strict';
const prizeEpisodeRules=(()=>{
  const scriptRevision=6;
  const editedSince3=new Set(['stockCrate','stockCrateAfter','suzuPromise','wataruCarry']);
  const editedSince4=new Set(['cardsPrompt','endingClose','endingSuzu','genTalk','incident','officeCase','officeIntro','officeTalkAgain','solveGenPayoff','solveSuzu','solveSuzuRecall','suzuJoke','suzuRibbons','suzuSoothe','suzuTalk','ticketGoKnown','ticketGoPlan','wataruShift']);
  const editedSince5=new Set(['officeIntro','plazaPrizeList','stockGloves','arcadeTube','cardsBrief','cardsPrompt','solveGenPayoff','solveWinnerResolved']);
  const preIncidentPlans=new Set(['plan','planAgain','planNeedTicket','planAgainNeedTicket']);
  const knownFlags=['plan','cardsExplained','caseOpened','briefed','suzuTrust','wataruTrust','genTrust','wataruHelp','wataruCarried'];
  const {locations}=typeof module==='undefined'?prizeCharacters:require('./characters');
  const initial={scene:'coldOpen',location:'office',opening:true};
  const topics={
    office:{
      'talk:cards':['札ってなんだっけ','cardsBrief'],
      'talk:plan':['今日の予定について','plan'],
      'talk:case':['事件について相談する','officeCase'],
      'talk:office':['事務所の廊下','officeTalk'],
      'inspect:kettle':['古いやかん','officeKettle'],
      'inspect:desk':['机の名刺','officeDesk'],
    },
    plaza:{
      'inspect:prizeList':['景品一覧','plazaPrizeList'],
      'inspect:tag':['展示台の白い紙','plazaTag','tag'],
      'inspect:chip':['展示台の下','plazaChip','chip'],
      'talk:gen':['この福引について','genTalk'],
      'talk:genShop':['源吉のラジオ','genShop'],
    },
    stock:{
      'inspect:gloves':['軍手','stockGloves'],
      'inspect:crate':['道具棚の黄色い箱','stockCrate','crate'],
      'inspect:record':['壁の受け取り記録','stockRecord','record'],
      'talk:wataru':['片づけのこと','wataruTalk'],
      'talk:wataruShift':['配達の帰り道','wataruShift'],
    },
    arcade:{
      'inspect:tube':['紙の筒','arcadeTube'],
      'talk:suzu':['飾りつけのこと','suzuTalk'],
      'talk:suzuRibbons':['余ったリボン','suzuRibbons'],
    },
  };
  // Stale named V1 scenes are still recognized on restore. They never open
  // new question paths in the running chapter.
  const grants={plazaTag:'tag',plazaChip:'chip',stockCrate:'crate',stockCrateAfter:'crate',stockRecord:'record',
    suzuWitness:'witness',suzuWitnessAfter:'witness',suzuPromise:'promise',suzuPromiseAfterWataru:'promise',suzuBoast:'witness'};
  const interviews=[
    {id:'genSituation',actor:'gen',label:'一等が出る前の会場の様子',scene:'psychGenSituation'},
    {id:'genSetup',actor:'gen',label:'展示台の設営と留め具について',any:['tag','chip'],scenario:'gen',required:true,allowRetry:true,
      onSuccess:{setFlags:['genTrust'],history:['heard:genFixture']}},
    {id:'wataruWork',actor:'wataru',label:'当日は何を担当していたか',scene:'psychWataruWork'},
    {id:'wataruCrate',actor:'wataru',label:'黄色い箱について',any:['crate','record'],scenario:'wataru',required:true,allowRetry:true,
      onSuccess:{setFlags:['wataruTrust'],history:['ask:wataru']}},
    {id:'suzuWitness',actor:'suzu',label:'会場で何を見たか',scene:'suzuWitness'},
    {id:'suzuPromise',actor:'suzu',label:'航との約束について',any:['witness'],scenario:'suzu',required:true,allowRetry:true,
      onSuccess:{setFlags:['suzuTrust'],grantEvidence:['promise']}},
  ];
  const tutorial={id:'tutorial',actor:'niina',scenario:'niina',allowRetry:true};
  const has=(st,id)=>st.flags.includes(id);
  const resolvedScene=id=>typeof id==='string'&&/^(solve|ending)/.test(id);
  function openingChoices(st,option){
    return st.opening&&!st.ticket&&st.location==='office'?
      [option('ticket:left','角が折れた福引券'),option('ticket:right','まっすぐな福引券')]:[];
  }
  function travelOptions(st,option){
    if(st.opening)return has(st,'plan')?[option('travel:plaza','福引会場',st.ticket?'商店街へ':'先に福引券を選ぶ',false,!st.ticket)]:[];
    return Object.keys(locations).filter(id=>id!==st.location).map(id=>option('travel:'+id,locations[id].label,st.visited.includes(id)?'訪問済み':'新しい場所'));
  }
  function travelScene(st,location,first){
    return location==='plaza'&&!has(st,'caseOpened')?'incident':first&&location==='stock'?'arriveStock':first&&location==='arcade'?'arriveArcade':null;
  }
  const topicVisible=(st,id)=>(id!=='talk:plan'||!has(st,'caseOpened'))&&(id!=='talk:case'||has(st,'caseOpened'));
  function selectTopicScene(st,id){
    if(id==='talk:cards')return has(st,'cardsExplained')?'cardsAgain':'cardsBrief';
    if(id==='talk:plan')return st.ticket?(has(st,'plan')?'planAgain':'plan'):(has(st,'plan')?'planAgainNeedTicket':'planNeedTicket');
    if(id==='talk:office'&&st.history.includes(id))return 'officeTalkAgain';
    if(id==='inspect:crate'&&st.files.includes('tag'))return 'stockCrateAfter';
    return topics[st.location]?.[id]?.[1];
  }
  // Exceptional first-chapter scene sequencing. The core handles the beat
  // cursor, recording, mechanics and ordinary data-based grants.
  function sceneExit(st,{begin,at,add}){
    const start=begin;
    const relocate=at;
    const flag=id=>has(st,id);
    const ending=()=>relocate(flag('suzuTrust')?'endingSuzu':'endingClose','office');
    const afterWataru=()=>st.history.includes('talk:wataruShift')?relocate('solveWataruRecall','stock'):ending();
    switch(st.scene){
      case 'coldOpen':return start('officeIntro');
      case 'ticketLeft':case 'ticketRight':return start(flag('plan')?'ticketGoKnown':'ticketGoPlan');
      case 'plan':case 'planAgain':case 'planNeedTicket':case 'planAgainNeedTicket':return start(null,{flags:add(st.flags,'plan')});
      case 'incident':return start(null,{flags:add(st.flags,'caseOpened'),opening:false});
      case 'officeCase':return start(null,{history:add(st.history,'talk:case')});
      case 'solveOpen':return start(flag('suzuTrust')?'solveSuzu':'solveShima');
      case 'solveSuzu':case 'solveShima':return start(st.history.includes('talk:suzu')?'solveSuzuRecall':'solveClose');
      case 'solveSuzuRecall':return start('solveClose');
      case 'solveClose':return relocate(flag('genTrust')?'solveGenPayoff':'solveWinnerResolved','plaza');
      case 'solveGenPayoff':case 'solveWinnerResolved':
        if(flag('wataruTrust')||flag('wataruCarried'))return relocate(flag('wataruCarried')?'solveWataruCarryPayoff':'solveWataruPayoff','stock');
        return afterWataru();
      case 'solveWataruPayoff':case 'solveWataruCarryPayoff':return afterWataru();
      case 'solveWataruRecall':return ending();
      case 'endingSuzu':case 'endingClose':return start(null,{done:true});
      case 'wataruBoast':return start(null,{flags:add(st.flags,'wataruHelp')});
      default:return null;
    }
  }
  function specialExit(st,next,{begin,add,ready}){
    switch(st.scene){
      case 'cardsBrief':case 'cardsAgain':return begin(next,'cardsPrompt');
      case 'cardsPrompt':return begin(next,'psychTutorialOffer');
      case 'wataruCarry':return {...next,flags:add(st.flags,'wataruCarried')};
      case 'psychTutorialOffer':return {...next,flags:add(st.flags,'cardsExplained'),offerPractice:true};
      case 'psychGenExit':case 'psychSuzuExit':case 'psychSuzuExitAfterWataru':case 'psychWataruExit':
        return begin(next,ready(next)?'deduceReady':null);
      default:return next;
    }
  }
  const beforeBaseExit=()=>null; // The carry payoff is handled by sceneExit.
  const deductionWin=(st,{begin,add})=>begin('solveOpen',{puzzle:null,puzzleDraft:null,location:'stock',visited:add(st.visited,'stock')});
  function additionalActions(st,menu,questionDone,option){
    return menu==='talk'&&st.location==='stock'&&!st.opening&&!has(st,'wataruCarried')&&
      (questionDone(st,'wataruWork')||questionDone(st,'wataruCrate'))?
      [option('talk:wataruCarry','折り畳み台を一緒に運ぶ','航の作業を実際に手伝う。')]:[];
  }
  function startTopic(st,id,{begin,add}){
    if(id==='talk:cards')return begin(st,selectTopicScene(st,id),{history:add(st.history,id)});
    if(id==='talk:wataruCarry')return begin(st,'wataruCarry',{flags:add(st.flags,'wataruHelp'),history:add(st.history,id)});
    if(id==='talk:office'&&st.history.includes(id))return begin(st,'officeTalkAgain');
    if(id==='ticket:left'||id==='ticket:right')return begin(st,id==='ticket:left'?'ticketLeft':'ticketRight',{ticket:id.slice(7)});
    return null;
  }
  function restoreScene(raw,flags){
    return raw.location==='office'&&flags.includes('caseOpened')&&preIncidentPlans.has(raw.scene)?'officeCase':undefined;
  }
  const sameLines=(raw,scene)=>raw.scriptRevision===scriptRevision||
    !editedSince5.has(scene)&&(raw.scriptRevision===5||
      !editedSince4.has(scene)&&(raw.scriptRevision===4||raw.scriptRevision===3&&!editedSince3.has(scene)));
  const restoreTicket=ticket=>['left','right'].includes(ticket)?ticket:null;
  const restoreOpening=flags=>!flags.includes('caseOpened');
  const restorePractice=(raw,scene,flags=raw.flags)=>!scene&&raw.offerPractice===true&&raw.location==='office'&&flags.includes('cardsExplained');
  const context=st=>({wataruHeard:st.history.includes('ask:wataru'),recordKnown:st.files.includes('record'),
    tagKnown:st.files.includes('tag'),chipKnown:st.files.includes('chip'),repeated:has(st,'cardsExplained')});
  const placePurpose={
    plaza:'広場の福引会場へ向かえる。',
    stock:'設営を任された航に会える。',
    arcade:'飾りつけを手伝ったすずに会える。',
  };
  const destinations=st=>!st.opening?['plaza','stock','arcade']:st.ticket&&has(st,'plan')?['plaza']:[];
  const saveCompat={
    legacyScenes:['psychSuzuFallback','psychGenMiss','psychWataruMiss'],
    baseHistory:['talk:wataruCarry','ask:gen','ask:wataru','ask:witness','ask:promise'],
    extraHistory:['ask:wataru','heard:genFixture'],
    // Stored as top-level fields on each attempt since the first deployed
    // version. An episode can capture its own keys without teaching core IDs.
    attemptContext:st=>({wataruHeard:context(st).wataruHeard}),
    restoreAttemptContext:raw=>({wataruHeard:raw.wataruHeard===true}),
    // Pre-life psychology saves used revision 6 too, but lacked two beats in this scene.
    restoreLine:(raw,scene)=>raw.caseLife?.version!==1&&raw.scriptRevision===6&&scene==='cardsBrief'&&raw.line>=4?raw.line+2:raw.line,
    staleHistory:(st,saved,key)=>key==='ask:wataru'&&st.psychology.completed.wataruCrate?.result!=='success'&&
      ['failed','withdrawn'].includes(saved.completed?.wataruCrate?.result)&&!st.done&&!resolvedScene(st.scene),
    allowOffer:st=>st.location==='office'&&has(st,'cardsExplained'),
  };
  const intelDestinations=st=>destinations(st).map(id=>({id,purpose:placePurpose[id]}));
  const validHistory=[...Object.values(topics).flatMap(Object.keys),...saveCompat.baseHistory];
  const deduction={win:deductionWin,readyScene:'deduceReady'};
  return {scriptRevision,knownFlags,initial,topics,grants,validHistory,sameLines,restoreTicket,deduction,intelDestinations,
    interviews,tutorial,openingChoices,travelOptions,travelScene,topicVisible,selectTopicScene,sceneExit,specialExit,beforeBaseExit,deductionWin,
    additionalActions,startTopic,restoreScene,restoreOpening,restorePractice,resolvedScene,context,placePurpose,destinations,saveCompat,
    captureBattle:saveCompat.attemptContext,restoreBattleContext:saveCompat.restoreAttemptContext,
    investigationLives:3,readyScene:'deduceReady',ticketIds:['left','right']};
})();
if(typeof module!=='undefined')module.exports=prizeEpisodeRules;
