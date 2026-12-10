import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  srcDir: './company/src',
  publicDir: './company/public',
  trailingSlash: 'always',
  site: process.env.SITE_URL || 'https://velvetproject.app',
  base: process.env.BASE_PATH || '/',
  markdown: { shikiConfig: { theme: 'github-dark' } },
  devToolbar: { enabled: false },
});
