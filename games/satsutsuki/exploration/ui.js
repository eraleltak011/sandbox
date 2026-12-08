'use strict';
(()=>{
const story=explorationStory, model=explorationState;
const $=s=>document.querySelector(s);
const nextButton=$('.advance-surface'), cutButton=$('[data-act="confirm"]'), backButton=$('[data-act="back"]');
const modes=$('#modes'), panel=$('#menu-panel'), speech=$('#line'), bodyPanel=$('.body-panel');
const records=['stock','journal','people'];
const openingAudio=new Audio('../assets/audio/trial/street-recording.wav');
openingAudio.preload='none';
const listen=$('[data-act="listen"]');
const syncAudio=()=>{
  listen.setAttribute('aria-pressed',String(!openingAudio.paused));
  listen.textContent=openingAudio.paused?'▶ 放送を聴く':'■ 停止';
};
for(const type of ['play','pause','ended'])openingAudio.addEventListener(type,syncAudio);
const icons={joke:'◜',soothe:'✿',cry:'◈',apologize:'◒',boast:'✦'};
const profiles={
  shima:['志摩','元刑事の探偵。ニイナの札に振り回されながらも、気になったことは見過ごせない。'],
  niina:['ニイナ','志摩の相棒。神様で、志摩に「札の呪い」をかけた張本人。'],
  mio:['水瀬 澪','喫茶「夜灯」の片づけを手伝う。志摩が昔座っていた席を覚えている。'],
};
let st=model.fresh(), menu='', record='', pending='', notice='', cutTimer=0;
const cutFx=$('.cut-effect');
function clearCut(){window.clearTimeout(cutTimer);cutFx.hidden=true;}
function showCut(id){
  const key=id.split(':')[1];
  if(!story.cards[key])return;
  const training=id.startsWith('practice:');
  clearCut();
  $('.cut-sigil').textContent=icons[key]??'◇';
  $('.cut-name').textContent=story.cards[key][0];
  $('.cut-tag').textContent=training?'練習札':'札を切った';
  // Reflow restarts the entrance for the next committed card, not on render or reload.
  void cutFx.offsetWidth;
  cutFx.hidden=false;
  cutTimer=window.setTimeout(clearCut,740);
}
try { st=model.clean(JSON.parse(localStorage.getItem(model.saveKey)|| (model.legacyKey&&localStorage.getItem(model.legacyKey))||'null')); } catch {}
function save(){
  try { localStorage.setItem(model.saveKey,JSON.stringify(st)); }
  catch { notice='このブラウザでは進行を保存できません。'; }
}
const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
function choice(id,label,detail='',done=false){
  const btn=el('button');
  btn.type='button';btn.dataset.act=id;
  btn.append(el('strong',label));
  if(done)btn.append(el('small','✓ 確認済み','done'));
  if(detail)btn.append(el('small',detail));
  return btn;
}
function heading(title,help,close=''){
  const bar=el('div','','section-head'), titleNode=el('h2',title);
  titleNode.tabIndex=-1;bar.append(titleNode);
  if(close)bar.append(choice('back',close));
  panel.append(bar);
  if(help)panel.append(el('p',help,'help'));
}
function imagePath(path){return path.startsWith('../')?path:'../assets/'+path;}
function setAttr(node,key,value){if(node.getAttribute(key)!==value)node.setAttribute(key,value);}
function portrait(side,actor,pose,speaking=false){
  const img=$('.portrait.'+side);
  img.hidden=!actor;
  img.classList.toggle('is-speaking',!!actor&&speaking);
  if(actor){
    const special={checkWatch:'shima/check-watch',queueSign:'niina/queue-sign'}[pose];
    setAttr(img,'src',special?'../assets/cast/'+special+'.webp':portraitPath(actor,pose,'../'));
  }
}
function cardTile(key,id,used=false,tag=''){
  const title=story.cards[key][0];
  const card=el(id?'button':'div','','card-tile'+(used?' spent':''));
  if(id){
    card.type='button';card.dataset.act='pick:'+id;
    card.setAttribute('aria-pressed',String(pending===id));
  }
  const icon=el('span',icons[key]??'◇','sigil');icon.setAttribute('aria-hidden','true');
  card.append(icon,el('strong',title));
  if(used||tag)card.append(el('small',used?'使用済み':tag));
  return card;
}
function renderRecord(){
  if(record==='journal'){
    heading('捜査手帳',st.files.length?st.files.length+'件の記録':'まだ記録はありません。');
    for(const key of st.files){
      const row=el('article','','record-entry'), file=story.files[key];
      if(file.art){
        const img=el('img');
        img.src='../assets/props/journal/'+file.art+'.webp';img.alt=file.title+'のイメージ';
        row.append(img);
      }
      row.append(el('span','✓ 取得済み','meta'),el('strong',' '+file.title),el('p',file.body));panel.append(row);
    }
    return;
  }
  if(record==='people'){
    heading('人物','会った人と、確認済みの会話。');
    const known=['shima','niina',...(st.visited?.includes('cafe')?['mio']:[])];
    const heard={niina:st.history?.filter(k=>k==='talk:office'||(k.startsWith('talk:')&&k!=='talk:memory')).length??0,
      mio:st.history?.filter(k=>k==='talk:memory'||k.startsWith('ask:')||k.startsWith('play:')).length??0};
    const opportunities={niina:st.location==='office',mio:st.location==='cafe'};
    for(const key of known){
      const row=el('article','','record-entry person-entry'), img=el('img');
      img.src=portraitPath(key,'neutral','../');img.alt='';
      row.append(img,el('strong',profiles[key][0]),el('p',profiles[key][1]));
      if(key!=='shima')row.append(el('small',heard[key]?('✓ 確認済みの会話 '+heard[key]+'件'):(opportunities[key]?'この場所で会話できる':'まだ未確認'),'meta'));
      panel.append(row);
    }
    return;
  }
  heading('本番の手札 '+st.hand.length+'枚',st.hand.length?'切らなかった札は移動しても残ります。':'手札が空でも、札なしの確認はできます。');
  if(st.hand.length){
    const held=el('div','','hand-grid');
    for(const key of st.hand)held.append(cardTile(key,null));
    panel.append(held);
  }
  if(st.spent.length){
    panel.append(el('p','使用済み','help'));
    const used=el('div','','hand-grid');
    for(const key of st.spent)used.append(cardTile(key,null,true));
    panel.append(used);
  }
  if(!st.scene && !st.practice)for(const a of model.actions(st,'stock'))panel.append(choice(a.id,a.label,a.note,a.done));
}
function renderOptions(context){
  const options=model.actions(st,context);
  const optionsCards=options.filter(a=>a.id.startsWith('play:')||/^practice:(joke|soothe|boast)$/.test(a.id));
  if(optionsCards.length){
    const tray=el('div','','hand-grid');
    for(const a of optionsCards)tray.append(cardTile(a.id.split(':')[1],a.id,false,context==='practice'?'練習札':'手持ちの札'));
    panel.append(tray);
    if(pending){
      const key=pending.split(':')[1];
      const info=el('p','','card-focus');
      const choice=optionsCards.find(a=>a.id===pending);
      info.append(el('strong',story.cards[key][0]+'　'),document.createTextNode(choice?.note||story.cards[key][1]));
      panel.append(info);
    }
  }
  const rest=options.filter(a=>!optionsCards.includes(a)&&(context!=='practice'||a.id!=='practice:exit'||!!pending));
  for(const a of rest){
    const row=choice(a.id,a.label,a.note,a.done);
    row.disabled=!!a.disabled;
    if(a.id.startsWith('ticket:')){
      const art=el('img');
      art.alt='';
      art.src='../assets/props/trial/ticket-'+(a.id==='ticket:left'?'folded':'straight')+'.webp';
      row.prepend(art);row.classList.add('ticket-choice');
    }
    panel.append(row);
  }
  if(!options.length)panel.append(el('p',context==='inspect'?'ここには新しく調べられるものがありません。':'今はこの場所で選べるものがありません。','help'));
}
function renderPanel(){
  panel.replaceChildren();
  if(record){renderRecord();return;}
  if(st.practice){
    const used=st.practice.spent?.length??0;
    heading('ニイナと札の練習',used?'もう一枚試しても、ここで終わっても大丈夫。':'一枚選んで、ニイナの反応を見てみよう。本番の手札は減りません。');
    renderOptions('practice');
    if(used){
      panel.append(el('p','使用済みの練習札：'+st.practice.spent.map(k=>story.cards[k][0]).join('、'),'meta'));
      panel.append(el('p','反応に正解はありません。切った札だけが減り、残りは移動しても持ち越せます。','help'));
    }
    return;
  }
  if(st.offerPractice){
    heading('札を試す？','試すかどうかは自由。本番の手札はそのまま。');
    renderOptions('offer');return;
  }
  if(st.opening&&!menu){
    if(st.ticket){
      heading('出かける前に',st.flags.includes('planKnown')?'「移動」から商店街へ。':'「話す」でニイナに今日の予定を聞いてみよう。');
    } else {
      heading('福引券を選ぶ','出かける前に、ニイナと話すこともできます。');
      renderOptions('opening');
    }
    return;
  }
  if(!menu){
    heading(st.flags.includes('finished')?'試遊の区切りまで到達':story.locations[st.location].label,
      st.flags.includes('finished')?'手帳や人物を見返したり、事務所に戻ったりできます。':'下のボタンから行動を選ぶ。');
    return;
  }
  const names={inspect:'調べる',talk:st.location==='office'?'ニイナと話す':'話す',interview:'聞き込み',move:'移動'};
  const help=menu==='move'&&st.location==='office'&&!st.flags.includes('planKnown')?'ニイナと「今日の予定について」話すと行き先が増えます。':
    menu==='interview'&&st.location==='office'?'札の練習は「話す」から。':'';
  heading(names[menu]||'自由探索',help,'閉じる');
  renderOptions(menu);
}
function render(){
  finishReveal();
  const loc=story.locations[st.location], locId=st.location;
  const beat=st.scene?story.scenes[st.scene][st.line]:null;
  const showingLine=!!beat&&!record;
  const audioHere=showingLine&&beat.audioCue==='street';
  listen.hidden=!audioHere;
  if(!audioHere&&!openingAudio.paused){openingAudio.pause();openingAudio.currentTime=0;}
  const blackout=st.scene==='coldOpen';
  const art=$('.art'), frame=$('.frame');
  frame.dataset.blackout=String(blackout);
  art.dataset.mode=record?'record':beat?.who==='thought'?'narration':beat?.who==='radio'?'offstage':beat?'speech':'exploration';
  $('.place').hidden=blackout;
  $('.place').textContent=loc.label+(locId==='cafe'?' / '+story.places[st.place]:'');
  $('.art picture').hidden=blackout;
  art.dataset.place=st.place;
  const novelBg=beat?.backdrop==='nightlight'?'bg/trial/nightlight.webp':
    st.scene==='novelStreet'?'bg/trial/lottery.webp':null;
  setAttr($('.bg'),'src',imagePath(novelBg||loc.bg));
  if(loc.phoneBg)setAttr($('.art source'),'srcset',imagePath(loc.phoneBg));
  else $('.art source').removeAttribute('srcset');
  const actor=['niina','mio'].includes(beat?.who)?beat.who:
    (locId==='cafe'&&st.place!=='counter'?null:loc.actor);
  portrait('left',blackout?null:'shima',beat?.who==='shima'||beat?.pose==='checkWatch'?beat.pose:'neutral',!record&&beat?.who==='shima');
  $('.portrait.left').dataset.featuredPose=String(!record&&beat?.pose==='checkWatch');
  portrait('right',blackout?null:actor,beat?.who===actor?beat.pose:'neutral',!record&&beat?.who===actor);
  speech.hidden=!showingLine;panel.hidden=showingLine;
  nextButton.hidden=!showingLine;cutButton.hidden=!!record||!pending||showingLine;
  backButton.hidden=!record&&((!st.practice&&!st.offerPractice)||!!beat||!!pending);
  if(record)backButton.textContent=beat?'← 会話へ戻る':st.practice?'← 練習へ戻る':st.opening?'← 福引券へ戻る':'← 探索へ戻る';
  else if(st.practice)backButton.textContent=model.actions(st,'practice').find(a=>a.id==='practice:exit')?.label||'練習を終える';
  if(!record&&st.offerPractice)backButton.textContent='← 話すに戻る';
  modes.hidden=!!beat||!!record||!!pending||!!st.practice||st.offerPractice;
  modes.dataset.opening=String(st.opening);
  for(const b of modes.querySelectorAll('button')){
    b.hidden=st.opening&&!['talk','move'].includes(b.dataset.menu);
    b.disabled=st.opening&&b.dataset.menu==='move'&&!model.actions(st,'move').length;
  }
  const stock=$('[data-menu="stock"]');
  stock.querySelector('strong').textContent=st.hand.length;
  stock.setAttribute('aria-label','本番の手札 '+st.hand.length+'枚');
  for(const btn of document.querySelectorAll('[data-menu]')){
    btn.setAttribute('aria-pressed',String((record||menu)===btn.dataset.menu));
  }
  $('[data-act="instant"]').setAttribute('aria-pressed',String(instantText));
  $('#feedback').textContent=record?'':notice;
  if(showingLine){
    const speaker=blackout?'志摩の語り':story.people[beat.who];
    $('.speaker').textContent=speaker;
    $('.speech-box p').textContent=beat.text;
    $('#spoken').textContent=speaker+'：'+beat.text;
    const label=st.line===story.scenes[st.scene].length-1?(st.scene==='novelMio'?'自由探索へ':'続ける'):'次へ';
    nextButton.dataset.label=label;nextButton.setAttribute('aria-label',label);
    revealLine($('.lower'),beat.marks);
  } else renderPanel();
  bodyPanel.scrollTop=0;
}
function focusContent(){
  if(st.scene&&!record)nextButton.focus({preventScroll:true});
  else panel.querySelector('h2')?.focus({preventScroll:true});
}
function apply(id){
  const before=st, next=model.reduce(st,id);
  if(before===next)return;
  const cardUsed=next.spent.length>before.spent.length||(before.practice&&next.practice&&next.practice.spent.length>before.practice.spent.length);
  clearCut();
  st=next;pending='';
  notice=st.scene?'':notice;
  if(st.files.length>before.files.length)notice='捜査手帳に「'+story.files[st.files.at(-1)].title+'」を記録。';
  else if(st.hand.length>before.hand.length)notice='「'+story.cards[st.hand.at(-1)][0]+'」を本番の手札に追加。';
  else if(st.spent.length>before.spent.length)notice='「'+story.cards[st.spent.at(-1)][0]+'」を使用。';
  if(!before.flags.includes('planKnown')&&st.flags.includes('planKnown'))notice='「移動」に商店街が追加されました。';
  if(id.startsWith('move:')||id.startsWith('travel:')||id.startsWith('ticket:')){menu='';record='';}
  if(id==='practice:exit'||id==='practice:decline'){menu='talk';record='';}
  save();render();if(cardUsed)showCut(id);
  if(id!=='advance'||!st.scene)focusContent();
}
document.querySelector('main').addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn)return;
  if(btn.dataset.menu){
    clearCut();
    const mode=btn.dataset.menu;
    if(records.includes(mode)){record=record===mode?'':mode;pending='';}
    else {menu=menu===mode?'':mode;record='';pending='';notice='';}
    render();focusContent();return;
  }
  const id=btn.dataset.act;
  if(!id)return;
  if(id==='back'){
    if(record){record='';render();focusContent();}
    else if(st.practice){apply('practice:exit');}
    else if(st.offerPractice){apply('practice:decline');}
    else {menu='';pending='';render();focusContent();}
    return;
  }
  if(id==='reset'){
    if(!window.confirm('自由探索版の進行だけを消します。通しプレイ版のセーブは残ります。'))return;
    clearCut();
    st=model.fresh();menu='';record='';pending='';notice='';$('.tools details').open=false;save();render();focusContent();return;
  }
  if(id==='instant'){toggleInstant(btn);return;}
  if(id==='listen'){
    if(openingAudio.paused)openingAudio.play().catch(()=>{$('#feedback').textContent='放送を再生できませんでした。内容は会話でも確認できます。';});
    else {openingAudio.pause();openingAudio.currentTime=0;}
    return;
  }
  if(id==='advance'&&finishReveal())return;
  if(id.startsWith('pick:')){
    const option=id.slice(5);
    if(!model.actions(st,st.practice?'practice':'interview').some(a=>a.id===option))return;
    pending=pending===option?'':option;render();
    panel.querySelector('[data-act="'+id+'"]')?.focus();
    return;
  }
  if(id==='confirm'){if(pending)apply(pending);return;}
  apply(id);
});
render();
})();
