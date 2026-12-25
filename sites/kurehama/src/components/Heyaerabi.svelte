<script lang="ts">
  // お部屋えらび。日にち、人数、お部屋のどれを替えても、写真、値段、空き、ボタン、一覧が一緒に変わる
  import { onMount, tick } from 'svelte';
  import { slide } from 'svelte/transition';
  import { kyo, tasu, hinoiri, ji, YOBI } from '../lib/hi';
  import { aki } from '../lib/aki';
  import { oboe, oboeru } from '../lib/oboe';
  import { yen, type Heya } from '../lib/heya';
  import { mon } from '../lib/logo.json';
  type H = Omit<Heya, 'body' | 'line'>;
  let { heya, r }: { heya: H[]; r: string } = $props();
  const KAN = [['本館', 'honkan', '昭和六年から'], ['新館', 'shinkan', '七階から上、全室が海向き']];

  let k = $state<ReturnType<typeof kyo> | null>(null), n = $state('0'), nin = $state('2'), ima = $state(heya[0].no), mai = $state(0), ugoku = $state(false);
  let card: HTMLDialogElement;
  const hizuke = (i: number) => { const t = tasu(k!, i); return `${t.m}月${t.d}日（${YOBI[t.w]}）`; };
  const hiraite = $derived(heya.filter((h) => h.nin >= +nin));
  const kazu = $derived(new Map(heya.map((h) => [h.no, k ? aki(h, tasu(k, +n)) : -1])));
  const tomareru = $derived(hiraite.filter((h) => kazu.get(h.no)! > 0).length);
  const erande = $derived(heya.find((h) => h.no === ima)!);
  const fuda = (h: H) => { const a = kazu.get(h.no)!; return a < 0 ? '' : !a ? '満室' : a <= 2 ? `残り${a}室` : '空きあり'; };
  /** 満室のとき、次に空く日 */
  const tsugi = (h: H) => { for (let x = +n + 1; x < 30; x++) if (aki(h, tasu(k!, x))) return x; for (let x = 0; x < 30; x++) if (aki(h, tasu(k!, x))) return x; return 0; };

  $effect(() => { if (k) oboeru(n, nin); });
  $effect(() => { ima; mai = 0; }); // お部屋を替えたら、1枚目から
  let x0 = 0, y0 = 0;
  const nade = (e: TouchEvent) => { const x = e.changedTouches[0].clientX - x0, y = e.changedTouches[0].clientY - y0; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.4) { e.preventDefault(); mai = 1 - mai; } };
  $effect(() => { if (hiraite.length && !hiraite.includes(erande)) ima = hiraite[0].no; });

  const erabu = async (no: string, e?: MouseEvent) => {
    const b = e?.currentTarget as HTMLElement | undefined, y = b?.getBoundingClientRect().top; ima = no; await tick();
    if (b && y !== undefined) scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' }); // スマホで、押した行が指の下から動かないように
  };
  const yomu = async () => {
    const a = location.hash.match(/^#aki-(\d+)-(\d)$/), h = location.hash.match(/^#h(\d+)$/);
    if (a) { n = String(Math.min(29, +a[1])); nin = a[2]; }
    if (h && heya.some((x) => x.no === h[1])) { ima = h[1]; if (erande.nin < +nin) nin = String(erande.nin); }
    if (a || h) { await tick(); document.getElementById(h && innerWidth <= 1000 ? `g${h[1]}` : 'aki')?.scrollIntoView(); }
  };
  onMount(() => { k = kyo(); [n, nin] = oboe(); ugoku = document.documentElement.classList.contains('ugoku'); yomu(); addEventListener('hashchange', yomu); return () => removeEventListener('hashchange', yomu); });
</script>

<div class="erabu" id="aki"><div class="haba">
  <label>お泊まりの日<select bind:value={n}>{#if k}{#each { length: 30 } as _, i}<option value={String(i)}>{hizuke(i)}{['今夜', '明日'][i] ?? ''}</option>{/each}{:else}<option value="0">今夜</option>{/if}</select></label>
  <label>お人数<select bind:value={nin}>{#each [1, 2, 3, 4, 5, 6] as i}<option value={String(i)}>{i}名</option>{/each}</select></label>
  <p aria-live="polite">{k ? `${hizuke(+n)}、${nin}名で泊まれるお部屋は${tomareru}つです` : '八つのお部屋があります'}</p>
</div></div>

<ul class="erabi haba">
  {#each KAN as [w, id, t]}
    <li class="kan" id={id}>{#if hiraite.some((h) => h.wing === w)}<h2 transition:slide={{ duration: ugoku ? 280 : 0 }}>{w}<small>{t}</small></h2>{/if}</li>
    {#each heya.filter((h) => h.wing === w) as h (h.no)}
      <li class="hito">
        {#if h.nin >= +nin}
          <button type="button" class="gyo" id={`g${h.no}`} class:koko={ima === h.no} class:man={kazu.get(h.no) === 0} aria-pressed={ima === h.no} aria-controls={`h${h.no}`} onclick={(e) => erabu(h.no, e)} transition:slide={{ duration: ugoku ? 280 : 0 }}>
            <img src={`${r}img/${h.img}-s.webp`} width="720" height="480" alt="" loading="lazy" /><b>{h.name}</b><span>{h.m2}平米、{h.mado}</span><em>{h.yen.toLocaleString('en-US')}<small>円</small></em><i class:sukunai={fuda(h) === '残り1室'}>{fuda(h)}</i>
          </button>
        {/if}
        <article class="heya" id={`h${h.no}`} class:ima={ima === h.no}>
          <div class="e" role="group" aria-label={`${h.name}の写真`} ontouchstart={(e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }} ontouchend={nade}>
            <button type="button" class="heyae te" class:kawatta={ima === h.no && mai === 1} data-miru={h.no} aria-label={`${h.name}の写真を大きく見る`}>
              {#each [[h.img, h.alt], [h.img + 'b', '']] as [i, a], j}<img class={j ? 'ura' : ''} src={`${r}img/${i}.webp`} srcset={`${r}img/${i}-s.webp 720w, ${r}img/${i}.webp 1344w`} sizes="(max-width:1000px) 100vw, 60vw" width="1344" height="896" alt={a} loading="lazy" decoding="async" />{/each}
            </button>
            {#each [['ok-m', '前の写真', 'M16 3 7 12l9 9'], ['ok-t', '次の写真', 'm8 3 9 9-9 9']] as [c, t, d]}<button type="button" class="oshi {c}" aria-label={t} onclick={() => (mai = 1 - mai)}><svg viewBox="0 0 24 24" aria-hidden="true"><path {d} /></svg></button>{/each}
            <p class="ok-k" aria-live="polite">{mai + 1} / 2</p>
          </div>
          <div class="n">
            <h3>{h.name}</h3>
            <dl><dt>眺め</dt><dd>{h.mado}</dd><dt>広さ</dt><dd>{h.m2}平米、{h.kai}</dd><dt>寝具</dt><dd>{h.bed}、定員{h.nin}名</dd><dt>備品</dt><dd>{h.mono.join('、')}</dd></dl>
            <div class="ne"><p><b>{h.yen.toLocaleString('en-US')}<small>円</small></b><span class:sukunai={fuda(h) === '残り1室'} class:man={!kazu.get(h.no)}>{fuda(h)}</span></p>
              {#if kazu.get(h.no) === 0}<button type="button" class="botan usui" onclick={() => (n = String(tsugi(h)))}>{hizuke(tsugi(h))}なら空いています</button>
              {:else}<button type="button" class="botan" onclick={() => card.showModal()}>この部屋に泊まる</button>{/if}</div>
          </div>
        </article>
      </li>
    {/each}
  {/each}
</ul>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class="card" aria-labelledby="card-h" bind:this={card} onclick={(e) => { if (e.target === card) card.close(); }}>
  <svg viewBox={mon.v} class="mon" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d={mon.d} /></svg><h2 id="card-h">ご宿泊の内容</h2>
  {#if k}{@const t = tasu(k, +n)}<dl><div><dt>お部屋</dt><dd>{erande.wing} {erande.name}</dd></div><div><dt>お泊まり</dt><dd>{hizuke(+n)}から1泊</dd></div><div><dt>お人数</dt><dd>{nin}名</dd></div><div><dt>チェックイン</dt><dd>{ji(hinoiri(t.y, t.m, t.d))}から（日の入り）</dd></div><div><dt>料金</dt><dd>{yen(erande.yen)}（朝食つき）</dd></div></dl>{/if}
  <p>このホテルは架空です。予約はされず、何も送りません。</p><button class="botan" type="button" onclick={() => card.close()}>とじる</button>
</dialog>
