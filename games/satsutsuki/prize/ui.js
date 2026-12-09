'use strict';
(()=>{
  const story=prizeStory, model=prizeState, $=s=>document.querySelector(s);
  const nextButton=$('.advance-surface'), cutButton=$('[data-act="confirm"]'), backButton=$('[data-act="back"]');
  const solveButton=$('[data-act="deduce:submit"]');
  const panel=$('#menu-panel'), speech=$('#line'), modes=$('#modes'), body=$('.body-panel');
  const stageProp=$('.stage-prop'), propDialog=$('#prop-dialog'), cutFx=$('.cut-effect');
  const settings=$('.tools details'), settingsToggle=settings.querySelector('summary');
  const records=['stock','journal','people','log'];
  const icons={joke:'◜',soothe:'✿',cry:'◈',apologize:'◒',boast:'✦'};
  let st=model.fresh(), menu='', record='', pending='', notice='', cutTimer=0, noteTimer=0, propFocus=null, arriving=false, drawnDialogue='', recordResume=null;
  const saveConflict=$('#save-conflict'), saveWarning=$('#save-warning');
  let savedSnapshot=null;
  function showSaveWarning(failed){
    const message=failed?'このブラウザでは進行を保存できません。画面を閉じると未保存の進行は失われます。':'';
    if(saveWarning.textContent!==message)saveWarning.textContent=message;
    saveWarning.hidden=!failed;
  }
  try{savedSnapshot=localStorage.getItem(model.saveKey);}
  catch{showSaveWarning(true);}
  try{st=model.clean(JSON.parse(savedSnapshot));}catch{}
  function hasNewerSave(){
    let changed=false;
    try{changed=localStorage.getItem(model.saveKey)!==savedSnapshot;}catch{}
    saveConflict.hidden=!changed;
    return changed;
  }
  window.addEventListener('storage',event=>{
    if(event.storageArea===localStorage&&(event.key===model.saveKey||event.key===null))hasNewerSave();
  });
  const name=id=>story.people[id]?.name??'語り';
  const el=(tag,text,cls)=>{
    const n=document.createElement(tag);
    if(text)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  };
  function setAttr(n,k,value){if(n.getAttribute(k)!==value)n.setAttribute(k,value);}
  function save(){
    const snapshot=JSON.stringify(st);
    try{
      localStorage.setItem(model.saveKey,snapshot);
      savedSnapshot=snapshot;
      showSaveWarning(false);
    }catch{showSaveWarning(true);}
  }
  function pick(id,label,note='',done=false,disabled=false,doneLabel='確認済み'){
    const n=el('button');
    n.type='button';n.dataset.act=id;n.disabled=disabled;
    n.append(el('strong',label));
    if(done)n.append(el('small','✓ '+doneLabel,'done'));
    if(note)n.append(el('small',note));
    return n;
  }
  function heading(title,help='',close=false){
    const bar=el('div','','section-head'), h=el('h2',title);
    h.tabIndex=-1;bar.append(h);
    if(close)bar.append(pick('back','閉じる'));
    panel.append(bar);
    if(help)panel.append(el('p',help,'help'));
  }
  function card(key,id,spent=false){
    const n=el(id?'button':'div','','card-tile'+(spent?' spent':''));
    if(id){n.type='button';n.dataset.act='pick:'+id;n.setAttribute('aria-pressed',String(id===pending));}
    const mark=el('span',icons[key]??'◇','sigil');mark.setAttribute('aria-hidden','true');
    n.append(mark,el('strong',story.cards[key][0]));
    if(spent)n.append(el('small','使用済み'));
    return n;
  }
  const portraitSrc=(id,pose='neutral')=>{
    const featured={niina:{queueSign:'cast/niina/queue-sign.webp'},shima:{checkWatch:'cast/shima/check-watch.webp'}}[id]?.[pose];
    const art=featured??story.people[id]?.portrait;
    return art?'../assets/'+art:portraitPath(id,pose,'../');
  };
  function portrait(side,id,pose,speaking){
    const img=$('.portrait.'+side);
    img.hidden=!id;
    img.classList.toggle('is-speaking',!!id&&speaking);
    if(id)setAttr(img,'src',portraitSrc(id,pose));
  }
  function clearCut(){window.clearTimeout(cutTimer);cutFx.hidden=true;}
  function showCut(id){
    const key=id.split(':')[1];
    if(!story.cards[key])return;
    $('.cut-sigil').textContent=icons[key]??'◇';$('.cut-name').textContent=story.cards[key][0];
    $('.cut-tag').textContent=id.startsWith('practice:')?'練習札':'札を切った';
    void cutFx.offsetWidth;cutFx.hidden=false;
    cutTimer=window.setTimeout(clearCut,740);
  }
  let backdropKey='';
  function setBackdrop(background,phone){
    const key=background+'|'+(phone||'');
    if(key===backdropKey)return;
    backdropKey=key;
    const older=$('.art picture'), picture=el('picture');
    picture.hidden=older.hidden;
    if(phone){
      const source=el('source');source.media='(max-width: 640px) and (orientation: portrait)';
      source.srcset='../assets/'+phone;picture.append(source);
    }
    const img=el('img','','bg');img.alt='';picture.append(img);
    older.replaceWith(picture);
    img.src='../assets/'+background;
  }
  function renderProp(id){
    const obj=prizeProps[id];
    stageProp.hidden=!obj;
    if(!obj){delete stageProp.dataset.prop;return;}
    if(stageProp.dataset.prop!==id){
      const img=el('img');img.alt='';
      stageProp.querySelector('img').replaceWith(img);
      img.src='../assets/'+obj.src;
    }
    stageProp.dataset.prop=id;
    stageProp.setAttribute('aria-label',obj.title+'を拡大');
    stageProp.querySelector('span').textContent=obj.title;
  }
  function zoomProp(key,trigger){
    const obj=prizeProps[key];
    if(!obj||propDialog.open)return;
    propFocus=trigger;
    $('#prop-title').textContent=obj.title;
    const img=el('img');img.id='prop-large';img.alt=obj.title;
    $('#prop-large').replaceWith(img);img.src='../assets/'+obj.src;
    $('#prop-description').textContent=obj.description;
    propDialog.showModal();
  }
  propDialog.addEventListener('close',()=>{
    if(propFocus?.isConnected&&!propFocus.hidden)propFocus.focus({preventScroll:true});
    propFocus=null;
  });
  function list(menuName){
    const options=model.actions(st,menuName);
    const cards=options.filter(x=>x.id.startsWith('play:')||/^practice:(joke|soothe|cry|boast|apologize)$/.test(x.id));
    if(cards.length){
      const tray=el('div','','hand-grid');
      for(const x of cards)tray.append(card(x.id.split(':')[1],x.id));
      panel.append(tray);
      if(pending){
        const x=cards.find(x=>x.id===pending);
        if(x)panel.append(el('p',x.label+'：'+x.note,'card-focus'));
      }
    }
    for(const x of options.filter(x=>!cards.includes(x)&&(menuName!=='practice'||x.id!=='practice:exit'))){
      const n=pick(x.id,x.label,x.note,x.done,x.disabled,menuName==='talk'?'会話済み':undefined);
      if(x.id==='ticket:left'||x.id==='ticket:right'){
        const icon=el('img');icon.alt='';icon.src='../assets/'+prizeProps[x.id==='ticket:left'?'ticketFolded':'ticketStraight'].src;
        n.prepend(icon);n.classList.add('ticket-choice');
      }
      panel.append(n);
    }
    if(!options.length)panel.append(el('p','今はこの場所で選べるものがありません。','help'));
    return options.length;
  }
  function renderRecords(){
    if(record==='log'){
      heading('会話ログ',st.backlog.length?'最近読み進めた台詞と地の文です。':'読み進めた台詞と地の文がここに残ります。');
      if(!st.backlog.length)return;
      const list=el('ol','','conversation-log');
      for(const beat of st.backlog){
        const item=el('li','','log-entry');
        item.append(el('strong',name(beat.who)),el('p',beat.text));
        list.append(item);
      }
      panel.append(list);
      return;
    }
    if(record==='journal'){
      heading('捜査手帳',st.files.length?st.files.length+'件の記録':'まだ手帳に登録したものはありません。');
      for(const id of st.files){
        const data=story.files[id];if(!data)continue;
        const row=el('article','','record-entry');
        row.append(el('span','✓ 取得済み　','meta'),el('strong',data.title),el('p',data.body));
        if(prizeProps[data.prop]){
          const btn=pick('zoom:'+data.prop,'画像を拡大');
          btn.classList.add('journal-zoom');btn.setAttribute('aria-haspopup','dialog');row.append(btn);
        }
        panel.append(row);
      }
      return;
    }
    if(record==='people'){
      heading('人物','会った人物だけを掲載。');
      const encountered=new Set(['shima','niina',...st.visited.map(k=>story.locations[k]?.actor).filter(Boolean),...(st.seen??[])]);
      for(const id of encountered){
        const data=story.people[id];if(!data)continue;
        const row=el('article','','record-entry person-entry'), photo=el('img');
        photo.src=portraitSrc(id);photo.alt='';row.append(photo,el('strong',name(id)),el('p',data.bio));
        panel.append(row);
      }
      return;
    }
    heading('本番の手札 '+st.hand.length+'枚','切らなかった札は、人や場所をまたいで持ち越せます。');
    for(const [stack,spent] of [[st.hand,false],[st.spent,true]])if(stack.length){
      if(spent)panel.append(el('p','使用済み','help'));
      const tray=el('div','','hand-grid');for(const id of stack)tray.append(card(id,null,spent));panel.append(tray);
    }
    for(const x of model.actions(st,'stock'))panel.append(pick(x.id,x.label,x.note,x.done,x.disabled));
  }
  function renderPuzzle(){
    const puzzle=st.puzzle, q=story.questions[puzzle.index];
    if(!q)return;
    heading('志摩の推理 '+(puzzle.index+1)+' / '+story.questions.length,'答えを一つと、その根拠を手帳から二つ選ぶ。');
    const choices=el('section','','puzzle-section');choices.append(el('h3',q.prompt));
    for(const x of q.choices){
      const n=pick('deduce:choice:'+x.id,x.label);n.setAttribute('aria-pressed',String(puzzle.choice===x.id));choices.append(n);
    }
    panel.append(choices);
    const proof=el('section','','puzzle-section');proof.append(el('h3','根拠 '+puzzle.selected.length+' / 2'));
    for(const id of st.files){
      const n=pick('deduce:file:'+id,story.files[id].title,story.files[id].body);
      n.setAttribute('aria-pressed',String(puzzle.selected.includes(id)));proof.append(n);
    }
    panel.append(proof);
  }
  function renderPanel(){
    panel.replaceChildren();
    if(record){renderRecords();return;}
    if(st.puzzle){renderPuzzle();return;}
    if(st.practice){
      heading('ニイナと札の練習','練習札は本番の手札に影響しません。');list('practice');return;
    }
    if(st.offerPractice){heading('ニイナの札');list('offer');return;}
    if(st.done){
      heading('第一話　おしまい','捜査手帳や人物は、ここから見返せます。');
      const back=el('a','ゲーム一覧へ');back.href='../../../';panel.append(back);return;
    }
    if(st.opening&&!menu){
      if(model.actions(st,'opening').length){heading('福引券を選ぶ');list('opening');}
      else heading('出かける前に');
      return;
    }
    if(!menu){
      heading(story.locations[st.location].label,'景品が運ばれた場所と、関わった人を確かめる。');
      list('deduce');return;
    }
    const names={inspect:'調べる',talk:'話す',interview:'聞き込み',move:'移動'};
    heading(names[menu]??'自由探索','',true);
    list(menu);
    if(!st.opening&&menu!=='move'){
      for(const x of model.actions(st,'deduce'))panel.append(pick(x.id,x.label,x.note,x.done,x.disabled));
    }
  }
  function render(){
    finishReveal();
    const loc=story.locations[st.location], lines=story.scenes[st.scene]??[], beat=lines[st.line];
    const read=!!beat&&!record&&!arriving, art=$('.art');
    const blackout=beat?.backdrop==='blackout';
    const establishing=beat?.backdrop==='street';
    $('.frame').dataset.blackout=String(blackout);
    art.dataset.mode=record?'record':beat?.who==='thought'||beat?.who==='narrator'?'narration':beat?'speech':'exploration';
    $('.place').hidden=blackout||arriving;
    $('.place').textContent=establishing?'商店街':loc.label;
    $('.art picture').hidden=blackout;
    const background=establishing?'bg/street.webp':loc.bg;
    setBackdrop(background,establishing?null:loc.phoneBg);
    const canStandRight=id=>id==='niina'||(id!=='shima'&&!!story.people[id]?.portrait);
    let prior=null;
    // Keep the last visitor on screen during a reply or narration.
    for(let i=st.line-1;i>=0;i--){
      if(canStandRight(lines[i].who)){prior=lines[i].who;break;}
    }
    const conversationPartner=st.scene==='solveSuzuRecall'?'suzu':loc.actor;
    const other=canStandRight(beat?.who)?beat.who:prior??conversationPartner;
    const scenery=blackout||establishing||arriving;
    portrait('left',scenery?null:'shima',beat?.who==='shima'?beat.pose:'neutral',read&&beat.who==='shima');
    portrait('right',scenery?null:other,beat?.who===other?beat.pose:'neutral',read&&beat.who===other);
    renderProp(read&&!blackout?propAt(lines,st.line):null);
    speech.hidden=!read;panel.hidden=read||arriving;nextButton.hidden=!read;
    cutButton.hidden=!pending||read||!!record;
    const solving=!!st.puzzle&&!record&&!beat;
    solveButton.hidden=!solving;
    solveButton.disabled=!solving||!st.puzzle.choice||st.puzzle.selected.length!==2;
    $('.dock-action').dataset.puzzle=String(solving);
    const choosingCard=!!pending&&!record&&!read;
    $('.dock-action').dataset.cardChoice=String(choosingCard);
    const canBack=record||choosingCard||(!read&&(st.practice||st.offerPractice||st.puzzle||st.done));
    backButton.hidden=!canBack;
    backButton.dataset.act=choosingCard?'cancel-card':'back';
    backButton.textContent=record?'← 戻る':choosingCard?'選び直す':st.practice?'練習を終える':st.offerPractice?'今は試さない':st.puzzle?'探索に戻る':'ゲーム一覧へ';
    modes.hidden=arriving||!!beat||!!record||!!pending||!!st.practice||!!st.offerPractice||!!st.puzzle||st.done;
    modes.dataset.opening=String(!!st.opening);
    for(const b of modes.querySelectorAll('button')){
      b.hidden=!!st.opening&&b.dataset.menu==='interview';
      b.disabled=!modes.hidden&&!model.actions(st,b.dataset.menu).some(x=>!x.disabled);
      b.title=b.disabled?({inspect:'この場所には調べられる物がありません',interview:'この場所に聞き込み相手はいません'}[b.dataset.menu]??''):'';
    }
    const stock=$('[data-menu="stock"]');
    stock.querySelector('strong').textContent=st.hand.length;
    stock.setAttribute('aria-label','本番の手札 '+st.hand.length+'枚');
    for(const n of document.querySelectorAll('[data-menu]'))n.setAttribute('aria-pressed',String((record||menu)===n.dataset.menu));
    $('[data-act="instant"]').setAttribute('aria-pressed',String(instantText));
    $('#feedback').textContent=record?'':notice;
    const guide=prizeGuide({st,lines,menu,record,arriving});
    const guideNode=$('#action-guide');
    guideNode.hidden=!guide;
    if(guideNode.lastElementChild.textContent!==guide)guideNode.lastElementChild.textContent=guide;
    const feedback=solving?st.puzzle.feedback:'';
    const feedbackNode=$('#deduce-feedback');
    feedbackNode.hidden=!feedback;
    if(feedbackNode.textContent!==feedback)feedbackNode.textContent=feedback;
    if(!beat)drawnDialogue='';
    if(read){
      const speaker=blackout?'志摩の語り':name(beat.who);
      const key=st.scene+':'+st.line;
      if(drawnDialogue!==key){
        $('.speaker').textContent=speaker;$('.speech-box p').textContent=beat.text;$('#spoken').textContent=speaker+'：'+beat.text;
      }
      const cues={coldOpen:'事務所へ',officeIntro:'福引券を選ぶ',ticketGoPlan:'会話を終える',ticketGoKnown:'会話を終える',cardsPrompt:'練習するか選ぶ',incident:'調査を始める',arriveStock:'探索を始める',arriveArcade:'探索を始める',deduceReady:'推理の準備へ'};
      const label=st.line===lines.length-1?(cues[st.scene]||'続ける'):'次へ';
      nextButton.dataset.label=label;nextButton.setAttribute('aria-label',label);
      if(drawnDialogue!==key)revealLine($('.lower'),beat.marks);
      drawnDialogue=key;
    }else if(!arriving)renderPanel();
    body.scrollTop=0;
  }
  function focusContent(){
    if(st.scene&&!record)nextButton.focus({preventScroll:true});
    else panel.querySelector('h2')?.focus({preventScroll:true});
  }
  function arrive(){
    const frame=$('.frame'), controls=$('.lower'), caption=$('.arrival-caption');
    const announce=$('.arrival-announcement');
    const label=story.locations[st.location].label;
    const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    arriving=true;
    controls.inert=true;
    frame.dataset.arrival='out';
    caption.hidden=true;
    announce.textContent='';
    window.setTimeout(async()=>{
      render();
      const image=$('.art .bg');
      if(typeof image?.decode==='function'){
        let deadline;
        await Promise.race([image.decode().catch(()=>{}),new Promise(resolve=>{deadline=window.setTimeout(resolve,450);})]);
        window.clearTimeout(deadline);
      }
      caption.querySelector('strong').textContent=label;
      caption.hidden=false;
      frame.dataset.arrival='at';
      announce.textContent=label+'に到着';
      window.setTimeout(()=>{
        arriving=false;
        controls.inert=false;
        delete frame.dataset.arrival;
        caption.hidden=true;
        announce.textContent='';
        render();focusContent();
      },reduced?420:720);
    },reduced?0:215);
  }
  function apply(id){
    const before=st, after=model.reduce(st,id);
    if(!after||after===st||hasNewerSave())return;
    const wasScroll=body.scrollTop;
    const puzzlePick=/^deduce:(choice|file):/.test(id);
    const samePuzzle=before.puzzle&&after.puzzle&&before.puzzle.index===after.puzzle.index;
    const used=after.spent.length>before.spent.length||(before.practice&&after.practice&&after.practice.spent.length>before.practice.spent.length);
    clearCut();st=after;pending='';
    notice=st.scene?'':notice;
    const added=st.files.filter(k=>!before.files.includes(k));
    if(added.length)notice='捜査手帳に「'+added.map(k=>story.files[k].title).join('」「')+'」を記録。';
    else if(used&&id.startsWith('play:'))notice='「'+story.cards[id.split(':')[1]][0]+'」を使用。';
    if(id.startsWith('travel:')||id.startsWith('ticket:')||id==='deduce:exit'||(before.scene==='deduceReady'&&!st.scene)){menu='';record='';}
    if(id==='practice:exit'||id==='practice:decline'){menu='talk';record='';}
    save();
    if(before.location!==after.location){arrive();return;}
    render();
    if(used)showCut(id);
    if(added.length){
      const journal=$('[data-menu="journal"]');
      window.clearTimeout(noteTimer);journal.classList.remove('noted');void journal.offsetWidth;
      journal.classList.add('noted');noteTimer=window.setTimeout(()=>journal.classList.remove('noted'),1200);
    }
    if(puzzlePick&&samePuzzle){
      body.scrollTop=wasScroll;panel.querySelector('[data-act="'+id+'"]')?.focus({preventScroll:true});
    }else if(id==='deduce:submit'&&st.puzzle?.feedback){
      body.scrollTop=wasScroll;
      solveButton.focus({preventScroll:true});
    }else if(id!=='advance'||!st.scene)focusContent();
  }
  function closeRecord(){
    const restore=recordResume;
    record='';recordResume=null;
    render();
    if(restore){
      body.scrollTop=restore.scroll;
      if(!st.scene&&restore.trigger.isConnected){restore.trigger.focus({preventScroll:true});return;}
    }
    focusContent();
  }
  function toggleRecord(kind,trigger){
    if(record===kind){closeRecord();return;}
    if(!record)recordResume={scroll:body.scrollTop,trigger};
    record=kind;render();
    if(kind==='log')body.scrollTop=body.scrollHeight;
    focusContent();
  }
  function closeSettings(restoreFocus=false){
    if(!settings.open)return;
    settings.open=false;
    if(restoreFocus)settingsToggle.focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    if(!settings.contains(event.target))closeSettings();
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!settings.open||propDialog.open||event.defaultPrevented)return;
    event.preventDefault();
    closeSettings(true);
  });
  document.querySelector('main').addEventListener('click',event=>{
    if(arriving)return;
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.menu){
      const m=b.dataset.menu;clearCut();
      if(records.includes(m)){toggleRecord(m,b);return;}
      menu=menu===m?'':m;record='';recordResume=null;pending='';notice='';
      render();focusContent();return;
    }
    const id=b.dataset.act;if(!id)return;
    if(id.startsWith('zoom:')){zoomProp(id==='zoom:stage'?stageProp.dataset.prop:id.slice(5),b);return;}
    if(id==='cancel-card'){
      const previous=pending;pending='';render();
      panel.querySelector('[data-act="pick:'+previous+'"]')?.focus({preventScroll:true});return;
    }
    if(id==='back'){
      if(record){closeRecord();}
      else if(st.practice)apply('practice:exit');
      else if(st.offerPractice)apply('practice:decline');
      else if(st.puzzle)apply('deduce:exit');
      else if(st.done)location.href='../../../';
      else{menu='';pending='';render();focusContent();}
      return;
    }
    if(id==='reload-save'){location.reload();return;}
    if(id==='reset'){
      if(hasNewerSave()||!confirm('「消えた一等賞」の進行だけを最初に戻します。夜灯のセーブは残ります。')||hasNewerSave())return;
      clearCut();drawnDialogue='';recordResume=null;st=model.fresh();menu='';record='';pending='';notice='';closeSettings();save();render();focusContent();return;
    }
    if(id==='instant'){toggleInstant(b);closeSettings(true);return;}
    if(id==='advance'&&finishReveal())return;
    if(id.startsWith('pick:')){
      const option=id.slice(5);
      if(!model.actions(st,st.practice?'practice':'interview').some(x=>x.id===option&&!x.disabled))return;
      pending=pending===option?'':option;render();
      panel.querySelector('[data-act="'+id+'"]')?.focus();return;
    }
    if(id==='confirm'){if(pending)apply(pending);return;}
    apply(id);
  });
  render();
})();
