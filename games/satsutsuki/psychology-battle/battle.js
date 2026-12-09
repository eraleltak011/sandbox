'use strict';
(()=>{
  const E=psychState,D=psychDialogue,app=document.querySelector('#app'),home=document.querySelector('#return-home'),status=document.querySelector('#status');
  const meta={
    niina:{name:'ニイナ',place:'志摩探偵事務所',bg:'bg/trial/office.webp',portrait:'cast/niina/neutral.webp'},
    gen:{name:'小野源吉',place:'福引会場',bg:'bg/trial/lottery.webp',portrait:'cast/prize/gen.webp'},
    suzu:{name:'三浦すず',place:'休憩ベンチ',bg:'bg/prize/arcade.webp',portrait:'cast/prize/suzu.webp'},
  };
  const outcomes={success:'本音を２つ取得',cutoff:'聞き込み打ち切り',exhausted:'札切れ',withdrawn:'聞き込みを切り上げた'};
  let st=null, selected=null, cursor=0, intro=true, closing=true, practiced=false, showLanding=true, historyOpen=false,
    shift=null, flash='', notice='', warning='', resumeNotice='', developer=false;
  const revision=D.revision??1, readReactions=new Set();
  const el=(tag,cls='',value='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
  const b=(label,action,cls='')=>{const n=el('button',cls,label);n.type='button';n.dataset.action=action;return n};
  const announce=t=>{status.textContent=t};
  const snapshot=()=>({st,selected,cursor,intro,closing,practiced,showLanding,historyOpen,revision,readReactions:[...readReactions]});
  function save(){
    try{localStorage.setItem(E.saveKey,JSON.stringify(snapshot()));warning=''}
    catch{warning='進行を保存できません。このページを閉じると失われます。'}
  }
  function load(){
    try{
      const raw=JSON.parse(localStorage.getItem(E.saveKey));
      if(!raw)return;
      st=E.clean(raw.st);practiced=raw.practiced===true;
      if(!st)return;
      selected=st.phase==='ready'&&st.hand.includes(raw.selected)?raw.selected:null;
      cursor=Number.isSafeInteger(raw.cursor)?Math.max(0,raw.cursor):0;
      intro=st.phase==='ready'&&!st.used.length&&raw.intro===true;
      closing=raw.closing!==false;
      showLanding=raw.showLanding===true;
      historyOpen=raw.historyOpen===true;
      if(raw.revision===revision&&Array.isArray(raw.readReactions)){
        for(const id of raw.readReactions.slice(-96))if(typeof id==='string'&&id.length<=80)readReactions.add(id);
      }
      const ctx=beatContext();
      if(ctx&&raw.revision!==revision&&['reaction','truth'].includes(ctx.kind)){
        cursor=0;
        resumeNotice='台本が更新されたため、進行中の会話の最初から再開しました。';
      }else cursor=Math.min(cursor,Math.max(0,(ctx?.beats.length??0)-1));
    }catch{}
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
  const cutPath=id=>'art/cut-'+id+'.webp';
  function warmCutArt(actor){for(const id of ['stage','shima',actor])readArt(cutPath(id))}
  function readId(ctx){
    if(ctx?.kind!=='reaction')return '';
    const card=st.pending.card, variant=D.variant?.(st.actor,card,st.pending.prediction);
    return typeof variant==='string'?st.actor+'/'+card+'/'+variant:'';
  }
  const allOf=(kind,...args)=>D[kind]?.(...args)??[];
  function beatContext(){
    if(intro)return {kind:'intro',beats:allOf('intro',st.actor)};
    if(st.phase==='reaction')return {kind:'reaction',beats:allOf('reaction',st.actor,st.pending.card,st.pending.prediction)};
    if(st.phase==='truth')return {kind:'truth',beats:allOf('truth',st.actor,st.stage)};
    if(st.phase==='ended'&&closing)return {kind:'ending',beats:allOf('ending',st.actor,st.result,st.stage)};
    return null;
  }
  function idleBeat(){
    if(st.history.length){
      const last=st.history.at(-1);
      const beats=last.gained?allOf('truth',st.actor,st.stage):allOf('reaction',st.actor,last.card,{position:last.to,overheat:last.overheat});
      if(beats.length)return beats.at(-1);
    }
    return allOf('intro',st.actor).at(-1)??{who:st.actor,text:'……話を聞こう。'};
  }
  function start(actor,mode,opts={}){
    const next=E.start(actor,mode,opts);if(!next)return;
    warmCutArt(actor);
    st=next;selected=null;intro=true;cursor=0;closing=true;showLanding=false;historyOpen=false;shift=null;flash='';notice='';resumeNotice='';save();render(true);
  }
  function gauge(label,kind,current,previous){
    const row=el('div','gauge gauge-'+kind), head=el('div','gauge-heading');
    head.append(el('strong','',label),el('span','gauge-value',String(current)));
    const rail=el('div','gauge-rail');
    rail.setAttribute('aria-hidden','true');
    const fill=el('span','gauge-fill');
    fill.style.setProperty('--value',current*25+'%');
    if(previous!==undefined&&current!==previous){
      fill.style.setProperty('--previous',previous*25+'%');
      fill.classList.add('changed');
    }
    rail.append(fill);
    row.append(head,rail);
    return row;
  }
  function guideStatus(){
    const section=el('section','psych-panel'), title=el('div','psych-heading'), meters=el('div','gauges');
    title.append(el('h2','','相手の状態'),el('span','count','本音 '+st.stage+' / 2'));
    meters.append(gauge('心の近さ','close',st.position.closeness,shift?.closeness),
      gauge('感情の熱','heat',st.position.heat,shift?.heat));
    const goal=st.result?null:E.goal(st);
    const target=goal?'本音の目安：近さ '+goal.closenessMin+(goal.closenessMin===4?'':'以上')+' ／ 熱 '+goal.heatMin+(goal.heatMin===goal.heatMax?'':'–'+goal.heatMax):
      st.stage===2?'本音を２つ取得しました。':'';
    section.append(title,meters);
    if(target)section.append(el('p','goal-text',target));
    return section;
  }
  function makeStage(beat,ctx){
    const art=el('section','stage'+(ctx?.kind==='truth'?' focus':''));art.style.setProperty('--landscape','url("../assets/'+meta[st.actor].bg+'")');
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
    art.dataset.speaker=speaker;
    for(const who of ['shima',st.actor]){
      const speaking=who===speaker, expressive=who==='shima'||who==='niina';
      const pose=expressive&&speaking&&portraitExpressions[who].includes(beat.pose)&&beat.pose!=='neutral'?beat.pose:null;
      const img=el('img','portrait'+(who==='shima'?'':' partner')+(speaking?' speaking':''));
      img.alt='';img.src=expressive?portraitPath(who,'neutral','../'):'../assets/'+meta[who].portrait;
      let expressionLoaded=false;
      if(cutting)showArt(cutPath(who),src=>{
        if(!expressionLoaded){img.src=src;img.classList.add('cut-portrait')}
      });
      if(pose)showArt(portraitPath(who,pose,'../'),src=>{
        expressionLoaded=true;img.src=src;img.classList.remove('cut-portrait');
      });
      art.append(img);
    }
    if(st.actor!=='niina'&&beat.who==='niina'){
      const inset=el('span','assistant-cut-in');
      const portrait=el('img');
      portrait.alt='';portrait.src=portraitPath('niina','neutral','../');
      showArt(portraitPath('niina',beat.pose,'../'),src=>{portrait.src=src});
      inset.append(portrait);art.append(inset);
    }
    art.append(el('span','scene-label',cutting?'札を切る ｜ '+E.cards[st.pending.card].label:meta[st.actor].place+(ctx?.kind==='truth'?' ｜ 本音':'')));
    const speech=el('div','dialogue speech-box'+(beat.who==='thought'?' thought':''));
    speech.append(el('span','speaker',beat.who==='thought'?'志摩の心の声':beat.who==='shima'?'志摩':meta[beat.who]?.name??'語り'),el('p','',beat.text),el('span','advance-cue visually-hidden','次へ'));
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
      advance();
    });
    art.append(speech);return art;
  }
  function makeHistory(){
    const details=el('details','battle-history');details.open=historyOpen;
    details.addEventListener('toggle',()=>{if(details.isConnected&&historyOpen!==details.open){historyOpen=details.open;save()}});
    details.append(el('summary','','行動履歴（'+st.history.length+'手）'));
    if(!st.history.length){details.append(el('p','','まだ札を使っていません。'));return details}
    const list=el('ol','history');
    for(const h of st.history)list.append(el('li','',E.cards[h.card].label+'：'+h.from.closeness+'・'+h.from.heat+' → '+h.to.closeness+'・'+h.to.heat+(h.gained?' ｜ 本音 '+h.stage:'')+(h.overheat?' ｜ 打ち切り':'')));
    details.append(list);return details;
  }
  function makeAdjustments(){
    const details=el('details','dev-panel');details.open=developer;
    details.addEventListener('toggle',()=>{developer=details.open});
    details.append(el('summary','','開発者向け：配札・数値調整'));
    const seed=el('input');seed.id='dev-seed';seed.type='number';seed.min='0';seed.max='4294967295';seed.placeholder='空欄ならランダム';
    const a=el('label','dev-label','ランダム配札のシード');a.htmlFor=seed.id;
    const order=el('input');order.id='dev-order';order.placeholder='press,joke,boast,listen,soothe,wait';const o=el('label','dev-label','山札順（省略可、６種をカンマ区切り）');o.htmlFor=order.id;
    const config=el('textarea');config.id='dev-config';config.rows=3;config.placeholder='{"initial":{"closeness":1,"heat":3},"handSize":3}';
    const c=el('label','dev-label','初期位置・札の補正・目標など（JSON）');c.htmlFor=config.id;
    const description=el('p','config-note','設定は次のバトルにだけ適用。札ID：listen / wait / press / soothe / joke / boast');
    details.append(a,seed,o,order,c,config,description);
    return details;
  }
  function drawFocus(c,id){
    const n=c.querySelector('[data-action="'+id+'"]');if(n&&!n.disabled)n.focus({preventScroll:true});
  }
  function render(animate=false,focus=''){
    finishReveal();
    home.hidden=!st||showLanding;
    if(showLanding||!st){
      app.replaceChildren(document.querySelector('#landing').content.cloneNode(true));
      if(st){
        const resume=b('前のバトルに戻る','resume','primary resume');
        app.querySelector('.start-choices').prepend(resume);
      }
      if(practiced)app.querySelector('[data-actor="niina"]').textContent='もう一度練習';
      app.querySelector('.landing').append(makeAdjustments());
      if(warning)app.querySelector('.landing').append(el('p','message',warning));
      if(focus)drawFocus(app,focus);return;
    }
    const ctx=beatContext(), beat=ctx?.beats[Math.min(cursor,Math.max(0,ctx.beats.length-1))]??idleBeat();
    const game=el('div','game'), consolePanel=el('section','console');
    game.append(makeStage(beat,ctx),guideStatus());
    const foot=el('div','actions'),hand=el('div','hand');
    if(resumeNotice)consolePanel.append(el('p','message resume-notice',resumeNotice));
    hand.style.gridTemplateColumns='repeat('+Math.max(1,Math.min(3,st.config?.handSize??3))+',minmax(0,1fr))';
    if(st.phase==='ended'&&!ctx){
      consolePanel.append(el('h2','result-title',outcomes[st.result]??'結果'),el('p','result-copy',meta[st.actor].name+' ｜ 本音 '+st.stage+' / 2'));
      if(st.stage){
        const list=el('ol','truth-list');
        for(let i=1;i<=st.stage;i++){
          const lines=allOf('truth',st.actor,i),person=lines.filter(x=>x.who===st.actor);
          list.append(el('li','',(person.length?person:lines).map(x=>x.text).join('')));
        }
        consolePanel.append(list);
      }else consolePanel.append(el('p','result-copy','得られた本音はありません。'));
      foot.append(b('同じ配札でもう一度','retry','primary'),b('新しい配札で試す','shuffle'));
      consolePanel.append(foot,makeHistory(),b('練習相手を選び直す','home','quiet'));
    }else{
      const impact=el('div','impact');impact.append(el('h2','','手札'),el('p','resource','山札 '+st.draw.length+' ｜ 残り '+(st.hand.length+st.draw.length)+'手'));
      consolePanel.append(impact);
      const guidance=st.mode==='fixed'?D.guidance?.(st.actor,st.history.length):'';
      if(guidance&&st.phase==='ready')consolePanel.append(el('p','guidance',guidance));
      if(st.hand.length){
        for(const id of st.hand){
          const card=E.cards[id],tile=b('','card','tile');tile.dataset.card=id;tile.disabled=!!ctx;
          tile.setAttribute('aria-pressed',String(id===selected));
          tile.setAttribute('aria-label',card.label+'。'+card.description);
          tile.append(el('span','sigil',card.icon),el('strong','',card.label));hand.append(tile);
        }
        consolePanel.append(hand);
      }
      if(ctx){
        const go=b(ctx.kind==='truth'?'本音を確認した':'次へ','advance','primary advance-surface');
        go.dataset.label=go.textContent;go.setAttribute('aria-label',go.textContent);foot.append(go);
        if(st.actor==='niina'&&st.phase==='ready')foot.append(b('練習を飛ばす','skip','quiet'));
        if(readReactions.has(readId(ctx)))foot.append(b('既読の反応を飛ばす','skip-reaction','quiet'));
      }else{
        const description=selected?E.cards[selected].description:(notice||'相手の様子を見て、どう話すか選びます。');
        consolePanel.append(el('p','preview',description));
        const use=b(selected?'「'+E.cards[selected].label+'」を切る':'札を切る','confirm','primary');use.disabled=!selected;
        foot.append(use);
        if(selected)foot.append(b('選び直す','cancel','quiet'));
        else foot.append(b('切り上げる','withdraw','quiet'));
      }
      consolePanel.append(foot,makeHistory());
    }
    if(warning)consolePanel.append(el('p','message',warning));
    game.append(consolePanel);app.replaceChildren(game);shift=null;flash='';
    if(ctx&&animate&&typeof revealLine==='function'){
      revealLine(game,beat.marks);
    }
    if(focus)drawFocus(app,focus);
  }
  function advance(skipSeen=false){
    const ctx=beatContext();if(!ctx)return;
    const id=readId(ctx);
    if(skipSeen&&(!id||!readReactions.has(id)))return;
    if(typeof finishReveal==='function'&&finishReveal()&&!skipSeen)return;
    resumeNotice='';
    const body=app.querySelector('.speech-box p');
    if(!skipSeen&&body&&body.scrollHeight-body.clientHeight-body.scrollTop>3){body.scrollBy({top:body.clientHeight-12});return}
    if(!skipSeen&&cursor+1<ctx.beats.length){cursor++;save();render(true,'advance');return}
    cursor=0;
    if(ctx.kind==='intro'){
      intro=false;
      flash='start';
      announce('聞き込み開始。使う札を選べます。');
    }
    else if(ctx.kind==='ending'){closing=false;if(st.actor==='niina')practiced=true}
    else{
      const old=st;st=E.settle(st);if(st===old)return;
      if(ctx.kind==='reaction'){
        if(id){readReactions.add(id);if(readReactions.size>96)readReactions.delete(readReactions.values().next().value)}
        shift=old.position;
        const last=st.history.at(-1);
        flash=last?.overheat?'cutoff':last?.gained?'truth':'shift';
        notice=last?.gained?'本音を１つ得ました。':st.draw.length<old.draw.length?'山札から１枚補充しました。':'';
        announce(last?.overheat?'熱が４を越え、聞き込み打ち切り。':last?.gained?'本音を取得。現在 '+st.stage+' / 2。':'相手の状態が変わりました。近さ '+st.position.closeness+'、熱 '+st.position.heat+'。');
      }
    }
    save();render(true,beatContext()?'advance':ctx.kind==='intro'?'card':'');
  }
  function customOptions(mode){
    const options={};
    if(!developer)return options;
    const seed=document.querySelector('#dev-seed')?.value.trim();
    const order=document.querySelector('#dev-order')?.value.trim();
    const config=document.querySelector('#dev-config')?.value.trim();
    if(seed&&mode==='random'){
      const n=Number(seed);if(!Number.isInteger(n)||n<0||n>4294967295)throw new Error('シードは 0〜4294967295 の整数にしてください。');options.seed=n;
    }
    if(order){
      const values=order.split(/[,、\s]+/).filter(Boolean);
      if(values.length!==E.ids.length||new Set(values).size!==E.ids.length||!values.every(x=>E.ids.includes(x)))throw new Error('山札順は６種類の札IDを１つずつ指定してください。');
      options.order=values;
    }
    if(config){
      const raw=JSON.parse(config),ok=E.safeConfig(raw);
      if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!Object.hasOwn(ok,k)))throw new Error('調整項目のJSONを確認してください。');
      options.config=ok;
    }
    return options;
  }
  document.addEventListener('click',e=>{
    const n=e.target.closest('button[data-action]');if(!n||n.disabled)return;
    const action=n.dataset.action;
    if(action==='start'){
      try{start(n.dataset.actor,n.dataset.mode,customOptions(n.dataset.mode))}
      catch(err){
        const panel=app.querySelector('.dev-panel');
        panel?.querySelector('.message')?.remove();panel?.append(el('p','message',err.message));
      }
      return;
    }
    if(!st)return;
    if(action==='home'||action==='resume'){showLanding=action==='home';save();render(false,showLanding?'resume':beatContext()?'advance':'');return}
    if(action==='skip'&&st.actor==='niina'&&st.phase==='ready'){
      st=E.withdraw(st);practiced=true;showLanding=true;intro=false;closing=false;selected=null;save();render();return;
    }
    if(action==='retry'||action==='shuffle'){
      start(st.actor,action==='retry'?st.mode:'random',{...(action==='retry'?{order:st.order,seed:st.seed}:{}),config:st.config});return;
    }
    if(action==='advance'||action==='skip-reaction'){advance(action==='skip-reaction');return}
    if(beatContext()||st.phase!=='ready')return;
    if(action==='card'){
      const id=n.dataset.card;if(!st.hand.includes(id))return;
      selected=id;save();render();
      app.querySelector('[data-card="'+id+'"]').focus({preventScroll:true});
      announce('「'+E.cards[id].label+'」を選択。まだ札は使っていません。');
    }
    if(action==='cancel'){
      selected=null;save();render();app.querySelector('.hand button')?.focus({preventScroll:true});
      announce('札の選択を取り消しました。');
    }
    if(action==='confirm'&&selected){
      const next=E.play(st,selected);if(!next||next===st)return;
      st=next;selected=null;cursor=0;flash='card';save();render(true,'advance');
    }
    if(action==='withdraw'){st=E.withdraw(st);if(st.actor==='niina')practiced=true;closing=true;cursor=0;save();render(true,'advance')}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&selected&&!beatContext()){
      e.preventDefault();app.querySelector('[data-action=cancel]')?.click();
    }
  });
  load();if(st)warmCutArt(st.actor);render(!!st&&!showLanding);
})();
