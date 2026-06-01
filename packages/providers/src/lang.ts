/** Normalize locale tags for third-party APIs. */
export function normalizeGoogleLang(lang: string): string {
  const map: Record<string, string> = {
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-TW',
    en: 'en',
    ja: 'ja',
    ko: 'ko',
    auto: 'auto',
  };
  return map[lang] ?? lang.split('-')[0] ?? lang;
}

export function normalizeMicrosoftLang(lang: string): string {
  if (lang === 'auto') return '';
  const map: Record<string, string> = {
    'zh-CN': 'zh-Hans',
    'zh-TW': 'zh-Hant',
  };
  return map[lang] ?? lang;
}
