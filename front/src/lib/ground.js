// 背景の切りかえ。ゲームのセーブとは別の名前（top-bg）で覚える。ページを開いたときの当てはめは layouts/Site.astro の先頭の1行
const box = document.querySelector('.ground'), root = document.documentElement;
if (box) {
  const pick = (v) => { if (v) root.dataset.bg = v; else delete root.dataset.bg; };
  const show = () => { for (const i of box.querySelectorAll('input')) i.checked = i.value === (root.dataset.bg ?? ''); };
  show(); box.hidden = false;
  box.addEventListener('change', (e) => {
    const v = e.target.value; try { if (v) localStorage.setItem('top-bg', v); else localStorage.removeItem('top-bg'); } catch {}
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(() => pick(v)); else pick(v);
  });
  // 戻るボタンで来たときと、ほかのタブで変えたときもそろえる
  const sync = () => { try { pick(localStorage.getItem('top-bg')); } catch {} show(); };
  addEventListener('pageshow', (e) => e.persisted && sync()); addEventListener('storage', (e) => e.key === 'top-bg' && sync());
}
