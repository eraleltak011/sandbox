'use strict';
const portraitExpressions = {
  shima:['neutral','exasperated','confused','smug','panic','serious'],
  niina:['neutral','beaming','pout','surprised','idea','worried'],
};

function portraitAssetPath(actor,expression){
  const poses=Object.hasOwn(portraitExpressions,actor)?portraitExpressions[actor]:null;
  const file=poses?`${actor}/${poses.includes(expression)?expression:'neutral'}`:actor;
  return `cast/${file}.webp`;
}

function portraitPath(actor,expression,base=''){
  return `${base}assets/${portraitAssetPath(actor,expression)}`;
}

function preloadPortraits(base='') {
  for(const [actor,poses] of Object.entries(portraitExpressions)) {
    for(const pose of poses) {
      const image=new Image();
      image.src=portraitPath(actor,pose,base);
    }
  }
}
