<script>
  // 一日のどこかの時刻を選ぶと、そのとき留守の場所が出る
  import { onMount } from 'svelte';
  let { basho, base } = $props();
  let t = $state(5.75);
  const fmt = (h) => { const m = Math.round((h % 24) * 60); return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; };
  const spans = basho.flatMap((b, i) => b.aki.map(([a, z]) => ({ i, a, z }))).sort((x, y) => x.a - y.a);
  const inside = (s) => t >= s.a - 1e-6 && t < s.z;
  const now = $derived(spans.filter(inside));
  const next = $derived(spans.find((s) => s.a > t) ?? spans[0]);
  const at = $derived((now[0] ?? next).i);
  const b = $derived(basho[at]);
  const jikan = (b) => { const s = b.aki; return s.length > 1 ? `${fmt(s[0][0])}〜${fmt(s[1][1])}` : `${fmt(s[0][0])}〜${fmt(s[0][1])}`; };
  onMount(() => { const d = new Date(); t = Math.round((d.getHours() + d.getMinutes() / 60) * 12) / 12; });
</script>

<div class="nanji">
  <div class="e">
    {#each basho as x, i (x.id)}<img src={x.img.src} srcset={x.img.srcset} sizes="(max-width: 900px) 100vw, 58vw" alt={i === at ? x.na : ''} aria-hidden={i !== at} class:mieru={i === at} loading="lazy" decoding="async" />{/each}
  </div>
  <div class="hanashi" aria-live="polite">
    <p class="toki">{fmt(t)}</p>
    {#if now.length}
      <h3>{b.na}が、留守です。</h3>
      <p>{b.hanashi}</p>
      <p class="sub">{jikan(b)}{#if now.length > 1}　ほかに{now.slice(1).map((s) => basho[s.i].na).join('、')}も{/if}</p>
      {#if b.kiji}<p><a class="yomu" href="{base}kiji/{b.kiji}/">この留守を読む</a></p>{/if}
    {:else}
      <h3>どこにも、人がいます。</h3>
      <p>この時間に留守の場所はありません。つぎは{fmt(next.a)}、{basho[next.i].na}です。</p>
      <p><button type="button" onclick={() => (t = next.a)}>{fmt(next.a)}へ進める</button></p>
    {/if}
  </div>
  <div class="obi">
    <div class="michi" aria-hidden="true">{#each spans as s}<i class:on={inside(s)} style="left:{(s.a / 24) * 100}%;width:{((s.z - s.a) / 24) * 100}%"></i>{/each}</div>
    <input type="range" min="0" max={24 - 1 / 12} step={1 / 12} bind:value={t} aria-label="時刻" aria-valuetext={`${fmt(t)}、${now.length ? b.na : '留守の場所はない'}`} />
    <div class="me" aria-hidden="true">{#each [0, 6, 12, 18, 24] as h}<span style="left:{(h / 24) * 100}%">{h}時</span>{/each}</div>
  </div>
</div>

<style>
  .nanji { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: clamp(1.5rem, 4vw, 4rem) ; align-items: end; }
  .e { position: relative; aspect-ratio: 3 / 2; background: #0003; overflow: hidden; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .35s ease-out; }
  .mieru { opacity: 1; }
  .hanashi { min-height: 17.5rem; display: flex; flex-direction: column; justify-content: flex-end; }
  .toki { font-size: clamp(4rem, 9vw, 8.5rem); font-weight: 600; line-height: .9; margin: 0 0 1.25rem -.04em; font-variant-numeric: tabular-nums; letter-spacing: -.03em; }
  h3 { font-size: 1.5rem; margin: 0 0 .5rem; line-height: 1.4; }
  p { margin: 0 0 .75rem; } .sub { font-size: .875rem; }
  button, .yomu { font: inherit; font-weight: 600; color: inherit; background: none; border: 0; border-bottom: 2px solid; padding: .6rem 0; min-height: 44px; cursor: pointer; text-decoration: none; display: inline-block; }
  button, .yomu { transition: background-color .12s; } @media (hover: hover) { button:hover, .yomu:hover { background: #ffffff66; } } button:active, .yomu:active { background: #fff; }
  .obi { grid-column: 1 / -1; position: relative; padding-top: .5rem; }
  .michi { position: absolute; left: 14px; right: 14px; top: 1.45rem; height: 10px; background: #1b1b1b24; pointer-events: none; }
  .michi i { position: absolute; top: 0; bottom: 0; background: #14539b; opacity: .55; transition: opacity .2s; } .michi .on { opacity: 1; }
  input { appearance: none; display: block; position: relative; width: 100%; height: 44px; margin: 0; background: none; cursor: grab; touch-action: pan-y; }
  input::-webkit-slider-thumb { appearance: none; width: 28px; height: 44px; background: #1b1b1b; border: 0; border-radius: 0; box-shadow: inset 0 0 0 11px #1b1b1b, inset 0 0 0 20px #fff; }
  input::-moz-range-thumb { width: 28px; height: 44px; background: #1b1b1b; border: 0; border-radius: 0; }
  input:active { cursor: grabbing; }
  .me { position: relative; height: 1.5rem; margin: .25rem 14px 0; font-size: .8125rem; } .me span { position: absolute; white-space: nowrap; transform: translateX(-50%); } .me span:first-child { transform: none; margin-left: -14px; } .me span:last-child { transform: translateX(-100%); margin-left: 14px; }
  @media (max-width: 900px) { .nanji { grid-template-columns: minmax(0, 1fr); gap: 1.25rem; } .hanashi { min-height: 16rem; justify-content: flex-start; } .e { margin-inline: calc(var(--fuchi) * -1); } }
  @media (prefers-reduced-motion: reduce) { img, .michi i { transition: none; } }
</style>
