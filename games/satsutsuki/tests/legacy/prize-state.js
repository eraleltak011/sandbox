'use strict';
const prizeState=(()=>{
  const story=typeof module==='undefined'?prizeStory:require('../../prize/story');
  const {cards,scenes,files,questions,locations,reactions,practice}=story;
  const saveKey='satsutsuki:missing-prize:v1';
  const scriptRevision=6;
  const backlogLimit=600;
  const editedSince3=new Set(['stockCrate','stockCrateAfter','suzuPromise','wataruCarry']);
  const editedSince4=new Set(['cardsPrompt','endingClose','endingSuzu','genTalk','incident','officeCase','officeIntro','officeTalkAgain','solveGenPayoff','solveSuzu','solveSuzuRecall','suzuJoke','suzuRibbons','suzuSoothe','suzuTalk','ticketGoKnown','ticketGoPlan','wataruShift']);
  const editedSince5=new Set(['officeIntro','plazaPrizeList','stockGloves','arcadeTube','cardsBrief','cardsPrompt','solveGenPayoff','solveWinnerResolved']);
  const preIncidentPlans=new Set(['plan','planAgain','planNeedTicket','planAgainNeedTicket']);
  const initial=['soothe','joke','cry'];
  const knownFlags=['plan','cardsExplained','caseOpened','briefed','suzuTrust','wataruTrust','genTrust','refilled','wataruHelp','wataruCarried'];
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
      'ask:gen':['展示台の留め具について','genAsk'],
    },
    stock:{
      'inspect:gloves':['軍手','stockGloves'],
      'inspect:crate':['道具棚の黄色い箱','stockCrate','crate'],
      'inspect:record':['壁の受け取り記録','stockRecord','record'],
      'talk:wataru':['片づけのこと','wataruTalk'],
      'talk:wataruShift':['配達の帰り道','wataruShift'],
      'talk:wataruCarry':['折り畳み台を一緒に運ぶ','wataruCarry'],
      'ask:wataru':['何を運びましたか','wataruAsk'],
    },
    arcade:{
      'inspect:tube':['紙の筒','arcadeTube'],
      'talk:suzu':['飾りつけのこと','suzuTalk'],
      'talk:suzuRibbons':['余ったリボン','suzuRibbons'],
      'ask:witness':['誰が箱を運んだか','suzuWitness','witness'],
      'ask:promise':['その前に聞いたこと','suzuPromise','promise'],
    },
  };
  const grants={plazaTag:'tag',plazaChip:'chip',stockCrate:'crate',stockCrateAfter:'crate',stockRecord:'record',suzuWitness:'witness',suzuWitnessAfter:'witness',suzuPromise:'promise',suzuPromiseAfterWataru:'promise',suzuBoast:'witness'};
  const cardIDs=Object.keys(cards), fileIDs=Object.keys(files), locationIDs=Object.keys(locations), sceneIDs=Object.keys(scenes);
  const actionIDs=Object.values(topics).flatMap(Object.keys).concat(Object.keys(reactions).flatMap(actor=>cardIDs.map(k=>'play:'+actor+':'+k)));
  const add=(xs,x)=>xs.includes(x)?xs:[...xs,x];
  const limit=(xs,options)=>Array.isArray(xs)?[...new Set(xs.filter(k=>options.includes(k)))]:[];
  function cleanBacklog(raw){
    if(!Array.isArray(raw))return [];
    return raw.slice(-backlogLimit).filter(b=>b&&Object.hasOwn(story.people,b.who)&&typeof b.text==='string'&&b.text.trim())
      .map(({who,text})=>({who,text:text.slice(0,1000)}));
  }
  const puzzleAt=index=>({index,choice:null,selected:[],feedback:''});
  const fresh=()=>({scriptRevision,scene:'coldOpen',line:0,location:'office',hand:[...initial],spent:[],practice:null,flags:[],files:[],history:[],visited:['office'],puzzle:null,puzzleDraft:null,done:false,opening:true,ticket:null,offerPractice:false,backlog:[]});
  function clean(raw){
    if(!raw||!locationIDs.includes(raw.location)||!Array.isArray(raw.hand)||!Array.isArray(raw.flags))return fresh();
    const location=raw.location;
    const hand=limit(raw.hand,cardIDs), flag=limit(raw.flags,knownFlags), known=limit(raw.files,fileIDs);
    const scene=location==='office'&&flag.includes('caseOpened')&&preIncidentPlans.has(raw.scene)
      ?'officeCase':sceneIDs.includes(raw.scene)?raw.scene:null;
    const sameLines=scene===raw.scene&&(raw.scriptRevision===scriptRevision||
      !editedSince5.has(scene)&&(raw.scriptRevision===5||
        !editedSince4.has(scene)&&(raw.scriptRevision===4||raw.scriptRevision===3&&!editedSince3.has(scene))));
    const spent=limit(raw.spent,cardIDs).filter(k=>!hand.includes(k));
    const trainingKeys=Object.keys(practice);
    const training=raw.practice&&location==='office'&&Array.isArray(raw.practice.hand)?limit(raw.practice.hand,trainingKeys):null;
    const practiceSave=training?{hand:training,spent:limit(raw.practice.spent,trainingKeys).filter(k=>!training.includes(k))}:null;
    function cleanPuzzle(saved){
      if(raw.done===true||known.length!==fileIDs.length||!saved||!Number.isInteger(saved.index))return null;
      const q=questions[saved.index];
      if(!q)return null;
      return {index:saved.index,choice:q.choices.some(x=>x.id===saved.choice)?saved.choice:null,
        selected:limit(saved.selected,known).slice(0,2),feedback:typeof saved.feedback==='string'?saved.feedback.slice(0,120):''};
    }
    const puzzle=scene?null:cleanPuzzle(raw.puzzle);
    const puzzleDraft=puzzle?null:cleanPuzzle(raw.puzzleDraft);
    // A beat number points into one edition of a scene, not into the story state.
    // Preserve the beat in unchanged recent scenes; restart revised scenes without retaking the action.
    return {scriptRevision,scene,line:scene&&sameLines&&Number.isInteger(raw.line)?Math.min(Math.max(raw.line,0),scenes[scene].length-1):0,location,
      hand,spent,practice:practiceSave,flags:flag,files:known,history:limit(raw.history,actionIDs),visited:add(limit(raw.visited,locationIDs),location),
      puzzle,puzzleDraft,backlog:cleanBacklog(raw.backlog),done:raw.done===true,opening:!flag.includes('caseOpened'),ticket:['left','right'].includes(raw.ticket)?raw.ticket:null,
      offerPractice:!scene&&!practiceSave&&location==='office'&&flag.includes('cardsExplained')&&raw.offerPractice===true};
  }
  const action=(id,label,note='',done=false,disabled=false)=>({id,label,note,done,disabled});
  function actions(st,menu){
    if(st.scene||st.puzzle||st.done)return [];
    const has=x=>st.flags.includes(x), known=x=>st.files.includes(x), at=st.location, actor=locations[at].actor, local=topics[at];
    if(st.practice){
      if(menu!=='practice')return [];
      return [...st.practice.hand.map(k=>action('practice:'+k,...cards[k])),action('practice:exit','練習を終える')];
    }
    if(st.offerPractice)return menu==='offer'?[action('practice:start','札を試す','本番の札は減りません。'),action('practice:decline','話すに戻る')]:[];
    if(menu==='opening')return st.opening&&!st.ticket&&at==='office'?
      [action('ticket:left','角が折れた福引券'),action('ticket:right','まっすぐな福引券')]:[];
    if(menu==='move'){
      if(st.opening)return has('plan')?[action('travel:plaza','福引会場',st.ticket?'商店街へ':'先に福引券を選ぶ',false,!st.ticket)]:[];
      return locationIDs.filter(k=>k!==at).map(k=>action('travel:'+k,locations[k].label,st.visited.includes(k)?'訪問済み':'新しい場所'));
    }
    if(menu==='deduce'){
      if(st.opening)return [];
      const total=st.files.length;
      return [action('deduce:start',st.puzzleDraft?'推理を再開':'推理を始める',total===fileIDs.length?(st.puzzleDraft?'前の選択を残しています':'集めた事実を整理する'):`${total} / ${fileIDs.length} 件の手がかり。展示台、道具棚、ベンチを見直そう。`,false,total!==fileIDs.length)];
    }
    if(menu==='stock')return !st.opening&&!has('refilled')&&st.spent.length?
      [action('refill','ニイナから札を受け取る','一度だけ「自慢する」を手札に加える。')]:[];
    const type=menu==='interview'?'ask':menu;
    if(!['inspect','talk','ask'].includes(type)||st.opening&&type==='ask')return [];
    const all=Object.entries(local).filter(([k])=>k.startsWith(type+':')&&
      (k!=='talk:plan'||!has('caseOpened'))&&(k!=='talk:case'||has('caseOpened'))&&
      (k!=='ask:promise'||known('witness'))&&(k!=='talk:wataruCarry'||has('wataruHelp')&&!has('wataruCarried')))
      .map(([k,[label,,file]])=>action(k,label,file&&known(file)?'確認済み':'',st.history.includes(k)||!!(file&&known(file))));
    if(type==='ask'&&reactions[actor]){
      all.unshift(...st.hand.map(k=>action('play:'+k,...cards[k])));
    }
    return all;
  }
  function reduce(st,id){
    if(typeof id!=='string')return st;
    // Record only a beat the player actually advanced past, not a render or overlay visit.
    if(st.scene&&id==='advance'){
      const beat=scenes[st.scene][st.line];
      const entry={who:beat.who,text:beat.text.slice(0,1000)};
      st={...st,backlog:[...(st.backlog??[]).slice(-(backlogLimit-1)),entry]};
    }
    const has=k=>st.flags.includes(k);
    const begin=(scene,extra={})=>({...st,...extra,scene,line:0});
    const at=(scene,location)=>begin(scene,{location,visited:add(st.visited,location)});
    const ending=()=>at(has('suzuTrust')?'endingSuzu':'endingClose','office');
    const afterWataru=()=>st.history.includes('talk:wataruShift')?at('solveWataruRecall','stock'):ending();
    if(st.scene){
      if(id!=='advance')return st;
      if(st.line+1<scenes[st.scene].length)return {...st,line:st.line+1};
      if(st.scene==='coldOpen')return begin('officeIntro');
      if(st.scene==='ticketLeft'||st.scene==='ticketRight')return begin(has('plan')?'ticketGoKnown':'ticketGoPlan');
      if(st.scene==='cardsBrief'||st.scene==='cardsAgain')return begin('cardsPrompt');
      if(st.scene==='cardsPrompt')return begin(null,{flags:add(st.flags,'cardsExplained'),offerPractice:true});
      if(['plan','planAgain','planNeedTicket','planAgainNeedTicket'].includes(st.scene))return begin(null,{flags:add(st.flags,'plan')});
      if(st.scene==='incident')return begin(null,{flags:add(st.flags,'caseOpened'),opening:false});
      if(st.scene==='officeCase')return begin(null,{history:add(st.history,'talk:case')});
      if(st.scene==='solveOpen')return begin(has('suzuTrust')?'solveSuzu':'solveShima');
      if(st.scene==='solveSuzu'||st.scene==='solveShima'){
        return begin(st.history.includes('talk:suzu')?'solveSuzuRecall':'solveClose');
      }
      if(st.scene==='solveSuzuRecall')return begin('solveClose');
      if(st.scene==='solveClose')return at(has('genTrust')?'solveGenPayoff':'solveWinnerResolved','plaza');
      if(st.scene==='solveGenPayoff'||st.scene==='solveWinnerResolved'){
        return has('wataruTrust')?at(has('wataruCarried')?'solveWataruCarryPayoff':'solveWataruPayoff','stock'):afterWataru();
      }
      if(st.scene==='solveWataruPayoff'||st.scene==='solveWataruCarryPayoff')return afterWataru();
      if(st.scene==='solveWataruRecall')return ending();
      if(st.scene==='endingSuzu'||st.scene==='endingClose')return begin(null,{done:true});
      if(st.scene==='wataruBoast')return begin(null,{flags:add(st.flags,'wataruHelp')});
      if(st.scene==='wataruCarry')return begin(null,{flags:add(st.flags,'wataruCarried')});
      const given=grants[st.scene];
      const earned=given?add(st.files,given):st.files;
      const ready=given&&earned.length===fileIDs.length&&st.files.length<fileIDs.length;
      return begin(ready?'deduceReady':null,{files:earned});
    }
    if(st.puzzle){
      const q=questions[st.puzzle.index], panel=st.puzzle;
      const update=x=>({...st,puzzle:{...panel,feedback:'',...x}});
      if(id==='deduce:exit')return {...st,puzzle:null,puzzleDraft:{...panel,feedback:''}};
      if(id.startsWith('deduce:choice:')){
        const choice=id.slice('deduce:choice:'.length);
        return q.choices.some(x=>x.id===choice)?update({choice}):st;
      }
      if(id.startsWith('deduce:file:')){
        const file=id.slice('deduce:file:'.length);
        if(!st.files.includes(file))return st;
        if(panel.selected.includes(file))return update({selected:panel.selected.filter(k=>k!==file)});
        if(panel.selected.length===2)return update({feedback:'証拠は二つ。入れ替えるには選んだ証拠をもう一度押す。'});
        return update({selected:[...panel.selected,file]});
      }
      if(id==='deduce:submit'){
        if(!panel.choice||panel.selected.length!==2)return update({feedback:'考えを一つ、根拠を二つ選ぼう。'});
        if(panel.choice!==q.answer||!q.evidence.every(k=>panel.selected.includes(k))){
          return update({feedback:'選んだ結論と二つの根拠がつながるか、もう一度見直そう。'});
        }
        return panel.index+1<questions.length?{...st,puzzle:puzzleAt(panel.index+1)}:begin('solveOpen',{puzzle:null,puzzleDraft:null,location:'stock',visited:add(st.visited,'stock')});
      }
      return st;
    }
    const opt=['opening','inspect','talk','interview','move','deduce','stock','offer','practice'].some(m=>actions(st,m).some(a=>a.id===id&&!a.disabled));
    if(!opt)return st;
    if(id==='deduce:start')return {...st,puzzle:st.puzzleDraft??puzzleAt(0),puzzleDraft:null};
    if(id==='ticket:left'||id==='ticket:right')return begin(id==='ticket:left'?'ticketLeft':'ticketRight',{ticket:id.slice(7)});
    if(id==='practice:start')return {...st,offerPractice:false,practice:{hand:Object.keys(practice),spent:[]}};
    if(id==='practice:decline')return {...st,offerPractice:false};
    if(id==='practice:exit')return {...st,practice:null};
    if(id.startsWith('practice:')){
      const key=id.slice(9);
      return begin(practice[key],{practice:{hand:st.practice.hand.filter(k=>k!==key),spent:add(st.practice.spent,key)}});
    }
    if(id.startsWith('travel:')){
      const location=id.slice(7);
      const first=!st.visited.includes(location);
      const scene=location==='plaza'&&!has('caseOpened')?'incident':
        first&&location==='stock'?'arriveStock':first&&location==='arcade'?'arriveArcade':null;
      return begin(scene,{location,visited:add(st.visited,location)});
    }
    if(id==='refill')return {...st,flags:add(st.flags,'refilled'),hand:add(st.hand,'boast')};
    if(id.startsWith('play:')){
      const actor=locations[st.location].actor,key=id.slice(5);
      let flag=st.flags;
      if(actor==='suzu'&&['joke','soothe'].includes(key))flag=add(flag,'suzuTrust');
      if(actor==='wataru'&&['cry','boast','soothe'].includes(key))flag=add(flag,'wataruTrust');
      if(actor==='gen'&&['joke','cry'].includes(key))flag=add(flag,'genTrust');
      return begin(reactions[actor][key],{flags:flag,hand:st.hand.filter(k=>k!==key),spent:add(st.spent,key),history:add(st.history,'play:'+actor+':'+key)});
    }
    if(id==='talk:cards')return begin(has('cardsExplained')?'cardsAgain':'cardsBrief',{history:add(st.history,id)});
    if(id==='talk:plan'){
      const scene=st.ticket?(has('plan')?'planAgain':'plan'):(has('plan')?'planAgainNeedTicket':'planNeedTicket');
      return begin(scene,{history:add(st.history,id)});
    }
    if(id==='talk:office'&&st.history.includes(id))return begin('officeTalkAgain');
    if(id==='ask:promise'&&st.history.includes('ask:wataru')){
      return begin('suzuPromiseAfterWataru',{history:add(st.history,id)});
    }
    const followups={'ask:gen':['genTrust','genAskAfter'],'ask:wataru':['wataruTrust','wataruAskAfter'],'ask:witness':['suzuTrust','suzuWitnessAfter']};
    const branch=followups[id];
    const response=branch&&has(branch[0])?branch[1]:
      id==='ask:wataru'&&st.files.includes('record')?'wataruAskRecord':
      id==='inspect:crate'&&st.files.includes('tag')?'stockCrateAfter':topics[st.location][id][1];
    return begin(response,{history:add(st.history,id)});
  }
  return {fresh,clean,actions,reduce,saveKey};
})();
if(typeof module!=='undefined')module.exports=prizeState;
