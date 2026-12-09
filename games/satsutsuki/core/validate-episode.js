'use strict';
// Pure definition check for test/build tools. Disk lookup is supplied by the caller.
const validateEpisode=(episode,{assetExists=()=>true}={})=>{
  const errors=[], add=(ok,where,message)=>{if(!ok)errors.push(where+': '+message);};
  const own=(dict,key)=>dict!=null&&typeof key==='string'&&Object.hasOwn(dict,key);
  const ref=(dict,key,where)=>add(own(dict,key),where,'unknown ID '+String(key));
  const {id,saveKey,story,rules,battles,presentation={}}=episode;
  const {people,locations,scenes,files,questions}=story;
  const asset=(path,group,where)=>{if(path)add(typeof path==='string'&&assetExists(group,path),where,'missing '+group+'/'+path);};
  const scene=(key,where)=>{if(key!=null)ref(scenes,key,where);};
  add(/^[a-z0-9-]+$/.test(id),'episode','invalid ID');
  add(typeof saveKey==='string'&&saveKey.length>0,'episode','missing save key');
  add(Number.isSafeInteger(episode.chapterVersion)&&episode.chapterVersion>0,'episode','invalid data version');
  add(Number.isSafeInteger(rules.investigationLives)&&rules.investigationLives>0,'rules','invalid life limit');
  ref(locations,rules.initial.location,'initial location');
  scene(rules.initial.scene,'initial scene');
  for(const [name,p] of Object.entries(people))asset(p.portrait,'assets','person '+name);
  for(const [key,loc] of Object.entries(locations)){
    if(loc.actor)ref(people,loc.actor,'location '+key);
    asset(loc.bg,'assets','location '+key);
    asset(loc.phoneBg,'assets','location '+key);
  }
  for(const [key,prop] of Object.entries(presentation.props??{}))asset(prop.src,'assets','prop '+key);
  for(const [key,variants] of Object.entries(presentation.portraitOverrides??{})){
    ref(people,key,'portrait overrides');
    for(const path of Object.values(variants))asset(path,'assets','portrait '+key);
  }
  for(const [key,f] of Object.entries(files)){
    if(f.prop)ref(presentation.props,f.prop,'evidence '+key);
  }
  for(const [key,beats] of Object.entries(scenes)){
    add(Array.isArray(beats)&&beats.length>0,'scene '+key,'missing beats');
    for(const beat of beats){
      ref(people,beat.who,'scene '+key);
      if(typeof beat.prop==='string')ref(presentation.props,beat.prop,'scene '+key+' prop');
    }
  }
  for(const [location,topics] of Object.entries(rules.topics)){
    ref(locations,location,'topic location');
    for(const [key,[,next,file]] of Object.entries(topics)){
      scene(next,'topic '+key);
      if(file)ref(files,file,'topic '+key);
    }
  }
  for(const [key,value] of Object.entries(rules.grants)){
    scene(key,'grant');
    for(const proof of Array.isArray(value)?value:[value])ref(files,proof,'grant '+key);
  }
  for(const e of rules.deduction.requiresEvidence??[])ref(files,e,'required deduction evidence');
  scene(rules.deduction.readyScene,'deduction ready');
  const qids=Object.create(null);
  for(const q of rules.interviews){
    add(!own(qids,q.id),'interview '+q.id,'duplicate ID');
    qids[q.id]=q;
  }
  if(rules.tutorial)add(!own(qids,rules.tutorial.id),'practice','duplicate ID');
  for(const q of [...rules.interviews,...(rules.tutorial?[rules.tutorial]:[])]){
    const where='interview '+q.id;
    add(typeof q.id==='string'&&q.id.length>0,where,'missing ID');
    ref(people,q.actor,where+' actor');
    if(q.location)ref(locations,q.location,where+' location');
    else add(Object.values(locations).some(l=>l.actor===q.actor),where,'actor has no location');
    for(const e of [...(q.any??[]),...(q.unlock?.evidence??[]),...(q.onSuccess?.grantEvidence??[])])ref(files,e,where+' evidence');
    for(const dep of q.unlock?.questions??[]){
      ref(qids,dep,where+' prerequisite');
      add(dep!==q.id,where,'self prerequisite');
    }
    if(q.required)add(q.required===true&&!!(q.scene||q.scenario),where,'required interview has no playable entry');
    if(q.scenario){
      const adapter=q.battleType?episode.battleAdapters?.[q.battleType]:
        (episode.battleAdapters?.[episode.defaultBattleType]??episode.battleAdapter);
      add(typeof adapter?.mount==='function',where,'missing battle adapter');
      ref(battles?.scenarios,q.scenario,where+' battle');
      if(battles?.scenarios[q.scenario])add(battles.scenarios[q.scenario].actor===q.actor,where,'battle actor mismatch');
    }else add(!!q.scene,where,'missing scene or battle');
    scene(q.scene,where);scene(q.entryScene,where);scene(q.onSuccess?.nextScene,where);
  }
  for(const q of questions){
    const where='deduction '+q.prompt;
    const ids=q.choices.map(row=>row.id);
    add(new Set(ids).size===ids.length,where,'duplicate choices');
    add(ids.includes(q.answer),where,'unknown correct answer');
    add(q.evidence.length===2&&new Set(q.evidence).size===2,where,'expected two different proofs');
    for(const e of q.evidence)ref(files,e,where+' evidence');
  }
  for(const [key,actor] of Object.entries(battles?.characters??{})){
    ref(people,key,'battle actor');
    asset(actor.portrait,'assets','battle actor '+key);
    asset(actor.background,'assets','battle actor '+key);
    for(const path of Object.values(actor.expressions??{}))asset(path,'psychology-battle','battle actor '+key);
  }
  return errors;
};
if(typeof module!=='undefined')module.exports=validateEpisode;
