import { defineConfig } from 'astro/config'; import svelte from '@astrojs/svelte';
export default defineConfig({ integrations: [svelte()], base: process.env.TOP_BASE ?? '/', build: { format: 'directory', assets: 'a', inlineStylesheets: 'never' }, devToolbar: { enabled: false }, vite: { build: { assetsInlineLimit: 0 } } });
