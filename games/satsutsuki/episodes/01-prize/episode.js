'use strict';
const prizeEpisode=(()=>{
  const node=typeof module!=='undefined';
  const original=node?require('./story'):prizeStory;
  const script=node?require('./interview-story'):prizePsychStory;
  const content=node?require('./intel-content'):prizeIntelContent;
  const local=node?require('./investigation'):prizeEpisodeRules;
  const presentation=node?require('./presentation'):prizePresentation;
  const data=node?require('./register-node.cjs'):psychData;
  const makeAdapter=node?require('../../psychology-battle/chapter-adapter'):createPsychologyAdapter;
  const engine=node?require('../../psychology-battle/state'):psychState;
  const {cards,reactions,practice,...narrative}=original;
  const id='01-prize';
  const battleAdapter=makeAdapter({engine,view:()=>globalThis.psychBattle,
    dialogue:context=>script.dialogue(data.episodes[id].dialogue,context),
    dialogueContext:active=>({wataruHeard:active.wataruHeard})});
  return {
    id,title:'消えた一等賞',assetsBase:'../assets/',
    saveKey:'satsutsuki:missing-prize:psychology-b:v1',chapterVersion:1,
    legacySaveKeys:['satsutsuki:missing-prize:v1','satsutsuki:missing-prize:card-system-v2:v1'],
    presentation,battleAdapter,script,intelContent:content,
    story:{...narrative,scenes:content.annotate({...original.scenes,...script.scenes})},
    battles:data.episodes[id],
    tutorial:local.tutorial,
    rules:{...local,practiceLabel:'ニイナと心理バトルを試す'},
  };
})();
if(typeof module!=='undefined')module.exports=prizeEpisode;
