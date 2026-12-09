'use strict';
const psychState=(()=>{
  const {cards,states,characters,scenarios}=typeof module==='undefined'?psychData:require('./psych-data');
  const ids=Object.keys(cards), saveKey='satsutsuki:psychology-battle:approach-a:v1';
  const own=(o,k)=>Object.hasOwn(o,k);
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  const validSeed=n=>integer(n,0,4294967295);
  const validOrder=o=>Array.isArray(o)&&o.length===ids.length&&new Set(o).size===ids.length&&o.every(k=>ids.includes(k));
  const pickSeed=()=>Math.floor(Math.random()*4294967296);
  function randomOrder(seed){
    let x=seed>>>0;
    const random=()=>{
      x=(x+0x6d2b79f5)>>>0;
      let t=Math.imul(x^(x>>>15),x|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
    const order=[...ids];
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    return order;
  }
  function safeConfig(scenarioId,raw){
    if(!own(scenarios,scenarioId)||!raw||typeof raw!=='object'||Array.isArray(raw))return {};
    const scenario=scenarios[scenarioId], allowed=scenario.states;
    const out={};
    for(const name of ['initial','failure'])if(allowed.includes(raw[name]))out[name]=raw[name];
    if(integer(raw.life,1,5))out.life=raw.life;
    if(Array.isArray(raw.success)){
      const goals=[...new Set(raw.success.filter(x=>x!=='neutral'&&allowed.includes(x)))];
      if(goals.length)out.success=goals;
    }
    const transitions={};
    for(const from of allowed){
      const row=Object.fromEntries(ids.flatMap(id=>allowed.includes(raw.transitions?.[from]?.[id])?[[id,raw.transitions[from][id]]]:[]));
      if(Object.keys(row).length)transitions[from]=row;
    }
    if(Object.keys(transitions).length)out.transitions=transitions;
    return out;
  }
  function deal(scenarioId,mode='fixed',{seed,order}={}){
    if(!own(scenarios,scenarioId)||!['fixed','random'].includes(mode))return null;
    const s=validSeed(seed)?seed:mode==='random'?pickSeed():null;
    const all=validOrder(order)?[...order]:mode==='random'?randomOrder(s):[...scenarios[scenarioId].fixed];
    return {seed:s,order:all,hand:all.slice(0,3),draw:all.slice(3)};
  }
  function start(scenarioId,mode='fixed',options={}){
    const pile=deal(scenarioId,mode,options);
    if(!pile)return null;
    const scenario=scenarios[scenarioId], config=safeConfig(scenarioId,options.config);
    return {...pile,actor:scenario.actor,scenario:scenarioId,mode,config,psyche:config.initial??scenario.initial,
      used:[],life:config.life??2,failures:0,questionLocked:false,phase:'ready',pending:null,history:[],result:null,reason:null};
  }
  const canAsk=st=>!!st&&st.phase==='ready'&&!st.result&&!st.questionLocked;
  const successAt=st=>st.psyche!=='neutral'&&(st.config.success??scenarios[st.scenario].success).includes(st.psyche);
  function transition(st,from,id){
    if(!st||!own(cards,id))return null;
    return st.config?.transitions?.[from]?.[id]??scenarios[st.scenario]?.transitions[from]?.[id]??null;
  }
  function preview(st,card){
    if(!st||st.phase!=='ready'||!st.hand.includes(card))return null;
    const to=transition(st,st.psyche,card);
    return to?{from:st.psyche,to}:null;
  }
  function play(st,card){
    const change=preview(st,card);
    if(!change)return st;
    const pending={type:'card',card,...change,hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:st.life};
    return {...st,hand:st.hand.filter(x=>x!==card),used:[...st.used,card],phase:'reaction',pending};
  }
  function ask(st){
    if(!canAsk(st))return st;
    const success=successAt(st);
    const life=st.life-Number(!success);
    const reason=success?'truth':life===0?'lives':st.hand.length+st.draw.length===0?'no-cards':null;
    const to=success?st.psyche:st.config.failure??scenarios[st.scenario].failure;
    const pending={type:'question',from:st.psyche,to,success,hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:life,reason};
    return {...st,life,failures:st.failures+Number(!success),questionLocked:!success,phase:'question',pending};
  }
  function settle(st){
    if(!st||!st.pending)return st;
    const p=st.pending, common={...st,psyche:p.to,pending:null,history:[...st.history,p]};
    if(st.phase==='reaction'){
      const hand=st.draw.length?[...st.hand,st.draw[0]]:st.hand;
      return {...common,hand,draw:st.draw.slice(1),phase:'ready',questionLocked:false};
    }
    if(st.phase==='question'){
      const result=p.success?'success':p.reason?'failed':null;
      return {...common,phase:result?'ended':'ready',result,reason:p.reason};
    }
    return st;
  }
  function withdraw(st){
    if(st?.phase!=='ready')return st;
    const entry={type:'withdraw',from:st.psyche,to:st.psyche,hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:st.life,reason:'withdrawal'};
    return {...st,result:'withdrawn',reason:'withdrawal',phase:'ended',history:[...st.history,entry]};
  }
  function clean(raw){
    if(!raw||!own(scenarios,raw.scenario)||!validOrder(raw.order)||!Array.isArray(raw.history)||raw.history.length>12||
       !['ready','reaction','question','ended'].includes(raw.phase)||!['fixed','random'].includes(raw.mode))return null;
    if(raw.seed!==null&&!validSeed(raw.seed)||raw.mode==='random'&&!validSeed(raw.seed))return null;
    let st=start(raw.scenario,raw.mode,{order:raw.order,seed:raw.seed,config:raw.config});
    const apply=(state,event)=>{
      if(!event||typeof event!=='object')return state;
      if(event.type==='card')return play(state,event.card);
      if(event.type==='question')return ask(state);
      if(event.type==='withdraw')return withdraw(state);
      return state;
    };
    for(const event of raw.history){
      const next=apply(st,event);
      if(next===st)return null;
      st=settle(next);
    }
    if(raw.pending){
      const next=apply(st,raw.pending);
      if(next===st)return null;
      st=next;
    }
    if(st.phase!==raw.phase||st.result!==raw.result)return null;
    return st;
  }
  function summary(st){
    if(!st)return null;
    return {scenario:st.scenario,actor:st.actor,result:st.result,reason:st.reason,psyche:st.psyche,
      successPsyche:st.result==='success'?st.psyche:null,life:st.life,failures:st.failures,
      used:[...st.used],history:st.history.map(row=>({...row}))};
  }
  function analyze(started){
    const none={possible:false,minCards:null,route:[]};
    if(!started)return none;
    const ready=settle(started);
    if(ready.result)return ready.result==='success'?{possible:true,minCards:0,route:[]}:none;
    // An intentional failed question is allowed as a route, but least questions wins ties.
    const memo=new Map;
    function search(st){
      const key=[st.psyche,st.life,Number(st.questionLocked),st.hand.join(','),st.draw.join(',')].join('|');
      if(memo.has(key))return memo.get(key);
      let best=null;
      const choose=(route,extra)=>{const candidate={route:route.concat(extra.route),minCards:extra.minCards+Number(route[0]!=='ask')};
        if(!best||candidate.minCards<best.minCards||candidate.minCards===best.minCards&&candidate.route.length<best.route.length)best=candidate;};
      if(canAsk(st)){
        const next=settle(ask(st));
        if(next.result==='success'){const win={route:['ask'],minCards:0};memo.set(key,win);return win;}
        if(!next.result){const suffix=search(next);if(suffix)choose(['ask'],suffix);}
      }
      for(const card of st.hand){const suffix=search(settle(play(st,card)));if(suffix)choose([card],suffix);}
      memo.set(key,best);
      return best;
    }
    const best=search(ready);
    return best?{possible:true,...best}:none;
  }
  const orders=xs=>xs.length?xs.flatMap((x,i)=>orders(xs.filter((_,j)=>j!==i)).map(tail=>[x,...tail])):[[]];
  function balance(scenarioId,{config}={}){
    if(!own(scenarios,scenarioId))return null;
    const shortest={}, routes={};let possible=0,recovered=0,oneMove=0;
    for(const order of orders(ids)){
      const s=start(scenarioId,'fixed',{order,config});
      const a=analyze(s);
      if(a.possible){
        possible++;
        shortest[a.minCards]=(shortest[a.minCards]??0)+1;
        if(a.minCards===1)oneMove++;
        for(const step of a.route.filter(id=>id!=='ask'))routes[step]=(routes[step]??0)+1;
      }
      const first=settle(ask(s));
      if(first.result==='success'||analyze(first).possible)recovered++;
    }
    return {deals:720,possible,shortest,recovered,oneMove,routes};
  }
  return {cards,states,characters,scenarios,ids,saveKey,deal,start,preview,play,ask,settle,withdraw,clean,
    canAsk,transition,safeConfig,summary,analyze,balance};
})();
if(typeof module!=='undefined')module.exports=psychState;
