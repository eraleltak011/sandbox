const host=document.querySelector('#stage');
const dialogue=host.querySelector('.visual-novel');
const panel=host.querySelector('.episode-panel');
const statusMessage=host.querySelector('.episode-status');
const overlay=document.querySelector('#case-overlay');
const nameFor=voice=>characters[voice]?.name??({thought:'志摩・心の声',radio:'街頭放送'}[voice]??'');
const encode=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,action,style='secondary',attrs='')=>`<button type="button" class="${style}" data-action="${action}" ${attrs}>${label}</button>`;
const pressed=value=>`aria-pressed="${value}"`;
let {state,incompatible}=readCheckpoint();
let drawnLine='', panelNotice='', pendingIntro=null;
let overlayReturn=null;

function save() {
  if(incompatible||state.view==='title')return;
  try{localStorage.setItem(saveId,JSON.stringify(state))}catch{}
}
function debugReset(control){
  if(!window.confirm('この試作の進行を消して、タイトルに戻りますか？'))return;
  clearCheckpoints();
  const menu=control.closest('details');
  menu.open=false;
  menu.querySelector('summary').focus();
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
function clearCheckpoints() {
  try{for(const id of saveIds)localStorage.removeItem(id)}catch{}
  state=fresh();
  incompatible=false;
}
function enterInvestigation(node) {
  const site=episodeScenes[node].site??node;
  const session=state.interviews[site]??=newInterview(site,node);
  session.node=node;
  Object.assign(state,{view:'investigate',scene:node,visit:site,at:lastLine(node),selectedCard:null,combining:false,files:[]});
  panelNotice='';
  render('heading');
}
function closeInterview() {
  playScene(interviewFlow[state.visit].close);
}
function finishReaction() {
  const {site,card,node}=state.reaction;
  const outcome=cardOutcome(site,card,node);
  const session=state.interviews[site];
  const files=applyEffects(state,outcome);
  state.notice={files,type:outcome.type};
  state.reaction=null;
  if(outcome.end||!session.remaining||!session.hand.length)return closeInterview();
  const topic=rulesFor(site).actions-session.remaining-1;
  const topics=interviewFlow[site].topics;
  const next=outcome.next??topics[topic]??topics.at(-1);
  if(next)return playScene(next);
  closeInterview();
}
function canDeduce() {return requirementsMet(state,finalDeduction.requires)}
function proofFor(question,id) {
  return (question.proofs.includes(id)||(question.hypothesisProofs??[]).includes(id))&&
    requirementsMet(state,question.proofRequires?.[id]);
}
function hasProof(question) {
  return state.held.some(id=>proofFor(question,id))||state.hypotheses.some(id=>proofFor(question,id));
}
function routeAllowed(route) {
  return route.from.includes(state.visit)&&requirementsMet(state,route.requires)&&!state.interviews[route.to]?.complete;
}
function availableEvents() {
  return Object.entries(investigationEvents).filter(([id,event])=>
    !state.events.includes(id)&&(!event.from||event.from.includes(state.visit))&&requirementsMet(state,event.requires)&&
    (!event.missingProof||(canDeduce()&&!hasProof(finalDeduction.questions.find(q=>q.id===event.missingProof)))));
}
function activeRecipes() {
  return Object.entries(hypothesisRecipes).flatMap(([id,hypothesis])=>
    hypothesis.recipes.filter(recipe=>
      !(recipe.proves?state.proven:state.hypotheses).includes(id)&&
      (!recipe.from||recipe.from.includes(state.visit))&&requirementsMet(state,recipe.requires))
      .map(recipe=>[id,recipe]));
}
function recipeInputs(recipe) {return [...(recipe.files??[]),...(recipe.testimony??[]),...(recipe.hypotheses??[])]}
function combineChoices() {return [...state.held,...state.hypotheses]}
function canCombine() {return activeRecipes().some(([,recipe])=>recipeInputs(recipe).length<=combineChoices().length)}
function startEvent(id,event) {
  state.returnTo=state.scene;
  state.event=id;
  state.notice=null;
  playScene(event.scene);
}
function advance() {
  if(state.view!=='read'||pendingIntro||finishReveal())return;
  const current=currentScene(state);
  if(state.at+1<current.lines.length){
    state.at++;
    return render();
  }
  if(current.effects){
    const files=applyEffects(state,current.effects);
    if(files.length)state.notice={files};
  }
  switch(current.next) {
    case 'ticket':state.view='ticket';return render('heading');
    case 'cards':return enterInvestigation(state.scene);
    case 'result':return finishReaction();
    case 'complete-interview':
      state.interviews[state.visit].complete=true;
      return enterInvestigation(state.scene);
    case 'resume-investigation':{
      if(state.event)state.events.push(state.event);
      const node=state.returnTo;
      state.event=null;
      state.returnTo=null;
      return enterInvestigation(node);
    }
    case 'end':state.view='end';return render('heading');
    default:{
      const next=(current.branches??[]).find(branch=>requirementsMet(state,branch.requires))?.next??current.next;
      return playScene(next);
    }
  }
}
function matchHypothesis() {
  const recipe=activeRecipes().find(([,item])=>{
    const inputs=recipeInputs(item);
    return inputs.length===state.files.length&&inputs.every(id=>state.files.includes(id));
  });
  if(!recipe){
    panelNotice='その組み合わせからは、新しい仮説を立てられなかった。';
    return render('check');
  }
  const [id,item]=recipe;
  const effects={...item.effects,hypotheses:[id,...(item.effects?.hypotheses??[])]};
  if(item.proves)effects.proven=[id,...(effects.proven??[])];
  applyEffects(state,effects);
  state.combining=false;
  state.files=[];
  state.notice=null;
  if(item.scene){
    state.returnTo=state.scene;
    return playScene(item.scene);
  }
  state.notice={files:[id]};
  render('heading');
}
function submitDeduction() {
  if(!finalDeduction.questions.every(({id})=>state.answers[id]?.choice&&state.answers[id]?.file))return;
  const errors=finalDeduction.questions.filter(question=>{
    const {choice,file}=state.answers[question.id];
    return choice!==question.answer||!proofFor(question,file);
  });
  if(errors.length){
    panelNotice=errors.map(question=>question.retry).join(' ');
    return render('submit');
  }
  applyEffects(state,finalDeduction.effects);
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
  const evidenceList=kind=>state.held.filter(id=>fileKind(id)===kind)
    .map(id=>`<div class="file"><dt>${episodeFiles[id][0]}</dt><dd>${episodeFiles[id][1]}</dd></div>`).join('');
  showOverlay(`<h2 id="overlay-title">捜査手帳</h2>
    <section><h3>人物</h3><div class="options">${state.seen.map(id=>button(characters[id].name,'profile:'+id)).join('')||'まだ紹介された人物はいません。'}</div></section>
    ${['証拠','証言'].map(kind=>{
      const entries=evidenceList(kind);
      return `<section><h3>${kind}</h3>${entries?`<dl>${entries}</dl>`:'<p>まだありません。</p>'}</section>`;
    }).join('')}
    ${state.hypotheses.length?`<section><h3>仮説</h3>${state.hypotheses.map(id=>`<p>${hypothesisRecipes[id].label}${state.proven.includes(id)?'（確認済み）':''}</p>`).join('')}</section>`:''}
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
  const frame=state;
  const source=currentScene(frame);
  const line=source.lines[frame.at];
  const actor=line.voice==='thought'?'shima':line.voice;
  const partner=source.lines.slice(0,frame.at+1).reverse()
    .find(row=>row.voice!=='shima'&&Object.hasOwn(characters,row.voice))?.voice??source.partner;
  const target=dialogue.querySelector('.scene-stage');
  target.className='scene-stage '+source.background;
  const effect=line.effect??source.effect;
  if(state.view==='read'&&effect)target.dataset.effect=effect;
  else delete target.dataset.effect;
  const bg=target.querySelector('.scene-bg');
  bg.hidden=source.background==='office';
  if(!bg.hidden){
    const src=`../assets/bg/${source.background}.webp`;
    if(bg.getAttribute('src')!==src)bg.src=src;
  }
  for(const [side,id] of [['left','shima'],['right',partner]]){
    const image=target.querySelector('.position-'+side);
    image.hidden=!state.seen.includes(id);
    const pose=id===actor?characters[id]?.poses?.[line.pose]:null;
    const src=pose??portraitPath(id,id===actor?line.expression:undefined,'../');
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
      const sound=line.sound??(frame.at===0?source.sound:null);
      if(sound&&typeof Audio==='function')new Audio(sound).play().catch(()=>{});
    }
  }
  if(state.view!=='read'){
    finishReveal();
    cue.textContent='';
  }
  if(pending&&pendingIntro!==actor)showProfile(actor,true,surface);
}
function setAdvanceCue(source,cue,surface) {
  const labels={ticket:'福引券を選ぶ',cards:'手札を見る',result:'次の話題へ','complete-interview':'聞き込みを終える','resume-investigation':'手帳を確認する',end:'事件簿を閉じる'};
  const text=state.at===source.lines.length-1?(labels[source.next]??'次の場面へ'):'次へ';
  cue.textContent=text+' ▸';
  surface.setAttribute('aria-label',text);
}
function choiceLabel(id) {return episodeFiles[id]?.[0]??hypothesisRecipes[id].label}
function evidenceChoices() {
  return combineChoices().map(id=>button(choiceLabel(id),'combine-file:'+id,'secondary',pressed(state.files.includes(id)))).join('');
}
function outcomeNotice() {
  if(!state.notice)return '';
  if(state.notice.files.length)return `手帳に記録：${state.notice.files.map(choiceLabel).join(' ／ ')}`;
  if(state.notice.type==='backfire')return '相手の手を止めてしまった。';
  return '新しい資料は得られなかった。';
}
function investigationPanel() {
  const site=state.visit, data=investigationData[site], session=state.interviews[site];
  const {hand,remaining,exchanges,complete}=session;
  if(!complete)return `<section class="investigation" aria-labelledby="panel-heading">
    <div class="card-hand"><div class="card-hand-heading"><h2 id="panel-heading" tabindex="-1">${data.prompt}</h2>
    <span>残り行動 ${remaining} 回 ／ 交換 ${exchanges} 回</span></div><div class="cards">${hand.map(id=>{
      const card=actionCards[id], selected=state.selectedCard===id;
      return button(cardFace(card.kind,actionKinds[card.kind],card.name,card.hint,selected), 'select:'+id,
        'action kind-'+card.kind,pressed(selected));
    }).join('')}</div>
    <div class="card-actions">${button('この札を切る','play','primary',state.selectedCard?'':'disabled')}
    ${button('右端の札を交換','exchange','secondary',exchanges&&availableCards(site,session.node,session).length?'':'disabled')}</div></div>
  </section>`;
  const recipes=activeRecipes();
  const maxInputs=Math.max(0,...recipes.map(([,recipe])=>recipeInputs(recipe).length));
  const routes=investigationRoutes.filter(routeAllowed);
  const events=availableEvents();
  return `<section class="investigation" aria-labelledby="panel-heading">
    <h2 id="panel-heading" tabindex="-1">${canDeduce()?'資料の確認と最終推理':'聞き込み完了'}</h2>
    ${recipes.length?`<div class="options">${button(state.combining?'照合欄を閉じる':'証拠・証言を組み合わせる','combine','secondary',canCombine()?'':'disabled')}</div>`:''}
    ${state.combining&&recipes.length?`<section class="combine-panel" aria-label="資料の照合"><h3>照合する資料を選ぶ（最大 ${maxInputs} 件）</h3>
    <div class="options">${evidenceChoices()}</div><p role="status">${panelNotice}</p>${button('照合する','check','primary',state.files.length?'':'disabled')}</section>`:''}
    <nav aria-label="次の調査">${routes.map(route=>button(route.label,'site:'+route.to,'primary')).join('')}
      ${canDeduce()?button('最終推理へ','deduce','primary'):''}</nav>
    ${events.length?`<section class="review"><h3>再調査</h3><p>ニイナ「先生、推理を裏づける資料を確かめておきましょう。」</p>
      <div class="options">${events.map(([id,event])=>button(event.label,'event:'+id)).join('')}</div></section>`:''}
  </section>`;
}
function deductionPanel() {
  return `<section class="deduction-panel"><p class="kicker">後半・仮シナリオ</p><h2 id="panel-heading" tabindex="-1">最終推理</h2>
    ${finalDeduction.questions.map(question=>{
      const answer=state.answers[question.id]??{};
      return `<fieldset><legend>${question.prompt}</legend><div class="options">${question.choices.map(([id,label])=>
        button(label,`answer:${question.id}:choice:${id}`,'secondary',pressed(answer.choice===id))).join('')}</div>
        <h3>根拠となる資料</h3><div class="options">${[...state.held,...(question.hypothesisProofs?.length?state.hypotheses:[])].map(id=>button(choiceLabel(id),
          `answer:${question.id}:file:${id}`,'secondary',pressed(answer.file===id))).join('')}</div></fieldset>`;
    }).join('')}
    <p role="status">${panelNotice}</p><div class="options">${button('推理を話す','submit','primary',
       finalDeduction.questions.every(({id})=>state.answers[id]?.choice&&state.answers[id]?.file)?'':'disabled')}
    ${button('調査に戻る','return-investigation')}</div></section>`;
}
function panelContent() {
  switch(state.view){
    case 'title':if(incompatible)return `<section><h1>保存データを再開できません</h1>
      <p>保存形式が異なるか、データが壊れています。</p>${button('保存を消して始める','clear-save','primary')}</section>`;
      return `<div class="cover"><div class="kicker">札付き探偵 ／ 第一話</div><h1 id="panel-heading" tabindex="-1">二枚の福引券</h1><p>うちの事務所の前に、行列ができている。<br>六年やってきて、初めてのことだ。</p><p>後半・結末は通しプレイ確認用の仮シナリオです。</p>${button('ドアを開ける','start','primary')}</div>`;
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
  const feedback=['read','investigate'].includes(state.view)?outcomeNotice():'';
  if(statusMessage.textContent!==feedback)statusMessage.textContent=feedback;
  panel.innerHTML=panelContent();
  save();
  if(pendingIntro)return;
  if(focus==='heading')panel.querySelector('#panel-heading')?.focus();
  else if(focus==='advance')dialogue.querySelector('.advance-surface').focus();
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
  if(type==='clear-save'&&incompatible&&window.confirm('既存の保存データを消去しますか？')){
    clearCheckpoints();
    return render();
  }
  if(type==='start'&&state.view==='title'&&!incompatible){window.scrollTo(0,0);return playScene('office')}
  if(type==='back'&&state.view==='read'&&state.at>0){state.at--;return render('advance')}
  if(type==='ticket'&&state.view==='ticket'&&['ticketLeft','ticketRight'].includes(id))return playScene(id);
  if(state.view==='deduce'){
    if(type==='return-investigation'){panelNotice='';return enterInvestigation(state.interviews[state.visit].node)}
    if(type==='submit')return submitDeduction();
    const question=finalDeduction.questions.find(q=>q.id===id);
    if(type==='answer'&&question&&((field==='choice'&&question.choices.some(([id])=>id===value))||
      (field==='file'&&(state.held.includes(value)||(question.hypothesisProofs?.length&&state.hypotheses.includes(value)))))){
      state.answers[id]={...state.answers[id],[field]:value};
      panelNotice='';
      return render(action);
    }
  }
  if(state.view!=='investigate')return;
  const session=state.interviews[state.visit];
  if(!session.complete){
    if(type==='select'&&session.hand.includes(id)){
      state.selectedCard=state.selectedCard===id?null:id;
      return render(action);
    }
    if(type==='play'&&useCard(state,state.selectedCard))return render('advance');
    if(type==='exchange'&&exchangeCard(state))return render(action);
    return;
  }
  if(type==='combine'&&canCombine()){
    state.combining=!state.combining;state.files=[];panelNotice='';
    return render(action);
  }
  if(type==='combine-file'&&state.combining&&combineChoices().includes(id)){
    if(state.files.includes(id))state.files=state.files.filter(file=>file!==id);
    else if(activeRecipes().some(([,recipe])=>recipeInputs(recipe).length>state.files.length))state.files.push(id);
    panelNotice='';
    return render(action);
  }
  if(type==='check'&&state.combining&&state.files.length)return matchHypothesis();
  if(type==='site'&&investigationRoutes.some(route=>route.to===id&&routeAllowed(route))){
    state.notice=null;
    return playScene(id);
  }
  if(type==='event'){
    const entry=availableEvents().find(([key])=>key===id);
    if(entry)return startEvent(...entry);
  }
  if(type==='deduce'&&canDeduce()){
    state.view='deduce';state.combining=false;state.files=[];panelNotice='';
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
