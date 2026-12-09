'use strict';
const createPrizeIntel=({story,content,questions,questionOpen,questionDone})=>{
  const kinds=['files','questions','destinations','people','notes'];
  const list=(obj)=>Object.keys(obj);
  const empty=()=>({notes:[],people:[],ack:Object.fromEntries(kinds.map(k=>[k,[]]))});
  const own=(obj,k)=>Object.hasOwn(obj,k);
  const subset=(raw,allowed)=>Array.isArray(raw)?[...new Set(raw.filter(x=>allowed.includes(x)))]:[];
  const locFor=actor=>Object.keys(story.locations).find(k=>story.locations[k].actor===actor);
  const placePurpose={
    plaza:'広場の福引会場へ向かえる。',
    stock:'設営を任された航に会える。',
    arcade:'飾りつけを手伝ったすずに会える。',
  };
  const getBeat=(st)=>story.scenes[st.scene]?.[st.line];
  function known(st, rule){
    if(!rule)return false;
    if(rule.file)return st.files.includes(rule.file);
    if(rule.question)return questionDone(st,rule.question);
    if(rule.history)return st.history.includes(rule.history)&&st.scene!==rule.scene;
    return false;
  }
  function visible(st){
    const report=st.investigation??empty();
    const q=!st.opening?questions.filter(x=>questionOpen(st,x)).map(x=>({id:x.id,actor:x.actor,location:locFor(x.actor),label:x.label,done:questionDone(st,x.id)})):[];
    const where=!st.opening?['plaza','stock','arcade']:
      st.ticket&&st.flags.includes('plan')?['plaza']:[];
    const destinations=where.map(id=>({id,actor:story.locations[id].actor,label:story.locations[id].label,
      purpose:placePurpose[id]}));
    const entries=(registry,entries)=>entries.flatMap(id=>own(registry,id)?[{...registry[id],id}]:[]);
    const notes=entries(content.notes,report.notes);
    const people=entries(content.people,report.people);
    const ids={
      files:st.files,
      questions:q.filter(x=>!x.done).map(x=>x.id),
      destinations:destinations.filter(x=>!st.visited.includes(x.id)).map(x=>x.id),
      people:people.map(x=>x.id),
      notes:notes.map(x=>x.id),
    };
    const unread=Object.fromEntries(kinds.map(k=>[k,ids[k].filter(id=>!report.ack[k]?.includes(id))]));
    return {notes,people,questions:q.map(x=>({...x,unread:unread.questions.includes(x.id)})),
      destinations:destinations.map(x=>({...x,unread:unread.destinations.includes(x.id)})),unread};
  }
  function sanitizeBacklog(clean,raw){
    if(!Array.isArray(raw))return clean;
    const old=raw.slice(-600).filter(b=>b&&own(story.people,b.who)&&typeof b.text==='string'&&b.text.trim());
    return clean.map((entry,i)=>{
      const source=old[i];
      if(!source||source.who!==entry.who||source.text.slice(0,1000)!==entry.text||
        (!own(story.scenes,source.scene)&&source.scene!=='psychology')||!own(story.locations,source.location))return entry;
      const out={...entry,scene:source.scene,location:source.location};
      if(questions.some(x=>x.id===source.question))out.question=source.question;
      const marks={};
      for(const tone of ['clue','investigation','guide']){
        const phrases=Array.isArray(source.marks?.[tone])?source.marks[tone].filter(x=>typeof x==='string'&&x.length&&entry.text.includes(x)).slice(0,12):[];
        if(phrases.length)marks[tone]=phrases;
      }
      if(Object.keys(marks).length)out.marks=marks;
      if(own(content.notes,source.focus))out.focus=source.focus;
      const evidence=subset(source.evidence,list(story.files));
      if(evidence.length)out.evidence=evidence;
      return out;
    });
  }
  function clean(st,raw,legacyUnread){
    const existing=raw.investigation;
    const report=empty();
    for(const [kind,registry] of [['notes',content.notes],['people',content.people]]){
      const familiar=list(registry).filter(id=>known(st,registry[id].recover));
      // Preserve explicitly witnessed beats in new saves. Older saves only recover proven facts.
      report[kind]=existing?subset(existing[kind],list(registry)):familiar;
    }
    const allowed={files:list(story.files),questions:questions.map(x=>x.id),destinations:list(story.locations),
      people:list(content.people),notes:list(content.notes)};
    for(const k of kinds)report.ack[k]=subset(existing?.ack?.[k],allowed[k]);
    st={...st,investigation:report,backlog:sanitizeBacklog(st.backlog,raw.backlog)};
    if(!existing){
      // A migration must not notify about discoveries that happened in the earlier edition.
      report.ack=visible(st).unread;
      report.ack.files=report.ack.files.filter(id=>!subset(legacyUnread,st.files).includes(id));
    }
    return st;
  }
  function record(st,beat,{scene,location=st.location,question,evidence=[]}={}){
    if(!beat||!own(story.people,beat.who)||typeof beat.text!=='string'||!beat.text.trim())return st;
    const report=st.investigation??empty();
    const entry={who:beat.who,text:beat.text.slice(0,1000),scene,location};
    if(questions.some(x=>x.id===question))entry.question=question;
    if(beat.marks)entry.marks=beat.marks;
    if(own(content.notes,beat.focus))entry.focus=beat.focus;
    if(evidence.length)entry.evidence=evidence;
    const person=(Array.isArray(beat.personNote)?beat.personNote:[beat.personNote]).filter(id=>own(content.people,id));
    return {...st,backlog:[...st.backlog.slice(-599),entry],
      investigation:{...report,notes:entry.focus?[...new Set([...report.notes,entry.focus])]:report.notes,
        people:[...new Set([...report.people,...person])]}};
  }
  function advance(before,after,id,question){
    if(before===after||id!=='advance'||!before.scene)return after;
    return record({...after,backlog:before.backlog},getBeat(before),{scene:before.scene,
      location:before.location,question,evidence:after.files.filter(x=>!before.files.includes(x))});
  }
  function mark(st,kind,ids){
    if(!kinds.includes(kind))return st;
    const fresh=visible(st).unread[kind].filter(id=>!ids||ids.includes(id));
    if(!fresh.length)return st;
    const data=st.investigation;
    return {...st,investigation:{...data,ack:{...data.ack,[kind]:[...data.ack[kind],...fresh]}}};
  }
  function events(before,after){
    if(before===after)return [];
    const prev=visible(before), next=visible(after);
    const comparison=(key,seen=prev[key])=>next[key].filter(item=>!seen.some(x=>x.id===item.id));
    const result=[];
    const push=(kind,title,lines)=>{if(lines.length)result.push({kind,title,lines});};
    push('files','証拠を獲得 · 捜査手帳に記録',after.files.filter(x=>!before.files.includes(x)).map(id=>story.files[id].title));
    push('questions','新しい聞き込み',comparison('questions').filter(x=>!x.done).map(x=>story.people[x.actor].name+'：'+x.label+'（'+story.locations[x.location].label+'）'));
    push('destinations','新しい行き先',comparison('destinations').filter(x=>x.unread).map(x=>x.label+'：'+x.purpose));
    push('people','人物情報を更新',[...new Set(comparison('people').map(x=>story.people[x.actor].name))]);
    // 着眼点 is presented as its own beat and retained in the notebook; no redundant toast.
    return result;
  }
  return {empty,clean,advance,record,visible,mark,events};
};
if(typeof module!=='undefined')module.exports=createPrizeIntel;
