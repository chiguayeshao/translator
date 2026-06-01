import { describe, expect, it, vi, afterEach } from 'vitest';
import { googleProvider } from './google';

describe('googleProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('parses standard Google response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [[['你好', 'Hello', null, null, 3]], null, 'en'],
      }),
    );

    const out = await googleProvider.translateBatch(
      ['Hello'],
      { sourceLang: 'auto', targetLang: 'zh-CN' },
      {
        microsoftKey: '',
        microsoftRegion: 'global',
        llmBaseUrl: '',
        llmApiKey: '',
        llmModel: '',
      },
    );
    expect(out).toEqual(['你好']);
  });

  it('throws on HTTP error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 429 }),
    );

    await expect(
      googleProvider.translateBatch(['Hi'], { sourceLang: 'auto', targetLang: 'zh-CN' }, {
        microsoftKey: '',
        microsoftRegion: 'global',
        llmBaseUrl: '',
        llmApiKey: '',
        llmModel: '',
      }),
    ).rejects.toThrow(/429/);
  });
});
