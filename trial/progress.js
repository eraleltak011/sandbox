const saveId='nightlight:mio-trial:2';
const legacySaveId='nightlight:mio-trial:1';
const legacyCards=['floor','sound','tea','spoon','acting','confess'];
const siteIds=Object.keys(investigationData);
const views=['title','read','ticket','investigate','deduce','end'];
const fresh=()=>({
  view:'title',scene:null,at:0,seen:[],held:[],hypotheses:[],hands:{},attempts:{},
  reaction:null,selectedCard:null,combining:false,files:[],answers:{},notice:null,
});

function isScene(id) {return Object.hasOwn(episodeScenes,id)}
function isSite(id) {return Object.hasOwn(investigationData,id)}
function hasFile(id) {return Object.hasOwn(episodeFiles,id)}
function reactionOutcome(reaction) {
  return isSite(reaction?.site)&&Object.hasOwn(investigationData[reaction.site].outcomes,reaction.card)
    ? investigationData[reaction.site].outcomes[reaction.card] : null;
}
function currentScene(state) {
  if(state.scene!=='reaction')return episodeScenes[state.scene];
  const {site}=state.reaction;
  const room=episodeScenes[site];
  return {...room,lines:reactionOutcome(state.reaction).lines,next:'result'};
}
function lastLine(id) {return episodeScenes[id].lines.length-1}
function keysFrom(values,isValid) {
  return Array.isArray(values)?[...new Set(values.filter(isValid))]:[];
}
function validHand(site,hand) {
  const eligible=Object.keys(investigationData[site].outcomes);
  return Array.isArray(hand)&&hand.length===Math.min(eligible.length,3)&&
    new Set(hand).size===hand.length&&hand.every(id=>eligible.includes(id));
}
function normalizeCheckpoint(raw) {
  if(!raw||!views.includes(raw.view))return null;
  const state={...fresh(),...raw};
  if(state.view!=='title'&&(!isScene(state.scene)&&!(state.scene==='reaction'&&state.view==='read'&&reactionOutcome(state.reaction))))return null;
  if(state.view!=='title'&&(!Number.isInteger(state.at)||state.at<0||state.at>=currentScene(state).lines.length))return null;
  if(['investigate','deduce'].includes(state.view)&&!isSite(state.scene))return null;
  state.seen=keysFrom(raw.seen,id=>Object.hasOwn(characters,id));
  state.held=keysFrom(raw.held,hasFile);
  state.hypotheses=keysFrom(raw.hypotheses,id=>Object.hasOwn(hypothesisRecipes,id));
  state.hands=Object.fromEntries(siteIds.filter(site=>validHand(site,raw.hands?.[site])).map(site=>[site,raw.hands[site]]));
  state.attempts=Object.fromEntries(siteIds.filter(site=>Number.isInteger(raw.attempts?.[site])&&raw.attempts[site]>0).map(site=>[site,raw.attempts[site]]));
  if(state.view==='investigate'&&!state.hands[state.scene]){
    state.hands[state.scene]=drawCards(Object.keys(investigationData[state.scene].outcomes));
  }
  if(state.view!=='investigate'||!state.hands[state.scene]?.includes(state.selectedCard))state.selectedCard=null;
  state.files=keysFrom(raw.files,id=>state.held.includes(id)).slice(0,2);
  state.combining=raw.combining===true;
  state.answers=Object.fromEntries(finalDeduction.questions.map(question=>{
    const answer=raw.answers?.[question.id];
    return [question.id,{choice:question.choices.some(([id])=>id===answer?.choice)?answer.choice:null,
      file:state.held.includes(answer?.file)?answer.file:null}];
  }));
  const notice=raw.notice;
  state.notice=reactionOutcome(notice)?{site:notice.site,card:notice.card,files:keysFrom(notice.files,id=>state.held.includes(id))}:null;
  return state;
}
function migrateTrial(raw) {
  if(!raw||typeof raw.view!=='string'||raw.view==='title')return null;
  const state={...fresh(),held:keysFrom(raw.held,id=>Object.hasOwn(mioFiles,id))};
  if(raw.hypothesis===true)state.hypotheses=['recording'];
  const index=/^card([0-5])$/.exec(raw.view)?.[1];
  if(index!==undefined){
    Object.assign(state,{view:'read',scene:'reaction',reaction:{site:'mio',card:legacyCards[Number(index)]},at:raw.at});
  }else if(isScene(raw.view)){
    Object.assign(state,{view:'read',scene:raw.view,at:raw.at});
  }else if(raw.view==='ticket'){
    Object.assign(state,{view:'ticket',scene:'office',at:lastLine('office')});
  }else if(raw.view==='end'&&raw.hypothesis===true){
    Object.assign(state,{view:'read',scene:'ren'});
  }else if(['cards','reward','combine','end'].includes(raw.view)){
    const oldHand=keysFrom(raw.order,index=>Number.isInteger(index)&&legacyCards[index]!==undefined)
      .filter(index=>!investigationData.mio.outcomes[legacyCards[index]].files.some(id=>state.held.includes(id)))
      .slice(0,3).map(index=>legacyCards[index]);
    if(validHand('mio',oldHand))state.hands.mio=oldHand;
    if(state.held.length)state.attempts.mio=state.held.length;
    Object.assign(state,{view:'investigate',scene:'mio',at:lastLine('mio'),combining:raw.view==='combine'});
  }else return null;
  const oldScene=currentScene(state);
  const earlier=['office','ticketLeft','ticketRight','street'];
  const shown=earlier.includes(state.scene)
    ? oldScene.lines.slice(0,state.at).map(line=>line.voice==='thought'?'shima':line.voice)
    : ['shima','niina','mio'];
  state.seen=keysFrom(shown,id=>Object.hasOwn(characters,id));
  return normalizeCheckpoint(state);
}
function readCheckpoint() {
  try{
    const saved=localStorage.getItem(saveId);
    if(saved)return normalizeCheckpoint(JSON.parse(saved));
    return migrateTrial(JSON.parse(localStorage.getItem(legacySaveId)));
  }catch{return null}
}
