const test=require('node:test');
const assert=require('node:assert/strict');
const layout=require('../prize/cast-layout.js');
const {scenes,people}=require('../prize/story.js');
const forScene=(scene,line,actor)=>layout(scenes[scene],line,actor,people);

test('guest stays on the right while Shima and Niina swap on their turns',()=>{
  assert.deepEqual(forScene('arriveStock',4,'wataru'),{left:'shima',right:'wataru',inset:'niina'});
  assert.deepEqual(forScene('arriveStock',5,'wataru'),{left:'shima',right:'wataru',inset:'niina'});
  assert.deepEqual(forScene('arriveStock',6,'wataru'),{left:'niina',right:'wataru',inset:'shima'});
  assert.deepEqual(forScene('wataruTalk',4,'wataru'),{left:'niina',right:'wataru',inset:'shima'});
});

test('no inset for two or four voices, or before the guest has entered',()=>{
  assert.equal(forScene('arriveArcade',1,'suzu'),null);
  assert.equal(forScene('officeIntro',0,'niina'),null);
  assert.equal(forScene('solveSuzu',8,'wataru'),null);
  assert.equal(forScene('solveOpen',5,'wataru'),null);
  assert.deepEqual(forScene('solveOpen',6,'wataru'),{left:'gen',right:'wataru',inset:'shima'});
});

test('narration and guest replies keep the last pair; a later line swaps back',()=>{
  assert.deepEqual(forScene('suzuTalk',4,'suzu'),{left:'niina',right:'suzu',inset:'shima'});
  assert.deepEqual(forScene('wataruBoast',6,'wataru'),{left:'shima',right:'wataru',inset:'niina'});
});
