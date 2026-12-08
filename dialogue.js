const voiceNames = {narrator:'私', record:'受付メモ', message:'家族のグループチャット'};
const say = voice => text => ({voice,text});
const n = say('narrator'), record = say('record'), chat = say('message');
const me = say('shima'), ito = say('niina'), hina = say('mio'), gaku = say('ren'), haru = say('koga');
function dialogueLines(page) { return page.slice(1); }
