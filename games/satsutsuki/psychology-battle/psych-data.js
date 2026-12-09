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
  const characters=Object.create(null),scenarios=Object.create(null),episodes=Object.create(null);
  const owners=Object.create(null),actorOwners=Object.create(null);
  function registerEpisode(def){
    const key=id=>typeof id==='string'&&/^[\w-]+$/.test(id);
    const fail=message=>{throw new TypeError('Invalid psychology battle definition: '+message)};
    if(!def||!key(def.id)||Object.hasOwn(episodes,def.id))fail('episode ID');
    const cast=Object.entries(def.characters??{}), bouts=Object.entries(def.scenarios??{});
    for(const [id,character] of cast){
      if(!key(id)||Object.hasOwn(characters,id)||typeof character?.name!=='string')fail('actor '+id);
    }
    if(!bouts.length)fail('episode '+def.id+' has no interviews');
    for(const [id,bout] of bouts){
      if(!key(id)||Object.hasOwn(scenarios,id)||bout?.id!==id||!key(bout.actor)||
        !Object.hasOwn(def.characters??{},bout.actor)&&!Object.hasOwn(characters,bout.actor))fail('interview '+id+' / actor');
      if(typeof bout.question!=='string'||!Array.isArray(bout.fixed)||bout.fixed.length!==ids.length||
        new Set(bout.fixed).size!==ids.length||bout.fixed.some(card=>!ids.includes(card)))fail('interview '+id+' / fixed deal');
      for(const state of Object.keys(states)){
        for(const card of ids){
          const cell=bout.transitions?.[state]?.[card];
          if(!cell||!Object.hasOwn(states,cell.to)||!Number.isFinite(cell.delta))fail(id+' / '+state+' / '+card);
        }
      }
    }
    const lab=def.lab??{};
    const labIds=[...(lab.entries??[]).map(row=>row.id),...(lab.series?.ids??[]),...(lab.initial?[lab.initial]:[])];
    if(labIds.some(id=>!Object.hasOwn(def.scenarios,id)))fail('lab interview reference');
    Object.assign(characters,def.characters);Object.assign(scenarios,def.scenarios);
    for(const [id] of cast)actorOwners[id]=def.id;
    for(const [id] of bouts)owners[id]=def.id;
    return episodes[def.id]={...def,lab};
  }
  const own=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id)?table[id]:undefined;
  const dialogueFor=(id,actor)=>own(episodes,own(owners,id)??own(actorOwners,actor))?.dialogue;
  const episodeFor=id=>own(episodes,own(owners,id));
  return {cards,states,defaults,characters,scenarios,episodes,registerEpisode,defineInterview:interview,dialogueFor,episodeFor};
})();
if(typeof module!=='undefined')module.exports=psychData;
