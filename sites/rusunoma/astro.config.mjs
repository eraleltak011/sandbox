import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// 公開先のURLの頭は、sites/tools/publish.mjs が SITE_BASE で渡す
export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  integrations: [svelte()],
  build: { assets: 'a', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
});
