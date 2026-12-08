const saveId='nightlight:mio-trial:3';
const previousSaveId='nightlight:mio-trial:2';
const legacySaveId='nightlight:mio-trial:1';
const saveIds=[saveId,previousSaveId,legacySaveId];
const legacyCards=['floor','sound','tea','spoon','acting','confess'];
const siteIds=Object.keys(investigationData);
const views=['title','read','ticket','investigate','review','deduce','end'];
const fresh=()=>({
  view:'title',scene:null,at:0,seen:[],held:[],hypotheses:[],proven:[],flags:[],events:[],
  interviews:{},reaction:null,selectedCard:null,combining:false,files:[],answers:{},journalLog:[],
  notice:null,visit:null,event:null,returnTo:null,officeAt:null,openingRevision:2,castIntroRevision:1,
});

function isScene(id) {return Object.hasOwn(episodeScenes,id)}
function isSite(id) {return Object.hasOwn(investigationData,id)}
function hasFile(id) {return Object.hasOwn(episodeFiles,id)}
function hasHypothesis(id) {return Object.hasOwn(hypothesisRecipes,id)}
function canonicalFile(id) {return id==='timer'?'schedule':id}
function rulesFor(site) {return {...interviewRules,...investigationData[site].rules}}
function candidatesFor(site,node) {
  const data=investigationData[site];
  return episodeScenes[node]?.candidates??data.candidates??Object.keys(data.outcomes);
}
function cardOutcome(site,card,node) {
  if(!isSite(site))return null;
  return episodeScenes[node]?.outcomes?.[card]??investigationData[site].outcomes[card]??null;
}
function contextMatches(state,entry,previous) {
  return (!entry.after||entry.after===previous)&&requirementsMet(state,entry.requires);
}
function selectedOutcome(reaction) {
  const base=cardOutcome(reaction?.site,reaction?.card,reaction?.node);
  if(!base||reaction.variant===undefined)return base;
  return base.variants?.[reaction.variant]??null;
}
function currentScene(state) {
  if(state.scene!=='reaction'){
    const scene=episodeScenes[state.scene];
    const used=state.interviews?.[state.visit]?.used;
    const previous=Array.isArray(used)?used.at(-1):null;
    const bridge=interviewBridges[state.scene]?.find(entry=>entry.flag
      ?Array.isArray(state.flags)&&state.flags.includes(entry.flag)
      :entry.after===previous);
    // The variant replaces one existing beat, preserving saved line positions.
    return bridge?{...scene,lines:[bridge.line,...scene.lines.slice(1)]}:scene;
  }
  const {site,node}=state.reaction;
  return {...episodeScenes[node??site],lines:selectedOutcome(state.reaction).lines,next:'result'};
}
function lastLine(id) {return episodeScenes[id].lines.length-1}
function keysFrom(values,isValid) {
  return Array.isArray(values)?[...new Set(values.filter(isValid))]:[];
}
function availableCards(site,node,session) {
  return candidatesFor(site,node).filter(id=>!session.hand.includes(id)&&!session.used.includes(id));
}
function newInterview(site,node,random=Math.random) {
  const {handSize,actions,exchanges}=rulesFor(site);
  return {node,hand:drawCards(candidatesFor(site,node),handSize,random),used:[],remaining:actions,exchanges,complete:false};
}
function useCard(state,card,random=Math.random) {
  const site=state.visit, session=state.interviews[site];
  if(state.view!=='investigate'||!session||session.complete||!session.remaining||!session.hand.includes(card))return false;
  const index=session.hand.indexOf(card);
  const base=cardOutcome(site,card,session.node);
  const variant=base.variants?.findIndex(entry=>contextMatches(state,entry,session.used.at(-1)))??-1;
  session.used.push(card);
  session.remaining--;
  const [replacement]=drawCards(availableCards(site,session.node,session),1,random);
  session.hand.splice(index,1,...(replacement?[replacement]:[]));
  Object.assign(state,{view:'read',scene:'reaction',at:0,reaction:{site,card,node:session.node,variant:variant<0?undefined:variant},
    selectedCard:null,notice:null});
  return true;
}
function exchangeCard(state,random=Math.random) {
  const site=state.visit, session=state.interviews[site];
  if(state.view!=='investigate'||!session?.exchanges||session.complete||!session.remaining||!session.hand.length)return false;
  const [replacement]=drawCards(availableCards(site,session.node,session),1,random);
  if(!replacement)return false;
  if(state.selectedCard===session.hand.at(-1))state.selectedCard=null;
  session.hand[session.hand.length-1]=replacement;
  session.exchanges--;
  return true;
}
function requirementsMet(state,conditions={}) {
  return (conditions.files??[]).every(id=>state.held.includes(id))&&
    (conditions.hypotheses??[]).every(id=>state.hypotheses.includes(id))&&
    (conditions.proven??[]).every(id=>state.proven.includes(id))&&
    (conditions.flags??[]).every(id=>state.flags.includes(id))&&
    (conditions.completed??[]).every(site=>state.interviews[site]?.complete);
}
function applyEffects(state,effects={}) {
  const files=(effects.files??[]).filter(id=>!state.held.includes(id));
  state.held=keysFrom([...state.held,...files],hasFile);
  state.hypotheses=keysFrom([...state.hypotheses,...(effects.hypotheses??[])],hasHypothesis);
  state.proven=keysFrom([...state.proven,...(effects.proven??[])],id=>state.hypotheses.includes(id));
  state.flags=keysFrom([...state.flags.filter(id=>!effects.clearFlags?.includes(id)),...(effects.flags??[])],id=>typeof id==='string');
  return [...new Set(files)];
}
function normalizeJournal(raw,state) {
  if(!Array.isArray(raw))return [];
  return raw.slice(-40).flatMap(event=>{
    if(!event||typeof event!=='object')return [];
    if(event.kind==='ticket'&&['ticketLeft','ticketRight'].includes(event.id))return [{kind:'ticket',id:event.id}];
    if(event.kind==='hypothesis'&&state.hypotheses.includes(event.id))
      return [{kind:'hypothesis',id:event.id,proved:event.proved===true&&state.proven.includes(event.id)}];
    if(event.kind!=='card'||!isSite(event.site)||!state.interviews[event.site]?.used.includes(event.id)||
      !['effective','partial','miss','backfire'].includes(event.result))return [];
    return [{kind:'card',site:event.site,id:event.id,result:event.result,
      found:keysFrom(event.found,id=>state.held.includes(id))}];
  });
}
function normalizeCheckpoint(raw) {
  if(!raw||!views.includes(raw.view)||raw.view==='title')return null;
  const state={...fresh(),...raw};
  // These insertions are after the opening practice window. Preserve the exact old beat.
  if(raw.openingRevision!==2&&Number.isInteger(state.at)){
    if(state.scene==='office'&&state.at>=9)state.at+=2;
    if(state.scene==='street')state.at+=(state.at>=7?3:0)+(state.at>=13?2:0);
  }
  state.openingRevision=2;
  const castIntroInsert={office:[19,4],street:[10,1],mio:[3,1],ren:[2,2],koga:[4,2]}[state.scene];
  if(raw.castIntroRevision!==1&&castIntroInsert&&Number.isInteger(state.at)&&state.at>=castIntroInsert[0])
    state.at+=castIntroInsert[1];
  state.castIntroRevision=1;
  const reaction=state.reaction;
  if(state.scene==='reaction'){
    if(state.view!=='read'||!selectedOutcome(reaction))return null;
  }else if(!isScene(state.scene))return null;
  if(state.returnTo!==null&&(!isScene(state.returnTo)||!['read','review'].includes(state.view)))return null;
  if(state.event!==null&&(!state.returnTo||!Object.hasOwn(investigationEvents,state.event)))return null;
  if(currentScene(state).next==='resume-investigation'&&!state.returnTo)return null;
  if(state.view==='review'&&!investigationEvents[state.event]?.check)return null;
  if(currentScene(state).next==='resume-office'&&(!Number.isInteger(state.officeAt)||
    state.officeAt<officePractice.firstLine||state.officeAt>officePractice.lastLine))return null;
  const current=currentScene(state);
  if(!Number.isInteger(state.at)||state.at<0)return null;
  if(state.at>=current.lines.length){
    // Older review scenes went straight to the reward. Resume at the interactive prompt.
    if(state.view!=='read'||current.next!=='review-choice')return null;
    state.at=current.lines.length-1;
  }
  if(!state.interviews||typeof state.interviews!=='object')return null;
  for(const site of siteIds){
    const session=state.interviews?.[site];
    if(!session)continue;
    const {actions,handSize,exchanges}=rulesFor(site);
    const validCard=id=>Boolean(cardOutcome(site,id,session.node));
    const validHand=keysFrom(session.hand,validCard), used=keysFrom(session.used,validCard);
    if(!isScene(session.node)||(episodeScenes[session.node].site??session.node)!==site||
      !Array.isArray(session.hand)||validHand.length!==session.hand.length||validHand.length>handSize||
      !Array.isArray(session.used)||used.length!==session.used.length||validHand.some(id=>used.includes(id))||
      !Number.isInteger(session.remaining)||session.remaining<0||session.remaining>actions||
      !Number.isInteger(session.exchanges)||session.exchanges<0||session.exchanges>exchanges||
      typeof session.complete!=='boolean')return null;
  }
  if(['investigate','deduce'].includes(state.view)&&!state.interviews?.[state.visit])return null;
  if(state.scene==='reaction'&&(state.visit!==reaction.site||!state.interviews[reaction.site]?.used.includes(reaction.card)))return null;
  if(currentScene(state).next==='complete-interview'&&!state.interviews[state.visit])return null;
  if(state.view==='deduce'&&!requirementsMet(state,finalDeduction.requires))return null;
  state.seen=keysFrom(raw.seen,id=>Object.hasOwn(characters,id));
  state.held=keysFrom(raw.held?.map(canonicalFile),hasFile);
  state.hypotheses=keysFrom(raw.hypotheses,hasHypothesis);
  state.proven=keysFrom(raw.proven,id=>state.hypotheses.includes(id));
  state.flags=keysFrom(raw.flags,id=>typeof id==='string');
  state.journalLog=normalizeJournal(raw.journalLog,state);
  state.events=keysFrom(raw.events,id=>Object.hasOwn(investigationEvents,id));
  state.files=keysFrom(raw.files,id=>state.held.includes(id)||state.hypotheses.includes(id));
  state.combining=state.view==='investigate'&&raw.combining===true;
  state.notice=raw.notice?{type:raw.notice.type,
    files:keysFrom(raw.notice.files,id=>state.held.includes(id)||state.hypotheses.includes(id))}:null;
  if(state.view!=='investigate'||!state.interviews[state.visit]?.hand.includes(state.selectedCard))state.selectedCard=null;
  state.answers=Object.fromEntries(finalDeduction.questions.map(question=>{
    const answer=raw.answers?.[question.id];
    const old=canonicalFile(answer?.file);
    const previousSlot=question.combinations[0].indexOf(old);
    const grounds=question.grounds.map((_,index)=>{
      const id=canonicalFile(answer?.grounds?.[index]??(index===previousSlot?old:null));
      return state.held.includes(id)||state.hypotheses.includes(id)?id:null;
    });
    return [question.id,{choice:question.choices.some(([id])=>id===answer?.choice)?answer.choice:null,grounds}];
  }));
  return state;
}
function migrateTrial(raw) {
  if(!raw||typeof raw.view!=='string')return null;
  const state={...fresh(),...raw,interviews:{},held:keysFrom(raw.held?.map(canonicalFile),hasFile)};
  if(raw.hypothesis===true)state.hypotheses=['recording'];
  const index=/^card([0-5])$/.exec(raw.view)?.[1];
  if(index!==undefined){
    Object.assign(state,{view:'read',scene:'reaction',reaction:{site:'mio',card:legacyCards[Number(index)],node:'mio'}});
  }else if(isScene(raw.view)){
    Object.assign(state,{view:'read',scene:raw.view,openingRevision:raw.openingRevision??1,castIntroRevision:raw.castIntroRevision??0});
  }else if(raw.view==='ticket'&&!isScene(raw.scene)){
    Object.assign(state,{scene:'office',at:lastLine('office')});
  }else if(raw.view==='end'&&!isScene(raw.scene)&&raw.hypothesis===true){
    Object.assign(state,{view:'read',scene:'ren',at:0});
  }else if(['cards','reward','combine','end'].includes(raw.view)&&!isScene(raw.scene)){
    Object.assign(state,{view:'investigate',scene:'mio',at:lastLine('mio'),combining:raw.view==='combine'});
  }
  const site=state.reaction?.site??(isSite(state.scene)?state.scene:
    ['hypothesis','followup'].includes(state.scene)?'mio':null);
  const cutoff=['resolution','epilogue'].includes(state.scene)?siteIds.length:siteIds.indexOf(site);
  for(const [position,id] of siteIds.entries()){
    const visited=raw.attempts?.[id]>0;
    if(position>cutoff&&!visited)continue;
    const {actions,handSize,exchanges}=rulesFor(id);
    const inReaction=state.scene==='reaction'&&site===id;
    if(position===cutoff&&state.view==='read'&&state.scene===id&&!visited&&!raw.hands?.[id])continue;
    const inferred=keysFrom(state.held.flatMap(file=>
      Object.keys(investigationData[id].outcomes).filter(card=>cardOutcome(id,card,id).files.includes(file))
        .slice(0,1)),card=>cardOutcome(id,card,id));
    const known=inReaction?[state.reaction.card]:raw.notice?.site===id?[raw.notice.card]:[];
    const used=keysFrom([...known,...inferred],card=>cardOutcome(id,card,id)).slice(0,actions);
    const attempts=Math.max(raw.attempts?.[id]??0,used.length);
    const complete=position!==cutoff||state.view==='deduce'||(!inReaction&&
      (Boolean(raw.attempts?.koga)||['hypothesis','followup'].includes(state.scene)));
    const savedHand=raw.hands?.[id]??(id==='mio'&&Array.isArray(raw.order)?raw.order.map(i=>legacyCards[i]):[]);
    const hand=keysFrom(savedHand,card=>cardOutcome(id,card,id)&&!used.includes(card)).slice(0,handSize);
    if(!complete){
      hand.push(...drawCards(candidatesFor(id,id).filter(card=>!used.includes(card)&&!hand.includes(card)),
        handSize-hand.length,()=>0));
    }
    state.interviews[id]={node:complete?interviewFlow[id].close:id,hand,used,
      remaining:complete?0:Math.max(inReaction?0:1,actions-attempts),
      exchanges:attempts?0:exchanges,complete};
  }
  // Former builds unlocked visits before the interview ended. Preserve the visit already reached.
  state.visit=site;
  if(state.reaction)state.reaction.node??=site;
  if(['hypothesis','followup'].includes(state.scene))state.returnTo=interviewFlow.mio.close;
  if(state.view==='deduce'&&!requirementsMet(state,finalDeduction.requires))state.view='investigate';
  if(!raw.seen){
    const early=['office','ticketLeft','ticketRight','street'];
    state.seen=early.includes(state.scene)?keysFrom(currentScene(state).lines.slice(0,state.at)
      .map(line=>line.voice==='thought'?'shima':line.voice),id=>Object.hasOwn(characters,id)):['shima','niina','mio'];
  }
  if(raw.held?.includes('timer'))state.flags=['scheduleVerified'];
  state.notice=null;
  return normalizeCheckpoint(state);
}
function readCheckpoint() {
  for(const id of saveIds){
    let saved;
    try{saved=localStorage.getItem(id)}catch{return {state:fresh(),incompatible:false}}
    if(!saved)continue;
    try{
      const raw=JSON.parse(saved);
      const state=id===saveId?normalizeCheckpoint(raw):migrateTrial(raw);
      if(state)return {state,incompatible:false};
    }catch{}
    return {state:fresh(),incompatible:true};
  }
  return {state:fresh(),incompatible:false};
}
