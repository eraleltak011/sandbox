/** その日の空き室の数。日付から決まる見本の数で、週末は少ない */
export function aki(h: { no: string; kazu: number }, t: { y: number; m: number; d: number; w: number }) {
  let x = +h.no * 7919 + t.y * 372 + t.m * 31 + t.d; x = Math.imul(x ^ (x >>> 7), 0x45d9f3b); x = Math.imul(x ^ (x >>> 13), 0x45d9f3b); const r = ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  return Math.min(h.kazu, Math.floor(r * (h.kazu + 1) * (t.w === 6 ? .75 : t.w === 5 ? .9 : 1.25)));
}
