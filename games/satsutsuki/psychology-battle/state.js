'use strict';
const psychState=(()=>{
  const {cards,states,characters,scenarios,defaults}=typeof module==='undefined'?psychData:require('./psych-data');
  const ids=Object.keys(cards), stateIds=Object.keys(states);
  const version=2, rulesVersion=1, legacyVersion=1, saveKey='satsutsuki:psychology-battle:approach-b:v1';
  const ruleScalars=['initial','initialTrust','maxTrust','threshold','actions','life','shuffles','shuffleAfter'];
  const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
  const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  const validSeed=n=>integer(n,0,4294967295);
  const validOrder=o=>Array.isArray(o)&&o.length===ids.length&&new Set(o).size===ids.length&&o.every(k=>ids.includes(k));
  const pickSeed=()=>Math.floor(Math.random()*4294967296);
  const clamp=(value,max)=>Math.min(max,Math.max(0,value));
  const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const validState=x=>stateIds.includes(x);
  function seeded(seed){
    let x=seed>>>0;
    return ()=>{
      x=(x+0x6d2b79f5)>>>0;
      let t=Math.imul(x^(x>>>15),x|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function randomOrder(seed){
    const random=seeded(seed);
    const order=[...ids];
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    return order;
  }
  function safeConfig(scenarioId,raw){
    if(!own(scenarios,scenarioId)||!isObject(raw))return {};
    const config={};
    const ranges={initialTrust:[0,12],maxTrust:[1,12],threshold:[0,12],actions:[3,6],life:[1,5],shuffles:[0,3],shuffleAfter:[0,6]};
    for(const [k,range] of Object.entries(ranges))if(integer(raw[k],...range))config[k]=raw[k];
    if(validState(raw.initial))config.initial=raw.initial;
    if(isObject(raw.modifiers)){
      const modifiers={};
      for(const from of stateIds){
        const n=raw.modifiers[from];
        if(n===null||integer(n,-12,12))modifiers[from]=n;
      }
      if(Object.keys(modifiers).length)config.modifiers=modifiers;
    }
    if(isObject(raw.failure)){
      const failure={};
      if(raw.failure.to===null||validState(raw.failure.to))failure.to=raw.failure.to;
      if(integer(raw.failure.delta,-12,12))failure.delta=raw.failure.delta;
      if(Object.keys(failure).length)config.failure=failure;
    }
    const transitions={};
    for(const from of stateIds){
      const row={};
      for(const id of ids){
        const t=raw.transitions?.[from]?.[id];
        if(!isObject(t))continue;
        const cell={};
        if(validState(t.to))cell.to=t.to;
        if(integer(t.delta,-12,12))cell.delta=t.delta;
        if(Object.keys(cell).length)row[id]=cell;
      }
      if(Object.keys(row).length)transitions[from]=row;
    }
    if(Object.keys(transitions).length)config.transitions=transitions;
    return config;
  }
  function rulesFor(scenarioId,raw){
    if(!own(scenarios,scenarioId))return null;
    const s=scenarios[scenarioId], c=safeConfig(scenarioId,raw);
    const scalar={};
    for(const key of ruleScalars)scalar[key]=c[key]??s[key];
    scalar.initialTrust=clamp(scalar.initialTrust,scalar.maxTrust);
    return {...scalar,fixed:[...s.fixed],modifiers:{...s.modifiers,...c.modifiers},failure:{...s.failure,...c.failure},
      transitions:Object.fromEntries(stateIds.map(from=>[from,Object.fromEntries(ids.map(id=>[
        id,{...s.transitions[from][id],...c.transitions?.[from]?.[id]},
      ]))]))};
  }
  // Unlike a developer override, a persisted snapshot must be complete. An
  // unknown or missing cell cannot silently fall back to today's scenario rules.
  function capturedRules(scenarioId,raw){
    if(!isObject(raw)||!validOrder(raw.fixed))return null;
    const r=safeConfig(scenarioId,raw);
    if(ruleScalars.some(k=>!own(r,k))||r.initialTrust>r.maxTrust||
       !r.modifiers||stateIds.some(k=>!own(r.modifiers,k))||
       !r.failure||!own(r.failure,'to')||!own(r.failure,'delta')||
       stateIds.some(from=>ids.some(id=>{
         const cell=r.transitions?.[from]?.[id];
         return !cell||!own(cell,'to')||!own(cell,'delta');
       })))return null;
    return {...r,fixed:[...raw.fixed]};
  }
  function freezeRules(snapshot){
    for(const row of Object.values(snapshot.transitions)){
      for(const cell of Object.values(row))Object.freeze(cell);
      Object.freeze(row);
    }
    for(const field of ['fixed','modifiers','failure','transitions'])Object.freeze(snapshot[field]);
    return Object.freeze(snapshot);
  }
  function deal(scenarioId,mode='fixed',{seed,order,shuffleSeed}={}){
    if(!own(scenarios,scenarioId)||!['fixed','random'].includes(mode))return null;
    const s=validSeed(seed)?seed:mode==='random'?pickSeed():null;
    const all=validOrder(order)?[...order]:mode==='random'?randomOrder(s):[...scenarios[scenarioId].fixed];
    return {seed:s,shuffleSeed:validSeed(shuffleSeed)?shuffleSeed:s===null?pickSeed():(s^0x621bf913)>>>0,
      order:all,hand:all.slice(0,3),draw:all.slice(3)};
  }
  function start(scenarioId,mode='fixed',options={}){
    if(!own(scenarios,scenarioId))return null;
    const scenario=scenarios[scenarioId], config=safeConfig(scenarioId,options.config);
    const supplied=options.rules!==undefined||options.rulesVersion!==undefined;
    if(supplied&&options.rulesVersion!==rulesVersion)return null;
    const snapshot=supplied?capturedRules(scenarioId,options.rules):rulesFor(scenarioId,config);
    if(!snapshot)return null;
    const rules=freezeRules(snapshot);
    const pile=deal(scenarioId,mode,{...options,order:validOrder(options.order)?options.order:mode==='fixed'?rules.fixed:undefined});
    if(!pile)return null;
    return {...pile,version,rulesVersion,actor:scenario.actor,scenario:scenarioId,mode,config,rules,psyche:rules.initial,trust:rules.initialTrust,
      used:[],actionsLeft:rules.actions,shufflesLeft:rules.shuffles,life:rules.life,failures:0,questionLocked:false,
      phase:'ready',pending:null,history:[],result:null,reason:null};
  }
  const ready=st=>!!st&&st.phase==='ready'&&!st.result;
  const canPlay=(st,card)=>ready(st)&&st.actionsLeft>0&&(card===undefined?st.hand.length>0:st.hand.includes(card));
  const canAsk=st=>ready(st)&&st.life>0&&!st.questionLocked;
  const canSucceed=st=>{
    if(!st)return false;
    const mod=st.rules.modifiers[st.psyche];
    return mod!==null&&st.trust>=Math.max(0,st.rules.threshold+mod);
  };
  const transition=(st,from,id)=>st?.rules?.transitions?.[from]?.[id]??null;
  function effect(st,to,delta){
    const trustAfter=clamp(st.trust+delta,st.rules.maxTrust);
    return {from:st.psyche,to,delta,trustBefore:st.trust,trustAfter,trustDelta:trustAfter-st.trust};
  }
  function preview(st,card){
    if(!canPlay(st,card))return null;
    const cell=transition(st,st.psyche,card);
    return cell?effect(st,cell.to,cell.delta):null;
  }
  function play(st,card){
    const change=preview(st,card);
    if(!change)return st;
    const actionsLeft=st.actionsLeft-1;
    const pending={type:'card',card,...change,hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:st.life,
      actionsBefore:st.actionsLeft,actionsAfter:actionsLeft};
    return {...st,actionsLeft,hand:st.hand.filter(x=>x!==card),used:[...st.used,card],phase:'reaction',pending};
  }
  function ask(st){
    if(!canAsk(st))return st;
    const success=canSucceed(st);
    const life=st.life-Number(!success);
    const reason=success?'truth':life===0?'lives':!canPlay(st)?'no-cards':null;
    const change=success?effect(st,st.psyche,0):effect(st,st.rules.failure.to??st.psyche,st.rules.failure.delta);
    const pending={type:'question',...change,success,hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:life,reason,
      actionsBefore:st.actionsLeft,actionsAfter:st.actionsLeft};
    return {...st,life,failures:st.failures+Number(!success),questionLocked:!success,phase:'question',pending};
  }
  function settle(st){
    if(!st||!st.pending)return st;
    const p=st.pending, common={...st,psyche:p.to,trust:p.trustAfter,pending:null,history:[...st.history,p]};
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
  const canShuffle=st=>ready(st)&&st.shufflesLeft>0&&st.actionsLeft>0&&st.draw.length>0&&st.used.length>=st.rules.shuffleAfter;
  function chooseIndices(n,k,offset=0){
    if(!k)return [[]];
    const out=[];
    for(let i=offset;i<=n-k;i++)for(const tail of chooseIndices(n,k-1,i+1))out.push([i,...tail]);
    return out;
  }
  function shuffleOutcomes(st){
    if(!canShuffle(st))return [];
    const need=Math.min(st.hand.length,Math.max(0,3-st.draw.length));
    const subsets=chooseIndices(st.hand.length,need);
    return subsets.map(indices=>{
      const hand=[...st.draw,...st.hand.filter((_,i)=>indices.includes(i))];
      const draw=st.hand.filter((_,i)=>!indices.includes(i));
      const shufflesLeft=st.shufflesLeft-1;
      const entry={type:'shuffle',...effect(st,st.psyche,0),
        hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:st.life,actionsBefore:st.actionsLeft,actionsAfter:st.actionsLeft,
        shufflesBefore:st.shufflesLeft,shufflesAfter:shufflesLeft,handBefore:[...st.hand],handAfter:[...hand],
        drawBefore:[...st.draw],drawAfter:[...draw]};
      return {state:{...st,hand,draw,shufflesLeft,history:[...st.history,entry]},probability:1/subsets.length};
    });
  }
  function shuffle(st){
    const possibilities=shuffleOutcomes(st);
    if(!possibilities.length)return st;
    // Seed and canonical event stream let reload replay the same hand without consuming randomness.
    const n=st.rules.shuffles-st.shufflesLeft;
    const u=seeded((st.shuffleSeed^Math.imul(n+1,0x9e3779b9))>>>0)();
    return possibilities[Math.floor(u*possibilities.length)].state;
  }
  function withdraw(st){
    if(!ready(st))return st;
    const entry={type:'withdraw',...effect(st,st.psyche,0),hadFailure:st.failures>0,lifeBefore:st.life,lifeAfter:st.life,
      actionsBefore:st.actionsLeft,actionsAfter:st.actionsLeft,reason:'withdrawal'};
    return {...st,result:'withdrawn',reason:'withdrawal',phase:'ended',history:[...st.history,entry]};
  }
  function clean(raw){
    if(!raw||!((raw.version===version&&raw.rulesVersion===rulesVersion)||
      (raw.version===legacyVersion&&raw.rulesVersion===undefined))||!own(scenarios,raw.scenario)||!validOrder(raw.order)||
       !Array.isArray(raw.history)||raw.history.length>18||
       !['ready','reaction','question','ended'].includes(raw.phase)||!['fixed','random'].includes(raw.mode))return null;
    if(!validSeed(raw.shuffleSeed)||(raw.seed!==null&&!validSeed(raw.seed))||(raw.mode==='random'&&!validSeed(raw.seed)))return null;
    // Legacy B persisted these same rules under version 1 without an explicit
    // rulesVersion. Their complete snapshot is safe to migrate without using
    // mutable defaults. Older non-B or malformed battles fail closed.
    let st=start(raw.scenario,raw.mode,{order:raw.order,seed:raw.seed,shuffleSeed:raw.shuffleSeed,
      config:raw.config,rules:raw.rules,rulesVersion});
    if(!st)return null;
    const apply=(current,event)=>{
      if(!event||typeof event!=='object')return current;
      if(event.type==='card')return play(current,event.card);
      if(event.type==='question')return ask(current);
      if(event.type==='shuffle')return shuffle(current);
      if(event.type==='withdraw')return withdraw(current);
      return current;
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
    return st.phase===raw.phase&&st.result===raw.result?st:null;
  }
  const cloneEntry=row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,Array.isArray(v)?[...v]:v]));
  function summary(st){
    if(!st)return null;
    const history=st.history.map(cloneEntry);
    return {scenario:st.scenario,actor:st.actor,result:st.result,reason:st.reason,psyche:st.psyche,trust:st.trust,
      successPsyche:st.result==='success'?st.psyche:null,successTrust:st.result==='success'?st.trust:null,
      life:st.life,failures:st.failures,actionsLeft:st.actionsLeft,shufflesLeft:st.shufflesLeft,used:[...st.used],
      history,shuffleHistory:history.filter(r=>r.type==='shuffle')};
  }
  function analyze(started,{allShuffles=false,allowed=ids}={}){
    const none={possible:false,minCards:null,route:[]};
    if(!started)return none;
    const startState=settle(started);
    if(startState.result)return startState.result==='success'?{possible:true,minCards:0,route:[]}:none;
    const allowedCards=new Set(allowed),memo=new Map;
    function search(st){
      const key=[st.psyche,st.trust,st.life,st.actionsLeft,st.shufflesLeft,Number(st.questionLocked),st.hand.join(','),st.draw.join(',')].join('|');
      if(memo.has(key))return memo.get(key);
      if(canAsk(st)&&canSucceed(st)){
        const win={route:['ask'],minCards:0};memo.set(key,win);return win;
      }
      let best=null;
      const choose=(action,next,cost)=>{
        const extra=search(next);if(!extra)return;
        const candidate={route:[action,...extra.route],minCards:extra.minCards+cost};
        if(!best||candidate.minCards<best.minCards||candidate.minCards===best.minCards&&candidate.route.length<best.route.length)best=candidate;
      };
      if(canAsk(st)&&(st.rules.failure.to!==null||st.rules.failure.delta!==0)){
        const next=settle(ask(st));if(!next.result)choose('ask',next,0);
      }
      if(canPlay(st))for(const id of st.hand)if(allowedCards.has(id))choose(id,settle(play(st,id)),1);
      if(canShuffle(st)){
        if(allShuffles)for(const x of shuffleOutcomes(st))choose('shuffle',x.state,0);
        else choose('shuffle',shuffle(st),0);
      }
      memo.set(key,best);return best;
    }
    const best=search(startState);
    return best?{possible:true,...best}:none;
  }
  const orders=xs=>xs.length?xs.flatMap((x,i)=>orders(xs.filter((_,j)=>j!==i)).map(tail=>[x,...tail])):[[]];
  function balance(scenarioId,{config}={}){
    if(!own(scenarios,scenarioId))return null;
    const shortest={},routes={};let possible=0,recovered=0,oneMove=0;
    for(const order of orders(ids)){
      const st=start(scenarioId,'fixed',{order,config,shuffleSeed:0});
      const result=analyze(st,{allShuffles:true});
      if(result.possible){
        possible++;
        shortest[result.minCards]=(shortest[result.minCards]??0)+1;
        if(result.minCards===1)oneMove++;
        for(const id of result.route)if(ids.includes(id))routes[id]=(routes[id]??0)+1;
      }
      if(analyze(settle(ask(st)),{allShuffles:true}).possible)recovered++;
    }
    return {deals:720,possible,shortest,recovered,oneMove,routes};
  }
  return {cards,states,characters,scenarios,defaults,ids,stateIds,saveKey,version,rulesVersion,deal,start,preview,play,ask,settle,
    withdraw,clean,canPlay,canAsk,canSucceed,canShuffle,shuffle,shuffleOutcomes,transition,rulesFor,safeConfig,summary,analyze,balance,validOrder,validSeed};
})();
if(typeof module!=='undefined')module.exports=psychState;
