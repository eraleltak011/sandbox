const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const source=file=>readFileSync(path.join(__dirname,'..',file),'utf8');
const checkpoint='nightlight:mio-trial:2';

function open({storage=new Map(),random=0}={}) {
  function element(){
    const children=new Map();
    return {innerHTML:'',textContent:'',attrs:{},dataset:{},open:false,
      querySelector(selector){
        if(!children.has(selector))children.set(selector,element());
        return children.get(selector);
      },
      setAttribute(name,value){this.attrs[name]=value},
      getAttribute(name){return this.attrs[name]},
      addEventListener(){},
      focus(){},
      showModal(){this.open=true},
      close(){this.open=false},
    };
  }
  const page=element(),host=page.querySelector('#stage');
  const overlay=page.querySelector('#case-overlay');
  const stage=host.querySelector('.visual-novel'),panel=host.querySelector('.episode-panel');
  const ctx=vm.createContext({random,
    document:{querySelector:selector=>page.querySelector(selector)},
    window:{scrollTo(){},matchMedia:()=>({matches:true})},
    localStorage:{getItem:id=>storage.get(id)??null,setItem:(id,value)=>storage.set(id,value),removeItem:id=>storage.delete(id)},
  });
  vm.runInContext('Math.random=()=>random',ctx);
  for(const file of ['reader-effects.js','cards-ui.js','trial/script.js','trial/characters.js','trial/cards.js',
    'trial/evidence.js','trial/episode.js','trial/progress.js','trial/reader.js']) {
    vm.runInContext(source(file),ctx,{filename:file});
  }
  const run=js=>vm.runInContext(js,ctx);
  const get=js=>JSON.parse(run('JSON.stringify('+js+')'));
  const act=action=>run('act('+JSON.stringify(action)+')');
  function throughScene(){
    for(let limit=0;limit<120&&get('state.view')==='read';limit++){
      act(overlay.open?'close-overlay':'advance');
    }
    assert.notEqual(get('state.view'),'read','scene should reach the next interactive step');
  }
  return {run,get,act,throughScene,stage,panel,status:host.querySelector('.episode-status'),overlay,storage};
}

function reachMio(game) {
  game.act('start');
  game.throughScene();
  assert.equal(game.get('state.view'),'ticket');
  game.act('ticket:ticketLeft');
  game.throughScene();
  assert.equal(game.get('state.scene'),'mio');
  assert.equal(game.get('state.view'),'investigate');
}
function cut(game,id) {
  game.act('select:'+id);
  game.act('play');
  assert.equal(game.get('state.scene'),'reaction');
  game.throughScene();
}

test('direct draws are reproducible, unique within a hand, and can return used cards',()=>{
  const first=open(), second=open({random:0.99});
  reachMio(first);reachMio(second);
  const hand=first.get('state.hands.mio');
  assert.equal(hand.length,3);
  assert.equal(new Set(hand).size,3);
  assert.notDeepEqual(hand,second.get('state.hands.mio'));
  assert.deepEqual(first.get("drawCards(['a','b','a'],3,()=>0.99)"),['b','a']);
  cut(first,'floor');
  assert(first.get('state.hands.mio').includes('floor'));
  cut(first,'floor');
  assert.deepEqual(first.get('state.held'),['clasp']);
  assert.match(first.status.textContent,/すでに捜査手帳/);
});

test('first appearances pause the exact line and the notebook shows only introduced people and earned updates',()=>{
  const g=open();
  g.act('start');
  assert(g.overlay.open);
  assert.match(g.overlay.innerHTML,/志摩/);
  assert.match(g.overlay.innerHTML,/assets\/cast\/shima\/neutral\.webp/);
  assert.deepEqual(g.get('state.seen'),[]);
  g.act('advance');
  assert.equal(g.get('state.at'),0);
  const restored=open({storage:g.storage});
  assert(restored.overlay.open);
  assert.match(restored.overlay.innerHTML,/志摩/);
  restored.act('close-overlay');
  assert.equal(restored.get('state.at'),0);
  restored.act('advance');
  assert.match(restored.overlay.innerHTML,/ニイナ/);
  restored.act('close-overlay');
  restored.throughScene();
  restored.act('ticket:ticketRight');
  restored.throughScene();
  assert.deepEqual(restored.get('state.seen'),['shima','niina','mio']);
  restored.act('journal');
  assert.match(restored.overlay.innerHTML,/水瀬 澪/);
  assert.doesNotMatch(restored.overlay.innerHTML,/久世 蓮|古賀 志乃/);
  restored.act('profile:mio');
  assert.doesNotMatch(restored.overlay.innerHTML,/通報履歴を見せて/);
  restored.act('close-overlay');
  cut(restored,'tea');
  restored.act('journal');
  restored.act('profile:mio');
  assert.match(restored.overlay.innerHTML,/通報履歴を見せて/);
});

test('hand and current reaction survive reload without a draw or a duplicate reward',()=>{
  const g=open();
  reachMio(g);
  const textBox=g.stage.querySelector('.speech-box p');
  const before=textBox.textContent;
  assert.equal(before,g.get('trialScenes.mio.lines.at(-1).text'));
  assert.match(g.panel.innerHTML,/class="card-emblem"/);
  g.act('exchange');
  const hand=g.get('state.hands.mio');
  assert.equal(hand.at(-1),'spoon');
  g.act('select:spoon');
  const restored=open({storage:g.storage,random:0.99});
  assert.deepEqual(restored.get('state.hands.mio'),hand);
  assert.equal(restored.get('state.selectedCard'),'spoon');
  restored.act('play');
  assert.equal(restored.get('state.scene'),'reaction');
  restored.act('advance');
  const mid=open({storage:g.storage,random:0.99});
  assert.equal(mid.get('state.at'),1);
  assert.deepEqual(mid.get('state.hands.mio'),hand);
  mid.throughScene();
  assert.deepEqual(mid.get('state.held'),['schedule']);
  assert.equal(mid.get('state.attempts.mio'),1);
  assert.match(mid.status.textContent,/手帳に記録/);
  assert.equal(mid.stage.querySelector('.speech-box p').textContent,mid.get("investigationData.mio.outcomes.spoon.lines.at(-1).text"));
});

test('a low-variation draw still allows solving the whole episode after missed and backfiring cards',()=>{
  const g=open();
  reachMio(g);
  cut(g,'floor');
  cut(g,'tea');
  g.act('combine');
  g.act('combine-file:clasp');g.act('combine-file:call');g.act('check');
  assert.match(g.panel.innerHTML,/その二つだけでは/);
  assert.deepEqual(g.get('state.hypotheses'),[]);
  for(const id of ['spoon','sound']) {
    g.act('review:'+id);
    g.throughScene();
  }
  g.act('combine');g.act('combine-file:schedule');g.act('combine-file:cough');g.act('check');
  assert.equal(g.get('state.scene'),'hypothesis');
  const resumed=open({storage:g.storage});
  assert.deepEqual(resumed.get('state.hypotheses'),['recording']);
  resumed.throughScene();
  assert.equal(resumed.get('state.scene'),'ren');
  assert(resumed.get("state.seen.includes('ren')"));
  cut(resumed,'floor');
  assert.equal(resumed.get('investigationData.ren.outcomes.floor.type'),'miss');
  assert.match(resumed.status.textContent,/新しい資料は得られなかった/);
  assert(!resumed.get("state.held.includes('timer')"));
  cut(resumed,'tea');
  assert.equal(resumed.get('investigationData.ren.outcomes.tea.type'),'backfire');
  assert.match(resumed.status.textContent,/別の聞き方を試せます/);
  resumed.act('site:koga');resumed.throughScene();
  assert(resumed.get("state.seen.includes('koga')"));
  cut(resumed,'floor');
  assert.equal(resumed.get('investigationData.koga.outcomes.floor.type'),'partial');
  resumed.act('deduce');
  resumed.act('answer:sound:choice:broadcast');resumed.act('answer:sound:file:schedule');
  resumed.act('answer:person:choice:mio');resumed.act('answer:person:file:pin');resumed.act('submit');
  assert.equal(resumed.get('state.view'),'deduce');
  assert.match(resumed.panel.innerHTML,/放送室で、実際に/);
  resumed.act('return-investigation');
  resumed.act('site:ren');resumed.act('review:spoon');resumed.throughScene();
  resumed.act('site:koga');resumed.act('review:confess');resumed.throughScene();
  resumed.act('deduce');
  resumed.act('answer:sound:file:timer');
  resumed.act('answer:person:choice:koga');resumed.act('answer:person:file:admission');
  resumed.act('submit');
  const visited=[];
  for(let limit=0;limit<30&&resumed.get('state.view')==='read';limit++){
    visited.push(resumed.get('state.scene'));resumed.act('advance');
  }
  assert(visited.includes('resolution'));
  assert(visited.includes('epilogue'));
  assert.equal(resumed.get('state.view'),'end');
  assert.match(resumed.panel.innerHTML,/仮エンディング/);
  assert.equal(open({storage:resumed.storage}).get('state.view'),'end');
});

test('existing trial checkpoints resume on the same line or continue from the old demo ending',()=>{
  const old='nightlight:mio-trial:1';
  const first=open({storage:new Map([[old,JSON.stringify({view:'card3',at:1,held:[]})]])});
  assert.equal(first.get('state.reaction.card'),'spoon');
  assert.equal(first.get('state.at'),1);
  first.throughScene();
  assert.deepEqual(first.get('state.held'),['schedule']);
  const other=open({storage:new Map([[old,JSON.stringify({view:'end',at:0,held:['schedule','cough'],hypothesis:true})]])});
  assert.equal(other.get('state.scene'),'ren');
  assert.deepEqual(other.get('state.held'),['schedule','cough']);
  assert.deepEqual(other.get('state.hypotheses'),['recording']);
});
