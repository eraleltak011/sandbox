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

const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja'):null;

function revealLine(reader) {
  if(!reader || instantText || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const paragraph=reader.querySelector('.speech-box p');
  const fullText=paragraph.textContent;
  const chars=graphemes?Array.from(graphemes.segment(fullText),part=>part.segment):Array.from(fullText);
  if(chars.length<2)return;

  const visible=document.createTextNode('');
  const hidden=document.createElement('span');
  hidden.className='unread-dialogue';
  paragraph.replaceChildren(visible,hidden);

  const cue=reader.querySelector('.advance-cue');
  const surface=reader.querySelector('.advance-surface');
  const next=cue.textContent, label=surface.getAttribute('aria-label');
  cue.textContent='全文表示 ▸';
  surface.setAttribute('aria-label','この一言を全文表示');

  let cursor=0,offset=0,frame,due=performance.now();
  function tick(now) {
    if(now>=due) {
      const character=chars[cursor++];
      if(cursor===chars.length)return finishReveal();
      offset+=character.length;
      visible.data=fullText.slice(0,offset);
      hidden.textContent=fullText.slice(offset);
      due=now+(/[、。！？]/u.test(character)?75:23);
    }
    frame=requestAnimationFrame(tick);
  }
  stopReveal=()=>{
    cancelAnimationFrame(frame);
    paragraph.textContent=fullText;
    cue.textContent=next;
    surface.setAttribute('aria-label',label);
  };
  tick(due);
}
