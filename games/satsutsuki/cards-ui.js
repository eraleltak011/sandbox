const approachIcons={eye:'◉',ear:'♫',heart:'✧'};

function shuffle(items) {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

function cardFace(kind,label,name,hint,selected,carried=false) {
  return `<span class="card-top"><span>${label}</span>${carried?'<span class="kept-badge">持ち越し</span>':''}</span>
    <span class="card-emblem" aria-hidden="true"><span>${approachIcons[kind]}</span></span>
    <strong>${name}</strong><span class="card-hint">${hint}</span><span class="card-choice">${selected?'✓ 選択中':'選ぶ'}</span>`;
}
