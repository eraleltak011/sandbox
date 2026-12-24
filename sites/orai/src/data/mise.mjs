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
