'use strict';

// Exhaustive deck enumeration and information-set Bellman solver for B.
// Real transitions come from state.js. The stochastic solver never inspects
// a future random seed or actual hidden draw order when selecting an action.
const E = require('./state');
const orders = xs => xs.length ? xs.flatMap((x, i) =>
  orders(xs.filter((_,j) => j !== i)).map(tail => [x,...tail])) : [[]];
const decks = orders(E.ids);
const data = require('./psych-data');
const safe = ['listen','wait','rely'];
const stateKey = s => [
  s.psyche,s.trust,s.actionsLeft,s.life,Number(s.questionLocked),s.shufflesLeft,
  s.used.length,s.used.slice().sort().join(','),s.hand.join(','),s.draw.join(',')
].join('|');
function solver({mode='hidden',shuffle=true,allowed=E.ids,priority=null}={}){
  const memo = new Map();
  const accepts = new Set(allowed);
  function search(s, knownDraw=false) {
    if(s.result!==null)return {p:Number(s.result==='success'),min:s.result==='success'?0:Infinity, weighted:0};
    const canonical = knownDraw || mode==='oracle' ? s : {...s,draw:[...s.draw].sort()};
    const key = Number(knownDraw)+'|'+stateKey(canonical);
    if(memo.has(key))return memo.get(key);
    const impossible = {p:0,min:Infinity,weighted:0};
    let best=impossible;
    let shortest = Infinity;
    const choose=(p,weighted,min,first)=>{
      if(!p)return;
      shortest=Math.min(shortest,min);
      if(p>best.p+1e-12 || (Math.abs(p-best.p)<1e-12 && weighted<best.weighted-1e-12)) {
        best={p,weighted,min,first};
      }else if(Math.abs(p-best.p)<1e-12 && Math.abs(weighted-best.weighted)<1e-12 && min<best.min) {
        best={...best,min,first};
      }
    };
    const evaluate=(step,outcomes,cost)=>{
      let p=0,weighted=0,min=Infinity;
      for(const {state,probability,known} of outcomes){
        const n=search(state,known);
        p+=probability*n.p;
        weighted+=probability*(n.weighted+cost*n.p);
        min=Math.min(min,cost+n.min);
      }
      choose(p,weighted,min,step);
    };
    const failureCanChangePosition = s.rules.failure.to !== null || s.rules.failure.delta !== 0;
    if(E.canAsk(s) && (E.canSucceed(s) || (!priority && failureCanChangePosition))) {
      evaluate('ask',[{state:E.settle(E.ask(s)),probability:1,known:knownDraw}],0);
      if(best.p===1 && best.min===0){memo.set(key,best);return best;}
    }
    const choices = priority ? priority.filter(c=>s.hand.includes(c) && accepts.has(c)).slice(0,1)
      : s.hand.filter(c=>accepts.has(c));
    for(const card of choices){
      if(!E.canPlay(s,card))continue;
      const branches = mode==='hidden' && !knownDraw && s.draw.length
        ? s.draw.map(x=>({...s,draw:[x,...s.draw.filter(y=>y!==x)]})) : [s];
      evaluate(card,branches.map(b=>({state:E.settle(E.play(b,card)),probability:1/branches.length,known:knownDraw})),1);
    }
    if(shuffle && E.canShuffle(s) && (!priority || choices.length===0)){
      const possibilities = mode==='hidden' && !knownDraw ? orders(s.draw) : [s.draw];
      evaluate('shuffle',possibilities.flatMap(draw =>
        E.shuffleOutcomes({...s,draw}).map(o=>({...o,known:true,probability:o.probability/possibilities.length}))),0);
    }
    memo.set(key,{...best,min:shortest});
    return memo.get(key);
  }
  return search;
}
const normalize=x=>Math.round(x*1e10)/1e10;
function evaluate(id,config={},options={}){
  const run=solver(options), shortest={};
  let total=0,possible=0,guaranteed=0;
  for(const order of decks){
    let s=E.start(id,'fixed',{order,config});
    if(options.firstMiss){
      const pending=E.ask(s);
      if(!pending.pending || pending.pending.success)throw Error('First-miss configuration does not actually fail');
      s=E.settle(pending);
    }
    const r=run(s);
    if(r.p>1e-10){possible++;shortest[r.min]=(shortest[r.min]??0)+1;}
    if(r.p>1-1e-10)guaranteed++;
    total+=r.p;
  }
  return {deals:decks.length,possible,guaranteed,win:normalize(total/decks.length),shortest};
}
function runFull({allPriorities=false, episodeId}={}) {
 const episodes=episodeId?[data.episodes[episodeId]].filter(Boolean):Object.values(data.episodes);
 const scenarios=episodes.flatMap(ep=>[
   ...new Set([...(ep.lab.series?.ids??[]),...Object.keys(ep.scenarios).filter(id=>!ep.scenarios[id].practice)])
 ]);
 const practice=episodes.flatMap(ep=>Object.keys(ep.scenarios).filter(id=>ep.scenarios[id].practice));
 const report={};
 for(const id of scenarios){
   const oracle=options=>evaluate(id,{}, {mode:'oracle',...options});
   const hidden= (config,options)=>evaluate(id,config,{mode:'hidden',...options});
   const table={
     fullDeck:oracle({}), hiddenDeck:hidden({}),
     noShuffle:hidden({}, {shuffle:false}),
     recovery:hidden({}, {firstMiss:true}),
     byAction:{}, byTrust:{}, byThreshold:{}, without:{},
     safeOnly:hidden({}, {allowed:safe}), fixed:{}
   };
   for(const a of [3,4,5])table.byAction[a]=a===4?table.hiddenDeck:hidden({actions:a});
   for(const t of [0,1])table.byTrust[t]=t===0?table.hiddenDeck:hidden({initialTrust:t});
   for(const t of [3,4,5])table.byThreshold[t]=t===4?table.hiddenDeck:hidden({threshold:t});
   for(const card of E.ids)table.without[card]=hidden({}, {allowed:E.ids.filter(id=>id!==card)});
   for(const priority of [
     ['listen','wait','rely','joke','boast','press'],
     ['joke','press','boast','listen','wait','rely'],
     ['rely','boast','listen','wait','joke','press']
   ])table.fixed[priority.join(' ')]=hidden({}, {priority,shuffle:false});
   if(allPriorities){
     let best=-1, strategies=0, bestPriority=null;
     for(const priority of decks){
       const score=hidden({}, {priority,shuffle:false}).win;
       if(score>best){best=score;strategies=1;bestPriority=priority;}
       else if(score===best)strategies++;
     }
     table.topPriority={win:best,strategies,example:bestPriority};
   }
   table.fixedOrder=E.start(id).order;
   table.fixedRoute=E.analyze(E.start(id)).route;
   report[id]=table;
 }
 for(const id of practice)report[id]={hiddenDeck:evaluate(id),fullDeck:evaluate(id,{}, {mode:'oracle'})};
 return report;
}
if(require.main===module){
  require('../episodes/01-prize/register-node.cjs');
  console.log(JSON.stringify(runFull({allPriorities:process.argv.includes('--all-priorities')}),null,2));
}
module.exports={evaluate,solver,runFull};
