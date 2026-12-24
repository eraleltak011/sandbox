// 案内文の順番を決める。読み終わる前に次の文で消さない。DOM には触れない（node でも動く）。
export function createHints(show) {
  const told = new Set(); let cur = null, queue = [];
  const need = (h) => Math.min(h.sec, 1.5 + h.text.length * 0.1);
  const put = (h) => { cur = h; show(h); };
  const next = () => { let h; while ((h = queue.shift()) && !h.still()) told.delete(h.id); put(h ?? null); };
  return {
    told,
    get idle() { return !cur; },
    /** level: 高いものが低いものへ割り込む。1以上は危険の知らせ、-1 は急がない案内。still: まだ伝える意味があるか。 */
    say(id, text, sec = 6, { level = 0, still = () => true } = {}) {
      if (told.has(id) || !still()) return;
      told.add(id); const h = { id, text, sec, level, still, seen: 0 }, unread = cur && cur.seen < need(cur);
      if (unread && level <= cur.level) { queue.push(h); queue.sort((a, b) => b.level - a.level); return; }
      // 割り込まれた文は、ふつうの案内なら後で出し直し、危険の知らせなら次の機会に出す。
      if (unread) { if (cur.level > 0) told.delete(cur.id); else queue.unshift({ ...cur, seen: 0 }); }
      put(h);
    },
    tick(dt) { if (!cur) return; cur.seen += dt; if (cur.seen >= cur.sec || (cur.seen >= need(cur) && (queue.length || !cur.still()))) next(); },
    clear() { queue = []; put(null); },
    reset() { told.clear(); queue = []; put(null); },
  };
}
