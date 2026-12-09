'use strict';
const psychDialogue=(()=>{
  const beat=who=>(text,pose)=>pose?{who,text,pose}:{who,text};
  const i=beat('thought'), s=beat('shima'), n=beat('niina'), g=beat('gen'), z=beat('suzu');
  const intros={
    niina:[
      n('本番の前にひとつ練習しましょう。わたしが事務所で何をしてたか、当ててください。','beaming'),
      s('聞きたいことは決まってるのに、聞き方は札のとおりか。……妙な呪いだ。','exasperated'),
      n('「心の近さ」は、上がるほど、もう少し話してもいいかな、って気分です。'),
      n('もう一つは「感情の熱」。熱が４を超えたら、話はおしまい。札を切ったら、まず相手の反応を見てください。','idea'),
    ],
    gen:[
      i('福引会場。源吉さんは、景品台の縁を指の腹で何度もこすっている。'),
      g('何だ。聞きたいことがあるなら、手短にしてくれ。'),
    ],
    suzu:[
      i('休憩ベンチ。すずは飾りつけで余った紙の筒を、膝にのせていた。'),
      z('……隣は空いてるよ。お話、すぐ終わる？'),
    ],
  };
  // The acted line is always the selected card. The reply can change when the
  // resulting heat is high; an overflow replaces it so it never sounds calm.
  const turns={
    niina:{
      listen:{
        action:[s('言いたくなったところからでいい。何をしてたんだ？')],
        reply:n('そこから聞いてくれるんですね。……じゃあ、少しだけ。','idea'),
        high:n('そこで待たれると、かえって言いたくなるじゃないですか。','surprised'),
      },
      wait:{
        action:[i('ニイナがしゃべり出すまで、急須のふたを見て待った。')],
        reply:n('先生もお茶にします？　話す前に、ちょっとひと息。'),
      },
      press:{
        action:[s('私が出ていったあとだな？　何を触ったか、順番に教えてくれ。','serious')],
        reply:n('そこまで聞くんですね。じゃあ、順番だけ。','surprised'),
        high:n('もう、先生。練習なのに目が本気です。','pout'),
      },
      soothe:{
        action:[s('はい、よーしよし。心配しないで、お茶でも飲もうね。','panic'),i('やめたい。')],
        reply:n('なでなくていいです。……お茶はもらいますけど。','pout'),
      },
      joke:{
        action:[s('犯人は急須だな。ずっと口をつぐんでる。'),i('口はある。何を言ってるんだ、私は。')],
        reply:n('椅子でも出しましょうか。急須さん、こちらへどうぞ。','beaming'),
      },
      boast:{
        action:[s('探偵はね、机の上が昨日と一ミリ違っても気づくんだ。','smug')],
        reply:n('じゃあ、先生。なくした消しゴムはどこです？','idea'),
        high:n('一ミリ？　先生が言ったんですからね。あとで試しましょう。','beaming'),
      },
    },
    gen:{
      listen:{
        action:[s('先に、源吉さんが見た分だけ聞かせてください。')],
        reply:g('俺が見た分だけ、か。なら、言えることはある。'),
        high:g('俺の話を聞くんだな。途中で口を挟むなよ。'),
      },
      wait:{
        action:[i('急かすのをやめた。通りの抽選器が一回、乾いた音を立てた。')],
        reply:g('……悪い。列がまた伸びたと思っただけだ。続けてくれ。'),
        high:g('少し待て。向こうが気になる。……よし、なんだっけな。'),
      },
      press:{
        action:[s('設営のとき、誰が最後に決めたんです。そこを聞かせてください。','serious')],
        reply:g('順番に聞いてくれ。口を割らせるみたいに言うな。'),
        high:g('声を張らんでも聞こえる。俺はここにおるだろうが。'),
      },
      soothe:{
        action:[s('よーしよし。怖くないですよ。ゆっくりでいいですからね。','panic'),i('会長の前で、私の手が勝手に上がった。')],
        reply:g('その手ぇ下ろせ。大声を出すのも馬鹿らしくなった。'),
        high:g('子供じゃあるまいし。……分かった、声は落とす。手ぇ下ろせ。'),
      },
      joke:{
        action:[s('この台、景品の代わりに私が乗りましょうか。'),i('なんで私が景品なんだ。')],
        reply:g('いらん。……いや、ちょっと待て。お前が乗ったら脚がもたん。'),
      },
      boast:{
        action:[s('元刑事の私なら、台ひとつ見れば担当者の癖まで分かりますよ。','smug')],
        reply:g('なら見てみろ。口ほどのもんか、こっちも聞いてやる。'),
        high:g('たいした自信だな。だったら、まず俺の話を最後まで聞け。'),
      },
    },
    suzu:{
      listen:{
        action:[s('すずちゃんの言い方でいいよ。おじさんが聞き間違えたら、直してくれる？')],
        reply:z('うん。だったらわたしから話す。'),
        high:z('ほんとに最後まで聞く？　途中で大人に聞き直さない？'),
      },
      wait:{
        action:[i('言葉が出てくるまで待った。すずは紙の筒の縁を、指でなぞっていた。')],
        reply:z('……黙っててくれるの、ちょっと楽。'),
        high:z('何か言わないとだめかと思った。……もうちょっとだけ待ってね。'),
      },
      press:{
        action:[s('誰と話した？　何を言われた？　ちゃんと聞いておきたい。','serious')],
        reply:z('二ついっぺんに聞かれても、どっちから答えればいいか分かんない。'),
        high:z('ちょっと待って。おじさんがいっぱいしゃべるから、わたしが言えない。'),
      },
      soothe:{
        action:[s('はーい、よくできました。ちゃんとお話できたら、もっとえらいぞ。','panic'),i('言ってから、自分がどんな声を出したか分かった。')],
        reply:z('その言い方、やめて。わたし、そんな小さくない。'),
        high:z('同じこと、大人にも言うの？　わたしにだけじゃん。'),
      },
      joke:{
        action:[s('今日は虫眼鏡が休みなんだ。あいつ、土曜は働かないから。'),i('探偵道具に休みがあってたまるか。')],
        reply:z('……じゃあ、おじさんだけ来たの？'),
        high:z('ふふ。じゃ、今はおじさんの目で見るしかないね。'),
      },
      boast:{
        action:[s('私は刑事の頃から、見たことをそっくり話すのが得意でね。','smug')],
        reply:z('それなら、わたしもできるよ。見たこと、わたしの方がよく覚えてる。'),
        high:z('おじさんが見てないとこ、わたしは見たもん。そっちも聞いてよ。'),
      },
    },
  };
  const cutoff={
    niina:n('はい、そこまで。練習でも今のは、話を続けたくないです。','pout'),
    gen:g('もういい。今日はここまでだ。台から離れてくれ。'),
    suzu:z('……やだ。もう話さない。向こうに行っていい？'),
  };
  const truths={
    niina:[
      [n('留守のあいだ、先生の机を片づけました。頂いたおやつの皿を置きたくて。','idea')],
      [n('それと、新聞の下に隠してたおせんべい。片づけるつもりが、つい。……半分は残しました。','pout'),s('半分残したことを先に言ってくれ。','exasperated')],
    ],
    gen:[
      [g('古い留め具でいいと言ったのは俺だ。若いのが勝手にそうしたわけじゃない。')],
      [g('航に任せきりにしちまった。俺がもう少し見てやるべきだったな。'),i('源吉さんはそこで、台の縁からようやく手を離した。')],
    ],
    suzu:[
      [z('航さんが、会長には自分から話すって。だから、待ってたの。')],
      [z('わたしも、ちゃんと自分で話したい。もう隠したくない。'),s('分かった。すずちゃんの話は、すずちゃんがするんだな。')],
    ],
  };
  const endings={
    niina:{
      success:[n('じゃあ練習はおしまい。今度は相手が変わるので、同じ言い方でも、人によって受け取り方が違いますよ。','beaming')],
      cutoff:[s('……大声を出せば話が早く済むとは限らない、ってことか。')],
      exhausted:[n('札がなくなりましたね。ひと息ついて、別の順番を試してもいいですよ。')],
      withdrawn:[n('ここまでにしますか？　大丈夫、練習はまたできますよ。')],
    },
    gen:{
      success:[s('分かりました。時間を取っていただいて、ありがとうございます。')],
      cutoff:[i('源吉さんは列に戻った。今は呼びとめない方がいい。')],
      exhausted:[g('悪いな、列を見てくる。'),i('札はもうない。いったん話を切り上げよう。')],
      withdrawn:[s('いったん、ここまでにしましょう。時間を取っていただいて、すみません。')],
    },
    suzu:{
      success:[i('すずは紙の筒を抱え直した。立ち上がるのを、私は待った。')],
      cutoff:[s('うん。ごめんね、引きとめて。'),i('すずのために、ベンチの前を空けた。')],
      exhausted:[i('これ以上、同じことを聞くのはやめよう。札も残っていない。')],
      withdrawn:[s('今日はここまでにするね。お話してくれてありがとう。')],
    },
  };
  const tips={
    niina:[
      '札を選んだだけでは減りません。切ったあとの反応で、気持ちの変化が分かります。',
      '札を切ったら山札から１枚補充。相手の状態が目安に届くと、本音を１段階聞けます。',
      '熱は４まで。４を超えると、そこで話は打ち切りです。',
    ],
    gen:[
      '源吉は、熱が落ち着いた方が話しやすい相手。声の調子にも耳を傾けてみましょう。',
      '数字が変わらなくても、札をもう１枚切って次の目標範囲にいれば、２つめの本音を聞けます。',
    ],
    suzu:[
      'すずは、熱が低ければいいわけではありません。札の効果も源吉とは違います。',
      '右へ進むだけでなく、目標範囲の高さに熱を合わせましょう。',
    ],
  };
  const next=(table,key)=>Object.hasOwn(table,key)?table[key]:undefined;
  const copy=lines=>(lines??[]).map(line=>({...line}));
  function reaction(actor,card,transition={}){
    const move=next(next(turns,actor)??{},card);
    if(!move)return [];
    const elevated=transition?.position?.heat>=3;
    return copy([...move.action,transition?.overheat?cutoff[actor]:(elevated&&move.high?move.high:move.reply)]);
  }
  return {
    intro:actor=>copy(next(intros,actor)),
    reaction,
    truth:(actor,stage)=>copy(next(truths,actor)?.[stage-1]),
    ending:(actor,result)=>copy(next(next(endings,actor)??{},result)),
    guidance:(actor,step=0)=>{
      const lines=next(tips,actor);
      return lines?.[Math.min(lines.length-1,Math.max(0,step|0))]??'';
    },
  };
})();
if(typeof module!=='undefined')module.exports=psychDialogue;
