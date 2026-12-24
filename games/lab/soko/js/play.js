// 「動かす」と「町を歩く」: 操作キャラで歩き、近づいて話す。絵とせりふは全部 catalog.json から来る
// 舞台は1画面、地図は画面より広く、カメラが追う。ちがいは world() だけにまとめてある
const { walkable } = await import('./map.js' + new URL(import.meta.url).search);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const image = (src) => new Promise((ok, ng) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ng(Error(src)); m.src = src; });
const NEAR = 38, VW = 320, VH = 180, KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
let stop = null;
/** 歩き1周のどこか（0〜1）から、コマの番号を選ぶ。ms があれば、その長さの割合で分ける */
const stepOf = (a, u) => { if (!a.ms) return Math.floor(u * a.frames.length); let r = u * a.ms.reduce((x, y) => x + y, 0), n = 0; while (n < a.ms.length - 1 && r >= a.ms[n]) r -= a.ms[n++]; return n; };

/** 舞台か地図を、同じ形にそろえる: 広さ、入れるか、道順、背景と物の絵 */
function world(o, pic) {
  if (!o.map) { const free = (x, y) => x >= o.left && x <= o.right && y >= o.top && y <= o.bottom, fit = (v, a, b) => Math.max(a, Math.min(b, v)); return { ...o, w: VW, h: VH, speed: 52, free, route: (x, y, u, v) => [[fit(u, o.left, o.right), fit(v, o.top, o.bottom)]], ground: pic[o.back], over: o.fore && pic[o.fore], props: [], shots: [] }; }
  const m = o.map; return { ...o, ...m, w: o.w, h: o.h, speed: 88, ...walkable({ ...m, w: o.w, h: o.h }), ground: pic[m.ground], over: m.fore && pic[m.fore], atlas: pic[m.atlas] };
}

export async function show(M, cat, calm, onMap = false) {
  stop?.(); const ways = [...new Set(['style', ...cat.methods.map((m) => m.id)])], sprites = ways.flatMap((w) => cat.items.filter((i) => i.kind === 'sprite' && i.method === w)), talkOf = (s) => cat.items.find((i) => i.kind === 'talk' && i.char === s.char && i.style === s.style && i.method === s.method), method = (i) => { const m = cat.methods.find((q) => q.id === i.method); return m.id === 'edit' ? m.name : m.tag; }, keyOf = (i) => `${i.style}/${i.char}/${i.method}`;
  const areas = onMap ? cat.items.filter((i) => i.map).map((i) => ({ ...i, name: cat.methods.find((m) => m.id === i.method).name })) : cat.stages;
  const pic = Object.fromEntries(await Promise.all([...sprites.flatMap((s) => [s, talkOf(s)]).filter(Boolean).map((i) => i.sheet), ...areas.flatMap((g) => (g.map ? [g.map.ground, g.map.fore, g.map.atlas, g.img] : [g.back, g.fore])).filter(Boolean)].map(async (u) => [u, await image(u)])));
  const box = el('div', 'stage'), cv = el('canvas'), view = el('div', 'view'), name = el('span', 'place'), say = el('div', 'say'), who = el('b'), text = el('p'), hint = el('p', 'hint'), row = el('div', 'row'), bTalk = el('button', 'main', '話す'), bAct = el('button', '', 'しぐさ'), pick = el('div', 'cast');
  cv.width = VW; cv.height = VH; cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', '舞台。矢印キーで歩き、スペースで話す'); say.setAttribute('role', 'status'); say.append(who, text); for (const b of [bTalk, bAct]) b.type = 'button'; row.append(bTalk, bAct); const bMap = el('button', '', '全体図'); bMap.type = 'button'; bMap.setAttribute('aria-pressed', false); if (onMap) row.append(bMap);
  const stagePick = el('label', 'pick'), ss = el('select'); stagePick.append(el('span', '', onMap ? '地図の作り方' : '舞台'), ss); areas.forEach((g, n) => { const o = el('option', '', g.name); o.value = n; ss.append(o); }); if (areas.length > 1) row.append(stagePick);
  view.append(cv, name); box.append(view, say, row, hint); M.replaceChildren(el('p', 'rule', onMap ? '矢印キーか、行きたい所のタップで町を歩きます。住人に近づいて話しかけたり、「全体図」を押して行き先を選んだりできます。' : '矢印キーか、床のタップで歩きます。「話す」を押すと、近くの人のところへ行って話しかけます。'), box, el('h2', '', '動かす人を選ぶ'), pick);
  const g = cv.getContext('2d'); let stage, people = [], cam = [0, 0], plan = false, place = '', placeAt = 0, me, target = null, talk = null, last = 0, raf = 0, seed = 1; const held = new Set(), rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const actor = (i, x, y) => ({ i, x, y, dir: 1, t: rnd() * 2, walked: 0, moving: false, act: -1, line: 0 });
  let own = false;   // 舞台を自分で選んだら、人を替えても舞台は変えない
  const made = []; function set(n) { stage = made[n] ??= world(areas[n], pic); ss.value = n; plan = false; bMap.setAttribute('aria-pressed', false); }
  /** その人の世界の舞台があれば、そこへ移る */
  function home(i) { if (onMap) return; const n = cat.stages.findIndex((g) => g.style === i.style); if (!own && n >= 0) set(n); }
  /** 選んだ人が動く人になり、ほかから2人が舞台に立つ */
  function cast(i) { if (onMap) { castMap(i); return; } const k = sprites.indexOf(i), ring = [...sprites.slice(k + 1), ...sprites.slice(0, k)].filter((o) => o.method === i.method && o.char !== i.char), others = [...ring.filter((o) => o.style === i.style), ...ring.filter((o) => o.style !== i.style)].slice(0, stage.right - stage.left > 200 ? 2 : 1), mid = (stage.top + stage.bottom) / 2, tight = stage.right - stage.left < 100; end(); target = null; me = actor(i, tight ? stage.right - 8 : (stage.left + stage.right) / 2, stage.bottom - 6); people = [me, ...others.map((o, n) => { const p = actor(o, n ? stage.right - 34 : stage.left + (tight ? 6 : 34), mid + (n ? 4 : -4)); p.dir = n ? -1 : 1; return p; })]; for (const b of pick.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === keyOf(i)); idle(); }
  /** 地図: 住人は決まった場所に立つ。選んだ人が住人なら、その人だけ入口から歩き出す */
  function castMap(i) {   // 町と同じ作り方の人を優先し、いなければ画風だけお手本の人
    const keep = me && stage.free(me.x, me.y) && stage.reach(...stage.start)(me.x, me.y) && me.on === stage ? [me.x, me.y] : stage.start, who = (c) => { const L = sprites.filter((q) => q.char === c); return L.find((q) => q.method === stage.method) ?? L.find((q) => q.method === 'style') ?? L[0]; }; end(); target = null; me = actor(i, ...keep); me.on = stage;
    people = [me, ...stage.spots.filter((q) => q.char !== i.char && who(q.char)).map((q) => { const p = actor(who(q.char), ...q.at); p.dir = q.dir ?? 1; return p; })]; for (const b of pick.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === keyOf(i)); look(true); idle();
  }
  const look = (now) => { const to = [me.x - VW / 2, me.y - 24 - VH / 2].map((v, n) => clamp(v, 0, [stage.w - VW, stage.h - VH][n])); cam = now || calm ? to : cam.map((v, n) => v + (to[n] - v) * .16); };
  const far = (p) => Math.hypot(p.x - me.x, (p.y - me.y) * 1.2), close = (p) => p !== me && far(p) < NEAR + (p.i.w - 64) / 2 + (me.i.w - 64) / 2, near = () => people.filter(close).sort((a, b) => far(a) - far(b))[0];
  function idle() { const can = !!me.i.anims.act; bAct.disabled = !can; who.textContent = me.i.name; text.textContent = `${me.i.method === 'edit' ? 'Gemini の絵を加工したキャラです。' : method(me.i) + 'で描いたキャラです。'}${can ? '' : 'しぐさの動きはありません。'}${people.length > 1 ? 'だれかに近づいて話しかけてください。' : ''}`; hint.textContent = `矢印キー: 歩く　スペース: 話す${can ? '　X: しぐさ' : ''}`; }
  /** その人の横まで歩いて、着いたら話しかける */
  function walkTo(p) { const d = 26 * p.i.w / 64, L = [me.x < p.x ? -d : d, me.x < p.x ? d : -d].map((k) => [p.x + k, p.y]); go(...(L.find(([x, y]) => stage.free(x, y)) ?? L[0]), p); }
  function go(x, y, p = null) { const path = stage.route(me.x, me.y, x, y); target = path.length ? { path, p } : null; }
  function end() { talk = null; bTalk.textContent = '話す'; }
  function next(want) {   // want: 歩いて会いに行った相手。近くに別の人がいても、その人と話す
    if (talk && talk.shown < talk.full.length) { talk.shown = talk.full.length; text.textContent = talk.full; return; }
    plan = false; bMap.setAttribute('aria-pressed', false); const p = talk?.p ?? (want?.i ? want : near()); if (!p) { const q = people.filter((o) => o !== me).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (q) walkTo(q); return; }
    const t = talkOf(p.i); if (!t) { text.textContent = 'この人の会話絵は、まだありません。'; return; }
    if (talk && ++talk.count >= 3) { end(); idle(); return; }
    const L = t.lines[p.line++ % t.lines.length]; p.dir = me.x < p.x ? -1 : 1; me.dir = -p.dir; target = null; talk = { p, t, face: t.faces[L.face], full: L.text, shown: calm ? L.text.length : 0, at: performance.now(), count: talk?.count ?? 0 }; who.textContent = p.i.name; text.textContent = calm ? L.text : ''; bTalk.textContent = '次へ';
  }
  function act() { if (!talk && me.i.anims.act && me.act < 0) { me.act = 0; target = null; } }

  function draw(p) {
    const A = p.i.anims, a = p.act >= 0 ? A.act : p.moving ? A.walk : A.idle, L = a.frames, n = p.act >= 0 ? Math.min(L.length - 1, Math.floor(p.act * a.fps)) : p.moving ? stepOf(a, p.walked / a.stride % 1) : calm ? 0 : Math.floor(p.t * a.fps) % L.length, [fx, fy] = p.i.foot, x = Math.round(p.x), y = Math.round(p.y);
    g.fillStyle = 'rgba(8,10,18,.42)'; const r = Math.round(p.i.w * .2); for (let j = -2; j <= 2; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 2.6) ** 2)); g.fillRect(x - w, y + j, w * 2, 1); }
    g.save(); g.translate(x, y - fy); g.scale(p.dir, 1); g.drawImage(pic[p.i.sheet], p.i.frames.indexOf(L[n]) * p.i.w, 0, p.i.w, p.i.h, -fx, 0, p.i.w, p.i.h); g.restore();
  }
  /** 町の名前。入ったときだけ、少しのあいだ出す */
  function sign(now) { const q = stage.places?.find(({ at: [x, y, w, h] }) => me.x >= x && me.x < x + w && me.y >= y && me.y < y + h)?.name ?? ''; if (q !== place) { place = q; placeAt = now; if (q) name.textContent = q; } name.classList.toggle('on', !!q && !talk && !plan && now - placeAt < 2600); }
  const planBox = () => { const k = Math.min(VW / stage.w, VH / stage.h), w = Math.round(stage.w * k), h = Math.round(stage.h * k); return [Math.round((VW - w) / 2), Math.round((VH - h) / 2), w, h, k]; };
  function drawPlan(now) { const [x, y, w, h, k] = planBox(); g.fillStyle = '#0e1219'; g.fillRect(0, 0, VW, VH); g.imageSmoothingEnabled = true; g.drawImage(pic[stage.img], x, y, w, h); g.imageSmoothingEnabled = false; for (const p of [...people].reverse()) { const a = Math.round(x + p.x * k), b = Math.round(y + p.y * k), big = p === me && (calm || now % 800 < 500) ? 3 : 2; g.fillStyle = '#14181f'; g.fillRect(a - big - 1, b - big - 1, big * 2 + 2, big * 2 + 2); g.fillStyle = p === me ? '#ff6a4d' : '#fff0b8'; g.fillRect(a - big, b - big, big * 2, big * 2); } }
  function step(now) {
    raf = requestAnimationFrame(step); if (now - last < 30) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
    let [vx, vy] = [...held].reduce((a, k) => [a[0] + KEYS[k][0], a[1] + KEYS[k][1]], [0, 0]); if (vx || vy) target = null;
    if (!vx && !vy && target) { const [tx, ty] = target.path[0], dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy); if (d < 2.5) { target.path.shift(); if (!target.path.length) { const q = target.p; target = null; if (q && near()) next(close(q) ? q : null); } } else [vx, vy] = [dx / d, dy / d]; }
    if (talk && (held.size || target)) { end(); idle(); } me.moving = false;
    if ((vx || vy) && me.act < 0) { const k = Math.min(stage.speed * dt, target ? Math.hypot(target.path[0][0] - me.x, target.path[0][1] - me.y) : 1e9) / Math.hypot(vx, vy), sy = target ? 1 : .8, [x0, y0] = [me.x, me.y]; if (stage.free(x0 + vx * k, y0 + vy * k * sy)) { me.x += vx * k; me.y += vy * k * sy; } else if (vx && stage.free(x0 + vx * k, y0)) me.x += vx * k; else if (vy && stage.free(x0, y0 + vy * k * sy)) me.y += vy * k * sy; const d = Math.hypot(me.x - x0, me.y - y0); if (Math.abs(vx) > .1) me.dir = Math.sign(vx); me.moving = d > .01; me.walked += d; if (!me.moving) target = null; }
    for (const p of people) { p.t += dt; if (p.act >= 0) { p.act += dt; if (p.act > p.i.anims.act.frames.length / p.i.anims.act.fps + .5) p.act = -1; } }
    if (onMap) look(); if (plan) { drawPlan(now); sign(now); return; } const cx = Math.round(cam[0]), cy = Math.round(cam[1]); g.save(); g.translate(-cx, -cy); g.drawImage(stage.ground, cx, cy, VW, VH, cx, cy, VW, VH);
    const show = stage.props.filter((p) => p.x < cx + VW && p.x + p.w > cx && p.y < cy + VH && p.y + p.h > cy).map((p) => ({ y: p.base, p })); for (const o of [...show, ...people].sort((a, b) => a.y - b.y)) if (o.p) { const S = stage.shots[o.p.shot], [sx, sy] = S[calm ? 0 : Math.floor(now / 1000 * o.p.fps) % S.length]; g.drawImage(stage.atlas, sx, sy, o.p.w, o.p.h, o.p.x, o.p.y, o.p.w, o.p.h); } else draw(o);
    if (stage.over) g.drawImage(stage.over, cx, cy, VW, VH, cx, cy, VW, VH);
    const n = !talk && near(); if (n) { const y = Math.round(n.y - n.i.foot[1] + 4 + (calm ? 0 : Math.sin(now / 260) * 1.5)), x = Math.round(n.x); g.fillStyle = '#14181f'; g.fillRect(x - 7, y - 9, 14, 8); g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#fff0b8'; for (const k of [-4, -1, 2]) g.fillRect(x + k, y - 6, 2, 2); }
    g.restore(); if (onMap) sign(now);
    if (talk) {
      g.fillStyle = 'rgba(10,13,22,.62)'; g.fillRect(0, 0, 320, 180); const t = talk.t, f = talk.face, on = talk.shown < talk.full.length; if (on) { talk.shown = Math.min(talk.full.length, Math.floor((now - talk.at) / 45)); text.textContent = talk.full.slice(0, talk.shown); }
      const id = on && Math.floor(now / 110) % 2 ? f.open : !on && f.blink && !calm && now % 3400 < 130 ? f.blink : f.closed, x = talk.p.x < me.x ? 6 : 314 - t.w; g.save(); if (x > 100) { g.translate(320, 0); g.scale(-1, 1); } g.drawImage(pic[t.sheet], t.frames.indexOf(id) * t.w, 0, t.w, t.h, 6, 180 - t.h, t.w, t.h); g.restore();
      me.i.sheet && g.drawImage(pic[me.i.sheet], me.i.frames.indexOf(me.i.anims.idle.frames[0]) * me.i.w, 0, me.i.w, me.i.h, x > 100 ? 40 : 280 - me.i.w, 176 - me.i.foot[1], me.i.w, me.i.h);
    }
  }

  const size = () => { const z = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(box.clientWidth / 320, Math.max(180, innerHeight - 330) / 180) * z)) / z; cv.style.width = VW * k + 'px'; cv.style.height = VH * k + 'px'; say.style.width = row.style.width = VW * k + 'px'; };
  const down = (e) => { if (e.metaKey || e.ctrlKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYS) { held.add(k); if (plan) showPlan(false); e.preventDefault(); } else if (e.target.tagName !== 'BUTTON' && (k === ' ' || k === 'Enter')) { e.preventDefault(); if (!e.repeat) next(); } else if (k === 'x') act(); }, up = (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key), blur = () => held.clear();
  cv.addEventListener('pointerdown', (e) => { cv.focus({ preventScroll: true }); if (talk) { next(); return; } const r = cv.getBoundingClientRect(), sx = (e.clientX - r.x) / r.width * VW, sy = (e.clientY - r.y) / r.height * VH, B = plan && planBox(), x = B ? (sx - B[0]) / B[4] : sx + Math.round(cam[0]), y = B ? (sy - B[1]) / B[4] : sy + Math.round(cam[1]); if (B) { showPlan(false); const q = people.find((o) => o !== me && Math.hypot(o.x - x, o.y - y) < 24); q ? walkTo(q) : go(x, y); return; } const p = people.find((q) => q !== me && Math.abs(q.x - x) < 18 && y > q.y - 52 && y < q.y + 6); if (p) walkTo(p); else go(x, y); });
  const showPlan = (v) => { plan = v; bMap.setAttribute('aria-pressed', v); if (v) { target = null; if (talk) { end(); idle(); } } }; bMap.addEventListener('click', () => { showPlan(!plan); cv.focus({ preventScroll: true }); });
  bTalk.addEventListener('click', next); bAct.addEventListener('click', act); ss.addEventListener('change', () => { own = true; set(+ss.value); cast(me.i); });
  for (const w of ways) { const mine = sprites.filter((i) => i.method === w); if (!mine.length) continue; const sec = el('div', 'picks'); pick.append(el('h3', '', method(mine[0])), sec); for (const i of mine) { const b = el('button', 'who'), c = el('canvas'); c.width = i.w; c.height = i.h; c.style.width = i.w * 1.5 + 'px'; c.getContext('2d').drawImage(pic[i.sheet], -i.frames.indexOf(i.anims.idle.frames[0]) * i.w, 0); b.type = 'button'; b.dataset.k = keyOf(i); b.append(c, el('span', '', i.name)); b.addEventListener('click', () => { home(i); cast(i); cv.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); }); sec.append(b); } }
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur); addEventListener('resize', size); stop = () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); removeEventListener('resize', size); stop = null; };
  set(0); size(); cast(sprites[0]); raf = requestAnimationFrame(step); globalThis.sokoPlay = { leave: () => stop?.(), get me() { return me; }, get people() { return people; }, get talk() { return talk; }, get stage() { return stage; }, get cam() { return cam; } };
}
