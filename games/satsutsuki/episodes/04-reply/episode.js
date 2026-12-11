'use strict';
const replyEpisode=(()=>{
  const node=typeof module!=='undefined';
  const data=node?require('../../psychology-battle/psych-data'):psychData;
  const kit=node?require('../../shared/battle-dialogue-kit'):createBattleDialogueKit;
  const build=node?require('../../shared/episode-kit'):createStandardEpisode;
  const story=node?require('./story'):replyStory;
  const id='04-reply';
  const battles=data.episodes[id]??(node?require('./battles')(data,kit):null);
  const props={
    letter:{title:'出していない封筒',src:'props/reply/letter.svg',description:'「地図展係　修一さま」。切手も消印もなく、封は閉じたまま。'},
    reply:{title:'届いた返事',src:'props/reply/reply.svg',description:'「雨の塔の名前は、そのままでいいよ。真帆さんへ」。右端に半円の切り欠き。'},
    band:{title:'外された紙帯',src:'props/reply/band.svg',description:'端の留め具が半円の形をした、長い紙帯。'},
    sample:{title:'真帆さんの地図見本',src:'props/reply/sample.svg',description:'題字「雨の塔」と、鉛筆の「名前このまま？」。右端に半円の穴。'},
    schedule:{title:'地図展の進行表',src:'props/reply/schedule.svg',description:'「見本確認」と「出展許可」は別の欄。真帆さんの出展許可は空白。'},
  };
  const topics={
    lobby:{
      'inspect:letter':['真帆さんの封筒','lobbyLetter','letter'],
      'inspect:reply':['返事のカード','lobbyReply','reply'],
      'talk:maho':['雨の塔のこと','mahoTalk'],
    },
    prep:{
      'inspect:desk':['準備机とくずかご','prepDesk','band'],
      'talk:natsuki':['配布係の仕事','natsukiTalk'],
    },
    print:{
      'inspect:schedule':['壁の進行表','printSchedule','schedule'],
      'talk:shuichi':['印刷のこと','shuichiTalk'],
    },
  };
  const interviews=[
    {id:'natsukiRack',actor:'natsuki',label:'返事をラックへ入れたこと',scene:'natsukiRack',unlock:{evidence:['reply']}},
    {id:'natsukiSample',actor:'natsuki',label:'真帆さんの見本を見せてほしい',scenario:'natsuki',entryScene:'natsukiLeadIn',
      unlock:{evidence:['band'],questions:['natsukiRack']},required:true,allowRetry:true,
      onSuccess:{grantEvidence:['sample'],nextScene:'natsukiAfter'}},
    {id:'shuichiReply',actor:'shuichi',label:'返事を書いたときのこと',scenario:'shuichi',entryScene:'shuichiLeadIn',
      unlock:{evidence:['schedule','sample']},required:true,allowRetry:true,
      onSuccess:{grantEvidence:['shuichiWord'],nextScene:'shuichiAfter'}},
  ];
  return build({
    id,title:'出す前の手紙に返事が来た',saveKey:'satsutsuki:reply:v1',story,battles,props,topics,interviews,
    grants:{lobbyLetter:'letter',lobbyReply:'reply',prepDesk:'band',natsukiRack:'rackNote',printSchedule:'schedule'},
    arrivals:{prep:'arrivePrep',print:'arrivePrint'},
    flow:{solveOpen:'solveChoice',solveChoice:'ending',ending:'done'},
    solve:['solveOpen','lobby'],
    purposes:{lobby:'真帆さんが返事を持って待っている。',prep:'出展者の見本を預かる準備室。配布係の菜月さんがいる。',print:'地図展担当の修一さんと、進行表がある。'},
    intelContent:{notes:{},people:{
      mahoTower:{actor:'maho',text:'雨の日にてっぺんが霧で消えるから「雨の塔」。引っ越した友達と二人で決めた呼び名。',recover:{history:'talk:maho'}},
      natsukiRule:{actor:'natsuki',text:'見本は出展する子の作品なので、ほかの人には見せない。',recover:{history:'talk:natsuki'}},
      shuichiShort:{actor:'shuichi',text:'返事は短いほうが分かりやすいと思っている。',recover:{history:'talk:shuichi'}},
    }},
    presentation:{doneLabel:'第四話　おしまい',finalLineLabels:{intro:'捜査を始める',deduceReady:'推理の準備へ'}},
    rules:{initial:{location:'lobby',scene:'intro'},scriptRevision:2},
  });
})();
if(typeof module!=='undefined')module.exports=replyEpisode;
