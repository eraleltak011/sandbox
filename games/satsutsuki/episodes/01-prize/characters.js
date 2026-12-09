'use strict';
const prizeCharacters=(()=>{
  const people={
    ...(typeof module==='undefined'?satsutsukiDetectives:require('../../shared/detectives')),
    gen:{name:'小野源吉',bio:'小野金物の店主で、商店街の会長。福引の運営を長年取り仕切っている。口は厳しいが世話焼き。',portrait:'cast/prize/gen.webp'},
    wataru:{name:'中原航',bio:'配送業に就く23歳の青年。福引の設営と片づけも手伝っている。頼まれると断れない。',portrait:'cast/prize/wataru.webp'},
    suzu:{name:'三浦すず',bio:'小学四年生。福引の飾りつけを手伝った。子供扱いされるのが苦手で、大人の仕事にも興味がある。',portrait:'cast/prize/suzu.webp'},
  };
  const locations={
    office:{label:'志摩探偵事務所',bg:'bg/trial/office.webp',phoneBg:'bg/trial/office-phone.webp',actor:'niina'},
    plaza:{label:'福引会場',bg:'bg/trial/lottery.webp',actor:'gen'},
    stock:{label:'道具棚前',bg:'bg/prize/stock.webp',actor:'wataru'},
    arcade:{label:'休憩ベンチ',bg:'bg/prize/arcade.webp',actor:'suzu'},
  };
  return {people,locations};
})();
if(typeof module!=='undefined')module.exports=prizeCharacters;
