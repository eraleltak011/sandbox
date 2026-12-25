// 着替えの画面。左に鏡(前とうしろ)、右に服の見本。部位ごとに切り替え、押すと鏡の中で着替わる。
// 見本の絵は tools/wear_icons.py が焼いた1枚(assets/wear_icons.png)。色は服の絵と同じ枠の番号で、着ている色に替える
const TABS = { look: 'セット', top: '上着', in: 'インナー', bot: 'ズボン', shoe: '靴', hat: '帽子', acc: '小物' }, NONE = { top: '着ない', hat: 'かぶらない', acc: 'つけない' }, BACK = ['suka', 'kasa', 'disc', 'line'];
// 鏡のまわりの材質: [壁, 床, 枠]
const ROOM = { sangai: ['conc', 'conc', 'metal'], furugi: ['wood2', 'floor', 'brass'], home: ['wall', 'floor', 'wood'] }, MW = 140, MH = 124;

export function createCloset({ $, T, ITEM, SLOTS, idx, paint, need, mix, fitOf, icons, iconArt, clips, audio, calm, CW, CH }) {
  let trial = null, own = new Set(), shop = false, tab = 'top', sheet = null, map = null, ver = 0, last = '', shine = 9, t0 = 0;
  const box = $('closet'), grid = $('fitgrid'), tabs = $('fittabs'), IW = icons.w, IH = icons.h, el = (tag, cls = '') => { const e = document.createElement(tag); e.className = cls; return e; };
  const list = (slot) => T.CLOTHES.filter((c) => c.slot === slot && (own.has(c.id) || shop === (c.shop ?? 'furugi'))), looks = () => T.LOOKS.filter((l) => l.shop === shop);
  const same = (l) => SLOTS.every((k) => (l.wear[k] ?? null) === (trial[k] ?? null));

  /** 見本を1つ描く。cut は左右を切る幅 */
  function icon(cv, slot, c, k, cut = 0) {
    const n = icons.names.indexOf(c ? (slot === 'in' ? 'i_tee' : slot[0] + '_' + c.shape) : 'none'), w = { ...trial, [slot]: c?.id ?? null };
    paint(cv, iconArt, (n % icons.cols) * IW + cut, IW - cut * 2, IH, k, undefined, false, fitOf(w).map, Math.floor(n / icons.cols) * IH);
  }
  const figure = async (w) => { const f = fitOf(w); return [mix(await Promise.all(f.keys.map(need))), f.map]; };
  const cell = (n) => [(n % 8) * CW, (n >> 3) * CH];

  function drawTabs() {
    for (const b of tabs.children) { const s = b.dataset.slot; b.ariaPressed = String(s === tab); if (s !== 'look') icon(b.firstChild, s, ITEM[trial[s]], 1, 6); else if (sheet) { const [x, y] = cell(clips.idle[0]); paint(b.firstChild, sheet, x + 14, 44, 60, 1, undefined, false, map, y + 2); } }
  }
  function press() { for (const b of grid.children) b.ariaPressed = String(tab === 'look' ? same(T.LOOKS[b.dataset.i]) : (trial[tab] ?? null) === (b.dataset.id || null)); }
  function say(name, note) { $('fitname').textContent = name; $('fitnote').textContent = note; }
  /** 鏡の中の人を着替えさせる。早く押しても、最後の1つだけを映す */
  async function wear() { const v = ++ver; drawTabs(); press(); const [s, m] = await figure(trial); if (v !== ver || !trial) return; sheet = s; map = m; last = ''; shine = 0; drawTabs(); tick(t0); }

  function rack() {
    grid.className = tab === 'look' ? 'look' : ['shoe', 'hat', 'acc'].includes(tab) ? 'shelf' : ''; grid.ariaLabel = TABS[tab]; const out = [];
    if (tab === 'look') for (const l of looks()) {
      const b = el('button'), cv = el('canvas'), n = el('span'); b.type = 'button'; b.dataset.i = T.LOOKS.indexOf(l); n.textContent = l.name; b.append(cv, n); cv.style.height = '204px'; cv.style.width = '96px'; out.push(b);
      figure(l.wear).then(([s, m]) => { const [x, y] = cell((BACK.includes(ITEM[l.wear.top]?.shape) ? clips.browse : clips.idle)[0]); paint(cv, s, x + 12, 48, 102, 2, undefined, false, m, y); }).catch(() => {});
      b.addEventListener('click', () => { audio.shot('flip'); trial = { ...l.wear }; say(l.name, l.note); wear(); });
    } else for (const c of [...(NONE[tab] ? [null] : []), ...list(tab)]) {
      const b = el('button', shop && c && own.has(c.id) ? 'own' : ''), cv = el('canvas'), name = c?.name ?? NONE[tab]; b.type = 'button'; b.dataset.id = c?.id ?? ''; b.ariaLabel = name + (b.className ? '、手持ち' : ''); b.title = name; icon(cv, tab, c, 2); b.append(cv); out.push(b);
      b.addEventListener('click', () => { audio.shot('flip'); trial[tab] = c?.id ?? null; say(name, c?.note ?? { top: T.WEAR.bare, hat: T.WEAR.nohat, acc: T.WEAR.noacc }[tab]); wear(); });
    }
    grid.replaceChildren(...out); grid.scrollTop = 0; press(); grid.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  }
  function go(s) { tab = s; rack(); drawTabs(); const c = ITEM[trial[s]], l = s === 'look' && looks().find(same); if (s === 'look') say(l ? l.name : '店のおすすめ', l ? l.note : T.WEAR.look); else say(c?.name ?? NONE[s] ?? '', c?.note ?? ''); }

  /** 鏡と、その前に立つ人。人はうしろ向きに立ち、鏡に前が映る */
  function tick(t) {
    const dt = t - t0; t0 = t; if (!trial || !sheet) return; if (shine < 1) shine += Math.min(0.1, Math.max(0, dt)) * 2.6; const f = calm.matches ? 0 : Math.floor(t * 2.4) % 4, sh = calm.matches ? 9 : shine, key = f + '/' + (sh < 1 ? sh : 1); if (key === last) return; last = key;
    const d = new Uint8Array(MW * MH), [wall, floor, frame] = ROOM[shop || 'home'], put = (x, y, m, l) => { d[y * MW + x] = idx(m, Math.max(0, Math.min(4, l))); }, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const q = (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16, lit = y < 104 ? 1.9 - Math.hypot(x - 66, (y - 10) * 0.8) / 70 : 2.1 - Math.hypot((x - 66) * 0.6, (y - 116) * 2) / 34; put(x, y, y < 104 ? wall : floor, Math.floor(lit + q * 0.5)); if (y === 103 || y === 104) put(x, y, 'black', 1); }
    const X0 = 74, X1 = 134, Y0 = 3, Y1 = 113;   // 鏡
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const e = Math.min(x - X0, X1 - x, y - Y0, Y1 - y); if (e < 3) put(x, y, frame, e === 0 ? 3 : e === 1 ? 2 : 0); else { const s = (x + y * 0.55) % 74; put(x, y, 'night', y > 100 ? 1 : (s > 20 && s < 27) || (s > 30 && s < 32) ? 1 : 0); } }
    for (let x = X0 + 2; x <= X1; x++) for (let k = 1; k < 4; k++) if (Y1 + k < MH) put(x, Y1 + k, 'black', 0);
    const man = (n, cx, cy, flip, clip) => { const [sx, sy] = cell(n); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const v = sheet.d[(sy + j) * sheet.w + sx + (flip ? CW - 1 - i : i)], x = cx - 36 + i, y = cy - 99 + j; if (!v || x < 0 || y < 0 || x >= MW || y >= MH || (clip && (x < X0 + 3 || x > X1 - 3 || y < Y0 + 3 || y > Y1 - 3))) continue; d[y * MW + x] = map[v]; } };
    man(clips.idle[0] + f, 104, 108, true, true);
    if (sh < 1) for (let y = Y0 + 3; y <= Y1 - 3; y++) for (let x = X0 + 3; x <= X1 - 3; x++) { const k = x + (y - Y0) * 0.5 - X0 - sh * 130; if (k > -9 && k < 0) { const i = y * MW + x, l = (d[i] - 1) % 5; d[i] += Math.min(2, 4 - l); } }   // 着替えると、鏡を光が走る
    for (let w = -14; w <= 14; w++) for (let j = -2; j <= 2; j++) if (Math.abs(w) < 15 - Math.abs(j) * 4) put(36 + w, 117 + j, 'black', 1);
    man(clips.browse[0], 36, 116, false, false);
    const k = innerWidth <= 760 || innerWidth <= innerHeight ? (innerHeight >= 1000 && innerWidth >= 460 ? 3 : 2) : innerWidth >= 1000 && innerHeight >= 440 ? 3 : 2; paint($('mirror'), { d, w: MW }, 0, MW, MH, k);
  }

  $('fitany').addEventListener('click', () => { audio.shot('flip'); const any = (a) => a[Math.floor(Math.random() * a.length)]; for (const s of SLOTS) { const L = list(s); trial[s] = NONE[s] && (!L.length || Math.random() < (s === 'top' ? 0.08 : 0.4)) ? null : any(L).id; } if (tab !== 'look') go(tab); say('おまかせ', SLOTS.map((s) => ITEM[trial[s]]?.name).filter(Boolean).slice(0, 3).join('、')); wear(); });
  // 矢印キー: となりの服、となりの部位へ
  box.addEventListener('keydown', (e) => {
    const row = e.target.closest?.('#fitgrid,#fittabs'), b = [...(row?.children ?? [])], i = b.indexOf(e.target); if (i < 0) return; const top = b[0].offsetTop, cols = Math.max(1, b.filter((q) => q.offsetTop === top).length), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key]; if (!d) return; e.preventDefault(); const n = b[i + d]; if (n && !n.hidden) { n.focus(); n.click(); }
  });
  tabs.append(...Object.entries(TABS).map(([s, name]) => { const b = el('button'), n = el('span'); b.type = 'button'; b.dataset.slot = s; n.textContent = name; b.append(el('canvas'), n); b.addEventListener('click', () => { audio.shot('flip', { gain: 0.5 }); go(s); }); return b; }));

  return {
    open(at, now, closet) {
      shop = at; trial = { ...now }; own = new Set(closet); sheet = null; box.hidden = false; $('fittitle').textContent = shop ? '試着する' : '着替える'; box.ariaLabel = $('fittitle').textContent; $('fitok').textContent = shop ? 'これを着て帰る' : 'これにする';
      for (const b of tabs.children) b.hidden = b.dataset.slot === 'look' ? !looks().length : NONE[b.dataset.slot] && b.dataset.slot !== 'top' && !list(b.dataset.slot).length;
      go(shop ? 'look' : 'top'); say(shop ? T.PLACE[shop] : T.PLACE.home, shop ? T.WEAR.shop : T.WEAR.home); wear(); tabs.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    },
    /** 閉じて、着ていた組を返す */
    close() { const t = trial; trial = sheet = null; ver++; box.hidden = true; grid.replaceChildren(); return t; },
    tick,
  };
}
