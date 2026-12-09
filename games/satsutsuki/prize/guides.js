'use strict';
const prizeGuide=(()=>{
  const before=Object.freeze({
    officeIntro:'福引券を一枚選べます。',
    ticketGoPlan:'［話す］→［今日の予定について］で行き先を聞けます。',
    ticketGoKnown:'［移動］→［福引会場］で出発できます。',
    planNeedTicket:'話を終えたら、福引券を一枚選びます。',
    planAgainNeedTicket:'出発する前に、福引券を一枚選びましょう。',
    plan:'［移動］→［福引会場］で出発できます。',
    planAgain:'［移動］→［福引会場］で出発できます。',
    cardsPrompt:'［札を試す］で練習。練習の結果や札は本番に持ち越しません。',
    incident:'［調べる］で展示台を見られます。道具棚と休憩ベンチへは［移動］から。',
    arriveStock:'［調べる］で備品を見たり、［話す］で航と話せます。',
    arriveArcade:'［話す］ですずと話せます。事件については［聞き込み］から。',
    deduceReady:'［推理を始める］から、手帳の手がかりを組み合わせます。',
  });
  return function context({st,lines,menu='',record='',arriving=false}){
    if(arriving||record||st.done||st.puzzle)return '';
    if(st.scene==='planAgain'&&!st.opening)return '';
    if(menu==='talk'&&['planNeedTicket','planAgainNeedTicket'].includes(st.scene)&&st.line===lines.length-1){
      return '話を終えたら［閉じる］で話題を閉じ、福引券を一枚選びます。';
    }
    if(st.scene)return st.line===lines.length-1&&Object.hasOwn(before,st.scene)?before[st.scene]:'';
    if(st.offerPractice)return before.cardsPrompt;
    if(st.practice||menu)return '';
    if(st.opening&&st.location==='office'){
      if(!st.ticket)return before.officeIntro;
      return st.flags.includes('plan')?before.ticketGoKnown:before.ticketGoPlan;
    }
    if(st.location==='plaza'&&st.flags.includes('caseOpened')&&st.visited.length===2&&st.files.length===0)return before.incident;
    return '';
  };
})();
if(typeof module!=='undefined')module.exports=prizeGuide;
