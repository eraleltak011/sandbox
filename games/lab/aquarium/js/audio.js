// 効果音。最初の操作で始める。読み込めない音は黙って飛ばす（遊びは止めない）。
const LEVEL = 1.8; // 書き出した音は静かめなので全体を約7dB上げる
const VARIANTS = { dry_air: 1, sea_bed: 1, bloom: 1 };
const GAIN = { dry_air: 0.5, sea_bed: 0.0, fish_wake: 0.5, fish_strand: 0.35, jelly_on: 0.55, eel_stir: 0.6, eel_lunge: 0.7, home: 0.6, bloom: 0.7 };
export function createAudio(base) {
  let ac, out, muted = false; const buf = {}, beds = {}, last = {};
  const ext = new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3';
  async function load(id, n) {
    try { const r = await fetch(`${base}${id}_${String(n).padStart(2, '0')}.${ext}`); if (!r.ok) throw new Error(r.status); (buf[id] ??= [])[n - 1] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('音を読み込めません', id, n, e); }
  }
  async function start() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : LEVEL; out.connect(ac.destination); ac.resume();
    await Promise.all(Object.keys(GAIN).flatMap((id) => Array.from({ length: VARIANTS[id] || 3 }, (_, i) => load(id, i + 1))));
    for (const id of ['dry_air', 'sea_bed']) if (buf[id]?.[0]) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf[id][0]; s.loop = true; v.gain.value = 0; s.connect(v).connect(out); s.start(); beds[id] = v; }
  }
  function play(id, x = 288) {
    const list = buf[id]?.filter(Boolean); if (!ac || !list?.length) return;
    let i = Math.random() * list.length | 0; if (list.length > 1 && i === last[id]) i = (i + 1) % list.length; last[id] = i;
    const s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner(); s.buffer = list[i]; v.gain.value = GAIN[id]; p.pan.value = Math.max(-0.7, Math.min(0.7, (x - 288) / 340)); s.connect(v).connect(p).connect(out); s.start();
  }
  return {
    start, play,
    /** wet: 0（乾いた館内）〜1（海） */
    mix(wet) { if (!ac) return; const t = ac.currentTime; beds.dry_air?.gain.setTargetAtTime(0.55 * (1 - wet * 0.8), t, 0.4); beds.sea_bed?.gain.setTargetAtTime(0.05 + 0.4 * wet, t, 0.4); },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : LEVEL, ac.currentTime, 0.05); },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    get state() { return { ctx: ac?.state, loaded: Object.values(buf).flat().filter(Boolean).length }; },
  };
}
