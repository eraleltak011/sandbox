const host=document.querySelector('#stage');
const names={shima:'志摩',niina:'ニイナ',mio:'水瀬 澪',thought:'志摩・心の声',radio:'街頭放送'};
const scenes={...trialScenes,hypothesis,followup};
branches.forEach((card,i)=>{scenes['card'+i]=scene(card.name,'cafe','mio',card.lines,'reward')});
// Trial-specific artwork; the original chapter's backdrops stay unchanged.
const trialBackdrops={office:'trial/office',street:'trial/lottery'};
const clueArt={clasp:'crescent-clasp',key:'yellow-ring-key'};
const prop=(id,cssClass)=>'<img class="'+cssClass+'" src="../assets/props/trial/'+id+'.webp" width="352" height="264" alt="" decoding="async">';
const saveId='nightlight:mio-trial:1';
const fresh=()=>({view:'title',at:0,held:[],extra:false,selected:[],hypothesis:false});
let state=fresh(), notice='';
const validId=id=>Object.hasOwn(clues,id);
const menuIds=['title','ticket','cards','reward','end','combine'];
function load(){
 try{
  const v=JSON.parse(localStorage.getItem(saveId));
  if(!v || !(Object.hasOwn(scenes,v.view)||menuIds.includes(v.view)) || !Array.isArray(v.held)||!v.held.every(validId))return;
  if(!Number.isInteger(v.at)||v.at<0||(scenes[v.view]&&v.at>=scenes[v.view].lines.length))return;
  if(v.view==='reward'&&!v.held.length)return;
  state={...fresh(),view:v.view,at:v.at,held:[...new Set(v.held)],extra:v.extra===true,hypothesis:v.hypothesis===true};
 }catch{}
}
function save(){try{localStorage.setItem(saveId,JSON.stringify(state))}catch{}}
function go(view){state.view=view;state.at=0;notice='';state.selected=[];render();window.scrollTo(0,0)}
function button(label,action,primary=false,attrs=''){
 return `<button type="button" class="${primary?'primary':'secondary'}" data-action="${action}" ${attrs}>${label}</button>`;
}
function notes(){return state.held.length?`<details><summary>捜査手帳（${state.held.length}件）</summary>${state.held.map(id=>`<p class="file"><b>${clues[id][0]}</b><br>${clues[id][1]}</p>`).join('')}${state.hypothesis?'<p>仮説：衝突音は録音だった？</p>':''}</details>`:''}
function read(s){
 const l=s.lines[state.at];
 const last=s.lines.slice(0,state.at+1).reverse().find(b=>['niina','mio'].includes(b.voice));
 const partner=last?.voice??s.partner;
 const backdrop=trialBackdrops[s.background]??s.background;
 const portrait=(id,side)=>`<img alt="${names[id]}" class="scene-portrait portrait-${id} position-${side} ${id===l.voice?'is-speaking':''}" src="${portraitPath(id,id===l.voice?l.expression:undefined,'../')}">`;
 const endLabel={ticket:'券を選ぶ',cards:'手札を見る',reward:'手帳に記録',end:'聞き込みを終える'};
 return `<section class="visual-novel"><div class="scene-heading"><span>${s.title}</span><small>${state.at+1} / ${s.lines.length}</small></div>
 <div class="vn-frame" data-mode="${l.voice==='thought'?'narration':'speech'}"><div class="scene-stage ${s.background}"><img class="scene-bg" alt="" src="../assets/bg/${backdrop}.webp"><div class="scene-cast">${portrait('shima','left')}${portrait(partner,'right')}</div></div>
 <div class="speech-box"><span class="dialogue-announcement" aria-live="polite" aria-atomic="true">${names[l.voice]}　${l.text}</span><strong class="nameplate">${names[l.voice]}</strong><p aria-hidden="true">${l.text}</p><small class="advance-cue">${state.at===s.lines.length-1?(endLabel[s.next]??'次の場面へ'):'次へ'} ▸</small></div>
 ${button('','advance',false,'aria-label="会話を進める"').replace('class="secondary"','class="advance-surface"')}</div>
 <nav aria-label="会話操作">${button('← 一言戻る','back',false,state.at?'':'disabled')}${button('全文を即時表示','instant',false,`aria-pressed="${instantText}"`).replace('class="secondary"','class="secondary text-mode"')}</nav></section>${notes()}`;
}
function menu(){
 switch(state.view){
 case 'title':return `<div class="cover"><div class="kicker">札付き探偵 ／ 第一話・試作</div><h1>二枚の福引券</h1><p>うちの事務所の前に、行列ができている。<br>六年やってきて、初めてのことだ。</p>${button('ドアを開ける','office',true)}</div>`;
 case 'ticket':return '<h1>どっちの券を取る？</h1><div class="options ticket-options">'+
   button(prop('ticket-folded','ticket-art')+'<span>角の折れた券</span>','ticketLeft')+
   button(prop('ticket-straight','ticket-art')+'<span>まっすぐな券</span>','ticketRight')+'</div>';
 case 'cards':{
   const start=state.extra?3:0;
   return `<div class="kicker">喫茶・夜灯 ／ 澪</div><h1>戻ってきたとき、何があった？</h1><div class="cards">${branches.slice(start,start+3).map((c,k)=>button(`<small>${c.kind}</small><strong>${c.name}</strong><p>${state.held.includes(c.clue)?'もう一度読む':'この札で聞く'}</p>`,'card'+(start+k)).replace('class="secondary"','class="action"')).join('')}</div><div class="options">${button('ほかの三枚を見る','swap')}${state.held.length?button('聞き込みを切り上げる','end'):''}</div>${notes()}`;
 }
 case 'reward':{
  const clueId=state.held.at(-1);
  const c=clues[clueId], art=clueArt[clueId];
  return `<div class="kicker">捜査手帳に記録</div><h1>${c[0]}</h1>${art?prop(art,'clue-art'):''}<p>${c[1]}</p><div class="options">${button('別の札で澪に聞く','cards',true)}${state.held.length>=2?button('証拠を組み合わせる','combine'):''}${button('聞き込みを終える','end')}</div>${notes()}`;
 }
 case 'combine':return `<div class="kicker">志摩の手帳</div><h1>十五分の音を調べるには？</h1><p>聞き覚えのある音と、その時間に音を流したもの。関係のありそうな資料を二つ選ぶ。</p><div class="options">${state.held.map(id=>button(clues[id][0],'pick:'+id,false,`aria-pressed="${state.selected.includes(id)}"`)).join('')}</div><p role="status">${notice}</p><div class="options">${button('二つを照合する','check',true,state.selected.length===2?'':'disabled')}${button('澪のところに戻る','cards')}</div>`;
 case 'end':return `<div class="kicker">第一話・試作 ／ ここまで</div><h1>${state.hypothesis?'次は、放送室へ。':'澪のコップは窓際に。'}</h1><p>${state.hypothesis?'手帳に、蓮に聞きたいことが一つ増えた。':'同じ質問でも、切った札によって澪が話すことは変わります。'}</p><div class="options">${button('別の札を試す','cards',true)}${state.held.length>=2?button('証拠を組み合わせる','combine'):''}${button('導入から読み直す','restart')}</div>${notes()}`;
 }
}
function render(){
 finishReveal();
 const s=scenes[state.view];host.innerHTML=s?read(s):menu();save();
 if(s){
  revealLine(host);
  host.querySelector('[data-action="advance"]').focus({preventScroll:true});
 }
}
function act(action,control){
 const s=scenes[state.view];
 if(action==='instant')return toggleInstant(control);
 if(action==='advance'&&s){
   if(finishReveal())return;
   if(state.at+1<s.lines.length){state.at++;render();return}
   if(s.next==='reward'){
    const id=branches[Number(state.view.slice(4))].clue;state.held=state.held.filter(k=>k!==id).concat(id);
   }
   return go(s.next);
 }
 if(action==='back'&&s&&state.at){state.at--;return render()}
 if(action==='swap'){state.extra=!state.extra;return render()}
 if(action==='restart'){state=fresh();return go('office')}
 if(action.startsWith('pick:')){
   const id=action.slice(5);if(!state.held.includes(id))return;
   if(state.selected.includes(id))state.selected=state.selected.filter(k=>k!==id);
   else if(state.selected.length<2)state.selected.push(id);
   notice=state.selected.length===2?'選び直すには、選択中の資料をもう一度押してください。':'';
   return render();
 }
 if(action==='check'){
   if(state.selected.includes('schedule')&&state.selected.includes('cough')){
    state.hypothesis=true;return go('hypothesis');
   }
   notice='この二つだけでは、音の出どころに結びつかない。';state.selected=[];return render();
 }
 if(Object.hasOwn(scenes,action)||menuIds.includes(action))go(action);
}
host.addEventListener('click',event=>{const b=event.target.closest('[data-action]');if(b&&!b.disabled)act(b.dataset.action,b)});
preloadPortraits('../');
load();render();
