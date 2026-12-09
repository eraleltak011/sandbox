'use strict';

// Narrative seams between the first case and the shared interview battle.
// The battle receives line data only. Clue and completion handling stays in prize.
const prizePsychStory=(()=>{
  const beat=who=>(text,extra={})=>({who,text,...extra});
  const i=beat('thought'),s=beat('shima'),n=beat('niina'),g=beat('gen'),w=beat('wataru'),z=beat('suzu');
  const hint=(...terms)=>({marks:{investigation:terms}});
  const clue=(...terms)=>({marks:{clue:terms}});
  const attention=(focus,...terms)=>({focus,...hint(...terms)});
  const suzuReply='大丈夫。箱のことは私から航さんに聞くよ。すずちゃんが話してくれたことを、わざわざ言うつもりはないから。';
  const suzuReplyAfter='大丈夫。箱のことは、もう一度私から航さんに確かめるよ。すずちゃんが話してくれたことを、わざわざ言うつもりはないから。';
  const promiseWords='僕が会長に話す。一人のせいにはさせない';
  const promiseNote=()=>i('「一人のせいにはさせない」か。航さんは、何を会長に話すつもりだったんだろう。',{focus:'promise',evidence:'promise',...clue('一人のせいにはさせない')});
  const carriage=()=>i('黄色い箱を運んだのは航さん。中身は会長が来てから、本人に確かめよう。',attention('carriage','運んだのは航さん','会長が来てから'));
  const scenes={
    // These three IDs are standard first-case routes, reused by the story model
    // to unlock or reopen the existing optional “try the cards” offer.
    cardsBrief:[
      s('なあニイナ。さっきからポケットが重いんだ。まさかまた札を入れたのか。'),
      n('入れたというより、出てきたんですよ。先生が誰かの話を聞きたいときに。'),
      s('聞き方まで勝手に出てくるのは困るんだが。'),
      n('札はきっかけです。相手の気分がほぐれても、信用してくれたとは限らない。どこで踏み込むかは、先生が決めるんですよ。',{pose:'idea'}),
      n('出かける前に、私で試してみます？　ここで使った札や質問の機会は、本番とは別です。'),
    ],
    cardsAgain:[
      n('また練習します？　さっき何をしていても、新しい手札で始められますよ。',{pose:'beaming'}),
      s('練習台の機嫌も、元に戻るのか。'),
      n('それは、先生の聞き方次第です。'),
    ],
    cardsPrompt:[
      n('私が留守番中に何をしていたか。練習なら、その話にしましょう。'),
      s('最初から、何か隠してる顔だな。'),
    ],
    psychTutorialOffer:[
      n('事務所で何をしていたのか、聞き出してみてください！',{pose:'beaming'}),
    ],
    psychTutorialExit:[
      s('……練習と知っていても、聞き方一つで違うものだな。'),
      n('次は人間相手ですね、先生。まずは福引に間に合えば、ですけど！',{pose:'beaming'}),
    ],
    psychTutorialMiss:[
      n('練習は何度でもできますよ。本番の札にも影響しませんから。'),
      s('ああ。福引の前に時間があったら、また頼む。'),
    ],
    psychGenSituation:[
      i('源吉さんは当選者に椅子を勧め、私のところへ戻ってきた。'),
      s('一等が出る前に、今日は誰か景品を確認しましたか？'),
      g('朝から列が階段まで伸びててな。いつもは品を一つずつ確かめるんだが、今日は先に受付を開けて、景品一覧だけ手元に持ってきた。そこに出とる品は揃っとるもんだと……。',hint('景品一覧だけ')),
      i('源吉さんが朝に見たのは景品一覧。実物は確かめていない。ケトルがいつからなかったかは、まだ分からない。',attention('morning','景品一覧','実物は確かめていない')),
      s('ほかに台を見ていた人は？'),
      g('係は玉を受け取るのと列を誘導するので手いっぱいだった。客から何か声があったわけでもない。誰か見とったか、俺にも分からんよ。'),
    ],
    psychWataruWork:[
      i('足元を見た。棚の前には、まだ畳んでいない台が残っている。'),
      s('今日、会場ではどんな仕事を任されてたんだ？'),
      w('看板出して、台を並べて、あとは呼ばれたところに。列が伸びたら広場、道具を取りに行くときはこっちです。',{personNote:'wataruWork'}),
      s('展示台のそばにずっといたわけじゃないのか。'),
      w('はい。僕も持ち場が一か所だとよかったんですけど。……次にやるなら、呼ぶ人を一人に決めてほしいですね。'),
    ],
    psychGenEntry:[
      i('展示台のそばへ寄ると、源吉さんが列から外れてきた。'),
      s('その留め具、前の福引でも使ったものですか？'),
      g('ああ、去年も使った。先は切れとるから触るなよ。',hint('去年も使った','先は切れとる')),
      i('留め具は去年も使っていたもの。先が切れているが、いつ切れたのかはまだ分からない。',attention('fixture','去年も使っていた','先が切れている')),
      g('古い金物なら、うちでも見慣れとる。だが今日は、道具だけの話じゃ済まんか。'),
    ],
    psychGenExit:[
      i('源吉さんは列へ戻った。次の客に声をかける背中を、私は呼び止めなかった。'),
    ],
    psychGenMiss:[
      i('誰の指示だったかは、まだ聞けなかった。今分かっていることと、確かめていないことを分けておこう。'),
    ],
    psychSuzuEntry:[
      i('すずが見たことは手帳に書いてある。今度は、箱が運ばれるより前のことだ。'),
      s('航さん、箱を運ぶ前に何か言ってた？'),
      z('……航さんが自分で言うって約束したことだから。'),
    ],
    psychSuzuExit:[
      promiseNote(),
    ],
    psychSuzuExitAfterWataru:[
      promiseNote(),
    ],
    psychSuzuFallback:[
      i('すずの返事を待ったが、紙の筒を抱えたまま、口を開かなかった。話させるのはやめよう。'),
      i('そのとき、備品を返しに来た航がベンチの前を通りかかった。私はすずに聞こえないくらいの声で呼び止めた。'),
      s('一つだけ確認したい。会長へは君から話す、という約束を誰かとしたかい？'),
      w('しました。何かが落ちたすぐあとに、すずさんに。僕が会長に話す。一人のせいにはさせない、と。',clue(promiseWords)),
      s('ありがとう。約束した事実だけ、先に控えさせてくれ。何を話すかは、会長と君がそろってからでいい。'),
      promiseNote(),
    ],
    psychWataruEntry:[
      i('黄色い箱の方を見ると、航もそちらへ目をやった。',{prop:'crate'}),
      s('福引会場からここに運んできたのは、あの黄色い箱かな？'),
      w('はい。返却用の黄色い箱を一つ。そこの奥の棚まで、僕が運びました。',hint('返却用の黄色い箱','僕が運びました')),
      s('中に何が入っていたかも聞いていいか？'),
      w('……その話は、会長がいるときでもいいですか。僕から話しておかないといけないことがあるんです。',{prop:null,...hint('会長がいるとき')}),
      carriage(),
    ],
    psychWataruEntryRecord:[
      i('備品の受け取り記録を開いた。',{prop:'record'}),
      s('帳面に君の名前があった。黄色い箱を奥の棚まで運んだのは君だね。'),
      w('運んだのは僕です。帳面も自分で書いたので、間違いないです。中身のことは……会長が来てからでいいですか？　僕も立ち会いますから。',{prop:null,...hint('運んだのは僕です','会長が来てから')}),
      carriage(),
    ],
    psychWataruExit:[
      i('航が自分の言葉で説明できるよう、箱のふたは開けずに棚を離れた。'),
    ],
    psychWataruMiss:[
      s('ここまででいい。箱を確認するなら、君にも会長にも声をかけるよ。'),
      w('……お願いします。'),
    ],
    // Unlike the old branch, this is an independent manual help action and
    // never talks as if a card or a battle victory has already offered to help.
    wataruCarry:[
      s('その折り畳み台、よければ一緒に運ぼう。どっちを持てばいい？'),
      w('助かります！　じゃあ反対の端をお願いします。あ、まだ上げないでください。僕が合図するので、せーので。'),
      i('二人で台を持ち上げ、扉にぶつからないように向きを変えた。意外とすんなり運べた。'),
      w('はい、そこです。ゆっくり下ろして……。ありがとうございます。一人だと、ここの角でいつも引っかかるんですよ。'),
      s('それなら遠慮せずに人を呼べばいいのに。これくらいなら、私も別に構わないよ。'),
      w('……すみません。助かりました。'),
      i('航は少し笑って、軍手を外した。'),
    ],
  };
  const entries={genSetup:'psychGenEntry',suzuPromise:'psychSuzuEntry',wataruCrate:'psychWataruEntry',tutorial:'psychTutorialOffer',niina:'psychTutorialOffer'};
  function entry(questionId,{recordKnown=false}={}){
    return questionId==='wataruCrate'&&recordKnown?'psychWataruEntryRecord':entries[questionId]??null;
  }
  function exit(questionId,{outcome,wataruHeard=false}={}){
    const success=outcome==='success';
    switch(questionId){
      case 'genSetup':return success?'psychGenExit':'psychGenMiss';
      case 'suzuPromise':return success?(wataruHeard?'psychSuzuExitAfterWataru':'psychSuzuExit'):'psychSuzuFallback';
      case 'wataruCrate':return success?'psychWataruExit':'psychWataruMiss';
      case 'niina':case 'tutorial':return success?'psychTutorialExit':'psychTutorialMiss';
      default:return null;
    }
  }
  // Keep the battle's no-reveal rule and the shared truths. Only trim repeated
  // stage-setting and attach the episode's presentation cues to actual testimony.
  function dialogue(base,{wataruHeard=false}={}){
    return {...base,
      intro(actor,sceneId){
        if(actor==='gen')return [s('その判断をした人について、もう少し聞かせてください。'),g('誰が何を決めたか、そこまで聞くつもりか。')];
        if(actor==='suzu')return [s('言いたいことからでいいよ。私の言い方が嫌だったら、止めてもいい。'),z('……うん。')];
        if(actor==='wataru')return [i('箱の中身はここでは聞かない。気になるのは、航が「僕から」と言うたびに、抱え直すように持ち手を握ることだった。')];
        return base.intro(actor,sceneId);
      },
      question(actor,event){
        const beats=base.question(actor,event);
        if(event?.success!==true)return beats;
        return beats.map(beat=>{
          if(actor==='suzu'&&beat.who==='shima'&&beat.text.includes('わざわざ言うつもりはない'))return {...beat,text:wataruHeard?suzuReplyAfter:suzuReply};
          if(actor==='suzu'&&beat.who==='suzu'&&beat.text.includes(promiseWords))return {...beat,...clue('僕が会長に話す','一人のせいにはさせない')};
          if(actor==='gen'&&beat.who==='gen'&&beat.text.includes('古い留め具でいいと言ったのは俺だ'))return {...beat,...hint('古い留め具でいいと言ったのは俺だ')};
          if(actor==='wataru'&&beat.who==='wataru'&&beat.text.includes('説明は、ちゃんと僕から'))return {...beat,...hint('説明は、ちゃんと僕から')};
          return beat;
        });
      },
    };
  }
  return {scenes,entry,exit,dialogue};
})();
if(typeof module!=='undefined')module.exports=prizePsychStory;
