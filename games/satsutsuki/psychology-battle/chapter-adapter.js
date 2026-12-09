'use strict';
const createPsychologyAdapter=({engine,view,dialogue,dialogueContext=()=>({})})=>{
  const battle=engine, snapshotVersion=1;
  const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
  const list=x=>Array.isArray(x)?x:[];
  const count=(v,max=99999)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
  const outcomes=['success','failed','withdrawn'];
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

  function acceptsUpdate(prior,next,allowRetry){
    if(prior&&next.retries<prior.retries)return false;
    const retry=prior&&next.retries>prior.retries;
    if(retry&&(!allowRetry||prior.st.phase!=='ended'||prior.st.result==='success'||
      next.retries!==prior.retries+1||next.st.history.length||next.st.pending))return false;
    if(prior&&!retry){
      const before=prior.st, after=next.st;
      // Ignore a late callback from an older frame; it cannot refill a spent
      // resource or move a confirmed action back into a pending position.
      if(before.seed!==after.seed||before.shuffleSeed!==after.shuffleSeed||
        before.order.join(',')!==after.order.join(',')||before.history.length>after.history.length||
        before.phase==='ended'&&after.phase!=='ended')return false;
      for(let i=0;i<before.history.length;i++){
        if(JSON.stringify(before.history[i])!==JSON.stringify(after.history[i]))return false;
      }
      if(before.pending){
        const event=after.history[before.history.length]??after.pending;
        if(JSON.stringify(before.pending)!==JSON.stringify(event))return false;
      }
    }

    return true;
  }
  const terminal=snapshot=>snapshot?.st.phase==='ended'?{result:snapshot.st.result,retry:snapshot.retries}:null;
  function completed(snapshot,external,q){
    if(!terminal(snapshot)||!external)return null;
    const summary=engine.summary(snapshot.st);
    if(external.scenario!==summary.scenario||external.actor!==summary.actor||external.result!==summary.result)return null;
    return packedResult({...summary,retries:snapshot.retries},q);
  }
  function mount(host,{active,...options}){
    return view().mount(host,{...options,scenario:active.scenario,options:active.options??{},resume:active.snapshot,
      allowRetry:active.allowRetry??true,dialogue:dialogue(dialogueContext(active))});
  }
  return {mount,cleanSnapshot:saveData,cleanResult:packedResult,acceptsUpdate,
    terminal,completed,attemptIndex:snapshot=>snapshot.retries,acceptsBeat:(beat,q)=>beat?.sceneId===q.scenario};
};
if(typeof module!=='undefined')module.exports=createPsychologyAdapter;
