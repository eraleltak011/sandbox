const mioFiles={
 clasp:['半月形の金具','カウンターの床板に挟まった留め具。断面は新しい。持ち主はまだ不明。'],
 schedule:['予約再生の控え','鏡越しに見つけた放送係の控え。21:15、自動、リールＢ。何を録ったリールかは書かれていない。'],
 cough:['澪の耳の記憶','昨夜のリハーサルと今夜の放送、どちらも咳が二度、金属音が一度。'],
 sight:['入口の死角','澪の立ち位置からは通りの時計が見えない。店内の時計も針を外してある。'],
 call:['澪が見た時刻','澪が確かめたのは通報履歴の21:22。放送から通報までを店内で見続けたわけではない。'],
 key:['返し忘れた鍵','澪は閉店係の鍵を返しに引き返した。一度帰ったことを言いそびれていた。']
};

const episodeFiles={
  ...mioFiles,
  splice:['放送原盤の継ぎ目','原盤と街頭録音は、金属音の最後で同じように音が欠ける。'],
  debt:['千円の借用書','蓮がマスターから借りた千円は、放送機のヒューズ代だった。'],
  pin:['花鋏の革帯','志乃の革帯には半月形の金具が付いている。'],
  tape:['缶の古いラベル','去年の試し録りに咳と缶の蓋の音が入っていたという記録。'],
  speaker:['音が聞こえた位置','立ち位置を確かめた澪は、咳は店の中ではなく通りのスピーカーから聞こえたと答えた。'],
  incident:['店内に残った缶と蓋','搬送後の店内に青い缶と外れた蓋が残っていた。通りで聞いた音だけでは分からなかった、店内の状況を示す。'],
  admission:['志乃の言い直し','志乃は、マスターと二人でいたときに缶を引いたと話した。'],
};
const testimonyIds=['speaker','cough','sight','call','key','admission'];
const fileKind=id=>testimonyIds.includes(id)?'証言':'証拠';

const hypothesisRecipes={
  recording:{label:'衝突音は録音だった？',recipes:[
    {files:['schedule'],testimony:['cough'],from:['mio'],requires:{completed:['mio']},scene:'hypothesis'},
    {files:['schedule','splice'],from:['ren','koga'],requires:{completed:['ren']},proves:true},
  ]},
  timeWindow:{label:'放送の時刻と、店内の出来事は別？',recipes:[
    {testimony:['sight','call'],from:['mio']},
  ]},
  canConnection:{label:'店の金具を志乃に確かめられる？',recipes:[
    {files:['clasp','pin'],from:['koga']},
  ]},
};
