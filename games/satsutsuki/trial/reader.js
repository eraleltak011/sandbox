const host=document.querySelector('#stage');
const dialogue=host.querySelector('.visual-novel');
const personAdded=dialogue.querySelector('.person-added');
const panel=host.querySelector('.episode-panel');
const stageFrame=dialogue.querySelector('.vn-frame');
const stageHandSlot=stageFrame.querySelector('.stage-hand-slot');
const readerTools=dialogue.querySelector('.reader-controls');
const readerToolsHome=dialogue.querySelector('.reader-controls-home');
const phoneReaderMenu=dialogue.querySelector('.phone-reader-menu');
const phoneQuick=dialogue.querySelector('.phone-quick-controls');
const phoneDock=dialogue.querySelector('.phone-dock');
const phoneAdvanceSlot=phoneDock.querySelector('.phone-advance-slot');
const advanceHome=stageFrame.querySelector('.advance-home');
const advanceControl=advanceHome.querySelector('.advance-surface');
const phoneRecord=dialogue.querySelector('.phone-record');
let phoneRecordReturn=null;
function phoneRecordOpen(){return Boolean(phoneRecord.replaceChildren&&!phoneRecord.hidden);}
function markPhoneRecordControl(){
  for(const control of phoneQuick.querySelectorAll('[aria-controls="phone-record"]'))control.setAttribute('aria-expanded',String(!phoneRecord.hidden&&control===phoneRecordReturn));
}
function closePhoneRecord(restore=true){
  if(!phoneRecordOpen())return;
  phoneRecord.hidden=true;
  phoneRecord.replaceChildren();
  markPhoneRecordControl();
  if(restore)phoneRecordReturn?.focus({preventScroll:true});
  phoneRecordReturn=null;
}
const phoneLastLine=readerTools.querySelector('.phone-last-line');
const portraitHandMedia=window.matchMedia('(max-width: 620px) and (orientation: portrait)');
const statusMessage=host.querySelector('#investigation-feedback');
const overlay=document.querySelector('#case-overlay');
const nameFor=voice=>characters[voice]?.name??({thought:'志摩・心の声',radio:'街頭放送'}[voice]??'');
const encode=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,action,style='secondary',attrs='')=>`<button type="button" class="${style}" data-action="${action}" ${attrs}>${label}</button>`;
const pressed=value=>`aria-pressed="${value}"`;
let {state,incompatible}=readCheckpoint();
let drawnLine='', panelNotice='', pendingIntro=null;
let overlayReturn=null, cardFlight=null;
const audioPanel=dialogue.querySelector('.trial-audio');
const trialAudio=makeTrialAudioPlayer(src=>new Audio(src),({active,message})=>{
  for(const id of Object.keys(trialAudioSamples)){
    audioPanel.querySelector('[data-action="audio:'+id+'"]').setAttribute('aria-pressed',String(active===id));
  }
  audioPanel.querySelector('.audio-feedback').textContent=message;
});
function updateTrialAudio(){
  const line=state.view==='read'?currentScene(state).lines[state.at]:null;
  const mode=line?.audioCue;
  const ids=trialAudioSets[mode]??[];
  trialAudio.setCue(ids.length?mode:null);
  audioPanel.hidden=!ids.length;
  audioPanel.querySelector('#trial-audio-title').textContent=mode==='comparison'?'録音を聴き比べる':'通りで聞こえた音';
  audioPanel.querySelector('.audio-hint').textContent=mode==='comparison'
    ?'咳の回数と、金属音の終わり方に注目。もう一度押すと停止します。音なしでも先に進めます。'
    :'短い抜粋です。再生せずに会話を進めることもできます。';
  for(const id of Object.keys(trialAudioSamples)){
    audioPanel.querySelector('[data-action="audio:'+id+'"]').hidden=!ids.includes(id);
  }
}

function save() {
  if(incompatible||state.view==='title')return;
  try{localStorage.setItem(saveId,JSON.stringify(state))}catch{}
}
function debugReset(control){
  if(!window.confirm('この試作の進行を消して、タイトルに戻りますか？'))return;
  closePhoneRecord(false);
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
  const {site,card}=state.reaction;
  const outcome=selectedOutcome(state.reaction);
  const session=state.interviews[site];
  const files=applyEffects(state,outcome);
  state.notice={files,type:outcome.type};
  state.journalLog.push({kind:'card',site,id:card,result:outcome.type,found:files});
  state.reaction=null;
  if(outcome.end||!session.remaining||!session.hand.length)return closeInterview();
  const topic=rulesFor(site).actions-session.remaining-1;
  const topics=interviewFlow[site].topics;
  const next=outcome.next??topics[topic]??topics.at(-1);
  if(next)return playScene(next);
  closeInterview();
}
function canDeduce() {return requirementsMet(state,finalDeduction.requires)}
function deductionFiles() {return [...state.held,...state.hypotheses]}
function evidenceAvailable(question,id) {
  return deductionFiles().includes(id)&&requirementsMet(state,question.proofRequires?.[id]);
}
function hasProof(question) {
  return question.combinations.some(pair=>pair.every(id=>evidenceAvailable(question,id)));
}
function answerComplete(question) {
  const answer=state.answers[question.id];
  return answer?.choice&&question.grounds.every((_,index)=>answer.grounds?.[index]);
}
function routeAllowed(route) {
  return route.from.includes(state.visit)&&requirementsMet(state,route.requires)&&!state.interviews[route.to]?.complete;
}
function availableEvents() {
  const complete=state.interviews[state.visit]?.complete;
  return Object.entries(investigationEvents).filter(([id,event])=>
    (complete||event.duringInterview)&&!state.events.includes(id)&&
    (!event.from||event.from.includes(state.visit))&&requirementsMet(state,event.requires)&&
    (!event.check||canDeduce())&&(!event.missingFile||!state.held.includes(event.missingFile))&&
    (!event.missingProof||!hasProof(finalDeduction.questions.find(q=>q.id===event.missingProof))));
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
    case 'review-choice':state.view='review';return render('heading');
    case 'resume-office':{
      Object.assign(state,{scene:'office',at:state.officeAt,officeAt:null});
      applyEffects(state,{flags:['officePractice']});
      return render('advance');
    }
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
  state.journalLog.push({kind:'hypothesis',id,proved:item.proves===true});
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
  if(!finalDeduction.questions.every(answerComplete))return;
  const errors=finalDeduction.questions.filter(question=>{
    const {choice,grounds}=state.answers[question.id];
    return choice!==question.answer||!question.combinations.some(pair=>
      pair.every((id,index)=>id===grounds[index]&&evidenceAvailable(question,id)));
  });
  if(errors.length){
    panelNotice=errors.map(question=>question.retry).join(' ');
    return render('submit');
  }
  applyEffects(state,finalDeduction.effects);
  playScene(finalDeduction.scene);
}

function displayProfile(id,first) {
  const person=characters[id];
  const updates=(person.updates??[]).filter(update=>state.held.includes(update.requires)||state.hypotheses.includes(update.requires));
  if(person.portraitBackdrop){
    return `<article class="character-sheet ${first?'character-arrival':''}" style="--backdrop:url('${person.portraitBackdrop}');--crop:${person.portraitPosition}">
      <div class="character-scene"><img src="${person.image}" alt=""></div>
      <div class="character-paper"><h2 id="overlay-title" tabindex="-1">${person.name}</h2><p class="character-role">${person.role}</p><p>${person.intro}</p>
      ${updates.map(update=>`<p class="character-note"><b>追記</b> ${update.text}</p>`).join('')}</div></article>`;
  }
  return `<article class="profile"><div class="profile-image"><img src="${person.image}" alt=""></div>
    <div class="profile-copy"><p class="kicker">${person.role}</p><h2 id="overlay-title" tabindex="-1">${person.name}</h2><p>${person.intro}</p>
    ${person.comment?`<blockquote>${person.comment}</blockquote>`:''}
    ${updates.map(update=>`<p>${update.text}</p>`).join('')}</div></article>`;
}
function showOverlay(html,control,{preferLower=false}={}) {
  if(preferLower&&portraitHandMedia.matches&&phoneRecord.replaceChildren&&!overlay.open){
    if(!phoneRecordOpen()||control?.matches('[aria-controls=phone-record]'))phoneRecordReturn=control??document.activeElement;
    phoneRecord.innerHTML=html.replaceAll('id="overlay-title"','id="phone-record-title"');
    phoneRecord.hidden=false;
    markPhoneRecordControl();
    (phoneRecord.querySelector('[data-journal-focus]')??phoneRecord.querySelector('h2')??phoneRecord.querySelector('button'))?.focus();
    return phoneRecord;
  }
  if(!overlay.open)overlayReturn=control??document.activeElement;
  overlay.innerHTML=html;
  if(!overlay.open)overlay.showModal();
  (overlay.querySelector('[data-journal-focus]')??overlay.querySelector('button'))?.focus();
  return overlay;
}
function showProfile(id,first=false,control=null) {
  if(first)pendingIntro=id;
  showOverlay(displayProfile(id,first)+
    button(first?'会話に戻る':'人物録に戻る',first?'close-overlay':'gallery:'+id,'primary'),control,{preferLower:!first});
}
const journalSiteNames={mio:'澪',ren:'蓮',koga:'志乃'};
const journalResultLabels={effective:'手がかりにつながった',partial:'一部が分かった',miss:'新しい資料なし',backfire:'相手が警戒した'};
function journalImage(art,cssClass,alt){
  return `<img class="${cssClass}" src="../assets/props/journal/${art.image}.webp" alt="${encode(alt)}" width="512" height="360" loading="lazy" decoding="async">`;
}
function journalEvidence(id){
  const [label,description]=episodeFiles[id],art=journalArt[id];
  if(!art)return `<article class="file"><h4>${encode(label)}</h4><p>${encode(description)}</p></article>`;
  return `<details class="journal-evidence"><summary>${journalImage(art,'journal-thumb','')}<span>${encode(label)}<small>絵と詳細を見る</small></span></summary>
    <figure>${journalImage(art,'journal-full-image',art.alt)}${art.inscription?`<figcaption>${encode(art.inscription)}</figcaption>`:''}</figure>
    <p>${encode(description)}</p></details>`;
}
function journalEntry(log){
  if(log.kind==='ticket')return `<li><b>福引で選んだ券</b><span>${log.id==='ticketLeft'?'角の折れた券':'まっすぐな券'}</span></li>`;
  if(log.kind==='hypothesis')return `<li><b>${log.proved?'仮説を確認':'照合で立てた仮説'}</b><span>${encode(hypothesisRecipes[log.id].label)}</span></li>`;
  const name=actionCards[log.id].name;
  const found=log.found.map(id=>episodeFiles[id][0]).join(' ／ ');
  return `<li><b>${journalSiteNames[log.site]}：${encode(name)}</b><span>${encode(found?'取得：'+found:journalResultLabels[log.result])}</span></li>`;
}
function showGallery(focusId,control) {
  const cards=state.seen.map(id=>{
    const person=characters[id];
    return button(`<img src="${person.image}" alt=""><span><strong>${person.name}</strong><small>${person.role}</small></span>`,'profile:'+id,'person-card');
  });
  const root=showOverlay(`<div class="journal-heading"><h2 id="overlay-title" data-journal-focus tabindex="-1">人物録</h2>${button('閉じる','close-overlay')}</div><div class="person-list">${cards.join('')||'まだ紹介された人物はいません。'}</div>${button('捜査手帳に戻る','journal')}`,control,{preferLower:true});
  if(state.seen.includes(focusId))root.querySelector(`[data-action="profile:${focusId}"]`)?.focus();
}
function showDeck(control) {
  const site=state.visit, session=state.interviews[site];
  const candidates=session?candidatesFor(site,session.node):Object.keys(actionCards);
  const ids=[...new Set([...(session?.hand??[]),...candidates,...(session?.used??[])])];
  const items=ids.map(id=>{
    const card=actionCards[id];
    const status=session?.used.includes(id)?'使用済み':
      !session?.complete&&session?.hand.includes(id)?'手札':session?.complete?'札の見本':'候補';
    return `<li class="deck-card kind-${card.kind}" data-card-state="${status}">
      <div class="deck-card-top"><span aria-hidden="true">${approachIcons[card.kind]}</span> ${actionKinds[card.kind]}<b>${status}</b></div>
      <strong>${encode(card.name)}</strong><p>${encode(card.hint)}</p></li>`;
  }).join('');
  showOverlay(`<div class="journal-heading"><h2 id="overlay-title" tabindex="-1" data-journal-focus>今日の先生の札</h2>${button('閉じる','close-overlay')}</div>
    <p>${session?.complete?'この聞き込みで使った札を見返せます。':session?'「手札」は今使える札。「候補」はこの聞き込みで引く可能性がある札です。次に引く順番は分かりません。':'聞き込みで出てくる札の見本です。実際の手札は、相手に話を聞くときに配られます。'}</p>
    <ul class="deck-list">${items}</ul>`,control,{preferLower:true});
}
function showJournal(control) {
  const evidenceList=kind=>state.held.filter(id=>fileKind(id)===kind).map(journalEvidence).join('');
  const history=state.journalLog.slice().reverse().map(journalEntry).join('');
  showOverlay(`<div class="journal-heading"><h2 id="overlay-title" tabindex="-1" data-journal-focus>捜査手帳</h2>${button('閉じる','close-overlay','secondary')}</div>
    ${button('人物録を開く','gallery')}<p class="roster-names">${state.seen.map(id=>characters[id].name).join(' ／ ')}</p>
    <details class="journal-guide"><summary>操作を見返す</summary><ul>
      <li>スマホは下の「次へ」、PCは会話欄で、全文表示、次の一言の順で進みます。「一言戻る」で読み直せます。</li>
      <li>聞き込みでは、札を選んで「この札を切る」。選んだだけでは行動は減りません。</li>
      <li>手がかりがそろったら、聞き込み画面の「証拠・証言を組み合わせる」で照合を試せます。</li>
    </ul></details>
    <details class="journal-history"><summary>選んだ行動を見返す（${state.journalLog.length}件）</summary>
      ${history?`<p class="journal-order">新しい順</p><ol>${history}</ol>`:'<p>この版で選んだ券・使った札・照合で立てた仮説が表示されます。</p>'}</details>
    ${['証拠','証言'].map(kind=>{
      const entries=evidenceList(kind);
      return `<section><h3>${kind}</h3>${entries||'<p>まだありません。</p>'}</section>`;
    }).join('')}
    ${state.hypotheses.length?`<section><h3>仮説</h3>${state.hypotheses.map(id=>`<p>${encode(hypothesisRecipes[id].label)}${state.proven.includes(id)?'（確認済み）':''}</p>`).join('')}</section>`:''}

`,control,{preferLower:true});
}

function closeOverlay() {
  if(!overlay.open&&phoneRecordOpen())return closePhoneRecord();
  const introduced=pendingIntro;
  pendingIntro=null;
  if(introduced)state.seen.push(introduced);
  overlay.close();
  if(introduced){
    render('advance');
    personAdded.textContent=characters[introduced].name+' が人物録に追加されました';
    return;
  }
  overlayReturn?.focus();
}

function updateStageCard(stage) {
  const badge=stage.querySelector('.stage-card');
  const card=state.scene==='reaction'&&state.view==='read'?actionCards[state.reaction.card]:null;
  if(!card){
    badge.hidden=true;
    badge.dataset.card='';
    cardFlight?.cancel();
    cardFlight=null;
    return;
  }
  badge.hidden=false;
  if(badge.dataset.card!==state.reaction.card){
    badge.dataset.card=state.reaction.card;
    badge.dataset.kind=card.kind;
    badge.innerHTML=`<span class="stage-card-mark">${approachIcons[card.kind]}</span>
      <span><small>切った札・${actionKinds[card.kind]}</small><strong>${encode(card.name)}</strong></span>`;
  }
}
function animateCommittedCard(from) {
  const badge=dialogue.querySelector('.scene-stage').querySelector('.stage-card');
  if(!badge.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const target=badge.getBoundingClientRect();
  if(!target.width)return;
  const nearby=from?.width&&Math.abs(from.top-target.top)<480;
  const dx=nearby?Math.max(-110,Math.min(110,from.left-target.left)):0;
  const dy=nearby?Math.max(-140,Math.min(140,from.top-target.top)):35;
  cardFlight?.cancel();
  cardFlight=badge.animate([
    {transform:`translate(${dx}px,${dy}px) rotate(-9deg) scale(.87)`,opacity:.25},
    {transform:'translate(0,-3px) rotate(1deg) scale(1.035)',opacity:1,offset:.78},
    {transform:'none',opacity:1}
  ],{duration:310,easing:'cubic-bezier(.2,.65,.25,1)'});
}
function updateStage() {
  const frame=state;
  const source=currentScene(frame);
  const line=source.lines[frame.at];
  const actor=line.voice==='thought'?'shima':line.voice;
  const partner=source.lines.slice(0,frame.at+1).reverse()
    .find(row=>row.voice!=='shima'&&Object.hasOwn(characters,row.voice))?.voice??source.partner;
  const target=dialogue.querySelector('.scene-stage');
  const backdrop=source.lines.slice(0,frame.at+1).findLast(beat=>beat.backdrop)?.backdrop??source.background;
  target.className='scene-stage '+backdrop;
  updateStageCard(target);
  const effect=line.effect??source.effect;
  if(state.view==='read'&&effect)target.dataset.effect=effect;
  else delete target.dataset.effect;
  const bg=target.querySelector('.scene-bg');
  const art={office:'trial/office',street:'trial/lottery',nightlight:'trial/nightlight'}[backdrop]??backdrop;
  bg.hidden=false;
  const phoneArt={office:'trial/office-phone',cafe:'trial/cafe-phone'}[backdrop];
  const src=`../assets/bg/${portraitHandMedia.matches&&phoneArt?phoneArt:art}.webp`;
  if(bg.getAttribute('src')!==src)bg.src=src;
  for(const [side,id] of [['left','shima'],['right',partner]]){
    const image=target.querySelector('.position-'+side);
    image.hidden=!state.seen.includes(id);
    const pose=id===actor?characters[id]?.poses?.[line.pose]:null;
    const src=pose??portraitPath(id,id===actor?line.expression:undefined,'../');
    if(image.getAttribute('src')!==src)image.src=src;
    image.alt=nameFor(id);
    image.dataset.featuredPose=pose?'true':'false';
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
      revealLine(dialogue,line.marks);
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
  const labels={ticket:'福引券を選ぶ',cards:'手札を見る',result:'次の話題へ','review-choice':'調べる箇所を選ぶ','resume-office':'事務所の会話に戻る','complete-interview':'聞き込みを終える','resume-investigation':'手帳を確認する',end:'事件簿を閉じる'};
  const text=state.at===source.lines.length-1?(labels[source.next]??'次の場面へ'):'次へ';
  cue.textContent=text+' ▸';
  surface.setAttribute('aria-label',text);
  surface.dataset.label=text+' ▸';
}
function choiceLabel(id) {return episodeFiles[id]?.[0]??hypothesisRecipes[id].label}
function evidenceChoices() {
  return combineChoices().map(id=>button(choiceLabel(id),'combine-file:'+id,'secondary',pressed(state.files.includes(id)))).join('');
}
function outcomeNotice() {
  if(state.scene==='reaction'&&state.reaction){
    const {site,card}=state.reaction;
    return '札を切った：'+actionCards[card].name+' ／ 残り行動 '+state.interviews[site].remaining+' 回';
  }
  if(!state.notice)return '';
  if(state.notice.files.length){
    const names=state.seen.filter(id=>characters[id].updates?.some(update=>state.notice.files.includes(update.requires)));
    const updated=names.length?'　人物録に追記：'+names.map(id=>characters[id].name).join(' ／ '):'';
    return '手帳に記録：'+state.notice.files.map(choiceLabel).join(' ／ ')+updated;
  }
  if(state.notice.type==='backfire')return '相手が警戒しました。この後の札の反応に影響します。';
  return '新しい資料は得られなかった。';
}
const interviewGoals={
  mio:'店主を見つけるまで、澪が何を見聞きしたかを聞く。',
  ren:'通りに流れた放送を、いつ・どうやって流したのか聞く。',
  koga:'放送の前後に、志乃が店を訪ねたかを聞く。',
};
const deductionTopics={sound:'通りで聞こえた音',person:'店の中で起きたこと'};
function missingDeductionProof() {
  return finalDeduction.questions.filter(question=>!hasProof(question));
}
function investigationGoal(site,complete,routes) {
  if(!complete)return interviewGoals[site];
  if(routes.length)return '次の行き先：'+routes.map(route=>route.label).join('、')+'。追加質問や資料の照合は、必要に応じて。';
  if(!canDeduce())return 'まだ聞き込みを終えていない相手の話を聞く。';
  const missing=missingDeductionProof();
  return missing.length
    ? missing.map(question=>deductionTopics[question.id]).join('と')+'の資料が足りない。下の「追加質問・再調査」で確かめる。'
    : '二つの推理に必要な資料がそろった。「最終推理へ」で答えと根拠を選ぶ。';
}
function goalNote(text){
  return `<p class="case-goal"><b>いまの目的</b><span>${encode(text)}</span></p>`;
}
// These describe the attempt, never the result or its proof value.
const recordingRoomIntents={
  floor:'足元に回って、配線や放送卓の下を調べる。',
  sound:'通りで聞いた音をまねて、蓮に心当たりを聞く。',
  tea:'蓮と一息ついて話す。放送卓には大事な機材がある。',
  spoon:'機材には触らず、放送卓の陰を反射で見る。',
  acting:'放送が始まったとき、人がどこにいたか再現する。',
  confess:'自分と店主の話から、蓮にとっての店主を聞く。',
};
function investigationCardHint(site,id){
  if(site==='ren'){
    if(state.flags.includes('renGuarded')){
      if(id==='sound')return '通りの音をまねる。蓮はまだテープを手放していない。';
      if(id==='confess')return '自分の失敗を話して、蓮と落ち着いて話し直す。';
    }
    return recordingRoomIntents[id]??actionCards[id].hint;
  }
  return actionCards[id].hint;
}
function investigationPanel() {
  const site=state.visit, data=investigationData[site], session=state.interviews[site];
  const {hand,remaining,exchanges,complete}=session;
  const selected=hand.includes(state.selectedCard)?actionCards[state.selectedCard]:null;
  const firstHand=site==='mio'&&session.used.length===0;
  const cue=data.cues?.find(entry=>contextMatches(state,entry,session.used.at(-1)));
  const recipes=activeRecipes();
  const maxInputs=Math.max(0,...recipes.map(([,recipe])=>recipeInputs(recipe).length));
  const routes=complete?investigationRoutes.filter(routeAllowed):[];
  const events=availableEvents();
  return `<section class="investigation" aria-labelledby="panel-heading">
    ${complete?`<h2 id="panel-heading" tabindex="-1">${canDeduce()?'資料の確認と最終推理':'聞き込み完了'}</h2>${goalNote(investigationGoal(site,complete,routes))}`:
    `<div class="card-hand"><div class="card-hand-heading"><h2 id="panel-heading" tabindex="-1">${data.prompt}</h2>
      <span>残り行動 ${remaining} 回 ／ 交換 ${exchanges} 回</span></div>
      ${goalNote(investigationGoal(site,complete,routes))}
      ${firstHand?`<aside class="first-card-guide" aria-label="最初の札の使い方"><b>初めての札</b>
        <p>札は、志摩がその場で取る行動です。<strong>観察</strong>で物を探す、<strong>再現</strong>で記憶をたどる、<strong>対話</strong>で話を引き出す。</p>
        <p><b>① 選ぶ</b> 何を試すか確認。選び直せます。 <b>② 切る</b> その行動を実行。ここで初めて残り行動が1回減ります。</p><p>札の種類は「札を見る」で見返せます。</p></aside><p class="portrait-card-guide">札を選ぶ →「この札を切る」で行動を1回使う。</p>`:''}
      ${cue?`<p class="tactical-cue">${encode(cue.text)}</p>`:''}<div class="cards">${hand.map(id=>{
        const card=actionCards[id], selected=state.selectedCard===id;
        return button(cardFace(card.kind,actionKinds[card.kind],card.name,encode(investigationCardHint(site,id)),selected), 'select:'+id,
          'action kind-'+card.kind,pressed(selected));
      }).join('')}</div>
      ${selected?`<p class="card-preview"><b>選択中：</b><strong>${encode(selected.name)}</strong><span>${encode(investigationCardHint(site,state.selectedCard))} まだ行動は使っていません。</span></p>`:''}
      <div class="card-actions">${button('この札を切る','play','primary',selected?'':'disabled')}
      ${button('右端の札を交換','exchange','secondary',exchanges&&availableCards(site,session.node,session).length?'':'disabled')}</div>
    </div>`}
    ${canCombine()?`<div class="options">${button(state.combining?'照合欄を閉じる':'証拠・証言を組み合わせる','combine')}</div>`:''}
    ${state.combining&&recipes.length?`<section class="combine-panel" aria-label="資料の照合"><h3>照合する資料を選ぶ（最大 ${maxInputs} 件）</h3>
      <div class="options">${evidenceChoices()}</div><p role="status">${panelNotice}</p>${button('照合する','check','primary',state.files.length?'':'disabled')}</section>`:''}
    ${complete?`<nav aria-label="次の調査">${routes.map(route=>button(route.label,'site:'+route.to,'primary')).join('')}
      ${canDeduce()?button('最終推理へ','deduce','primary'):''}</nav>`:''}
    ${events.length?`<section class="review"><h3>追加質問・再調査</h3>
      <div class="options">${events.map(([id,event])=>button(event.label,'event:'+id)).join('')}</div></section>`:''}
  </section>`;
}
function reviewPanel() {
  const check=investigationEvents[state.event].check;
  return `<section class="review"><h2 id="panel-heading" tabindex="-1">${check.prompt}</h2>
    <div class="options">${check.options.map(([id,label])=>button(label,'review:'+id)).join('')}</div>
    <p role="status">${panelNotice}</p>${button('手帳の整理に戻る','cancel-review')}</section>`;
}
function deductionPanel() {
  const missing=missingDeductionProof();
  return `<section class="deduction-panel"><p class="kicker">後半・仮シナリオ</p><h2 id="panel-heading" tabindex="-1">最終推理</h2>
    ${goalNote('二つの問いに答えを一つ、根拠を二つずつ選ぶ。')}
    ${missing.length?`<section class="deduction-recovery" aria-label="足りない資料">
      <p>${encode(missing.map(question=>deductionTopics[question.id]).join('と'))}の資料が足りません。選んだ答えを残したまま、再調査できます。</p>
      ${button('追加質問・再調査に戻る','return-investigation')}</section>`:''}
    ${finalDeduction.questions.map(question=>{
      const answer=state.answers[question.id]??{};
      return `<fieldset><legend>${question.prompt}</legend><div class="options">${question.choices.map(([id,label])=>
        button(label,`answer:${question.id}:choice:${id}`,'secondary',pressed(answer.choice===id))).join('')}</div>
        ${question.grounds.map((label,index)=>`<label class="deduction-ground">${label}
          <select data-ground="${question.id}:${index}"><option value="">資料を選ぶ</option>${deductionFiles().map(id=>
            `<option value="${id}"${answer.grounds?.[index]===id?' selected':''}>${encode(choiceLabel(id))}</option>`).join('')}
          </select></label>`).join('')}</fieldset>`;
    }).join('')}
    <p role="status">${panelNotice}</p><div class="options">${button('推理を話す','submit','primary',
       finalDeduction.questions.every(answerComplete)?'':'disabled')}
    ${missing.length?'':button('調査に戻る','return-investigation')}</div></section>`;
}
function canPractice() {
  return state.view==='read'&&state.scene==='office'&&state.at>=officePractice.firstLine&&
    state.at<=officePractice.lastLine&&!state.flags.includes('officePractice');
}
function panelContent() {
  switch(state.view){
    case 'title':if(incompatible)return `<section><h1>保存データを再開できません</h1>
      <p>保存形式が異なるか、データが壊れています。</p>${button('保存を消して始める','clear-save','primary')}</section>`;
      return `<div class="cover"><div class="kicker">札付き探偵 ／ 第一話</div><h1 id="panel-heading" tabindex="-1">二枚の福引券</h1><p>うちの事務所の前に、行列ができている。<br>六年やってきて、初めてのことだ。</p><p>後半・結末は通しプレイ確認用の仮シナリオです。</p>${button('ドアを開ける','start','primary')}</div>`;
    case 'read':return canPractice()?`<details class="review"><summary>札を試す（任意）</summary>
      <div class="options">${Object.keys(officePractice.cards).map(id=>button(actionCards[id].name,'practice:'+id)).join('')}</div>
      </details>`:'';
    case 'ticket':return `<section><h2 id="panel-heading" tabindex="-1">どっちの券を取る？</h2><div class="options ticket-options">${button('<img class="ticket-art" src="../assets/props/trial/ticket-folded.webp" width="352" height="264" alt="" decoding="async"><span>角の折れた券</span>','ticket:ticketLeft')}${button('<img class="ticket-art" src="../assets/props/trial/ticket-straight.webp" width="352" height="264" alt="" decoding="async"><span>まっすぐな券</span>','ticket:ticketRight')}</div></section>`;
    case 'investigate':return investigationPanel();
    case 'review':return reviewPanel();
    case 'deduce':return deductionPanel();
    case 'end':return `<section class="episode-end"><p class="kicker">第一話 完 ／ 仮エンディング</p><h2 id="panel-heading" tabindex="-1">${encode(finalDeduction.endTitle)}</h2><p>捜査手帳に ${state.held.length} 件の資料が残りました。</p></section>`;
    default:return '';
  }
}
function mountReaderTools() {
  if(!phoneReaderMenu.append)return;
  const mobile=portraitHandMedia.matches;
  const advanceTarget=mobile?phoneAdvanceSlot:advanceHome;
  if(advanceControl.parentNode!==advanceTarget)advanceTarget.append(advanceControl);
  phoneDock.hidden=!mobile;
  const home=mobile?phoneReaderMenu:readerToolsHome;
  if(readerTools.parentNode!==home)home.append(readerTools);
  phoneReaderMenu.hidden=!mobile;
  phoneQuick.hidden=!mobile;
  if(!mobile){phoneReaderMenu.open=false;closePhoneRecord(false);}
}
document.addEventListener?.('keydown',event=>{
  if(event.key==='Escape'&&!overlay.open){
    if(phoneReaderMenu.open){phoneReaderMenu.open=false;phoneReaderMenu.querySelector('summary')?.focus();}
    else if(phoneRecordOpen())closePhoneRecord();
  }
});
document.addEventListener?.('pointerdown',event=>{
  if(phoneReaderMenu.open&&!overlay.open&&!phoneReaderMenu.contains(event.target))phoneReaderMenu.open=false;
});
function mountPortraitHand() {
  if(!stageHandSlot.replaceChildren)return;
  stageHandSlot.replaceChildren();
  const hand=state.view==='investigate'&&portraitHandMedia.matches?panel.querySelector('.card-hand'):null;
  stageHandSlot.hidden=!hand;
  stageFrame.dataset.portraitHand=String(Boolean(hand));
  phoneLastLine.hidden=!hand;
  if(!hand){phoneLastLine.open=false;return;}
  const last=currentScene(state).lines[state.at];
  phoneLastLine.querySelector('p').textContent=[nameFor(last.voice),last.text].filter(Boolean).join('：');
  const help=hand.querySelector('.first-card-guide');
  if(help)panel.querySelector('.investigation').prepend(help);
  stageHandSlot.append(hand);
}
function findPanelControl(selector){
  return stageHandSlot.querySelector(selector)??panel.querySelector(selector);
}
portraitHandMedia.addEventListener?.('change',()=>{
  const active=document.activeElement;
  const isHandControl=active?.closest('.card-hand');
  render(isHandControl?(active.dataset.action??'heading'):null);
});
function render(focus) {
  personAdded.textContent='';
  dialogue.hidden=state.view==='title';
  panel.dataset.mode=state.view;
  if(dialogue.hidden){
    finishReveal();
    drawnLine='';
  }else updateStage();
  updateTrialAudio();
  const feedback=['read','investigate'].includes(state.view)?outcomeNotice():'';
  if(statusMessage.textContent!==feedback)statusMessage.textContent=feedback;
  statusMessage.dataset.event=feedback&&state.scene==='reaction'?'card-cut':feedback&&state.notice?.files.length?'found':'';
  panel.innerHTML=panelContent();
  mountReaderTools();
  mountPortraitHand();
  save();
  if(pendingIntro)return;
  if(focus==='heading')findPanelControl('#panel-heading')?.focus();
  else if(focus==='advance')dialogue.querySelector('.advance-surface').focus({preventScroll:portraitHandMedia.matches});
  else if(focus?.startsWith('ground:'))panel.querySelector(`[data-ground="${focus.slice(7)}"]`)?.focus({preventScroll:true});
  else if(focus)findPanelControl(`[data-action="${focus}"]`)?.focus({preventScroll:true});
}

function act(action,control) {
  const [type,id,field,value]=action.split(':');
  if(type==='close-overlay')return closeOverlay();
  if(type==='journal'){trialAudio.stop();return showJournal(control);}
  if(type==='gallery'){trialAudio.stop();return showGallery(id,control);}
  if(type==='profile'&&state.seen.includes(id))return showProfile(id,false,control);
  if(pendingIntro)return;
  if(type==='deck'&&state.view!=='title'){trialAudio.stop();return showDeck(control);}
  if(type==='audio')return trialAudio.toggle(id);
  if(type==='instant')return toggleInstant(control);
  if(type==='advance'){closePhoneRecord(false);return advance();}
  if(type==='phone-reset')return debugReset(control);
  if(type==='clear-save'&&incompatible&&window.confirm('既存の保存データを消去しますか？')){
    clearCheckpoints();
    return render();
  }
  if(type==='start'&&state.view==='title'&&!incompatible){window.scrollTo(0,0);return playScene('office')}
  if(type==='practice'&&canPractice()&&Object.hasOwn(officePractice.cards,id)){
    state.officeAt=state.at;
    return playScene(officePractice.cards[id]);
  }
  if(type==='back'&&state.view==='read'&&state.at>0){state.at--;return render('advance')}
  if(type==='ticket'&&state.view==='ticket'&&['ticketLeft','ticketRight'].includes(id)){
    state.journalLog.push({kind:'ticket',id});
    return playScene(id);
  }
  if(state.view==='review'){
    const review=investigationEvents[state.event].check;
    if(type==='cancel-review'){
      const node=state.returnTo;
      state.event=null;
      state.returnTo=null;
      return enterInvestigation(node);
    }
    if(type==='review'&&review.options.some(([option])=>option===id)){
      if(id===review.answer)return playScene(review.success);
      panelNotice=review.retry;
      return render(action);
    }
  }
  if(state.view==='deduce'){
    if(type==='return-investigation')return enterInvestigation(state.interviews[state.visit].node);
    if(type==='submit')return submitDeduction();
    const question=finalDeduction.questions.find(q=>q.id===id);
    if(type==='answer'&&question){
      const answer=state.answers[id]??={grounds:[]};
      if(field==='choice'&&question.choices.some(([choice])=>choice===value)){
        answer.choice=value;
        panelNotice='';
        return render(action);
      }
      const index=Number(field);
      if(/^\d+$/.test(field)&&index<question.grounds.length&&(!value||deductionFiles().includes(value))){
        answer.grounds[index]=value||null;
        panelNotice='';
        return render(`ground:${id}:${index}`);
      }
    }
  }
  if(state.view!=='investigate')return;
  const session=state.interviews[state.visit];
  if(!session.complete){
    if(type==='select'&&session.hand.includes(id)){
      state.selectedCard=state.selectedCard===id?null:id;
      return render(action);
    }
    if(type==='play'&&session.hand.includes(state.selectedCard)){
      const picked=findPanelControl('[data-action="select:'+state.selectedCard+'"]');
      const from=picked?.getBoundingClientRect?.();
      if(useCard(state,state.selectedCard)){
        render('advance');
        animateCommittedCard(from);
        return;
      }
    }
    if(type==='exchange'&&exchangeCard(state))return render(action);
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
  if(type==='deduce'&&session.complete&&canDeduce()){
    state.view='deduce';state.combining=false;state.files=[];panelNotice='';
    return render('heading');
  }
}
function handleClick(event) {
  const control=event.target.closest('[data-action]');
  if(control&&!control.disabled)act(control.dataset.action,control);
}
host.addEventListener('click',handleClick);
host.addEventListener('change',event=>{
  const ground=event.target.dataset.ground;
  if(ground)act(`answer:${ground}:${event.target.value}`);
});
overlay.addEventListener('click',event=>{
  const arrival=event.target.closest('.character-arrival');
  if(arrival)arrival.getAnimations({subtree:true}).forEach(animation=>animation.finish());
  handleClick(event);
});
overlay.addEventListener('cancel',event=>{event.preventDefault();closeOverlay()});
if(typeof Image==='function')preloadPortraits('../');
render();
