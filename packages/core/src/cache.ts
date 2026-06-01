import type { CacheEntry } from './types';

export const CACHE_PREFIX = 'cache:';

export function cacheKey(
  url: string,
  blockId: string,
  targetLang: string,
  provider: string,
): string {
  return `${CACHE_PREFIX}${url}::${blockId}::${targetLang}::${provider}`;
}

export function parseCacheEntry(raw: unknown, now = Date.now()): string | null {
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && 'v' in raw && 'exp' in raw) {
    const entry = raw as CacheEntry;
    if (entry.exp > now) return entry.v;
  }
  return null;
}

export function makeCacheEntry(value: string, ttlDays: number): CacheEntry {
  return {
    v: value,
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
  };
}
