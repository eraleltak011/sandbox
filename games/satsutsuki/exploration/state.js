'use strict';
const explorationState=(()=>{
  const {cards,places,files,scenes}=typeof module==='undefined'?explorationStory:require('./story');
  const saveKey='satsutsuki:exploration-prototype:v1';
  const flags=['sawCup','sawSign','warm','leftSeat','foundClasp','askedTime','heardGuest','heardCough','sharedLaugh','apologized','heardTag','refilled','finished'];
  const fresh=()=>({place:'counter',hand:['joke','soothe','cry'],spent:[],flags:[],files:[],scene:'intro',line:0});
  function clean(raw){
    if(!raw || !Object.hasOwn(places,raw.place) || !Array.isArray(raw.hand) || !Array.isArray(raw.flags))return fresh();
    const list=(value,allowed)=>Array.isArray(value)?[...new Set(value.filter(v=>allowed.includes(v)))]:[];
    const scene=Object.hasOwn(scenes,raw.scene)?raw.scene:null;
    const hand=list(raw.hand,Object.keys(cards));
    return {place:raw.place,hand,spent:list(raw.spent,Object.keys(cards)).filter(k=>!hand.includes(k)),
      flags:list(raw.flags,flags),files:list(raw.files,Object.keys(files)),scene,
      line:scene&&Number.isInteger(raw.line)?Math.max(0,Math.min(raw.line,scenes[scene].length-1)):0};
  }
  function actions(st,menu){
    if(st.scene || st.flags.includes('finished'))return [];
    const has=k=>st.flags.includes(k), at=st.place;
    const action=(id,label,note='')=>({id,label,note});
    if(menu==='inspect'){
      const options=[];
      if(at==='counter'&&!has('sawCup'))options.push(action('inspect:cup','カウンターのカップ'));
      if(at==='window'&&!has('sawSign'))options.push(action('inspect:sign','ガラス戸の張り紙'));
      if(at==='window'&&has('leftSeat')&&!has('foundClasp'))options.push(action('inspect:clasp','椅子の足元','澪が教えてくれた昔の席。床も見られそうだ。'));
      return options;
    }
    if(menu==='talk')return at==='counter'?[action('talk:memory',has('warm')?'昔の椅子の続き':'昔よく座った席のこと','札を使わない会話')]:[];
    if(menu==='interview'){
      if(at!=='counter')return [];
      return [
        ...st.hand.map(k=>action('play:'+k,...cards[k])),
        ...(!has('askedTime')?[action('ask:plain','時刻だけを確かめる','札なしの確認。通報の時刻を聞く。')]:[]),
        ...(has('foundClasp')&&!has('heardTag')?[action('ask:tag','拾った金具を見せる','持っている証拠を見せるだけ。札は使わない。')]:[]),
      ];
    }
    if(menu==='move')return [action('move:'+(at==='window'?'counter':'window'),places[at==='window'?'counter':'window']),...(has('askedTime')?[action('end','今日の聞き込みを終える','この試作の区切りへ。')]:[])];
    if(menu==='stock')return !has('refilled')&&st.spent.length>0?[action('refill','ニイナから札を一枚受け取る','試作では一度だけ。「自慢する」が増える。')]:[];
    return [];
  }
  function reduce(st,id){
    if(st.scene){
      if(id==='advance') return st.line+1<scenes[st.scene].length?{...st,line:st.line+1}:{...st,scene:null,line:0};
      return st;
    }
    if(!['inspect','talk','interview','move','stock'].some(menu=>actions(st,menu).some(a=>a.id===id)))return st;
    const next={...st,hand:[...st.hand],spent:[...st.spent],flags:[...st.flags],files:[...st.files],line:0};
    const has=k=>next.flags.includes(k);
    const add=(list,k)=>{if(!list.includes(k))list.push(k);};
    const flag=k=>add(next.flags,k), file=k=>add(next.files,k);
    const go=k=>{next.scene=k;};
    if(id.startsWith('move:')) next.place=id.split(':')[1];
    if(id==='inspect:cup'){flag('sawCup');file('cup');go('cup');}
    if(id==='inspect:sign'){flag('sawSign');file('sign');go('sign');}
    if(id==='inspect:clasp'){flag('foundClasp');file('clasp');go('clasp');}
    if(id==='talk:memory'){
      if(has('warm'))go('talkAfter');
      else {flag('warm');flag('leftSeat');add(next.hand,'apologize');go('talk');}
    }
    if(id==='ask:plain'){flag('askedTime');file('call');go(has('sharedLaugh')?'plainWarm':'plain');}
    if(id==='ask:tag'){flag('heardTag');file('tag');go('tag');}
    if(id==='refill'){flag('refilled');add(next.hand,'boast');}
    if(id==='end'){flag('finished');go(has('apologized')?'epilogueTogether':'epilogue');}
    if(id.startsWith('play:')){
      const key=id.split(':')[1];
      next.hand=next.hand.filter(k=>k!==key);
      next.spent.push(key);
      if(key==='joke'){
        if(has('warm')){flag('heardGuest');file('guest');go('jokeWarm');}
        else go('jokeCold');
      }
      if(key==='soothe'){flag('heardCough');file('cough');go('soothe');}
      if(key==='cry'){flag('sharedLaugh');go('cry');}
      if(key==='apologize'){flag('apologized');go('apologize');}
      if(key==='boast')go('boast');
    }
    return next;
  }
  return {saveKey,fresh,clean,actions,reduce};
})();
if(typeof module!=='undefined') module.exports=explorationState;
