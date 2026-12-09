'use strict';
const prizeIntegratedState=typeof module==='undefined'?createEpisodeChapter(prizeEpisode):
  require('../core/chapter')(require('../episodes/01-prize/episode'));
if(typeof module!=='undefined')module.exports=prizeIntegratedState;
