// 記事の横に置く写真
type S = { id: string; alt: string; cap: string };
export const SOE: Record<string, S[]> = {
  taiikukan: [{ id: 'kabe', alt: '人のいない、のぼる壁。青い敷物', cap: 'となりの棟の、のぼる壁。こちらは十時まで留守。' }],
  minato: [{ id: 'fune', alt: '岸につながれた船を上から見た所', cap: '船も日曜は休み。乗っている人は、町で髪を切っています。' }, { id: 'konpo', alt: '積まれた色とりどりのコンテナ', cap: '行き先を待っている箱。' }],
  hanger: [{ id: 'fuku', alt: '木のハンガーにかかった服', cap: 'ふだんの棚。二百十四着のうちの九着。' }, { id: 'mishin', alt: '古い足踏みミシン', cap: 'ほつれは、洗う前に直します。' }],
  pan: [{ id: 'mise', alt: 'ガラスの向こうに並ぶパン', cap: '七時の売り場。もう鳴りません。' }],
  ring: [{ id: 'sauna', alt: '小さな窓から光が入る木のサウナ', cap: '練習のあとに使う小屋。昼はまだ熱くない。' }],
  koya: [{ id: 'danwashitsu', alt: '湖に向いた大きな窓と、いすの並ぶ部屋', cap: '湖の反対側にある談話室。冬も開いている。' }],
};
