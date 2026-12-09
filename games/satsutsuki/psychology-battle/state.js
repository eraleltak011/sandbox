'use strict';
const psychState=(()=>{
  const cards={
    listen:{label:'聞く',icon:'◌',description:'相手の言葉を遮らず聞く。',effect:{closeness:1,heat:0}},
    wait:{label:'待つ',icon:'☾',description:'口を挟まず、落ち着くまで待つ。',effect:{closeness:0,heat:-1}},
    press:{label:'詰める',icon:'◇',description:'聞きたいことを正面から問いかける。',effect:{closeness:2,heat:1}},
    soothe:{label:'あやす',icon:'✿',description:'なだめるように言い聞かせる。',effect:{closeness:1,heat:-2}},
    joke:{label:'ボケる',icon:'◜',description:'思いがけない一言で空気を変える。',effect:{closeness:-1,heat:0,resetHeat:true}},
    boast:{label:'自慢する',icon:'✦',description:'自分の腕や経験を大げさに語る。',effect:{closeness:1,heat:2}},
  };
  const ids=Object.keys(cards);
  const characters={
    niina:{name:'ニイナ',initial:{closeness:1,heat:2},goals:[
      {closenessMin:1,heatMin:0,heatMax:1},{closenessMin:2,heatMin:0,heatMax:1}],
      fixed:['wait','press','soothe','listen','joke','boast'],effects:{}},
    gen:{name:'小野源吉',initial:{closeness:1,heat:3},goals:[
      {closenessMin:2,heatMin:0,heatMax:2},{closenessMin:3,heatMin:0,heatMax:1}],
      fixed:['press','joke','boast','listen','soothe','wait'],
      effects:{soothe:{closeness:-1,heat:-2},joke:{closeness:1,heat:0,resetHeat:true}}},
    suzu:{name:'三浦すず',initial:{closeness:1,heat:1},goals:[
      {closenessMin:2,heatMin:1,heatMax:3},{closenessMin:3,heatMin:2,heatMax:3}],
      fixed:['soothe','wait','boast','listen','joke','press'],
      effects:{press:{closeness:-1,heat:1},soothe:{closeness:-2,heat:2},joke:{closeness:1,heat:-1},boast:{closeness:2,heat:1}}},
  };
  const saveKey='satsutsuki:psychology-battle:beta:v1';
  const clamp=(x,min=0,max=4)=>Math.max(min,Math.min(max,x));
  const own=(o,k)=>Object.hasOwn(o,k);
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  const validOrder=o=>Array.isArray(o)&&o.length===ids.length&&new Set(o).size===ids.length&&o.every(k=>ids.includes(k));
  const freshSeed=()=>Math.floor(Math.random()*4294967296);
  function randomOrder(seed){
    let x=seed>>>0;
    const random=()=>{
      x=(x+0x6d2b79f5)>>>0;
      let t=Math.imul(x^(x>>>15),x|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
    const o=[...ids];
    for(let i=o.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [o[i],o[j]]=[o[j],o[i]];
    }
    return o;
  }
  function safeConfig(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
    const config={};
    if(integer(raw.initial?.closeness,0,4)&&integer(raw.initial?.heat,0,4))config.initial={closeness:raw.initial.closeness,heat:raw.initial.heat};
    if(integer(raw.handSize,1,6))config.handSize=raw.handSize;
    if(Array.isArray(raw.goals)&&raw.goals.length===2&&raw.goals.every(g=>g&&integer(g.closenessMin,0,4)&&integer(g.heatMin,0,4)&&integer(g.heatMax,g.heatMin,4))){
      config.goals=raw.goals.map(g=>({closenessMin:g.closenessMin,heatMin:g.heatMin,heatMax:g.heatMax}));
    }
    for(const key of ['baseEffects','effects']){
      const effects={};
      for(const id of ids){
        const x=raw[key]?.[id];
        if(x&&integer(x.closeness,-4,4)&&integer(x.heat,-4,4)){
          effects[id]={closeness:x.closeness,heat:x.heat,...(x.resetHeat===true?{resetHeat:true}:{})};
        }
      }
      if(Object.keys(effects).length)config[key]=effects;
    }
    return config;
  }
  function deal(actor,mode,{seed,order,config}={}){
    if(!own(characters,actor)||!['fixed','random'].includes(mode))return null;
    const options=safeConfig(config);
    const rngSeed=integer(seed,0,4294967295)?seed:mode==='random'?freshSeed():null;
    const all=validOrder(order)?[...order]:mode==='random'?randomOrder(rngSeed):[...characters[actor].fixed];
    const split=options.handSize??3;
    return {order:all, hand:all.slice(0,split),draw:all.slice(split),seed:rngSeed};
  }
  function start(actor,mode='fixed',options={}){
    const pile=deal(actor,mode,options);
    if(!pile)return null;
    const config=safeConfig(options.config);
    return {...pile,actor,mode,config,used:[],position:{...(config.initial??characters[actor].initial)},stage:0,
      phase:'ready',pending:null,history:[],result:null};
  }
  function effect(actorOrState,card){
    const actor=typeof actorOrState==='string'?actorOrState:actorOrState?.actor;
    const config=typeof actorOrState==='string'?{}:actorOrState?.config??{};
    if(!own(cards,card)||!own(characters,actor))return null;
    return config.effects?.[card]??characters[actor].effects[card]??config.baseEffects?.[card]??cards[card].effect;
  }
  const goal=(st)=> (st.config?.goals??characters[st.actor].goals)[st.stage]??null;
  const checkGoal=(g,p)=>!!g&&p.closeness>=g.closenessMin&&p.heat>=g.heatMin&&p.heat<=g.heatMax;
  function preview(st,card){
    if(!st||st.phase!=='ready'||st.result||!st.hand.includes(card))return null;
    const delta=effect(st,card);
    if(!delta)return null;
    const rawHeat=delta.resetHeat?0:st.position.heat+delta.heat;
    const position={closeness:clamp(st.position.closeness+delta.closeness),heat:clamp(rawHeat)};
    const overheat=rawHeat>4;
    return {position,rawHeat,overheat,willGain:!overheat&&checkGoal(goal(st),position)};
  }
  function play(st,card){
    const prediction=preview(st,card);
    if(!prediction)return st;
    return {...st,hand:st.hand.filter(x=>x!==card),used:[...st.used,card],pending:{card,prediction},phase:'reaction'};
  }
  function settle(st){
    if(!st)return st;
    if(st.phase==='truth')return {...st,phase:st.result?'ended':'ready',pending:null};
    if(st.phase!=='reaction')return st;
    const {card,prediction:p}=st.pending;
    const gained=p.willGain;
    const stage=st.stage+(gained?1:0);
    let result=p.overheat?'cutoff':stage===2?'success':null;
    const willDraw=!result&&st.draw.length>0;
    const hand=willDraw?[...st.hand,st.draw[0]]:st.hand;
    const draw=willDraw?st.draw.slice(1):st.draw;
    if(!result&&!hand.length)result='exhausted';
    const entry={card,from:st.position,to:p.position,stage,gained,overheat:p.overheat,result};
    return {...st,position:p.position,stage,hand,draw,
      phase:gained?'truth':result?'ended':'ready',pending:gained?{card,prediction:p,gainedStage:stage,result}:null,
      history:[...st.history,entry],result};
  }
  function withdraw(st){
    return st?.phase==='ready'?{...st,result:'withdrawn',phase:'ended'}:st;
  }
  function clean(raw){
    if(!raw||!validOrder(raw.order)||!Array.isArray(raw.used)||raw.used.length>ids.length||
       !['ready','reaction','truth','ended'].includes(raw.phase)||!own(characters,raw.actor)||!['fixed','random'].includes(raw.mode))return null;
    if(raw.mode==='random'&&!integer(raw.seed,0,4294967295))return null;
    if(raw.seed!==null&&!integer(raw.seed,0,4294967295))return null;
    let st=start(raw.actor,raw.mode,{seed:raw.seed,order:raw.order,config:raw.config});
    if(!st)return null;
    for(const [i,id] of raw.used.entries()){
      const played=play(st,id);
      if(played===st)return null;
      const last=i===raw.used.length-1;
      if(last&&raw.phase==='reaction'){st=played;break;}
      st=settle(played);
      if(st.phase==='truth'&&!(last&&raw.phase==='truth'))st=settle(st);
    }
    if(raw.result==='withdrawn'&&st.phase==='ready')st=withdraw(st);
    if(st.phase!==raw.phase||st.result!==raw.result)return null;
    return st;
  }
  return {cards,characters,ids,saveKey,deal,start,preview,play,settle,withdraw,clean,effect,goal,checkGoal,safeConfig};
})();
if(typeof module!=='undefined')module.exports=psychState;
