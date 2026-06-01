import type { ProviderId } from '@translator/entitlements';
import type { TranslateContext } from '@translator/core';

export interface TranslationProvider {
  readonly id: ProviderId;
  translateBatch(texts: string[], ctx: TranslateContext, settings: ProviderSettings): Promise<string[]>;
}

export interface ProviderSettings {
  microsoftKey: string;
  microsoftRegion: string;
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;
}
