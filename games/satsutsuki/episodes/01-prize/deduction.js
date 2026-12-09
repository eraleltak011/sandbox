'use strict';
const prizeDeduction=(()=>{
  const questions=[
    {id:'where',prompt:'景品をまずどこで探す？',choices:[{id:'desk',label:'事務所の机'},{id:'crate',label:'道具棚の黄色い箱'},{id:'bench',label:'休憩ベンチの下'}],answer:'crate',evidence:['tag','crate']},
    {id:'who',prompt:'その場所に運んだのは誰？',choices:[{id:'gen',label:'小野源吉'},{id:'suzu',label:'三浦すず'},{id:'wataru',label:'中原航'}],answer:'wataru',evidence:['record','witness']},
    {id:'why',prompt:'景品を動かした理由として、手がかりに合うのは？',choices:[{id:'profit',label:'景品を独り占めするため'},{id:'repair',label:'傷を隠し、すずをかばうため'},{id:'display',label:'展示場所を変えるため'}],answer:'repair',evidence:['chip','promise']},
  ];
  return questions;
})();
if(typeof module!=='undefined')module.exports=prizeDeduction;
