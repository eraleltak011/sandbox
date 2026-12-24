// 触った作品だけが動く。動画は触るまで読まない。スマホでは、指を止めている間に見えている1つだけ
export function preview(root, { onShow } = {}) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), hover = matchMedia('(hover:hover)'); let now = null;
  const stop = el => { el?.classList.remove('live'); const v = el?.querySelector('video'); if (v) { v.pause(); setTimeout(() => { if (!el.classList.contains('live')) v.currentTime = 0; }, 250); } };
  const show = el => { if (el === now) return; stop(now); now = el; onShow?.(el); if (!el || calm.matches) return; let v = el.querySelector('video'); const src = el.dataset.clip;
    if (!v && src) { v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, src }); v.setAttribute('aria-hidden', 'true'); v.style.objectPosition = el.dataset.at ?? ''; el.querySelector('.pic').append(v); }
    if (v) v.play().then(() => { if (now === el) el.classList.add('live'); }).catch(() => {}); else el.classList.add('live'); };
  const pick = e => e.target.closest?.('[data-work]');
  root.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') show(pick(e)); }); root.addEventListener('pointerleave', () => { if (hover.matches) show(null); });
  root.addEventListener('focusin', e => show(pick(e))); root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) show(null); });
  return { show, get now() { return now; } };
}
