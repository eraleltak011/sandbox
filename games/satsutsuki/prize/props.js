'use strict';
// Displayable props are independent of earned findings. Nothing in this catalog earns a record.
const prizeProps={
  ticketFolded:{title:'角が折れた福引券',src:'props/trial/ticket-folded.webp',description:'商店会から受け取った二枚のうち、角が折れている方。'},
  ticketStraight:{title:'まっすぐな福引券',src:'props/trial/ticket-straight.webp',description:'商店会から受け取った二枚のうち、折り目がない方。'},
  soap:{title:'いちごの石けん',src:'props/prize/soap.svg',description:'福引の景品。いちごの形をした小さな石けん。'},
  kettle:{title:'一等のケトル',src:'props/prize/kettle.svg',description:'景品の見本。赤いホーローに、明るい色の持ち手。'},
  tag:{title:'台に残った札の切れ端',src:'props/prize/tag.svg',description:'白い厚紙の切れ端。切れ目に、三角に出っ張ったところがある。'},
  crate:{title:'黄色い配達箱',src:'props/prize/crate.svg',description:'ふたの縁に白い紙が挟まっている。紙の切れ目はぎざぎざしている。'},
  record:{title:'配達箱の持ち出し記録',src:'props/prize/record.svg',description:'黄の配達箱 ／ 中原 航 ／ 奥の道具棚。'},
  chip:{title:'赤い小さな欠片',src:'props/prize/chip.svg',description:'台のそばに落ちていた。表に赤い艶があり、裏側は暗い。'},
};
function propAt(lines,index){
  for(let i=Math.min(index,lines.length-1);i>=0;i--){
    if(Object.hasOwn(lines[i],'prop'))return Object.hasOwn(prizeProps,lines[i].prop)?lines[i].prop:null;
  }
  return null;
}
if(typeof module!=='undefined')module.exports={prizeProps,propAt};
