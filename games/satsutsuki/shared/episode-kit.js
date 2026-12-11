'use strict';
// Assembles a standard episode (explore → interview battles → deduction → ending)
// from content tables. Episodes that need special branches can still pass
// their own hooks through `rules`.
//
//   flow: {sceneId: 'nextScene' | ['nextScene','locationId'] | 'done'}
//         Runs when a scene's last line is read. Scenes not listed return to exploration.
//   arrivals: {locationId: sceneId}   played on the first visit to a location.
//   purposes: {locationId: text}      shown when a destination is announced.
//   solve: ['sceneId','locationId']   first scene after the last deduction answer.
const createStandardEpisode=(def)=>{
  const node=typeof module!=='undefined';
  const data=node?require('../psychology-battle/psych-data'):psychData;
  const makeAdapter=node?require('../psychology-battle/chapter-adapter'):createPsychologyAdapter;
  const engine=node?require('../psychology-battle/state'):psychState;
  const detectives=node?require('./detectives'):satsutsukiDetectives;
  const {id,title,saveKey,story,battles,props={},presentation={},flow={},arrivals={},purposes={},solve,rules={}}=def;
  const battleAdapter=makeAdapter({engine,view:()=>globalThis.psychBattle,dialogue:()=>battles.dialogue});
  const people={...detectives,...story.people};
  const topics=def.topics;
  const grants=def.grants??Object.fromEntries(Object.values(topics).flatMap(Object.values)
    .filter(([,scene,file])=>file).map(([,scene,file])=>[scene,file]));
  function sceneExit(st,{begin,at}){
    const next=Object.hasOwn(flow,st.scene)?flow[st.scene]:undefined;
    if(next===undefined)return null;
    if(next==='done')return begin(null,{done:true});
    return Array.isArray(next)?at(next[0],next[1]):begin(next);
  }
  const locationIds=Object.keys(story.locations);
  return {
    id,title,saveKey,chapterVersion:def.chapterVersion??1,
    assetsBase:def.assetsBase??'../assets/',libraryUrl:def.libraryUrl??'../../../',
    battles,battleAdapters:{'psychology-b':battleAdapter},defaultBattleType:'psychology-b',
    presentation:{protagonist:'shima',companion:'niina',props,puzzleLabel:'志摩の推理',
      thoughtHelp:'志摩が整理したことをここで読み返せます。',peopleHelp:'志摩とニイナ、事件関係者。',...presentation,
      // Staged places for intros and endings (`{backdrop:'agency'}` on a beat). They are not
      // explorable locations; episode 3 already uses `office` for its lost-property window.
      onBackdrop:{
        agency:{label:'志摩探偵事務所',bg:'bg/trial/office.webp',phoneBg:'bg/trial/office-phone.webp',actor:'niina'},
        street:{label:'商店街',bg:'bg/street.webp'},
        ...presentation.onBackdrop,
      }},
    story:{...story,people},
    intelContent:def.intelContent??{notes:{},people:{}},
    script:{scenes:{}},
    rules:{
      investigationLives:3,scriptRevision:1,knownFlags:[],
      topics,grants,interviews:def.interviews,
      travelScene:(st,location,first)=>first&&Object.hasOwn(arrivals,location)?arrivals[location]:null,
      sceneExit,
      resolvedScene:scene=>typeof scene==='string'&&/^(solve|ending)/.test(scene),
      intelDestinations:st=>locationIds.filter(key=>key!==st.location&&Object.hasOwn(purposes,key))
        .map(key=>({id:key,purpose:purposes[key]})),
      deduction:{readyScene:def.readyScene??'deduceReady',
        win:(st,api)=>({...api.at(solve[0],solve[1]),puzzle:null,puzzleDraft:null})},
      ...rules,
    },
  };
};
if(typeof module!=='undefined')module.exports=createStandardEpisode;
