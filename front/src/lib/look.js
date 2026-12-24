// 作品ごとの見せ方。ここに無い作品は、既定の見せ方で並ぶ
//  kind: 種類（少ない数でそろえる）  what: 何をする作品か、動く言葉で1行  face: 題字の書体  at: 絵の見せ場（%）  ink/ground: 題字と地の色  dot: ドットのまま拡大する絵
export const LOOK = {
  tobidasu: { kind: 'さがす', what: '絵本の町をめくって、隠れた6人を見つける', face: 'cherry', at: [38, 50], ground: '#4a1f45', ink: '#ffe6c9' },
  yonaki: { kind: 'アクション', what: '笛を加減して吹き、寝ている人を起こさず客を呼ぶ', face: 'reggae', at: [56, 80], ground: '#1d2238', ink: '#ffcf7a', dot: 1 },
  yubin: { kind: 'さがす', what: 'にじんだ手紙を読んで、本当の持ち主に届ける', face: 'antique', at: [72, 40], ground: '#1b2a55', ink: '#f7efe2', dot: 1 },
  'mofu-home': { kind: 'くらす', what: '村を歩いて畑を育て、花鉢を持ち帰る', face: 'mochiy', at: [40, 60], ground: '#3e4d31', ink: '#fff6dc', dot: 1 },
  soko: { kind: '見て回る', what: '同じお題で、画風のちがうドット絵を見くらべる', face: 'dot', at: [34, 60], ground: '#3a2250', ink: '#ffd9a0' },
  wasuremono: { kind: 'さがす', what: '銭湯の忘れ物がだれの物か見抜いて、返しに行く', face: 'kaisei', at: [52, 40], ground: '#3b2c4e', ink: '#ffe0a8' },
  amayadori: { kind: 'くらす', what: 'レコード屋を開けて、客の話に合う1枚をかける', face: 'dela', at: [44, 60], ground: '#2f1540', ink: '#ff9d8f' },
  aquarium: { kind: 'アクション', what: 'ランプで照らして、迷子の魚を水槽へ連れて帰る', face: 'zen', at: [72, 40], ground: '#0f3f4c', ink: '#d8fbf4' },
  yard: { kind: '試し場', what: '歩き回って、木箱を押したりハンマーで壊したりする', face: 'dela', at: [50, 52], ground: '#5e3d1e', ink: '#fff1cf', dot: 1 },
  rusunoma: { kind: '雑誌', what: 'だれもいない時間の場所だけを取材した記事を読む', face: 'dela', ground: '#ffffff', ink: '#16181d' },
  yonkaihan: { kind: '服の店', what: '架空の服屋で、読みものをめくりながら品物を見る', face: 'boku', ground: '#f3b09f', ink: '#16302b' },
  modoriya: { kind: '修理店', what: '靴と傘の修理店。料金を見て、相談を書いてみる', face: 'dot', ground: '#174a60', ink: '#ffffff' },
};
