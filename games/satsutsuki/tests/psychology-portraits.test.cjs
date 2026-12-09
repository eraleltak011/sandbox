'use strict';
require('../episodes/01-prize/register-node.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const E=require('../psychology-battle/state');
test('all hearing partners have one original neutral portrait and two distinct WebP cues',()=>{
  const game=path.join(__dirname,'../psychology-battle');
  const assets=path.join(__dirname,'../assets');
  for(const [id,character] of Object.entries(E.characters)){
    const images=[path.join(assets,character.portrait),...['hostile','friendly'].map(stance=>path.join(game,'art','psy-'+id+'-'+stance+'.webp'))].map(file=>fs.readFileSync(file));
    for(const [k,b] of images.entries()){
      assert.equal(b.toString('ascii',0,4),'RIFF',id+':'+k);
      assert.equal(b.toString('ascii',8,12),'WEBP',id+':'+k);
      if(k)assert.ok(b.length<250000,id+' exceeds portrait size budget');
    }
    for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)assert.ok(!images[i].equals(images[j]),id+' shared state art');
  }
});
