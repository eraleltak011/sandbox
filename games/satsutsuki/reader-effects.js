const portraitExpressions = {
  shima:['neutral','exasperated','confused','smug','panic','serious'],
  niina:['neutral','beaming','pout','surprised','idea','worried'],
};

function portraitPath(actor, expression, base='') {
  const poses=Object.hasOwn(portraitExpressions,actor)?portraitExpressions[actor]:null;
  const file=poses?`${actor}/${poses.includes(expression)?expression:'neutral'}`:actor;
  return `${base}assets/cast/${file}.webp`;
}

function preloadPortraits(base='') {
  for(const [actor,poses] of Object.entries(portraitExpressions)) {
    for(const pose of poses) {
      const image=new Image();
      image.src=portraitPath(actor,pose,base);
    }
  }
}

let stopReveal=null;
let instantText=false;
const readerKey=(typeof document!=='undefined'?document.documentElement?.dataset?.readerKey:null)||'satsutsuki:instant-text';
try { instantText=localStorage.getItem(readerKey)==='on'; } catch {}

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
  try { localStorage.setItem(readerKey,instantText?'on':'off'); } catch {}
}

const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja'):null;

// Match authored literal phrases only; never parse dialogue as markup.
function dialogueMarkRuns(text,marks){
  const hits=[];
  for(const tone of ['clue','investigation','guide']){
    for(const phrase of marks?.[tone]??[]){
      if(typeof phrase!=='string'||!phrase.length)continue;
      const at=text.indexOf(phrase);
      if(at>=0)hits.push({start:at,end:at+phrase.length,tone});
    }
  }
  hits.sort((a,b)=>a.start-b.start||b.end-a.end);
  const runs=[];
  let from=0;
  for(const hit of hits){
    if(hit.start<from)continue;
    if(hit.start>from)runs.push({text:text.slice(from,hit.start)});
    runs.push({text:text.slice(hit.start,hit.end),tone:hit.tone});
    from=hit.end;
  }
  if(from<text.length)runs.push({text:text.slice(from)});
  return runs;
}

function markedDialogueReveal(paragraph,text,marks){
  if(!marks||!document.createElement||!paragraph.replaceChildren)return null;
  const runs=dialogueMarkRuns(text,marks);
  if(!runs.some(run=>run.tone))return null;
  const nodes=runs.map(({text,tone})=>{
    const wrap=document.createElement(tone?'strong':'span');
    if(tone)wrap.className='dialogue-mark dialogue-mark-'+tone;
    const visible=document.createTextNode('');
    const hidden=document.createElement('span');
    hidden.className='unread-dialogue';
    wrap.append(visible,hidden);
    return {wrap,visible,hidden,text};
  });
  paragraph.replaceChildren(...nodes.map(node=>node.wrap));
  return offset=>{
    let remaining=offset;
    for(const node of nodes){
      const split=Math.max(0,Math.min(node.text.length,remaining));
      const visible=node.text.slice(0,split),hidden=node.text.slice(split);
      if(node.visible.data!==visible)node.visible.data=visible;
      if(node.hidden.textContent!==hidden)node.hidden.textContent=hidden;
      remaining-=node.text.length;
    }
  };
}

function revealLine(reader,marks,overrideInstant) {
  if(!reader)return;
  const paragraph=reader.querySelector('.speech-box p');
  const fullText=paragraph.textContent;
  const renderMarked=markedDialogueReveal(paragraph,fullText,marks);
  if((overrideInstant??instantText) || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    renderMarked?.(fullText.length);
    return;
  }
  const chars=graphemes?Array.from(graphemes.segment(fullText),part=>part.segment):Array.from(fullText);
  if(chars.length<2){renderMarked?.(fullText.length);return;}
  let paint=renderMarked;
  if(!paint){
    const visible=document.createTextNode('');
    const hidden=document.createElement('span');
    hidden.className='unread-dialogue';
    paragraph.replaceChildren(visible,hidden);
    paint=offset=>{
      visible.data=fullText.slice(0,offset);
      hidden.textContent=fullText.slice(offset);
    };
  }

  const cue=reader.querySelector('.advance-cue');
  const surface=reader.querySelector('.advance-surface');
  const next=cue.textContent, label=surface.getAttribute('aria-label'), buttonLabel=surface.dataset?.label;
  cue.textContent='全文表示 ▸';
  surface.setAttribute('aria-label','この一言を全文表示');
  if(buttonLabel)surface.dataset.label='全文表示 ▸';

  let cursor=0,offset=0,frame,due=performance.now();
  function tick(now) {
    if(now>=due) {
      const character=chars[cursor++];
      if(cursor===chars.length)return finishReveal();
      offset+=character.length;
      paint(offset);
      due=now+(/[、。！？]/u.test(character)?75:23);
    }
    frame=requestAnimationFrame(tick);
  }
  stopReveal=()=>{
    cancelAnimationFrame(frame);
    if(renderMarked)renderMarked(fullText.length);else paragraph.textContent=fullText;
    cue.textContent=next;
    surface.setAttribute('aria-label',label);
    if(buttonLabel)surface.dataset.label=buttonLabel;
  };
  tick(due);
}

if(typeof module!=='undefined')module.exports={dialogueMarkRuns};
