'use strict';
const createCaseLife=(maxLife,tutorialId,questionById)=>{
  const empty=()=>({version:1,serial:0,losses:[]});
  const life=st=>Math.max(0,maxLife-st.caseLife.losses.length);
  const gameOver=st=>life(st)===0;
  function clean(raw){
    const ledger=empty();
    if(raw?.version!==1)return ledger;
    for(const row of Array.isArray(raw.losses)?raw.losses:[]){
      if(ledger.losses.length===maxLife)break;
      if(!Object.hasOwn(questionById,row?.question)||!questionById[row.question].scenario||row.question===tutorialId||
        !['failed','withdrawn'].includes(row.result)||!Number.isSafeInteger(row.attempt)||row.attempt<1||
        !Number.isSafeInteger(row.retry)||row.retry<0||ledger.losses.some(x=>x.attempt===row.attempt&&x.retry===row.retry))continue;
      ledger.losses.push({question:row.question,result:row.result,attempt:row.attempt,retry:row.retry});
    }
    ledger.serial=Math.max(Number.isSafeInteger(raw.serial)?raw.serial:0,...ledger.losses.map(x=>x.attempt));
    return ledger;
  }
  function charge(st,attempt,result,retry){
    if(attempt.question===tutorialId||!['failed','withdrawn'].includes(result)||gameOver(st)||
      st.caseLife.losses.some(row=>row.attempt===attempt.attempt&&row.retry===retry))return st;
    return {...st,caseLife:{...st.caseLife,losses:[...st.caseLife.losses,
      {question:attempt.question,result,attempt:attempt.attempt,retry}]}};
  }
  return {empty,life,gameOver,clean,charge};
};
if(typeof module!=='undefined')module.exports=createCaseLife;
