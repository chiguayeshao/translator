import { describe, expect, it, vi, beforeEach } from 'vitest';
import { sendToBackground } from './messages';

describe('sendToBackground', () => {
  beforeEach(() => {
    vi.stubGlobal('chrome', {
      runtime: {
        lastError: undefined,
        sendMessage: vi.fn((_msg: unknown, cb: (r?: unknown) => void) => {
          cb({ ok: true, settings: { targetLang: 'zh-CN' } });
        }),
      },
    });
  });

  it('returns response when background replies', async () => {
    const res = await sendToBackground({ type: 'GET_SETTINGS' });
    expect(res.ok).toBe(true);
  });

  it('surfaces lastError', async () => {
    vi.stubGlobal('chrome', {
      runtime: {
        lastError: { message: 'Could not establish connection' },
        sendMessage: vi.fn((_m: unknown, cb: (r?: unknown) => void) => cb(undefined)),
      },
    });
    const res = await sendToBackground({ type: 'GET_SETTINGS' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('connection');
  });
});
