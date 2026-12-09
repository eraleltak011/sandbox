'use strict';
(()=>{
  const model=prizeV2State, story=model.story, $=s=>document.querySelector(s);
  const nextButton=$('.advance-surface'), cutButton=$('[data-act="confirm"]'), backButton=$('[data-act="back"]');
  const deckStart=$('[data-act="deck:start"]'), intelToast=$('#intel-toast');
  const solveButton=$('[data-act="deduce:submit"]');
  const panel=$('#menu-panel'), speech=$('#line'), modes=$('#modes'), body=$('.body-panel');
  const stageProp=$('.stage-prop'), propDialog=$('#prop-dialog'), cutFx=$('.cut-effect');
  const settings=$('.tools details'), settingsToggle=settings.querySelector('summary');
  const records=['stock','journal','people','log'];
  const icons={joke:'◜',soothe:'✿',cry:'◈',apologize:'◒',boast:'✦',flatter:'♧',silence:'☾'};
  let st=model.fresh(), menu='', record='', pending='', notice='', cutTimer=0, propFocus=null, arriving=false, drawnDialogue='', recordResume=null;
  let cutting=false, pendingCardScroll=0, prepTab='case';
  let journalTab='files', logImportant=false, toastTimer=0;
  let queuedEvents=[], shownEvents=[], badges={};
  const intel=()=>model.intel(st);
  const tabs={files:'証拠',notes:'着眼点',questions:'聞き込み状況'};
  const activeQuestion=()=>model.questions.find(q=>q.id===st.v2.active?.question);
  const choosingManner=()=>!st.scene&&!!activeQuestion()&&!st.v2.active.card;
  const cycleHint=()=>st.hand.length===1?'残り1枚。使うと、聞き込み終了後に札がそろいます。':
    st.hand.length===0&&st.v2.deck.length?'聞き込みの終了を待っています。':
    '復活まであと'+st.hand.length+'回。';
  const reducedMotion=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const saveConflict=$('#save-conflict'), saveWarning=$('#save-warning');
  let savedSnapshot=null;
  function showSaveWarning(failed){
    const message=failed?'このブラウザでは進行を保存できません。画面を閉じると未保存の進行は失われます。':'';
    if(saveWarning.textContent!==message)saveWarning.textContent=message;
    saveWarning.hidden=!failed;
  }
  try{savedSnapshot=localStorage.getItem(model.saveKey);}
  catch{showSaveWarning(true);}
  let legacyUnread;
  try{legacyUnread=JSON.parse(sessionStorage.getItem(model.saveKey+':journal-unread'));}catch{}
  try{st=model.clean(JSON.parse(savedSnapshot),legacyUnread);}catch{}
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
  function queueIntel(events){
    for(const event of events){
      const match=queuedEvents.find(v=>v.kind===event.kind&&v.title===event.title);
      if(match)match.lines=[...new Set([...match.lines,...event.lines])];
      else queuedEvents.push({...event,lines:[...event.lines]});
    }
    showIntel();
  }
  function updateToast(){
    const compact=window.matchMedia?.('(max-height: 380px) and (orientation: landscape)').matches;
    const first=shownEvents[0];
    const title=shownEvents.map(x=>x.title).filter(Boolean).join(' ／ ');
    if(first)intelToast.dataset.kind=first.kind;
    intelToast.replaceChildren();
    if(!first)return;
    intelToast.append(el('strong',title));
    const lines=shownEvents.flatMap(x=>x.lines);
    if(lines.length)intelToast.append(el('span',compact&&lines.length>1?lines[0]+' ほか'+(lines.length-1)+'件':lines.join(' ／ ')));
  }
  function showIntel(){
    if(!shownEvents.length&&!queuedEvents.length)return;
    const blocked=arriving||cutting||st.puzzle||record||pending||propDialog.open||!stageProp.hidden;
    if(blocked){
      if(shownEvents.length){
        // A displayed notice is already delivered; dismiss it instead of repeating it.
        shownEvents=[];
        clearTimeout(toastTimer);
        updateToast();
      }
      return;
    }
    if(shownEvents.length)return;
    // A fast reader can already have reached a queued destination before the notice is visible.
    const here=story.locations[st.location].label+'：';
    queuedEvents=queuedEvents.flatMap(event=>{
      const lines=event.kind==='destinations'?event.lines.filter(text=>!text.startsWith(here)):event.lines;
      return lines.length?[{...event,lines}]:[];
    });
    shownEvents=queuedEvents.splice(0,1);
    updateToast();
    if(!shownEvents.length)return;
    const entries=shownEvents[0].lines.length;
    toastTimer=setTimeout(()=>{
      shownEvents=[];
      updateToast();
      showIntel();
    },Math.min(4200,2100+entries*450));
  }
  function clearIntelEvents(){
    clearTimeout(toastTimer);
    queuedEvents=[];shownEvents=[];updateToast();
  }
  function oldUnread(kind){
    const ids=intel().unread[kind]??[];
    return new Set([...(badges[kind]??[]),...ids]);
  }
  function badge(label,id){
    const b=$('[data-menu="'+id+'"]'), count=id==='journal'?
      intel().unread.files.length+intel().unread.notes.length+intel().unread.questions.length:intel().unread[id==='interview'?'questions':id==='move'?'destinations':id].length;
    b.dataset.unread=String(count>0);
    b.setAttribute('aria-label',label+(count?'、新着 '+count+'件':''));
  }
  function acknowledge(kind,ids){
    const current=intel().unread[kind]??[];
    const matching=ids===undefined?current:current.filter(id=>ids.includes(id));
    if(!matching.length)return;
    badges[kind]=new Set(matching);
    if(hasNewerSave())return;
    const after=model.readIntel(st,kind,matching);
    if(after&&after!==st){st=after;save();}
  }
  function annotateText(node,beat){
    if(typeof dialogueMarkRuns!=='function'){node.textContent=beat.text;return;}
    for(const run of dialogueMarkRuns(beat.text,beat.marks)){
      node.append(run.tone?el('strong',run.text,'dialogue-mark dialogue-mark-'+run.tone):document.createTextNode(run.text));
    }
  }
  function scopedQuestions(id){
    return intel().questions.filter(q=>q.location===id);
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
  function card(key,id,spent=false,{draft=false,selected=false}={}){
    const n=el(id?'button':'div','','card-tile'+(spent?' spent':''));
    if(id){n.type='button';n.dataset.act=draft?id:'pick:'+id;n.disabled=spent;
      n.setAttribute('aria-pressed',String(draft?selected:id===pending));}
    const mark=el('span',icons[key]??'◇','sigil');mark.setAttribute('aria-hidden','true');
    n.append(mark,el('strong',story.cards[key][0]));
    if(spent)n.append(el('small','休止中'));
    if(draft)n.append(el('small',story.cards[key][1],'deck-description'));
    return n;
  }
  const portraitSrc=(id,pose='neutral')=>{
    const featured={niina:{queueSign:'cast/niina/queue-sign.webp'},shima:{checkWatch:'cast/shima/check-watch.webp'}}[id]?.[pose];
    const art=featured??story.people[id]?.portrait;
    return art?'../assets/'+art:portraitPath(id,pose,'../');
  };
  function replacePortraitImage(previous,src){
    if(previous.getAttribute('src')===src)return previous;
    // An existing img keeps painting its previous source while the new one loads.
    const img=el('img','',previous.className);
    img.alt='';
    img.decoding='async';
    img.addEventListener('error',()=>{img.style.visibility='hidden';},{once:true});
    img.src=src;
    previous.replaceWith(img);
    return img;
  }
  function portrait(side,id,pose,speaking){
    const previous=$('.portrait.'+side);
    const img=id?replacePortraitImage(previous,portraitSrc(id,pose)):previous;
    img.hidden=!id;
    img.classList.toggle('is-speaking',!!id&&speaking);
    if(id)img.dataset.actor=id;else delete img.dataset.actor;
  }
  function renderCastInset(id){
    const inset=$('.cast-inset');
    inset.hidden=!id;
    if(!id){delete inset.dataset.actor;return;}
    if(inset.dataset.actor===id)return;
    inset.dataset.actor=id;
    replacePortraitImage(inset.querySelector('img'),portraitSrc(id));
    inset.querySelector('.cast-name').textContent=name(id);
  }
  function clearCut(){window.clearTimeout(cutTimer);cutFx.hidden=true;}
  function showCut(id){
    const key=id.split(':')[1];
    if(!story.cards[key])return;
    $('.cut-sigil').textContent=icons[key]??'◇';$('.cut-name').textContent=story.cards[key][0];
    $('.cut-tag').textContent=id.startsWith('practice:')?'練習札':'札を切った';
    void cutFx.offsetWidth;cutFx.hidden=false;
    cutting=true;
    cutTimer=window.setTimeout(()=>{
      clearCut();cutting=false;render();focusContent();
    },440);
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
    propDialog.showModal();showIntel();
  }
  propDialog.addEventListener('close',()=>{
    if(propFocus?.isConnected&&!propFocus.hidden)propFocus.focus({preventScroll:true});
    propFocus=null;showIntel();
  });
  const currentCard=()=>pending&&model.actions(st,st.practice?'practice':'interview')
    .find(x=>x.id===pending&&!x.disabled);
  function cardTarget(){return name(st.practice?'niina':(activeQuestion()?.actor??story.locations[st.location].actor));}
  function renderCardConfirm(choice){
    const key=choice.id.split(':')[1];
    const preview=el('section','','card-confirm');
    preview.id='card-confirm';
    const sigil=el('span',icons[key]??'◇','confirm-sigil');
    sigil.setAttribute('aria-hidden','true');
    const copy=el('div','','confirm-copy');
    const h=el('h2',choice.label);
    h.tabIndex=-1;
    const count=st.practice?st.practice.hand.length:st.hand.length;
    const price=el('small','','card-price');
    price.append(el('strong',(st.practice?'練習札':'本番の手札')+' '+count+'枚 → '+(count-1)+'枚'),
      el('span',st.practice?'練習札のみ1枚消費 ／ 本番 '+st.hand.length+'枚のまま':
        '使用すると休止'+(count===1?'。聞き込み後に全札が復活。':'。')));
    copy.append(el('small',(st.practice?'練習札':'呪いの札')+' ／ 相手：'+cardTarget()),h);
    if(!st.practice&&activeQuestion())copy.append(el('small',activeQuestion().label,'card-question'));
    copy.append(el('p',choice.note),price);
    preview.append(sigil,copy);
    panel.append(preview);
  }
  function list(menuName){
    const options=model.actions(st,menuName);
    const cards=options.filter(x=>x.id.startsWith('play:')||/^practice:(joke|soothe|cry|boast|apologize)$/.test(x.id));
    if(menuName==='interview'){
      if(!options.length)panel.append(el('p','今は尋ねられる話題がありません。','help'));
      for(const x of options.filter(x=>x.id.startsWith('ask:'))){
        const row=pick(x.id,x.label,x.note,x.done,x.disabled,'聞き込み済み');
        if(!x.done&&oldUnread('questions').has(x.id.slice(4)))row.append(el('small','新着','new-intel'));
        panel.append(row);
      }
      panel.append(pick('review:questions','全員の聞き込み状況','ほかの場所にいる人の質問と手札を確認する。'));
      return options.length;
    }
    if(cards.length){
      const tray=el('div','','hand-grid');
      for(const x of cards)tray.append(card(x.id.split(':')[1],x.id));
      panel.append(tray);
    }
    for(const x of options.filter(x=>!cards.includes(x)&&(menuName!=='practice'||x.id!=='practice:exit'))){
      const n=pick(x.id,x.label,x.note,x.done,x.disabled,menuName==='talk'?'会話済み':undefined);
      if(x.id==='ticket:left'||x.id==='ticket:right'){
        const icon=el('img');icon.alt='';icon.src='../assets/'+prizeProps[x.id==='ticket:left'?'ticketFolded':'ticketStraight'].src;
        n.prepend(icon);n.classList.add('ticket-choice');
      }
      if(menuName==='move'){
        const loc=story.locations[x.id.slice(7)];
        const thumb=el('img','','place-thumb');
        thumb.alt='';thumb.loading='lazy';thumb.src='../assets/'+loc.bg;
        const copy=el('span','','place-copy');copy.append(...n.children);
        const destId=x.id.slice(7), dest=intel().destinations.find(p=>p.id===destId);
        const ready=scopedQuestions(destId).filter(q=>!q.done);
        const unseen=oldUnread('questions');
        if(ready.length){
          const count=ready.filter(q=>unseen.has(q.id)).length;
          copy.append(el('small',name(loc.actor)+' ｜ 聞ける質問 '+ready.length+'件'+(count?'（新着 '+count+'件）':'')));
        }else if(loc.actor&&dest)copy.append(el('small',name(loc.actor)+' ｜ '+dest.purpose));
        if(dest&&oldUnread('destinations').has(destId))copy.append(el('small','新しい行き先','new-intel'));
        n.classList.add('travel-choice');n.append(thumb,copy);
      }
      panel.append(n);
    }
    if(!options.length)panel.append(el('p','今はこの場所で選べるものがありません。','help'));
    return options.length;
  }
  function renderNotebook(){
    heading('捜査手帳');
    const nav=el('nav','','prep-steps intel-tabs');nav.setAttribute('aria-label','捜査手帳の分類');
    for(const [id,label] of Object.entries(tabs)){
      const tab=pick('journal:'+id,label);
      tab.dataset.journalTab=id;tab.setAttribute('aria-current',journalTab===id?'true':'false');
      tab.dataset.unread=String(intel().unread[id].length>0);
      nav.append(tab);
    }
    panel.append(nav);
    if(journalTab==='notes'){
      const notes=intel().notes;
      if(!notes.length)panel.append(el('p','志摩が整理したことをここで読み返せます。','help'));
      for(const note of notes){
        const row=el('article','','record-entry focus-entry');
        row.append(el('strong',note.title),el('p',note.text));
        if(oldUnread('notes').has(note.id))row.append(el('small','新着','new-intel'));
        panel.append(row);
      }
      return;
    }
    if(journalTab==='questions'){
      const qs=intel().questions;
      if(!st.v2.deck.length){panel.append(el('p','捜査を始めると、聞ける質問を確認できます。','help'));return;}
      panel.append(el('p','聞き込み済み '+Object.keys(st.v2.completed).length+' / '+model.questions.length+' 件','help'));
      const tray=el('div','','hand-grid notebook-hand');
      st.v2.deck.forEach(id=>tray.append(card(id,null,st.v2.resting.includes(id))));
      panel.append(tray,el('p',cycleHint(),'help'));
      for(const [actor,meta] of Object.entries(model.briefing.people)){
        const location=Object.keys(story.locations).find(key=>story.locations[key].actor===actor);
        const qGroup=qs.filter(q=>q.actor===actor), row=el('article','','record-entry question-status');
        row.append(el('strong',name(actor)),el('small',story.locations[location].label));
        for(const q of qGroup){
          const info=el('p');
          info.append(el('small',q.done?'完了':oldUnread('questions').has(q.id)?'新着':'質問可能',q.done?'done':oldUnread('questions').has(q.id)?'new-intel':''),document.createTextNode(q.label));
          row.append(info);
        }
        if(model.questions.filter(q=>q.actor===actor).length>qGroup.length)row.append(el('p','未発見の話題あり','help'));
        if(model.actions(st,'move').some(o=>o.id==='travel:'+location&&!o.disabled))row.append(pick('travel:'+location,story.locations[location].label+'へ移動'));
        panel.append(row);
      }
      return;
    }
    if(!st.files.length)panel.append(el('p','まだ手帳に登録したものはありません。','help'));
    for(const id of st.files){
      const data=story.files[id];if(!data)continue;
      const row=el('article','','record-entry');
      row.append(el('strong',data.title),el('p',data.body));
      if(oldUnread('files').has(id))row.append(el('small','新着','new-intel'));
      if(prizeProps[data.prop]){
        const btn=pick('zoom:'+data.prop,'画像を拡大');
        btn.classList.add('journal-zoom');btn.setAttribute('aria-haspopup','dialog');row.append(btn);
      }
      panel.append(row);
    }
  }
  function renderRecords(){
    if(record==='log'){
      heading('会話ログ',st.backlog.length?'最近読み進めた台詞と地の文です。':'読み進めた台詞と地の文がここに残ります。');
      if(st.backlog.length>=600)panel.append(el('p','過去の記録は直近600件までです。','help'));
      const filter=pick('log:filter',logImportant?'すべての会話を表示':'重要な情報だけ表示');
      filter.setAttribute('aria-pressed',String(logImportant));panel.append(filter);
      const list=el('ol','','conversation-log');
      let lastSection='';
      const append=(beat,current=false)=>{
        if(logImportant&&!beat.focus&&!beat.evidence&&!Object.values(beat.marks??{}).some(array=>array?.length))return;
        const item=el('li','','log-entry'+(current?' current-log-line':''));
        const section=beat.location?[beat.location,beat.question??'',beat.scene??''].join(':'):'';
        if(section&&section!==lastSection){
          const topic=model.questions.find(q=>q.id===beat.question)?.label;
          item.append(el('div',story.locations[beat.location]?.label+(topic?' ｜ '+topic:''),'log-scene'));
        }
        lastSection=section;
        const copy=el('p');annotateText(copy,beat);
        item.append(el('strong',(current?'現在 ｜ ':'')+name(beat.who)),copy);
        if(beat.focus)item.append(el('small','着眼点','new-intel'));
        if(beat.evidence)item.append(el('small','捜査手帳を更新','new-intel'));
        list.append(item);
      };
      for(const beat of st.backlog)append(beat);
      const active=story.scenes[st.scene]?.[st.line];
      if(active)append({...active,location:st.location,scene:st.scene,question:activeQuestion()?.id},true);
      if(list.children.length)panel.append(list);
      else if(logImportant)panel.append(el('p','重要箇所として記録された台詞はまだありません。','help'));
      return;
    }
    if(record==='journal'){renderNotebook();return;}
    if(record==='people'){
      const casePeople=st.opening?{}:model.briefing.people;
      heading('人物',st.opening?'会った人物だけを掲載。':'志摩とニイナ、事件関係者。');
      const encountered=new Set(['shima','niina',...Object.keys(casePeople)]);
      for(const id of encountered){
        const data=story.people[id];if(!data)continue;
        const row=el('article','','record-entry person-entry');
        const photo=el('img');photo.src=portraitSrc(id);photo.alt='';
        row.append(photo,el('strong',name(id)));
        if(casePeople[id]){
          const person=casePeople[id];
          row.append(el('small',person.age+'歳 ｜ '+person.role),el('p',person.impression));
        }else row.append(el('p',data.bio));
        const details=intel().people.filter(note=>note.actor===id);
        if(details.length){
          const notes=el('ul','','discovered-person');
          for(const note of details){
            const node=el('li',note.text);
            if(oldUnread('people').has(note.id))node.append(el('small','新着','new-intel'));
            notes.append(node);
          }
          row.append(notes);
        }
        panel.append(row);
      }
      return;
    }
    heading('本番の札 '+st.hand.length+' / 3 枚',st.v2.deck.length?
      '使った札は休止中。３枚すべて使うと復活します。'+cycleHint():'事件の準備で、持っていく札を３種類選びます。');
    for(const [stack,spent] of [[st.hand,false],[st.spent,true]])if(stack.length){
      panel.append(el('p',spent?'休止中':'使用できる札','help'));
      const tray=el('div','','hand-inventory');
      for(const id of stack){
        const row=el('div','','inventory-entry');row.append(card(id,null,spent),el('p',story.cards[id][1]));
        tray.append(row);
      }
      panel.append(tray);
    }
  }
  function renderPreparation(){
    const brief=model.briefing;
    const titles={case:'事件概要',people:'事件関係者',deck:'札を編成'};
    heading(titles[prepTab]);
    const steps=el('nav','','prep-steps');
    steps.setAttribute('aria-label','捜査準備');
    for(const [tab,label] of Object.entries(titles)){
      const button=pick('prep:'+tab,label);
      if(prepTab===tab)button.setAttribute('aria-current','step');
      steps.append(button);
    }
    panel.append(steps);
    if(prepTab==='case'){
      const briefBox=el('section','','case-brief');
      briefBox.append(el('h3',brief.title),el('p',brief.summary));
      panel.append(briefBox,pick('prep:people','事件関係者を確認する'));
    }else if(prepTab==='people'){
      for(const [id,person] of Object.entries(brief.people)){
        const row=el('article','','record-entry person-entry prep-person'),photo=el('img');
        photo.src=portraitSrc(id);photo.alt='';
        row.append(photo,el('strong',name(id)),el('small',person.age+'歳 ｜ '+person.role),el('p',person.impression));
        panel.append(row);
      }
      panel.append(pick('prep:deck','持っていく札を選ぶ'));
    }else{
      panel.append(el('p','６種類から３種類を選びます。捜査開始後は変更できません。','help'));
      const tray=el('div','','hand-grid deck-grid');
      for(const x of model.actions(st,'prepare').filter(o=>o.id.startsWith('deck:toggle:'))){
        const key=x.id.split(':')[2];
        const button=card(key,x.id,false,{draft:true,selected:st.v2.draft.includes(key)});
        button.disabled=x.disabled;
        tray.append(button);
      }
      panel.append(tray);
    }
  }
  function renderManners(){
    const q=activeQuestion();
    heading(name(q.actor)+'への聞き込み');
    panel.append(el('p',q.label,'interview-question'));
    const group=el('section','','interview-group cursed-group');
    group.append(el('h3','聞き方を選ぶ'),el('p','使える札 '+st.hand.length+' / 3 枚。'+cycleHint(),'help'));
    const tray=el('div','','hand-grid');
    for(const x of model.actions(st,'interview').filter(o=>o.id.startsWith('play:'))){
      tray.append(card(x.id.split(':')[1],x.id,x.disabled));
    }
    group.append(tray);
    panel.append(group);
  }
  function renderLocation(loc){
    const usable=kind=>model.actions(st,kind).filter(x=>!x.disabled);
    const inspect=usable('inspect'), talk=usable('talk'), ask=usable('interview').filter(x=>x.id.startsWith('ask:'));
    const summary=el('dl','','location-summary');
    const row=(term,value)=>{
      const div=el('div');div.append(el('dt',term),el('dd',value));summary.append(div);
    };
    if(loc.actor)row('ここにいる人',name(loc.actor));
    if(inspect.length)row('調べる',inspect.map(x=>x.label).join('、'));
    if(talk.length)row('話す',talk.some(x=>!x.done)?'まだ話していない話題 '+talk.filter(x=>!x.done).length+'件':'会話済みの話題あり');
    if(!st.opening&&loc.actor&&loc.actor!=='niina'){
      const count=model.questions.filter(q=>q.actor===loc.actor&&Object.hasOwn(st.v2.completed,q.id)).length;
      if(ask.length||count)row('聞き込み',(ask.length?'聞ける質問 '+ask.length+'件':'新しい質問はありません')+
        (count?' ／ 聞き込み済み '+count+'件':''));
    }
    panel.append(summary);
  }
  function renderPuzzle(){
    const puzzle=st.puzzle, q=story.questions[puzzle.index];
    if(!q)return;
    heading('志摩の推理 '+(puzzle.index+1)+' / '+story.questions.length,'答えを1つ、根拠を2つ選ぶ。');
    const choices=el('section','','puzzle-section');choices.append(el('h3',q.prompt));
    for(const x of q.choices){
      const n=pick('deduce:choice:'+x.id,x.label);n.setAttribute('aria-pressed',String(puzzle.choice===x.id));choices.append(n);
    }
    panel.append(choices);
    const proof=el('section','','puzzle-section');proof.append(el('h3','根拠 '+puzzle.selected.length+' / 2'));
    for(const id of st.files){
      const n=pick('deduce:file:'+id,story.files[id].title,story.files[id].body);
      n.setAttribute('aria-pressed',String(puzzle.selected.includes(id)));
      const entry=el('div','','proof-entry');entry.append(n);
      const prop=story.files[id].prop;
      if(prizeProps[prop]){
        const zoom=pick('zoom:'+prop,'画像');
        zoom.setAttribute('aria-label',story.files[id].title+'の画像を拡大');
        zoom.setAttribute('aria-haspopup','dialog');
        entry.append(zoom);
      }
      proof.append(entry);
    }
    panel.append(proof);
  }
  const puzzleSelection=$('#deduce-selection');
  function renderPuzzleSelection(solving){
    puzzleSelection.parentElement.hidden=!solving;
    if(!solving)return;
    const p=st.puzzle,q=story.questions[p.index];
    const choice=q.choices.find(x=>x.id===p.choice);
    const summary=el('p','','puzzle-answer');
    summary.append(el('strong','答え '),document.createTextNode(choice?.label??'未選択'));
    const chips=el('div','','proof-chips');
    for(let idx=0;idx<2;idx++){
      const id=p.selected[idx];
      if(!id){chips.append(el('span','根拠 '+(idx+1)+'：未選択'));continue;}
      const chip=el('button');chip.type='button';chip.dataset.act='deduce:file:'+id;chip.dataset.proofChip='true';
      chip.textContent='× '+story.files[id].title;chip.setAttribute('aria-label',story.files[id].title+'の選択を取り消す');
      chips.append(chip);
    }
    puzzleSelection.replaceChildren(summary,chips);
  }
  function renderPanel(){
    panel.replaceChildren();
    if(record){renderRecords();return;}
    const choice=currentCard();
    if(choice){renderCardConfirm(choice);return;}
    if(st.puzzle){renderPuzzle();return;}
    if(model.preparing(st)){renderPreparation();return;}
    if(choosingManner()){renderManners();return;}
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
      else {heading('出かける前に');renderLocation(story.locations[st.location]);}
      return;
    }
    if(!menu){
      const loc=story.locations[st.location];
      heading(loc.label);renderLocation(loc);
      if(model.actions(st,'deduce').some(x=>!x.disabled)){
        const review=el('section','','case-brief');
        review.append(el('h3','推理の前に'),el('p','手帳で証拠や着眼点を見直せます。'),pick('review:notes','着眼点を見直す'));
        panel.append(review);
      }
      list('deduce');return;
    }
    const names={inspect:'調べる',talk:'話す',interview:'聞き込み',move:'移動'};
    const loc=story.locations[st.location];
    heading(menu==='interview'?'聞き込み：'+name(loc.actor):names[menu]??'自由探索',
      menu==='move'?'現在地：'+loc.label:menu==='interview'?'質問を選ぶと、呪いの札で聞き方を決めます。':'',true);
    list(menu);
    if(!st.opening&&menu!=='move'){
      for(const x of model.actions(st,'deduce'))panel.append(pick(x.id,x.label,x.note,x.done,x.disabled));
    }
  }
  let readingGesture=null, suppressReadingClick=0;
  function syncReadingScroll(){
    const remaining=body.scrollHeight-body.clientHeight-body.scrollTop;
    const more=!speech.hidden&&remaining>3;
    const scrolling=more&&!stopReveal;
    nextButton.toggleAttribute('data-reading-more',scrolling);
    const label=stopReveal?'この一言を全文表示':scrolling?'続きを読む':nextButton.dataset.label;
    if(!speech.hidden)setAttr(nextButton,'aria-label',label);
  }
  function advanceReading(){
    if(arriving||cutting||record||speech.hidden||propDialog.open)return;
    if(finishReveal()){syncReadingScroll();return;}
    if(body.scrollHeight-body.clientHeight-body.scrollTop>3){
      body.scrollTop+=Math.max(32,body.clientHeight-30);
      syncReadingScroll();
      return;
    }
    apply('advance');
  }
  speech.addEventListener('pointerdown',event=>{
    readingGesture=event.isPrimary?{id:event.pointerId,x:event.clientX,y:event.clientY,top:body.scrollTop}:null;
    suppressReadingClick=0;
  });
  function movedReadingGesture(event){
    const g=readingGesture;
    return g&&g.id===event.pointerId&&
      (Math.hypot(event.clientX-g.x,event.clientY-g.y)>9||Math.abs(body.scrollTop-g.top)>3);
  }
  speech.addEventListener('pointermove',event=>{
    if(movedReadingGesture(event))suppressReadingClick=performance.now()+500;
  });
  speech.addEventListener('pointerup',event=>{
    if(movedReadingGesture(event))suppressReadingClick=performance.now()+500;
    readingGesture=null;
  });
  speech.addEventListener('pointercancel',()=>{
    readingGesture=null;suppressReadingClick=performance.now()+500;
  });
  speech.addEventListener('click',event=>{
    if(suppressReadingClick>performance.now()||(window.getSelection()?.type==='Range'))return;
    if(event.target.closest('button,a,input'))return;
    advanceReading();
  });
  body.addEventListener('scroll',syncReadingScroll,{passive:true});
  window.addEventListener('resize',syncReadingScroll);
  // The shared reader updates the button when the typewriter effect finishes.
  if(typeof MutationObserver==='function'){
    new MutationObserver(syncReadingScroll).observe(nextButton,{attributes:true,attributeFilter:['data-label']});
  }
  if(typeof ResizeObserver==='function'){
    const ro=new ResizeObserver(syncReadingScroll);
    ro.observe(body);ro.observe(speech);
  }
  function render(){
    const loc=story.locations[st.location], lines=story.scenes[st.scene]??[], beat=lines[st.line];
    const read=!!beat&&!record&&!arriving&&!cutting, art=$('.art');
    const preparing=model.preparing(st)&&!record;
    const blackout=beat?.backdrop==='blackout';
    const establishing=beat?.backdrop==='street';
    $('.frame').dataset.blackout=String(blackout);
    $('.frame').toggleAttribute('data-intel-open',record==='journal');
    $('.frame').toggleAttribute('data-deck-building',model.preparing(st)&&prepTab==='deck');
    const focus=read&&!!beat.focus&&!st.investigation.notes.includes(beat.focus);
    art.toggleAttribute('data-focus',focus);
    speech.toggleAttribute('data-focus',focus);
    $('.focus-tag').hidden=!focus;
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
    const conversationPartner=({solveSuzuRecall:'suzu',solveShima:'gen'})[st.scene]??loc.actor;
    const other=canStandRight(beat?.who)?beat.who:prior??conversationPartner;
    const scenery=blackout||establishing||arriving;
    const layout=!scenery&&beat?prizeCastLayout(lines,st.line,loc.actor,story.people):null;
    const left=layout?.left??'shima', right=layout?.right??other;
    portrait('left',scenery?null:left,beat?.who===left?beat.pose:'neutral',read&&beat.who===left);
    portrait('right',scenery?null:right,beat?.who===right?beat.pose:'neutral',read&&beat.who===right);
    renderCastInset(layout?.inset);
    renderProp(read&&!blackout?propAt(lines,st.line):null);
    speech.hidden=!read;panel.hidden=read||arriving||cutting;nextButton.hidden=!read;
    cutButton.hidden=!pending||read||!!record||cutting;
    const solving=!!st.puzzle&&!record&&!beat&&!cutting;
    solveButton.hidden=!solving;
    renderPuzzleSelection(solving);
    solveButton.disabled=!solving||!st.puzzle.choice||st.puzzle.selected.length!==2;
    $('.dock-action').dataset.puzzle=String(solving);
    const choosingCard=!!pending&&!record&&!read&&!cutting;
    $('.dock-action').dataset.cardChoice=String(choosingCard);
    const choice=choosingCard?currentCard():null;
    if(choice)cutButton.replaceChildren(cardTarget()+'に',el('span','「'+choice.label+'」を使う','confirm-card-label'));
    else cutButton.textContent='この札を切る';
    cutButton.disabled=choosingCard&&!choice;
    if(choice)cutButton.setAttribute('aria-describedby','card-confirm');
    else cutButton.removeAttribute('aria-describedby');
    body.tabIndex=read?0:-1;
    body.dataset.reading=String(read);
    const deckAction=preparing&&prepTab==='deck'&&model.actions(st,'prepare').find(x=>x.id==='deck:start');
    deckStart.hidden=!deckAction;
    deckStart.disabled=!deckAction||deckAction.disabled;
    deckStart.textContent='捜査を始める（'+st.v2.draft.length+' / 3）';
    const canBack=record||choosingCard||choosingManner()||(!read&&(st.practice||st.offerPractice||st.puzzle||st.done));
    backButton.hidden=!canBack;
    backButton.dataset.act=choosingCard?'cancel-card':'back';
    backButton.textContent=record?'← 戻る':choosingCard?'選び直す':choosingManner()?'質問を選び直す':st.practice?'練習を終える':st.offerPractice?'今は試さない':st.puzzle?'探索に戻る':'ゲーム一覧へ';
    modes.hidden=arriving||!!beat||!!record||preparing||choosingManner()||!!pending||!!st.practice||!!st.offerPractice||!!st.puzzle||st.done;
    modes.dataset.opening=String(!!st.opening);
    for(const b of modes.querySelectorAll('button')){
      b.hidden=!!st.opening&&b.dataset.menu==='interview';
      const options=modes.hidden?[]:model.actions(st,b.dataset.menu);
      b.disabled=!modes.hidden&&!options.some(x=>!x.disabled||(b.dataset.menu==='interview'&&x.done))&&
        !(b.dataset.menu==='interview'&&intel().unread.questions.length&&st.v2.deck.length);
      b.title=b.disabled?({inspect:'この場所には調べられる物がありません',interview:'今は尋ねられる質問がありません'}[b.dataset.menu]??''):'';
    }
    const stock=$('[data-menu="stock"]');
    stock.querySelector('strong').textContent=st.hand.length;
    stock.setAttribute('aria-label','本番の使用可能な札 '+st.hand.length+'枚'+(st.v2.resting.length?'、休止中 '+st.v2.resting.length+'枚':''));
    badge('捜査手帳','journal');badge('人物','people');badge('聞き込み','interview');badge('移動','move');
    for(const n of document.querySelectorAll('[data-menu]'))n.setAttribute('aria-pressed',String((record||menu)===n.dataset.menu));
    $('[data-act="instant"]').setAttribute('aria-pressed',String(instantText));
    $('#feedback').textContent=record?'':notice;
    const guide=preparing||st.v2.active||record?'':st.scene==='incident'&&st.line===lines.length-1?
      'このあと、事件関係者を確認して持っていく札を３枚選びます。':
      prizeGuide({st,lines,menu,record,arriving});
    const guideNode=$('#action-guide');
    guideNode.hidden=!guide;
    if(guideNode.lastElementChild.textContent!==guide)guideNode.lastElementChild.textContent=guide;
    const feedback=solving?st.puzzle.feedback:'';
    const feedbackNode=$('#deduce-feedback');
    feedbackNode.hidden=!feedback;
    if(feedbackNode.textContent!==feedback)feedbackNode.textContent=feedback;
    if(!beat){finishReveal();drawnDialogue='';}
    if(read){
      const speaker=blackout?'志摩の語り':name(beat.who);
      const key=st.scene+':'+st.line;
      if(drawnDialogue!==key){
        finishReveal();
        $('.speaker').textContent=speaker;$('.speech-box p').textContent=beat.text;$('#spoken').textContent=speaker+'：'+beat.text;
      }
      const cues={coldOpen:'事務所へ',officeIntro:'福引券を選ぶ',ticketGoPlan:'会話を終える',ticketGoKnown:'会話を終える',cardsPrompt:'練習するか選ぶ',incident:'捜査の準備へ',arriveStock:'探索を始める',arriveArcade:'探索を始める',deduceReady:'推理の準備へ'};
      const label=st.line===lines.length-1?(cues[st.scene]||'続ける'):'次へ';
      if(drawnDialogue!==key){
        nextButton.dataset.label=label;nextButton.setAttribute('aria-label',label);
        revealLine($('.lower'),beat.marks);
      }
      drawnDialogue=key;
    }else if(!arriving)renderPanel();
    body.scrollTop=0;
    syncReadingScroll();
    showIntel();
  }
  function focusContent(){
    if(st.scene&&!record&&!cutting&&!arriving)nextButton.focus({preventScroll:true});
    else panel.querySelector('h2')?.focus({preventScroll:true});
  }
  function arrive(first,important){
    const frame=$('.frame'), controls=$('.lower'), caption=$('.arrival-caption');
    const announce=$('.arrival-announcement');
    const label=story.locations[st.location].label;
    const reduced=reducedMotion();
    const full=first||important;
    frame.dataset.arrivalStyle=full?'full':'short';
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
        await Promise.race([image.decode().catch(()=>{}),new Promise(resolve=>{// Cached revisits usually decode immediately; wait for cold images, with a network timeout.
          deadline=window.setTimeout(resolve,2000);})]);
        window.clearTimeout(deadline);
      }
      caption.querySelector('strong').textContent=label;
      caption.hidden=!full||reduced;
      frame.dataset.arrival='at';
      announce.textContent=label+'に到着';
      window.setTimeout(()=>{
        arriving=false;
        controls.inert=false;
        delete frame.dataset.arrival;
        delete frame.dataset.arrivalStyle;
        caption.hidden=true;
        announce.textContent='';
        render();focusContent();
      },reduced?0:full?720:150);
    },reduced?0:full?215:115);
  }
  function apply(id,fromProofChip=false){
    const before=st, after=model.reduce(st,id);
    if(!after||after===st||hasNewerSave())return;
    const wasScroll=body.scrollTop;
    const puzzlePick=/^deduce:(choice|file):/.test(id);
    const samePuzzle=before.puzzle&&after.puzzle&&before.puzzle.index===after.puzzle.index;
    const used=(!before.v2.active?.card&&!!after.v2.active?.card)||(before.practice&&after.practice&&after.practice.spent.length>before.practice.spent.length);
    clearCut();st=after;pending='';pendingCardScroll=0;
    notice=st.scene?'':notice;
    if(id==='deck:start')menu='';
    if(id==='interview:cancel')menu='interview';
    if(before.v2.active&&!after.v2.active&&id==='advance')menu='';
    const events=model.intelEvents(before,after);
    if(used&&id.startsWith('play:'))notice='「'+story.cards[id.split(':')[1]][0]+'」を使用。';
    if(id.startsWith('travel:')||id.startsWith('ticket:')||id==='deduce:exit'||(before.scene==='deduceReady'&&!st.scene)){menu='';record='';}
    if(id==='practice:exit'||id==='practice:decline'){menu='talk';record='';}
    save();
    if(before.location!==after.location){arrive(!before.visited.includes(after.location),!id.startsWith('travel:'));queueIntel(events);return;}
    if(used&&!reducedMotion()){
      showCut(id);render();queueIntel(events);return;
    }
    render();
    queueIntel(events);
    if(puzzlePick&&samePuzzle){
      body.scrollTop=wasScroll;
      const target=fromProofChip?puzzleSelection.querySelector('button')??panel.querySelector('[data-act="'+id+'"]'):panel.querySelector('[data-act="'+id+'"]');
      target?.focus({preventScroll:true});
    }else if(id==='deduce:submit'&&st.puzzle?.feedback){
      body.scrollTop=wasScroll;
      solveButton.focus({preventScroll:true});
    }else if(id!=='advance'||!st.scene)focusContent();
  }
  function closeRecord(){
    const restore=recordResume;
    record='';recordResume=null;badges={};
    render();
    if(restore){
      body.scrollTop=restore.scroll;
      syncReadingScroll();
      if(!st.scene&&restore.trigger.isConnected){restore.trigger.focus({preventScroll:true});return;}
    }
    focusContent();
  }
  function toggleRecord(kind,trigger,explicitTab){
    if(record===kind&&!explicitTab){closeRecord();return;}
    if(!record)recordResume={scroll:body.scrollTop,trigger};
    badges={};
    record=kind;
    if(kind==='journal'){
      journalTab=explicitTab??'files';
      acknowledge(journalTab);
    }
    if(kind==='people')acknowledge('people');
    if(kind==='log')logImportant=false;
    render();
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
    if(arriving||cutting)return;
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.menu){
      const m=b.dataset.menu;clearCut();
      if(records.includes(m)){toggleRecord(m,b);return;}
      if(model.preparing(st)||st.v2.active)return;
      menu=menu===m?'':m;record='';recordResume=null;pending='';notice='';badges={};
      if(menu==='interview')acknowledge('questions',scopedQuestions(st.location).map(q=>q.id));
      if(menu==='move')acknowledge('destinations',model.actions(st,'move').filter(x=>!x.disabled).map(x=>x.id.slice(7)));
      render();focusContent();return;
    }
    const id=b.dataset.act;if(!id)return;
    if(id.startsWith('review:')){toggleRecord('journal',b,id.slice(7));return;}
    if(id.startsWith('journal:')&&record==='journal'&&Object.hasOwn(tabs,id.slice(8))){
      journalTab=id.slice(8);acknowledge(journalTab);render();
      panel.querySelector('[data-act="'+id+'"]')?.focus({preventScroll:true});return;
    }
    if(id==='log:filter'&&record==='log'){
      logImportant=!logImportant;render();panel.querySelector('[data-act="log:filter"]')?.focus({preventScroll:true});return;
    }
    if(id.startsWith('zoom:')){zoomProp(id==='zoom:stage'?stageProp.dataset.prop:id.slice(5),b);return;}
    if(id==='cancel-card'){
      const previous=pending, scroll=pendingCardScroll;pending='';pendingCardScroll=0;render();
      const tile=panel.querySelector('[data-act="pick:'+previous+'"]');
      body.scrollTop=scroll;
      if(tile){
        tile.focus({preventScroll:true});
        const item=tile.getBoundingClientRect(), pane=body.getBoundingClientRect();
        if(item.top<pane.top)body.scrollTop+=item.top-pane.top-3;
        else if(item.bottom>pane.bottom)body.scrollTop+=item.bottom-pane.bottom+3;
      }
      return;
    }
    if(id==='back'){
      if(record){closeRecord();}
      else if(choosingManner())apply('interview:cancel');
      else if(st.practice)apply('practice:exit');
      else if(st.offerPractice)apply('practice:decline');
      else if(st.puzzle)apply('deduce:exit');
      else if(st.done)location.href='../../../';
      else{menu='';pending='';render();focusContent();}
      return;
    }
    if(id==='reload-save'){location.reload();return;}
    if(id==='reset'){
      if(hasNewerSave()||!confirm('カードV2実験版の進行だけを最初に戻します。完成版のセーブは残ります。')||hasNewerSave())return;
      clearCut();cutting=false;badges={};pendingCardScroll=0;drawnDialogue='';recordResume=null;prepTab='case';clearIntelEvents();st=model.fresh();menu='';record='';pending='';notice='';closeSettings();save();render();focusContent();return;
    }
    if(id==='instant'){toggleInstant(b);closeSettings(true);return;}
    if(id==='advance'){advanceReading();return;}
    if(id.startsWith('pick:')){
      const option=id.slice(5);
      if(!model.actions(st,st.practice?'practice':'interview').some(x=>x.id===option&&!x.disabled))return;
      pendingCardScroll=body.scrollTop;pending=option;render();focusContent();return;
    }
    if(id==='confirm'){if(pending)apply(pending);return;}
    if(id.startsWith('prep:')&&model.preparing(st)&&!record){
      const tab=id.slice(5);
      if(['case','people','deck'].includes(tab)){prepTab=tab;render();focusContent();}
      return;
    }
    if(id.startsWith('deck:toggle:')){
      const after=model.reduce(st,id);
      if(!after||after===st||hasNewerSave())return;
      const top=body.scrollTop;st=after;save();render();body.scrollTop=top;
      [...panel.querySelectorAll('[data-act]')].find(n=>n.dataset.act===id)?.focus({preventScroll:true});
      return;
    }
    apply(id,b.dataset.proofChip==='true');
  });
  render();
})();
