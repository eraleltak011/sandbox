'use strict';
const createEpisodeInvestigation=(story,rules,novel)=>{
  const option=(id,label,note='',done=false,disabled=false)=>({id,label,note,done,disabled});
  function actions(st,menu){
    if(st.scene||st.puzzle||st.done)return [];
    if(menu==='opening')return rules.openingChoices?.(st,option)??[];
    if(menu==='move')return rules.travelOptions?.(st,option,story.locations)??Object.keys(story.locations).filter(id=>id!==st.location&&
      (rules.canTravel?.(st,id)??true)).map(id=>option('travel:'+id,story.locations[id].label,st.visited.includes(id)?'訪問済み':'新しい場所'));
    const type=menu==='interview'?'ask':menu;
    if(!['inspect','talk'].includes(type))return [];
    const topics=rules.topics[st.location]??{};
    return Object.entries(topics)
      .filter(([id])=>id.startsWith(type+':')&&(rules.topicVisible?.(st,id)??true))
      .map(([id,[label,,file]])=>{
        const known=file&&st.files.includes(file);
        return option(id,label,known?'確認済み':'',st.history.includes(id)||!!known);
      });
  }
  function reduce(st,id){
    const {begin,at,add}=novel.api(st);
    if(id.startsWith('travel:')){
      const location=id.slice(7);
      return at(rules.travelScene?.(st,location,!st.visited.includes(location))??null,location);
    }
    const opening=rules.selectOpening?.(st,id,{begin,at,add});
    if(opening)return opening;
    const def=rules.topics[st.location]?.[id];
    if(!def)return st;
    const scene=rules.selectTopicScene?.(st,id)??def[1];
    return begin(scene,{history:add(st.history,id)});
  }
  return {actions,reduce,option};
};
if(typeof module!=='undefined')module.exports=createEpisodeInvestigation;
