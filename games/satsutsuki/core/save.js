'use strict';
const createEpisodeSave=(story,rules,novel,deduction)=>{
  const {add}=novel;
  const rev=rules.scriptRevision;
  const fileIDs=Object.keys(story.files),locIDs=Object.keys(story.locations);
  const allowedHistory=rules.validHistory??Object.values(rules.topics).flatMap(Object.keys);
  const limit=(xs,allowed)=>Array.isArray(xs)?[...new Set(xs.filter(k=>allowed.includes(k)))]:[];
  const fresh=()=>({scriptRevision:rev,scene:null,line:0,location:rules.initial.location,
    flags:[],files:[],history:[],visited:[rules.initial.location],puzzle:null,puzzleDraft:null,
    done:false,opening:false,ticket:null,offerPractice:false,backlog:[],...rules.initial});
  function restoreLine(raw,scene){
    if(!scene||scene!==raw.scene||!Object.hasOwn(story.scenes,scene)||!Number.isSafeInteger(raw.line))return 0;
    const sameLines=raw.scriptRevision===rev||rules.sameLines?.(raw,scene)===true;
    if(!sameLines)return 0;
    const line=rules.saveCompat?.restoreLine?.(raw,scene)??raw.line;
    return Number.isSafeInteger(line)?Math.min(Math.max(line,0),story.scenes[scene].length-1):0;
  }
  function clean(raw){
    const location=raw.location, flags=limit(raw.flags,rules.knownFlags??[]),files=limit(raw.files,fileIDs);
    const candidate=rules.restoreScene?.(raw,flags)??raw.scene;
    const scene=Object.hasOwn(story.scenes,candidate)?candidate:null;
    const puzzleOK=raw.done!==true&&(rules.deduction.requiresEvidence??fileIDs).every(id=>files.includes(id));
    const puzzle=!scene&&puzzleOK?deduction.clean(raw.puzzle,files):null;
    const puzzleDraft=!puzzle&&puzzleOK?deduction.clean(raw.puzzleDraft,files):null;
    const backlog=Array.isArray(raw.backlog)?raw.backlog.slice(-600)
      .filter(b=>b&&Object.hasOwn(story.people,b.who)&&typeof b.text==='string'&&b.text.trim())
      .map(({who,text})=>({who,text:text.slice(0,1000)})):[];
    return {scriptRevision:rev,scene,line:0,location,
      flags,files,history:limit(raw.history,allowedHistory),visited:add(limit(raw.visited,locIDs),location),
      puzzle,puzzleDraft,backlog,done:raw.done===true,opening:rules.restoreOpening?.(flags)??raw.opening===true,
      ticket:rules.restoreTicket?.(raw.ticket)??null,offerPractice:false};
  }
  return {fresh,clean,restoreLine};
};
if(typeof module!=='undefined')module.exports=createEpisodeSave;
