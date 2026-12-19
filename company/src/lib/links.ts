const project = 'https://github.com/Velvet-Project/velvet';
const tag = 'v0.5.0-beta.1';
export const release = {
  tag,
  published: '2026-12-18',
  notes: `${project}/releases/tag/${tag}`,
};

export const source = (path: string) => `${project}/blob/${tag}/${path}`;
export const installGuide = source('docs/install.md');

// A new release doesn't change the version shown in existing captures.
export const captureVersion = 'v0.5.0-beta.1';

export function href(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
