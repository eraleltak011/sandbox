import { defineConfig } from 'astro/config';

// 公開先のURLの頭は、sites/tools/publish.mjs が SITE_BASE で渡す
export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  build: { assets: 'a', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
});
