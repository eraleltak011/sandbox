'use strict';
// Reuse the production DOM (not its scripts or first-episode definition).
(async()=>{
  const response=await fetch('../../prize/index.html');
  if(!response.ok)throw Error('Cannot load chapter shell');
  const template=new DOMParser().parseFromString(await response.text(),'text/html');
  for(const id of ['main','#prop-dialog','#psychology-dialog']){
    document.body.append(document.importNode(template.querySelector(id),true));
  }
  async function load(src){
    const js=document.createElement('script');js.src=src;
    await new Promise((yes,no)=>{js.onload=yes;js.onerror=()=>no(Error('Cannot load '+src));document.body.append(js);});
  }
  for(const file of ['../../shared/cast-art.js','../../shared/detectives.js','../../core/reader-effects.js',
    '../../psychology-battle/psych-data.js','battles.js','../../psychology-battle/state.js','../../psychology-battle/dialogue.js',
    '../../psychology-battle/battle.js','../../psychology-battle/chapter-adapter.js',
    ...['cast-layout','props','novel','investigation','deduction','save','case-life','intel','chapter','ui'].map(x=>'../../core/'+x+'.js'),'episode.js']){
    await load(file);
  }
  document.querySelector('#fixture-status').remove();
  mountEpisodeUI(createEpisodeChapter(fixtureEpisode));
})().catch(error=>{document.querySelector('#fixture-status').textContent=String(error);throw error;});
