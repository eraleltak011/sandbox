// 町の暮らし、動く空気、戸口、部屋。座標は町の絵（800×480）と部屋の絵（320×180）のドット
export const DOORS = { sento: { name: '銭湯', prop: '銭湯', out: [107, 177] }, mise: { name: 'よろず屋', prop: 'よろず屋', out: [138, 416] } };
/** band 歩ける範囲 [左, 上, 右, 下]、block 入れない所、seats 住人のいる所、host 番をする人（line より上だけ見える） */
export const ROOMS = {
  sento: { name: '銭湯', w: 320, h: 180, band: [18, 134, 302, 170], block: [[216, 124, 78, 20]], seats: [[212, 160], [254, 166], [294, 154]], host: { char: 'tako', at: [54, 101], line: 80, stand: [60, 140] }, shelf: [13, 28, 14] },
  mise: { name: 'よろず屋', w: 320, h: 180, band: [18, 140, 302, 170], block: [[196, 100, 116, 40]], seats: [[60, 158], [112, 150]], host: { char: 'yadokari', at: [250, 117], line: 99, stand: [250, 148] } },
};
export const LIFE = { from: 16.5, to: 24, seconds: 250,
  stops: {
    kama: { name: '釜の前', for: 'work', face: -1, seats: [[330, 188]] }, yatai_ura: { name: '屋台の横', for: 'work', face: -1, seats: [[456, 200]] },
    yatai: { name: 'そばの屋台', for: 'eat', does: 'そばをすすっている', seats: [[346, 212], [384, 210], [420, 214]] },
    sento: { name: '銭湯', for: 'rest', room: 'sento', does: '湯あがりに涼んでいる', seats: [[107, 178], [107, 178], [107, 178]] }, bench: { name: 'ベンチ', for: 'rest', does: 'ベンチのそばでひと休み', seats: [[436, 474]] },
    ido: { name: '井戸ばた', for: 'chat', does: '立ち話をしている', seats: [[302, 452], [386, 452]] }, hashi: { name: '板の橋', for: 'chat', does: '橋で風にあたっている', seats: [[610, 298], [636, 302]] }, kai: { name: 'よろず屋', for: 'chat', room: 'mise', does: '買い物をしている', seats: [[138, 417], [138, 417]] },
    home: { name: '駅のホーム', for: 'work', face: 1, seats: [[640, 160], [600, 152]] }, post: { name: 'ポストの前', for: 'work', face: -1, seats: [[250, 426]] }, itaba: { name: '板場', for: 'work', face: -1, seats: [[616, 432]] }, koya: { name: '小屋の前', for: 'work', face: 1, seats: [[700, 434]] },
    hiroba: { name: '広場', for: 'work', face: 1, seats: [[330, 340]] }, hokora: { name: '祠の前', for: 'work', face: 1, seats: [[280, 330]] }, suido: { name: '水道管の山', for: 'work', face: 1, seats: [[676, 236]] },
    // 今夜だけの寄り道。だれがどこへ行くかは、晩ごとに変わる
    h_home: { name: '駅のホーム', for: 'habit', face: 1, does: '止まった電車をながめている', seats: [[668, 158]] }, h_hashi: { name: '板の橋', for: 'habit', face: 1, does: '橋から釣り糸をたらしている', seats: [[634, 268]] }, h_hokora: { name: '祠', for: 'habit', face: -1, does: '祠に手を合わせている', seats: [[326, 332]] }, h_bench: { name: 'ベンチ', for: 'habit', face: -1, does: 'ベンチで本を読んでいる', seats: [[480, 474]] },
    h_post: { name: 'ポスト', for: 'habit', face: 1, does: 'ポストに手紙を入れている', seats: [[204, 428]] }, h_ido: { name: '井戸', for: 'habit', face: 1, does: '井戸で瓜を冷やしている', seats: [[346, 464]] }, h_ki: { name: '大きな木の下', for: 'habit', face: -1, does: '木の下でどんぐりを拾っている', seats: [[416, 408]] },
    odori: { name: 'やぐらの輪', for: 'event', hours: [[18.6, 19.6], [20.4, 21.4]], does: '輪になって踊っている', seats: [[224, 236], [250, 262], [290, 272], [328, 262], [350, 234], [316, 212], [252, 210]] } },
  people: {
    stoker: { work: ['kama'], hours: [16, 24], does: '釜に薪をくべている' }, tanuki: { work: ['yatai_ura'], hours: [16, 24], does: 'そばをゆでている' }, kagee: { work: ['home', 'hiroba'], hours: [17, 24], does: '影絵を見せている' }, kasa: { work: ['post'], hours: [16, 22], does: '傘を直している' },
    scavenger: { work: ['itaba', 'suido'], hours: [16, 23], does: 'ネジを拾って磨いている' }, diver: { work: ['koya', 'suido'], hours: [16, 23], does: '水もれを調べている' }, iwa: { work: ['hiroba', 'hokora', 'home'], hours: [16, 24], does: '見回りをしている' } } };
const lamp = (at) => ({ at, r: 11, color: '#ffdc9a' });
export const AIR = {
  water: [{ rect: [522, 256, 78, 98], dry: [[530, 272, 72, 54]], color: ['#7fa3a8', '#f0c79a'] }, { rect: [646, 256, 154, 98], dry: [[652, 304, 148, 60]], color: ['#7fa3a8', '#f0c79a'] }, { rect: [522, 456, 278, 22], color: ['#7fa3a8', '#f0c79a'] }],
  glow: [{ at: [288, 150], r: 11, color: '#ffb45a', fire: true }, { at: [343, 139], r: 9, color: '#ffcf8a' }, { at: [417, 139], r: 9, color: '#ffcf8a' }, lamp([481, 164]), lamp([203, 187]), lamp([489, 326]), lamp([792, 168])],
  steam: [{ at: [372, 136], h: 12, w: 8, n: 4, life: 2.4, color: '#e6dfcc' }, { at: [695, 311], h: 40, w: 2, n: 7, life: 4.6, color: '#a39c98' }],
  leaves: [{ rect: [368, 300, 100, 76], n: 4, color: '#c9a257' }], bugs: [{ at: [481, 164], color: '#ffe9b8' }, { at: [203, 187], color: '#ffe9b8' }, { at: [489, 326], n: 3, color: '#ffe9b8' }], bob: { もやい舟: 1 } };
/** 晩ごとの違い。off は行かなくなる所、dark は停電の時刻 */
export const NIGHTS = {
  futsu: { name: '夕焼けの晩', off: ['odori'] }, ame: { name: '雨の晩', off: ['odori', 'bench', 'hashi'], speed: 26 }, matsuri: { name: '縁日の晩', off: [] }, teiden: { name: '停電の晩', off: ['odori'], dark: [18.2, 21] },
};
/** 縁日の夜だけ置く物と、ちょうちんの綱 */
export const YAGURA = { name: 'やぐら', at: [262, 164], base: 82, block: [[8, 66, 44, 14]] };
export const ROPES = [[[214, 60], [288, 172], 22], [[288, 172], [430, 126], 20], [[288, 172], [255, 234], 8], [[288, 172], [380, 262], 14], [[200, 300], [255, 234], 8]];
