'use strict';
function mountEpisodeUI(model){
  const {story,episode}=model, presentation=episode.presentation??{}, $=s=>document.querySelector(s);
  const props=presentation.props??{}, libraryUrl=episode.libraryUrl??'../../../';
  setReaderPreferenceKey(episode.readerKey??model.saveKey+':instant-text');
  const asset=path=>(episode.assetsBase??'../assets/')+path;
  if(episode.title){
    const series=$('main header > div > span')?.textContent;
    document.title=series?episode.title+'｜'+series:episode.title;
    const title=$('main header h1');
    if(title)title.textContent=episode.title;
  }
  const libraryLink=$('main header a');
  if(libraryLink)libraryLink.setAttribute('href',libraryUrl);
  const nextButton=$('.advance-surface'), backButton=$('[data-act="back"]');
  const intelToast=$('#intel-toast'), battleDialog=$('#psychology-dialog'), battleHost=$('#psychology-host');
  const lifeBadge=$('#case-life'), entryCancel=$('[data-act="battle:cancel-entry"]');
  const lifeRule=()=> '本番の聞き込みで敗北・撤退すると捜査ライフが1減り、0になるとゲームオーバーです。練習では減りません。';
  const solveButton=$('[data-act="deduce:submit"]');
  const panel=$('#menu-panel'), speech=$('#line'), modes=$('#modes'), body=$('.body-panel');
  const stageProp=$('.stage-prop'), propDialog=$('#prop-dialog');
  const settings=$('.tools details'), settingsToggle=settings.querySelector('summary');
  const records=['journal','people','log'];
  let st=model.fresh(), menu='', record='', notice='', propFocus=null, arriving=false, drawnDialogue='', recordResume=null;
  let mountedBattle=null, mountedQuestion=null;
  let journalTab='files', logImportant=false, toastTimer=0;
  let queuedEvents=[], shownEvents=[], badges={};
  const intel=()=>model.intel(st);
  const tabs={files:'証拠',notes:'着眼点',questions:'聞き込み状況'};
  const activeQuestion=()=>model.questions.find(q=>q.id===st.psychology.active?.question);
  const casePeople=model.briefing?.people??Object.fromEntries(model.questions.map(q=>[q.actor,story.people[q.actor]]));
  const reducedMotion=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const saveConflict=$('#save-conflict'), saveWarning=$('#save-warning');
  let savedSnapshot=null;
  function showSaveWarning(failed){
    const message=failed?'このブラウザでは進行を保存できません。画面を閉じると未保存の進行は失われます。':'';
    if(saveWarning.textContent!==message)saveWarning.textContent=message;
    saveWarning.hidden=!failed;
    const battleWarning=$('#psychology-save-warning');
    battleWarning.textContent=message;battleWarning.hidden=!failed;
  }
  try{
    savedSnapshot=localStorage.getItem(model.saveKey);
    const hasPrevious=!savedSnapshot&&(episode.legacySaveKeys??[]).some(key=>localStorage.getItem(key)!==null);
    $('#legacy-save-notice').hidden=!hasPrevious;
  }
  catch{showSaveWarning(true);}
  let legacyUnread;
  try{legacyUnread=JSON.parse(sessionStorage.getItem(model.saveKey+':journal-unread'));}catch{}
  try{st=model.clean(JSON.parse(savedSnapshot),legacyUnread);}catch{}
  function hasNewerSave(){
    let changed=false;
    try{changed=localStorage.getItem(model.saveKey)!==savedSnapshot;}catch{}
    saveConflict.hidden=!changed;
    $('#psychology-save-conflict').hidden=!changed;
    battleHost.inert=changed;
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
  // Serialize chapter inputs on the same origin when Web Locks are available.
  // The compare-before-write guard also covers unsupported browsers and stale tabs.
  function withSaveLock(fn){
    if(!navigator.locks)return fn();
    return navigator.locks.request(model.saveKey,fn).catch(error=>{console.error(error);showSaveWarning(true);});
  }
  function save(){
    if(hasNewerSave())return false;
    const snapshot=JSON.stringify(st);
    try{
      localStorage.setItem(model.saveKey,snapshot);
      savedSnapshot=snapshot;
      showSaveWarning(false);return true;
    }catch{showSaveWarning(true);return false;}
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
    const blocked=arriving||battleDialog.open||st.puzzle||record||propDialog.open||!stageProp.hidden;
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
  const portraitSrc=(id,pose='neutral')=>{
    const featured=presentation.portraitOverrides?.[id]?.[pose];
    const art=featured??story.people[id]?.portrait;
    return asset(art??portraitAssetPath(id,pose));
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
  let backdropKey='';
  function setBackdrop(background,phone){
    const key=background+'|'+(phone||'');
    if(key===backdropKey)return;
    backdropKey=key;
    const older=$('.art picture'), picture=el('picture');
    picture.hidden=older.hidden;
    if(phone){
      const source=el('source');source.media='(max-width: 640px) and (orientation: portrait)';
      source.srcset=asset(phone);picture.append(source);
    }
    const img=el('img','','bg');img.alt='';picture.append(img);
    older.replaceWith(picture);
    img.src=asset(background);
  }
  function renderProp(id){
    const obj=props[id];
    stageProp.hidden=!obj;
    if(!obj){delete stageProp.dataset.prop;return;}
    if(stageProp.dataset.prop!==id){
      const img=el('img');img.alt='';
      stageProp.querySelector('img').replaceWith(img);
      img.src=asset(obj.src);
    }
    stageProp.dataset.prop=id;
    stageProp.setAttribute('aria-label',obj.title+'を拡大');
    stageProp.querySelector('span').textContent=obj.title;
  }
  function zoomProp(key,trigger){
    const obj=props[key];
    if(!obj||propDialog.open)return;
    propFocus=trigger;
    $('#prop-title').textContent=obj.title;
    const img=el('img');img.id='prop-large';img.alt=obj.title;
    $('#prop-large').replaceWith(img);img.src=asset(obj.src);
    $('#prop-description').textContent=obj.description;
    propDialog.showModal();showIntel();
  }
  propDialog.addEventListener('close',()=>{
    if(propFocus?.isConnected&&!propFocus.hidden)propFocus.focus({preventScroll:true});
    propFocus=null;showIntel();
  });
  function list(menuName){
    const options=model.actions(st,menuName);
    if(menuName==='interview'){
      if(!options.length)panel.append(el('p','今は尋ねられる話題がありません。','help'));
      for(const x of options.filter(x=>x.id.startsWith('ask:'))){
        const row=pick(x.id,x.label,x.note,x.done,x.disabled,'聞き込み済み');
        if(!x.done&&oldUnread('questions').has(x.id.slice(4)))row.append(el('small','新着','new-intel'));
        if(!x.done&&model.questions.find(q=>q.id===x.id.slice(4))?.scenario)row.append(el('small','心理バトル','battle-topic'));
        panel.append(row);
      }
      panel.append(pick('review:questions','全員の聞き込み状況','ほかの場所にいる人への質問を確認する。'));
      return options.length;
    }
    for(const x of options){
      const n=pick(x.id,x.label,x.note,x.done,x.disabled,menuName==='talk'?'会話済み':undefined);
      const choiceArt=props[presentation.choiceProps?.[x.id]];
      if(choiceArt){
        const icon=el('img');icon.alt='';icon.src=asset(choiceArt.src);
        n.prepend(icon);n.classList.add('ticket-choice');
      }
      if(menuName==='move'){
        const loc=story.locations[x.id.slice(7)];
        const thumb=el('img','','place-thumb');
        thumb.alt='';thumb.loading='lazy';thumb.src=asset(loc.bg);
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
      if(!notes.length)panel.append(el('p',(presentation.thoughtHelp??'整理したことをここで読み返せます。'),'help'));
      for(const note of notes){
        const row=el('article','','record-entry focus-entry');
        row.append(el('strong',note.title),el('p',note.text));
        if(oldUnread('notes').has(note.id))row.append(el('small','新着','new-intel'));
        panel.append(row);
      }
      return;
    }
    if(!st.opening&&!st.done)panel.append(progressNode());
    if(journalTab==='questions'){
      const qs=intel().questions;
      if(st.opening){panel.append(el('p','捜査を始めると、聞ける質問を確認できます。','help'));return;}
      panel.append(el('p','聞き込み済み '+Object.keys(st.psychology.completed).length+' / '+model.questions.length+' 件','help'));
      for(const actor of Object.keys(casePeople)){
        const location=Object.keys(story.locations).find(key=>story.locations[key].actor===actor);
        const qGroup=qs.filter(q=>q.actor===actor), row=el('article','','record-entry question-status');
        row.append(el('strong',name(actor)));
        if(location)row.append(el('small',story.locations[location].label));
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
      if(props[data.prop]){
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
      if(active)append({...active,location:st.location,scene:st.scene,question:activeQuestion()?.id??st.psychology.topic},true);
      if(list.children.length)panel.append(list);
      else if(logImportant)panel.append(el('p','重要箇所として記録された台詞はまだありません。','help'));
      return;
    }
    if(record==='journal'){renderNotebook();return;}
    if(record==='people'){
      const visiblePeople=st.opening?{}:casePeople;
      heading('人物',st.opening?'会った人物だけを掲載。':presentation.peopleHelp??'事件関係者。');
      const encountered=new Set([...(presentation.openingCast??[]),...Object.keys(visiblePeople)]);
      for(const id of encountered){
        const data=story.people[id];if(!data)continue;
        const row=el('article','','record-entry person-entry');
        const photo=el('img');photo.src=portraitSrc(id);photo.alt='';
        row.append(photo,el('strong',name(id)));
        if(visiblePeople[id]){
          const person=visiblePeople[id];
          if(person.age&&person.role)row.append(el('small',person.age+'歳 ｜ '+person.role));
          row.append(el('p',person.impression??data.bio));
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
    if(!st.opening&&loc.actor&&loc.actor!==presentation.practiceActor){
      const count=model.questions.filter(q=>q.actor===loc.actor&&Object.hasOwn(st.psychology.completed,q.id)).length;
      if(ask.length||count)row('聞き込み',(ask.length?'聞ける質問 '+ask.length+'件':'新しい質問はありません')+
        (count?' ／ 聞き込み済み '+count+'件':''));
    }
    panel.append(summary);
  }
  function renderPuzzle(){
    const puzzle=st.puzzle, q=story.questions[puzzle.index];
    if(!q)return;
    heading((presentation.puzzleLabel??'推理')+' '+(puzzle.index+1)+' / '+story.questions.length,'答えを1つ、根拠を2つ選ぶ。');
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
      if(props[prop]){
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
  function progressNode(){
    const p=model.progress(st), box=el('section','','case-brief case-progress');
    box.append(el('strong','証拠 '+p.evidence+' / '+p.evidenceTotal+'　・　重要な聞き込み '+p.won+' / '+p.required));
    if(p.missing.length){
      const rows=el('ul');
      for(const q of p.missing)rows.append(el('li',name(q.actor)+'：'+(q.open?q.label:'話題はまだ未解放')));
      box.append(rows);
    }
    return box;
  }
  function renderPanel(){
    panel.replaceChildren();
    if(model.gameOver(st)){
      panel.classList.add('case-over');
      heading('GAME OVER','捜査ライフがなくなりました。');
      const retry=pick('reset','最初からやり直す');retry.classList.add('primary');
      const back=el('a','ゲーム一覧へ');back.href=libraryUrl;
      panel.append(retry,back);return;
    }
    panel.classList.remove('case-over');
    if(record){renderRecords();return;}
    if(st.puzzle){renderPuzzle();return;}
    if(st.offerPractice){heading(presentation.practiceLabel??'練習','練習の結果は、事件の聞き込みには影響しません。');list('offer');return;}
    if(st.done){
      heading(presentation.doneLabel??'おしまい','捜査手帳や人物は、ここから見返せます。');
      const back=el('a','ゲーム一覧へ');back.href=libraryUrl;panel.append(back);return;
    }
    if(st.opening&&!menu){
      if(model.actions(st,'opening').length){heading(presentation.openerLabel??'次の行動を選ぶ');list('opening');}
      else {heading('出かける前に');renderLocation(story.locations[st.location]);}
      return;
    }
    if(!menu){
      const loc=story.locations[st.location];
      heading(loc.label);renderLocation(loc);
      if(!model.ready(st))panel.append(progressNode());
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
      menu==='move'?'現在地：'+loc.label:menu==='interview'?'事件について、ここにいる人に尋ねます。':'',true);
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
    if(arriving||battleDialog.open||record||speech.hidden||propDialog.open)return;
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
    withSaveLock(()=>{if(!hasNewerSave())advanceReading();});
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
  battleDialog.addEventListener('cancel',event=>event.preventDefault());
  $('#psychology-save-conflict button').addEventListener('click',()=>location.reload());

  function syncBattle(){
    const active=st.psychology.active;
    if(!active||active.status!=='battle'||st.scene||arriving){
      if(mountedBattle){mountedBattle.destroy();mountedBattle=null;}
      mountedQuestion=null;
      if(battleDialog.open){battleDialog.close();battleHost.replaceChildren();}
      return;
    }
    if(battleDialog.open&&mountedQuestion===active.question)return;
    closeSettings();
    if(propDialog.open)propDialog.close();
    battleDialog.showModal(); // Browser top layer keeps chapter controls inert, even for keyboard navigation.
    mountedQuestion=active.question;
    $('#psychology-restart-notice').hidden=!active.restarted;
    const sameBattle=()=>battleDialog.open&&st.psychology.active?.attempt===active.attempt;
    const isPractice=active.question===episode.rules.tutorial?.id;
    try{
      mountedBattle=model.mountBattle(battleHost,{
        active,
        instantText,
        dispatch:action=>withSaveLock(()=>{if(sameBattle()&&!hasNewerSave())action();}),
        attemptUI:isPractice?undefined:()=>({label:'捜査ライフ',remaining:model.life(st),max:model.maxLife}),
        onBeat(beat){
          if(sameBattle()&&!hasNewerSave())st=model.recordBattleBeat(st,beat);
        },
        onSave(snapshot){
          if(!sameBattle()||hasNewerSave())return false;
          const after=model.saveBattle(st,snapshot);
          if(after&&after!==st){
            st=after;
            const saved=save();
            if(model.gameOver(st))queueMicrotask(()=>{
              if(!model.gameOver(st))return;
              menu='';record='';recordResume=null;notice='';clearIntelEvents();render();focusContent();
            });
            return saved;
          }
          return true;
        },
        onFinish(result){
          if(!sameBattle()||hasNewerSave())return;
          const before=st, after=model.finishBattle(st,result);
          if(!after||after===st){
            const warn=$('#psychology-save-warning');
            warn.hidden=false;
            warn.textContent='結果を確定できませんでした。再読み込みして直前の状態から再開してください。';
            return;
          }
          st=after;menu='';notice='';record='';recordResume=null;
          save();render();queueIntel(model.intelEvents(before,after));focusContent();
        },
      });
    }catch(error){
      console.error('Unable to mount psychology battle',error);
      const retry=el('button','ページを再読み込み');
      retry.type='button';retry.addEventListener('click',()=>location.reload());
      const restart=el('button','この聞き込みだけやり直す');
      restart.type='button';
      restart.disabled=!!active.restarted||!active.snapshot;
      restart.addEventListener('click',()=>withSaveLock(()=>{
        if(hasNewerSave())return;
        const after=model.reduce(st,'battle:restart');
        if(after===st)return;
        st=after;save();mountedQuestion=null;battleDialog.close();battleHost.replaceChildren();syncBattle();
      }));
      battleHost.replaceChildren(el('p','心理バトルを開けませんでした。本編のセーブは残っています。'),restart,retry);
      retry.focus();
    }
  }
  function render(){
    const loc=story.locations[st.location], lines=story.scenes[st.scene]??[], beat=lines[st.line];
    const read=!!beat&&!record&&!arriving, art=$('.art');
    const blackout=beat?.backdrop==='blackout';
    const establishing=presentation.onBackdrop?.[beat?.backdrop];
    const ended=model.gameOver(st);
    $('.frame').dataset.blackout=String(blackout);
    $('.frame').toggleAttribute('data-game-over',ended);
    $('.tools').hidden=ended;
    lifeBadge.hidden=st.opening||blackout||ended||st.done||arriving;
    const remaining=model.life(st);
    lifeBadge.textContent='捜査ライフ '+ '♥'.repeat(remaining)+'♡'.repeat(model.maxLife-remaining);
    lifeBadge.setAttribute('aria-label','捜査ライフ '+remaining+' / '+model.maxLife);
    lifeBadge.title=lifeRule();
    entryCancel.hidden=!(read&&st.psychology.active?.status==='entry');
    $('.frame').toggleAttribute('data-intel-open',record==='journal');
    const focus=read&&!!beat.focus&&!st.investigation.notes.includes(beat.focus);
    art.toggleAttribute('data-focus',focus);
    speech.toggleAttribute('data-focus',focus);
    $('.focus-tag').hidden=!focus;
    art.dataset.mode=record?'record':beat?.who==='thought'||beat?.who==='narrator'?'narration':beat?'speech':'exploration';
    $('.place').hidden=blackout||arriving;
    $('.place').textContent=establishing?.label??loc.label;
    $('.art picture').hidden=blackout;
    const background=establishing?.bg??loc.bg;
    setBackdrop(background,establishing?(establishing.phoneBg??null):loc.phoneBg);
    const canStandRight=id=>!!id&&(id===presentation.companion||(id!==presentation.protagonist&&!!story.people[id]?.portrait));
    let prior=null;
    // Keep the last visitor on screen during a reply or narration.
    for(let i=st.line-1;i>=0;i--){
      if(canStandRight(lines[i].who)){prior=lines[i].who;break;}
    }
    // An establishing backdrop with an `actor` is a staged place (e.g. the office in an intro):
    // keep the cast on screen there, with that actor as the default partner.
    const conversationPartner=establishing?.actor??presentation.partnerOverrides?.[st.scene]??loc.actor;
    const other=canStandRight(beat?.who)?beat.who:prior??conversationPartner;
    const scenery=blackout||(establishing&&!establishing.actor)||arriving;
    const layout=!scenery&&!establishing&&beat?episodeCastLayout(lines,st.line,loc.actor,story.people,presentation):null;
    const left=layout?.left??presentation.protagonist, right=layout?.right??other;
    portrait('left',scenery?null:left,beat?.who===left?beat.pose:'neutral',read&&beat.who===left);
    portrait('right',scenery?null:right,beat?.who===right?beat.pose:'neutral',read&&beat.who===right);
    renderCastInset(layout?.inset);
    renderProp(read&&!blackout?episodePropAt(props,lines,st.line):null);
    speech.hidden=!read;panel.hidden=read||arriving;nextButton.hidden=!read;
    const solving=!!st.puzzle&&!record&&!beat;
    solveButton.hidden=!solving;
    renderPuzzleSelection(solving);
    solveButton.disabled=!solving||!st.puzzle.choice||st.puzzle.selected.length!==2;
    $('.dock-action').dataset.puzzle=String(solving);
    body.tabIndex=read?0:-1;
    body.dataset.reading=String(read);
    const canBack=!ended&&(record||(!read&&(st.offerPractice||st.puzzle||st.done)));
    backButton.hidden=!canBack;
    backButton.textContent=record?'← 戻る':st.offerPractice?'今は試さない':st.puzzle?'探索に戻る':'ゲーム一覧へ';
    modes.hidden=ended||arriving||!!beat||!!record||!!st.offerPractice||!!st.puzzle||st.done;
    modes.dataset.opening=String(!!st.opening);
    for(const b of modes.querySelectorAll('button')){
      b.hidden=!!st.opening&&b.dataset.menu==='interview';
      const options=modes.hidden?[]:model.actions(st,b.dataset.menu);
      b.disabled=!modes.hidden&&!options.some(x=>!x.disabled||(b.dataset.menu==='interview'&&x.done))&&
        !(b.dataset.menu==='interview'&&intel().unread.questions.length&&!st.opening);
      b.title=b.disabled?({inspect:'この場所には調べられる物がありません',interview:'今は尋ねられる質問がありません'}[b.dataset.menu]??''):'';
    }
    badge('捜査手帳','journal');badge('人物','people');badge('聞き込み','interview');badge('移動','move');
    for(const n of document.querySelectorAll('[data-menu]'))n.setAttribute('aria-pressed',String((record||menu)===n.dataset.menu));
    $('[data-act="instant"]').setAttribute('aria-pressed',String(instantText));
    $('#feedback').textContent=record?'':notice;
    const lifeGuide=presentation.lifeGuide?.({st,lines});
    const guide=ended||st.psychology.active||record?'':lifeGuide?lifeRule():(presentation.guide?.({st,lines,menu,record,arriving})??'');
    const guideNode=$('#action-guide');
    guideNode.hidden=!guide;
    if(guideNode.lastElementChild.textContent!==guide)guideNode.lastElementChild.textContent=guide;
    const feedback=solving?st.puzzle.feedback:'';
    const feedbackNode=$('#deduce-feedback');
    feedbackNode.hidden=!feedback;
    if(feedbackNode.textContent!==feedback)feedbackNode.textContent=feedback;
    if(!beat){finishReveal();drawnDialogue='';}
    if(read){
      const speaker=blackout?(presentation.blackoutSpeaker??name(beat.who)):name(beat.who);
      const key=st.scene+':'+st.line;
      if(drawnDialogue!==key){
        finishReveal();
        $('.speaker').textContent=speaker;$('.speech-box p').textContent=beat.text;$('#spoken').textContent=speaker+'：'+beat.text;
      }
      const label=st.line===lines.length-1?(presentation.finalLineLabels?.[st.scene]||(st.psychology.active?.status==='entry'?'聞き込みへ':'続ける')):'次へ';
      if(drawnDialogue!==key){
        nextButton.dataset.label=label;nextButton.setAttribute('aria-label',label);
        revealLine($('.lower'),beat.marks);
      }
      drawnDialogue=key;
    }else if(!arriving)renderPanel();
    body.scrollTop=0;
    syncReadingScroll();
    syncBattle();
    showIntel();
  }
  function focusContent(){
    if(battleDialog.open)return;
    if(st.scene&&!record&&!arriving)nextButton.focus({preventScroll:true});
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
    st=after;
    notice=st.scene?'':notice;
    const events=model.intelEvents(before,after);
    if(id.startsWith('travel:')||id==='deduce:exit'||presentation.clearMenu?.({id,before,after:st})){menu='';record='';}
    if(id==='practice:decline'){menu='talk';record='';}
    save();
    if(before.location!==after.location){arrive(!before.visited.includes(after.location),!id.startsWith('travel:'));queueIntel(events);return;}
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
      // The exploration panel is rebuilt when a record closes. A shortcut
      // inside that panel has a new button node, unlike the permanent dock.
      const trigger=restore.trigger.isConnected?restore.trigger:
        Array.from(panel.querySelectorAll('button[data-act]')).find(b=>b.dataset.act===restore.trigger.dataset.act);
      if(!st.scene&&trigger?.isConnected&&!trigger.disabled){trigger.focus({preventScroll:true});return;}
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
    if(event.key!=='Escape'||battleDialog.open||!settings.open||propDialog.open||event.defaultPrevented)return;
    event.preventDefault();
    closeSettings(true);
  });
  document.querySelector('main').addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    withSaveLock(()=>handleMainButton(b));
  });
  function handleMainButton(b){
    if(!b.isConnected||arriving||battleDialog.open)return;
    if(model.gameOver(st)&&!['reset','reload-save'].includes(b.dataset.act))return;
    if(b.dataset.menu){
      const m=b.dataset.menu;
      if(records.includes(m)){toggleRecord(m,b);return;}
      if(st.psychology.active)return;
      menu=menu===m?'':m;record='';recordResume=null;notice='';badges={};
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
    if(id==='back'){
      if(record){closeRecord();}
      else if(st.offerPractice)apply('practice:decline');
      else if(st.puzzle)apply('deduce:exit');
      else if(st.done)location.href=libraryUrl;
      else{menu='';render();focusContent();}
      return;
    }
    if(id==='dismiss-legacy'){$('#legacy-save-notice').hidden=true;focusContent();return;}
    if(id==='reload-save'){location.reload();return;}
    if(id==='reset'){
      if(hasNewerSave()||!confirm('この版の進行だけを最初に戻します。以前の版と独立練習場のセーブは残ります。')||hasNewerSave())return;
      badges={};drawnDialogue='';recordResume=null;clearIntelEvents();st=model.fresh();menu='';record='';notice='';closeSettings();save();render();focusContent();return;
    }
    if(id==='instant'){toggleInstant(b);closeSettings(true);return;}
    if(id==='advance'){advanceReading();return;}
    apply(id,b.dataset.proofChip==='true');
  }
  withSaveLock(render);
}
