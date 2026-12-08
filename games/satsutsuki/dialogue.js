// Exact spoken lines distinguish dialogue from quoted evidence, thoughts and titles.
const voiceLines = {
  shima:[
    "客Ａです",
    "店員Ｂです",
    "ガチャン",
    "昔、黙ってる奴を嘘つきと決めて、えらい目に遭わせた",
    "フラッシュは？",
    "それで救急車を？",
    "証言にする前に、一人の客として聞く",
    "どうしてすぐ入らなかった？",
    "同じ音を二度拾った。十五分に聞いたのは事故じゃない",
    "じゃあ何を流す予定だった？",
    "隣、ですか",
    "十五分ちょうどに缶が鳴ったんじゃない。十五分ちょうどに、録ってあった缶の音が鳴ったんだ",
    "帰るまで一人だった。その部分だけ、もう一度",
    "……今度は、札に言われる前に淹れる",
  ],
  radio:[
    "こちら、夜灯。針を落とします",
  ],
  niina:[
    "九時十五分。最後の放送にしては、賑やかな終わりですね",
    "十五分の音、あれが事故の瞬間だと思います？",
    "十時に迎えが来ます。四か所なら付き合えますよ",
    "札がひどい時は私が替えます。フィルム、あと二枚ですけど",
    "外は真っ暗です。これ、どっち側の景色ですかね",
    "先生、今は書かれたくない顔してます",
    "今の話とは結びつかないみたい。この一枚は取っておきましょう",
    "先生。お茶、冷めましたね",
  ],
  mio:[
    "音がして、戻ったら倒れてた",
    "最後に一枚だけ撮っておきたくて。あの緑の椅子、明日には業者が持っていくんです",
    "マスターが嫌うから使いません。夜は窓にこっちが映るし",
    "消せばなかったことになると思ってた",
    "ガチャンだけじゃない。先に、コン、コンって咳",
    "昔の試し録りでも聞いたんです。同じところで息継ぎするから、変なのって覚えてた",
    "黙ってたの、これです。返し忘れて、引き返したの",
    "マスター、あたしが怒られると、いつも先に自分が謝るから",
    "カメラを下ろすとね、一瞬、自分が誰だか忘れるんです。写真に残ってないものを言ったら、嘘つきみたいで",
    "警察にも見せられるのは写真までです",
    "志乃さんです。あの人が缶を引いて、マスターが倒れた。私、窓越しに見てた",
    "……怖かった。最初の通報で、そこだけ順番を変えました",
    "順番が違う。サイレンの前に、放送の咳。二つ",
    "初めて聞いたなら覚えませんよ。あれ、前にも全く同じ音で流れたから",
    "私が電話をしたからですか",
    "見ていたことと、やったことって、一緒なんですか",
    "窓の向こうで缶を引いたの、見てました。遅くなって、ごめんなさい",
  ],
  ren:[
    "その時間は買い物だ",
    "生放送なら俺がここにいたはずだ、ってか",
    "昔は最後の曲をかけると、下からマスターが天井を小突いたよ。今日は鳴らなかった。……そりゃあ、俺がいなかったからな",
    "何を流したか？　紙ならその機械が覚えてるよ。俺に言わせたって、後から口裏を合わせたことになるだろ",
    "ほらな。機械は勝手に回るんだ",
    "その音、そっくりだけど一個足りない",
    "千円だよ。マスターを殴るほどの金か？",
    "最後まで聞いたら、好きなこと言っていい",
    "左が去年の原盤、右は今夜の店先の録音。先生なら、どう聞く？",
    "同じところに傷があったら、丸つけてくれ",
    "俺にアリバイがあるなら、もう帰れるか？",
    "……いや。店が空になるまでは残るよ",
    "最後の曲は志乃さんの妹が決める約束だった。だから空欄なんだ",
    "声。あの人がここで笑ってるだけの声",
    "先生、その時間に人を探したら、買い物中の俺しか消せないよ",
    "音を出したのはこの卓だ。俺を座らせても、下の店には手が届かない",
  ],
  koga:[
    "今夜、あの人と二人きりになったことはない",
    "お見舞いに、鉢植えは駄目よね",
    "あの音なら私も聞きました。十五分でしょう？　店の中で。一人で",
    "あんな古い録音、まだ持ってたのね",
    "妹のお古。写真にもよく写るのよ",
    "音、もっと軽いわ。缶は空だったから",
    "妹は失敗作にも律儀に札をつけたの",
    "私です。二人でした。缶を引いたのも私",
    "あの人、蓋を放さなかった。後ろに角があるって、私には見えてたのに",
    "全部閉めたら、妹が表で困る気がしてね",
    "途中で止めると、あの子に怒られるんです。テープも、人の話も",
    "逆さまで読みにくいでしょう",
    "頭を打った音はそんなに大きくない。すぐ隣にいた私にしか聞こえなかった",
    "ええ、二人きり。私が缶を引かなければ倒れなかった",
    "妹の声なんて聞いたら、迎えに行きたくなるでしょう",
    "なら、妹の言い分も持っていって",
    "これで、あの人が倒れたとき、私が手を伸ばしていたって言えますか",
    "九時を少し回った頃でした。妹の声を町中に流されたくなくて。マスターは止めようと蓋を握った。引いたのは、私です",
    "あの人が起きたら謝りたい。そのあとで、あのテープを……一度だけ聞かせて",
  ],
  master:[
    "志乃さんは？",
    "最後の曲、かかった？",
  ],
  sister:[
    "姉ちゃん、そこ、録音止めるとこ！",
  ],
};

const speakers = new Map(Object.entries(voiceLines).flatMap(([id, lines]) =>
  lines.map(text => [text, id])
));
speakers.set('そこ、見てもいいか。','shima');
const voiceNames = {
  narrator:'探偵・独白', record:'捜査手帳', radio:'街頭放送', sister:'テープの声', master:'マスター'
};

function legacyLines(page) {
  const lines=[];
  function narrate(raw) {
    const text=raw.trim().replace(/^[。、]+/u,'').trim();
    if(text) lines.push({voice:text.startsWith('手帳に記録')?'record':'narrator',text});
  }
  for(const paragraph of page.slice(1)) {
    let start=0;
    for(const match of paragraph.matchAll(/(?:【(shima|niina|mio|ren|koga|radio|master|sister)】)?「([^「」]+)」/gu)) {
      const text=match[2];
      const voice=match[1] ?? speakers.get(text) ?? (text.startsWith('録音だったとは思う。だが『')?'ren':null);
      if(!voice) continue;
      narrate(paragraph.slice(start,match.index));
      lines.push({voice,text});
      start=match.index+match[0].length;
    }
    narrate(paragraph.slice(start));
  }
  return lines.length?lines:[{voice:'narrator',text:page[0]}];
}

// One authored line is one advance in the reader, including silences and notebook entries.
const say = voice => (text, expression) => expression ? {voice, text, expression} : {voice, text};
const n = say('narrator'), shima = say('shima'), niina = say('niina');
const mio = say('mio'), ren = say('ren'), koga = say('koga');
const radio = say('radio'), record = say('record'), sister = say('sister');
function dialogueLines(page) {
  return page.slice(1).flatMap(line => typeof line === 'string' ? legacyLines([page[0], line]) : [line]);
}
