// 作品の記録を集める。1作品につき work.json が1つ（games/lab/<ID>/ か sites/<ID>/ の中）。作品のことは全部そこに書いてあり、ほかに一覧はない
import fs from 'node:fs'; import path from 'node:path';
export const ROOT = process.env.SANDBOX ?? path.resolve(process.cwd(), '..');
export const KINDS = {
  game: { dir: 'games/lab/', list: 'prototypes.json', key: 'prototypes', verb: '遊ぶ', stages: ['さわり心地', '遊べる形', '仕上げ'] },
  site: { dir: 'sites/', list: 'sites.json', key: 'sites', verb: '見る', stages: ['下書き', '見られる形', '仕上げ'] },
};
const NEED = ['title', 'line', 'kind', 'thumb', 'pitch', 'stage', 'updated'], DAY = /^\d{4}-\d\d-\d\d$/;

/** 記録の書きまちがい。なければ空 */
export function wrong(type, w) {
  const out = NEED.filter((k) => !w[k]).map((k) => `${k} がない`), { stages } = KINDS[type];
  if (w.updated && !DAY.test(w.updated)) out.push('updated は 2026-12-25 の形');
  if (w.opened && !/^\d{4}-\d\d-\d\d( \d\d:\d\d)?$/.test(w.opened)) out.push('opened は 2026-12-25 か 2026-12-25 14:30 の形');
  if (w.stage && !stages.includes(w.stage)) out.push(`stage は ${stages.join('、')} のどれか`);
  if (w.obi && !(Array.isArray(w.obi) && w.obi.length === 2 && w.obi.every((c) => /^#([\da-f]{3}|[\da-f]{6})$/i.test(c)))) out.push('obi は ["#地の色", "#字の色"]');
  for (const k of ['place', 'order']) if (k in w && typeof w[k] !== 'number') out.push(`${k} は数字`);
  if (w.changelog && !(Array.isArray(w.changelog) && w.changelog.every((c) => DAY.test(c?.date) && c.text))) out.push('changelog は date（2026-12-25 の形）と text の並び');
  return out;
}
/**
 * 全部の作品。足した順（order のある物、そのあとは opened の早い順）
 * broken に配列を渡すと、記録のこわれた作品を飛ばして、わけをそこへ入れる。渡さなければ、そこで止まる
 */
export function load(type, root = ROOT, broken = null) {
  const { dir, verb } = KINDS[type], at = path.join(root, dir), out = [];
  for (const id of fs.readdirSync(at).filter((id) => fs.existsSync(path.join(at, id, 'work.json')))) {
    let w, bad; try { w = JSON.parse(fs.readFileSync(path.join(at, id, 'work.json'), 'utf8')); bad = wrong(type, w); } catch (e) { bad = [e.message]; }
    if (bad.length) { const t = `${dir}${id}/work.json: ${bad.join('、')}`; if (!broken) throw new Error(t); broken.push(t); continue; }
    if (w.changelog) w.changelog = w.changelog.map((l, i) => [l, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || a[1] - b[1]).map(([l]) => l);
    out.push({ id, type, ...w, opened: 'order' in w ? '' : w.opened ?? w.changelog?.at(-1)?.date ?? w.updated, verb: w.verb ?? verb, named: 'verb' in w, dir: `${dir}${id}/`, intro: fs.existsSync(path.join(at, id, 'shokai/index.html')) });
  }
  return out.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.opened.localeCompare(b.opened) || a.id.localeCompare(b.id));
}
/** 見せる順。place の小さい順、place のない作品は新しい順でそのあと */
export const shown = (list) => list.toSorted((a, b) => (a.place ?? 999) - (b.place ?? 999) || b.updated.localeCompare(a.updated));

/** 試作室と前のトップが読む一覧（prototypes.json と sites.json）の中身。記録から作るだけで、リポジトリには入れない */
export function legacy(type, root = ROOT, broken = null) {
  const { dir, list, key, stages } = KINDS[type], hide = ['type', 'line', 'kind', 'place', 'order', 'opened', 'obi', 'news', 'pixel', 'named', 'dir', 'intro'];
  return { file: dir + list, data: { stages, [key]: load(type, root, broken).map((w) => {
    const { id, title, thumb, verb, ...r } = w; for (const k of hide) delete r[k];
    if (r.changelog) r.changelog = r.changelog.map(({ say, ...c }) => c);
    return { id, title, url: `${id}/`, thumb: `${id}/${thumb}`, ...(w.named ? { verb } : {}), ...r };
  }) } };
}
