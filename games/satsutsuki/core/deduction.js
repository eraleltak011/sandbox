'use strict';
const createEpisodeDeduction=(questions,finish)=>{
  const at=index=>({index,choice:null,selected:[],feedback:''});
  const exactTwo=panel=>panel.selected.length===2;
  function clean(saved,known){
    if(!saved||!Number.isInteger(saved.index)||!questions[saved.index])return null;
    const q=questions[saved.index];
    const selected=Array.isArray(saved.selected)?[...new Set(saved.selected.filter(k=>known.includes(k)))].slice(0,2):[];
    return {index:saved.index,choice:q.choices.some(x=>x.id===saved.choice)?saved.choice:null,
      selected,feedback:typeof saved.feedback==='string'?saved.feedback.slice(0,120):''};
  }
  function reduce(st,id){
    if(id==='deduce:start')return {...st,puzzle:st.puzzleDraft??at(0),puzzleDraft:null};
    const panel=st.puzzle,q=questions[panel.index];
    const update=x=>({...st,puzzle:{...panel,feedback:'',...x}});
    if(id==='deduce:exit')return {...st,puzzle:null,puzzleDraft:{...panel,feedback:''}};
    if(id.startsWith('deduce:choice:')){
      const choice=id.slice('deduce:choice:'.length);
      return q.choices.some(x=>x.id===choice)?update({choice}):st;
    }
    if(id.startsWith('deduce:file:')){
      const file=id.slice('deduce:file:'.length);
      if(!st.files.includes(file))return st;
      if(panel.selected.includes(file))return update({selected:panel.selected.filter(k=>k!==file)});
      if(exactTwo(panel))return update({feedback:'証拠は二つ。入れ替えるには選んだ証拠をもう一度押す。'});
      return update({selected:[...panel.selected,file]});
    }
    if(id==='deduce:submit'){
      if(!panel.choice||!exactTwo(panel))return update({feedback:'考えを一つ、根拠を二つ選ぼう。'});
      if(panel.choice!==q.answer||!q.evidence.every(k=>panel.selected.includes(k)))return update({feedback:'選んだ結論と二つの根拠がつながるか、もう一度見直そう。'});
      return panel.index+1<questions.length?{...st,puzzle:at(panel.index+1)}:finish(st);
    }
    return st;
  }
  return {clean,reduce};
};
if(typeof module!=='undefined')module.exports=createEpisodeDeduction;
