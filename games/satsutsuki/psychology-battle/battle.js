'use strict';
(()=>{
  const E=psychState;
  const scriptRoot=new URL('./',document.currentScript?.src||location.href);
  function createBattle({app,home,status,landing=null,shadow=null,scenario=null,options={},resume=null,
    onSave,onFinish,onBeat,allowRetry=true,attemptUI,dispatch,assetRoot=scriptRoot,instantText:readInstant,
    dialogue=psychDialogue,dialogueContext:extraContext={}}){
  const D=dialogue;
  const embedded=!!shadow,root=embedded?shadow:document,events=new AbortController();
  const assetBase=new URL('./',new URL(assetRoot,scriptRoot));
  const asset=path=>new URL(path,assetBase).href;
  const originalArt=(who,pose)=>portraitPath(who,pose,asset('../'));
  let retries=0,finished=false,destroyed=false,readingObserver=null;
  const snapshotVersion=1;
  const labEpisodes=Object.values(psychData.episodes).filter(ep=>ep.lab.entries?.length);
  const labDefault=labEpisodes.find(ep=>ep.id===landing?.dataset.psychEpisode)??labEpisodes[0];
  let labEpisode=labDefault;
  const labSaveKey=landing?.dataset.psychEpisode?E.saveKey+':episode:'+labDefault?.id:E.saveKey;
  const chain=id=>((id?psychData.episodes[id]:labDefault)?.lab.series);
  const seriesChain=()=>chain(series?.episode);
  const actorDetails=id=>E.characters[id]??{};
  const scenery=()=>E.scenarios[st.scenario]??{};
  const isPractice=()=>scenery().practice===true;
  const outcomes={success:'本音を聞き出した',failed:'聞き込みは不成立',withdrawn:'聞き込みを切り上げた'};
  const canRetry=()=>!embedded||allowRetry&&
    (st.result==='failed'||!!attemptUI&&st.result==='withdrawn')&&(!attemptUI||attemptUI().remaining>0);
  const reasons={truth:'本音を得ました。',lives:'踏み込んで尋ねる機会を使い切りました。','no-cards':'立て直すための行動回数か札が残っていません。',withdrawal:'自分から聞き込みを切り上げました。'};
  const label=id=>E.states[id]?.label??id;
  const scenarioName=id=>actorDetails(E.scenarios[id].actor).name??id;
  const scenarioDisplay=id=>Object.values(E.scenarios).filter(bout=>bout.actor===E.scenarios[id].actor).length>1
    ?scenarioName(id)+' ｜ '+E.scenarios[id].question:scenarioName(id);
  let st=null, selected=null, cursor=0, intro=true, closing=true, practiced=false, showLanding=true, historyOpen=false,
    flash='', notice='', warning='', resumeNotice='', series=null, seriesDone=false;
  const revision=()=>D.revisionFor?.(st.scenario,st.actor)??D.revision??1, readReactions=new Set();
  const devDrafts=new Map(),devSaveKey=labSaveKey+':lab-config';
  let devScene=labDefault?.lab.initial??Object.keys(E.scenarios)[0],devOpen=false,devTest=false;
  const count=(n,max=99)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
  const signed=n=>n>0?'＋'+n:n<0?'−'+Math.abs(n):'±0';
  const el=(tag,cls='',value='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
  const b=(value,action,cls='')=>{const n=el('button',cls,value);n.type='button';n.dataset.action=action;return n};
  // Decorative line engravings. The button's accessible name comes from the card data.
  const engravings={
    listen:'<path d="M11 13a9 9 0 0 1 18 0c0 7-5 9-6 14-1 4-5 5-8 2m3-10c-1-3 1-6 4-6 3 0 5 4 2 6-3 2-4 4-4 6"/><path d="M8 8c-3 1-5 4-5 8m7-3c-2 1-2 3-2 5"/>',
    wait:'<path d="M26 4a14 14 0 1 0 7 21A15 15 0 0 1 26 4Z"/><path d="m14 12 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
    press:'<circle cx="18" cy="18" r="12"/><path d="M18 2v9m0 14v9M2 18h9m14 0h9m-16-5 5 5-5 5-5-5Z"/>',
    rely:'<path d="m18 5 4 9 9 4-9 4-4 9-4-9-9-4 9-4Z"/><path d="M18 0v4m0 28v4M0 18h4m28 0h4m-9-9 4-4M5 31l4-4m0-18L5 5m26 26-4-4"/>',
    joke:'<path d="M4 10c6 4 22 4 28 0v7c0 9-7 15-14 15S4 26 4 17Z"/><path d="M9 17c2-2 4-2 6 0m6 0c2-2 4-2 6 0m-15 4c2 5 10 5 12 0m-6-11V4m-6 7-3-6m15 6 3-6"/>',
    boast:'<path d="m5 11 7 6 6-10 6 10 7-6-3 16H8Z"/><path d="M8 31h20m-10-6 2-3-2-3-2 3Z"/><circle cx="18" cy="4" r="1"/><circle cx="4" cy="9" r="1"/><circle cx="32" cy="9" r="1"/>',
  };
  const cardEmblems=Object.fromEntries(Object.entries(engravings).map(([id,mark])=>[id,
    '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+mark+'</svg>']));
  const announce=t=>{status.textContent=t};
  const dialogContext=(action=st.pending)=>({
    ...extraContext,...action,sceneId:st.scenario,history:st.history,lives:action?.lifeAfter??st.life,failures:st.failures,
    trust:st.trust,psyche:st.psyche,actionsLeft:st.actionsLeft,shufflesLeft:st.shufflesLeft,canSucceed:E.canSucceed(st),
    previousCard:action?.type==='card'?st.used.slice(0,st.used.lastIndexOf(action.card)).at(-1):st.used.at(-1),
  });
  function snapshot(){return structuredClone({version:snapshotVersion,st,selected,cursor,intro,closing,practiced,showLanding,historyOpen,revision:revision(),readReactions:[...readReactions],series,seriesDone,devTest,retries})}
  function save(){
    if(destroyed||finished)return;
    try{
      if(embedded){if(onSave?.(snapshot())===false)throw new Error('save')}
      else localStorage.setItem(labSaveKey,JSON.stringify(snapshot()));
      warning='';
    }
    catch{warning='進行を保存できません。このページを閉じると失われます。'}
  }
  function validateSeries(raw){
    const sequence=chain(raw?.episode)?.ids??[];
    if(!raw||!['fixed','random'].includes(raw.mode)||!Number.isInteger(raw.index)||raw.index<0||raw.index>=sequence.length
      ||sequence[raw.index]!==st.scenario||!Array.isArray(raw.results)||raw.results.length!==raw.index)return null;
    const results=raw.results.map((r,i)=>r&&r.scenario===sequence[i]&&Object.hasOwn(outcomes,r.result)?{
      scenario:r.scenario,result:r.result,reason:Object.hasOwn(reasons,r.reason)?r.reason:null,
      life:count(r.life),trust:count(r.trust),psyche:Object.hasOwn(E.states,r.psyche)?r.psyche:'neutral',
      retries:count(r.retries,99999),shuffles:count(r.shuffles),used:Array.isArray(r.used)?[...new Set(r.used.filter(id=>E.ids.includes(id)))]:[],
    }:null);
    return results.includes(null)?null:{mode:raw.mode,index:raw.index,results,retries:count(raw.retries,99999),...(raw.episode?{episode:raw.episode}:{})};
  }
  function load(raw){
    try{
      if(!raw||embedded&&raw.version!==snapshotVersion)return false;
      st=E.clean(raw.st);practiced=raw.practiced===true;
      if(!st||embedded&&st.scenario!==scenario){st=null;return false}
      retries=count(raw.retries,99999);
      devTest=!embedded&&raw.devTest===true;
      selected=E.canPlay(st,raw.selected)&&typeof raw.selected==='string'?raw.selected:null;
      cursor=Number.isSafeInteger(raw.cursor)?Math.max(0,raw.cursor):0;
      intro=st.phase==='ready'&&!st.history.length&&raw.intro===true;
      closing=raw.closing!==false;showLanding=!embedded&&raw.showLanding===true;historyOpen=raw.historyOpen===true;
      series=!embedded?validateSeries(raw.series):null;seriesDone=!!series&&series.index===seriesChain().ids.length-1&&st.phase==='ended'&&raw.seriesDone===true;
      if(raw.revision===revision()&&Array.isArray(raw.readReactions)){
        for(const id of raw.readReactions.slice(-96))if(typeof id==='string'&&id.length<=120)readReactions.add(id);
      }
      const ctx=beatContext();
      if(ctx&&raw.revision!==revision()&&['reaction','question'].includes(ctx.kind)){
        cursor=0;resumeNotice='台本が更新されたため、進行中の会話の先頭から再開しました。';
      }else cursor=Math.min(cursor,Math.max(0,(ctx?.beats.length??0)-1));
      return true;
    }catch{st=null;return false}
  }
  // Decode the special art in advance, without blanking the ordinary scene
  // on slow connections or if a cut-in asset is temporarily unavailable.
  const cutAssets=new Map();
  function readArt(src){
    if(cutAssets.has(src))return cutAssets.get(src);
    const image=new Image();
    const item={src,ready:false,loading:new Promise(resolve=>{
      image.onload=async()=>{
        try{if(typeof image.decode==='function')await image.decode();item.ready=true;}catch{}
        resolve(item.ready);
      };
      image.onerror=()=>resolve(false);
    })};
    cutAssets.set(src,item);
    image.src=src;
    return item;
  }
  function showArt(src,apply){
    const asset=readArt(src);
    if(asset.ready)apply(asset.src);
    else asset.loading.then(ready=>{if(ready)apply(asset.src)});
  }
  const cutPath=id=>asset('art/cut-'+id+'.webp');
  const alternateStates=['hostile','friendly'];
  const partnerPath=(actor,psyche,bout=scenery())=>{
    const path=(bout.expressions??actorDetails(actor).expressions)?.[psyche];
    return alternateStates.includes(psyche)&&path?asset(path):null;
  };
  function warmCutArt(bout){
    for(const id of ['stage','shima'])readArt(cutPath(id));
    for(const psyche of alternateStates){
      const src=partnerPath(bout.actor,psyche,bout);
      if(src)readArt(src);
    }
  }
  function shownPartnerState(ctx){
    if(intro||st.phase==='ended')return null;
    if(st.pending&&(ctx?.kind==='reaction'||ctx?.kind==='question')&&
      ctx.beats.slice(0,cursor+1).some(beat=>beat.who===st.actor))return st.pending.to;
    return st.psyche;
  }
  const allOf=(kind,...args)=>D[kind]?.(...args)??[];
  function readId(ctx){
    if(ctx?.kind!=='reaction')return '';
    const card=st.pending.card,variant=D.variant?.(st.actor,card,dialogContext());
    return typeof variant==='string'?st.scenario+'/'+card+'/'+variant:'';
  }
  function beatContext(){
    if(intro)return {kind:'intro',beats:allOf('intro',st.actor,st.scenario,dialogContext())};
    if(st.phase==='reaction')return {kind:'reaction',beats:allOf('reaction',st.actor,st.pending.card,dialogContext())};
    if(st.phase==='question')return {kind:'question',beats:allOf('question',st.actor,dialogContext())};
    if(st.phase==='ended'&&closing&&(!attemptUI||st.result==='success')){
      const beats=allOf('ending',st.actor,st.result,dialogContext(st.history.at(-1)));
      if(beats.length)return {kind:'ending',beats};
    }
    return null;
  }
  function idleBeat(){
    const last=st.history.at(-1);
    if(st.phase==='ended'){
      const finish=attemptUI&&st.result!=='success'?[]:allOf('ending',st.actor,st.result,dialogContext(last));
      if(finish.length)return finish.at(-1);
      const beats=last?.type==='question'?allOf('question',st.actor,dialogContext(last)):[];
      if(beats.length)return beats.at(-1);
    }
    return D.idle?.(st.actor,st.psyche,dialogContext(last))??allOf('intro',st.actor,st.scenario,dialogContext()).at(-1)??{who:st.actor,text:'……話を聞こう。'};
  }
  function start(scenario,mode,opts={},keepSeries=false){
    const next=E.start(scenario,mode,opts);if(!next)return;
    if(!keepSeries){series=null;seriesDone=false}
    warmCutArt(E.scenarios[next.scenario]);
    st=next;selected=null;intro=true;cursor=0;closing=true;showLanding=false;historyOpen=false;flash='';notice='';resumeNotice='';save();render(true);
  }
  function guideStatus(){
    const section=el('section','psych-panel'),meter=el('div','life-line');
    section.setAttribute('aria-label','聞き込みの状況');
    const token=el('span','life-pips');token.setAttribute('aria-hidden','true');
    const max=st.rules.life, chance=st.phase==='question'?st.pending.lifeBefore:st.life;
    // Avoid crowding small displays in long sandbox runs.
    if(max<=4)for(let i=0;i<max;i++)token.append(el('i',i<chance?'available':'','◆'));
    meter.append(el('strong','','質問機会'),token,el('span','life-count',chance+' / '+max));
    meter.setAttribute('aria-label','残りの質問機会 '+chance+'回');
    const trust=el('div','trust-line'),bar=el('meter','trust-meter');
    bar.setAttribute('aria-label','信頼');
    bar.min=0;bar.max=st.rules.maxTrust;bar.value=st.trust;
    if(flash==='trust')trust.dataset.gain='high';
    trust.append(el('strong','','信頼'),bar,el('span','trust-count',st.trust+' / '+st.rules.maxTrust));
    const actions=el('p','action-line','残り行動 '+st.actionsLeft+' / '+st.rules.actions);
    if(series){
      actions.title='連続試遊 '+(series.index+1)+' / '+seriesChain().ids.length+' 戦';
      actions.prepend(el('span','series-mark',series.index+1+'戦目 '));
    }
    section.append(trust,meter,actions);
    if(attemptUI){
      const {label,remaining,max}=attemptUI();
      const lives=el('p','case-attempt-life');
      const hearts=el('span','','♥'.repeat(remaining)+'♡'.repeat(max-remaining));
      hearts.setAttribute('aria-hidden','true');
      lives.append(el('strong','',label),hearts,el('span','',remaining+' / '+max));
      section.append(lives);
    }
    return section;
  }
  function makeStage(beat,ctx){
    const revealingTruth=ctx?.kind==='question'&&st.pending?.success&&beat.who===st.actor;
    const art=el('section','stage'+(revealingTruth?' focus':''));
    const background=scenery().background??actorDetails(st.actor).background;
    art.style.setProperty('--landscape',background?'url("'+asset('../assets/'+background)+'")':'none');
    art.dataset.scene=st.actor;if(flash)art.dataset.flash=flash;
    const cutting=ctx?.kind==='reaction';
    const inBattle=!intro&&st.phase!=='ended';
    if(cutting)art.dataset.cut='true';
    if(inBattle){
      art.dataset.battle='true';
      showArt(cutPath('stage'),src=>{
        art.style.setProperty('--battle-backdrop','url("'+src+'")');
        art.dataset.battleReady='true';
      });
    }
    if(flash==='start'){
      const cue=el('span','battle-start-cue','聞き込み開始');
      cue.setAttribute('aria-hidden','true');
      art.append(cue);
    }
    const speaker=beat.who==='thought'?'shima':beat.who;
    const partnerState=shownPartnerState(ctx);
    art.dataset.speaker=speaker;
    for(const who of ['shima',st.actor]){
      const partner=who===st.actor, speaking=who===speaker, expressive=who==='shima'||who==='niina';
      const pose=expressive&&speaking&&(!partner||!inBattle)&&portraitExpressions[who].includes(beat.pose)&&beat.pose!=='neutral'?beat.pose:null;
      const img=el('img','portrait'+(partner?' partner':'')+(speaking?' speaking':''));
      const portrait=partner?scenery().portrait:undefined;
      img.alt='';img.src=portrait?asset('../assets/'+portrait):expressive?originalArt(who,'neutral'):
        asset('../assets/'+(actorDetails(who).portrait??'cast/shima/neutral.webp'));
      if(partner&&inBattle){
        img.classList.add('battle-partner');
        const src=partnerPath(who,partnerState);
        if(src)showArt(src,decoded=>{img.src=decoded});
      }else{
        let expressionLoaded=false;
        if(cutting&&!partner)showArt(cutPath(who),src=>{
          if(!expressionLoaded){img.src=src;img.classList.add('cut-portrait')}
        });
        if(pose)showArt(originalArt(who,pose),src=>{
          expressionLoaded=true;img.src=src;img.classList.remove('cut-portrait');
        });
      }
      art.append(img);
    }
    if(st.actor!=='niina'&&beat.who==='niina'){
      const inset=el('span','assistant-cut-in');
      const portrait=el('img');
      portrait.alt='';portrait.src=originalArt('niina','neutral');
      showArt(originalArt('niina',beat.pose),src=>{portrait.src=src});
      inset.append(portrait);art.append(inset);
    }
    art.append(el('span','scene-label',cutting?'札を切る ｜ '+E.cards[st.pending.card].label:(scenery().place??actorDetails(st.actor).place??'聞き込み')+(ctx?.kind==='question'?(revealingTruth?' ｜ 本音':' ｜ 核心を尋ねる'):'')));
    const speech=el('div','dialogue speech-box'+(beat.who==='thought'?' thought':''));
    speech.append(el('span','speaker',beat.who==='thought'?'志摩の心の声':beat.who==='shima'?'志摩':actorDetails(beat.who).name??'語り'),el('p','',beat.text),el('span','advance-cue visually-hidden','次へ'));
    let tap=null;
    speech.addEventListener('pointerdown',e=>{
      if(e.isPrimary&&e.button===0&&ctx)tap={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    speech.addEventListener('pointercancel',()=>{tap=null});
    speech.addEventListener('pointerleave',()=>{tap=null});
    speech.addEventListener('pointerup',e=>{
      const started=tap;tap=null;
      if(!started||started.id!==e.pointerId||!speech.isConnected||
        Math.hypot(e.clientX-started.x,e.clientY-started.y)>8||String(getSelection()))return;
      if(dispatch)dispatch(()=>{if(speech.isConnected)advance();});else advance();
    });
    art.append(speech);return art;
  }
  function recordText(h){
    const trust=Number.isFinite(h.trustAfter)?' ｜ 信頼 '+h.trustAfter+(h.trustDelta?'（'+signed(h.trustDelta)+'）':''):'';
    if(h.type==='question')return '核心を尋ねる：'+(h.success?'本音を聞き出した':'聞けなかった')+trust+' ｜ 機会 '+h.lifeAfter+'回';
    if(h.type==='withdraw')return '撤退'+trust;
    if(h.type==='shuffle')return 'シャッフル：手札を引き直した';
    return (E.cards[h.card]?.label??'札')+trust;
  }
  function makeHistory(){
    const details=el('details','battle-history');details.open=historyOpen;
    details.addEventListener('toggle',()=>{const update=()=>{if(details.isConnected&&historyOpen!==details.open){historyOpen=details.open;save()}};if(dispatch)dispatch(update);else update()});
    details.append(el('summary','','行動履歴（'+st.history.length+'件）'));
    if(!st.history.length){details.append(el('p','','まだ行動していません。'));return details}
    const list=el('ol','history');
    for(const h of st.history)list.append(el('li','',recordText(h)));
    details.append(list);return details;
  }
  const devFields=[
    ['initialTrust','初期信頼',0,12],['maxTrust','信頼上限',1,12],
    ['threshold','基準成功閾値',0,12],['actions','行動回数',3,6],
    ['life','質問機会',1,5],['shuffles','シャッフル回数',0,3],
    ['shuffleAfter','シャッフル解放（使った札）',0,6],
  ];
  const stateIds=Object.keys(E.states),configKeys=[...devFields.map(x=>x[0]),'initial','modifiers','failure','transitions'];
  function newDevDraft(id){
    const rules=E.rulesFor(id);
    return {mode:'fixed',order:rules.fixed.join(', '),seed:'',config:Object.fromEntries(configKeys.map(k=>[k,structuredClone(rules[k])]))};
  }
  function validateDevConfig(id,config){
    if(!config||typeof config!=='object'||Array.isArray(config))throw new Error('設定はJSONオブジェクトで指定してください。');
    const clean=E.safeConfig(id,config);
    const matches=(raw,out)=>raw&&typeof raw==='object'&&!Array.isArray(raw)
      ?!!out&&typeof out==='object'&&Object.keys(raw).every(k=>Object.hasOwn(out,k)&&matches(raw[k],out[k]))
      :Object.is(raw,out);
    if(!matches(config,clean))throw new Error('設定名・入力範囲・札や心理のIDを確認してください。');
    const rules=E.rulesFor(id,clean);
    if((clean.initialTrust??rules.initialTrust)>rules.maxTrust)throw new Error('初期信頼は信頼上限以下にしてください。');
    return clean;
  }
  function dealOptions(draft){
    const options={};
    if(draft.order.trim()){
      const order=draft.order.trim().split(/[,、\s]+/).filter(Boolean);
      if(order.length!==E.ids.length||new Set(order).size!==E.ids.length||!order.every(id=>E.ids.includes(id)))throw new Error('固定配札順に６種類の札IDを１つずつ指定してください。');
      if(draft.mode==='fixed')options.order=order;
    }
    if(draft.seed.trim()){
      const seed=Number(draft.seed);
      if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw new Error('シードは 0〜4294967295 の整数にしてください。');
      if(draft.mode==='random')options.seed=seed;
    }
    return options;
  }
  function saveDevDrafts(){
    if(embedded)return;
    try{
      const drafts={};
      for(const [id,draft] of devDrafts){
        try{dealOptions(draft);validateDevConfig(id,draft.config);drafts[id]=draft}catch{}
      }
      localStorage.setItem(devSaveKey,JSON.stringify({version:1,scene:devScene,drafts}));
    }catch{}
  }
  function loadDevDrafts(){
    try{
      const raw=JSON.parse(localStorage.getItem(devSaveKey));
      if(raw?.version!==1)return;
      if(Object.hasOwn(E.scenarios,raw.scene))devScene=raw.scene;
      for(const id of Object.keys(E.scenarios)){
        const draft=raw.drafts?.[id];
        if(!draft||!['fixed','random'].includes(draft.mode)||typeof draft.order!=='string'||typeof draft.seed!=='string')continue;
        try{
          dealOptions(draft);
          const rules=E.rulesFor(id,validateDevConfig(id,draft.config));
          devDrafts.set(id,{mode:draft.mode,order:draft.order,seed:draft.seed,
            config:Object.fromEntries(configKeys.map(k=>[k,structuredClone(rules[k])]))});
        }catch{}
      }
    }catch{}
  }
  function makeAdjustments(){
    const details=el('details','dev-panel');details.open=devOpen;
    details.addEventListener('toggle',()=>{if(details.isConnected)devOpen=details.open});
    const title=el('summary','','開発者向け：バランス調整（攻略情報あり）');
    const text=el('p','config-note','調整内容はこの練習場だけに保存し、「調整版を試す」から始めた個別試遊にだけ適用します。');
    const body=el('div','dev-body'),message=el('p','message dev-message');
    message.setAttribute('role','status');
    details.append(title,text,body,message);
    body.addEventListener('change',saveDevDrafts);
    function form(json=''){
      body.replaceChildren();
      const draft=devDrafts.get(devScene)??newDevDraft(devScene),config=draft.config;
      devDrafts.set(devScene,draft);
      const combo=(rows,value,onInput,title)=>{
        const field=el('select');field.setAttribute('aria-label',title);
        for(const [id,display] of rows){const opt=el('option','',display);opt.value=id;field.append(opt)}
        field.value=value;
        field.addEventListener('change',()=>onInput(field.value));
        return field;
      };
      const textField=(value,onInput,type='text')=>{
        const field=el('input');field.type=type;field.value=value;field.addEventListener('input',()=>onInput(field.value));return field;
      };
      const wrap=(title,field)=>{
        const caption=el('label','dev-field');caption.append(el('span','',title),field);return caption;
      };
      const number=(value,onInput,min,max,nullable=false)=>{
        const input=textField(value??'',raw=>onInput(raw===''?(nullable?null:NaN):Number(raw)),'number');
        if(nullable)input.placeholder='不可';
        input.min=String(min);input.max=String(max);input.step='1';return input;
      };
      const stateRows=stateIds.map(key=>[key,label(key)]);
      const header=el('div','dev-grid');
      const scene=combo(Object.keys(E.scenarios).map(id=>[id,scenarioDisplay(id)]),devScene,id=>{devScene=id;message.textContent='';form();body.querySelector('#dev-scenario')?.focus()},'聞き込み');
      scene.id='dev-scenario';
      header.append(wrap('聞き込み',scene),
        wrap('配札モード',combo([['fixed','固定配札'],['random','ランダム']],draft.mode,value=>{draft.mode=value},'配札モード')));
      const seed=textField(draft.seed,v=>{draft.seed=v},'number');seed.id='dev-seed';seed.min='0';seed.max='4294967295';seed.placeholder='空欄なら自動';
      const order=textField(draft.order,v=>{draft.order=v});order.id='dev-order';order.placeholder=E.ids.join(', ');
      header.append(wrap('ランダムシード',seed),wrap('固定配札順（札ID）',order));
      body.append(header);
      const basic=el('div','dev-grid');
      for(const [key,title,min,max] of devFields){
        const input=number(config[key],value=>{config[key]=value},min,max);input.id='dev-'+key;
        basic.append(wrap(title,input));
      }
      basic.append(wrap('初期心理',combo(stateRows,config.initial,v=>{config.initial=v},'初期心理')));
      for(const id of stateIds){
        const side=label(id)+'の補正';
        basic.append(wrap(side,number(config.modifiers[id],v=>{config.modifiers[id]=v},-12,12,true)));
      }
      const failure=[['','変えない'],...stateRows];
      basic.append(wrap('質問失敗：心理',combo(failure,config.failure.to??'',v=>{config.failure.to=v||null},'質問失敗：心理')),
        wrap('質問失敗：信頼増減',number(config.failure.delta,v=>{config.failure.delta=v},-12,12)));
      body.append(basic,el('p','config-note','心理補正を空欄にすると、その心理では答えを聞き出せません。'));
      const table=el('table','dev-table dev-edit-table'),head=el('tr');
      head.append(el('th','','使用前'),...E.ids.map(id=>el('th','',E.cards[id].label)));
      table.append(head);
      for(const from of stateIds){
        const row=el('tr'),heading=el('th','',label(from));heading.scope='row';row.append(heading);
        for(const id of E.ids){
          const item=config.transitions[from][id],cell=el('td'),itemLabel=label(from)+'で「'+E.cards[id].label+'」';
          const dest=combo(stateRows,item.to,v=>{item.to=v},itemLabel+'の心理遷移先');
          const delta=number(item.delta,v=>{item.delta=v},-12,12);delta.setAttribute('aria-label',itemLabel+'の信頼増減');
          cell.append(dest,delta);row.append(cell);
        }
        table.append(row);
      }
      const tableWrap=el('div','dev-table-scroll');tableWrap.tabIndex=0;tableWrap.setAttribute('aria-label','札の遷移表。横にスクロールできます。');
      tableWrap.append(table);body.append(tableWrap);
      const launch=b('調整版を試す','dev-play','primary');
      const panel=el('div','dev-buttons');
      panel.append(launch,b('JSON出力','dev-export','quiet'),b('JSONを読み込む','dev-import','quiet'),b('標準に戻す','dev-reset','quiet'));
      const area=el('textarea');area.id='dev-config';area.rows=5;area.value=json;area.placeholder='出力・読み込み用。設定のJSONをここに貼り付けられます。';
      body.append(panel,wrap('設定JSON',area));
      const getOptions=()=>({...dealOptions(draft),config:validateDevConfig(devScene,config)});
      const report=(fn)=>{
        try{fn();message.dataset.error='false'}
        catch(err){message.dataset.error='true';message.textContent=err.message}
      };
      launch.addEventListener('click',()=>report(()=>{
        const opts=getOptions();saveDevDrafts();devTest=true;start(devScene,draft.mode,opts);
      }));
      panel.querySelector('[data-action=dev-export]').addEventListener('click',()=>report(()=>{
        getOptions();
        area.value=JSON.stringify({version:1,scenario:devScene,mode:draft.mode,
          order:draft.order.trim().split(/[,、\s]+/).filter(Boolean),seed:draft.seed.trim()===''?null:Number(draft.seed),config},null,2);
        area.focus();area.select();message.textContent='設定をJSONに出力しました。コピーして保存できます。';
      }));
      panel.querySelector('[data-action=dev-import]').addEventListener('click',()=>report(()=>{
        let parsed;
        try{parsed=JSON.parse(area.value)}catch{throw new Error('読み込むJSONの記述を確認してください。')}
        if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('設定のJSONを指定してください。');
        const packed=Object.hasOwn(parsed,'config');
        if(packed&&(parsed.version!==1||!Object.hasOwn(E.scenarios,parsed.scenario)||!['fixed','random'].includes(parsed.mode)))throw new Error('設定ファイルの版、聞き込みID、配札モードを確認してください。');
        const id=packed?parsed.scenario:devScene,clean=validateDevConfig(id,packed?parsed.config:parsed);
        const d=newDevDraft(id);
        const rules=E.rulesFor(id,clean);
        d.config=Object.fromEntries(configKeys.map(k=>[k,structuredClone(rules[k])]));
        if(packed){
          if(parsed.order!=null&&(!Array.isArray(parsed.order)||!parsed.order.every(x=>typeof x==='string')))throw new Error('固定配札順は札IDの配列で指定してください。');
          d.mode=parsed.mode;d.order=(parsed.order??[]).join(', ');d.seed=parsed.seed==null?'':String(parsed.seed);
        }
        dealOptions(d);
        const old=area.value;devScene=id;devDrafts.set(id,d);saveDevDrafts();form(old);
        message.textContent='設定を読み込みました。調整版を始めるまで進行には影響しません。';
        body.querySelector('[data-action=dev-play]')?.focus();
      }));
      panel.querySelector('[data-action=dev-reset]').addEventListener('click',()=>report(()=>{
        devDrafts.delete(devScene);saveDevDrafts();form();message.textContent='この聞き込みを標準設定に戻しました。';
        body.querySelector('[data-action=dev-reset]')?.focus();
      }));
    }
    // Do not materialize or display developer-only thresholds on ordinary landing.
    if(details.open)form();
    details.addEventListener('toggle',()=>{if(details.open&&!body.children.length)form()});
    return details;
  }
  function developerPanel(){
    const panel=el('details','dev-panel game-dev');panel.append(el('summary','','調整版の検証（攻略情報あり）'));
    const rows=el('dl','dev-info'),info=(name,text)=>rows.append(el('dt','',name),el('dd','',String(text)));
    info('人物 / 聞き込みID',st.actor+' / '+st.scenario);
    info('初期 / 現在',label(st.rules.initial)+' '+st.rules.initialTrust+' / '+label(st.psyche)+' '+st.trust);
    info('成功閾値',stateIds.map(id=>label(id)+': '+(st.rules.modifiers[id]===null?'不可':st.rules.threshold+st.rules.modifiers[id])).join('・'));
    info('シード / 配札順',(st.seed??'固定')+' / '+st.order.join(', '));
    info('残り行動 / 質問機会 / シャッフル',st.actionsLeft+' / '+st.life+' / '+st.shufflesLeft);
    panel.append(rows);
    panel.append(b('現在地からの攻略を検証','analyze','quiet'),el('p','analysis-result'));
    return panel;
  }
  function drawFocus(c,id){
    const n=c.querySelector('[data-action="'+id+'"]');if(n&&!n.disabled)n.focus({preventScroll:true});
  }
  const summaryRow=()=>{
    const out=E.summary?.(st);
    return {scenario:st.scenario,result:out?.result??st.result,reason:out?.reason??st.reason,life:st.life,
      trust:st.trust,psyche:st.psyche,retries:series?.retries??0,used:[...st.used],
      shuffles:st.history.filter(event=>event.type==='shuffle').length};
  };
  function seriesScreen(){
    const section=el('section','series-results');
    section.append(el('h2','result-title','連続試遊の結果'),el('p','result-copy',seriesChain().results??'戦ごとに手札と質問機会を補充しました。'));
    const rows=el('ol','series-result-list');
    for(const r of [...series.results,summaryRow()]){
      const n=el('li','series-result');n.append(el('strong','',scenarioName(r.scenario)),el('span','',' '+outcomes[r.result]),el('small','',reasons[r.reason]??''),
        el('small','','信頼 '+r.trust+' ｜ 再挑戦 '+r.retries+'回 ｜ シャッフル '+r.shuffles+'回'),
        el('small','','使用札：'+(r.used.map(id=>E.cards[id].label).join(' → ')||'なし')));rows.append(n);
    }
    const foot=el('div','actions');
    const again=b('連続でまた遊ぶ','series','primary');again.dataset.mode=series.mode;if(series.episode)again.dataset.episode=series.episode;
    foot.append(again,b('練習相手を選び直す','home','quiet'));section.append(rows,foot);return section;
  }
  function drawLabChoices(){
    const choices=app.querySelector('.start-choices');
    if(!choices||!labEpisode)return;
    if(labEpisodes.length>1){
      // The ordinary public entry registers one episode; developers can register
      // more in a separate entry without changing the main or lab save.
      const label=el('label','lab-episode','エピソード ');
      const pick=el('select');pick.setAttribute('aria-label','エピソード');
      for(const ep of labEpisodes){
        const option=el('option','',ep.lab.label??ep.id);option.value=ep.id;pick.append(option);
      }
      pick.value=labEpisode.id;
      pick.addEventListener('change',()=>{
        const next=labEpisodes.find(ep=>ep.id===pick.value);
        if(!next)return;labEpisode=next;devScene=next.lab.initial??next.lab.entries[0].id;render();
        app.querySelector('.lab-episode select')?.focus();
      });
      label.append(pick);choices.append(label);
    }
    const buttons=(action,id,practice=false)=>{
      const wrap=el('div','choice-buttons');
      for(const mode of ['fixed','random']){
        const text=mode==='random'?'ランダム':practice?(practiced?'もう一度練習':'練習する'):'固定配札';
        const btn=b(text,action,practice&&mode==='fixed'?'primary':'');
        btn.dataset.mode=mode;
        if(id)btn.dataset.actor=id; // Retain the existing UI selector; the value is an interview ID.
        if(action==='series'&&labEpisode!==labDefault)btn.dataset.episode=labEpisode.id;
        wrap.append(btn);
      }
      return wrap;
    };
    for(const entry of labEpisode.lab.entries){
      const bout=E.scenarios[entry.id],person=actorDetails(bout.actor);
      const row=el('div','choice-row'),details=el('div'),photo=el('img');
      photo.alt='';photo.width=64;photo.height=72;
      photo.src=asset('../assets/'+(bout.portrait??person.portrait??'cast/shima/neutral.webp'));
      details.append(el('h3','',entry.title??person.name),el('p','',entry.description??bout.question));
      row.append(photo,details,buttons('start',entry.id,bout.practice===true));choices.append(row);
    }
    const set=labEpisode.lab.series;
    if(set?.ids?.length){
      const row=el('div','choice-row series-choice'),details=el('div');
      details.append(el('h3','',set.title??'連続で遊ぶ'),el('p','',set.description??'戦ごとに札と質問機会を補充します。'));
      row.append(details,buttons('series'));choices.append(row);
    }
  }
  function render(animate=false,focus=''){
    finishReveal();readingObserver?.disconnect();
    if(home)home.hidden=!st||showLanding;
    if(showLanding||!st){
      app.replaceChildren(landing.content.cloneNode(true));
      if(st){
        const resume=b(series?'前の連続試遊に戻る':'前のバトルに戻る','resume','primary resume');
        app.querySelector('.start-choices').prepend(resume);
      }
      drawLabChoices();
      app.querySelector('.landing').append(makeAdjustments());
      if(warning)app.querySelector('.landing').append(el('p','message',warning));
      if(focus)drawFocus(app,focus);return;
    }
    if(seriesDone){app.replaceChildren(seriesScreen());if(focus)drawFocus(app,focus);return}
    const ctx=beatContext(),beat=ctx?.beats[Math.min(cursor,Math.max(0,ctx.beats.length-1))]??idleBeat();
    const game=el('div','game'),consolePanel=el('section','console'), stance=guideStatus();
    game.append(makeStage(beat,ctx),stance);
    const foot=el('div','actions'),hand=el('div','hand');
    if(resumeNotice)consolePanel.append(el('p','message resume-notice',resumeNotice));
    if(st.phase==='ended'&&!ctx){
      consolePanel.append(el('h2','result-title',outcomes[st.result]??'結果'),el('p','result-copy',reasons[st.reason]??''));
      if(series)consolePanel.append(b(series.index===seriesChain().ids.length-1?(seriesChain().finish??'結果を見る'):'次の聞き込みへ','series-next','primary'));
      if(attemptUI&&st.result!=='success'){
        const {label,remaining,max}=attemptUI();
        consolePanel.append(el('p','message',label+'が1減りました。残り '+remaining+' / '+max+'。'));
      }
      if(canRetry()){
        foot.append(b('同じ配札でもう一度','retry',series?'':'primary'),b('新しい配札で試す','shuffle'));
        consolePanel.append(foot);
      }
      consolePanel.append(embedded?b(attemptUI&&st.result!=='success'?'探索に戻る':'物語に戻る','finish',canRetry()?'quiet':'primary')
        :b('聞き込みを終了','home','quiet'),makeHistory());
    }else{
      const impact=el('div','impact');
      const info=el('div','hand-heading');info.append(el('h2','','手札'),el('p','resource','山札 '+st.draw.length+'枚'));
      const redraw=b('シャッフル '+st.shufflesLeft+'回','redraw','quiet redraw');
      redraw.disabled=!!ctx||!E.canShuffle(st);
      const shuffleHelp=st.shufflesLeft===0?'残りのシャッフル機会がありません。'
        :st.actionsLeft===0?'残りの行動回数がありません。'
        :!st.draw.length?'山札が空です。'
        :st.used.length<st.rules.shuffleAfter?'札を'+st.rules.shuffleAfter+'枚使うと解放。':'山札を優先して手札を入れ替えます。行動回数は消費しません。';
      const help=el('span','visually-hidden',shuffleHelp);help.id='shuffle-help';
      redraw.title=shuffleHelp;redraw.setAttribute('aria-describedby','shuffle-help');
      impact.append(info,redraw,help);consolePanel.append(impact);
      const guidance=isPractice()&&st.phase==='ready'&&!intro?D.guidance?.(st.actor,st.failures?2:st.used.length?1:0,dialogContext()):'';
      if(guidance)consolePanel.append(el('p','guidance',guidance));
      if(st.hand.length&&(ctx||st.actionsLeft>0)){
        for(const id of st.hand){
          const card=E.cards[id],tile=b('','card','tile');tile.dataset.card=id;tile.disabled=!!ctx||!E.canPlay(st,id);
          tile.setAttribute('aria-pressed',String(id===selected));tile.setAttribute('aria-label',card.label+'。'+card.description);
          const number=el('span','card-index',String(E.ids.indexOf(id)+1).padStart(2,'0'));
          const emblem=el('span','card-emblem');
          const ornament=el('span','card-ornament','◆');
          number.setAttribute('aria-hidden','true');
          ornament.setAttribute('aria-hidden','true');
          emblem.setAttribute('aria-hidden','true');
          emblem.innerHTML=cardEmblems[id]??'';
          tile.append(number,emblem,el('strong','card-name',card.label),ornament);hand.append(tile);
        }
        consolePanel.append(hand);
      }else if(!ctx)consolePanel.append(el('p','guidance',st.actionsLeft===0?'行動はここまで。残っている質問機会は使えます。':'札は残っていません。残っている質問機会は使えます。'));
      if(ctx){
        const go=b('次へ','advance','primary advance-surface');go.dataset.label=go.textContent;go.setAttribute('aria-label',go.textContent);foot.append(go);
        if(isPractice()&&intro)foot.append(b('練習を飛ばす','skip','quiet'));
        if(readReactions.has(readId(ctx)))foot.append(b('既読の反応を飛ばす','skip-reaction','quiet'));
      }else{
        const description=selected?E.cards[selected].description:notice;
        if(description)consolePanel.append(el('p','preview',description));
        if(selected){
          const use=b('「'+E.cards[selected].label+'」を切る','confirm','primary');
          foot.append(use,b('選び直す','cancel','quiet'));consolePanel.append(foot);
        }
        const ask=b(E.scenarios[st.scenario].question,'ask','ask-button'+(selected?' quiet':' primary'));
        ask.disabled=!E.canAsk(st);
        if(ask.disabled){ask.setAttribute('aria-describedby','ask-note');const note=el('p','ask-note','再質問の前に、札を１枚使う必要があります。');note.id='ask-note';consolePanel.append(note);}
        const bottom=el('div','ask-actions');
        bottom.append(ask,b(attemptUI?'撤退（ライフ−1）':'撤退','withdraw','quiet'));consolePanel.append(bottom);
      }
      if(ctx)consolePanel.append(foot);
      consolePanel.append(makeHistory());
    }
    if(devTest)consolePanel.append(developerPanel());
    if(warning)consolePanel.append(el('p','message',warning));
    game.append(consolePanel);app.replaceChildren(game);flash='';
    if(ctx){
      const body=game.querySelector('.speech-box p'),next=game.querySelector('[data-action=advance]');
      const updateNext=()=>{
        const label=body.scrollHeight-body.clientHeight-body.scrollTop>3?'続きを読む ↓':'次へ';
        next.textContent=label;
        if(next.dataset.label!=='全文表示 ▸'){next.dataset.label=label;next.setAttribute('aria-label',label)}
      };
      updateNext();body.addEventListener('scroll',updateNext,{passive:true});
      if(typeof ResizeObserver==='function'){
        readingObserver=new ResizeObserver(updateNext);
        readingObserver.observe(body);
      }
      if(animate)revealLine(game,beat.marks,readInstant);
    }
    if(focus)drawFocus(app,focus);
  }
  function advance(skipSeen=false){
    const ctx=beatContext();if(!ctx)return;
    const id=readId(ctx);
    if(skipSeen&&(!id||!readReactions.has(id)))return;
    if(finishReveal()&&!skipSeen)return;
    resumeNotice='';
    const body=app.querySelector('.speech-box p');
    if(!skipSeen&&body&&body.scrollHeight-body.clientHeight-body.scrollTop>3){body.scrollBy({top:Math.max(16,body.clientHeight-12)});return}
    const beat=ctx.beats[cursor];
    if(!skipSeen&&beat)onBeat?.({...beat,kind:ctx.kind,sceneId:st.scenario});
    if(!skipSeen&&cursor+1<ctx.beats.length){cursor++;save();render(true,'advance');return}
    cursor=0;
    if(ctx.kind==='intro'){intro=false;flash='start';announce('聞き込み開始。使う札を選べます。')}
    else if(ctx.kind==='ending'){closing=false;if(isPractice())practiced=true}
    else{
      const old=st;st=E.settle(st);if(st===old)return;
      if(ctx.kind==='reaction'){
        if(id){readReactions.add(id);if(readReactions.size>96)readReactions.delete(readReactions.values().next().value)}
        const delta=st.trust-old.trust;
        flash=delta>=2?'trust':'';
        const changes=[];
        if(delta)changes.push('信頼 '+signed(delta));
        if(!changes.length)changes.push('信頼は変化なし');
        notice=changes.join(' ｜ ');
        announce((notice?notice+'。':'')+'現在の信頼 '+st.trust+'。');
      }else{
        flash=old.pending.success?'truth':st.phase==='ended'?'cutoff':'shift';
        notice=old.pending.success?'':['質問機会が１回減りました。',...(st.trust!==old.trust?['信頼 '+signed(st.trust-old.trust)]:[])].join(' ');
        if(isPractice()&&st.phase==='ended')practiced=true;
        announce(old.pending.success?'本音を聞き出しました。':'聞けませんでした。残りの質問機会 '+st.life+'回。');
      }
    }
    save();render(true,beatContext()?'advance':st.phase==='ended'?(embedded?'finish':series?'series-next':'retry'):E.canPlay(st)?'card':'ask');
  }
  root.addEventListener('click',e=>{
    const n=e.target.closest?.('button[data-action]');
    if(!n)return;
    if(dispatch)dispatch(()=>handleAction(n));else handleAction(n);
  },{signal:events.signal});
  function handleAction(n){
    if(!n.isConnected||n.disabled||finished||destroyed)return;
    const action=n.dataset.action;
    if(action==='start'){devTest=false;start(n.dataset.actor,n.dataset.mode);return}
    if(action==='series'){
      const episode=n.dataset.episode, sequence=chain(episode)?.ids;
      if(!sequence?.length)return;
      devTest=false;series={mode:n.dataset.mode,index:0,results:[],retries:0,...(episode?{episode}:{})};
      seriesDone=false;start(sequence[0],series.mode,{},true);return;
    }
    if(!st)return;
    if(action==='finish'&&embedded&&st.phase==='ended'&&!beatContext()){
      finished=true;n.disabled=true;onFinish?.({...E.summary(st),retries});return;
    }
    if(action==='home'||action==='resume'){showLanding=action==='home';save();render(false,showLanding?'resume':beatContext()?'advance':'');return}
    if(action==='skip'&&isPractice()&&intro){
      // Preserve the terminal result on reload until the player explicitly returns.
      st=E.withdraw(st);practiced=true;showLanding=!embedded;intro=false;closing=false;selected=null;save();render(false,embedded?'finish':'');return;
    }
    if(action==='series-next'&&series&&st.phase==='ended'){
      const sequence=seriesChain().ids;
      if(series.index+1===sequence.length){seriesDone=true;save();render(false,'series');return}
      const result=summaryRow();series={...series,index:series.index+1,results:[...series.results,result],retries:0};start(sequence[series.index],series.mode,{},true);return;
    }
    if((action==='retry'||action==='shuffle')&&st.phase==='ended'&&!beatContext()&&canRetry()){
      if(series)series={...series,retries:series.retries+1};
      if(embedded)retries++;
      start(st.scenario,action==='retry'?st.mode:'random',{...(action==='retry'?{order:st.order,seed:st.seed,shuffleSeed:st.shuffleSeed}:{}),
        rules:st.rules,rulesVersion:st.rulesVersion,config:st.config},!!series);
      return;
    }
    if(action==='analyze'&&devTest){
      const result=E.analyze?.(st),node=app.querySelector('.analysis-result');
      node.textContent=result===undefined?'検証 API が利用できません。':result.possible?'攻略可能。最短 '+result.minCards+'札：'+result.route.map(id=>E.cards[id]?.label??(id==='shuffle'?'シャッフル':'核心を尋ねる')).join(' → '):'この状態・配札では到達不可。';return;
    }
    if(action==='advance'||action==='skip-reaction'){advance(action==='skip-reaction');return}
    if(beatContext()||st.phase!=='ready')return;
    if(action==='redraw'&&E.canShuffle(st)){
      const next=E.shuffle(st);if(!next||next===st)return;
      st=next;selected=null;notice='手札を入れ替えました。';save();render(false,st.actionsLeft?'card':'ask');
      announce(notice+' 残りのシャッフル '+st.shufflesLeft+'回。');return;
    }
    if(action==='card'){
      const id=n.dataset.card;if(!E.canPlay(st,id))return;
      selected=id;save();render();app.querySelector('[data-card="'+id+'"]').focus({preventScroll:true});
      announce('「'+E.cards[id].label+'」を選択。まだ札は使っていません。');
    }
    if(action==='cancel'){selected=null;save();render(false,'card');announce('札の選択を取り消しました。')}
    if(action==='confirm'&&selected){
      const next=E.play(st,selected);if(!next||next===st)return;
      st=next;selected=null;cursor=0;flash='card';save();render(true,'advance');
    }
    if(action==='ask'&&E.canAsk(st)){
      const next=E.ask(st);if(!next||next===st)return;
      st=next;selected=null;cursor=0;save();render(true,'advance');
    }
    if(action==='withdraw'){
      if(attemptUI&&!window.confirm(attemptUI().label+'を1消費して撤退しますか？'))return;
      st=E.withdraw(st);if(isPractice())practiced=true;closing=true;cursor=0;selected=null;save();render(true,'advance');
    }
  }
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&selected&&!beatContext()){
      e.preventDefault();if(embedded)e.stopPropagation();app.querySelector('[data-action=cancel]')?.click()
    }
  },{signal:events.signal});
  if(embedded){
    if(!load(resume)){
      start(scenario,options.mode??'random',options);
      if(resume){resumeNotice='保存されたバトルの版を読み込めなかったため、この聞き込みだけやり直します。';render(false,'advance')}
    }else{warmCutArt(scenery());render(true,'advance')}
  }else{
    try{load(JSON.parse(localStorage.getItem(labSaveKey)))}catch{}
    loadDevDrafts();if(st)warmCutArt(scenery());render(!!st&&!showLanding);
  }
  return {snapshot,destroy(){
    if(destroyed)return;destroyed=true;events.abort();readingObserver?.disconnect();finishReveal();
    if(embedded)shadow.host.remove();
  }};
  }
  const active=new WeakMap();
  window.psychBattle=Object.freeze({
    mount(host,settings={}){
      if(!host?.attachShadow||!Object.hasOwn(E.scenarios,settings.scenario))throw new TypeError('心理バトルの表示先・聞き込みIDが不正です。');
      active.get(host)?.destroy();
      // Put the shadow root on a disposable child so the parent host can be
      // returned to normal (and remounted later) without leaking listeners.
      const wrapper=document.createElement('div');wrapper.className='battle-shell';host.append(wrapper);
      const shadow=wrapper.attachShadow({mode:'open'});
      const style=document.createElement('link');style.rel='stylesheet';
      style.href=new URL('battle.css?v=case-life1',new URL('./',new URL(settings.assetRoot??scriptRoot,scriptRoot))).href;
      const app=document.createElement('section');app.id='app';app.tabIndex=-1;app.setAttribute('aria-label','心理バトル');
      const status=document.createElement('p');status.className='visually-hidden';status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
      wrapper.style.visibility='hidden';
      const revealShell=()=>{
        wrapper.style.visibility='';
        // A save resumed in the middle of an exchange should focus its next
        // action once the shadow stylesheet has revealed the controls.
        (app.querySelector('[data-action="advance"], [data-action="finish"]')??app).focus({preventScroll:true});
      };
      style.addEventListener('load',revealShell,{once:true});
      style.addEventListener('error',revealShell,{once:true});
      shadow.append(style,app,status);
      const controller=createBattle({...settings,app,status,shadow});
      active.set(host,controller);
      return controller;
    }
  });
  const landing=document.querySelector('#landing[data-psych-lab]');
  if(landing)createBattle({landing,app:document.querySelector('#app'),home:document.querySelector('#return-home'),status:document.querySelector('#status')});
})();
