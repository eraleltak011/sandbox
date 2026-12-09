'use strict';
// Only exact three-person scenes use the inset. Keep the encounter partner on the
// right and derive the left/inset pair from the script, including after a reload.
function prizeCastLayout(lines, line, locationActor, people){
  const members=[...new Set(lines.map(beat=>beat.who))]
    .filter(id=>id==='shima'||id==='niina'||people[id]?.portrait);
  if(members.length!==3||!members.includes('shima'))return null;
  const guests=members.filter(id=>id!=='shima'&&id!=='niina');
  const anchor=guests.includes(locationActor)?locationActor:guests[0];
  const alternate=members.find(id=>id!=='shima'&&id!==anchor);
  const viewed=lines.slice(0,line+1);
  // An unexpected visitor shouldn't appear in the inset before their entrance.
  if(!guests.every(id=>viewed.some(beat=>beat.who===id)))return null;
  let left='shima';
  for(const {who} of viewed){
    if(who==='shima'||who===alternate)left=who;
  }
  return {left,right:anchor,inset:left==='shima'?alternate:'shima'};
}
if(typeof module!=='undefined')module.exports=prizeCastLayout;
