import type { TranslateContext, UserSettings } from '@translator/core';
import { canUseProvider } from '@translator/entitlements';
import { googleProvider } from './google';
import { llmProvider } from './llm';
import { microsoftProvider } from './microsoft';
import type { ProviderSettings, TranslationProvider } from './types';

const providers: Record<string, TranslationProvider> = {
  google: googleProvider,
  microsoft: microsoftProvider,
  llm: llmProvider,
};

function toProviderSettings(settings: UserSettings): ProviderSettings {
  return {
    microsoftKey: settings.microsoftKey,
    microsoftRegion: settings.microsoftRegion,
    llmBaseUrl: settings.llmBaseUrl,
    llmApiKey: settings.llmApiKey,
    llmModel: settings.llmModel,
  };
}

export async function translateBatch(
  texts: string[],
  settings: UserSettings,
): Promise<string[]> {
  const ctx: TranslateContext = {
    sourceLang: settings.sourceLang,
    targetLang: settings.targetLang,
  };

  const id = settings.provider;
  if (!canUseProvider(id)) {
    throw new Error(`Provider ${id} not allowed`);
  }

  const provider = providers[id] ?? googleProvider;
  return provider.translateBatch(texts, ctx, toProviderSettings(settings));
}

export function getProvider(id: string): TranslationProvider | undefined {
  return providers[id];
}
