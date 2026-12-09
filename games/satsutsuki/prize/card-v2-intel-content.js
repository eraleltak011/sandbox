'use strict';
const prizeV2IntelContent=(()=>{
  const notes={
    morning:{title:'今朝の確認',text:'源吉さんが朝に見たのは景品一覧。実物は確かめていない。ケトルがいつからなかったかは、まだ分からない。',recover:{question:'genSituation'}},
    fixture:{title:'展示台の留め具',text:'この留め具は去年も使っていたものか。先が切れているが、いつ切れたのかはまだ分からない。',recover:{question:'genSetup'}},
    box:{title:'黄色い箱のふた',text:'ふたには白い紙が挟まっている。読めたのは「等」の一文字だけだ。中身を確かめるなら、預かった人に断ってからだな。',recover:{file:'crate'}},
    carriage:{title:'箱を運んだ人',text:'黄色い箱を運んだのは航さん。中身は会長が来てから、本人に確かめよう。',recover:{question:'wataruCrate'}},
    witness:{title:'すずが見た範囲',text:'すずが見たのは、航さんが黄色い箱を棚の方へ運ぶところまで。箱の中は見ていない。',recover:{file:'witness'}},
    promise:{title:'会長に話すという約束',text:'「一人のせいにはさせない」か。航さんは、何を会長に話すつもりだったんだろう。',recover:{file:'promise'}},
  };
  const people={
    genExperience:{actor:'gen',text:'福引の係を四十年続けている。最近は手伝ってくれる人が増えたという。',recover:{history:'talk:gen',scene:'genTalk'}},
    genHandcloth:{actor:'gen',text:'志摩が泣き真似をしたとき、叱りながらも手拭いを差し出した。',recover:{question:'genSituation',card:'cry'}},
    wataruWork:{actor:'wataru',text:'看板や台を準備したあとは、呼ばれるたびに広場と備品置き場を行き来していた。',recover:{question:'wataruWork'}},
    suzuSleeve:{actor:'suzu',text:'飾りつけを手伝ったことを母に見せようと、袖についた紙の切れ端を残している。',recover:{history:'talk:suzu',scene:'suzuTalk'}},
  };
  // Each entry is pinned to an authored beat. Do not infer that other identical
  // words are clues, or change beat positions used by deployed saves.
  const edits={
    incident:{
      22:{hint:['台には何も載っていなかった']},
      27:{hint:['昨日はあそこに出してた']},
      30:{hint:['設営は中原航に任せた']},
    },
    plazaTag:{0:{clue:['留め具は先が折れていた','「一」']}},
    plazaChip:{0:{clue:['赤い琺瑯の欠片','裏側は黒っぽい']}},
    stockRecord:{0:{clue:['黄の配達箱','中原 航','奥の道具棚']}},
    stockCrate:{0:{clue:['黄色い箱のふた','「等」の字']},2:{focus:'box',text:notes.box.text,clue:['「等」の一文字']}},
    stockCrateAfter:{0:{clue:['黄色い箱のふた','「等」の字']},2:{focus:'box',text:notes.box.text,clue:['「等」の一文字']}},
    v2Intro_genSituation:{
      0:{text:'源吉さんは当選者の様子を気にしながら、こちらに顔を向けた。'},
    },
    v2Truth_genSituation:{
      1:{hint:['景品一覧だけ']},
      2:{who:'thought',text:notes.morning.text,focus:'morning',hint:['景品一覧','実物は確かめていない']},
    },
    v2Intro_genSetup:{
      0:{text:'展示台のそばへ寄ると、源吉さんが列から外れてきた。',who:'thought'},
      1:{text:'台のことか。そっちへ回ってくれ。'},
    },
    genAsk:{
      0:{text:'その留め具、前の福引でも使ったものですか？'},
      1:{text:'ああ、去年も使った。一日くらい持つと思ったんだが……。',hint:['去年も使った']},
      2:{text:notes.fixture.text,focus:'fixture',hint:['去年も使っていた','先が切れている']},
      4:{hint:['古いのでいいと言ったのは俺']},
    },
    v2React_genSituation_cry:{2:{personNote:'genHandcloth'}},
    genTalk:{2:{personNote:'genExperience'}},
    v2Intro_wataruWork:{
      0:{text:'道具棚の前で、航さんが通り道を空けてくれた。'},
    },
    v2Truth_wataruWork:{1:{personNote:'wataruWork'}},
    v2Intro_wataruCrate:{
      0:{text:'黄色い箱に目を向けると、航さんも同じ方を見た。'},
      1:{text:'そこ、足元に気をつけてください。いま手を空けますから。'},
    },
    wataruAsk:{
      1:{hint:['黄色い箱','僕が運びました']},
      4:{hint:['会長がいるとき']},
      5:{who:'thought',text:notes.carriage.text,focus:'carriage',hint:['運んだのは航さん','会長が来てから']},
    },
    wataruAskRecord:{
      1:{hint:['運んだのは僕です','会長が来てから']},
      2:{who:'thought',text:notes.carriage.text,focus:'carriage',hint:['運んだのは航さん','会長が来てから']},
    },
    v2Intro_suzuWitness:{
      1:{text:'福引のことで、すずちゃんに少し聞いてもいいかな。'},
    },
    suzuTalk:{6:{personNote:'suzuSleeve'}},
    suzuWitness:{
      1:{clue:['航さん','黄色い箱','棚の方']},
      3:{clue:['ふたが閉まってた']},
      4:{text:notes.witness.text,focus:'witness',clue:['黄色い箱','箱の中は見ていない']},
    },
    suzuPromise:{
      3:{clue:['何か落ちて']},
      4:{clue:['僕が会長に話す','一人のせいにはさせない']},
      5:{text:notes.promise.text+'すずが私の顔を見たので、手帳を閉じた。',focus:'promise',clue:['一人のせいにはさせない']},
    },
  };
  edits.suzuPromiseAfterWataru=edits.suzuPromise;
  function annotate(scenes){
    return Object.fromEntries(Object.entries(scenes).map(([scene,beats])=>[scene,beats.map((beat,index)=>{
      const edit=edits[scene]?.[index];
      if(!edit)return beat;
      const {hint,clue,focus,personNote,who,text}=edit;
      const copy={...beat};
      if(who)copy.who=who;
      if(text)copy.text=text;
      if(hint||clue){
        copy.marks={...beat.marks};
        if(hint)copy.marks.investigation=[...hint];
        if(clue)copy.marks.clue=[...clue];
      }
      if(focus)copy.focus=focus;
      if(personNote)copy.personNote=personNote;
      return copy;
    })]));
  }
  return {annotate,notes,people};
})();
if(typeof module!=='undefined')module.exports=prizeV2IntelContent;
