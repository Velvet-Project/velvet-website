const project = 'https://github.com/Velvet-Project/velvet';
const tag = 'v0.5.0-beta.1';
export const release = {
  tag,
  notes: `${project}/releases/tag/${tag}`,
};

export const source = (path: string) => `${project}/blob/${tag}/${path}`;
export const installGuide = source('docs/install.md');

// Only refresh cached walkthrough assets when the captures change.
export const captureVersion = 'v0.5.0-beta.1';

export function href(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
