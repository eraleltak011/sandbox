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
test('all authored prop cues resolve and the identifiable damaged kettle is a distinct reveal',()=>{
  const {scenes}=require('../prize/story');
  for(const lines of Object.values(scenes))for(const beat of lines){
    if(beat.prop!=null)a.ok(Object.hasOwn(prizeProps,beat.prop),'unknown prop key '+beat.prop);
  }
  for(const [name,lines] of Object.entries(scenes))if(!name.startsWith('solve')&&!name.startsWith('ending')){
    a.ok(lines.every(beat=>beat.prop!=='kettleDamaged'));
  }
  a.ok(scenes.solveOpen.some(beat=>beat.prop==='kettleDamaged'));
  a.notEqual(prizeProps.kettle.src,prizeProps.kettleDamaged.src);
  a.ok(scenes.ticketRight.some(beat=>beat.prop==='tempura'));
  a.match(prizeProps.prizeList.description,/一等.*五等/);
});
test('equipment storage and rest bench are dedicated first-episode backgrounds',()=>{
  const {locations,scenes}=require('../prize/story');
  for(const [loc,filename] of [['stock','stock.webp'],['arcade','arcade.webp']]){
    a.equal(locations[loc].bg,'bg/prize/'+filename);
    a.ok(fs.statSync(path.join(__dirname,'../assets',locations[loc].bg)).size>0);
  }
  const end=scenes.endingClose;
  const tea=end.findIndex(x=>x.text.includes('お茶を淹れる'));
  a.ok(tea>=0);
  a.equal(propAt(end,tea),null);
});

test('only the matching soap is shown, and the small bell gesture precedes the winning bell',()=>{
  const {scenes}=require('../prize/story');
  const plain= scenes.endingClose.findIndex(b=>b.text.includes('いちごじゃない'));
  a.ok(plain>=0);
  a.equal(propAt(scenes.endingClose,plain),'soapPlain');
  const strawberry=scenes.endingSuzu.findIndex(b=>b.text.includes('いちごの方'));
  a.ok(strawberry>=0);
  a.equal(propAt(scenes.endingSuzu,strawberry),'soap');
  const incident=scenes.incident.map(b=>b.text);
  const reach=incident.findIndex(t=>t.includes('鐘に手を伸ばした'));
  a.ok(reach>=0);a.match(incident[reach+1],/鐘はいい/);
  a.ok(incident.findIndex(t=>t.includes('大きな鐘の音'))>reach+1);
});
