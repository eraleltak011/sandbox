'use strict';
const explorationStory=(()=>{
  const beat=(who,text,pose='neutral',marks)=>({who,text,pose,marks});
  const s=(...a)=>beat('shima',...a), n=(...a)=>beat('niina',...a), m=(...a)=>beat('mio',...a), i=(...a)=>beat('thought',...a), r=(...a)=>beat('radio',...a);
  const people={shima:'志摩',niina:'ニイナ',mio:'水瀬 澪',thought:'志摩の心の声',radio:'店先の放送'};
  const cards={
    joke:['ボケる','わざと的を外す。相手が乗ってくれるとは限らない。'],
    soothe:['あやす','答えを急かさず、相手のペースに合わせる。'],
    cry:['泣き真似','先にこっちが弱みを見せる。演技だとバレても知らない。'],
    apologize:['謝る','言いにくいことを、まず自分から言う。'],
    boast:['自慢する','得意顔で切り出す。相手が話題を奪い返すかもしれない。'],
  };
  const places={desk:'机の前',arcade:'福引会場',counter:'カウンター',window:'窓ぎわ'};
  const locations={
    office:{
      label:'志摩探偵事務所',bg:'bg/trial/office.webp',phoneBg:'bg/trial/office-phone.webp',actor:'niina',positions:['desk'],defaultPlace:'desk',
      routes:[{to:'street',requires:'planKnown'},{to:'cafe',requires:'caseOpened'}],
      inspect:[{id:'inspect:desk',label:'机の上',place:'desk',scene:'officeDesk'},{id:'inspect:tickets',label:'福引券の入った封筒',place:'desk',scene:'officeTickets'}],
      talk:[
        {id:'talk:cards',label:'札ってなんだっけ',scene:'cardBrief',repeatScene:'cardReminder'},
        {id:'talk:plan',label:'今日の予定について',scene:'officePlan',repeatScene:'officePlanAgain'},
        {id:'talk:office',label:'事務所の看板のこと',scene:'officeTalk'},
      ],
      interview:null,
    },
    street:{
      label:'商店街',bg:'bg/street.webp',actor:'niina',positions:['arcade'],defaultPlace:'arcade',unlockedBy:'planKnown',
      routes:[{to:'office'},{to:'cafe',requires:'caseOpened'}],
      inspect:[{id:'inspect:booth',label:'福引台',place:'arcade',scene:'streetBooth'},{id:'inspect:lantern',label:'赤いひさしの看板',place:'arcade',scene:'streetSign'}],
      talk:[{id:'talk:street',label:'福引の景品のこと',scene:'streetTalk'}],
      events:[{id:'caseOpened',scene:'streetArrival'}],
    },
    cafe:{
      label:'喫茶・夜灯',bg:'bg/cafe.webp',phoneBg:'bg/trial/cafe-phone.webp',actor:'mio',positions:['counter','window'],defaultPlace:'counter',unlockedBy:'caseOpened',
      routes:[{to:'street'},{to:'office'}],
      inspect:[{id:'inspect:cup',label:'カウンターのカップ',place:'counter',scene:'cup',flag:'sawCup',file:'cup'},
        {id:'inspect:sign',label:'ガラス戸の張り紙',place:'window',scene:'sign',flag:'sawSign',file:'sign'},
        {id:'inspect:clasp',label:'椅子の足元',note:'澪が教えてくれた昔の席。床も見られそうだ。',place:'window',requires:'leftSeat',scene:'clasp',flag:'foundClasp',file:'clasp'}],
      talk:[{id:'talk:memory',label:'昔よく座った席のこと',place:'counter',scene:'talk',repeatScene:'talkAfter'}],
      interview:'mio',events:[{id:'metMio',scene:'cafeArrival'}],
    },
  };
  const files={
    cup:{title:'片づけられていないカップ',body:'カウンターにコーヒーが二杯。片方は手つかず。誰のものかは分からない。'},
    sign:{title:'閉店のお知らせ',body:'ガラス戸の張り紙。四十年営業した喫茶「夜灯」は今日で閉店する。'},
    clasp:{title:'半月形の金具',body:'窓ぎわの椅子を引いたとき、床から見つけた小さな銀色の留め具。持ち主は不明。',art:'crescent-clasp'},
    call:{title:'通報履歴',body:'澪の携帯には21:22に電話した履歴がある。店主が倒れた時刻を示すものではない。'},
    cough:{title:'澪が覚えていた音',body:'澪は昨夜も今夜も、短い咳を二度、そのあと硬い音を一度聞いた。'},
    guest:{title:'もう一人の客？',body:'澪は閉店放送の前に、椅子を引く音を奥で聞いた。人の姿は見ていない。'},
    tag:{title:'金具についての澪の話',body:'澪はマスターが古い音響機材の留め具を探していたという。見つけた金具がそれかは不明。'},
  };
  const novelSource=typeof module==='undefined'?trialScenes:require('../trial/script');
  const asBeat=(beat)=>({...beat,who:beat.voice,pose:beat.pose||beat.expression||'neutral'});
  const meetScene=novelSource.mio.lines;
  // Unlock exploration after the welcome, before Shima starts a formal interview.
  const interviewStart=meetScene.findIndex(beat=>beat.voice==='shima'&&beat.text.startsWith('さっき電話してたの'));
  const novelScenes={
    novelOffice:novelSource.office.lines.map(asBeat),
    novelLeft:novelSource.ticketLeft.lines.map(asBeat),
    novelRight:novelSource.ticketRight.lines.map(asBeat),
    novelStreet:novelSource.street.lines.map(asBeat),
    novelMio:meetScene.slice(0,interviewStart<0?meetScene.length:interviewStart).map(asBeat),
  };
  const scenes={
    ...novelScenes,
    coldOpen:[
      i('依頼が来ない日は、新聞を一部買う。隅まで読めば、夕方までは仕事中の顔でいられる。'),
      i('その日も、一面だけ残していた。'),
    ],
    officeIntro:[
      i('廊下から拍手が聞こえた。ドアを開けると、「福引　最後尾」の紙をニイナが貼っていた。'),
      s('……うちの前に、何の列？','confused'),
      n('福引は下の商店街です。屋根が雨漏りしたので、並ぶところだけ。お礼に福引券を二枚もらいました！','beaming'),
      s('断る間もなく貸し出されてるな。……さっきから胸ポケットが熱いのは何だ。','exasperated'),
      n('私の呪い。事件を聞くと、先生なら普段やらないことが札で出ます。一回、私に切ってみません？','idea',{guide:['私に切ってみません？']}),
    ],
    cardBrief:[
      s('札ってなんだっけ。胸ポケットで勝手に熱くなるやつ。'),
      n('私の呪いです。事件のことを聞くと、先生なら普段はしない振る舞いが札に出ます。','idea'),
      n('切った一枚だけなくなります。切らなかった札は次の人まで取っておけますよ。練習なら、本番の札は使いません。','beaming'),
      s('それなら、一回くらい切ってみてもいいか。'),
    ],
    cardReminder:[
      s('もう一回、札を試してもいいか？'),
      n('もちろん。練習用を出しますね。本番の札はポケットのまま。','beaming'),
    ],
    officePlan:[
      s('今日の予定、福引のあとは？'),
      n('まず商店街へ。抽選台は階段を下りてすぐです。先生が鍵を閉めたら、いつでも出られます。','idea',{guide:['商店街']}),
    ],
    officePlanAgain:[
      n('商店街なら、階段を下りてすぐです。行きたくなったら声かけてください。'),
    ],
    officePlanAfter:[
      n('商店街にも夜灯にも戻れます。出るなら、鍵は私が閉めますね。'),
    ],
    practiceSoothe:[
      s('よしよし。ひとりでお願いできたんだね。えらいぞ。はい、こっちのお膝。','panic'),
      n('先生。ここ三百年ほど「お膝」って呼ばれたことがないんですが。','pout'),
      i('返事をする前に、私の手が机の飴を一つ、彼女の前へ滑らせた。'),
      n('……いちごならもらいます。子ども扱いは、飴一個分だけですからね。','beaming'),
    ],
    practiceJoke:[
      s('事務所の廊下を貸した件ですが。床板と正式に話し合いました。夕方までならいいそうです。','smug'),
      n('あ、そっか。じゃあ帰りに階段にもお礼言っときます。','idea'),
      s('私が変なことを言ったとき、律儀につき合わなくていいぞ。','confused'),
    ],
    practiceBoast:[
      s('元刑事を甘く見るな。福引券二枚、見ただけでどっちが当たりか分かる。','smug'),
      n('じゃ、分かった方ください。先生にはもう片方でいいですよね？','beaming'),
      i('私は二枚を裏返した。目印になる折り目も、さっき自分で伸ばしてしまった。'),
    ],
    officeDesk:[
      i('新聞が一部、開いたまま。時計の下に置いた名刺には「志摩探偵事務所」とある。'),
      s('依頼を待っていたんだ。新聞のクロスワードは、待ってる間にたまたま全部埋まった。','smug'),
    ],
    officeTickets:[
      i('商店会の名前が入った封筒に、福引券が二枚。片方の角だけ折れている。'),
      n('お尻のポケットに入れてた方です。大事な目印みたいに見ますね、先生。','idea'),
    ],
    officeTalk:[
      n('表の看板、「助手・ニイナ」も入れません？ お隣に、事務所の人か聞かれたんです。'),
      s('助手でいいのか。神様って書かなくて。','confused'),
      n('看板は助手で。神様は、先生が困ったときだけ思い出してくれればいいです。','beaming'),
    ],
    streetArrival:[
      n('五等です。先生のは四角い石けん。私はいちご。交換しませんよ。','beaming'),
      i('福引台の向こう、赤いひさしに「喫茶　夜灯」。ガラス戸には「本日最終日」の紙があった。'),
      s('刑事だった頃、よく新聞を読んだ店だ。最後に一杯飲んだ分、まだ払ってない。'),
      n('じゃあ、今なら間に合いますね。……あ、放送。'),
      r('お帰りの方、傘をお忘れなく。本日の……'),
      i('短い咳が二度。硬い音がして、放送が止まった。腕時計は二十一時十五分を指していた。','neutral',{clue:['二十一時十五分']}),
      i('ほどなく店の戸が開いた。携帯を握った女性が、救急車を呼んでいる。財布を持ったまま、私は軒下へ向かった。'),
    ],
    streetBooth:[i('「五等　石けん」。抽選台の下に、いちごの小さな箱だけがきれいに残っている。')],
    streetSign:[i('赤いひさしに「喫茶　夜灯」。その上のスピーカーは、入口ではなく通りの方を向いている。')],
    streetTalk:[n('お風呂の景品は当たりませんでしたけど、いちごの石けん、事務所の流しだと匂いすぎますかね。'),s('まあ、帰ってから考えよう。')],
    cafeArrival:[
      i('救急車が角を曲がると、店に残ったのは冷めかけたコーヒーの匂いだった。'),
      m('……志摩さん、ですよね。昔、奥の席で新聞を読んでた。'),
      s('澪ちゃんか。久しぶり。今日、マスターの手伝いに？','confused'),
      m('はい。あ、ニイナさんでしたよね。水瀬澪です。閉店の片づけ、頼まれてたんです。'),
      n('急いで聞いたりしません。先生、見て分かることは先に見ておきましょう。','worried'),
    ],
    intro:[
      i('救急車が角を曲がると、店に残ったのは冷めかけたコーヒーの匂いだった。'),
      m('志摩さん、ですよね。昔、奥の席で新聞を読んでた。'),
      s('澪ちゃんか。久しぶり。……六年分のコーヒー代、いま出したほうがいい？','confused'),
      m('一杯分ですよね。覚えてたんですか。'),
      n('先生。ふつうに話すだけなら札は出ません。店を見たり、おしゃべりしたりしていいですよ。','idea',{guide:['ふつうに話すだけなら札は出ません']}),
      s('じゃあ、事件のことを聞くときは？'),
      n('そのときだけ、私の呪いで手持ちの札が出ます。一枚切ったらその札だけなくなるので、後で使いたい札は取っておいてください。','beaming',{guide:['一枚切ったらその札だけなくなる']}),
      s('人にかけた呪いを、使い方から説明するな。','exasperated'),
    ],
    cup:[i('カウンターにはコーヒーが二杯。片方には口をつけた跡がない。'),s('私の分じゃないな。砂糖が入ってる。')],
    sign:[i('ガラス戸に「四十年間、ありがとうございました」。角が浮いた紙を澪が内側から押さえ直した。')],
    clasp:[i('窓ぎわに寄せてある椅子を少し引くと、足元に半月形の金具が落ちていた。','neutral',{clue:['半月形の金具']}),s('これ、椅子の部品じゃないな。あとで澪ちゃんに聞いてみよう。','serious')],
    talk:[s('奥の椅子、まだあるんだ。座るたびに鳴るやつ。'),m('鳴るのが志摩さんの席です。マスター、直さなかったんですよ。窓ぎわに寄せておいたので、あとで見てください。'),s('何で？'),m('音で、いつもの人が来たって分かるから。'),s('……困るな。次来たときは、ちゃんと払うつもりだったんだ。','confused'),n('じゃあ、会えたときに言いましょ。これ、先生に持っててほしい札です。','beaming')],
    talkAfter:[m('あの椅子、脚の下に新聞が挟んであるんです。気づいてました？'),s('六年前に私が挟んだんだよ。……まだあったのか。','confused')],
    plain:[s('分かるところだけでいい。通報した時間は覚えてる？','serious'),m('履歴なら。……二十一時二十二分です。','neutral',{clue:['二十一時二十二分']}),s('ありがとう。倒れた時間は、これとは分けて書いておく。','serious')],
    plainWarm:[m('さっきのティッシュ、残りも置いときますね。……聞きたいの、電話したときのことですか？'),s('うん。分かるのは通報の時刻だけでいい。','serious'),m('二十一時二十二分。履歴、ここです。','neutral',{clue:['二十一時二十二分']}),s('ありがとう。倒れた時間とは分けて書いておく。','serious')],
    jokeCold:[s('閉店まで六年かけてツケを払いに来ました。志摩です。','smug'),m('……今、その話ですか？'),s('今じゃない。すまない。','panic'),i('沈黙が一杯分、カウンターに置かれた。')],
    jokeWarm:[s('念のため、奥の椅子にも事情を聞いておこう。……現場にずっといたんだろ？','smug'),m('ギィ、って答えると思います。……あ、そうだ。店が静かになったあと、奥でその音がしたんです。'),s('誰が座ったかは見てない？','serious'),m('はい。音だけです。姿は、私のいたところからは。')],
    soothe:[s('答えにくいことは飛ばしていい。澪ちゃんが最後に覚えてる音からで。','serious'),m('音なら。咳が二回、そのあとガシャンって。昨日の練習のときも、同じ順番だったんです。','neutral',{clue:['昨日の練習のときも']}),s('そこだけ、まず書いておく。ありがとう。','serious')],
    cry:[s('うっ……こんなこと、聞く方だってつらいんです……。','panic'),m('あの、ティッシュ使います？'),s('……一枚だけ。'),n('二枚取ってあげてください。先生、恥ずかしくなるのはこれからなので。','idea'),m('ふふ。今の、マスターに見せたかったな。')],
    apologize:[s('ごめん。さっきまで、自分が何を聞きたいかばっかり考えてた。'),m('じゃあ、一分だけ片づけるの手伝ってください。話すのはそのあとで。'),i('カップを一つずつ下げた。会話がない一分は、思ったより長くなかった。')],
    boast:[s('昔はここの常連でね。マスターの動きなら、座ったままでも分かる。','smug'),m('じゃあ、コーヒーを冷ましてた理由も分かります？ 熱いと志摩さん、すぐ舌をやけどするからです。'),s('……次から冷ましてから来る。','confused'),n('どこを？','idea')],
    tag:[s('これを窓ぎわで拾った。見覚え、ある？','serious'),m('同じ形かは分かりませんけど、マスターが古い機械の留め具を探してました。引き出しまで全部開けて。'),s('じゃあ、見つけた場所と、マスターが探してた話は別々に書いておく。','serious')],
    epilogueTogether:[m('カップ、助かりました。次に会うときはマスターのところで。'),s('そのときは、コーヒー代の話からしないようにするよ。'),n('先生、今それ言ってます。','beaming')],
    epilogue:[m('店の鍵、閉める前に窓だけ見ていいですか。'),s('うん。私は手帳を整理してから出る。'),n('先生。使わなかった札、ポケットに入れときますね。','beaming')],
  };
  return {people,cards,places,locations,files,scenes};
})();
if(typeof module!=='undefined') module.exports=explorationStory;
