const actionKinds={eye:'観察',ear:'再現',heart:'対話'};
const actionCards = {
  floor:{kind:'eye',name:'床に寝転がる',hint:'床に近い目線で、ふだん見えない場所を探る。'},
  sound:{kind:'ear',name:'口で効果音をつける',hint:'聞こえた音をまねして、相手の記憶をたどる。'},
  tea:{kind:'heart',name:'勝手に二人分注ぐ',hint:'飲み物を分け、相手が話し出すのを待つ。'},
  spoon:{kind:'eye',name:'スプーンで死角を見る',hint:'反射を使って、見えにくい場所をのぞく。'},
  acting:{kind:'ear',name:'一人二役の寸劇',hint:'その場で人の立ち位置や動きを再現する。'},
  confess:{kind:'heart',name:'先に自分の失敗を話す',hint:'自分の話から切り出して、相手の言葉を待つ。'},
};

// Sample the current candidates directly. Tests can pass a seeded random function.
function drawCards(candidates, count=3, random=Math.random) {
  const available=[...new Set(candidates)];
  const drawn=[];
  while(drawn.length<count && available.length) {
    const index=Math.floor(random()*available.length);
    drawn.push(available.splice(index,1)[0]);
  }
  return drawn;
}
