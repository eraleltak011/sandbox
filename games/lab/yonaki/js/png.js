// PNG を自分で開く。canvas から読み戻すと、色を少しずらすブラウザ（追跡よけ）で絵が壊れるため。
// 読めるのは tools/ が書き出す形（8bit RGBA、フィルタなし）だけ
export async function loadPng(url) {
  const r = await fetch(url); if (!r.ok) throw Error(`${r.status} ${url}`); const b = new Uint8Array(await r.arrayBuffer()), v = new DataView(b.buffer); let i = 8, w = 0, h = 0; const id = [];
  while (i < b.length) { const n = v.getUint32(i), t = String.fromCharCode(...b.subarray(i + 4, i + 8)); if (t === 'IHDR') { w = v.getUint32(i + 8); h = v.getUint32(i + 12); if (b[i + 16] !== 8 || b[i + 17] !== 6) throw Error('RGBA の PNG ではない'); } if (t === 'IDAT') id.push(b.subarray(i + 8, i + 8 + n)); i += 12 + n; }
  const raw = new Uint8Array(await new Response(new Blob(id).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), rgba = new Uint8Array(w * h * 4), S = w * 4 + 1;
  for (let y = 0; y < h; y++) { if (raw[y * S]) throw Error('フィルタつきの PNG'); rgba.set(raw.subarray(y * S + 1, (y + 1) * S), y * w * 4); }
  return { w, h, rgba };
}
