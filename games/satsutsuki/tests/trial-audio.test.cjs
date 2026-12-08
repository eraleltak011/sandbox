const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const path=require('node:path'),fs=require('node:fs');
const root=path.join(__dirname,'..');
const load=name=>fs.readFileSync(path.join(root,name),'utf8');
function player(){
 const ctx=vm.createContext({});
 vm.runInContext(load('trial/audio.js'),ctx);
 const make=vm.runInContext('makeTrialAudioPlayer',ctx), media=[], state=[];
 const p=make(src=>{
   const a={src,currentTime:.6,paused:false,handlers:{},
     play(){return Promise.resolve()},
     pause(){this.paused=true},
     addEventListener(n,f){this.handlers[n]=f}};
   media.push(a);return a;
 },f=>state.push(f));
 return {p,media,state};
}
test('street cue cannot preview reel B; comparison is opt-in and replaces the active clip',()=>{
 const {p,media,state}=player();
 assert.equal(p.toggle('street'),false);
 p.setCue('street');
 assert.equal(p.toggle('reel'),false);
 assert.equal(media.length,0);
 assert.equal(p.toggle('street'),true);
 assert.match(media[0].src,/street-recording\.wav$/);
 p.setCue('comparison');
 assert(media[0].paused);
 p.toggle('reel');p.toggle('street');
 assert(media[1].paused);
 const active=state.at(-1);
 media[1].handlers.ended(); // late events from replaced playback cannot clear the current clip
 assert.equal(state.at(-1),active);
 assert.equal(active.active,'street');
 p.toggle('street');
 assert(media[2].paused);
 assert.equal(state.at(-1).active,null);
 p.toggle('reel');
 p.setCue(null);
 assert(media[3].paused);
 assert.equal(p.toggle('reel'),false);
});
test('both audio files are nonempty PCM with different waveforms',()=>{
 const a=loadBinary('reel-b'), b=loadBinary('street-recording');
 function loadBinary(name){return fs.readFileSync(path.join(root,'assets/audio/trial',name+'.wav'))}
 assert.notDeepEqual(a,b);
 for(const wav of [a,b]){
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',8,12),'WAVE');
  assert.equal(wav.readUInt16LE(22),1);
  assert.equal(wav.readUInt32LE(24),22050);
  assert(wav.length>100000);
 }
});
