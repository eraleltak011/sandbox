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
    shift=null, notice='', warning='', developer=false;
  const el=(tag,cls='',value='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
  const b=(label,action,cls='')=>{const n=el('button',cls,label);n.type='button';n.dataset.action=action;return n};
  const announce=t=>{status.textContent=t};
  const snapshot=()=>({st,selected,cursor,intro,closing,practiced,showLanding,historyOpen});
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
    }catch{}
  }
  const signed=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'±0';
  const effectsOf=id=>E.effect(st,id);
  const effectText=id=>{const e=effectsOf(id);return '近'+signed(e.closeness)+'　熱'+(e.resetHeat?'→0':signed(e.heat))};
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
    st=next;selected=null;intro=true;cursor=0;closing=true;showLanding=false;historyOpen=false;shift=null;notice='';save();render(true);
  }
  const boardPos=p=>({x:10+p.closeness*20,y:90-p.heat*20});
  function makeMarker(label,cls,p){
    const n=el('span',cls,label),q=boardPos(p);
    n.style.setProperty('--x',q.x+'%');n.style.setProperty('--y',q.y+'%');n.setAttribute('aria-hidden','true');return n;
  }
  function drawBoard(prediction){
    const wrap=el('div','board-wrap'), ylabels=el('div','heat-labels'), xlabels=el('div','close-labels'), board=el('div','board');
    const target=E.goal(st),p=st.position;
    board.setAttribute('role','img');
    board.setAttribute('aria-label','心理盤面。現在 近さ'+p.closeness+'・熱'+p.heat+(prediction?'、予定 近さ'+prediction.position.closeness+'・熱'+prediction.rawHeat:''));
    ylabels.setAttribute('aria-hidden','true');xlabels.setAttribute('aria-hidden','true');
    for(let y=4;y>=0;y--){ylabels.append(el('span','',String(y)));for(let x=0;x<5;x++){
      const cell=el('span','cell'+(target&&E.checkGoal(target,{closeness:x,heat:y})?' goal':''));cell.dataset.x=x;cell.dataset.y=y;cell.setAttribute('aria-hidden','true');board.append(cell);
    }}
    for(let x=0;x<=4;x++)xlabels.append(el('span','',String(x)));
    const token=makeMarker('●','token',p);
    if(shift){
      const previous=boardPos(shift);token.style.setProperty('--from-x',previous.x+'%');token.style.setProperty('--from-y',previous.y+'%');token.classList.add('shift');
    }
    board.append(token);
    if(prediction){
      const a=boardPos(p), z=boardPos(prediction.position),same=a.x===z.x&&a.y===z.y;
      if(!same){
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('class','trace');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
        const line=document.createElementNS(svg.namespaceURI,'path');
        line.setAttribute('d','M '+a.x+' '+a.y+' L '+z.x+' '+z.y);
        line.setAttribute('vector-effect','non-scaling-stroke');line.setAttribute('stroke',prediction.overheat?'#ffb7a3':'#ffe3a5');
        line.setAttribute('stroke-width','2.5');line.setAttribute('stroke-dasharray','5 3');
        const angle=Math.atan2(z.y-a.y,z.x-a.x),arrow=document.createElementNS(svg.namespaceURI,'path');
        arrow.setAttribute('d','M '+(z.x-9*Math.cos(angle-.5))+' '+(z.y-9*Math.sin(angle-.5))+' L '+z.x+' '+z.y+' L '+(z.x-9*Math.cos(angle+.5))+' '+(z.y-9*Math.sin(angle+.5)));
        arrow.setAttribute('fill','none');arrow.setAttribute('stroke',prediction.overheat?'#ffb7a3':'#ffe3a5');arrow.setAttribute('stroke-width','1.35');
        svg.append(line,arrow);board.append(svg);
      }
      board.append(makeMarker(prediction.overheat?'!':'◇','ghost'+(same?' still':'')+(prediction.overheat?' cutoff':''),prediction.position));
    }
    wrap.append(ylabels,board,xlabels);
    return wrap;
  }
  function makeStage(beat,ctx){
    const art=el('section','stage'+(ctx?.kind==='truth'?' focus':''));art.style.setProperty('--landscape','url("../assets/'+meta[st.actor].bg+'")');
    for(const who of ['shima',st.actor]){
      const img=el('img','portrait'+(who==='shima'?'':' partner')+(who===beat.who?' speaking':''));
      img.alt='';img.src=who==='shima'||who==='niina'?portraitPath(who,who===beat.who?beat.pose:'neutral','../'):'../assets/'+meta[who].portrait;
      art.append(img);
    }
    art.append(el('span','scene-label',meta[st.actor].place+(ctx?.kind==='truth'?' ｜ 本音':'')));
    const speech=el('div','dialogue speech-box');
    speech.append(el('span','speaker',beat.who==='thought'?'志摩の心の声':beat.who==='shima'?'志摩':meta[beat.who]?.name??'語り'),el('p','',beat.text),el('span','advance-cue visually-hidden','次へ'));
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
    const ctx=beatContext(), beat=ctx?.beats[Math.min(cursor,Math.max(0,ctx.beats.length-1))]??idleBeat(),
      predicted=!ctx&&selected?E.preview(st,selected):null;
    const game=el('div','game'), psych=el('section','psych-panel'), consolePanel=el('section','console');
    game.append(makeStage(beat,ctx));
    const title=el('div','psych-heading');
    title.append(el('h2','','心理盤面'),el('span','count','本音 '+st.stage+' / 2'));
    psych.append(title,el('p','axes','横：心の近さ　縦：感情の熱'));
    const target=E.goal(st);
    psych.append(el('p','current-coordinates','● 現在：近さ '+st.position.closeness+' ／ 熱 '+st.position.heat),drawBoard(predicted),el('p','goal-text',target?'目標：近さ '+target.closenessMin+'–4 ／ 熱 '+target.heatMin+'–'+target.heatMax:'目標達成'));
    game.append(psych);
    const foot=el('div','actions'),hand=el('div','hand');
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
          tile.setAttribute('aria-label',card.label+' '+effectText(id)+'。'+card.description);
          tile.append(el('span','sigil',card.icon),el('strong','',card.label),el('span','',effectText(id)));hand.append(tile);
        }
        consolePanel.append(hand);
      }
      if(ctx){
        const go=b(ctx.kind==='truth'?'本音を確認した':'次へ','advance','primary advance-surface');
        go.dataset.label=go.textContent;go.setAttribute('aria-label',go.textContent);foot.append(go);
        if(st.actor==='niina'&&st.phase==='ready')foot.append(b('練習を飛ばす','skip','quiet'));
      }else{
        const description=predicted?'近 '+predicted.position.closeness+'・熱 '+predicted.rawHeat+
          (predicted.overheat?'：打ち切り':predicted.willGain?'：本音を１つ取得':''):(notice||'札を選ぶと、移動先を確認できます。');
        consolePanel.append(el('p','preview'+(predicted?.overheat?' cutoff':predicted?.willGain?' gain':''),description));
        const use=b(selected?E.cards[selected].label+'を切る':'札を切る','confirm','primary');use.disabled=!predicted;
        foot.append(use);
        if(selected)foot.append(b('選び直す','cancel','quiet'));
        else foot.append(b('切り上げる','withdraw','quiet'));
      }
      consolePanel.append(foot,makeHistory());
    }
    if(warning)consolePanel.append(el('p','message',warning));
    game.append(consolePanel);app.replaceChildren(game);shift=null;
    if(ctx&&animate&&typeof revealLine==='function'){
      revealLine(game,beat.marks);
    }
    if(focus)drawFocus(app,focus);
  }
  function advance(){
    if(typeof finishReveal==='function'&&finishReveal())return;
    const ctx=beatContext();if(!ctx)return;
    const body=app.querySelector('.speech-box p');
    if(body&&body.scrollHeight-body.clientHeight-body.scrollTop>3){body.scrollBy({top:body.clientHeight-12});return}
    if(cursor+1<ctx.beats.length){cursor++;save();render(true,'advance');return}
    cursor=0;
    if(ctx.kind==='intro')intro=false;
    else if(ctx.kind==='ending'){closing=false;if(st.actor==='niina')practiced=true}
    else{
      const old=st;st=E.settle(st);if(st===old)return;
      if(ctx.kind==='reaction'){
        shift=old.position;
        const last=st.history.at(-1);
        notice=last?.gained?'本音を１つ得ました。':st.draw.length<old.draw.length?'山札から１枚補充しました。':'';
        announce(last?.overheat?'熱が４を越え、聞き込み打ち切り。':last?.gained?'本音を取得。現在 '+st.stage+' / 2。':'心理位置を更新。近さ '+st.position.closeness+'、熱 '+st.position.heat+'。');
      }
    }
    save();render(true,beatContext()?'advance':'');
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
    if(action==='advance'){advance();return}
    if(beatContext()||st.phase!=='ready')return;
    if(action==='card'){
      const id=n.dataset.card;if(!E.preview(st,id))return;
      selected=id;const prediction=E.preview(st,id);save();render();
      app.querySelector('[data-card="'+id+'"]').focus({preventScroll:true});
      announce(E.cards[id].label+'。予定：近さ '+prediction.position.closeness+'、熱 '+prediction.rawHeat+(prediction.overheat?'。打ち切りになります。':prediction.willGain?'。本音を得られます。':'。'));
    }
    if(action==='cancel'){selected=null;save();render();app.querySelector('.hand button')?.focus({preventScroll:true})}
    if(action==='confirm'&&selected){
      const next=E.play(st,selected);if(!next||next===st)return;
      st=next;selected=null;cursor=0;save();render(true,'advance');
    }
    if(action==='withdraw'){st=E.withdraw(st);if(st.actor==='niina')practiced=true;closing=true;cursor=0;save();render(true,'advance')}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&selected&&!beatContext()){
      e.preventDefault();app.querySelector('[data-action=cancel]')?.click();
    }
  });
  load();render(!!st&&!showLanding);
})();
