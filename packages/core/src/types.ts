export interface TextBlock {
  id: string;
  text: string;
  element: Element;
}

export interface TranslateContext {
  sourceLang: string;
  targetLang: string;
}

export type ProviderKind = 'google' | 'microsoft' | 'llm';

export interface UserSettings {
  enabled: boolean;
  targetLang: string;
  sourceLang: string;
  provider: ProviderKind;
  microsoftKey: string;
  microsoftRegion: string;
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;
  showOnlyTranslation: boolean;
  /** Translation cache TTL in days */
  cacheTtlDays: number;
  /** Hostnames where extension does not run, e.g. "mail.google.com" */
  blockedDomains: string[];
}

export const DEFAULT_SETTINGS: UserSettings = {
  enabled: false,
  targetLang: 'zh-CN',
  sourceLang: 'auto',
  provider: 'google',
  microsoftKey: '',
  microsoftRegion: 'global',
  llmBaseUrl: 'https://api.openai.com/v1',
  llmApiKey: '',
  llmModel: 'gpt-4o-mini',
  showOnlyTranslation: false,
  cacheTtlDays: 7,
  blockedDomains: [],
};

export type BgMessage =
  | { type: 'TRANSLATE_BATCH'; texts: string[]; blockIds: string[] }
  | { type: 'GET_SETTINGS' }
  | { type: 'SET_SETTINGS'; settings: Partial<UserSettings> }
  | { type: 'TOGGLE_TAB' };

export type BgResponse =
  | { ok: true; translations?: string[]; settings?: UserSettings }
  | { ok: false; error: string };

export interface CacheEntry {
  v: string;
  exp: number;
}
