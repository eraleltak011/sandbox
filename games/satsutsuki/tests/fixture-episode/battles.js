'use strict';
function registerFixtureBattles(data){
  const id='02-fixture';
  const curator='fixture-curator';
  const characters={
    [curator]:{name:'代田トオル',shortName:'代田',personality:'聞かれるまで自分から説明しない。',portrait:'cast/prize/wataru.webp',place:'資料室',background:'bg/prize/stock.webp'},
    'fixture-clerk':{name:'本田ミカ',shortName:'本田',portrait:'cast/prize/gen.webp',place:'閲覧室',background:'bg/trial/office.webp'},
  };
  const C=['listen','wait','press','rely','joke','boast'];
  const rows=next=>Object.fromEntries(Object.keys(data.states).map(s=>[s,C.map(()=>[next,1])]));
  const one='fixture-catalog-battle',two='fixture-signature-battle';
  const scenarios={
    [one]:data.defineInterview(one,curator,'目録は誰が移した？',C,rows('friendly'),{threshold:3}),
    [two]:data.defineInterview(two,curator,'誰が署名した？',[...C].reverse(),rows('friendly'),{threshold:4}),
  };
  const beat=text=>({who:curator,text});
  const answer={[one]:'目録は私が閲覧室に運びました。',[two]:'その署名は私の字です。'};
  const refusal={[one]:'目録のことは、今はお答えできません。',[two]:'その署名については、まだ何も申し上げられません。'};
  const dialogue={
    revision:2,
    intro:(actor,scenario)=>[beat(scenarios[scenario].question)],
    reaction:(actor,card,ctx)=>[beat(ctx.sceneId===one?'目録が気になりますか。':'筆跡まで見たんですね。')],
    question:(actor,ctx)=>[beat((ctx.success===true?answer:refusal)[ctx.sceneId]??'どの記録のことですか？')],
    truth:(actor,scenario)=>[beat(answer[scenario])],
    ending:(actor,result,ctx)=>[beat(result==='success'?answer[ctx.sceneId]:'それ以上は話せません。')],
    idle:()=>beat('どうしました？'),
  };
  return data.registerEpisode({id,characters,scenarios,dialogue,lab:{label:'仮の第二話（開発用）',initial:one,
    entries:[{id:one,title:'目録'},{id:two,title:'署名'}],
    series:{ids:[one,two],title:'聞き込み２戦',description:'同じ人物への二つの質問。',results:'２戦終了。',finish:'結果を見る'}}});
}
if(typeof module!=='undefined')module.exports=registerFixtureBattles;
else registerFixtureBattles(psychData);
