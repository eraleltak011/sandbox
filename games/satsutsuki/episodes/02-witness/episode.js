'use strict';
const witnessEpisode=(()=>{
  const node=typeof module!=='undefined';
  const data=node?require('../../psychology-battle/psych-data'):psychData;
  const kit=node?require('../../shared/battle-dialogue-kit'):createBattleDialogueKit;
  const build=node?require('../../shared/episode-kit'):createStandardEpisode;
  const story=node?require('./story'):witnessStory;
  const id='02-witness';
  const battles=data.episodes[id]??(node?require('./battles')(data,kit):null);
  const props={
    tube:{title:'青いポーチ',src:'props/witness/tube.svg',description:'資料室の作業用ポーチ。ファスナー付きで外から中は見えない。中身は巻き尺、鉛筆、メモ帳。'},
    task:{title:'今日の作業予定表',src:'props/witness/task.svg',description:'職員ごとの担当。湊は「12番の額の寸法を測る」、木戸は「閉館前　返却準備」。'},
    copymark:{title:'額の裏の印',src:'props/witness/copymark.svg',description:'「複」の丸印と、管理番号「汐-12」。展示用の複製の印。'},
    slip:{title:'連絡ボードの付箋',src:'props/witness/slip.svg',description:'「湊くんが12番を青いポーチに入れた？」。終わりに「？」。'},
    ledger:{title:'持ち出し記録',src:'props/witness/ledger.svg',description:'ペンで「12番／湊／青いポーチ」。確認欄に鉛筆で「要確認」。'},
    original:{title:'封筒の中の本物',src:'props/witness/original.svg',description:'封筒から出た、色のあせた本物の絵はがき。裏に「持ち主　波多野」。'},
  };
  const topics={
    gallery:{
      'inspect:frame':['空の額','galleryFrame','copymark'],
      'inspect:tube':['机の青いポーチ','galleryTube','tube'],
      'inspect:board':['今日の作業予定表','galleryTask','task'],
      'talk:fumie':['掃除のこと','fumieTalk'],
    },
    reception:{
      'inspect:slip':['連絡ボードの付箋','receptionSlip','slip'],
      'talk:sae':['受付の仕事','saeTalk'],
    },
    archive:{
      'inspect:ledger':['持ち出し記録','archiveLedger','ledger'],
      'inspect:shelf':['布をかけた台','archiveShelf'],
      'talk:kido':['持ち主のこと','kidoTalk'],
    },
  };
  const interviews=[
    {id:'fumieWitness',actor:'fumie',label:'湊さんを見たときのこと',scene:'fumieWitness'},
    {id:'saeSlip',actor:'sae',label:'付箋を書いたときのこと',scenario:'sae',entryScene:'saeLeadIn',
      unlock:{evidence:['slip','ledger']},required:true,allowRetry:true,
      onSuccess:{grantEvidence:['saeNote'],nextScene:'saeAfter'}},
    {id:'kidoSeal',actor:'kido',label:'書庫の封筒を確かめたい',scenario:'kido',entryScene:'kidoLeadIn',
      unlock:{evidence:['copymark'],questions:['saeSlip']},required:true,allowRetry:true,
      onSuccess:{grantEvidence:['original'],nextScene:'kidoAfter'}},
  ];
  return build({
    id,title:'三人が見た持ち出し',saveKey:'satsutsuki:witness:v1',story,battles,props,topics,interviews,
    grants:{galleryFrame:'copymark',galleryTube:'tube',galleryTask:'task',receptionSlip:'slip',archiveLedger:'ledger',fumieWitness:'fumieView'},
    arrivals:{reception:'arriveReception',archive:'arriveArchive'},
    flow:{solveOpen:'solveMinato',solveMinato:'ending',ending:'done'},
    solve:['solveOpen','reception'],
    purposes:{gallery:'空になった額と、青いポーチがある。',reception:'付箋を書いた受付の紗枝さんがいる。',archive:'資料担当の木戸さんと、持ち出し記録がある。'},
    intelContent:{notes:{},people:{
      fumieJob:{actor:'fumie',text:'資料室の掃除係。見習いの湊をかわいがっている。',recover:{history:'talk:fumie'}},
      fumieMat:{actor:'fumie',text:'湊は毎朝、玄関のマットを干してくれていた。帰る日の今朝も。',recover:{question:'fumieWitness'}},
      saeHabit:{actor:'sae',text:'自分の失敗は楽しそうに話すが、付箋の話になると目をそらす。',recover:{history:'talk:sae'}},
      kidoRule:{actor:'kido',text:'借りた物は持ち主の判で封をし、持ち主の前で開ける。確かめていないことは口にしない。',recover:{history:'talk:kido'}},
    }},
    presentation:{doneLabel:'第二話　おしまい',finalLineLabels:{intro:'捜査を始める',deduceReady:'推理の準備へ'}},
    rules:{initial:{location:'gallery',scene:'intro'},scriptRevision:3},
  });
})();
if(typeof module!=='undefined')module.exports=witnessEpisode;
