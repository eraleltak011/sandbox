const mioFiles={
 clasp:['半月形の金具','カウンターの床板に挟まった留め具。断面は新しい。持ち主はまだ不明。'],
 schedule:['予約再生の控え','21:15、自動、リールＢ。放送係が入れた予約の控え。実際に回ったリールや、何が録ってあったかはここからは分からない。'],
 cough:['澪の耳の記憶','昨夜のリハーサルと今夜の放送、どちらも咳が二度、金属音が一度。'],
 sight:['入口の死角','澪の立ち位置からは通りの時計が見えない。店内の時計も針を外してある。'],
 call:['澪が見た時刻','澪が確かめたのは通報履歴の21:22。放送から通報までを店内で見続けたわけではない。'],
 key:['返し忘れた鍵','澪は閉店係の鍵を返しに引き返した。一度帰ったことを言いそびれていた。']
};

const episodeFiles={
  ...mioFiles,
  splice:['リールＢと街頭録音の聴き比べ','どちらにも短い咳が二回。金属音の最後が、同じところで半拍だけ途切れる。'],
  debt:['千円の借用書','蓮がマスターから借りた千円は、放送機のヒューズ代だった。'],
  pin:['花鋏の革帯','志乃の革帯には半月形の金具が付いている。'],
  tape:['缶の古いラベル','去年の試し録りのラベル。「Ｂ・咳入り、使用不可」。今夜放送したかどうかは、これだけでは分からない。'],
  speaker:['音が聞こえた位置','立ち位置を確かめた澪は、咳は店の中ではなく通りのスピーカーから聞こえたと答えた。'],
  incident:['店内に残った缶と蓋','搬送後、青い缶はカウンター側に、外れた蓋は椅子の脚のそばに残っていた。誰が外したか、何時に外れたかは分からない。'],
  admission:['志乃が夜灯にいたとき','放送前、志乃はマスターと夜灯にいた。青い缶を返してほしくて、缶に手をかけたと話した。倒れた経緯はまだ聞いていない。'],
};
const journalArt={
  clasp:{image:'crescent-clasp',alt:'縁が欠けた銀色の半月形の留め具'},
  key:{image:'yellow-ring-key',alt:'輪に黄色いゴムを通した鍵'},
  schedule:{image:'schedule',alt:'記録欄と朱印のある予約用紙のイメージ',inscription:'21:15 ／ 自動 ／ リールＢ'},
  incident:{image:'blue-tin',alt:'青い缶と、隣に外れて置かれた丸い蓋のイメージ'},
  tape:{image:'tape-label',alt:'古い紙ラベルとリールのイメージ',inscription:'Ｂ・咳入り、使用不可'},
  pin:{image:'shears-strap',alt:'花ばさみにつながった革の輪と銀色の留め具'},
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
