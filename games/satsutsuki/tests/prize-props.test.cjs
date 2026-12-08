const test=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {prizeProps,propAt}=require('../prize/props');
test('prop cues are authored per beat, carry within a scene, and clear explicitly',()=>{
  const scene=[{text:'start'},{prop:'ticketFolded'},{text:'same visual'},{prop:'soap'},{prop:null},{text:'still hidden'}];
  a.deepEqual(scene.map((_,i)=>propAt(scene,i)),[null,'ticketFolded','ticketFolded','soap',null,null]);
  a.equal(propAt([{text:'fresh scene'}],0),null);
  a.equal(propAt([{prop:'constructor'}],0),null);
});
test('all prop images resolve to real local assets separate from the evidence ledger',()=>{
  for(const prop of Object.values(prizeProps)){
    a.ok(prop.title&&prop.description);
    a.ok(fs.statSync(path.join(__dirname,'../assets',prop.src)).size>0);
  }
  a.match(prizeProps.record.description,/黄の配達箱.*中原 航.*奥の道具棚/);
  a.equal(Object.hasOwn(prizeProps,'witness'),false);
});
