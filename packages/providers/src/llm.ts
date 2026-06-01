import type { TranslateContext } from '@translator/core';
import type { ProviderId } from '@translator/entitlements';
import type { ProviderSettings, TranslationProvider } from './types';

async function translateLlm(
  texts: string[],
  ctx: TranslateContext,
  baseUrl: string,
  apiKey: string,
  model: string,
): Promise<string[]> {
  if (!apiKey) throw new Error('LLM 需要 API Key');

  const joined = texts.map((t, i) => `[${i}]${t}`).join('\n---\n');
  const prompt = `Translate each numbered segment to ${ctx.targetLang}. Return ONLY a JSON array of strings in the same order. Source language: ${ctx.sourceLang}.\n\n${joined}`;

  const url = baseUrl.replace(/\/$/, '') + '/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: 'You are a precise translator. Output valid JSON only.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) throw new Error(`LLM failed: ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content?.trim() ?? '[]';
  const jsonMatch = raw.match(/\[[\s\S]*\]/);
  const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw) as string[];
  if (!Array.isArray(parsed) || parsed.length !== texts.length) {
    throw new Error('LLM 返回格式无效');
  }
  return parsed;
}

export const llmProvider: TranslationProvider = {
  id: 'llm' as ProviderId,
  translateBatch(texts, ctx, settings) {
    return translateLlm(texts, ctx, settings.llmBaseUrl, settings.llmApiKey, settings.llmModel);
  },
};
