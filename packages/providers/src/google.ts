import type { TranslateContext } from '@translator/core';
import type { ProviderId } from '@translator/entitlements';
import { normalizeGoogleLang } from './lang';
import type { ProviderSettings, TranslationProvider } from './types';

const CHUNK = 1800;
const MAX_CONCURRENT = 4;

function splitTexts(texts: string[]): string[] {
  return texts.map((t) => (t.length > CHUNK ? t.slice(0, CHUNK) : t));
}

function parseGoogleResponse(data: unknown, fallback: string): string {
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Google 返回格式异常');
  }
  const segments = data[0] as Array<unknown>;
  const parts = segments
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('');
  return parts.trim() || fallback;
}

async function translateOne(text: string, ctx: TranslateContext): Promise<string> {
  const sl = normalizeGoogleLang(ctx.sourceLang);
  const tl = normalizeGoogleLang(ctx.targetLang);
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  url.searchParams.set('client', 'gtx');
  url.searchParams.set('sl', sl);
  url.searchParams.set('tl', tl);
  url.searchParams.set('dt', 't');
  url.searchParams.set('q', text);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Google 翻译失败 (${res.status})，请检查网络或稍后重试`);
  }
  const data = await res.json();
  return parseGoogleResponse(data, text);
}

async function translateGoogle(texts: string[], ctx: TranslateContext): Promise<string[]> {
  const parts = splitTexts(texts);
  const results: string[] = new Array(parts.length);
  let index = 0;

  async function worker() {
    while (index < parts.length) {
      const i = index++;
      results[i] = await translateOne(parts[i], ctx);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(MAX_CONCURRENT, parts.length) }, () => worker()),
  );
  return results;
}

export const googleProvider: TranslationProvider = {
  id: 'google' as ProviderId,
  translateBatch(texts, ctx, _settings) {
    return translateGoogle(texts, ctx);
  },
};
