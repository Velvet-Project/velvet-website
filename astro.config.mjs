import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  output: 'static',
  srcDir: './company/src',
  publicDir: './company/public',
  trailingSlash: 'always',
  site: process.env.SITE_URL || 'https://velvetproject.app',
  base: process.env.BASE_PATH || '/',
  markdown: { shikiConfig: { theme: 'github-dark' } },
  devToolbar: { enabled: false },
  // Keep Starlight's prefetch script off company pages.
  prefetch: false,
  integrations: [
    starlight({
      title: 'Velvet Docs',
      disable404Route: true,
      credits: false,
      expressiveCode: { defaultProps: { wrap: true } },
      head: [
        { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' } },
        { tag: 'style', content: '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }' },
      ],
      customCss: ['./company/src/styles/docs.css'],
      components: {
        SiteTitle: './company/src/components/docs/SiteTitle.astro',
        Footer: './company/src/components/docs/Footer.astro',
      },
      social: [{ icon: 'github', label: 'Velvet on GitHub', href: 'https://github.com/Velvet-Project/velvet' }],
      sidebar: [
        { label: 'Overview', slug: 'docs' },
        { label: 'Watch videos', items: [
          'docs/getting-started', 'docs/playback', 'docs/verticals', 'docs/sync', 'docs/privacy', 'docs/native-apps',
        ] },
        { label: 'Run a server', items: [
          'docs/install', 'docs/advanced-setup', 'docs/library', 'docs/stash', 'docs/plugins', 'docs/backups',
        ] },
        { label: 'Help and reference', items: [
          'docs/troubleshooting', 'docs/report-a-problem', 'docs/developers', 'docs/releases',
        ] },
      ],
    }),
  ],
});
