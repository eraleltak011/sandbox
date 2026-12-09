'use strict';
// Authors set prop to a key to change the image, or null to clear it. Absence
// preserves the nearest preceding explicit value in this scene.
function episodePropAt(catalog,lines,index){
  for(let i=Math.min(index,lines.length-1);i>=0;i--){
    if(Object.hasOwn(lines[i],'prop'))return Object.hasOwn(catalog,lines[i].prop)?lines[i].prop:null;
  }
  return null;
}
if(typeof module!=='undefined')module.exports={episodePropAt};
