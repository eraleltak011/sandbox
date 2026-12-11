'use strict';
// Builds the dialogue object a psychology-battle episode registers, from plain
// per-interview tables. Keyed by battle (scenario) ID so one person can have
// several interviews. Engine numbers never appear in the script.
//
// interviews[scenarioId] = {
//   intro:[beats], prompt:beat, truth:[beats],
//   refusal:{first:[beats],lives:[beats],'no-cards':[beats]},
//   reactions:{listen:[hostileBeats,neutralBeats,friendlyBeats], ...six cards},
//   resting:{hostile,neutral,friendly,close}, repair:beat, loss:beat, lift:beat,
//   outcomes:{success:[beats],withdrawn:[beats]}, tips:[text],
// }
const createBattleDialogueKit=({revision=1,interviews,thought='thought'})=>{
  const phases=['hostile','neutral','friendly'];
  const own=(table,key)=>table&&Object.hasOwn(table,key)?table[key]:undefined;
  const copy=lines=>(lines??[]).map(line=>({...line}));
  const think=text=>({who:thought,text});
  const lastCard=think('選べる聞き方は、これで使い切った。聞くか、今日は引くか。');
  const pick=(actor,sceneId)=>{
    const row=own(interviews,sceneId);
    if(row)return row;
    return Object.values(interviews).find(x=>x.actor===actor);
  };
  function context(event={}){
    const previous=Array.isArray(event.history)?[...event.history].reverse().find(x=>x.type!=='shuffle'):null;
    const justFailed=previous?previous.type==='question'&&previous.success===false:!!event.justFailed;
    const after=Number.isFinite(event.trustAfter)?event.trustAfter:Number.isFinite(event.trust)?event.trust:0;
    const before=Number.isFinite(event.trustBefore)?event.trustBefore:after;
    return {...event,justFailed,before,after,delta:after-before,left:event.actionsAfter??event.actionsLeft};
  }
  function response(actor,card,event){
    const c=context(event), def=pick(actor,c.sceneId);
    const phase=phases.includes(c.from)?c.from:'neutral';
    const body=own(def?.reactions,card)?.[phases.indexOf(phase)]??[];
    const patch=c.justFailed&&['listen','wait','rely'].includes(card)?def?.repair:null;
    const depth=c.delta<0?def?.loss:c.delta>=2?def?.lift:null;
    return {
      lines:copy([...(patch?[patch]:[]),...body,...(depth?[depth]:[]),...(c.left===0?[lastCard]:[])]),
      id:[phase,c.to??'?',patch?'repair':'',depth?(c.delta<0?'loss':'lift'):'',c.left===0?'last':''].join('-'),
    };
  }
  function question(actor,event={}){
    const def=pick(actor,event.sceneId);
    if(!def?.prompt)return [];
    const reason=event.reason==='no-cards'?'no-cards':event.reason==='lives'||event.lifeAfter===0||event.lives===0?'lives':'first';
    return copy([def.prompt,...(event.success?def.truth:(own(def.refusal,reason)??def.refusal?.first??[]))]);
  }
  const count=value=>Array.isArray(value)?value.reduce((n,x)=>n+count(x),0):value?.who?1:value&&typeof value==='object'?Object.values(value).reduce((n,x)=>n+count(x),0):0;
  return {
    revision,
    stats:Object.freeze({beats:count(Object.values(interviews))}),
    variant:(actor,card,event={})=>response(actor,card,event).id,
    reaction:(actor,card,event={})=>response(actor,card,event).lines,
    question,
    intro:(actor,sceneId)=>copy(pick(actor,sceneId)?.intro),
    truth:(actor,sceneId)=>copy(pick(actor,sceneId)?.truth),
    idle:(actor,state,event={})=>{
      const rows=pick(actor,event.sceneId)?.resting;
      return {...((event.canSucceed===true?rows?.close:rows?.[state])??rows?.neutral??think('次の聞き方を考えた。'))};
    },
    ending:(actor,result,event={})=>copy(own(pick(actor,event.sceneId)?.outcomes,result)),
    guidance:(actor,step=0,event={})=>{
      const tips=pick(actor,event.sceneId)?.tips??[];
      return tips[Math.min(tips.length-1,Math.max(0,step|0))]??'';
    },
    archive:()=>[],
  };
};
if(typeof module!=='undefined')module.exports=createBattleDialogueKit;
