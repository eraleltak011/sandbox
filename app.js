const app = document.querySelector('#app');
const approachIcons = {eye:'◉',ear:'♫',heart:'♧'};
let state,replaceSaveWarning=false;
const saveKey='night-market:shrimp:v1';
const screens=new Set(['read','map','hand','deduce','end']);
const readDestinations={opening:'map',interview:'hand',played:'map',finale:'end'};
const castIds=cast.map(p=>p.id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shortText = text => typeof text === 'string' && text.length <= 3000;
const voices = new Set(['shima','niina','mio','ren','koga',...Object.keys(voiceNames)]);
const storyPages = pages => Array.isArray(pages) && pages.length > 0 && pages.length <= 12 &&
  pages.every(page => Array.isArray(page) && page.length >= 2 && page.length <= 32 && shortText(page[0]) &&
    page.slice(1).every(line => voices.has(line?.voice) && shortText(line.text)));
const cardIndex=i=>Number.isInteger(i)&&i>=0&&i<cards.length;
const clueKey=k=>typeof k==='string'&&Object.hasOwn(evidence,k);
function validCheckpoint(d){
  if(!d||d.version!==1||!screens.has(d.screen)||!castIds.every(k=>Number.isInteger(d.counts?.[k])&&d.counts[k]>=0&&d.counts[k]<=visits[k].length))return false;
  if(!Number.isInteger(d.left)||d.left<0||d.left+castIds.reduce((n,k)=>n+d.counts[k],0)!==4||!Number.isInteger(d.film)||d.film<0||d.film>2)return false;
  const piles=['hand','reserve','deck','discard'];
  if(!piles.every(k=>Array.isArray(d[k])&&d[k].every(cardIndex)))return false;
  const flat=piles.flatMap(k=>d[k]);if(flat.length!==cards.length||new Set(flat).size!==cards.length)return false;
  if(!Array.isArray(d.clues)||!d.clues.length||d.clues.length>Object.keys(evidence).length||!d.clues.every(clueKey))return false;
  if(d.keep!==null&&!d.reserve.includes(d.keep))return false;
  if(!Array.isArray(d.journal)||d.journal.length>4||!d.journal.every(j=>typeof j?.title==='string'&&j.title.length<=3000&&storyPages(j.pages)))return false;
  if(d.who!=null&&(!castIds.includes(d.who)||!Number.isInteger(d.visitIndex)||!visits[d.who][d.visitIndex]))return false;
  if(d.screen==='hand'&&(!d.who||d.hand.length!==3))return false;
  if(d.screen==='read'&&(!Object.hasOwn(readDestinations,d.readKind)||!storyPages(d.pages)||!Number.isInteger(d.page)||d.page<0||d.page>=d.pages.length||typeof d.nextLabel!=='string'||d.nextLabel.length>100))return false;
  if(d.screen==='read'&&['interview','played'].includes(d.readKind)&&!d.who)return false;
  if(d.screen==='deduce'&&(!d.answer||!['messages','prize',null].includes(d.answer.use)||![...castIds,null].includes(d.answer.person)||['useFile','personFile'].some(k=>d.answer[k]!==null&&!d.clues.includes(d.answer[k]))))return false;
  if((d.screen==='end'||d.screen==='read'&&d.readKind==='finale')&&(typeof d.endTitle!=='string'||d.endTitle.length>150))return false;
  return true;
}
function resumeCheckpoint(){
  try{const raw=localStorage.getItem(saveKey);const d=raw&&raw.length<90000?JSON.parse(raw):null;return validCheckpoint(d)?d:null}catch{return null}
}
function saveProgress(){
  if(state.screen==='title')return;
  try{const {visit,...data}=state;localStorage.setItem(saveKey,JSON.stringify({...data,version:1}))}catch{/* optional private-mode storage */}
}
function resume(){
  const saved=resumeCheckpoint();if(!saved)return;
  state={...saved,visit:saved.who?visits[saved.who][saved.visitIndex]:null,editing:false};
  if(!state.hand.includes(state.selectedCard))state.selectedCard=null;
  if(!state.clues.includes(state.selectedFile))state.selectedFile=null;
  if(state.screen==='read' && (!Number.isInteger(state.line)||state.line<0||state.line>=dialogueLines(state.pages[state.page]).length))state.line=0;
  go(state.screen);
}
function restart(){
  try{localStorage.removeItem(saveKey)}catch{/* optional private-mode storage */}
  reset();
}
function shuffle(items) {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function reset() {
  replaceSaveWarning=false;
  state={screen:'title', counts:{mio:0,ren:0,koga:0}, left:4, film:2, clues:['slip'],
    journal:[], hand:[], reserve:[], keep:null, deck:shuffle(cards.map((_,i)=>i)), discard:[], selectedFile:null,selectedCard:null,keptInHand:null};
  render();
}
function button(label, action, style='secondary', attrs='') {
  return `<button class="${style}" onclick="${action}" ${attrs}>${label}</button>`;
}
function go(screen) {
  state.screen=screen;
  render();
  window.scrollTo(0,0);
}
function startReading(pages, kind, label) {
  state.pages=pages;
  state.page=0;
  state.line=0;
  state.readKind=kind;
  state.nextLabel=label;
  go('read');
  document.querySelector('.advance-surface')?.focus({preventScroll:true});
}
function turnPage(step) {
  if(state.screen!=='read'||![-1,1].includes(step))return;
  const page=state.page+step;
  if(page<0)return;
  if(page<state.pages.length){state.page=page;return render()}
  if(state.readKind==='played'&&!state.left)return deduce();
  const next=readDestinations[state.readKind];
  if(next)go(next);
}
function stepLine(direction) {
  if(state.screen!=='read' || ![-1,1].includes(direction))return;
  if(finishReveal() && direction===1)return;
  const lines=dialogueLines(state.pages[state.page]);
  const next=state.line+direction;
  if(next>=0 && next<lines.length) {
    state.line=next;
    render();
  } else if(next<0 && state.page>0) {
    state.line=dialogueLines(state.pages[state.page-1]).length-1;
    turnPage(-1);
  } else if(next>=lines.length) {
    state.line=0;
    turnPage(1);
  }
  if(state.screen==='read')document.querySelector('.advance-surface')?.focus({preventScroll:true});
}
function requestNewCase(){replaceSaveWarning=true;render()}
function cancelNewCase(){replaceSaveWarning=false;render()}
function begin() {
  replaceSaveWarning=false;
  startReading(opening,'opening','話を聞きに行く');
}
function deal() {
  state.hand=state.keep===null?[]:[state.keep];
  state.keptInHand=state.keep;
  state.discard.push(...state.reserve.filter(i=>i!==state.keep));
  state.reserve=[];
  state.keep=null;
  while(state.hand.length<3) {
    if(!state.deck.length) {
      state.deck=shuffle(state.discard);
      state.discard=[];
    }
    state.hand.push(state.deck.pop());
  }
}
function investigate(id) {
  if(state.screen!=='map'||!state.left||!castIds.includes(id)||!visits[id][state.counts[id]])return;
  state.who=id;
  state.visitIndex=state.counts[id];
  state.visit=visits[id][state.visitIndex];
  state.selectedFile=null;
  state.selectedCard=null;
  state.editing=false;
  deal();
  startReading(state.visit.beats,'interview','手札を見る');
}
function exchange(index) {
  if(!state.editing || !state.film || state.hand.includes(index)) return;
  const pile=state.deck.includes(index)?state.deck:state.discard;
  if(!pile.includes(index))return;
  const discarded=state.hand[2];
  pile.splice(pile.indexOf(index),1);
  state.discard.push(discarded);
  if(state.selectedCard===discarded)state.selectedCard=null;
  state.hand[2]=index;
  state.film--;
  state.editing=false;
  render();
}
function selectCard(index) {
  if(state.screen!=='hand'||!state.hand.includes(index))return;
  state.selectedCard=state.selectedCard===index?null:index;
  render();
  document.querySelector('.action[data-card="'+index+'"]')?.focus({preventScroll:true});
}
function selectEvidence(id) {
  state.selectedFile=state.clues.includes(id)?id:null;
  state.editing=false;
  render();
  document.querySelector('#present-evidence')?.focus({preventScroll:true});
}
function confirmCard() {
  if(state.screen==='hand'&&state.hand.includes(state.selectedCard))play(state.selectedCard);
}
function play(index) {
  if(state.screen!=='hand'||!state.hand.includes(index))return;
  const card=cards[index], visit=state.visit, link=links[state.who];
  const [id,...dialogue]=visit.outcomes[card.kind];
  const gained=[id];
  const pages=[[card.name,...dialogue.slice(0,2)],['話のつづき',...dialogue.slice(2)]];
  if(state.selectedFile) {
    if(link.keys.includes(state.selectedFile) && card.kind===link.kind) {
      if(!gained.includes(link.clue)) gained.push(link.clue);
      pages[1].push(...link.lines);
    } else {
      pages[1].push(record(`「${evidence[state.selectedFile][0]}」については新しい話は聞けなかった。`));
    }
  }
  state.discard.push(index);
  state.reserve=state.hand.filter(i=>i!==index);
  state.hand=[];
  state.selectedCard=null;
  state.keptInHand=null;
  state.left--;
  state.counts[state.who]++;
  state.journal.push({title:visit.title, pages:[...visit.beats,...pages]});
  state.clues.push(...gained.filter(key=>!state.clues.includes(key)));
  pages[1].push(record('受付メモに追加　'+gained.map(key=>evidence[key][0]).join(' ／ ')));
  startReading(pages,'played',state.left?'次の人に会う':'受付に戻る');
}
function deduce() {
  state.answer={use:null, useFile:null, person:null, personFile:null};
  go('deduce');
}
function choose(key,value) {state.answer[key]=value; render();}
function finish() {
  const a=state.answer;
  if(Object.values(a).some(value=>!value)) return;
  const ending=handover(a,state.clues);
  state.endTitle=ending.title;
  startReading(ending.pages,'finale','受付を閉める');
}

const rooms={street:['夜市の通り'],cafe:['夜市の休憩所'],radio:['二階のスタッフ室'],florist:['角の花屋']};
const interviewRooms={mio:'cafe',ren:'radio',koga:'florist'};
function sceneStage(room,actors,caption=rooms[room][0],voice=null){
  return `<section class="scene-stage scene-${room}" aria-label="${esc(caption)}"><img class="scene-bg" src="assets/bg/${room}.webp" alt="" decoding="async"><div class="scene-cast">${actors.map(([id,pos])=>`<img class="scene-portrait ${voice===id?'is-speaking':''} portrait-${id} position-${pos}" src="assets/cast/${id}.webp" alt="${actorNames[id]}" decoding="async">`).join('')}</div><div class="scene-caption">${esc(caption)}</div></section>`;
}
function interviewStage(){
  return sceneStage(interviewRooms[state.who]??'cafe',[['shima','left'],[actorNames[state.who]?state.who:'niina','right']]);
}
function readingFrame() {
  const page=state.pages[state.page];
  const lines=dialogueLines(page);
  const {voice,text}=lines[state.line];
  const interview=['interview','played'].includes(state.readKind);
  const room=interview?interviewRooms[state.who]:page[0]==='角の花屋'?'florist':state.readKind==='opening' && !state.page?'street':'cafe';
  const lastPartner=lines.slice(0,state.line+1).reverse().find(line=>line.voice!=='shima' && Object.hasOwn(actorNames,line.voice));
  const partner=lastPartner?.voice ?? (interview?state.who:'niina');
  const mode=Object.hasOwn(actorNames,voice)?'speech':voice==='narrator'?'narration':voice==='record'?'record':'offstage';
  const cue=state.line===lines.length-1 && state.page===state.pages.length-1?state.nextLabel:'次へ';
  return {voice,text,room,partner,mode,cue,name:actorNames[voice]??voiceNames[voice],
    title:page[0],progress:`${state.page+1} / ${state.pages.length}`,first:!state.page && !state.line};
}

// A highlight masks the unread suffix without changing wrapping or the accessibility tree.
let stopReveal=null;
let instantText=false;
try { instantText=localStorage.getItem('satsutsuki:instant-text')==='on'; } catch {}
function finishReveal() {
  if(!stopReveal)return false;
  stopReveal();
  stopReveal=null;
  return true;
}
function toggleInstant(button) {
  instantText=!instantText;
  finishReveal();
  button.setAttribute('aria-pressed',String(instantText));
  try { localStorage.setItem('satsutsuki:instant-text',instantText?'on':'off'); } catch {}
}
function revealLine(reader) {
  if(!reader || instantText || !window.CSS?.highlights || !window.Highlight ||
     window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const text=reader.querySelector('.speech-box p').firstChild;
  if(!text?.length)return;
  const range=document.createRange();
  range.selectNodeContents(text);
  const cue=reader.querySelector('.advance-cue');
  const surface=reader.querySelector('.advance-surface');
  const next=cue.textContent, label=surface.getAttribute('aria-label');
  cue.textContent='全文表示 ▸';
  surface.setAttribute('aria-label','この一言を全文表示');
  const unread='unread-dialogue';
  window.CSS.highlights.set(unread,new window.Highlight(range));
  const started=performance.now();
  const chars=Array.from(text.data);
  let cursor=0,offset=0,due=0,frame;
  function tick(now) {
    const elapsed=now-started;
    while(cursor<chars.length && elapsed>=due) {
      const character=chars[cursor++];
      offset+=character.length;
      due+=/[、。！？]/u.test(character)?78:21;
    }
    if(cursor===chars.length)return finishReveal();
    range.setStart(text,offset);
    frame=requestAnimationFrame(tick);
  }
  stopReveal=()=>{
    cancelAnimationFrame(frame);
    window.CSS.highlights.delete(unread);
    cue.textContent=next;
    surface.setAttribute('aria-label',label);
  };
  frame=requestAnimationFrame(tick);
}
function sceneFade(stage) {
  if(stage?.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    stage.animate([{opacity:.4},{opacity:1}],{duration:260,easing:'ease-out'});
}

function readView() {
  const f=readingFrame();
  return `<section class="visual-novel"><div class="scene-heading"><span>${esc(f.title)}</span><small>${f.progress}</small></div>
    <div class="vn-frame" data-mode="${f.mode}">${sceneStage(f.room,[['shima','left'],[f.partner,'right']],rooms[f.room][0],f.voice)}
      <div class="speech-box" aria-live="polite" aria-atomic="true">
        <strong class="nameplate">${esc(f.name)}</strong>
        <p>${esc(f.text)}</p><span class="advance-cue">${esc(f.cue)} ▸</span>
      </div>
      ${button('','stepLine(1)','advance-surface',`aria-label="${esc(f.cue)}。クリックまたはタップで進む"`)}
    </div><nav aria-label="会話操作">${button('← 一言戻る','stepLine(-1)','secondary',f.first?'disabled':'')}${button('全文を即時表示','toggleInstant(this)','secondary text-mode',`aria-pressed="${instantText}"`)}</nav></section>`;
}

// Keep the same portraits on stage so a line change can transition from the current pose.
function updateReader(reader) {
  const f=readingFrame();
  const find=selector=>reader.querySelector(selector);
  find('.vn-frame').dataset.mode=f.mode;
  const stage=find('.scene-stage');
  if(!stage.classList.contains('scene-'+f.room)) {
    stage.className='scene-stage scene-'+f.room;
    stage.setAttribute('aria-label',rooms[f.room][0]);
    find('.scene-bg').src='assets/bg/'+f.room+'.webp';
    find('.scene-caption').textContent=rooms[f.room][0];
    sceneFade(stage);
  }
  for(const [id,side] of [['shima','left'],[f.partner,'right']]) {
    const portrait=find('.position-'+side);
    if(!portrait.classList.contains('portrait-'+id)) {
      portrait.className='scene-portrait portrait-'+id+' position-'+side;
      portrait.src='assets/cast/'+id+'.webp';
      portrait.alt=actorNames[id];
    }
    portrait.classList.toggle('is-speaking',id===f.voice);
  }
  find('.scene-heading span').textContent=f.title;
  find('.scene-heading small').textContent=f.progress;
  find('.nameplate').textContent=f.name;
  find('.speech-box p').textContent=f.text;
  find('.advance-cue').textContent=f.cue+' ▸';
  find('.advance-surface').setAttribute('aria-label',f.cue+'。クリックまたはタップで進む');
  find('nav button').disabled=f.first;
}
function keepCard(index) {
  if(state.screen!=='map'||!state.reserve.includes(index))return;
  state.keep=state.keep===index?null:index;
  render();
}
function mapView() {
  const pocket=state.reserve.length?`<section class="pocket"><h3>次の聞き込みへ</h3><p>今切らなかった札を１枚、次の聞き込みに持っていける。残りは捨て札へ。</p><p class="kept-badge" aria-live="polite">${state.keep===null?'持ち越しなし':'持ち越し：'+cards[state.keep].name}</p><div class="options">${state.reserve.map(i=>button(cards[i].name+'・'+kinds[cards[i].kind],`keepCard(${i})`,'secondary',`aria-pressed="${state.keep===i}"`)).join('')}</div></section>`:'';
  return `<div class="kicker">夜市</div><h1>次は、どこへ。</h1><p>あと ${state.left} 回。もう一度訪ねると、同じ相手と別の話ができる。</p>${pocket}<div class="locations">${cast.map(p=>{
    const count=state.counts[p.id], scene=visits[p.id][count];
    return button(`<small>${p.place} ／ ${p.role}</small><h2>${p.name}</h2><p>${p.desc}</p><b>${scene?scene.title+' →':'聞き込み終了'}</b>`,`investigate('${p.id}')`,'location',scene?'':'disabled');
  }).join('')}</div>`;
}
function handView() {
  const recent=state.visit.beats.flatMap(dialogueLines);
  const selected=state.hand.includes(state.selectedCard)?cards[state.selectedCard]:null;
  const file=state.selectedFile&&evidence[state.selectedFile];
  return `<section class="hand-stage">${interviewStage()}<div class="kicker">${state.visit.title}</div><h1>どう聞いてみる？</h1><blockquote>${esc(recent.at(-1).text)}</blockquote></section>
  <details><summary>直前の会話を読み返す</summary>${recent.map(({voice,text})=>`<p><b>${esc(actorNames[voice]??voiceNames[voice])}</b>　${esc(text)}</p>`).join('')}</details>
  <div class="cards" aria-label="今回の手札">${state.hand.map(i=>{
    const c=cards[i];
    return button(`<small>${kinds[c.kind]}</small>${state.keptInHand===i?'<span class="kept-badge">持ち越し</span>':''}<i aria-hidden="true">${approachIcons[c.kind]}</i><strong>${c.name}</strong><p>${c.hint}</p><b>${state.selectedCard===i?'選択中':'選ぶ'}</b>`,`selectCard(${i})`,'action kind-'+c.kind,`data-card="${i}" aria-pressed="${state.selectedCard===i}"`);
  }).join('')}</div>
  <section class="selection-panel" aria-label="札を切る準備">
  <label class="file-select" for="present-evidence">一緒に見せる資料 <select id="present-evidence" onchange="selectEvidence(this.value)"><option value="">提示しない</option>${state.clues.map(k=>`<option value="${k}" ${state.selectedFile===k?'selected':''}>${evidence[k][0]}</option>`).join('')}</select></label>
  <div class="evidence-preview" aria-live="polite">${file?`<strong>${file[0]}</strong><p>${file[1]}</p>`:'<p>資料を選ぶと、内容をここで確認できます。提示した資料はなくなりません。</p>'}</div>
  <p class="hint">相手の言葉や視線を読み直してみよう。資料と行動が噛み合うと、もう一歩踏み込めることがあります。</p>
  <p class="selected-card" aria-live="polite">${selected?`切る札：<strong>${selected.name}</strong>`:'札を選んでから、決定してください。'}</p>
  ${button('この札を切る →','confirmCard()','primary',selected?'':'disabled')}</section>
  <div class="tools">${button('右端の札を交換する（あと'+state.film+'回）','state.editing=!state.editing;render()','secondary',state.film?'':'disabled')}
  ${state.editing?`<p>右端の札と入れ替える札を選んでください。</p>${cards.map((c,i)=>state.hand.includes(i)?'':button(c.name+'・'+kinds[c.kind],`exchange(${i})`)).join(' ')}`:''}</div>`;
}
function options(key,choices) {
  return '<div class="options">'+choices.map(([id,label])=>button(esc(label),`choose('${key}','${id}')`,'secondary',`aria-pressed="${state.answer[key]===id}"`)).join('')+'</div>';
}
function deductionView() {
  const files=state.clues.map(k=>[k,evidence[k][0]]);
  return `<div class="kicker">夜市の受付</div><h1>エビ、どうしようか。</h1><p>聞いてきた話をいとに伝えよう。</p><section class="question"><h2>何に使うもの？</h2>${options('use',[['prize','くじの景品'],['messages','チームの寄せ書き']])}<h3>手がかり</h3>${options('useFile',files)}</section><section class="question"><h2>誰に渡す？</h2>${options('person',cast.map(p=>[p.id,p.name]))}<h3>その人だとわかる手がかり</h3>${options('personFile',files)}</section>${button('受付で話す →','finish()','primary',Object.values(state.answer).every(Boolean)?'':'disabled')}`;

}
function notes() {
  const entries=['shima','niina',...castIds.filter(id=>state.counts[id]>0 || state.who===id)];
  const people=entries.map(id=>`<h3>${profiles[id][0]}</h3><p>${profiles[id][1]}</p>`).join('');
  return `<details class="notes"><summary>受付メモを開く（資料 ${state.clues.length}）</summary><details><summary>人物メモ</summary>${people}</details>${state.clues.map(k=>`<h3>${evidence[k][0]}</h3><p>${evidence[k][1]}</p>`).join('')}${state.journal.map(j=>`<details><summary>${esc(j.title)}の会話記録</summary>${j.pages.flatMap(dialogueLines).map(({voice,text})=>`<p><b>${esc(actorNames[voice]??voiceNames[voice])}</b>　${esc(text)}</p>`).join('')}</details>`).join('')}</details>`;
}
function runStatus(){
  return `<div class="run-status" aria-label="受付の状況"><span>聞き込み <b>残り ${state.left} 回</b></span><span>札の交換 <b>${state.film} 回</b></span><span>資料 <b>${state.clues.length} 件</b></span></div>`;
}
function render() {
  finishReveal();
  const reader=state.screen==='read' && document.querySelector('.visual-novel');
  if(reader) {
    updateReader(reader);
    revealLine(reader);
    saveProgress();
    return;
  }
  const saved=state.screen==='title'?resumeCheckpoint():null;
  const views={
    title:()=>`<div class="cover"><div class="dial" aria-hidden="true">Ⅲ</div><div class="kicker">夜市の忘れ物係</div><h1>エビフライ、<br>お預かりです。</h1><p>夜市の景品に、特大のぬいぐるみがひとつ。<br>片づけが始まる前に、渡す相手を探しに行こう。</p><div class="resume-actions">${saved&&replaceSaveWarning?'<p role="status">途中の記録が置き換わります。新しく始めますか？</p>'+button('戻る','cancelNewCase()','secondary')+button('最初から始める →','begin()','primary'):saved?button('続きから遊ぶ →','resume()','primary')+button('最初から遊ぶ','requestNewCase()','secondary'):button('受付に座る →','begin()','primary')}</div></div>`,
    read:readView,map:mapView,hand:handView,deduce:deductionView,
    end:()=>`<div class="kicker">エビフライ、お預かりです。 ／ 結末</div><h1>${esc(state.endTitle)}</h1><p>４回の聞き込みで、${state.clues.length}件の資料が手帳に残った。</p><div class="resume-actions">${button('同じメモで考え直す','deduce()','secondary')}${button('別の手札で読み直す →','restart()','primary')}</div>`
  };
  app.innerHTML=`<header><b>✦　夜市の忘れ物係</b><span>エビフライ、お預かりです。</span></header><main class="screen-${state.screen}">${state.screen==='title'?'':runStatus()}${views[state.screen]()}${state.screen==='title'?'':notes()}</main>`;
  if(state.screen==='read') {
    const mounted=document.querySelector('.visual-novel');
    sceneFade(mounted?.querySelector('.scene-stage'));
    revealLine(mounted);
  }
  saveProgress();
}
reset();
