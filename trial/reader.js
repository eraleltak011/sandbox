const host=document.querySelector('#stage');
const dialogue=host.querySelector('.visual-novel');
const panel=host.querySelector('.episode-panel');
const statusMessage=host.querySelector('.episode-status');
const overlay=document.querySelector('#case-overlay');
const nameFor=voice=>characters[voice]?.name??({thought:'志摩・心の声',radio:'街頭放送'}[voice]??'');
const encode=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,action,style='secondary',attrs='')=>`<button type="button" class="${style}" data-action="${action}" ${attrs}>${label}</button>`;
const pressed=value=>`aria-pressed="${value}"`;
let state=readCheckpoint()??fresh();
let drawnLine='', panelNotice='', pendingIntro=null;
let overlayReturn=null;

function save() {
  if(state.view==='title')return;
  try{localStorage.setItem(saveId,JSON.stringify(state))}catch{}
}
function debugReset(control){
  if(!window.confirm('この試作の進行を消して、タイトルに戻りますか？'))return;
  try{localStorage.removeItem(saveId);localStorage.removeItem(legacySaveId)}catch{}
  const menu=control.closest('details');
  menu.open=false;
  menu.querySelector('summary').focus();
  state=fresh();
  panelNotice='';
  render();
  window.scrollTo(0,0);
}
function playScene(id) {
  state.view='read';
  state.scene=id;
  state.at=0;
  panelNotice='';
  render('advance');
}
function enterInvestigation(site,{redraw=false}={}) {
  if(redraw||!state.hands[site]){
    state.hands[site]=drawCards(Object.keys(investigationData[site].outcomes));
  }
  Object.assign(state,{view:'investigate',scene:site,at:lastLine(site),selectedCard:null,combining:false,files:[]});
  render('heading');
}
function playCard(card) {
  Object.assign(state,{reaction:{site:state.scene,card},notice:null,selectedCard:null});
  playScene('reaction');
}
function finishReaction() {
  const {site,card}=state.reaction;
  const outcome=reactionOutcome(state.reaction);
  const files=outcome.files.filter(id=>!state.held.includes(id));
  state.held.push(...files);
  state.attempts[site]=(state.attempts[site]??0)+1;
  state.notice={site,card,files};
  state.reaction=null;
  enterInvestigation(site,{redraw:true});
}
function routeAllowed(route) {
  return route.from.includes(state.scene)&&!state.attempts[route.untilAttempt]&&
    route.requiresAttempts.every(site=>state.attempts[site]);
}
function canDeduce() {return finalDeduction.availableAfter.every(site=>state.attempts[site])}
function reviewOptions(site) {
  if(!state.attempts[site])return [];
  return Object.entries(investigationData[site].review)
    .filter(([card])=>investigationData[site].outcomes[card].files.some(id=>!state.held.includes(id)));
}
function advance() {
  if(state.view!=='read'||pendingIntro||finishReveal())return;
  const current=currentScene(state);
  if(state.at+1<current.lines.length){
    state.at++;
    return render();
  }
  switch(current.next) {
    case 'ticket':state.view='ticket';return render('heading');
    case 'cards':return enterInvestigation(state.scene);
    case 'result':return finishReaction();
    case 'end':state.view='end';return render('heading');
    default:return playScene(current.next);
  }
}
function matchHypothesis() {
  const recipe=Object.entries(hypothesisRecipes).find(([,item])=>
    item.files.length===state.files.length&&item.files.every(id=>state.files.includes(id)));
  if(!recipe){
    panelNotice='その二つだけでは、音の出どころに結びつかない。';
    return render('check');
  }
  const [id,item]=recipe;
  if(!state.hypotheses.includes(id))state.hypotheses.push(id);
  state.combining=false;
  state.files=[];
  state.notice=null;
  playScene(item.scene);
}
function submitDeduction() {
  if(!finalDeduction.questions.every(({id})=>state.answers[id]?.choice&&state.answers[id]?.file))return;
  const errors=finalDeduction.questions.filter(question=>{
    const {choice,file}=state.answers[question.id];
    return choice!==question.answer||!question.proofs.includes(file);
  });
  if(errors.length){
    panelNotice=errors.map(question=>question.retry).join(' ');
    return render('submit');
  }
  playScene(finalDeduction.scene);
}

function displayProfile(id) {
  const person=characters[id];
  const updates=(person.updates??[]).filter(update=>state.held.includes(update.requires)||state.hypotheses.includes(update.requires));
  return `<article class="profile"><div class="profile-image"><img src="${person.image}" alt=""></div>
    <div class="profile-copy"><p class="kicker">${person.role}</p><h2 id="overlay-title">${person.name}</h2><p>${person.intro}</p>
    ${person.comment?`<blockquote>${person.comment}</blockquote>`:''}
    ${updates.map(update=>`<p>${update.text}</p>`).join('')}</div></article>`;
}
function showOverlay(html,control) {
  if(!overlay.open)overlayReturn=control??document.activeElement;
  overlay.innerHTML=html;
  if(!overlay.open)overlay.showModal();
  overlay.querySelector('button')?.focus();
}
function showProfile(id,first=false,control=null) {
  if(first)pendingIntro=id;
  showOverlay(displayProfile(id)+
    button(first?'会話に戻る':'捜査手帳に戻る',first?'close-overlay':'journal','primary'),control);
}
function showJournal(control) {
  const evidenceList=state.held.map(id=>`<div class="file"><dt>${episodeFiles[id][0]}</dt><dd>${episodeFiles[id][1]}</dd></div>`).join('');
  showOverlay(`<h2 id="overlay-title">捜査手帳</h2>
    <section><h3>人物</h3><div class="options">${state.seen.map(id=>button(characters[id].name,'profile:'+id)).join('')||'まだ紹介された人物はいません。'}</div></section>
    <section><h3>資料</h3>${evidenceList?`<dl>${evidenceList}</dl>`:'<p>まだ資料はありません。</p>'}</section>
    ${state.hypotheses.length?`<section><h3>仮説</h3>${state.hypotheses.map(id=>`<p>${hypothesisRecipes[id].label}</p>`).join('')}</section>`:''}
    ${button('閉じる','close-overlay','primary')}`,control);
}
function closeOverlay() {
  const introduced=pendingIntro;
  pendingIntro=null;
  if(introduced)state.seen.push(introduced);
  overlay.close();
  if(introduced)return render('advance');
  overlayReturn?.focus();
}

function updateStage() {
  const lastReaction=['investigate','deduce'].includes(state.view)&&state.notice?.site===state.scene?state.notice:null;
  const frame=lastReaction?{...state,scene:'reaction',reaction:lastReaction,at:reactionOutcome(lastReaction).lines.length-1}:state;
  const source=currentScene(frame);
  const line=source.lines[frame.at];
  const actor=line.voice==='thought'?'shima':line.voice;
  const partner=source.lines.slice(0,frame.at+1).reverse()
    .find(row=>row.voice!=='shima'&&Object.hasOwn(characters,row.voice))?.voice??source.partner;
  const target=dialogue.querySelector('.scene-stage');
  target.className='scene-stage '+source.background;
  const bg=target.querySelector('.scene-bg');
  bg.hidden=source.background==='office';
  if(!bg.hidden){
    const src=`../assets/bg/${source.background}.webp`;
    if(bg.getAttribute('src')!==src)bg.src=src;
  }
  for(const [side,id] of [['left','shima'],['right',partner]]){
    const image=target.querySelector('.position-'+side);
    image.hidden=!state.seen.includes(id);
    const src=portraitPath(id,id===line.voice?line.expression:undefined,'../');
    if(image.getAttribute('src')!==src)image.src=src;
    image.alt=nameFor(id);
    image.className=`scene-portrait portrait-${id} position-${side}${id===line.voice?' is-speaking':''}`;
  }
  dialogue.querySelector('.vn-frame').dataset.mode=line.voice==='thought'?'narration':line.voice==='radio'?'offstage':'speech';
  dialogue.querySelector('.scene-title').textContent=source.provisional?source.title+' ／ 仮シナリオ':source.title;
  dialogue.querySelector('.scene-progress').textContent=`${frame.at+1} / ${source.lines.length}`;
  const surface=dialogue.querySelector('.advance-surface');
  surface.hidden=state.view!=='read';
  dialogue.querySelector('[data-action="back"]').disabled=state.view!=='read'||!state.at;
  dialogue.querySelector('[data-action="instant"]').setAttribute('aria-pressed',String(instantText));
  const key=`${frame.scene}:${frame.reaction?.site??''}:${frame.reaction?.card??''}:${frame.at}`;
  const pending=state.view==='read'&&Object.hasOwn(characters,actor)&&!state.seen.includes(actor);
  const cue=dialogue.querySelector('.advance-cue');
  if(key!==drawnLine||pending){
    finishReveal();
    dialogue.querySelector('.nameplate').textContent=nameFor(line.voice);
    dialogue.querySelector('.speech-box p').textContent=line.text;
    dialogue.querySelector('.dialogue-announcement').textContent=pending?'':nameFor(line.voice)+'　'+line.text;
    drawnLine=pending?'':key;
    if(!pending&&state.view==='read'){
      setAdvanceCue(source,cue,surface);
      revealLine(dialogue);
    }
  }
  if(state.view!=='read'){
    finishReveal();
    cue.textContent='';
  }
  if(pending&&pendingIntro!==actor)showProfile(actor,true,surface);
}
function setAdvanceCue(source,cue,surface) {
  const labels={ticket:'福引券を選ぶ',cards:'手札を見る',result:'聞き込みに戻る',end:'事件簿を閉じる'};
  const text=state.at===source.lines.length-1?(labels[source.next]??'次の場面へ'):'次へ';
  cue.textContent=text+' ▸';
  surface.setAttribute('aria-label',text);
}
function evidenceChoices() {
  return state.held.map(id=>button(episodeFiles[id][0],'combine-file:'+id,'secondary',pressed(state.files.includes(id)))).join('');
}
function outcomeNotice() {
  if(state.notice?.site!==state.scene)return '';
  const outcome=reactionOutcome(state.notice);
  const text=state.notice.files.length?`手帳に記録：${state.notice.files.map(id=>episodeFiles[id][0]).join(' ／ ')}`
    :outcome.files.length?'この資料はすでに捜査手帳にあります。'
    :outcome.type==='backfire'?'相手の手を止めてしまった。別の聞き方を試せます。':'新しい資料は得られなかった。続けて調べられます。';
  return text;
}
function investigationPanel() {
  const site=state.scene, data=investigationData[site], hand=state.hands[site];
  const review=reviewOptions(site);
  const showCombine=Object.keys(hypothesisRecipes).some(id=>!state.hypotheses.includes(id));
  const routes=investigationRoutes.filter(routeAllowed);
  return `<section class="investigation" aria-labelledby="panel-heading">
    <div class="card-hand"><div class="card-hand-heading"><h2 id="panel-heading" tabindex="-1">${data.prompt}</h2>
    <span>手札 ${hand.length} 枚</span></div><div class="cards">${hand.map(id=>{
      const card=actionCards[id], selected=state.selectedCard===id;
      return button(cardFace(card.kind,actionKinds[card.kind],card.name,card.hint,selected), 'select:'+id,
        'action kind-'+card.kind,pressed(selected));
    }).join('')}</div>
    <div class="card-actions">${button('この札を切る','play','primary',state.selectedCard?'':'disabled')}
    ${button('右端の札を交換','exchange','secondary',Object.keys(data.outcomes).length>hand.length?'':'disabled')}</div></div>
    ${review.length?`<details class="review"><summary>カードを使わずに再調査する</summary><div class="options">${review.map(([card,label])=>button(label,'review:'+card)).join('')}</div></details>`:''}
    ${showCombine?`<div class="options">${button(state.combining?'照合欄を閉じる':'証拠を組み合わせる','combine','secondary',state.held.length<2?'disabled':'')}</div>`:''}
    ${state.combining&&showCombine?`<section class="combine-panel" aria-label="証拠の照合"><h3>照合する資料を2つ選ぶ</h3>
    <div class="options">${evidenceChoices()}</div><p role="status">${panelNotice}</p>${button('2つを照合する','check','primary',state.files.length===2?'':'disabled')}</section>`:''}
    ${routes.length||canDeduce()?`<nav aria-label="次の調査">${routes.map(route=>button(route.label,'site:'+route.to)).join('')}
      ${canDeduce()?button('最終推理へ','deduce','primary'):''}</nav>`:''}
  </section>`;
}
function deductionPanel() {
  return `<section class="deduction-panel"><p class="kicker">後半・仮シナリオ</p><h2 id="panel-heading" tabindex="-1">最終推理</h2>
    ${finalDeduction.questions.map(question=>{
      const answer=state.answers[question.id]??{};
      return `<fieldset><legend>${question.prompt}</legend><div class="options">${question.choices.map(([id,label])=>
        button(label,`answer:${question.id}:choice:${id}`,'secondary',pressed(answer.choice===id))).join('')}</div>
        <h3>根拠となる資料</h3><div class="options">${state.held.map(id=>button(episodeFiles[id][0],
          `answer:${question.id}:file:${id}`,'secondary',pressed(answer.file===id))).join('')}</div></fieldset>`;
    }).join('')}
    <p role="status">${panelNotice}</p><div class="options">${button('推理を話す','submit','primary',
       finalDeduction.questions.every(({id})=>state.answers[id]?.choice&&state.answers[id]?.file)?'':'disabled')}
    ${button('調査に戻る','return-investigation')}</div></section>`;
}
function panelContent() {
  switch(state.view){
    case 'title':return `<div class="cover"><div class="kicker">札付き探偵 ／ 第一話</div><h1 id="panel-heading" tabindex="-1">二枚の福引券</h1><p>うちの事務所の前に、行列ができている。<br>六年やってきて、初めてのことだ。</p><p>後半・結末は通しプレイ確認用の仮シナリオです。</p>${button('ドアを開ける','start','primary')}</div>`;
    case 'ticket':return `<section><h2 id="panel-heading" tabindex="-1">どっちの券を取る？</h2><div class="options">${button('角の折れた券','ticket:ticketLeft')}${button('まっすぐな券','ticket:ticketRight')}</div></section>`;
    case 'investigate':return investigationPanel();
    case 'deduce':return deductionPanel();
    case 'end':return `<section class="episode-end"><p class="kicker">第一話 完 ／ 仮エンディング</p><h2 id="panel-heading" tabindex="-1">${encode(finalDeduction.endTitle)}</h2><p>捜査手帳に ${state.held.length} 件の資料が残りました。</p></section>`;
    default:return '';
  }
}
function render(focus) {
  dialogue.hidden=state.view==='title';
  panel.dataset.mode=state.view;
  if(dialogue.hidden){
    finishReveal();
    drawnLine='';
  }else updateStage();
  const feedback=state.view==='investigate'?outcomeNotice():'';
  if(statusMessage.textContent!==feedback)statusMessage.textContent=feedback;
  panel.innerHTML=panelContent();
  save();
  if(pendingIntro)return;
  if(focus==='heading')panel.querySelector('#panel-heading')?.focus();
  else if(focus==='advance')dialogue.querySelector('.advance-surface').focus({preventScroll:true});
  else if(focus)panel.querySelector(`[data-action="${focus}"]`)?.focus({preventScroll:true});
}

function act(action,control) {
  const [type,id,field,value]=action.split(':');
  if(type==='close-overlay')return closeOverlay();
  if(type==='journal')return showJournal(control);
  if(type==='profile'&&state.seen.includes(id))return showProfile(id,false,control);
  if(pendingIntro)return;
  if(type==='instant')return toggleInstant(control);
  if(type==='advance')return advance();
  if(type==='start'&&state.view==='title'){window.scrollTo(0,0);return playScene('office')}
  if(type==='back'&&state.view==='read'&&state.at>0){state.at--;return render('advance')}
  if(type==='ticket'&&state.view==='ticket'&&['ticketLeft','ticketRight'].includes(id))return playScene(id);
  if(state.view==='deduce'){
    if(type==='return-investigation'){panelNotice='';return enterInvestigation(state.scene)}
    if(type==='submit')return submitDeduction();
    const question=finalDeduction.questions.find(q=>q.id===id);
    if(type==='answer'&&question&&((field==='choice'&&question.choices.some(([id])=>id===value))||
      (field==='file'&&state.held.includes(value)))){
      state.answers[id]={...state.answers[id],[field]:value};
      panelNotice='';
      return render(action);
    }
  }
  if(state.view!=='investigate')return;
  const hand=state.hands[state.scene];
  if(type==='select'&&hand.includes(id)){
    state.selectedCard=state.selectedCard===id?null:id;
    return render(action);
  }
  if(type==='play'&&hand.includes(state.selectedCard))return playCard(state.selectedCard);
  if(type==='exchange'){
    const [replacement]=drawCards(Object.keys(investigationData[state.scene].outcomes).filter(id=>!hand.includes(id)),1);
    if(!replacement)return;
    if(state.selectedCard===hand.at(-1))state.selectedCard=null;
    hand[hand.length-1]=replacement;
    return render(action);
  }
  if(type==='review'&&reviewOptions(state.scene).some(([card])=>card===id))return playCard(id);
  if(type==='combine'&&state.held.length>=2&&Object.keys(hypothesisRecipes).some(id=>!state.hypotheses.includes(id))){
    state.combining=!state.combining;state.files=[];panelNotice='';
    return render(action);
  }
  if(type==='combine-file'&&state.combining&&state.held.includes(id)){
    if(state.files.includes(id))state.files=state.files.filter(file=>file!==id);
    else if(state.files.length<2)state.files.push(id);
    panelNotice='';
    return render(action);
  }
  if(type==='check'&&state.combining&&state.files.length===2)return matchHypothesis();
  if(type==='site'&&investigationRoutes.some(route=>route.to===id&&routeAllowed(route))){
    state.notice=null;
    if(state.attempts[id])return enterInvestigation(id);
    return playScene(id);
  }
  if(type==='deduce'&&canDeduce()){
    state.view='deduce';panelNotice='';
    return render('heading');
  }
}
function handleClick(event) {
  const control=event.target.closest('[data-action]');
  if(control&&!control.disabled)act(control.dataset.action,control);
}
host.addEventListener('click',handleClick);
overlay.addEventListener('click',handleClick);
overlay.addEventListener('cancel',event=>{event.preventDefault();closeOverlay()});
if(typeof Image==='function')preloadPortraits('../');
render();
