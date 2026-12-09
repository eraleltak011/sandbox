'use strict';
const psychData=(()=>{
  const cards={
    listen:{label:'聞く',icon:'◌',description:'相手の言葉を遮らず聞く。'},
    wait:{label:'待つ',icon:'☾',description:'相手が話せるまで、口を挟まずに待つ。'},
    press:{label:'詰める',icon:'◇',description:'聞きたいことを正面から確かめる。'},
    rely:{label:'頼る',icon:'✦',description:'相手の知識や判断が必要だと伝える。'},
    joke:{label:'ボケる',icon:'◜',description:'思いがけない一言で空気を変える。'},
    boast:{label:'自慢する',icon:'♛',description:'自分の腕や経験を大げさに語る。'},
  };
  const states={hostile:{label:'敵対'},neutral:{label:'ニュートラル'},friendly:{label:'友好'}};
  const characters={
    niina:{name:'ニイナ',shortName:'ニイナ',personality:'好奇心旺盛で、志摩をからかうのが好き。',portrait:'cast/niina/neutral.webp'},
    gen:{name:'小野源吉',shortName:'源吉',personality:'頑固だが、任せた相手を放っておけない。',portrait:'cast/prize/gen.webp'},
    suzu:{name:'三浦すず',shortName:'すず',personality:'物怖じすることもあるが、子ども扱いされるのは嫌。',portrait:'cast/prize/suzu.webp'},
    wataru:{name:'中原航',shortName:'航',personality:'他人の仕事まで引き受け、一人で抱え込みがち。',portrait:'cast/prize/wataru.webp'},
  };
  const defaults={
    initial:'neutral',initialTrust:0,maxTrust:4,threshold:4,
    modifiers:{hostile:null,neutral:0,friendly:-1},
    actions:4,life:2,shuffles:1,shuffleAfter:1,failure:{to:null,delta:0},
  };
  const ids=Object.keys(cards), [H,N,F]=Object.keys(states);
  // Rows follow the card order above. Each cell is [destination, configured trust delta].
  const table=rows=>Object.fromEntries(Object.entries(rows).map(([state,row])=>[
    state,Object.fromEntries(ids.map((id,i)=>[id,{to:row[i][0],delta:row[i][1]}])),
  ]));
  const interview=(id,actor,question,fixed,rows,overrides={})=>({
    id,actor,question,fixed,states:Object.keys(states),...defaults,...overrides,transitions:table(rows),
  });
  const scenarios={
    niina:interview('niina','niina','留守番中に何をしていたか尋ねる',['wait','press','rely','listen','joke','boast'],{
      hostile:[[F,1],[F,1],[H,-1],[N,1],[N,0],[H,-1]],
      neutral:[[F,1],[F,1],[H,-1],[F,1],[N,0],[N,0]],
      friendly:[[F,1],[F,1],[N,0],[F,1],[F,0],[N,0]],
    },{threshold:3}),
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
  return {cards,states,characters,scenarios,defaults};
})();
if(typeof module!=='undefined')module.exports=psychData;
