import { defineConfig } from 'astro/config';
// できるファイルは front/a/ に集める。ゲームやサイトのフォルダと名前がぶつからないように
export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  build: { format: 'directory', assets: 'front/a', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
});
