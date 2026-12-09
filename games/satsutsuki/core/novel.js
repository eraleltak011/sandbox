'use strict';
const episodeNovel=(()=>{
  const add=(list,item)=>list.includes(item)?list:[...list,item];
  const begin=(st,scene,patch={})=>({...st,...patch,scene,line:0});
  const api=st=>({add,begin:(scene,patch)=>begin(st,scene,patch),
    at:(scene,location)=>begin(st,scene,{location,visited:add(st.visited,location)})});
  return {add,begin,api};
})();
if(typeof module!=='undefined')module.exports=episodeNovel;
