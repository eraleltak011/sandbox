'use strict';
const loadPrizeBattles=(data,dialogue)=>{
  const interview=data.defineInterview;
  const [H,N,F]=Object.keys(data.states);
  const characters={
    niina:{name:'ニイナ',shortName:'ニイナ',personality:'好奇心旺盛で、志摩をからかうのが好き。',portrait:'cast/niina/neutral.webp',place:'志摩探偵事務所',background:'bg/trial/office.webp',expressions:{hostile:'art/psy-niina-hostile.webp',friendly:'art/psy-niina-friendly.webp'}},
    gen:{name:'小野源吉',shortName:'源吉',personality:'頑固だが、任せた相手を放っておけない。',portrait:'cast/prize/gen.webp',place:'福引会場',background:'bg/trial/lottery.webp',expressions:{hostile:'art/psy-gen-hostile.webp',friendly:'art/psy-gen-friendly.webp'}},
    suzu:{name:'三浦すず',shortName:'すず',personality:'物怖じすることもあるが、子ども扱いされるのは嫌。',portrait:'cast/prize/suzu.webp',place:'休憩ベンチ',background:'bg/prize/arcade.webp',expressions:{hostile:'art/psy-suzu-hostile.webp',friendly:'art/psy-suzu-friendly.webp'}},
    wataru:{name:'中原航',shortName:'航',personality:'他人の仕事まで引き受け、一人で抱え込みがち。',portrait:'cast/prize/wataru.webp',place:'片づけ場',background:'bg/prize/stock.webp',expressions:{hostile:'art/psy-wataru-hostile.webp',friendly:'art/psy-wataru-friendly.webp'}},
  };
  const scenarios={
    niina:interview('niina','niina','留守番中に何をしていたか尋ねる',['wait','press','rely','listen','joke','boast'],{
      hostile:[[F,1],[F,1],[H,-1],[N,1],[N,0],[H,-1]],
      neutral:[[F,1],[F,1],[H,-1],[F,1],[N,0],[N,0]],
      friendly:[[F,1],[F,1],[N,0],[F,1],[F,0],[N,0]],
    },{threshold:3,practice:true}),
    gen:interview('gen','gen','古い留め具を使った理由を尋ねる',['press','joke','boast','listen','rely','wait'],{
      hostile:[[N,1],[N,1],[H,-1],[N,0],[F,0],[H,-1]],
      neutral:[[F,0],[N,0],[H,-1],[N,0],[F,0],[N,0]],
      friendly:[[F,1],[F,2],[F,2],[N,1],[N,0],[F,1]],
    }),
    suzu:interview('suzu','suzu','航との約束について尋ねる',['rely','wait','boast','listen','joke','press'],{
      hostile:[[N,1],[N,0],[H,-1],[N,1],[N,0],[F,1]],
      neutral:[[N,1],[N,0],[H,-1],[F,1],[F,1],[F,0]],
      friendly:[[F,1],[N,0],[H,-1],[F,2],[N,0],[F,2]],
    }),
    wataru:interview('wataru','wataru','一人で抱えている事情を尋ねる',['press','listen','joke','wait','rely','boast'],{
      hostile:[[F,0],[N,1],[H,-1],[H,-1],[N,0],[H,-1]],
      neutral:[[F,1],[F,0],[H,-1],[N,0],[F,1],[N,0]],
      friendly:[[F,1],[F,1],[F,1],[F,1],[N,0],[N,1]],
    }),
  };
  return data.registerEpisode({
    id:'01-prize',characters,scenarios,dialogue,
    lab:{label:'消えた一等賞',entries:[
      {id:'niina',title:'ニイナと練習',description:'表情や信頼、手札の引き直しを一緒に練習する。'},
      {id:'gen',title:'小野源吉',description:'福引会場 / 気が立っている会長'},
      {id:'suzu',title:'三浦すず',description:'休憩ベンチ / 子供扱いされたくない'},
      {id:'wataru',title:'中原航',description:'片づけ場 / 仕事を抱え込む青年'},
    ],initial:'gen',series:{
      ids:['gen','suzu','wataru'],
      title:'本番３戦を連続で遊ぶ',description:'源吉、すず、航の順。戦ごとに札と質問機会を補充します。',
      results:'源吉 → すず → 航の３戦。戦ごとに手札と質問機会を補充しました。',finish:'３戦の結果を見る',
    }},
  });
};
if(typeof module!=='undefined')module.exports=loadPrizeBattles;
else loadPrizeBattles(psychData,prizeBattleDialogue);
