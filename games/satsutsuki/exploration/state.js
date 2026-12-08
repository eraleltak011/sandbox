'use strict';
const explorationState=(()=>{
  const {cards,places,locations,files,scenes}=typeof module==='undefined'?explorationStory:require('./story');
  // The v1 key is retained. clean() migrates legacy café-only progress on read.
  const saveKey='satsutsuki:exploration-prototype:v1';
  const flags=['sawCup','sawSign','warm','leftSeat','foundClasp','askedTime','heardGuest','heardCough','sharedLaugh','apologized','heardTag','refilled','finished','tutorialDone','caseOpened','metMio','cardsDiscussed','planKnown'];
  const practiceCards=['soothe','joke','boast'];
  const newPractice=()=>({hand:[...practiceCards],spent:[]});
  const fresh=()=>({location:'office',place:'desk',visited:['office'],history:[],hand:['joke','soothe','cry'],spent:[],flags:[],files:[],scene:'coldOpen',line:0,practice:null,opening:true,ticket:null,offerPractice:false});
  const historyIds=[
    ...Object.values(locations).flatMap(loc=>[...loc.inspect,...loc.talk].map(a=>a.id)),
    ...Object.keys(cards).map(k=>'play:'+k),'ask:plain','ask:tag',
  ];
  const knownScene=id=>Object.hasOwn(scenes,id);
  const add=(list,k)=>{if(!list.includes(k))list.push(k);};
  function clean(raw){
    if(!raw || !Array.isArray(raw.hand) || !Array.isArray(raw.flags))return fresh();
    const old=!Object.hasOwn(raw,'location');
    if(old&&!locations.cafe.positions.includes(raw.place))return fresh();
    if(!old&&!Object.hasOwn(locations,raw.location))return fresh();
    const location=old?'cafe':raw.location, loc=locations[location];
    const place=loc.positions.includes(raw.place)?raw.place:loc.defaultPlace;
    const list=(value,allowed)=>Array.isArray(value)?[...new Set(value.filter(v=>allowed.includes(v)))]:[];
    const scene=knownScene(raw.scene)?raw.scene:null;
    const hand=list(raw.hand,Object.keys(cards)), savedFlags=list(raw.flags,flags), visited=list(raw.visited,Object.keys(locations));
    const spent=list(raw.spent,Object.keys(cards)).filter(k=>!hand.includes(k));
    const history=list(raw.history,historyIds);
    add(visited,location);
    if(old){
      ['tutorialDone','caseOpened','metMio'].forEach(x=>add(savedFlags,x));
      for(const [flag,id] of Object.entries({sawCup:'inspect:cup',sawSign:'inspect:sign',foundClasp:'inspect:clasp',warm:'talk:memory',askedTime:'ask:plain',heardTag:'ask:tag'})){
        if(savedFlags.includes(flag))add(history,id);
      }
      spent.forEach(key=>add(history,'play:'+key));
    }
    if(savedFlags.includes('caseOpened')||visited.includes('street'))add(savedFlags,'planKnown');
    let practice=null;
    if(!old&&location==='office'&&raw.practice&&Array.isArray(raw.practice.hand)){
      const trainingHand=list(raw.practice.hand,practiceCards);
      practice={hand:trainingHand,spent:list(raw.practice.spent,practiceCards).filter(k=>!trainingHand.includes(k))};
    }
    return {location,place,visited,history,hand,spent,flags:savedFlags,files:list(raw.files,Object.keys(files)),scene,
      line:scene&&Number.isInteger(raw.line)?Math.max(0,Math.min(raw.line,scenes[scene].length-1)):0,practice,
      opening:!old&&raw.opening===true,ticket:['left','right'].includes(raw.ticket)?raw.ticket:null,
      offerPractice:location==='office'&&raw.offerPractice===true&&savedFlags.includes('cardsDiscussed')};
  }
  function actions(st,menu){
    if(st.scene)return [];
    const has=k=>st.flags.includes(k), done=id=>st.history.includes(id), loc=locations[st.location], at=st.place;
    const action=(id,label,note='',read=false)=>({id,label,note,done:read});
    if(st.practice){
      if(menu!=='practice')return [];
      const t={
        soothe:'神様に「よしよし」してみる。',
        joke:'廊下の貸し出しを、変な理屈で切り返す。',
        boast:'元刑事の勘を福引で自慢する。',
      };
      return [
        ...st.practice.hand.map(k=>action('practice:'+k,cards[k][0],t[k])),
        action('practice:exit',st.practice.spent.length?'練習を終える':has('tutorialDone')?'探索に戻る':'練習をスキップ'),
      ];
    }
    if(st.offerPractice) return menu==='offer'?
      [action('practice:start','札を試す','本番の札は減りません。'),action('practice:decline','話すに戻る')]:[];
    if(st.opening){
      if(menu==='opening')return st.ticket?[]:[
        action('ticket:left','角が折れた福引券'),action('ticket:right','まっすぐな福引券'),
      ];
      if(menu==='move')return has('planKnown')?[{...action('travel:street','商店街',st.ticket?'福引へ向かう':'先に福引券を一枚選ぶ'),disabled:!st.ticket}]:[];
      if(menu!=='talk')return [];
    }
    if(menu==='inspect'||menu==='talk'){
      return loc[menu].filter(t=>(!t.place||at===t.place)&&(!t.requires||has(t.requires))).map(t=>
        action(t.id,t.id==='talk:memory'&&has('warm')?'昔の椅子の続き':t.label,t.note,done(t.id)||!!(t.flag&&has(t.flag))));
    }
    if(menu==='interview'){
      if(loc.interview!=='mio'||at!=='counter')return [];
      return [
        ...st.hand.map(k=>action('play:'+k,...cards[k])),
        action('ask:plain','時刻だけを確かめる','札なしで聞く。',has('askedTime')),
        ...(has('foundClasp')?[action('ask:tag','拾った金具を見せる','札は使わない。',has('heardTag'))]:[]),
      ];
    }
    if(menu==='move')return [
      ...loc.positions.filter(p=>p!==at).map(p=>action('move:'+p,places[p],'店内の移動')),
      ...loc.routes.filter(r=>(!r.requires||has(r.requires))&&(!locations[r.to].unlockedBy||has(locations[r.to].unlockedBy)))
        .map(r=>action('travel:'+r.to,locations[r.to].label,'別の場所へ')),
      ...(st.location==='cafe'&&has('askedTime')&&!has('finished')?[action('end','今日の聞き込みを終える','この試作の区切りへ。')]:[]),
    ];
    if(menu==='stock')return st.location==='cafe'&&!has('refilled')&&st.spent.length>0?[action('refill','ニイナから札を一枚受け取る','試作では一度だけ。「自慢する」が増える。')]:[];
    return [];
  }
  function reduce(st,id){
    if(typeof id!=='string')return st;
    if(st.scene){
      if(id==='advance'){
        if(st.line+1<scenes[st.scene].length)return {...st,line:st.line+1};
        if(st.scene==='coldOpen')return {...st,scene:'novelOffice',line:0};
        if(st.scene==='cardBrief'||st.scene==='cardReminder'){
          return {...st,scene:null,line:0,flags:[...new Set([...st.flags,'cardsDiscussed'])],offerPractice:true};
        }
        if(st.scene==='officePlan'||st.scene==='officePlanAgain'||st.scene==='officePlanAfter'){
          return {...st,scene:null,line:0,flags:[...new Set([...st.flags,'planKnown'])]};
        }
        if(st.scene==='novelStreet'){
          return {...st,scene:'novelMio',line:0,location:'cafe',place:locations.cafe.defaultPlace,
            visited:[...new Set([...st.visited,'cafe'])],flags:[...new Set([...st.flags,'caseOpened','metMio'])]};
        }
        if(st.scene==='novelMio')return {...st,scene:null,line:0,opening:false};
        return {...st,scene:null,line:0};
      }
      return st;
    }
    if(!['inspect','talk','interview','move','stock','practice','opening','offer'].some(menu=>actions(st,menu).some(a=>a.id===id&&!a.disabled)))return st;
    const next={...st,hand:[...st.hand],spent:[...st.spent],flags:[...st.flags],files:[...st.files],history:[...st.history],visited:[...st.visited],line:0};
    const has=k=>next.flags.includes(k), flag=k=>add(next.flags,k), file=k=>add(next.files,k);
    const go=k=>{next.scene=k;};
    if(historyIds.includes(id))add(next.history,id);
    if(id.startsWith('travel:')){
      next.location=id.split(':')[1];
      const arrival=locations[next.location];
      next.place=arrival.defaultPlace;
      add(next.visited,next.location);
      if(st.opening&&next.location==='street')go('novelStreet');
      else for(const event of arrival.events??[]){
        if(!has(event.id)){flag(event.id);go(event.scene);break;}
      }
    }
    if(id.startsWith('move:')) next.place=id.split(':')[1];
    if(id==='ticket:left'||id==='ticket:right'){
      next.ticket=id.split(':')[1];
      go(next.ticket==='left'?'novelLeft':'novelRight');
    }
    if(id==='practice:start'){next.practice=newPractice();next.offerPractice=false;}
    else if(id==='practice:decline')next.offerPractice=false;
    else if(id==='practice:exit'){next.practice=null;flag('tutorialDone');}
    else if(id.startsWith('practice:')){
      const key=id.split(':')[1];
      next.practice={hand:st.practice.hand.filter(k=>k!==key),spent:[...st.practice.spent,key]};
      go({soothe:'practiceSoothe',joke:'practiceJoke',boast:'practiceBoast'}[key]);
    }
    const loc=locations[st.location];
    const inspection=loc.inspect.find(a=>a.id===id);
    if(inspection){
      if(inspection.flag)flag(inspection.flag);
      if(inspection.file)file(inspection.file);
      go(inspection.scene);
    }
    const topic=loc.talk.find(a=>a.id===id);
    if(topic){
      const known=id==='talk:cards'?'cardsDiscussed':id==='talk:plan'?'planKnown':'warm';
      go(id==='talk:plan'&&has('caseOpened')?'officePlanAfter':topic.repeatScene&&has(known)?topic.repeatScene:topic.scene);
      if(id==='talk:memory'&&!has('warm')){flag('warm');flag('leftSeat');add(next.hand,'apologize');}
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
