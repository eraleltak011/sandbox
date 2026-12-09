'use strict';
(()=>{
  const E=psychState,D=psychDialogue,app=document.querySelector('#app'),home=document.querySelector('#return-home'),status=document.querySelector('#status');
  const meta={
    niina:{name:'ニイナ',place:'志摩探偵事務所',bg:'bg/trial/office.webp',portrait:'cast/niina/neutral.webp'},
    gen:{name:'小野源吉',place:'福引会場',bg:'bg/trial/lottery.webp',portrait:'cast/prize/gen.webp'},
    suzu:{name:'三浦すず',place:'休憩ベンチ',bg:'bg/prize/arcade.webp',portrait:'cast/prize/suzu.webp'},
    wataru:{name:'中原航',place:'片づけ場',bg:'bg/prize/stock.webp',portrait:'cast/prize/wataru.webp'},
  };
  const sequence=['gen','suzu','wataru'];
  const actorDetails=id=>E.characters[id]??meta[id]??{};
  const scenery=()=>E.scenarios[st.scenario]??{};
  const outcomes={success:'本音を聞き出した',failed:'聞き込みは不成立',withdrawn:'聞き込みを切り上げた'};
  const reasons={truth:'本音を得ました。',lives:'踏み込んで尋ねる機会を使い切りました。','no-cards':'立て直す札が残っていません。',withdrawal:'自分から聞き込みを切り上げました。'};
  const label=id=>E.states[id]?.label??id;
  const scenarioName=id=>actorDetails(E.scenarios[id].actor).name??id;
  let st=null, selected=null, cursor=0, intro=true, closing=true, practiced=false, showLanding=true, historyOpen=false,
    flash='', notice='', warning='', resumeNotice='', developer=false, series=null, seriesDone=false;
  const revision=D.revision??1, readReactions=new Set();
  const el=(tag,cls='',value='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
  const b=(value,action,cls='')=>{const n=el('button',cls,value);n.type='button';n.dataset.action=action;return n};
  const announce=t=>{status.textContent=t};
  const dialogContext=(action=st.pending)=>({
    ...action,sceneId:st.scenario,history:st.history,lives:action?.lifeAfter??st.life,failures:st.failures,
    previousCard:action?.type==='card'?st.used.slice(0,st.used.lastIndexOf(action.card)).at(-1):st.used.at(-1),
  });
  function snapshot(){return {st,selected,cursor,intro,closing,practiced,showLanding,historyOpen,revision,readReactions:[...readReactions],series,seriesDone}}
  function save(){
    try{localStorage.setItem(E.saveKey,JSON.stringify(snapshot()));warning=''}
    catch{warning='進行を保存できません。このページを閉じると失われます。'}
  }
  function validateSeries(raw){
    if(!raw||!['fixed','random'].includes(raw.mode)||!Number.isInteger(raw.index)||raw.index<0||raw.index>2
      ||sequence[raw.index]!==st.scenario||!Array.isArray(raw.results)||raw.results.length!==raw.index)return null;
    const results=raw.results.map((r,i)=>r&&r.scenario===sequence[i]&&Object.hasOwn(outcomes,r.result)?{
      scenario:r.scenario,result:r.result,reason:Object.hasOwn(reasons,r.reason)?r.reason:null,
      life:Number.isInteger(r.life)?Math.max(0,Math.min(2,r.life)):0,
    }:null);
    return results.includes(null)?null:{mode:raw.mode,index:raw.index,results};
  }
  function load(){
    try{
      const raw=JSON.parse(localStorage.getItem(E.saveKey));if(!raw)return;
      st=E.clean(raw.st);practiced=raw.practiced===true;if(!st)return;
      selected=st.phase==='ready'&&st.hand.includes(raw.selected)?raw.selected:null;
      cursor=Number.isSafeInteger(raw.cursor)?Math.max(0,raw.cursor):0;
      intro=st.phase==='ready'&&!st.history.length&&raw.intro===true;
      closing=raw.closing!==false;showLanding=raw.showLanding===true;historyOpen=raw.historyOpen===true;
      series=validateSeries(raw.series);seriesDone=!!series&&series.index===2&&st.phase==='ended'&&raw.seriesDone===true;
      if(raw.revision===revision&&Array.isArray(raw.readReactions)){
        for(const id of raw.readReactions.slice(-96))if(typeof id==='string'&&id.length<=120)readReactions.add(id);
      }
      const ctx=beatContext();
      if(ctx&&raw.revision!==revision&&['reaction','question'].includes(ctx.kind)){
        cursor=0;resumeNotice='台本が更新されたため、進行中の会話の先頭から再開しました。';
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
  function warmCutArt(actor){for(const id of ['stage','shima',...(actor==='wataru'?[]:[actor])])readArt(cutPath(id))}
  const allOf=(kind,...args)=>D[kind]?.(...args)??[];
  function readId(ctx){
    if(ctx?.kind!=='reaction')return '';
    const card=st.pending.card,variant=D.variant?.(st.actor,card,dialogContext());
    return typeof variant==='string'?st.scenario+'/'+card+'/'+variant:'';
  }
  function beatContext(){
    if(intro)return {kind:'intro',beats:allOf('intro',st.actor,st.scenario)};
    if(st.phase==='reaction')return {kind:'reaction',beats:allOf('reaction',st.actor,st.pending.card,dialogContext())};
    if(st.phase==='question')return {kind:'question',beats:allOf('question',st.actor,dialogContext())};
    if(st.phase==='ended'&&closing){
      const beats=allOf('ending',st.actor,st.result,dialogContext(st.history.at(-1)));
      if(beats.length)return {kind:'ending',beats};
    }
    return null;
  }
  function idleBeat(){
    const last=st.history.at(-1);
    if(st.phase==='ended'){
      const finish=allOf('ending',st.actor,st.result,dialogContext(last));
      if(finish.length)return finish.at(-1);
      const beats=last?.type==='question'?allOf('question',st.actor,dialogContext(last)):[];
      if(beats.length)return beats.at(-1);
    }
    return D.idle?.(st.actor,st.psyche,dialogContext(last))??allOf('intro',st.actor,st.scenario).at(-1)??{who:st.actor,text:'……話を聞こう。'};
  }
  function start(scenario,mode,opts={},keepSeries=false){
    const next=E.start(scenario,mode,opts);if(!next)return;
    if(!keepSeries){series=null;seriesDone=false}
    warmCutArt(next.actor);
    st=next;selected=null;intro=true;cursor=0;closing=true;showLanding=false;historyOpen=false;flash='';notice='';resumeNotice='';save();render(true);
  }
  function guideStatus(){
    const section=el('section','psych-panel'),title=el('div','psych-heading'),meter=el('div','life-line');
    const state=el('strong','psyche-label',label(st.psyche));state.dataset.psyche=st.psyche;
    title.append(el('h2','','相手の心理'),state);
    const token=el('span','life-pips');token.setAttribute('aria-hidden','true');
    const max=st.config?.life??2, chance=st.phase==='question'?st.pending.lifeBefore:st.life;
    for(let i=0;i<max;i++)token.append(el('i',i<chance?'available':'','◆'));
    meter.append(el('strong','','質問機会'),token,el('span','life-count',chance+' / '+max));
    meter.setAttribute('aria-label','残りの質問機会 '+chance+'回');
    section.append(title,meter);
    if(series)section.append(el('p','series-position','連続試遊 '+(series.index+1)+' / '+sequence.length+' 戦'));
    return section;
  }
  function makeStage(beat,ctx){
    const revealingTruth=ctx?.kind==='question'&&st.pending?.success&&beat.who===st.actor;
    const art=el('section','stage'+(revealingTruth?' focus':''));art.style.setProperty('--landscape','url("../assets/'+(scenery().background??meta[st.actor]?.bg??'bg/trial/office.webp')+'")');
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
      img.alt='';img.src=expressive?portraitPath(who,'neutral','../'):'../assets/'+(actorDetails(who).portrait??meta[who]?.portrait??'cast/shima/neutral.webp');
      let expressionLoaded=false;
      if(cutting&&who!=='wataru')showArt(cutPath(who),src=>{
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
    art.append(el('span','scene-label',cutting?'札を切る ｜ '+E.cards[st.pending.card].label:(scenery().place??meta[st.actor]?.place??'聞き込み')+(ctx?.kind==='question'?(revealingTruth?' ｜ 本音':' ｜ 核心を尋ねる'):'')));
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
      advance();
    });
    art.append(speech);return art;
  }
  function recordText(h){
    const changed=label(h.from)+(h.to&&h.to!==h.from?' → '+label(h.to):'');
    if(h.type==='question')return '核心を尋ねる：'+(h.success?'本音を聞き出した':'聞けなかった')+' ｜ '+changed+' ｜ 機会 '+h.lifeAfter+'回';
    if(h.type==='withdraw')return '撤退：'+changed;
    return (E.cards[h.card]?.label??'札')+'：'+changed;
  }
  function makeHistory(){
    const details=el('details','battle-history');details.open=historyOpen;
    details.addEventListener('toggle',()=>{if(details.isConnected&&historyOpen!==details.open){historyOpen=details.open;save()}});
    details.append(el('summary','','行動履歴（'+st.history.length+'件）'));
    if(!st.history.length){details.append(el('p','','まだ行動していません。'));return details}
    const list=el('ol','history');
    for(const h of st.history)list.append(el('li','',recordText(h)));
    details.append(list);return details;
  }
  function makeAdjustments(){
    const details=el('details','dev-panel');details.open=developer;
    details.append(el('summary','','開発者向け：配札・心理ルール調整（攻略情報あり）'));
    const field=(tag,id,labelText,placeholder)=>{
      const title=el('label','dev-label',labelText);title.htmlFor=id;
      const input=el(tag);input.id=id;input.placeholder=placeholder;details.append(title,input);return input;
    };
    const seed=field('input','dev-seed','ランダム配札のシード','空欄ならランダム');seed.type='number';seed.min='0';seed.max='4294967295';
    field('input','dev-order','山札順（省略可、６種をカンマ区切り）','press,joke,boast,listen,soothe,wait');
    const config=field('textarea','dev-config','心理ルール上書き（JSON）','{"initial":"neutral","success":["resolve"]}');
    config.rows=3;
    details.append(el('p','config-note','カードID：listen / wait / press / soothe / joke / boast。設定は次の個別試遊から適用。連続試遊は既定ルール。'));
    const inspector=el('label','dev-label dev-confirm'),check=el('input');check.id='dev-inspector';check.type='checkbox';check.checked=developer;
    inspector.append(check,document.createTextNode(' このセッションだけバトル中に検証ツールを表示'));details.append(inspector);
    check.addEventListener('change',()=>{developer=check.checked});
    return details;
  }
  function developerPanel(){
    const panel=el('details','dev-panel game-dev');panel.append(el('summary','','開発者用データ（攻略情報あり）'));
    const rows=el('dl','dev-info'),info=(name,text)=>rows.append(el('dt','',name),el('dd','',String(text)));
    const scenario=E.scenarios[st.scenario],resolved=st.config??{};
    info('人物 / 聞き込みID',st.actor+' / '+st.scenario);
    info('初期 / 現在',(resolved.initial??scenario.initial)+' / '+st.psyche);
    info('成功条件',(resolved.success??scenario.success).join(', '));
    info('失敗時遷移',JSON.stringify(resolved.failure??scenario.failure));
    info('シード / 配札順',(st.seed??'固定')+' / '+st.order.join(', '));
    info('質問機会 / 失敗回数',st.life+' / '+st.failures);
    panel.append(rows);
    const table=el('table','dev-table'),head=el('tr');head.append(el('th','','心理状態'),...E.ids.map(id=>el('th','',E.cards[id].label)));table.append(head);
    for(const from of scenario.states){
      const row=el('tr');row.append(el('th','',label(from)));
      for(const id of E.ids){
        const t=E.preview({...st,psyche:from,hand:[id],phase:'ready'},id)?.to;
        row.append(el('td','',t?label(t):'—'));
      }
      table.append(row);
    }
    const wrap=el('div','dev-table-scroll');wrap.append(table);panel.append(wrap);
    panel.append(b('この配札の攻略可能性を検証','analyze','quiet'),el('p','analysis-result'));
    return panel;
  }
  function drawFocus(c,id){
    const n=c.querySelector('[data-action="'+id+'"]');if(n&&!n.disabled)n.focus({preventScroll:true});
  }
  const summaryRow=()=>{
    const out=E.summary?.(st);
    return {scenario:st.scenario,result:out?.result??st.result,reason:out?.reason??st.reason,life:st.life};
  };
  function seriesScreen(){
    const section=el('section','series-results');
    section.append(el('h2','result-title','連続試遊の結果'),el('p','result-copy','源吉 → すず → 航の３戦。戦ごとに手札と質問機会を補充しました。'));
    const rows=el('ol','series-result-list');
    for(const r of [...series.results,summaryRow()]){
      const n=el('li','series-result');n.append(el('strong','',scenarioName(r.scenario)),el('span','',' '+outcomes[r.result]),el('small','',reasons[r.reason]??''));rows.append(n);
    }
    const foot=el('div','actions');
    const again=b('連続でまた遊ぶ','series','primary');again.dataset.mode=series.mode;
    foot.append(again,b('練習相手を選び直す','home','quiet'));section.append(rows,foot);return section;
  }
  function render(animate=false,focus=''){
    finishReveal();
    home.hidden=!st||showLanding;
    if(showLanding||!st){
      app.replaceChildren(document.querySelector('#landing').content.cloneNode(true));
      if(st){
        const resume=b(series?'前の連続試遊に戻る':'前のバトルに戻る','resume','primary resume');
        app.querySelector('.start-choices').prepend(resume);
      }
      if(practiced)app.querySelector('[data-actor="niina"]').textContent='もう一度練習';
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
      if(series){
        foot.append(b(series.index===sequence.length-1?'３戦の結果を見る':'次の聞き込みへ','series-next','primary'));
      }else{
        foot.append(b('同じ配札でもう一度','retry','primary'),b('新しい配札で試す','shuffle'));
      }
      consolePanel.append(foot,makeHistory());
      if(!series)consolePanel.append(b('練習相手を選び直す','home','quiet'));
    }else{
      const impact=el('div','impact');impact.append(el('h2','','手札'),el('p','resource','山札 '+st.draw.length+'枚 ｜ 残り '+(st.hand.length+st.draw.length)+'枚'));
      consolePanel.append(impact);
      const guidance=st.actor==='niina'&&st.phase==='ready'&&!intro&&!st.used.length?D.guidance?.(st.actor,0):'';
      if(guidance)consolePanel.append(el('p','guidance',guidance));
      if(st.hand.length){
        for(const id of st.hand){
          const card=E.cards[id],tile=b('','card','tile');tile.dataset.card=id;tile.disabled=!!ctx;
          tile.setAttribute('aria-pressed',String(id===selected));tile.setAttribute('aria-label',card.label+'。'+card.description);
          tile.append(el('span','sigil',card.icon),el('strong','',card.label));hand.append(tile);
        }
        consolePanel.append(hand);
      }else if(!ctx)consolePanel.append(el('p','guidance','札は残っていません。残っている質問機会は使えます。'));
      if(ctx){
        const go=b('次へ','advance','primary advance-surface');go.dataset.label=go.textContent;go.setAttribute('aria-label',go.textContent);foot.append(go);
        if(st.actor==='niina'&&intro)foot.append(b('練習を飛ばす','skip','quiet'));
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
        bottom.append(ask,b('撤退','withdraw','quiet'));consolePanel.append(bottom);
      }
      if(ctx)consolePanel.append(foot);
      consolePanel.append(makeHistory());
    }
    if(developer)consolePanel.append(developerPanel());
    if(warning)consolePanel.append(el('p','message',warning));
    game.append(consolePanel);app.replaceChildren(game);flash='';
    if(ctx&&animate)revealLine(game,beat.marks);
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
    if(!skipSeen&&cursor+1<ctx.beats.length){cursor++;save();render(true,'advance');return}
    cursor=0;
    if(ctx.kind==='intro'){intro=false;flash='start';announce('聞き込み開始。使う札を選べます。')}
    else if(ctx.kind==='ending'){closing=false;if(st.actor==='niina')practiced=true}
    else{
      const old=st;st=E.settle(st);if(st===old)return;
      if(ctx.kind==='reaction'){
        if(id){readReactions.add(id);if(readReactions.size>96)readReactions.delete(readReactions.values().next().value)}
        flash=old.psyche===st.psyche?'':'shift';
        notice=st.draw.length<old.draw.length?'山札から１枚補充しました。':'';
        announce('現在の心理：'+label(st.psyche)+'。');
      }else{
        flash=old.pending.success?'truth':st.phase==='ended'?'cutoff':'shift';
        notice=old.pending.success?'':'質問機会が１回減りました。';
        if(st.actor==='niina'&&st.phase==='ended')practiced=true;
        announce(old.pending.success?'本音を聞き出しました。':'聞けませんでした。残りの質問機会 '+st.life+'回。');
      }
    }
    save();render(true,beatContext()?'advance':st.phase==='ended'?(series?'series-next':'retry'):st.hand.length?'card':'ask');
  }
  function customOptions(mode){
    const options={};
    const panel=app.querySelector('.landing .dev-panel');
    if(!panel?.open)return options;
    const seed=panel.querySelector('#dev-seed').value.trim(),order=panel.querySelector('#dev-order').value.trim(),config=panel.querySelector('#dev-config').value.trim();
    if(seed&&mode==='random'){
      const n=Number(seed);if(!Number.isInteger(n)||n<0||n>4294967295)throw new Error('シードは 0〜4294967295 の整数にしてください。');options.seed=n;
    }
    if(order){
      const values=order.split(/[,、\s]+/).filter(Boolean);
      if(values.length!==E.ids.length||new Set(values).size!==E.ids.length||!values.every(x=>E.ids.includes(x)))throw new Error('山札順は６種類の札IDを１つずつ指定してください。');
      options.order=values;
    }
    if(config){
      const raw=JSON.parse(config);
      if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('調整項目はJSONオブジェクトにしてください。');
      options.config=raw;
    }
    return options;
  }
  document.addEventListener('click',e=>{
    const n=e.target.closest('button[data-action]');if(!n||n.disabled)return;
    const action=n.dataset.action;
    if(action==='start'){
      try{
        const options=customOptions(n.dataset.mode);
        if(options.config){
          const config=E.safeConfig(n.dataset.actor,options.config);
          if(Object.keys(options.config).some(k=>!Object.hasOwn(config,k)))throw new Error('調整項目を確認してください。利用可能：initial、life、success、failure、transitions。');
          options.config=config;
        }
        start(n.dataset.actor,n.dataset.mode,options);
      }
      catch(err){const panel=app.querySelector('.dev-panel');panel?.querySelector('.message')?.remove();panel?.append(el('p','message',err.message))}
      return;
    }
    if(action==='series'){series={mode:n.dataset.mode,index:0,results:[]};seriesDone=false;start(sequence[0],series.mode,{},true);return}
    if(!st)return;
    if(action==='home'||action==='resume'){showLanding=action==='home';save();render(false,showLanding?'resume':beatContext()?'advance':'');return}
    if(action==='skip'&&st.actor==='niina'&&intro){st=E.withdraw(st);practiced=true;showLanding=true;intro=false;closing=false;selected=null;save();render();return}
    if(action==='series-next'&&series&&st.phase==='ended'){
      if(series.index+1===sequence.length){seriesDone=true;save();render(false,'series');return}
      const result=summaryRow();series={...series,index:series.index+1,results:[...series.results,result]};start(sequence[series.index],series.mode,{},true);return;
    }
    if(action==='retry'||action==='shuffle'){start(st.scenario,action==='retry'?st.mode:'random',{...(action==='retry'?{order:st.order,seed:st.seed}:{}),config:st.config});return}
    if(action==='analyze'&&developer){
      const result=E.analyze?.(st),node=app.querySelector('.analysis-result');
      node.textContent=result===undefined?'検証 API が利用できません。':result.possible?'攻略可能。最短 '+result.minCards+'札：'+result.route.map(id=>E.cards[id]?.label??'核心を尋ねる').join(' → '):'この状態・配札では到達不可。';return;
    }
    if(action==='advance'||action==='skip-reaction'){advance(action==='skip-reaction');return}
    if(beatContext()||st.phase!=='ready')return;
    if(action==='card'){
      const id=n.dataset.card;if(!st.hand.includes(id))return;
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
      st=E.withdraw(st);if(st.actor==='niina')practiced=true;closing=true;cursor=0;selected=null;save();render(true,'advance');
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&selected&&!beatContext()){e.preventDefault();app.querySelector('[data-action=cancel]')?.click()}
  });
  load();if(st)warmCutArt(st.actor);render(!!st&&!showLanding);
})();
