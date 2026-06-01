import type { BgMessage, BgResponse } from './types';

export function sendToBackground(message: BgMessage): Promise<BgResponse> {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(message, (response: BgResponse | undefined) => {
        const err = chrome.runtime.lastError;
        if (err) {
          resolve({
            ok: false,
            error: err.message || '无法连接扩展后台，请刷新页面后重试',
          });
          return;
        }
        if (!response) {
          resolve({ ok: false, error: '扩展无响应，请重新加载扩展' });
          return;
        }
        resolve(response);
      });
    } catch (e) {
      resolve({
        ok: false,
        error: e instanceof Error ? e.message : '消息发送失败',
      });
    }
  });
}
