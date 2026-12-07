const app = document.querySelector('#app');
const approachIcons = {eye:'◉',ear:'♫',heart:'♧'};
const timeProof = ['timer','splice'];
const personProof = ['witness','frame','admission'];
const links = {
  mio:{keys:['pin'],kind:'eye',clue:'frame',line:'ニイナが金具の写真を窓の像と並べる。澪は三コマとも残した原本を、ようやく俺に預けた。'},
  ren:{keys:['track','tape'],kind:'ear',clue:'timer',line:'ニイナが先に聞いた咳を二拍打つ。蓮は予約控えの時刻を囲み、原盤といっしょに署名してくれた。'},
  koga:{keys:['frame','witness','silence'],kind:'heart',clue:'letter',line:'ニイナが手帳を見せると、志乃はしばらくその一行を読んでいた。「なら、妹の言い分も持っていって」。封筒には、最後まで聞いて、とあった。'}
};
let state;
function shuffle(items) {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function reset() {
  state={screen:'title', counts:{mio:0,ren:0,koga:0}, left:4, film:2, clues:['report'],
    journal:[], hand:[], reserve:[], keep:null, deck:shuffle(cards.map((_,i)=>i)), discard:[], selectedFile:null};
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
function startReading(pages, after, label) {
  state.pages=pages;
  state.page=0;
  state.after=after;
  state.nextLabel=label;
  go('read');
}
function turnPage(step) {
  state.page+=step;
  if(state.page<state.pages.length) return render();
  state.after();
}
function begin() {
  startReading(opening,()=>go('map'),'現場へ出る');
}
function deal() {
  state.hand=state.keep===null?[]:[state.keep];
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
  state.who=id;
  state.visit=visits[id][state.counts[id]];
  state.selectedFile=null;
  state.editing=false;
  deal();
  startReading(state.visit.beats,()=>go('hand'),'手札を見る');
}
function exchange(index) {
  if(!state.editing || !state.film || state.hand.includes(index)) return;
  const pile=state.deck.includes(index)?state.deck:state.discard;
  pile.splice(pile.indexOf(index),1);
  state.discard.push(state.hand[2]);
  state.hand[2]=index;
  state.film--;
  state.editing=false;
  render();
}
function play(index) {
  if(!state.hand.includes(index)) return;
  const card=cards[index], visit=state.visit, link=links[state.who];
  const [id,...dialogue]=visit.outcomes[card.kind];
  const gained=[id];
  const pages=[[card.name,card.act,dialogue[0]],['そのあとで',...dialogue.slice(1)]];
  if(state.selectedFile) {
    if(link.keys.includes(state.selectedFile) && card.kind===link.kind) {
      if(!gained.includes(link.clue)) gained.push(link.clue);
      pages[1].push(link.line);
    } else {
      pages[1].push(`ニイナは「${evidence[state.selectedFile][0]}」を手帳に戻した。「今の話とは結びつかないみたい。この一枚は取っておきましょう」`);
    }
  }
  state.discard.push(index);
  state.reserve=state.hand.filter(i=>i!==index);
  state.hand=[];
  state.left--;
  state.counts[state.who]++;
  state.journal.push({title:visit.title, pages:[...visit.beats,...pages]});
  state.clues.push(...gained.filter(key=>!state.clues.includes(key)));
  pages[1].push('手帳に記録　'+gained.map(key=>evidence[key][0]).join(' ／ '));
  startReading(pages,()=>state.left?go('map'):deduce(),state.left?'捜査先を選ぶ':'推理を組み立てる');
}
function deduce() {
  state.answer={sound:null, soundFile:null, person:null, personFile:null};
  go('deduce');
}
function choose(key,value) {state.answer[key]=value; render();}
function finish() {
  const a=state.answer;
  if(Object.values(a).some(value=>!value)) return;
  const sound=a.sound==='broadcast' && (timeProof.includes(a.soundFile) ||
    (['track','tape'].includes(a.soundFile) && ['track','tape'].every(k=>state.clues.includes(k))));
  const person=a.person==='koga' && personProof.includes(a.personFile);
  const pages=[];
  if(a.sound==='broadcast') {
    pages.push(['十五分の放送',sound?'「十五分ちょうどに缶が鳴ったんじゃない。十五分ちょうどに、録ってあった缶の音が鳴ったんだ」蓮が音量を上げた。あの夜と同じ咳が、同じところで二度響いた。':`「録音だったとは思う。だが『${evidence[a.soundFile][0]}』で、その音源まで特定できるか？」蓮の問いに、手帳をめくる手が止まった。`]);
  } else {
    pages.push(['十五分の音','蓮が黙ってタイマーを巻き直した。誰も缶に触れていない部屋で、もう一度衝突音が鳴った。「先生、その時間に人を探したら、買い物中の俺しか消せないよ」']);
  }
  if(a.person!=='koga') {
    const mio=a.person==='mio';
    state.endTitle=mio?'鍵を返しに来た子':'最後の放送係';
    pages.push(['指名のあと',mio?'「私が電話をしたからですか」澪は鍵をカウンターに置いた。「見ていたことと、やったことって、一緒なんですか」':'蓮は俺の前に空の回転椅子を押し出した。「音を出したのはこの卓だ。俺を座らせても、下の店には手が届かない」','翌朝、店主が意識を取り戻した。「志乃さんは？」。最初の一言を聞いて、俺は手帳の名前に線を引いた。']);
  } else if(!sound || !person) {
    state.endTitle='余白のある調書';
    pages.push(['書き切れない一行',person?'志乃は缶を取ったことを認めた。だが事故と街頭放送の順序を説明できず、十五分のアリバイが調書に残った。':`志乃は「${evidence[a.personFile][0]}」に指を置いた。「これで、あの人が倒れたとき、私が手を伸ばしていたって言えますか」`,'俺はペンをしまった。署名のない空欄は、思い込みで埋めるよりましだ。ニイナは残った疑問を赤で囲んだ。']);
  } else {
    state.endTitle=state.clues.includes('letter')?'Ｂ面の終わりまで':'十五分遅れの自白';
    const proof={frame:'銀の半月、青い缶、離れかけた指。澪の三コマを志乃の前に並べた。',witness:'澪は志乃の目を見て言った。「窓の向こうで缶を引いたの、見てました。遅くなって、ごめんなさい」',admission:'「帰るまで一人だった。その部分だけ、もう一度」志乃は自分で書いた言葉の下に、もう一度名前を書いた。'};
    pages.push(['缶を引いた人',proof[a.personFile],'「九時を少し回った頃でした。妹の声を町中に流されたくなくて。マスターは止めようと蓋を握った。引いたのは、私です」','「あの人が起きたら謝りたい。そのあとで、あのテープを……一度だけ聞かせて」']);
    pages.push(['明け方',state.clues.includes('letter')?'封筒の裏の約束どおり、全員で最後まで聞いた。曲が終わり、妹の声が残っていた。「姉ちゃん、そこ、録音止めるとこ！」志乃がとうとう笑った。':'救急から電話が来た。マスターの第一声は「最後の曲、かかった？」だったそうだ。蓮は笑って、空いた曲目表に一曲ぶんの線を引いた。','ニイナ「先生。お茶、冷めましたね」　俺「……今度は、札に言われる前に淹れる」']);
  }
  startReading(pages,()=>go('end'),'事件簿を閉じる');
}

function readView() {
  const [title,...paragraphs]=state.pages[state.page];
  return `<article class="novel"><div class="kicker">${state.visit && state.pages===state.visit.beats?state.visit.title:'喫茶「夜灯」事件簿'}</div><h1>${title}</h1>${paragraphs.map(line=>`<p>${line}</p>`).join('')}</article><nav>${button('← 戻る','turnPage(-1)','secondary',state.page?'':'disabled')}<small>${state.page+1} / ${state.pages.length}</small>${button(state.page+1===state.pages.length?state.nextLabel+' →':'続きを読む →','turnPage(1)','primary')}</nav>`;
}
function keepCard(index) {
  state.keep=state.keep===index?null:index;
  render();
}
function mapView() {
  const pocket=state.reserve.length?`<section class="pocket"><h3>コートの内ポケット</h3><p>今切らなかった札を１枚、次の聞き込みに持っていける。</p><div class="options">${state.reserve.map(i=>button(cards[i].name+'・'+kinds[cards[i].kind],`keepCard(${i})`,'secondary',`aria-pressed="${state.keep===i}"`)).join('')}</div></section>`:'';
  return `<div class="kicker">夜の商店街</div><h1>次は、どこへ。</h1><p>あと ${state.left} 回。もう一度訪ねると、同じ相手と別の話ができる。</p>${pocket}<div class="locations">${cast.map(p=>{
    const count=state.counts[p.id], scene=visits[p.id][count];
    return button(`<small>${p.place} ／ ${p.role}</small><h2>${p.name}</h2><p>${p.desc}</p><b>${scene?scene.title+' →':'聞き込み終了'}</b>`,`investigate('${p.id}')`,'location',scene?'':'disabled');
  }).join('')}</div>`;
}
function handView() {
  const last=state.visit.beats[1];
  return `<div class="kicker">${state.visit.title}</div><h1>俺の手が、止まった。</h1><blockquote>${last[last.length-1]}</blockquote>
  <details><summary>直前の会話を読み返す</summary>${state.visit.beats.flatMap(b=>b.slice(1)).map(t=>`<p>${t}</p>`).join('')}</details>
  <div class="cards">${state.hand.map(i=>{
    const c=cards[i];
    return button(`<small>${kinds[c.kind]}</small><i>${approachIcons[c.kind]}</i><strong>${c.name}</strong><p>${c.hint}</p><b>この札を切る →</b>`,`play(${i})`,'action');
  }).join('')}</div>
  <div class="tools">${button('相棒に３枚目を差し替えてもらう（残り'+state.film+'回）','state.editing=!state.editing;render()','secondary',state.film?'':'disabled')}
  ${state.editing?`<p>フィルム１枚で、右端の札を選んだ札に交換。</p>${cards.map((c,i)=>state.hand.includes(i)?'':button(c.name+'・'+kinds[c.kind],`exchange(${i})`)).join(' ')}`:''}</div>
  <label class="file-select">一緒に見せる資料 <select onchange="state.selectedFile=this.value||null"><option value="">提示しない</option>${state.clues.map(k=>`<option value="${k}" ${state.selectedFile===k?'selected':''}>${evidence[k][0]}</option>`).join('')}</select></label><p class="hint">資料と行動が相手の話に噛み合えば、もうひとつ踏み込める。</p>`;
}
function options(key,choices) {
  return '<div class="options">'+choices.map(([id,label])=>button(label,`choose('${key}','${id}')`,'secondary',`aria-pressed="${state.answer[key]===id}"`)).join('')+'</div>';
}
function deductionView() {
  const files=state.clues.map(k=>[k,evidence[k][0]]);
  return `<div class="kicker">午後１０時 ／ 最終尋問</div><h1>空白の十五分を埋める。</h1><p>手帳を開き、二つの推理にそれぞれ根拠を添える。</p><section class="question"><h2>① 街頭で聞いた金属音は？</h2>${options('sound',[['live','その場の事故がマイクに入った'],['broadcast','過去の音が放送で流れた']])}<h3>そう言える根拠</h3>${options('soundFile',files)}</section><section class="question"><h2>② 缶を引いて店主を倒したのは？</h2>${options('person',cast.map(p=>[p.id,p.name]))}<h3>その行動を示す根拠</h3>${options('personFile',files)}</section>${button('全員の前で推理を話す →','finish()','primary',Object.values(state.answer).every(Boolean)?'':'disabled')}`;
}
function notes() {
  return `<details class="notes"><summary>捜査手帳を開く（資料 ${state.clues.length}）</summary>${state.clues.map(k=>`<h3>${evidence[k][0]}</h3><p>${evidence[k][1]}</p>`).join('')}${state.journal.map(j=>`<details><summary>${j.title}の会話記録</summary>${j.pages.flatMap(b=>b.slice(1)).map(t=>`<p>${t}</p>`).join('')}</details>`).join('')}</details>`;
}
function render() {
  const views={
    title:()=>`<div class="cover"><div class="dial" aria-hidden="true">Ⅲ</div><div class="kicker">札付き探偵　第一話</div><h1>十五分だけ、<br>雨が覚えている。</h1><p>閉店の挨拶をかき消した、ひとつの金属音。<br>町じゅうが聞いた。だから誰も、その時間を疑わない。</p>${button('事件簿を開く →','begin()','primary')}</div>`,
    read:readView,map:mapView,hand:handView,deduce:deductionView,
    end:()=>`<div class="kicker">喫茶「夜灯」事件簿 ／ 結末</div><h1>${state.endTitle}</h1><p>４回の聞き込みで、${state.clues.length}件の資料が手帳に残った。</p>${button('別の手札で読み直す →','reset()','primary')}`
  };
  app.innerHTML=`<header><b>✦　札付き探偵</b><span>喫茶「夜灯」事件簿</span></header><main>${views[state.screen]()}${state.screen==='title'?'':notes()}</main>`;
}
reset();
