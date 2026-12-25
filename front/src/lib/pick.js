// 背表紙で選ぶ大きい表紙。送りそのものはブラウザの横スクロール。自動では動かさない
const box = document.querySelector('.pk-in');
if (box) {
  const track = box.querySelector('.pk-track'), sl = [...track.children], tabs = [...box.querySelectorAll('.pk-ix a')], say = [...box.querySelectorAll('.pk-p')], [pv, nx] = box.querySelectorAll('.pk-nx');
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), end = sl.length - 1, w = () => track.clientWidth, clip = (i) => Math.max(0, Math.min(end, i));
  let now = -1, aim = null;
  const mark = (i) => {
    if (i === now) return; now = i; [tabs, say].forEach((l) => l.forEach((e, k) => e.classList.toggle('on', k === i)));
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', k === i)); sl.forEach((s, k) => { s.tabIndex = k === i ? 0 : -1; });
    const f = document.activeElement; pv.hidden = !i; nx.hidden = i === end; if (f === pv && pv.hidden) nx.focus(); if (f === nx && nx.hidden) pv.focus(); // 端で消える矢印から、もう片方へ
  };
  // となりへは横にすべり、離れた1軒へは、間を飛ばしてその場で替わる
  const go = (i) => {
    const far = Math.abs(i - (aim ?? now)) > 1; aim = i; mark(i);
    if (calm.matches || !far) return track.scrollTo({ left: i * w(), behavior: calm.matches ? 'instant' : 'smooth' });
    track.scrollTo({ left: i * w(), behavior: 'instant' }); sl[i].firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  };
  let raf = 0; track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!w()) return; const i = clip(Math.round(track.scrollLeft / w())); if (aim === null) mark(i); else if (Math.abs(track.scrollLeft - aim * w()) < 2) aim = null; }); }, { passive: true });
  const step = (d) => go(clip(now + d)); pv.onclick = () => step(-1); nx.onclick = () => step(1);
  tabs.forEach((t, i) => { t.setAttribute('role', 'button'); t.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(i); }); t.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); go(i); } }); });
  box.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.altKey || e.metaKey || e.ctrlKey) return; e.preventDefault(); const t = tabs.includes(document.activeElement); step(d); if (t) tabs[now].focus(); });
  // 指やマウスで触ったら、行き先は触った人にまかせる
  track.addEventListener('pointerdown', () => { aim = null; }); track.addEventListener('wheel', () => { aim = null; }, { passive: true });
  let from = null, moved = false;
  track.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse' && !e.button) from = { x: e.clientX, s: track.scrollLeft, i: now }; });
  addEventListener('pointermove', (e) => { if (!from) return; const d = e.clientX - from.x; if (!moved && Math.abs(d) < 6) return; moved = true; track.classList.add('grab'); track.scrollLeft = from.s - d; });
  const drop = (e) => { if (!from) return; const f = from, d = e.clientX - f.x; from = null; if (!moved) return; aim = null; const i = clip(f.i + (Math.abs(d) > 60 ? -Math.sign(d) : 0)); mark(i); aim = i; track.scrollTo({ left: i * w(), behavior: calm.matches ? 'instant' : 'smooth' }); setTimeout(() => track.classList.remove('grab'), 450); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('resize', () => { if (!w()) return; aim = now; track.scrollTo({ left: now * w(), behavior: 'instant' }); }); // 幅が変わっても、選んだ1軒のまま

  // 開く。押した表紙が画面いっぱいに広がってから、サイトへ。開いた1軒は覚えておき、戻ったときに出す
  const keep = (id) => { try { sessionStorage.setItem('pick-sites', id); } catch {} };
  const open = (e, id, img) => {
    keep(id); if (calm.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !img?.complete) return;
    e.preventDefault(); const href = e.currentTarget.href, r = img.getBoundingClientRect(), g = img.cloneNode(); g.className = 'pk-grow'; g.removeAttribute('loading'); g.removeAttribute('sizes'); g.src = img.currentSrc; g.removeAttribute('srcset');
    const c = [Math.max(0, r.top), Math.max(0, innerWidth - r.right), Math.max(0, innerHeight - r.bottom), Math.max(0, r.left)], k = Math.max(innerWidth / r.width, innerHeight / r.height), s = [r.width * k, r.height * k];
    Object.assign(g.style, { width: `${s[0]}px`, height: `${s[1]}px`, left: `${(innerWidth - s[0]) / 2}px`, top: `${(innerHeight - s[1]) / 2}px` }); document.body.append(g);
    const dx = r.left + r.width / 2 - innerWidth / 2, dy = r.top + r.height / 2 - innerHeight / 2;
    const a = g.animate([{ transform: `translate(${dx}px,${dy}px) scale(${1 / k})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' });
    const leave = () => { location.href = href; }; a.finished.then(leave, leave);
  };
  track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  sl.forEach((s) => s.addEventListener('click', (e) => open(e, s.dataset.id, s.querySelector('img'))));
  say.forEach((p, i) => p.querySelector('.btn').addEventListener('click', (e) => open(e, sl[i].dataset.id, sl[i].querySelector('img'))));
  document.querySelectorAll('.pk-all li').forEach((li) => li.firstElementChild.addEventListener('click', (e) => open(e, li.id, li.querySelector('img'))));
  // 「戻る」で前の画面がそのまま出てきたとき、広げた絵を片づける
  addEventListener('pageshow', (e) => { if (e.persisted) document.querySelectorAll('.pk-grow').forEach((g) => g.remove()); });
  mark(clip(Math.round(track.scrollLeft / (w() || 1))));
}
