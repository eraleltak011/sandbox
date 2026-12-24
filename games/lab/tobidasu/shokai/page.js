// 動画: 見えている間だけ流す。動きを減らす設定の人と、自動で流せない端末では、絵のまま
const $ = (s) => document.querySelector(s), v = $('video'), stop = $('#stop'), tall = matchMedia('(max-aspect-ratio:1/1)'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let want = !calm, seen = true, ok = false;
const src = () => { const n = tall.matches ? 'tall' : 'wide'; if (v.dataset.n === n) return; v.dataset.n = n; v.poster = `img/first-${n}.webp`; v.src = `${n}.mp4`; };
const label = () => { stop.hidden = false; stop.textContent = want ? '動画をとめる' : '動画を流す'; };
const run = async () => { if (!want || !seen || document.hidden) return v.pause(); src(); try { await v.play(); v.hidden = false; ok = true; } catch (e) { if (e.name === 'AbortError') return; if (!ok) v.hidden = true; want = false; } label(); };
stop.onclick = () => { want = !want; label(); run(); };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: .1 }).observe($('.film')); document.addEventListener('visibilitychange', run); tall.addEventListener('change', run); label(); run();

// 小窓: 12こまの絵を、押すたびに行ったり来たり
for (const b of document.querySelectorAll('.win')) {
  let f = 0, to = 0, id = 0; const show = () => { b.style.backgroundPosition = `${(f % 4) * 100 / 3}% ${(f >> 2) * 50}%`; };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { b.style.backgroundImage = `url(img/${b.dataset.s}.webp)`; o.disconnect(); } }, { rootMargin: '600px' }).observe(b); show();
  b.onclick = () => { to = to ? 0 : 11; b.setAttribute('aria-pressed', !!to); clearInterval(id); if (calm) { f = to; return show(); } id = setInterval(() => { f += Math.sign(to - f); show(); if (f === to) clearInterval(id); }, b.dataset.s === 'shizumu' ? 75 : 45); };
}
