export const normalizeUrl = (url: string): string => url.trim().replace(/\/+$/, '');

export const parseSyncLink = (text: string): { url: string; token?: string } => {
  const [url, token] = text.split('#');
  return token ? { url: normalizeUrl(url), token: token.trim() } : { url: text };
};
