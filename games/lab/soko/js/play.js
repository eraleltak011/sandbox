// 「動かす」: 場面を舞台に、操作キャラで歩き、近づいて話す。絵とせりふは全部 catalog.json から来る
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const image = (src) => new Promise((ok, ng) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ng(Error(src)); m.src = src; });
const NEAR = 38, SPEED = 52, KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
let stop = null;

export async function show(M, cat, calm) {
  stop?.(); const sprites = cat.items.filter((i) => i.kind === 'sprite'), talkOf = (s) => cat.items.find((i) => i.kind === 'talk' && i.char === s.char && i.style === s.style), method = (i) => cat.methods.find((m) => m.id === i.method).tag;
  const pic = Object.fromEntries(await Promise.all([...sprites.flatMap((s) => [s, talkOf(s)]).filter(Boolean).map((i) => i.sheet), ...cat.stages.flatMap((g) => [g.back, g.fore]).filter(Boolean)].map(async (u) => [u, await image(u)])));
  const box = el('div', 'stage'), cv = el('canvas'), say = el('div', 'say'), who = el('b'), text = el('p'), hint = el('p', 'hint'), row = el('div', 'row'), bTalk = el('button', 'main', '話す'), bAct = el('button', '', 'しぐさ'), pick = el('div', 'picks');
  cv.width = 320; cv.height = 180; cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', '舞台。矢印キーで歩き、スペースで話す'); say.setAttribute('role', 'status'); say.append(who, text); for (const b of [bTalk, bAct]) b.type = 'button'; row.append(bTalk, bAct);
  const stagePick = el('label', 'pick'), ss = el('select'); stagePick.append(el('span', '', '舞台'), ss); cat.stages.forEach((g, n) => { const o = el('option', '', g.name); o.value = n; ss.append(o); }); if (cat.stages.length > 1) row.append(stagePick);
  box.append(cv, say, row, hint); M.replaceChildren(el('p', 'rule', '矢印キーか、床のタップで歩きます。「話す」を押すと、近くの人のところへ行って話しかけます。'), box, el('h2', '', '動かす人を選ぶ'), pick);
  const g = cv.getContext('2d'); let stage, back, people = [], me, target = null, talk = null, last = 0, raf = 0, seed = 1; const held = new Set(), rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const actor = (i, x, y) => ({ i, x, y, dir: 1, t: rnd() * 2, walked: 0, moving: false, act: -1, line: 0 });
  function set(n) { stage = cat.stages[n]; back = pic[stage.back]; }
  /** 選んだ人が動く人になり、ほかから2人が舞台に立つ */
  function cast(i) { const k = sprites.indexOf(i), others = (stage.right - stage.left > 200 ? [1, 2] : [1]).map((d) => sprites[(k + d) % sprites.length]).filter((o, n, L) => o !== i && L.indexOf(o) === n), mid = (stage.top + stage.bottom) / 2; end(); target = null; me = actor(i, (stage.left + stage.right) / 2, stage.bottom - 6); people = [me, ...others.map((o, n) => { const p = actor(o, n ? stage.right - 34 : stage.left + 34, mid + (n ? 4 : -4)); p.dir = n ? -1 : 1; return p; })]; for (const b of pick.children) b.setAttribute('aria-pressed', b.dataset.k === `${i.style}/${i.char}`); idle(); }
  const near = () => people.filter((p) => p !== me && Math.hypot(p.x - me.x, (p.y - me.y) * 1.2) < NEAR + (p.i.w - 64) / 2 + (me.i.w - 64) / 2).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
  function idle() { who.textContent = me.i.name; text.textContent = `${method(me.i)}で描いたキャラです。${people.length > 1 ? 'だれかに近づいて話しかけてください。' : ''}`; hint.textContent = '矢印キー: 歩く　スペース: 話す　X: しぐさ'; }
  /** その人の横まで歩いて、着いたら話しかける */
  function walkTo(p) { target = { x: clamp(p.x + (me.x < p.x ? -26 : 26) * p.i.w / 64, stage.left, stage.right), y: p.y, talk: true }; }
  function end() { talk = null; bTalk.textContent = '話す'; }
  function next() {
    if (talk && talk.shown < talk.full.length) { talk.shown = talk.full.length; text.textContent = talk.full; return; }
    const p = talk?.p ?? near(); if (!p) { const q = people.filter((o) => o !== me).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0]; if (q) walkTo(q); return; }
    const t = talkOf(p.i); if (!t) { text.textContent = 'この人の会話絵は、まだありません。'; return; }
    if (talk && ++talk.count >= 3) { end(); idle(); return; }
    const L = t.lines[p.line++ % t.lines.length]; p.dir = me.x < p.x ? -1 : 1; me.dir = -p.dir; target = null; talk = { p, t, face: t.faces[L.face], full: L.text, shown: calm ? L.text.length : 0, at: performance.now(), count: talk?.count ?? 0 }; who.textContent = p.i.name; text.textContent = calm ? L.text : ''; bTalk.textContent = '次へ';
  }
  function act() { if (!talk && me.i.anims.act && me.act < 0) { me.act = 0; target = null; } }

  function draw(p) {
    const A = p.i.anims, a = p.act >= 0 ? A.act : p.moving ? A.walk : A.idle, L = a.frames, n = p.act >= 0 ? Math.min(L.length - 1, Math.floor(p.act * a.fps)) : p.moving ? Math.floor(p.walked / a.stride * L.length) % L.length : calm ? 0 : Math.floor(p.t * a.fps) % L.length, [fx, fy] = p.i.foot, x = Math.round(p.x), y = Math.round(p.y);
    g.fillStyle = 'rgba(8,10,18,.42)'; const r = Math.round(p.i.w * .2); for (let j = -2; j <= 2; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 2.6) ** 2)); g.fillRect(x - w, y + j, w * 2, 1); }
    g.save(); g.translate(x, y - fy); g.scale(p.dir, 1); g.drawImage(pic[p.i.sheet], p.i.frames.indexOf(L[n]) * p.i.w, 0, p.i.w, p.i.h, -fx, 0, p.i.w, p.i.h); g.restore();
  }
  function step(now) {
    raf = requestAnimationFrame(step); if (now - last < 30) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
    let [vx, vy] = [...held].reduce((a, k) => [a[0] + KEYS[k][0], a[1] + KEYS[k][1]], [0, 0]); if (vx || vy) target = null;
    if (!vx && !vy && target) { const dx = target.x - me.x, dy = target.y - me.y, d = Math.hypot(dx, dy); if (d < 2) { const go = target.talk; target = null; if (go) next(); } else [vx, vy] = [dx / d, dy / d]; }
    if (talk && (held.size || target)) { end(); idle(); } me.moving = false;
    if ((vx || vy) && me.act < 0) { const k = SPEED * dt / Math.hypot(vx, vy), nx = clamp(me.x + vx * k, stage.left, stage.right), ny = clamp(me.y + vy * k * .7, stage.top, stage.bottom), d = Math.hypot(nx - me.x, ny - me.y); if (Math.abs(vx) > .1) me.dir = Math.sign(vx); me.moving = d > .01; me.walked += d; if (!me.moving) target = null; me.x = nx; me.y = ny; }
    for (const p of people) { p.t += dt; if (p.act >= 0) { p.act += dt; if (p.act > p.i.anims.act.frames.length / p.i.anims.act.fps + .5) p.act = -1; } }
    g.drawImage(back, 0, 0); for (const p of [...people].sort((a, b) => a.y - b.y)) draw(p); if (stage.fore) g.drawImage(pic[stage.fore], 0, 0);
    const n = !talk && near(); if (n) { const y = Math.round(n.y - n.i.foot[1] + 4 + (calm ? 0 : Math.sin(now / 260) * 1.5)), x = Math.round(n.x); g.fillStyle = '#14181f'; g.fillRect(x - 7, y - 9, 14, 8); g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#fff0b8'; for (const k of [-4, -1, 2]) g.fillRect(x + k, y - 6, 2, 2); }
    if (talk) {
      g.fillStyle = 'rgba(10,13,22,.62)'; g.fillRect(0, 0, 320, 180); const t = talk.t, f = talk.face, on = talk.shown < talk.full.length; if (on) { talk.shown = Math.min(talk.full.length, Math.floor((now - talk.at) / 45)); text.textContent = talk.full.slice(0, talk.shown); }
      const id = on && Math.floor(now / 110) % 2 ? f.open : !on && f.blink && !calm && now % 3400 < 130 ? f.blink : f.closed, x = talk.p.x < me.x ? 6 : 314 - t.w; g.save(); if (x > 100) { g.translate(320, 0); g.scale(-1, 1); } g.drawImage(pic[t.sheet], t.frames.indexOf(id) * t.w, 0, t.w, t.h, 6, 180 - t.h, t.w, t.h); g.restore();
      me.i.sheet && g.drawImage(pic[me.i.sheet], me.i.frames.indexOf(me.i.anims.idle.frames[0]) * me.i.w, 0, me.i.w, me.i.h, x > 100 ? 40 : 280 - me.i.w, 176 - me.i.foot[1], me.i.w, me.i.h);
    }
  }

  const size = () => { const z = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(box.clientWidth / 320, Math.max(180, innerHeight - 330) / 180) * z)) / z; cv.style.width = 320 * k + 'px'; cv.style.height = 180 * k + 'px'; say.style.width = row.style.width = 320 * k + 'px'; };
  const down = (e) => { if (e.metaKey || e.ctrlKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYS) { held.add(k); e.preventDefault(); } else if (e.target.tagName !== 'BUTTON' && (k === ' ' || k === 'Enter')) { e.preventDefault(); if (!e.repeat) next(); } else if (k === 'x') act(); }, up = (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key), blur = () => held.clear();
  cv.addEventListener('pointerdown', (e) => { cv.focus({ preventScroll: true }); if (talk) { next(); return; } const r = cv.getBoundingClientRect(), x = (e.clientX - r.x) / r.width * 320, y = (e.clientY - r.y) / r.height * 180, p = people.find((q) => q !== me && Math.abs(q.x - x) < 18 && y > q.y - 52 && y < q.y + 6); if (p) walkTo(p); else target = { x: clamp(x, stage.left, stage.right), y: clamp(y, stage.top, stage.bottom) }; });
  bTalk.addEventListener('click', next); bAct.addEventListener('click', act); ss.addEventListener('change', () => { set(+ss.value); cast(me.i); });
  for (const i of sprites) { const b = el('button', 'who'), c = el('canvas'); c.width = i.w; c.height = i.h; c.style.width = i.w * 1.5 + 'px'; c.getContext('2d').drawImage(pic[i.sheet], -i.frames.indexOf(i.anims.idle.frames[0]) * i.w, 0); b.type = 'button'; b.dataset.k = `${i.style}/${i.char}`; b.append(c, el('span', '', i.name), el('small', '', method(i))); b.addEventListener('click', () => { cast(i); cv.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); }); pick.append(b); }
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur); addEventListener('resize', size); stop = () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); removeEventListener('resize', size); stop = null; };
  set(0); size(); cast(sprites[0]); raf = requestAnimationFrame(step); globalThis.sokoPlay = { leave: () => stop?.(), get me() { return me; }, get people() { return people; }, get talk() { return talk; } };
}
