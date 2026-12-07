export const PUBLIC_LINKS = {
  news: (id: string) => `/tin-tuc/${encodeURIComponent(id)}`,
  event: (id: string) => `/su-kien?event=${encodeURIComponent(id)}`,
  document: (id: string) => `/van-ban?document=${encodeURIComponent(id)}`,
  contest: (id: string) => `/cuoc-thi?contest=${encodeURIComponent(id)}`,
};

export function officeHref(section = 'overview', id?: string) {
  if (section === 'overview') return '/workspace';
  return `/workspace?section=${section}${id ? `&id=${encodeURIComponent(id)}` : ''}`;
}
