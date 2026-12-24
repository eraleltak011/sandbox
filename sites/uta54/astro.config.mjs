import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDefaultJapaneseParser } from 'budoux';
// 文の切れ目だけで折れるように、組み立てのあとで <wbr> を入れる（読みこむ物は増えない）
const kire = loadDefaultJapaneseParser();
const orime = { name: 'orime', hooks: { 'astro:build:done': ({ dir }) => {
  const d = fileURLToPath(dir);
  for (const f of fs.readdirSync(d, { recursive: true })) if (String(f).endsWith('.html')) {
    const h = fs.readFileSync(d + f, 'utf8').replace(/<(p|dd|figcaption)\b[^>]*>[\s\S]*?<\/\1>/g, (m) => m.replace(/>([^<]{6,})</g, (_, t) => '>' + kire.parse(t).join('<wbr>').replaceAll('は<wbr>がき', 'はがき') + '<'));
    fs.writeFileSync(d + f, h);
  }
} } };
// 公開先のURLの頭は、sites/tools/publish.mjs が SITE_BASE で渡す
export default defineConfig({ base: process.env.SITE_BASE ?? '/', integrations: [orime], build: { assets: 'a', inlineStylesheets: 'never' }, devToolbar: { enabled: false } });
