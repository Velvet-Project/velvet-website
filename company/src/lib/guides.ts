import { installGuide, source } from './links';

export const guides = {
  'getting-started': {
    title: 'Sign in to Velvet Web',
    summary: 'Find your server address and choose the right sign-in option.',
    reference: installGuide + '#4-set-up-sign-in',
  },
  playback: {
    title: 'Find and play a video',
    summary: 'Browse portrait clips, resume a video or check a slow start.',
    reference: source('docs/release-0.5.0.md'),
  },
  sync: {
    title: 'Sync across devices',
    summary: 'Check where Velvet saves favorites, searches and watch progress.',
    reference: source('apps/server/docs/plugins/first-party-portfolio.md'),
  },
  'report-a-problem': {
    title: 'Report a problem',
    summary: 'Check what goes to your administrator and what to keep private.',
    reference: source('apps/server/docs/problem-reports.md'),
  },
  install: {
    title: 'Set up Velvet Server',
    summary: 'Run Server and Web on Linux with Docker Compose.',
    reference: source('deploy/compose/README.md'),
  },
  library: {
    title: 'Add and scan folders',
    summary: 'Sort videos into Scenes and Films and find missing titles.',
    reference: installGuide + '#organize-scenes-and-films',
  },
  stash: {
    title: 'Import from Stash',
    summary: 'Match folders and preview your import before applying it.',
    reference: source('apps/server/docs/stash-import.md'),
  },
  backups: {
    title: 'Back up and update Velvet',
    summary: 'Protect your catalog and check your library after an upgrade.',
    reference: installGuide + '#backups-and-restore',
  },
} as const;

export type Guide = keyof typeof guides;

export const guideGroups = [
  { title: 'Velvet Web', icon: 'web', slugs: ['getting-started', 'playback', 'sync', 'report-a-problem'] },
  { title: 'Velvet Server', icon: 'server', slugs: ['install', 'library', 'stash', 'backups'] },
] as const;
