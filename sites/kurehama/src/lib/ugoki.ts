// 進むと動く物を、1つの目盛りでまとめて動かす
import { ji } from './hi';
const H = document.documentElement, ugoku = H.classList.contains('ugoku'), $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q);
const naosu = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sawaru = matchMedia('(hover:none)').matches;

// 表紙: 夕焼けから夜へ。前半で空が暮れ、後半で下の階から窓がつく
const butai = $('.butai'), men = $('.butai-n'), tokei = $('.tokei b'), kotoba = $('.tokei span');
addEventListener('iri', () => kureru(true));
let mae = -1;
const kureru = (mori = false) => {
  if (!butai || !men || !ugoku) return 1;
  const ue = Math.min(H.clientWidth <= 700 ? 100 : 72, innerHeight - men.offsetHeight); men.style.top = `${ue}px`;
  const p = naosu((ue - butai.getBoundingClientRect().top) / (butai.offsetHeight - men.offsetHeight));
  if (p === mae && !mori) return p; mae = p;
  const dan = Math.ceil(naosu((p - .5) / .4) * 9);
  butai.style.setProperty('--kure', String(naosu(p / .55))); butai.style.setProperty('--akari', dan ? `${100 - (28 + dan * 8)}%` : '100%');
  const iri = +(H.dataset.iri ?? 0); tokei?.parentElement!.classList.toggle('deta', p > .02); if (tokei && iri) { tokei.textContent = ji(iri + Math.round(p * 96)); kotoba!.textContent = p < .06 ? '日の入り' : dan < 1 ? '日が沈みました' : dan < 9 ? 'お部屋に灯りがつきます' : 'おかえりなさい'; }
  return p;
};

// 予約のバー: 元の場所を過ぎたら、画面の下に付いてくる
const basho = $('.uke-basho'), uke = $('.uketsuke');
const oi = (p: number) => {
  if (!basho || !uke) return;
  const ato = basho.classList.contains('ato'), on = ato ? scrollY > 160 : p >= 1 && basho.getBoundingClientRect().bottom < innerHeight - 1;
  if (on === uke.classList.contains('oi')) return;
  const a = uke.getBoundingClientRect().top; if (!ato) basho.style.minHeight = on ? `${basho.offsetHeight}px` : '';
  uke.classList.toggle('oi', on); H.classList.toggle('oi-ari', on);
  if (ugoku && on) { const z = uke.getBoundingClientRect(); uke.animate([{ transform: `translateY(${ato ? z.height : naosu(a - z.top, -160, z.height)}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.75,.2,1)' }); }
};

// 客室のページのスマホ: 日にちと人数をえらぶ所が、過ぎると画面の下に付いてくる
const erabu = $('.erabu');
const erabu2 = () => {
  if (!erabu) return; const on = H.clientWidth <= 700 && erabu.getBoundingClientRect().bottom < 60; if (on === erabu.classList.contains('shita')) return;
  erabu.style.height = on ? `${erabu.offsetHeight}px` : ''; erabu.classList.toggle('shita', on); H.classList.toggle('oi-ari', on);
  if (on && ugoku) erabu.firstElementChild!.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.75,.2,1)' });
};

// 出てくる物: 見出しは下から、写真は幕が上がるように。画面いっぱいの写真は進むほど開く
const deru = ugoku ? [...document.querySelectorAll<HTMLElement>('main h2, .maku, .tatemono')].filter((e) => !e.closest('dialog') && e.getBoundingClientRect().top > innerHeight * .9) : [];
for (const e of deru) e.classList.add('matsu-e');
document.querySelectorAll<SVGElement>('.tatemono .tomoru').forEach((e, i) => e.style.setProperty('--ato', `${(i * 37) % 23 * 70}ms`));
const hiroi = ugoku ? [...document.querySelectorAll<HTMLElement>('.hiraku')] : [];
const miseru = () => {
  for (let i = deru.length; i--;) if (deru[i].getBoundingClientRect().top < innerHeight * .88) deru.splice(i, 1)[0].classList.add('mieta');
  for (const e of hiroi) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) e.style.setProperty('--hiraki', String(1 - naosu((innerHeight - r.top) / Math.min(innerHeight * .8, r.height)))); }
};

// 頭のご案内: 線が、今いる所と、のせた所へすべる
const nav = $('.atama nav'), sen = $('.sen'), ima = [...document.querySelectorAll<HTMLElement>('[data-ima]')];
let koko: HTMLElement | null = nav?.querySelector('[aria-current]') ?? null, noseta: HTMLElement | null = null;
const hiku = () => { const a = noseta ?? koko; if (!sen) return; sen.style.opacity = a ? '1' : '0'; if (a) { sen.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth})`; } };
const doko = () => {
  if (!ima.length || !nav) return; const e = ima.filter((x) => x.getBoundingClientRect().top < innerHeight * .5).pop();
  const a = e && e.getBoundingClientRect().bottom > 0 ? nav.querySelector<HTMLElement>(`[data-u="${e.dataset.ima}"]`) : null;
  if (a !== koko) { koko?.classList.remove('koko'); a?.classList.add('koko'); koko = a; hiku(); }
};
nav?.addEventListener('pointerover', (e) => { noseta = (e.target as HTMLElement).closest('a'); hiku(); }); nav?.addEventListener('pointerleave', () => { noseta = null; hiku(); });
nav?.addEventListener('focusin', (e) => { noseta = e.target as HTMLElement; hiku(); }); nav?.addEventListener('focusout', () => { noseta = null; hiku(); });

// 上へ: 戻ろうとした時だけ出る
const ue = $('.ue'); let y0 = scrollY;
const modoru = () => { const y = scrollY; if (Math.abs(y - y0) > 6) { ue?.classList.toggle('deta', y < y0 && y > innerHeight * 1.5); H.classList.toggle('susumu', y > y0 && (!butai || butai.getBoundingClientRect().bottom < 100) && y > 160); y0 = y; } };
ue?.addEventListener('click', () => { scrollTo({ top: 0, behavior: ugoku ? 'smooth' : 'auto' }); $('.shirushi')?.focus({ preventScroll: true }); });

// 指で触る画面: まん中に来たお部屋の写真が、ひと息おいて別の角度に変わる
if (sawaru && ugoku) { const io = new IntersectionObserver((es) => { for (const e of es) { const b = e.target as HTMLElement; clearTimeout(+b.dataset.t!); if (e.isIntersecting) b.dataset.t = String(setTimeout(() => b.classList.add('kawatta'), 1300)); else b.classList.remove('kawatta'); } }, { rootMargin: '-22% 0px -22% 0px', threshold: .6 }); document.querySelectorAll('.heyae').forEach((b) => io.observe(b)); }

let matsu = 0; const mawasu = () => { matsu = 0; const p = kureru(); oi(p ?? 1); erabu2(); miseru(); doko(); modoru(); };
const yobu = () => { matsu ||= requestAnimationFrame(mawasu); };
addEventListener('scroll', yobu, { passive: true }); addEventListener('resize', () => { hiku(); yobu(); }); addEventListener('load', () => { hiku(); yobu(); }); document.fonts?.ready.then(hiku); hiku(); mawasu();
