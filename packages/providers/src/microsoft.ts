import type { TranslateContext } from '@translator/core';
import { normalizeMicrosoftLang } from './lang';
import type { ProviderId } from '@translator/entitlements';
import type { ProviderSettings, TranslationProvider } from './types';

async function translateMicrosoft(
  texts: string[],
  ctx: TranslateContext,
  apiKey: string,
  region: string,
): Promise<string[]> {
  if (!apiKey) throw new Error('Microsoft Translator 需要 API Key');

  const endpoint =
    region === 'china'
      ? 'https://api.translator.azure.cn/translate'
      : 'https://api.cognitive.microsofttranslator.com/translate';

  const params = new URLSearchParams({
    'api-version': '3.0',
    to: normalizeMicrosoftLang(ctx.targetLang) || ctx.targetLang,
  });
  const from = normalizeMicrosoftLang(ctx.sourceLang);
  if (from) params.set('from', from);

  const headers: Record<string, string> = {
    'Ocp-Apim-Subscription-Key': apiKey,
    'Content-Type': 'application/json',
  };
  if (region !== 'china' && region !== 'global') {
    headers['Ocp-Apim-Subscription-Region'] = region;
  }

  const res = await fetch(`${endpoint}?${params}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(texts.map((text) => ({ text }))),
  });

  if (!res.ok) throw new Error(`Microsoft translate failed: ${res.status}`);
  const data = (await res.json()) as Array<{ translations: Array<{ text: string }> }>;
  return data.map((row, i) => row.translations[0]?.text ?? texts[i]);
}

export const microsoftProvider: TranslationProvider = {
  id: 'microsoft' as ProviderId,
  translateBatch(texts, ctx, settings) {
    return translateMicrosoft(texts, ctx, settings.microsoftKey, settings.microsoftRegion);
  },
};
