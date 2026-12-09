'use strict';
// Route dialogue by interview first, actor second for legacy callers. Different
// interviews with the same person can supply different dialogue and revisions.
const psychDialogue=(()=>{
  const data=typeof module==='undefined'?psychData:require('./psych-data');
  const get=(actor,id)=>data.dialogueFor(id,actor);
  const first=()=>Object.values(data.episodes)[0]?.dialogue;
  return {
    get revision(){return first()?.revision??1},
    get stats(){return first()?.stats},
    revisionFor:(id,actor)=>get(actor,id)?.revision??1,
    variant:(actor,card,ctx)=>get(actor,ctx?.sceneId)?.variant?.(actor,card,ctx),
    reaction:(actor,card,ctx)=>get(actor,ctx?.sceneId)?.reaction?.(actor,card,ctx)??[],
    question:(actor,ctx)=>get(actor,ctx?.sceneId)?.question?.(actor,ctx)??[],
    intro:(actor,id,ctx)=>get(actor,id)?.intro?.(actor,id,ctx)??[],
    idle:(actor,state,ctx)=>get(actor,ctx?.sceneId)?.idle?.(actor,state,ctx),
    ending:(actor,result,ctx)=>get(actor,ctx?.sceneId)?.ending?.(actor,result,ctx)??[],
    guidance:(actor,step,ctx)=>get(actor,ctx?.sceneId)?.guidance?.(actor,step,ctx)??'',
    truth:(actor,id)=>get(actor,id)?.truth?.(actor,id)??[],
    archive:(actor,card)=>get(actor)?.archive?.(actor,card)??[],
  };
})();
if(typeof module!=='undefined')module.exports=psychDialogue;
