'use strict';
const prizePresentation=(()=>{
  const props=typeof module==='undefined'?prizeProps:require('./props').prizeProps;
  const guide=typeof module==='undefined'?prizeGuide:require('./guides');
  return {
    props,guide,
    protagonist:'shima',companion:'niina',openingCast:['shima','niina'],practiceActor:'niina',
    practiceLabel:'ニイナと練習',
    openerLabel:'福引券を選ぶ',
    doneLabel:'第一話　おしまい',
    portraitOverrides:{
      niina:{queueSign:'cast/niina/queue-sign.webp'},
      shima:{checkWatch:'cast/shima/check-watch.webp'},
    },
    onBackdrop:{street:{label:'商店街',bg:'bg/street.webp'}},
    blackoutSpeaker:'志摩の語り',
    thoughtHelp:'志摩が整理したことをここで読み返せます。',
    peopleHelp:'志摩とニイナ、事件関係者。',
    partnerOverrides:{solveSuzuRecall:'suzu',solveShima:'gen'},
    finalLineLabels:{
      coldOpen:'事務所へ',officeIntro:'福引券を選ぶ',ticketGoPlan:'会話を終える',
      ticketGoKnown:'会話を終える',cardsPrompt:'練習するか選ぶ',psychTutorialOffer:'練習を始める',
      incident:'捜査を始める',arriveStock:'探索を始める',arriveArcade:'探索を始める',
      deduceReady:'推理の準備へ',
    },
    lifeGuide:({st,lines})=>(st.scene==='incident'&&st.line===lines.length-1)||st.scene==='psychTutorialOffer',
    choiceProps:{'ticket:left':'ticketFolded','ticket:right':'ticketStraight'},
    clearMenu:({id,before,after})=>id.startsWith('ticket:')||(before.scene==='deduceReady'&&!after.scene),
    puzzleLabel:'志摩の推理',
  };
})();
if(typeof module!=='undefined')module.exports=prizePresentation;
