'use strict';
// Node entry (the browser registers this same dataset via ordered scripts).
const data=require('../../psychology-battle/psych-data');
if(!data.episodes['01-prize'])require('./battles')(data,require('./battle-dialogue'));
module.exports=data;
