// The opening and Mio's original dialogue are kept in script.js.
// The continuation, evidence, deduction and ending below are provisional references
// to the existing main case. Replace this file when the official script is ready.
const L=line('ren'), K=line('koga');
const result=(type,lines,files=[])=>({type,lines,files});
const provisionalScene=(...args)=>({...scene(...args),provisional:true});
const episodeScenes={
  ...trialScenes,
  hypothesis,
  followup:{...followup,next:'ren'},
  ren:provisionalScene('二階の放送室','radio','ren',[
    I('二階の放送室へ上がった。放送卓の灯りがひとつだけ点いている。'),
    I('放送卓には「触る前に蓮を呼ぶこと」の付箋。その下に小さく「蓮も説明書を読むこと」。'),
    L('下のはマスターの字。修理するたびに一枚ずつ増える。'),
    N('愛されてますね。',{expression:'beaming'}),
    L('信用されてない機能もある。主に録音。'),
    L('九時十五分は電器屋。放送なら予約しとけば俺抜きでも始まるよ。'),
    S('何が流れたか、ここで確かめられる？',{expression:'serious'}),
  ],'cards'),
  koga:provisionalScene('向かいの花屋','florist','koga',[
    I('放送室を出て、夜灯の向かいの花屋へ渡った。'),
    I('志乃がガーベラを一本包んで、またほどいた。'),
    K('病室に花を持っていけるか、先に聞かなきゃね。あの人、何でも空いたコップに挿すけど。'),
    N('夜灯のお冷や、たまに一個足りないの、そのせいか。',{expression:'surprised'}),
    K('九時十五分なら、ここで一人。スピーカーの音は聞こえたわ。あの録音、まだあったのね。'),
    S('志乃さん、あれを前にも聞いたことが？',{expression:'serious'}),
  ],'cards'),
  resolution:provisionalScene('青い缶','cafe','koga',[
    N('手帳の一行目、埋まりました。九時十五分に鳴ったのは、放送のスピーカー。',{expression:'idea'}),
    S('じゃあ、店で何が起きたかは別に確かめよう。',{expression:'serious'}),
    S('志乃さんが話してくれた順番で確かめます。缶を引いた、そのあとでマスターが倒れた。',{expression:'serious'}),
    K('放送の前でした。妹の声が商店街じゅうに流れるのが嫌で、テープの缶を取り返しに行ったの。'),
    K('私が缶を引いたら、蓋を持ってたあの人が後ろによろけて。怖くなって、自分の店に戻った。'),
    I('志乃は電話を借りて、病院に自分の名前を伝えた。「起きたら、私から話します」と、今度は最後まで言った。'),
  ],'epilogue'),
  epilogue:provisionalScene('翌朝','cafe','niina',[
    I('病院から電話。意識が戻ったマスターが、コーヒー代を払いたいなら退院まで待てと言っている。'),
    S('ツケのことは覚えてるんだ。',{expression:'confused'}),
    N('先生、一杯分でまた会えますね。',{expression:'beaming'}),
    S('うん。今度はちゃんと、顔を見て払おう。'),
  ],'end'),
};

const investigationData={
  mio:{
    label:'澪のところへ', prompt:'澪にどう聞く？',
    // Keep the approved dialogue and each original clue verbatim.
    outcomes:{
      floor:result('partial',mioCardDialogue.floor,['clasp']),
      sound:result('effective',mioCardDialogue.sound,['cough']),
      tea:result('partial',mioCardDialogue.tea,['call']),
      spoon:result('effective',mioCardDialogue.spoon,['schedule']),
      acting:result('partial',mioCardDialogue.acting,['sight']),
      confess:result('partial',mioCardDialogue.confess,['key']),
    },
    review:{sound:'澪に咳の音を聞く',spoon:'放送係の控えを探す'},
  },
  ren:{
    label:'放送室へ', prompt:'放送室で何を調べる？',
    outcomes:{
      floor:result('miss',[
        I('床に片膝をついた。放送卓の下は、電源コードが束ねてあるだけだった。'),
        L('そこ、コード踏むと全部落ちるよ。'),
        S('……まず、足を置いていい場所を聞くべきだった。',{expression:'panic'}),
        N('先生、椅子あります。座ったままでも聞けますよ。',{expression:'beaming'}),
      ]),
      sound:result('effective',[
        I('咳を二つ、短くまねると、蓮がテープを二本並べた。'),
        L('金属音の最後、半拍だけ無音になる。両方とも。'),
        S('ほんとだ。咳まで同じ。通りで聞いたのはこのテープか。',{expression:'serious'}),
      ],['splice']),
      tea:result('backfire',[
        I('二つ目のカップを置く前に、蓮がテープを抱えて一歩下がった。'),
        L('そこだけはやめて。こぼれたら、このテープ二度と聞けない。'),
        S('ごめん。卓から離す。',{expression:'serious'}),
        N('私、向こうの台に置いてきますね。',{expression:'worried'}),
      ]),
      spoon:result('effective',[
        I('卓の陰にある紙の時刻を、スプーンに映して指さした。'),
        L('それ、横から引けば取れるよ。リールＢ、自動再生。控え、持ってって。'),
        N('先生、今度は数字、裏返ってないです。',{expression:'idea'}),
      ],['timer']),
      acting:result('miss',[
        S('放送係がここから立ったとして……。'),
        L('待って。予約なら、この椅子に誰もいなくていい。'),
        S('そうか。人の動きを再現する前に、機械を見よう。',{expression:'serious'}),
      ]),
      confess:result('partial',[
        I('借りたコーヒー代を返さないまま来た話をすると、蓮も財布を開いた。'),
        L('ヒューズ代。領収書持ってこい、そしたら初仕事として払うって。'),
        S('お祝いだったのか。',{expression:'confused'}),
        L('だった、にすんなよ。まだ渡せるだろ。'),
      ],['debt']),
    },
    review:{spoon:'予約再生の記録を確認する',sound:'原盤と街頭録音を聞き比べる'},
  },
  koga:{
    label:'花屋へ', prompt:'志乃にどう聞く？',
    outcomes:{
      floor:result('partial',[
        I('落ちた包み紙を拾うと、志乃の手首の金具が光った。'),
        K('妹の花ばさみ。よく窓越しにこれを振って、向かいからコーヒー頼んでた。'),
        N('ガラス越しでもわかる目印ですね。',{expression:'idea'}),
      ],['pin']),
      sound:result('partial',[
        I('缶の音を確かめると、志乃が古いリールのラベルを出した。'),
        K('去年の試し録り。妹が咳をして、そのあと空の缶の蓋を落として。'),
        S('「Ｂ・咳入り、使用不可」。失敗までちゃんとメモしてたんだ。',{expression:'serious'}),
      ],['tape']),
      tea:result('effective',[
        I('志乃はカップを受け取った。包み紙を押さえていた手が離れた。'),
        K('十五分にはここにいた。でも、その前は夜灯にいたの。マスターと二人で。'),
        K('青い缶を取り返そうとして、私が引いた。あの人、その勢いで倒れた。'),
        S('その前と、そのあと。分けて書きます。確認してもらえますか。',{expression:'serious'}),
      ],['admission']),
      spoon:result('miss',[
        I('スプーンに作業台の端が映った。包み紙と、使いかけの紐。'),
        K('そっちは、ただの包み紙よ。'),
        S('……手元から先に見せてもらえばよかったんですね。',{expression:'confused'}),
        N('志乃さん、花を包み終わるまで待ちましょうか。',{expression:'worried'}),
      ]),
      acting:result('backfire',[
        I('缶を引く動きを始めたところで、志乃が包み紙を置いた。'),
        K('私がどうしたかを聞きたいなら、私に聞いて。そこで勝手にやらないで。'),
        S('すみません。やめます。話せるところから聞かせてください。',{expression:'serious'}),
      ]),
      confess:result('effective',[
        I('先に自分の話を切り上げると、志乃は包み紙から目を上げた。'),
        K('頭を打った音は、小さかった。あのとき隣にいたからわかったの。'),
        S('そのとき、何をしていました？',{expression:'serious'}),
        K('缶を引っ張ってた。マスターは蓋を持ったまま倒れた。私です。'),
      ],['admission']),
    },
    review:{confess:'缶を見たときの話を聞く'},
  },
};

// Progress rules live next to the routes so the scenario can change their order.
const investigationRoutes=[
  {from:['ren'],to:'koga',requiresAttempts:['ren'],untilAttempt:'koga',label:'花屋へ行く'},
  ...Object.keys(investigationData).map(to=>({
    from:Object.keys(investigationData).filter(site=>site!==to),to,requiresAttempts:['koga'],
    label:`${investigationData[to].label}（再調査）`,
  })),
];
const finalDeduction={
  availableAfter:['koga'],
  questions:[
    {id:'sound',prompt:'街頭で聞いた金属音は？',choices:[['live','その場の事故がマイクに入った'],['broadcast','録音が放送で流れた']],answer:'broadcast',proofs:['timer','splice'],
     retry:'放送室で、実際に再生されたものが分かる資料を確認しよう。'},
    {id:'person',prompt:'缶を引いたのは？',choices:[['mio','水瀬 澪'],['ren','久世 蓮'],['koga','古賀 志乃']],answer:'koga',proofs:['admission'],
     retry:'缶を引いたときの行動を裏づける話を、もう一度確かめよう。'},
  ],
  scene:'resolution',
  endTitle:'一杯分のつづき',
};
