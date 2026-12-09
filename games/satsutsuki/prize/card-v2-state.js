'use strict';
const prizeV2State=(()=>{
  const original=typeof module==='undefined'?prizeStory:require('./story');
  const base=typeof module==='undefined'?prizeState:require('./state');
  const script=typeof module==='undefined'?prizeV2Script:require('./card-v2-script');
  const content=typeof module==='undefined'?prizeV2IntelContent:require('./card-v2-intel-content');
  const makeIntel=typeof module==='undefined'?createPrizeIntel:require('./card-v2-intel');
  const saveKey='satsutsuki:missing-prize:card-system-v2:v1';
  const cards={...original.cards,
    flatter:['おだてる','相手を不自然なほど褒める。'],
    silence:['黙り込む','何も言わず相手の反応を待つ。'],
  };
  const deckCards=Object.keys(cards);
  const qs=[
    {id:'genSituation',actor:'gen',label:'一等が出る前の会場の様子',ending:'v2Truth_genSituation'},
    {id:'genSetup',actor:'gen',label:'展示台の設営と留め具について',any:['tag','chip'],ending:'genAsk'},
    {id:'wataruWork',actor:'wataru',label:'当日は何を担当していたか',ending:'v2Truth_wataruWork'},
    {id:'wataruCrate',actor:'wataru',label:'黄色い箱について',any:['crate','record'],ending:'wataruAsk',history:'ask:wataru'},
    {id:'suzuWitness',actor:'suzu',label:'会場で何を見たか',ending:'suzuWitness'},
    {id:'suzuPromise',actor:'suzu',label:'箱を運ぶ前に聞いたこと',any:['witness'],ending:'suzuPromise'},
  ];
  const byId=Object.fromEntries(qs.map(x=>[x.id,x]));
  const own=(obj,k)=>Object.hasOwn(obj,k);
  const questionOpen=(st,q)=>!q.any||q.any.some(k=>st.files.includes(k))||own(st.v2.completed,q.id);
  const scenes=content.annotate({...original.scenes,...script.scenes});
  const story={...original,cards,scenes};
  const intel=makeIntel({story,content,questions:qs,questionOpen});
  const empty=()=>({deck:[],draft:[],resting:[],completed:{},active:null,cycles:0});
  const add=(xs,x)=>xs.includes(x)?xs:[...xs,x];
  const normalize=(xs,legal)=>Array.isArray(xs)?[...new Set(xs.filter(k=>legal.includes(k)))]:[];
  function set(st,v2){
    return {...st,v2,hand:v2.deck.filter(k=>!v2.resting.includes(k)),spent:[...v2.resting]};
  }
  const fresh=()=>set({...base.fresh(),investigation:intel.empty()},empty());
  const preparing=st=>!st.opening&&st.v2.deck.length===0;
  const ready=st=>Object.keys(st.v2.completed).length===qs.length&&st.files.length===Object.keys(story.files).length;
  const intro=q=>'v2Intro_'+q;
  const reaction=(q,k)=>'v2React_'+q+'_'+k;
  function continuation(st,q){
    if(q.id==='wataruCrate'&&st.files.includes('record'))return 'wataruAskRecord';
    if(q.id==='suzuPromise'&&st.history.includes('ask:wataru'))return 'suzuPromiseAfterWataru';
    return q.ending;
  }
  function clean(raw, legacyUnread){
    // This deliberately refuses stable-edition saves, including manual imports.
    if(!raw?.v2||!Array.isArray(raw.flags)||!own(story.locations,raw.location))return fresh();
    const saved=raw.v2, v2=empty();
    const deck=normalize(saved.deck,deckCards);
    if(deck.length===3&&raw.flags.includes('caseOpened'))v2.deck=deck;
    if(!v2.deck.length)v2.draft=normalize(saved.draft,deckCards).slice(0,3);
    for(const q of qs)if(v2.deck.includes(saved.completed?.[q.id]))v2.completed[q.id]=saved.completed[q.id];
    const q=own(byId,saved.active?.question)?byId[saved.active.question]:null;
    const card=saved.active?.card;
    if(q&&v2.deck.length&&!own(v2.completed,q.id)&&q.actor===story.locations[raw.location].actor){
      if(card===null||v2.deck.includes(card))v2.active={question:q.id,card};
    }
    const usedCount=Object.keys(v2.completed).length;
    v2.cycles=Math.floor(usedCount/3);
    const resting=normalize(saved.resting,v2.deck);
    const expected=usedCount%3+(v2.active?.card?1:0);
    // A reload cannot refresh unavailable cards or replay a committed action.
    if(resting.length!==expected||(v2.active?.card&&!resting.includes(v2.active.card)))return fresh();
    v2.resting=resting;
    let st=base.clean({...raw,hand:[],spent:[]});
    if(v2.active){
      const question=byId[v2.active.question];
      const allowed=v2.active.card
        ?[reaction(question.id,v2.active.card),continuation(st,question)]
        :[intro(question.id),null];
      const scene=allowed.includes(raw.scene)?raw.scene:allowed[0];
      const line=scene&&Number.isInteger(raw.line)?Math.max(0,Math.min(raw.line,scenes[scene].length-1)):0;
      st={...st,scene,line,practice:null,offerPractice:false,puzzle:null,puzzleDraft:null};
    }else if(!ready({...st,v2})){
      st={...st,puzzle:null,puzzleDraft:null};
      if(st.scene==='deduceReady')st={...st,scene:null,line:0};
    }
    if(st.scene==='cardsBrief'&&Number.isInteger(raw.line))st={...st,line:Math.max(0,Math.min(raw.line,scenes.cardsBrief.length-1))};
    return intel.clean(set(st,v2),raw,legacyUnread);
  }

  const option=(id,label,note='',done=false,disabled=false)=>({id,label,note,done,disabled});
  function actions(st,menu){
    if(st.scene||st.puzzle||st.done)return [];
    const v=st.v2;
    if(preparing(st)){
      if(menu!=='prepare')return [];
      return [...deckCards.map(k=>option('deck:toggle:'+k,...cards[k],v.draft.includes(k),
        v.draft.length===3&&!v.draft.includes(k))),option('deck:start','この3枚で捜査を始める','捜査開始後は変更できません。',false,v.draft.length!==3)];
    }
    if(v.active){
      if(menu!=='interview'||v.active.card)return [];
      return [...v.deck.map(k=>option('play:'+k,...cards[k],false,v.resting.includes(k))),
        option('interview:cancel','質問を選び直す','札は休止しません。')];
    }
    if(menu==='stock')return [];
    if(menu==='interview'&&!st.practice&&!st.offerPractice&&!st.opening){
      const actor=story.locations[st.location].actor;
      return qs.filter(q=>q.actor===actor&&questionOpen(st,q))
        .map(q=>option('ask:'+q.id,q.label,own(v.completed,q.id)?'会話ログで読み返せます。':'',
          own(v.completed,q.id),own(v.completed,q.id)));
    }
    if(menu==='deduce'&&!st.opening&&!st.practice&&!st.offerPractice){
      const count=Object.keys(v.completed).length;
      return [option('deduce:start',st.puzzleDraft?'推理を再開':'推理を始める',
        ready(st)?(st.puzzleDraft?'前の選択を残しています':'集めた事実を整理する'):
          '聞き込み '+count+' / '+qs.length+' 件 ｜ 証拠 '+st.files.length+' / '+Object.keys(story.files).length+' 件',
        false,!ready(st))];
    }
    return base.actions(st,menu);
  }
  function stableReduce(st,id){
    // The stable reducer probes its own menu actions internally; never feed it V2 cards.
    const input={...st,hand:[],spent:[]};
    const next=base.reduce(input,id);
    return next===input?st:set(next,st.v2);
  }
  const begin=(st,scene)=>({...st,scene,line:0});
  function appendBeat(st){
    const {who,text}=scenes[st.scene][st.line];
    return [...st.backlog.slice(-599),{who,text:text.slice(0,1000)}];
  }
  function advanceQuestion(st){
    const v=st.v2, {question,card}=v.active;
    const q=byId[question], last=st.line+1>=scenes[st.scene].length;
    if(!last)return {...st,line:st.line+1,backlog:appendBeat(st)};
    if(st.scene===intro(question))return begin({...st,backlog:appendBeat(st)},null);
    if(st.scene===reaction(question,card))return begin({...st,backlog:appendBeat(st)},continuation(st,q));
    // Shared testimony goes through the shipped story reducer, retaining existing clue grants.
    let next=own(original.scenes,st.scene)?stableReduce(st,'advance'):begin({...st,backlog:appendBeat(st)},null);
    if(q.history)next={...next,history:add(next.history,q.history)};
    const refill=v.resting.length===3;
    next=set(next,{...v,completed:{...v.completed,[question]:card},active:null,
      resting:refill?[]:v.resting,cycles:v.cycles+(refill?1:0)});
    return begin(next,ready(next)?'deduceReady':null);
  }
  function rules(st,id){
    if(typeof id!=='string')return st;
    const v=st.v2;
    if(st.scene){
      if(id!=='advance')return st;
      if(v.active)return advanceQuestion(st);
      if(st.scene==='cardsBrief'){
        const narrated={...st,backlog:appendBeat(st)};
        return st.line+1<scenes.cardsBrief.length?{...narrated,line:st.line+1}:begin(narrated,'cardsPrompt');
      }
      const next=stableReduce(st,id);
      return !ready(next)&&next.scene==='deduceReady'?begin(next,null):next;
    }
    if(preparing(st)){
      if(!actions(st,'prepare').some(x=>x.id===id&&!x.disabled))return st;
      if(id==='deck:start')return set(st,{...v,draft:[],deck:[...v.draft]});
      const card=id.slice('deck:toggle:'.length);
      const draft=v.draft.includes(card)?v.draft.filter(k=>k!==card):[...v.draft,card];
      return set(st,{...v,draft});
    }
    if(id.startsWith('ask:')||id.startsWith('play:')||id==='interview:cancel'){
      if(!actions(st,'interview').some(x=>x.id===id&&!x.disabled))return st;
      if(id==='interview:cancel')return set(st,{...v,active:null});
      if(id.startsWith('ask:')){
        const question=id.slice(4);
        return begin(set(st,{...v,active:{question,card:null}}),intro(question));
      }
      const card=id.slice(5), {question}=v.active, actor=byId[question].actor;
      let flags=st.flags;
      if(actor==='gen'&&['joke','cry'].includes(card))flags=add(flags,'genTrust');
      if(actor==='wataru'&&['soothe','cry','boast'].includes(card))flags=add(flags,'wataruTrust');
      if(actor==='suzu'&&['soothe','joke'].includes(card))flags=add(flags,'suzuTrust');
      if(actor==='wataru'&&card==='boast')flags=add(flags,'wataruHelp');
      return begin(set({...st,flags},{...v,active:{question,card},resting:[...v.resting,card]}),reaction(question,card));
    }
    if(v.active||id==='refill'||id==='deduce:start'&&!ready(st))return st;
    return stableReduce(st,id);
  }
  const reduce=(st,id)=>intel.advance(st,rules(st,id),id);
  return {fresh,clean,reduce,actions,preparing,ready,deckCards,story,questions:qs,briefing:script.briefing,saveKey,
    intel:intel.visible,intelEvents:intel.events,readIntel:intel.mark};
})();
if(typeof module!=='undefined')module.exports=prizeV2State;
