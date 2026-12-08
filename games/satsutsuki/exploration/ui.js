'use strict';
(()=>{
const story=explorationStory, model=explorationState;
const $=s=>document.querySelector(s);
const buttonAdvance=$('.advance-surface');
const modes=$('#modes');
const panel=$('#menu-panel');
const speech=$('#line');
const bodyPanel=$('.body-panel');
let st=model.fresh(), menu='', pending='', notice='';
try { st=model.clean(JSON.parse(localStorage.getItem(model.saveKey))); } catch {}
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
function choice(id,label,detail='',card=false){
  const btn=el('button');
  btn.type='button';
  btn.dataset.act=id;
  if(card)btn.dataset.card='true';
  btn.append(el('strong',label));
  if(detail)btn.append(el('small',detail));
  return btn;
}
function section(title,help){
  const heading=el('h2',title);
  heading.tabIndex=-1;
  panel.append(heading);
  if(help)panel.append(el('p',help,'help'));
}
function portrait(side,actor,pose){
  const img=$('.portrait.'+side);
  if(!actor){img.hidden=true;return;}
  const path=portraitPath(actor,pose,'../');
  if(img.getAttribute('src')!==path)img.src=path;
  img.hidden=false;
}
function renderPanel(){
  panel.replaceChildren();
  if(st.flags.includes('finished') && menu!=='journal'){
    section('試作はここまで','別の順で調べたり、残しておいた札を使ったりすると会話が変わります。');
    panel.append(choice('final-journal','捜査手帳を見返す'),choice('reset','最初から試す'));
    return;
  }
  if(menu==='journal'){
    section('捜査手帳',st.files.length?'この試作で自分が見聞きしたことだけを記録。':'まだ記録はありません。');
    for(const key of st.files){
      const row=el('article','','record-entry'), file=story.files[key];
      if(file.art){
        const img=el('img');
        img.src='../assets/props/journal/'+file.art+'.webp';
        img.alt=file.title+'のイメージ';
        row.append(img);
      }
      row.append(el('strong',file.title),el('p',file.body));
      panel.append(row);
    }
    if(st.flags.includes('finished'))panel.append(choice('final-close','試作の結果に戻る'));
    return;
  }
  if(menu==='stock'){
    section('持っている札',st.hand.length?'使わなかった札は、会話や移動をまたいで残ります。':'今は手札が空です。札なしで確かめられる話もあります。');
    const list=el('ul');
    for(const key of st.hand){
      const row=el('li',story.cards[key][0]);
      row.append(el('small',story.cards[key][1]));list.append(row);
    }
    if(st.hand.length)panel.append(list);
    if(st.spent.length)panel.append(el('p','使用済み：'+st.spent.map(k=>story.cards[k][0]).join('、'),'help'));
  } else if(menu==='interview'){
    section('澪に聞き込む',st.place==='counter'?'札は一枚ずつ切れます。切らない札は温存。':'澪はカウンターにいる。');
  } else if(menu==='talk'){
    section('澪と話す',st.place==='counter'?'事件から離れた話。手札は減りません。':'澪はカウンターにいる。');
  } else if(menu==='inspect'){
    section('あたりを調べる','気になる物を選んで調べる。札は使いません。');
  } else if(menu==='move'){
    section('店内を移動','行き先を選んでも、手札と捜査手帳はそのまま。');
  } else {
    section('喫茶・夜灯','調べる、話す、聞き込み、移動。下のメニューから自由に選べます。');
    return;
  }
  if(pending){
    const key=pending.slice(5);
    panel.append(el('p','「'+story.cards[key][0]+'」だけを使います。残りの札は手元に残ります。'),
      choice('confirm','この札を切る',story.cards[key][0],true),choice('cancel','手札を選び直す'));
    return;
  }
  const available=model.actions(st,menu);
  for(const a of available){
    if(a.id.startsWith('play:'))panel.append(choice('preview:'+a.id.slice(5),a.label,a.note,true));
    else panel.append(choice(a.id,a.label,a.note));
  }
  if(menu==='inspect'&&!available.length)panel.append(el('p','今のところ、このあたりで調べられるものはありません。','help'));
}
function render(){
  finishReveal();
  $('.place').textContent='喫茶・夜灯 / '+story.places[st.place];
  $('.art').dataset.place=st.place;
  const beat=st.scene?story.scenes[st.scene][st.line]:null;
  const done=!beat&&st.flags.includes('finished');
  portrait('left','shima',beat?.who==='shima'?beat.pose:'neutral');
  const other=beat?.who==='niina'?'niina':st.place==='counter'?'mio':null;
  portrait('right',other,beat?.who===other?beat.pose:'neutral');
  speech.hidden=!beat;
  panel.hidden=!!beat;
  modes.hidden=!!beat||done;
  buttonAdvance.hidden=!beat;
  $('.tools').hidden=!!beat||done;
  for(const btn of document.querySelectorAll('[data-menu]')){
    btn.setAttribute('aria-pressed',String(!beat && menu===btn.dataset.menu));
    if(btn.dataset.menu==='stock')btn.textContent='手札 '+st.hand.length;
  }
  $('[data-act="instant"]').setAttribute('aria-pressed',String(instantText));
  $('#feedback').textContent=notice;
  if(beat){
    $('.speaker').textContent=story.people[beat.who];
    $('.speech-box p').textContent=beat.text;
    $('#spoken').textContent=story.people[beat.who]+'：'+beat.text;
    const last=st.line===story.scenes[st.scene].length-1;
    const label=last?(st.flags.includes('finished')?'試作を終える':'探索へ戻る'):'次へ';
    buttonAdvance.dataset.label=label;
    buttonAdvance.setAttribute('aria-label',label);
    revealLine($('.lower'),beat.marks);
  } else renderPanel();
  bodyPanel.scrollTop=0;
}
function focusContent(){
  if(st.scene)buttonAdvance.focus({preventScroll:true});
  else panel.querySelector('h2')?.focus({preventScroll:true});
}
document.querySelector('main').addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn)return;
  if(btn.dataset.menu){
    menu=btn.dataset.menu; pending=''; notice=''; render();focusContent();return;
  }
  const id=btn.dataset.act;
  if(!id)return;
  if(id==='advance'&&finishReveal())return;
  if(id==='final-journal'||id==='final-close'){menu=id==='final-journal'?'journal':'';render();focusContent();return;}
  if(id==='instant'){toggleInstant(btn);return;}
  if(id==='reset'){
    if(!window.confirm('この試作の進行だけを消します。通常版のセーブは残ります。'))return;
    st=model.fresh();menu='';pending='';notice='';save();render();focusContent();return;
  }
  if(id.startsWith('preview:')){
    const option='play:'+id.slice(8);
    if(!model.actions(st,'interview').some(a=>a.id===option))return;
    pending=option;render();panel.querySelector('[data-act="confirm"]').focus({preventScroll:true});return;
  }
  if(id==='cancel'){
    const key=pending.slice(5);pending='';render();panel.querySelector('[data-act="preview:'+key+'"]')?.focus({preventScroll:true});return;
  }
  const before=st;
  const next=model.reduce(st,id==='confirm'?pending:id);
  if(before===next)return;
  st=next;pending='';
  notice=st.files.length>before.files.length?'捜査手帳に「'+story.files[st.files.at(-1)].title+'」を記録。':
    st.hand.length>before.hand.length?'「'+story.cards[st.hand.at(-1)][0]+'」を手札に追加。':
    st.spent.length>before.spent.length?'「'+story.cards[st.spent.at(-1)][0]+'」を使用。':'';
  if(id.startsWith('move:'))menu='';
  save();render();
  if(id!=='advance'||!st.scene)focusContent();
});
render();
})();
