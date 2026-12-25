import { BAN } from './ban.mjs';
import iro from './iro.json';
// 分類、値段、盤とジャケットの状態、入荷日
export const BUNRUI = [
  { id: 'rap', name: '日本語ラップ', txt: '90年代の団地ものから、今年の新譜まで。' },
  { id: 'soul', name: 'ソウル・ヒップホップ', txt: 'アメリカの、小さなレーベルの盤が中心です。' },
  { id: 'punk', name: 'パンク・スケート', txt: '縁石、空のプール、ビデオのサントラ。' },
  { id: 'wamono', name: '和モノ', txt: 'インスト、歌もの、ノベルティ。車で聴ける盤が多めです。' },
];
const J = { usa: 'soul', skate: 'punk', road: 'wamono', rap: 'rap' }, JX = { mantan: 'rap', deck: 'rap', highway: 'wamono', rainy: 'wamono', noodle: 'wamono', yukemuri: 'wamono', hiscore: 'wamono' };
// id: [値段, 盤, ジャケット, 入荷日]
const N = {
  danchi: [3800, 'EX', 'EX', '12-25'], kairan: [6800, 'EX', 'VG+', '12-25'], jihanki: [4200, 'NM', 'EX', '12-18'], keigo: [1800, 'NM', 'NM', '12-11'], genshou: [9800, 'VG+', 'VG', '12-25'], super: [3200, 'NM', 'EX', '12-18'], hansei: [1500, 'EX', 'VG+', '12-04'], yusen: [900, 'EX', 'EX', '12-11'], bukatsu: [7400, 'VG+', 'EX', '12-18'], shubasu: [3600, 'EX', 'EX', '12-04'],
  sunday: [5800, 'VG+', 'VG+', '12-25'], gravel: [4400, 'VG+', 'VG', '12-25'], napkins: [3800, 'EX', 'VG+', '12-18'], porch: [1200, 'VG+', 'VG', '12-11'], ida: [2600, 'EX', 'VG+', '12-11'], twodecks: [2800, 'EX', 'EX', '12-25'], block: [3400, 'EX', 'VG', '12-04'], lowwater: [1600, 'EX', 'VG+', '12-04'], dunmore: [12000, 'VG+', 'VG', '12-18'],
  curb: [3200, 'EX', 'EX', '12-25'], plaza: [5400, 'NM', 'EX', '12-18'], hiza: [1000, 'EX', 'EX', '12-25'], officer: [2200, 'NM', 'EX', '12-11'], churin: [1900, 'NM', 'NM', '12-04'], dry: [2600, 'EX', 'VG+', '12-11'], wax: [2800, 'EX', 'VG+', '12-04'],
  r808: [2400, 'EX', 'VG+', '12-11'], rokusan: [8800, 'EX', 'EX', '12-25'], sa: [3000, 'NM', 'EX', '12-18'], joshu: [980, 'EX', 'EX', '12-04'], touyu: [100, '未使用', '未使用', '12-25'], mantan: [3300, '新品', '新品', '12-25'],
  deck: [3600, 'EX', 'EX', '12-18'], highway: [2800, 'EX', 'EX', '12-18'], rainy: [2600, 'NM', 'EX', '12-18'], noodle: [1800, 'EX', 'VG+', '12-18'], yukemuri: [3400, 'EX', 'EX', '12-18'], hiscore: [2200, 'NM', 'NM', '12-18'],
};
// 付属品。書いていない盤は、盤とジャケットだけ
export const TSUKI = { danchi: '歌詞カード', kairan: '歌詞カード', genshou: '歌詞カード', hansei: '反省文の写し', shubasu: '歌詞カード', bukatsu: '部員の名簿', r808: '道路地図', rokusan: 'ロクさんの解説', joshu: '歌詞カード', rainy: '歌詞カード', yukemuri: '歌詞カード', mantan: '歌詞カード', plaza: 'ステッカー', block: 'ポスター' };
export const URIKIRE = ['dunmore'];
export const SHOHIN = BAN.map((b) => { const [p, vb, vj, d] = N[b.id]; return { ...b, ...iro[b.id], j: JX[b.id] ?? J[b.h], tonari: b.h === 'tonari', p, vb, vj, d: '2026-' + d, sold: URIKIRE.includes(b.id) }; })
  .sort((a, b) => BUNRUI.findIndex((x) => x.id === a.j) - BUNRUI.findIndex((x) => x.id === b.j));
export const KEI = Object.fromEntries(SHOHIN.map((b) => [b.id, b]));
export const SHIN = ['danchi', 'gravel', 'curb', 'kairan', 'sunday', 'hiza', 'twodecks', 'rokusan', 'genshou', 'mantan', 'touyu'].map((x) => KEI[x]);
export const KATACHI = ['LP', '12インチ', '7インチ'];
export const yen = (n) => '¥' + n.toLocaleString('en-US');
export const TENIN = {
  s: { name: '大河原', yaku: '所長', img: 'shocho', suki: 'ソウルと和モノ', txt: 'この場所で働いて53年。レコード屋になってからは、みんなに所長と呼ばれています。買い取りの値段は、この人が決めます。', alt: '水色の作業着の大河原が、片手をあげて笑っている' },
  m: { name: 'ミチル', yaku: '仕入れと盤洗い', img: 'michiru', suki: '日本語ラップ', txt: '入ってきた盤を、1枚ずつ洗ってから棚に出します。コメントの字は、だいたいこの人です。', alt: '流しで、ミチルがレコードを洗っている' },
  j: { name: 'ジョー', yaku: '金曜と土曜の夜', img: 'joe', suki: 'パンクとスケート', txt: 'うるさい盤をすすめてきますが、本人はとても静か。オンラインの写真もこの人が撮っています。', alt: 'カウンターで、ジョーがレコードを1枚持ちあげている' },
};
export const SHIRASE = [
  { d: '2026-12-25', t: '年内は12月31日の24時まで。1月1日から3日はお休みです' },
  { d: '2026-12-22', t: '「ラップ現象」が、1枚だけ入りました', to: 'item/genshou/' },
  { d: '2026-12-18', t: 'となり町の閉店したお店から、6枚を引き取りました', to: 'item/deck/' },
  { d: '2026-12-12', t: '冬の買い取り強化中。12インチをまとめてお持ちください', to: 'kaitori/' },
];
export const MOYOOSHI = [
  { d: '2026-12-31', t: '年越し営業', x: '24時に「終バス」の最後の曲が終わるように、針を落とします。', h: '13時から24時' },
  { d: '2027-01-09', t: 'スケートの日', x: '店のうらの縁石を使えます。板を持ってきた人は、パンク・スケートの棚が1割引き。', h: '14時から17時' },
  { d: '2027-01-24', t: '100円の7インチ市', x: '箱に入れた300枚を、店の前に並べます。袋は持ってきてください。', h: '13時から18時' },
];
export const youbi = (d) => '日月火水木金土'[new Date(d + 'T00:00:00Z').getUTCDay()];
export const hi = (d) => { const [, m, n] = d.split('-').map(Number); return `${m}.${n}`; };

// ---- 通販の決まり（架空）
export const ZAIKO = { touyu: 31, mantan: 12 };                 // 書いていない盤は1枚
export const SORYO = 700, MURYO = 5;                            // 送料と、無料になる枚数
export const JOTAI = [                                          // 記号, ひとこと, 盤, ジャケット
  ['NM', 'ほぼ新品', '傷が見あたらない', '折れも、すれもない'],
  ['EX', 'きれい', 'うすいすれだけ', '角に少しすれ'],
  ['VG+', '小さな傷', '傷は見えるが、音にはほぼ出ない', 'すれと小さな折れ'],
  ['VG', '傷あり', '静かな所でパチパチ鳴る', '角の折れや書きこみ'],
];
export const NEDAN = [['0-1999', '2,000円より安い'], ['2000-3999', '2,000円から3,999円'], ['4000-99999', '4,000円から']];
// 探すときの読みと、呼び名
export const YOMI = {
  danchi: 'だんちのかいだん なかさんがい', kairan: 'まいくかいらんばん みなみそでいっちょうめ', jihanki: 'じはんきまえごぜんにじ きゅうすいとう', keigo: 'けいごでいく かちょう', genshou: 'らっぷげんしょう れいかんぜろ', super: 'にじゅうよじかんすーぱー 24時間', hansei: 'はんせいぶん ていがくぐみ', yusen: 'ゆうせんとめていいですか', bukatsu: 'ぶかつのあと そでこう ブレイクビーツ', shubasu: 'しゅうばす',
  churin: 'ちゅうりんじょう みなみそですけーと', r808: 'こくどう はちまるはち やきんおーけすとら ドライブ', rokusan: 'ろくさんのきゅうじつ すずむらろくろう ドラム', sa: 'さーびすえりあくみきょく みのだとし ドライブ', joshu: 'じょしゅせき つきみだいこーらす シティポップ ドライブ', touyu: 'とうゆのうた おーらいせきゆ', mantan: 'まんたん きゅうすいとう',
  highway: 'やかんひこう シティポップ', rainy: 'こまつえり シティポップ', noodle: 'やたいぶらざーず ファンク ラーメン', yukemuri: 'しまざきゆき ゆけむり シティポップ 銭湯', hiscore: 'ぴこぴこくらぶ ゲーム音楽', deck: 'わんがんくるー', gravel: 'ファンク', napkins: 'ファンク', plaza: 'スケートビデオ', curb: 'スケート',
};
export const jotaiJi = (k, ja) => { const x = JOTAI.find((j) => j[0] === k); return x ? x[ja ? 3 : 2] : ''; };
// その盤だけの、見た所
export const KIZU = {
  danchi: 'ジャケットの右下が、ほんの少し丸い', kairan: 'ジャケットの角に、小さな折れ', genshou: '四隅が白くすれて、折れが2つ。盤はA面にうすい線', hansei: '背の題名が、日焼けでうすい', bukatsu: '盤のB面に、指あとのくもり', yusen: '袋の口に、少しすれ', shubasu: '裏に、値札をはがしたあと',
  sunday: '左上に小さな折れ。盤はうすいすれだけ', gravel: '裏の右下に、前の持ち主の名前。盤のふちに細い線が1本', napkins: '裏に、値札をはがしたあと', porch: '四隅がすれて、紙が見えている', ida: '裏に鉛筆で小さく「3曲め」', twodecks: 'ふちに、少しすれ', block: '右上に折れ。背のふちがすれている', lowwater: '上のふちに、水のしみ', dunmore: '裏に、卒業生の寄せ書き',
  dry: '表に、盤の形の丸いあと', wax: '角にすれと、小さな折れ', r808: '背の下に、小さな破れ', noodle: '裏に、油のしみが1つ', deck: 'ふちに、少しすれ', highway: '背が、少し日焼け', yukemuri: '裏のすみに、うすいしみ',
};
export const TESURYO = 330;                                     // 代金引換の手数料
