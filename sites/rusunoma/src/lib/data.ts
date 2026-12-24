export const BUNRUI = { basho: '場所', fuku: '服', tabe: '食', oto: '音', asobi: '遊び' } as const;
export type Bunrui = keyof typeof BUNRUI;

// 戻ってきたもの（ただいま）と、出かけたもの（いってきます）
type Shirase = { hi: string; b: Bunrui; t: string; n: string };
export const TADAIMA: Shirase[] = [
  { hi: '2026-12-24', b: 'tabe', t: '映画館の売店に、塩味が戻りました', n: '仕入れ先が決まらず、十月から甘い方だけでした。売店の人は「混ぜる人がいちばん待っていた」と言っています。' },
  { hi: '2026-12-22', b: 'fuku', t: '廃番だった白い上ばき、もう一度つくるそうです', n: '型は倉庫に残っていました。まず二十二センチから二十五センチまで。つま先の色は、昔の青に戻します。' },
  { hi: '2026-12-21', b: 'oto', t: '喫茶の柱時計が、五分おくれで帰ってきました', n: '修理は終わっていますが、常連から「前のまま、おくれていてほしい」と声があり、五分だけ戻してもらいました。' },
  { hi: '2026-12-19', b: 'asobi', t: '貸しボート、三年ぶりに水の上です', n: '七そうのうち四そうが先に戻りました。冬のあいだは土曜の昼だけ。こぐ人がいない時間は、岸で並んで浮いています。' },
  { hi: '2026-12-16', b: 'basho', t: '図書館の「返却待ち」が、四十日ぶりに0冊になりました', n: '翌日にはまた三冊になりました。0冊だった日の棚の写真を、受付で見せてもらえます。' },
  { hi: '2026-12-12', b: 'asobi', t: '編集部の自転車、見つかりました', n: '借りた本人が、借りたことを忘れていました。空気が少し増えて戻ってきました。' },
];
export const ITTEKIMASU: Shirase[] = [
  { hi: '2026-12-25', b: 'fuku', t: '古着屋の看板犬は、年内いっぱい実家です', n: '店は開いています。レジの下の毛布はそのまま。戻るのは年が明けてからです。' },
  { hi: '2026-12-23', b: 'oto', t: '商店街の放送が、二週間お休みします', n: 'スピーカーの点検です。夕方の曲がないあいだ、豆腐屋の笛がよく聞こえます。' },
  { hi: '2026-12-20', b: 'basho', t: '大きい方の渡り廊下、来春までまわり道です', n: '床を張りかえます。まわり道の途中に、ふだん開いていない中庭があります。' },
  { hi: '2026-12-18', b: 'tabe', t: '深夜の定食屋が、夜の部を終えます', n: '朝の部は続きます。最後の夜は、のれんを裏返しにして出すそうです。' },
  { hi: '2026-12-15', b: 'asobi', t: '卓球台が一台、となり町の公民館へ引っこします', n: '残った一台のまわりが広くなり、奥のピアノまで歩けるようになりました。' },
  { hi: '2026-12-11', b: 'oto', t: '編集長が、有給をとります', n: '電話は鳴りますが、だれも出ません。よい音の電話なので、そのまま鳴らしておきます。' },
];

// 一日のうち、だれもいない時間。0〜24の数で書く。日をまたぐものは2つに分ける
export const BASHO = [
  { id: 'shokudo', na: '宿の食堂', aki: [[22, 24], [0, 4]], hanashi: '最後の皿を下げてから、朝の卵が届くまで。雪の山だけが起きています。' },
  { id: 'pan', na: 'パン屋の棚', aki: [[4 + 1 / 3, 5 + 1 / 3]], kiji: 'pan', hanashi: '焼けたパンが、パチパチ鳴りながら冷めていく一時間。' },
  { id: 'taiikukan', na: '体育館', aki: [[5 + 2 / 3, 6.5]], kiji: 'taiikukan', hanashi: '朝練の子が来るまでの五十分。床はまだ冷たい。' },
  { id: 'kissa', na: '喫茶の窓ぎわ', aki: [[7, 8]], hanashi: 'いすは夜のうちに下ろしてあります。だれも座っていない席に、朝がいちばんに来ます。' },
  { id: 'biyoshitsu', na: '美容室', aki: [[8 + 1 / 6, 9]], hanashi: '鏡がたがいを映しています。いすの向きは、きのうの最後のお客さんのまま。' },
  { id: 'hanger', na: '古着屋', aki: [[9 + 1 / 6, 10]], kiji: 'hanger', hanashi: '月にいちど、服が全部洗濯に出ます。残るのはハンガーだけ。' },
  { id: 'sauna', na: '小屋のサウナ', aki: [[10 + 1 / 3, 11.5]], hanashi: 'まだ熱くありません。小さな窓の光が、下の段から順に当たります。' },
  { id: 'minato', na: '日曜の港', aki: [[12, 13.5]], kiji: 'minato', hanashi: '荷物が動かない日は、ワイヤーが風で鳴ります。' },
  { id: 'ring', na: 'ボクシングジム', aki: [[13 + 2 / 3, 15.5]], kiji: 'ring', hanashi: '夕方の練習まで、サンドバッグは少しも揺れません。' },
  { id: 'danwashitsu', na: '湖の談話室', aki: [[16, 17 + 1 / 3]], hanashi: '夕日が奥まで入る時間に、なぜかみんな散歩に出ています。' },
];

export const WASUREMONO = [
  { id: 'kaban', na: '革のかばん', t: '待合室のいすの横。中は空で、ポケットに切符が一枚。行きの分だけ使ってありました。' },
  { id: 'keito', na: '毛糸', t: '宿の四号室。だいだい色。編みかけの物は、持って帰ったようです。' },
  { id: 'saddle', na: '自転車のサドル', t: '川の土手。サドルだけです。本体の方を忘れたのかもしれません。' },
  { id: 'hon', na: '本が二冊', t: '布団の上。花がしおりになっていて、どちらも同じ章で止まっています。' },
  { id: 'isu', na: '飲みかけのお茶', t: '編集部。これは私たちのです。取材に出ているあいだに冷めました。' },
];

export const YOTEI = [
  { hi: '2027-01-16', t: '体育館をひらく朝', n: '五時四十分に鍵を開けます。上ばき持参。話すのは六時半から。' },
  { hi: '2027-01-25', t: '古着屋の、服がない日', n: 'ハンガーだけの店内を見られます。試着はできません。' },
  { hi: '2027-02-07', t: '日曜の港を聞く会', n: '集まって、すぐ離れます。一人ずつ別の場所で風を待ちます。' },
  { hi: '2027-02-13', t: 'パン屋の窓、一時間だけ', n: '外から見る会です。匂いはします。' },
  { hi: '2027-03-21', t: '湖の小屋びらき', n: '冬のあいだにだれが使ったか、みんなで当てます。' },
];

const WD = new Intl.DateTimeFormat('ja-JP', { weekday: 'short', timeZone: 'UTC' });
export const youbi = (iso: string) => WD.format(new Date(iso + 'T00:00:00Z'));
export const tsukihi = (iso: string) => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`;

// 写真はすべて CC0。Wikimedia Commons のファイル名
export const SHASHIN = [
  ['体育館', 'Sergej Majboroda（Poly Haven）', '07 Wrestling gym (Poly Haven).jpg'],
  ['港', 'Kopiersperre', 'Romania-cranes-1611969.jpg'],
  ['ハンガー', 'Christian Fregnan', 'Clothes hangers on railing (Unsplash).jpg'],
  ['古着', 'Kai Pilger', 'Tshirt.jpg'],
  ['ミシン', 'Annie Spratt', 'Antique sewing machine (Unsplash).jpg'],
  ['パンの棚', 'Clark Young', 'Loaves of Bread (Unsplash).jpg'],
  ['パン屋の台', 'Rhett Noonan', 'The Bakery (Unsplash).jpg'],
  ['リング', 'Sergej Majboroda（Poly Haven）', 'Basement boxing ring - Panorama (Poly Haven).jpg'],
  ['壁', 'Dimitrios Savva、Jarod Guest（Poly Haven）', 'Climbing gym – Panorama (Greg Zaal and Jarod Guest via Poly Haven).jpg'],
  ['赤い小屋', 'Cem Sagisman', 'Lyngen Alps, Norway (Unsplash).jpg'],
  ['船', 'Ian Simmonds', 'Mission Bay, San Francisco, United States (Unsplash).jpg'],
  ['コンテナ', 'Guillaume Bolduc', 'Shipping container pattern (Unsplash).jpg'],
  ['食堂', 'Raphael Schaller', 'Adventure in an empty hotel (Unsplash).jpg'], ['喫茶', 'The Anchor', 'Arched café windows (Unsplash).jpg'],
  ['美容室', 'Daderot', 'Hair salon - Arlington, MA.jpg'],
  ['サウナ', 'Ypsilon from Finland', 'Tamminiemi sauna interior.jpg'],
  ['談話室', 'Simon Rae', 'Simon Rae 2017-05-09 (Unsplash).jpg'],
  ['かばん', 'Erol Ahmed', 'Duffel bag on the floor next to a chair (9XiN0r2NWSM).jpg'],
  ['毛糸', 'Philip Estrada', 'Ball of orange yarn (Unsplash).jpg'],
  ['サドル', 'Alex Read', 'Eastbourne bicycle (Unsplash).jpg'],
  ['本', 'Annie Spratt', 'The smell of books (Unsplash).jpg'],
  ['お茶', 'Ryan Riggins', 'Ryan Riggins 2017-02-13 (Unsplash).jpg'],
];
