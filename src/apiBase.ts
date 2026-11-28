const rawBase =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE
    ? String((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE).replace(/\/+$/, '')
    : '';

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return rawBase ? `${rawBase}${normalized}` : normalized;
}
