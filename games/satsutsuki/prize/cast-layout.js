'use strict';
// Legacy CommonJS test import for the first episode's cast configuration.
const layout=require('../core/cast-layout');
module.exports=(lines,line,locationActor,people)=>layout(lines,line,locationActor,people,{protagonist:'shima',companion:'niina'});
