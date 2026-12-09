'use strict';
const prizeStory=(()=>{
  const {people,locations}=typeof module==='undefined'?prizeCharacters:require('./characters');
  const opening=typeof module==='undefined'?prizeOpening:require('./opening');
  const {files,scenes:investigation}=typeof module==='undefined'?prizeCaseStory:require('./case-story');
  const ending=typeof module==='undefined'?prizeEnding:require('./ending');
  const {cards,scenes:legacy,reactions,practice}=typeof module==='undefined'?prizeLegacyCards:require('./legacy-card-story');
  const questions=typeof module==='undefined'?prizeDeduction:require('./deduction');
  // A fixed traversal order also lets the pre-refactor story export compare byte-for-byte.
  const order=[
    'coldOpen','officeIntro','ticketLeft','ticketRight','ticketGoPlan','ticketGoKnown','planNeedTicket',
    'planAgainNeedTicket','plan','planAgain','cardsBrief','cardsAgain','cardsPrompt','officeKettle',
    'officeDesk','officeTalk','officeTalkAgain','officeCase','practiceSoothe','practiceJoke','practiceBoast',
    'incident','arriveStock','arriveArcade','plazaPrizeList','plazaTag','plazaChip','genTalk',
    'genAsk','genAskAfter','stockGloves','stockCrate','stockCrateAfter','stockRecord','wataruTalk',
    'wataruAsk','wataruAskRecord','wataruAskAfter','arcadeTube','suzuTalk','suzuWitness','suzuWitnessAfter',
    'suzuPromise','suzuPromiseAfterWataru','genSoothe','genJoke','genCry','genBoast','wataruSoothe',
    'wataruJoke','wataruCry','wataruBoast','suzuSoothe','suzuJoke','suzuCry','suzuBoast',
    'deduceReady','solveOpen','solveSuzu','solveShima','solveSuzuRecall','solveClose','solveGenPayoff',
    'solveWinnerResolved','solveWataruPayoff','endingClose','endingSuzu','genShop','wataruShift','suzuRibbons',
    'wataruCarry','solveWataruCarryPayoff','solveWataruRecall',
  ];
  const compiled={...opening,...investigation,...ending,...legacy};
  const scenes=Object.fromEntries([...order.filter(id=>Object.hasOwn(compiled,id)),...Object.keys(compiled).filter(id=>!order.includes(id))].map(id=>[id,compiled[id]]));
  return {people,locations,cards,scenes,files,questions,reactions,practice};
})();
if(typeof module!=='undefined')module.exports=prizeStory;
