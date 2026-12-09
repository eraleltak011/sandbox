'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const v=require('../prize/card-v2-state');
const original=require('../prize/story');
const script=require('../prize/card-v2-script');
const content=require('../prize/card-v2-intel-content');
const {dialogueMarkRuns}=require('../reader-effects');
const legal=(s,key)=>v.actions(s,key).filter(a=>!a.disabled).map(a=>a.id);
const end=s=>{for(let n=0;s.scene&&n<150;n++)s=v.reduce(s,'advance');assert.equal(s.scene,null);return s};
const change=(s,id)=>{const x=v.reduce(s,id);assert.notEqual(x,s,id);return x;};
const doIt=(s,id)=>end(change(s,id));
const reload=s=>v.clean(JSON.parse(JSON.stringify(s)));
function originalPrepare(){
  let s=end(v.fresh());
  for(const id of ['ticket:left','talk:plan','travel:plaza','deck:toggle:joke','deck:toggle:cry','deck:toggle:soothe']){
    s=doIt(s,id);
  }
  return s;
}
const start=()=>doIt(originalPrepare(),'deck:start');
const kinds=(prev,next)=>v.intelEvents(prev,next).map(x=>x.kind);
const ask=(s,q,k)=>doIt(doIt(s,'ask:'+q),'play:'+k);
test('authored marks locate real phrases, visual cues are tied to known beats, and scene indexes stay stable',()=>{
  const old={...original.scenes,...script.scenes};
  assert.deepEqual(Object.keys(v.story.scenes),Object.keys(old));
  for(const [id,beats] of Object.entries(v.story.scenes)){
    assert.equal(beats.length,old[id].length,id);
    for(const beat of beats){
      for(const phrases of Object.values(beat.marks??{}))for(const p of phrases)assert(beat.text.includes(p),id+': '+p);
      assert.equal(dialogueMarkRuns(beat.text,beat.marks).map(x=>x.text).join(''),beat.text);
      if(beat.focus)assert(Object.hasOwn(content.notes,beat.focus),id);
      if(beat.personNote)for(const key of [beat.personNote].flat())assert(Object.hasOwn(content.people,key),id+': '+key);
    }
  }
  assert.strictEqual(v.story.files,original.files);
  assert.strictEqual(v.story.questions,original.questions);
});
test('starting investigation reveals real destinations and initial questions, not locked titles',()=>{
  const prev=originalPrepare(), after=doIt(prev,'deck:start');
  assert.deepEqual(kinds(prev,after),['questions','destinations']);
  const next=v.intel(after);
  assert.deepEqual(next.unread.destinations,['stock','arcade']);
  assert.deepEqual(next.questions.map(q=>q.id),['genSituation','wataruWork','suzuWitness']);
  assert(!JSON.stringify(v.intelEvents(prev,after)).includes('留め具'));
  const seen=v.readIntel(after,'destinations');
  assert.deepEqual(v.intel(reload(seen)).unread.destinations,[]);
  assert.deepEqual(seen.v2,after.v2);
  assert.deepEqual(legal(seen,'move'),legal(after,'move'));
});
test('file grant unlocks remote question exactly once; badges survive reload and acknowledgment never completes it',()=>{
  let st=doIt(start(),'travel:stock');
  let ready=change(st,'inspect:record');
  assert.deepEqual(v.intelEvents(st,ready),[]);
  const after=end(ready);
  assert.deepEqual(kinds(st,after),['files','questions']);
  const event=v.intelEvents(st,after).find(e=>e.kind==='questions');
  assert.match(event.lines[0],/中原航|中原 航/);
  assert.match(event.lines[0],/黄色い箱/);
  assert.deepEqual(v.intel(reload(after)).unread.files,['record']);
  const seen=v.readIntel(after,'questions',['wataruCrate']);
  assert(!v.intel(reload(seen)).unread.questions.includes('wataruCrate'));
  assert(legal(seen,'interview').includes('ask:wataruCrate'));
  assert.equal(seen.v2,after.v2);
  assert.deepEqual(kinds(seen,doIt(seen,'inspect:record')),[]);
  const elsewhere=doIt(seen,'travel:plaza');
  const tag=doIt(elsewhere,'inspect:tag');
  assert.deepEqual(kinds(elsewhere,tag),['files','questions']);
  assert(v.intel(tag).questions.find(x=>x.id==='genSetup').unread);
  assert.deepEqual(kinds(tag,doIt(tag,'inspect:chip')),['files']);
});
test('reflection and marked logs resume at exact beat; witness completes before promise unlock',()=>{
  let s=doIt(start(),'travel:arcade');
  s=doIt(s,'ask:suzuWitness');
  s=change(s,'play:joke');
  let found=false, result;
  while(s.scene){
    const beat=v.story.scenes[s.scene][s.line];
    if(beat.focus){
      const copy=reload(s);
      assert.equal(copy.scene,s.scene);assert.equal(copy.line,s.line);
      assert.deepEqual(v.intelEvents(s,copy),[]);
      assert(!v.intel(copy).notes.some(n=>n.id===beat.focus));
      found=true;s=copy;
    }
    const n=change(s,'advance');
    const events=v.intelEvents(s,n);
    if(events.some(e=>e.kind==='questions'))result=events;
    s=n;
  }
  assert(found);
  assert(result.some(e=>e.kind==='files'));
  assert.equal(v.intel(s).notes.length,1);
  assert(v.intel(s).unread.questions.includes('suzuPromise'));
  const reopened=reload(s);
  const source=reopened.backlog.find(b=>b.focus);
  assert.equal(source.location,'arcade');
  assert.equal(source.question,'suzuWitness');
  assert(reopened.backlog.some(b=>b.evidence?.includes('witness')));
  assert.equal(v.readIntel(reopened,'notes').investigation.notes.length,1);
});
test('legacy V2 resumes safely: known facts recover, optional knowledge does not leak, raw logs are unchanged',()=>{
  const before=start();
  let st=doIt(before,'travel:stock');
  st=doIt(st,'inspect:record');
  const old={...st,backlog:[{who:'shima',text:'前の版のセリフ。'}]};
  delete old.investigation;
  const loaded=v.clean(old);
  assert.deepEqual(loaded.backlog,old.backlog);
  assert.deepEqual(loaded.v2,old.v2);
  assert.deepEqual(loaded.files,old.files);
  assert.equal(v.intel(loaded).people.length,0);
  assert.deepEqual(v.intel(loaded).unread.files,[]);
  assert.deepEqual(v.intel(v.clean(old,['record','tag'])).unread.files,['record']);
  assert.deepEqual(v.intel(v.clean(loaded,['record'])).unread.files,[]);
  assert.deepEqual(v.intel(loaded).unread.questions,[]);
  assert(!v.intel(loaded).questions.some(x=>x.id==='suzuPromise'));
  assert.deepEqual(v.intelEvents(st,loaded),[]);
});
test('revival and new fact coalesce without mutating cards or adding evidence on review',()=>{
  let s=start();
  s=ask(s,'genSituation','joke');
  s=doIt(s,'travel:stock');s=ask(s,'wataruWork','soothe');
  s=doIt(s,'travel:arcade');s=doIt(s,'ask:suzuWitness');s=change(s,'play:cry');
  assert.equal(s.hand.length,0);
  let next;
  while(s.scene){
    next=change(s,'advance');
    if(next.v2.cycles){
      const signals=kinds(s,next);
      assert(signals.includes('files')&&signals.includes('questions')&&signals.includes('cards'));
      assert.equal(next.hand.length,3);
      break;
    }
    s=next;
  }
  assert(next.v2.cycles);
  const updated=v.readIntel(v.readIntel(next,'files'),'questions');
  assert.deepEqual(updated.files,next.files);assert.deepEqual(updated.v2,next.v2);
});
