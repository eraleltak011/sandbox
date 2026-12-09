'use strict';
const prizeAuthors=(()=>{
  const beat=who=>(text, extra={})=>({who,text,...extra});
  const i=beat('thought'), s=beat('shima'), n=beat('niina'), g=beat('gen'), w=beat('wataru'), z=beat('suzu');
  return {i,s,n,g,w,z};
})();
if(typeof module!=='undefined')module.exports=prizeAuthors;
