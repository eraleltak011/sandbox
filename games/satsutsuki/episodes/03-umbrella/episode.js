'use strict';
const umbrellaEpisode=(()=>{
  const node=typeof module!=='undefined';
  const data=node?require('../../psychology-battle/psych-data'):psychData;
  const kit=node?require('../../shared/battle-dialogue-kit'):createBattleDialogueKit;
  const build=node?require('../../shared/episode-kit'):createStandardEpisode;
  const story=node?require('./story'):umbrellaStory;
  const id='03-umbrella';
  const battles=data.episodes[id]??(node?require('./battles')(data,kit):null);
  const props={
    mark:{title:'青い傘の目印',src:'props/umbrella/mark.svg',description:'菱形の当て布と、先端の二本の糸。持ち手に「早紀」の名札。'},
    tag:{title:'拾得票',src:'props/umbrella/tag.svg',description:'今週三枚。どれも「待合室・長椅子の真下」。'},
    rack:{title:'傘ラックの札',src:'props/umbrella/rack.svg',description:'「濡れた傘は、ベンチ下の青い受け皿へ」。絵では受け皿はベンチの横。'},
    tray:{title:'ずれた長椅子',src:'props/umbrella/tray.svg',description:'床の跡から半分ずれた長椅子。受け皿の奥が下に入っている。'},
  };
  const topics={
    office:{
      'inspect:umbrella':['台の上の青い傘','officeUmbrella','mark'],
      'inspect:tags':['拾得票の綴り','officeTags','tag'],
      'talk:numata':['忘れ物係の仕事','numataTalk'],
    },
    rack:{
      'inspect:sign':['ラックの札','rackSign','rack'],
      'talk:saki':['写真館のこと','sakiTalk'],
    },
    waiting:{
      'inspect:bench':['奥の長椅子','waitingBench','tray'],
      'talk:rio':['掃除のこと','rioTalk'],
    },
  };
  const interviews=[
    {id:'sakiStory',actor:'saki',label:'受け取ったあとの傘',scene:'sakiStory',unlock:{evidence:['mark']}},
    {id:'rioReturn',actor:'rio',label:'濡れた傘の戻し方',scenario:'rio',entryScene:'rioLeadIn',
      unlock:{evidence:['rack','tray']},required:true,allowRetry:true,
      onSuccess:{grantEvidence:['rioDemo'],nextScene:'rioAfter'}},
    {id:'numataRound',actor:'numata',label:'見回りでの拾い方',scenario:'numata',entryScene:'numataLeadIn',
      unlock:{evidence:['tag'],questions:['rioReturn']},required:true,allowRetry:true,
      onSuccess:{grantEvidence:['numataRule'],nextScene:'numataAfter'}},
  ];
  return build({
    id,title:'戻ってくる青い傘',saveKey:'satsutsuki:umbrella:v1',story,battles,props,topics,interviews,
    grants:{officeUmbrella:'mark',officeTags:'tag',rackSign:'rack',waitingBench:'tray',sakiStory:'sakiStory'},
    arrivals:{rack:'arriveRack',waiting:'arriveWaiting'},
    flow:{solveOpen:'solveFix',solveFix:'ending',ending:'done'},
    solve:['solveOpen','waiting'],
    purposes:{office:'忘れ物係の沼田さんと、青い傘がある。',rack:'共有の傘ラックがある。持ち主が来ているかもしれない。',waiting:'傘が見つかる待合室。掃除の学生がいる。'},
    intelContent:{notes:{},people:{
      numataJob:{actor:'numata',text:'忘れ物係を十五年。名前のある物は早く持ち主へ連絡する。名前のない物に勝手に名前は書かない。',recover:{history:'talk:numata'}},
      rioPride:{actor:'rio',text:'待合室の掃除を週四でしている。「学生だから雑」と思われるのが嫌。',recover:{history:'talk:rio'}},
    }},
    presentation:{onBackdrop:{street:{label:'駅前',bg:'bg/street.webp'}},doneLabel:'第三話　おしまい',finalLineLabels:{intro:'捜査を始める',deduceReady:'推理の準備へ'}},
    rules:{initial:{location:'office',scene:'intro'},scriptRevision:2},
  });
})();
if(typeof module!=='undefined')module.exports=umbrellaEpisode;
