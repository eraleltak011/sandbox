'use strict';
const fixtureEpisode=(()=>{
  const node=typeof module!=='undefined';
  const data=node?require('../../psychology-battle/psych-data'):psychData;
  const makeAdapter=node?require('../../psychology-battle/chapter-adapter'):createPsychologyAdapter;
  const engine=node?require('../../psychology-battle/state'):psychState;
  const detectives=node?require('../../shared/detectives'):satsutsukiDetectives;
  const id='02-fixture';
  const battles=data.episodes[id]??(node?require('./battles')(data):null);
  const battleAdapter=makeAdapter({engine,view:()=>globalThis.psychBattle,dialogue:()=>battles.dialogue});
  const people={...detectives,...battles.characters};
  const locations={
    'reading-room':{label:'閲覧室',bg:'bg/trial/office.webp',actor:'fixture-clerk'},
    'archive-room':{label:'資料室',bg:'bg/prize/stock.webp',actor:'fixture-curator'},
  };
  const files={
    'blue-catalog':{title:'青い目録',body:'左端に最近の移動日が書かれている。'},
    'rough-paper':{title:'素描の紙',body:'署名を横からなぞった跡が残っている。'},
    'signed-slip':{title:'署名控え',body:'代田さんが署名を確認した。'},
  };
  const scenes={
    'fixture-opening':[{who:'fixture-clerk',text:'お待ちしていました。目録の所在を確認していただけますか。'}],
    'fixture-catalog-found':[{who:'thought',text:'青い表紙の目録。端に移動日がある。'}],
    'fixture-paper-found':[{who:'thought',text:'紙を斜めにすると、文字の跡が見える。'}],
    'fixture-pre-first':[{who:'fixture-curator',text:'目録ですか。何のためにお探しです？'}],
    'fixture-pre-second':[{who:'fixture-curator',text:'筆跡の話ならこちらで聞きます。'}],
    'fixture-ending':[{who:'shima',text:'これで、いつ誰が目録を動かしたか説明できます。'}],
  };
  const interviews=[
    {id:'fixture-ask-catalog',actor:'fixture-curator',location:'archive-room',battleType:'psychology-b',label:'目録の移動について',scenario:'fixture-catalog-battle',
      allowRetry:true,required:true,entryScene:'fixture-pre-first',unlock:{evidence:['blue-catalog']},onSuccess:{setFlags:['catalog-confirmed']}},
    {id:'fixture-ask-signature',actor:'fixture-curator',location:'archive-room',battleType:'psychology-b',label:'署名について',scenario:'fixture-signature-battle',
      allowRetry:true,required:true,entryScene:'fixture-pre-second',
      unlock:{evidence:['rough-paper'],questions:['fixture-ask-catalog']},onSuccess:{grantEvidence:['signed-slip']}},
  ];
  return {id,title:'目録の行方（開発用）',saveKey:'satsutsuki:fixture:catalog:v1',chapterVersion:1,
    assetsBase:'../../assets/',libraryUrl:'../../../../',battles,battleAdapters:{'psychology-b':battleAdapter},
    presentation:{protagonist:'shima',companion:'niina',doneLabel:'確認完了'},
    story:{people,locations,files,scenes,questions:[{prompt:'誰の署名か？',choices:[{id:'curator',label:'代田さん'},{id:'clerk',label:'本田さん'}],
      answer:'curator',evidence:['rough-paper','signed-slip']}]},
    intelContent:{notes:{},people:{}},script:{scenes:{}},
    rules:{investigationLives:2,scriptRevision:1,initial:{location:'reading-room',scene:'fixture-opening'},
      topics:{'reading-room':{'inspect:catalog':['青い目録','fixture-catalog-found','blue-catalog']},
        'archive-room':{'inspect:paper':['素描の紙','fixture-paper-found','rough-paper']}},
      grants:{'fixture-catalog-found':'blue-catalog','fixture-paper-found':'rough-paper'},
      interviews,knownFlags:['catalog-confirmed'],
      sceneExit:(st,{begin})=>st.scene==='fixture-ending'?begin(null,{done:true}):null,
      intelDestinations:()=>[{id:'archive-room',purpose:'目録を担当した代田さんに会える。'}],
      deduction:{win:(_,api)=>api.begin('fixture-ending',{puzzle:null,puzzleDraft:null})},
    },
  };
})();
if(typeof module!=='undefined')module.exports=fixtureEpisode;
