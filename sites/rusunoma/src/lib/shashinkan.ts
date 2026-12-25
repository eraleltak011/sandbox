// 押した写真を、画面いっぱいで見る。戻るボタンでも閉じる。閉じたら、見ていた写真の所へ戻る
export function shashinkan(d: HTMLDialogElement) {
  const $ = <T extends Element>(s: string) => d.querySelector<T>(s)!;
  const obi = $<HTMLElement>('.obi'), cap = $('.cap'), kazu = $('.kazu'), mae = $<HTMLButtonElement>('.mae'), ato = $<HTMLButtonElement>('.ato'), motto = $<HTMLButtonElement>('.motto');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement;
  let moto: HTMLAnchorElement[] = [], ima = 0, saki = 0, rekishi = false;

  const kaku = () => {
    cap.textContent = moto[ima].dataset.cap ?? ''; kazu.textContent = `${ima + 1} / ${moto.length}`;
    mae.ariaDisabled = String(ima === 0); ato.ariaDisabled = String(ima === moto.length - 1);
  };
  const e = (i: number) => obi.children[i]?.querySelector('img') as HTMLImageElement;
  // 小さい写真が、そのまま大きくなったように見せる。できないブラウザでは、すぐ替わる
  const tsunagu = (from: HTMLElement, to: () => HTMLElement, f: () => void) => {
    if (calm.matches || !document.startViewTransition) return f();
    root.classList.add('hiraku'); from.style.viewTransitionName = 'ookiku';
    const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; f(); to().style.viewTransitionName = 'ookiku'; });
    t.finished.finally(() => { root.classList.remove('hiraku'); to().style.viewTransitionName = ''; });
  };
  const hiraku = (a: HTMLAnchorElement) => {
    moto = [...(a.closest('[data-narabi]') ?? a.parentElement!).querySelectorAll<HTMLAnchorElement>('[data-ookiku]')].filter((x) => x.offsetParent); ima = saki = moto.indexOf(a);
    d.classList.toggle('hitotsu', moto.length < 2);
    obi.replaceChildren(...moto.map((m, i) => {
      const f = document.createElement('figure'), s = m.querySelector('img')!, g = new Image(+m.dataset.w!, +m.dataset.h!);
      g.alt = s.alt; g.decoding = 'async'; g.loading = i === ima ? 'eager' : 'lazy'; g.style.background = i === ima ? `url("${s.currentSrc}") center/contain no-repeat` : ''; g.sizes = '100vw'; g.srcset = s.srcset; g.src = m.href; f.append(g); return f;
    }));
    tsunagu(m0(), () => e(ima), () => { d.showModal(); yoru(false); obi.scrollLeft = ima * obi.clientWidth; kaku(); obi.focus({ preventScroll: true }); });
    try { history.pushState({ ookiku: 1 }, ''); rekishi = true; } catch { rekishi = false; }
  };
  // もっと大きく: 今見えている大きさの2倍にして、指やマウスでずらして見る
  const yoru = (on: boolean, x = .5, y = .5) => {
    const g = e(ima), f = g?.parentElement; motto.ariaPressed = String(on); motto.querySelector('.yomi')!.textContent = on ? 'もとの大きさ' : 'もっと大きく';
    for (const o of obi.querySelectorAll<HTMLElement>('.yoru')) if (!on || o !== f) { o.classList.remove('yoru'); o.querySelector('img')!.style.width = ''; }
    if (!on || !f) { if (d.open && obi.contains(document.activeElement)) obi.focus({ preventScroll: true }); return; }
    const w = Math.min(g.clientWidth, g.clientHeight * g.naturalWidth / g.naturalHeight) * 2;
    f.classList.add('yoru'); g.style.width = `${w}px`; f.scrollTo((f.scrollWidth - f.clientWidth) * x, (f.scrollHeight - f.clientHeight) * y);
    f.tabIndex = -1; f.focus({ preventScroll: true }); // 矢印キーでもずらせるように
  };
  const m0 = () => moto[ima].querySelector('img')!;
  const shimau = () => {
    if (!d.open) return; const a = moto[ima], g = e(ima);
    tsunagu(g, () => a.querySelector('img')!, () => { d.close(); a.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); a.focus({ preventScroll: true }); });
    // 戻るボタンで閉じたとき、ブラウザが前の位置に戻したあとで、もう一度見える所へ
    setTimeout(() => a.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }), 60);
  };
  const tojiru = () => { if (rekishi) { rekishi = false; history.back(); } else shimau(); };
  const okuru = (n: number) => { yoru(false); saki = Math.max(0, Math.min(moto.length - 1, saki + n)); obi.scrollTo({ left: saki * obi.clientWidth, behavior: calm.matches ? 'instant' : 'smooth' }); };

  document.addEventListener('click', (ev) => {
    const a = (ev.target as Element).closest<HTMLAnchorElement>('[data-ookiku]');
    if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); hiraku(a);
  });
  addEventListener('popstate', () => { rekishi = false; shimau(); });
  obi.addEventListener('scroll', () => { const i = Math.round(obi.scrollLeft / obi.clientWidth); if (d.open && i !== ima && moto[i]) { ima = i; kaku(); } }, { passive: true });
  obi.addEventListener('scrollend', () => { saki = ima; });
  obi.addEventListener('click', (ev) => {
    const g = e(ima), r = g.getBoundingClientRect();
    if (g.parentElement!.matches('.yoru')) return yoru(false);
    // 写真の中の、押した場所。まわりの白い所なら閉じる
    const k = Math.min(r.width / +g.getAttribute('width')!, r.height / +g.getAttribute('height')!), w = +g.getAttribute('width')! * k, h = +g.getAttribute('height')! * k;
    const x = (ev.clientX - r.left - (r.width - w) / 2) / w, y = (ev.clientY - r.top - (r.height - h) / 2) / h;
    if (x < 0 || x > 1 || y < 0 || y > 1) tojiru(); else yoru(true, x, y);
  });
  motto.onclick = () => yoru(motto.ariaPressed !== 'true');
  addEventListener('resize', () => { if (!d.open) return; yoru(false); obi.scrollLeft = ima * obi.clientWidth; });
  mae.onclick = () => okuru(-1); ato.onclick = () => okuru(1); $<HTMLButtonElement>('.tojiru').onclick = tojiru;
  d.addEventListener('cancel', (ev) => { ev.preventDefault(); tojiru(); });
  d.addEventListener('keydown', (ev) => { if (ev.altKey || ev.metaKey || ev.ctrlKey || motto.ariaPressed === 'true') return; const n = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (n) { ev.preventDefault(); okuru(n); } });
}
