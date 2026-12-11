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
    tube:{title:'青い筒',src:'props/witness/tube.svg',description:'展示室の机にあった青い筒。中には巻き尺が一本。'},
    task:{title:'作業板',src:'props/witness/task.svg',description:'閉館準備の割り当て。湊は「額の寸法を測る」。'},
    copymark:{title:'額の裏の管理印',src:'props/witness/copymark.svg',description:'「複」の丸印と、管理番号「汐-12」。'},
    slip:{title:'受付板の短冊',src:'props/witness/slip.svg',description:'「湊くん、青い筒ではがき運んだ？」。終わりに「？」、右下に×印。'},
    ledger:{title:'搬出控え',src:'props/witness/ledger.svg',description:'未処理欄に「青い筒／湊／絵はがき」。右下に×印。'},
    original:{title:'書庫の原画',src:'props/witness/original.svg',description:'封筒から出た色あせた絵はがき。裏に「貸出　波多野」。'},
  };
  const topics={
    gallery:{
      'inspect:frame':['空の額','galleryFrame','copymark'],
      'inspect:tube':['机の青い筒','galleryTube','tube'],
      'inspect:board':['入口の作業板','galleryTask','task'],
      'talk:fumie':['掃除のこと','fumieTalk'],
    },
    reception:{
      'inspect:slip':['受付の連絡板','receptionSlip','slip'],
      'talk:sae':['受付の仕事','saeTalk'],
    },
    archive:{
      'inspect:ledger':['搬出控えの綴り','archiveLedger','ledger'],
      'inspect:shelf':['布をかけた棚','archiveShelf'],
      'talk:kido':['貸主のこと','kidoTalk'],
    },
  };
  const interviews=[
    {id:'fumieWitness',actor:'fumie',label:'湊さんを見たときのこと',scene:'fumieWitness'},
    {id:'saeSlip',actor:'sae',label:'短冊を書いたときのこと',scenario:'sae',entryScene:'saeLeadIn',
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
    purposes:{gallery:'空になった額と、青い筒がある。',reception:'短冊を書いた受付の紗枝さんがいる。',archive:'資料担当の木戸さんと、搬出控えがある。'},
    intelContent:{notes:{},people:{
      fumieJob:{actor:'fumie',text:'資料室の掃除係。見習いの湊をかわいがっている。',recover:{history:'talk:fumie'}},
      fumieMat:{actor:'fumie',text:'湊は毎朝、玄関のマットを干してくれていた。帰る日の今朝も。',recover:{question:'fumieWitness'}},
      saeHabit:{actor:'sae',text:'自分の失敗はすらすら話すが、短冊の話には近づかない。',recover:{history:'talk:sae'}},
      kidoRule:{actor:'kido',text:'借り物は貸主の前で封をし、貸主の前で開ける。三十年そうしてきた。',recover:{history:'talk:kido'}},
    }},
    presentation:{doneLabel:'第二話　おしまい',finalLineLabels:{intro:'捜査を始める',deduceReady:'推理の準備へ'}},
    rules:{initial:{location:'gallery',scene:'intro'},scriptRevision:2},
  });
})();
if(typeof module!=='undefined')module.exports=witnessEpisode;
