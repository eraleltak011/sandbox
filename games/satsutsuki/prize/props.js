'use strict';
// Displayable props are independent of earned findings. Nothing in this catalog earns a record.
const prizeProps={
  ticketFolded:{title:'角が折れた福引券',src:'props/trial/ticket-folded.webp',description:'商店会から受け取った二枚のうち、角が折れている方。'},
  ticketStraight:{title:'まっすぐな福引券',src:'props/trial/ticket-straight.webp',description:'商店会から受け取った二枚のうち、折り目がない方。'},
  tempura:{title:'いつものそばと天ぷら',src:'props/prize/tempura.svg',description:'いつものそば。天ぷらは、足すかどうか迷っているところ。'},
  officeSign:{title:'志摩探偵事務所の看板',src:'props/prize/office-sign.svg',description:'階段を上がった先の、小さな事務所の看板。'},
  prizeList:{title:'福引の景品表',src:'props/prize/prize-list.svg',description:'一等は赤いケトル、五等は石けん。この二つの欄が目に入った。'},
  soap:{title:'いちごの石けん',src:'props/prize/soap.svg',description:'福引の景品。いちごの形をした小さな石けん。'},
  soapPlain:{title:'四角い石けん',src:'props/prize/soap-plain.svg',description:'五等賞でもらった、四角いほうの石けん。'},
  kettle:{title:'一等のケトル',src:'props/prize/kettle.svg',description:'景品の見本。赤いホーローに、明るい色の持ち手。'},
  kettleDamaged:{title:'見つかったケトル',src:'props/prize/kettle-damaged.svg',description:'赤いホーローの前側に、小さく欠けた黒いところがある。無傷の見本とは別の絵。'},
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
