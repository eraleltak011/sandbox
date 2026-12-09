'use strict';
const psychData=(()=>{
  const cards={
    listen:{label:'聞く',icon:'◌',description:'相手の言葉を遮らず聞く。'},
    wait:{label:'待つ',icon:'☾',description:'相手が話せるまで、口を挟まずに待つ。'},
    press:{label:'詰める',icon:'◇',description:'聞きたいことを正面から確かめる。'},
    soothe:{label:'あやす',icon:'✿',description:'なだめるように言い聞かせる。'},
    joke:{label:'ボケる',icon:'◜',description:'思いがけない一言で空気を変える。'},
    boast:{label:'自慢する',icon:'✦',description:'自分の腕や経験を大げさに語る。'},
  };
  const states={
    neutral:{label:'ニュートラル'},wary:{label:'警戒'},rapport:{label:'親近感'},calm:{label:'安心'},
    resistance:{label:'反発'},rivalry:{label:'対抗心'},unsettled:{label:'動揺'},regret:{label:'後悔'},resolve:{label:'決意'},
  };
  const characters={
    niina:{name:'ニイナ',shortName:'ニイナ',personality:'好奇心旺盛で、志摩をからかうのが好き。',portrait:'cast/niina/neutral.webp'},
    gen:{name:'小野源吉',shortName:'源吉',personality:'頑固だが、任せた相手を放っておけない。',portrait:'cast/prize/gen.webp'},
    suzu:{name:'三浦すず',shortName:'すず',personality:'物怖じすることもあるが、子ども扱いされるのは嫌。',portrait:'cast/prize/suzu.webp'},
    wataru:{name:'中原航',shortName:'航',personality:'他人の仕事まで引き受け、一人で抱え込みがち。',portrait:'cast/prize/wataru.webp'},
  };
  // Rows authored in fixed card ID order: listen, wait, press, soothe, joke, boast.
  const ids=Object.keys(cards);
  const table=rows=>Object.fromEntries(Object.entries(rows).map(([state,row])=>[state,Object.fromEntries(ids.map((id,i)=>[id,row[i]]))]));
  const interview=(id,actor,question,fixed,success,failure,rows)=>({id,actor,question,fixed,initial:'neutral',states:Object.keys(rows),success,failure,transitions:table(rows)});
  const scenarios={
    niina:interview('niina','niina','留守番中に何をしていたか尋ねる',['wait','press','soothe','listen','joke','boast'],['rapport','resolve'],'resistance',{
      neutral:['calm','wary','resistance','calm','rivalry','rivalry'],
      wary:['rapport','calm','resistance','calm','rivalry','resistance'],
      calm:['rapport','rapport','unsettled','rapport','rivalry','rivalry'],
      resistance:['calm','calm','unsettled','wary','rivalry','resistance'],
      rivalry:['rapport','calm','resolve','wary','unsettled','rapport'],
      unsettled:['calm','calm','resistance','rapport','rivalry','resistance'],
      rapport:['resolve','rapport','unsettled','calm','rivalry','rivalry'],
      resolve:['resolve','rapport','unsettled','calm','rivalry','resistance'],
    }),
    gen:interview('gen','gen','古い留め具を使った理由を尋ねる',['press','joke','boast','listen','soothe','wait'],['regret','resolve'],'resistance',{
      neutral:['wary','calm','resistance','resistance','rapport','rivalry'],
      wary:['regret','calm','resistance','resistance','rapport','rivalry'],
      calm:['regret','regret','resistance','wary','rapport','rivalry'],
      resistance:['wary','calm','resistance','resistance','rapport','rivalry'],
      rapport:['resolve','calm','regret','resistance','calm','rivalry'],
      rivalry:['wary','regret','resolve','resistance','rapport','resistance'],
      regret:['resolve','regret','resistance','wary','rapport','rivalry'],
      resolve:['resolve','resolve','resistance','wary','rapport','rivalry'],
    }),
    suzu:interview('suzu','suzu','航との約束について尋ねる',['soothe','wait','boast','listen','joke','press'],['rapport','resolve'],'resistance',{
      neutral:['calm','wary','resistance','resistance','calm','rivalry'],
      wary:['rapport','calm','resistance','resistance','calm','rivalry'],
      calm:['rapport','calm','unsettled','resistance','rapport','rivalry'],
      resistance:['calm','wary','unsettled','resistance','calm','rivalry'],
      rivalry:['resolve','calm','resistance','resistance','resolve','rivalry'],
      unsettled:['calm','wary','resistance','resistance','calm','rivalry'],
      rapport:['resolve','rapport','unsettled','resistance','rapport','rivalry'],
      resolve:['resolve','resolve','unsettled','resistance','rapport','rivalry'],
    }),
    wataru:interview('wataru','wataru','一人で抱えている事情を尋ねる',['press','listen','joke','wait','soothe','boast'],['calm','resolve'],'wary',{
      neutral:['rapport','unsettled','resistance','unsettled','unsettled','wary'],
      wary:['rapport','unsettled','resistance','unsettled','unsettled','wary'],
      rapport:['calm','calm','resistance','resolve','unsettled','wary'],
      resistance:['rapport','unsettled','resistance','wary','unsettled','wary'],
      unsettled:['calm','resolve','resistance','rapport','wary','wary'],
      calm:['resolve','calm','resistance','calm','unsettled','wary'],
      resolve:['resolve','resolve','resistance','calm','unsettled','wary'],
    }),
  };
  return {cards,states,characters,scenarios};
})();
if(typeof module!=='undefined')module.exports=psychData;
