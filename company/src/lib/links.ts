export const installGuide = 'https://github.com/Velvet-Project/velvet/blob/main/docs/install.md';

export function href(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
