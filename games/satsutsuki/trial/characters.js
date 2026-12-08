const characters = {
  shima: {
    portraitBackdrop:'../assets/bg/trial/office.webp', portraitPosition:'50% 10%',
    name:'志摩', role:'探偵', image:'../assets/cast/shima/neutral.webp',
    intro:'商店街の二階に事務所を構える探偵。今日、事務所の前にできた行列には心当たりがない。',
    poses:{checkWatch:'../assets/cast/shima/check-watch.webp'},
  },
  niina: {
    portraitBackdrop:'../assets/bg/trial/office.webp', portraitPosition:'50% 10%',
    name:'ニイナ', role:'志摩の相棒', image:'../assets/cast/niina/neutral.webp',
    intro:'志摩と行動をともにする相棒。商店街の人とも気軽に話し、困っている人にはすぐ手を貸す。',
    poses:{queueSign:'../assets/cast/niina/queue-sign.webp'},
  },
  mio: {
    portraitBackdrop:'../assets/bg/cafe.webp', portraitPosition:'50% 12%',
    name:'水瀬 澪', role:'喫茶「夜灯」の片づけを手伝う人', image:'../assets/cast/mio.webp',
    intro:'マスターが搬送されたあとも、店に残っていた。志摩がいつも座っていた席を覚えている。',
    updates:[{requires:'call',text:'通報履歴を見せてくれた。窓の前にずっといたわけではないという。'}],
  },
  ren: {
    portraitBackdrop:'../assets/bg/radio.webp', portraitPosition:'50% 10%',
    name:'久世 蓮', role:'放送室の機材係', image:'../assets/cast/ren.webp',
    intro:'商店街の放送室で機材を扱う。喫茶「夜灯」の上にある放送卓の使い方を知っている。',
    updates:[{requires:'splice',text:'蓮と一緒に、原盤と街頭録音の音が欠ける箇所を確かめた。'}],
  },
  koga: {
    portraitBackdrop:'../assets/bg/florist.webp', portraitPosition:'50% 10%',
    name:'古賀 志乃', role:'花屋の店主', image:'../assets/cast/koga.webp',
    intro:'喫茶「夜灯」の向かいで花屋を営む。聞き込みに訪ねたとき、ガーベラを包んでいた。',
  },
};
