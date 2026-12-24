// 作品の記録を集める。1作品につき work.json が1つ（games/lab/<ID>/ か sites/<ID>/ の中）
import fs from 'node:fs'; import path from 'node:path';
export const ROOT = process.env.SANDBOX ?? path.resolve(process.cwd(), '..');
const KINDS = { game: { dir: 'games/lab/', list: 'prototypes.json', key: 'prototypes', verb: '遊ぶ' }, site: { dir: 'sites/', list: 'sites.json', key: 'sites', verb: '見る' } };
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const NEED = ['title', 'line', 'kind', 'thumb', 'pitch', 'stage', 'updated'];

export function load(type, root = ROOT) {
  const { dir, list, key, verb } = KINDS[type], at = path.join(root, dir), old = json(path.join(at, list)), out = [];
  const ids = fs.readdirSync(at).filter((id) => fs.existsSync(path.join(at, id, 'work.json'))), order = old[key].map((p) => p.id);
  for (const id of [...order, ...ids.filter((i) => !order.includes(i)).sort()]) {
    const prev = old[key].find((p) => p.id === id), mine = ids.includes(id) ? json(path.join(at, id, 'work.json')) : null;
    // 一覧の方だけに書き足された物も落とさない（記録が正。日付が新しい方の説明を使い、更新の記録は両方を合わせる）
    const newer = prev && mine && prev.updated > mine.updated, { url, thumb, id: _, ...rest } = prev ?? {};
    const w = { ...(mine ? { ...rest, ...mine, ...(newer ? rest : {}) } : { ...rest, thumb: thumb.slice(url.length) }) };
    const logs = [...(mine?.changelog ?? [])]; for (const c of (prev?.changelog ?? []).toReversed()) if (!logs.some((l) => l.text === c.text && l.date === c.date)) logs.unshift(c);
    if (logs.length) w.changelog = logs.map((l, i) => [l, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || a[1] - b[1]).map(([l]) => l);
    w.line ??= w.pitch?.split('。')[0]; w.kind ??= type === 'site' ? 'サイト' : 'ゲーム';
    const miss = NEED.filter((k) => !w[k]); if (miss.length) throw new Error(`${dir}${id}/work.json に ${miss.join('、')} がない`);
    if (!/^\d{4}-\d\d-\d\d$/.test(w.updated)) throw new Error(`${dir}${id}/work.json の updated は 2026-12-25 の形`);
    out.push({ id, type, ...w, verb: w.verb ?? verb, named: 'verb' in w, dir: `${dir}${id}/`, intro: fs.existsSync(path.join(at, id, 'shokai/index.html')) });
  }
  return out;
}
/** 見せる順。place の小さい順、place のない作品は新しい順でそのあと */
export const shown = (list) => list.toSorted((a, b) => (a.place ?? 999) - (b.place ?? 999) || b.updated.localeCompare(a.updated));

/** 試作室や前からの道具が読む一覧（prototypes.json と sites.json）を、記録から作る */
export function legacy(type, root = ROOT) {
  const { dir, list, key } = KINDS[type], old = json(path.join(root, dir, list));
  const hide = ['type', 'line', 'kind', 'place', 'news', 'pixel', 'named', 'dir', 'intro'];
  return { file: dir + list, data: { ...old, [key]: load(type, root).map((w) => { const { id, title, thumb, verb, ...r } = w; for (const k of hide) delete r[k]; if (r.changelog) r.changelog = r.changelog.map(({ say, ...c }) => c); const o = { id, title, url: `${id}/`, thumb: `${id}/${thumb}`, ...(w.named ? { verb } : {}), ...r }, was = Object.keys(old[key].find((p) => p.id === id) ?? {}); return Object.fromEntries([...new Set([...was, ...Object.keys(o)])].filter((k) => k in o).map((k) => [k, o[k]])); }) } };
}
