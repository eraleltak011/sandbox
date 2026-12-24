// 読み進めると、その場所の時計が進む。人が来る時刻で門が開く
export function tokei(root: ParentNode) {
  for (const el of root.querySelectorAll<HTMLElement>('.tokei')) {
    const body = el.parentElement!.querySelector<HTMLElement>('.honbun'); if (!body) continue;
    const s = +el.dataset.start!, e = +el.dataset.end!, tsuki = el.dataset.unit === 'tsuki';
    const b = el.querySelector('b')!, i = el.querySelector('i')!;
    let last = '', q = false;
    const draw = () => {
      q = false;
      const r = body.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .72 - r.top) / r.height)), v = s + (e - s) * p, end = p >= .995;
      const m = Math.round(v * 60), now = tsuki ? `${((Math.min(Math.floor(v), e) - 1) % 12) + 1}月` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
      const left = tsuki ? Math.ceil(e - v) : Math.round((e - v) * 60);
      const say = end ? '人が来ました' : tsuki ? `人が戻るまで ${left}か月` : `人が来るまで ${left}分`;
      if (now + say !== last) { b.textContent = now; i.textContent = say; last = now + say; }
      el.style.setProperty('--aki', String(end ? 2 : 0));
      el.classList.toggle('deru', r.top < innerHeight * .9 && r.bottom > innerHeight * .15);
    };
    const ask = () => { if (!q) { q = true; requestAnimationFrame(draw); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw();
  }
}
