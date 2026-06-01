import { sendToBackground, type UserSettings } from '@translator/core';

const statusEl = document.getElementById('status')!;
const enabled = document.getElementById('enabled') as HTMLInputElement;
const targetLang = document.getElementById('targetLang') as HTMLSelectElement;
const provider = document.getElementById('provider') as HTMLSelectElement;

function setStatus(text: string, type: '' | 'error' | 'success' = '') {
  statusEl.textContent = text;
  statusEl.className = `status ${type}`.trim();
}

async function load(): Promise<UserSettings> {
  const res = await sendToBackground({ type: 'GET_SETTINGS' });
  if (!res.ok) throw new Error('error' in res ? res.error : 'load failed');
  if (!res.settings) throw new Error('settings missing');
  return res.settings;
}

async function save(partial: Partial<UserSettings>) {
  const res = await sendToBackground({ type: 'SET_SETTINGS', settings: partial });
  if (!res.ok) {
    setStatus('error' in res ? res.error : '保存失败', 'error');
    return;
  }
  setStatus('已保存', 'success');
  window.setTimeout(() => setStatus(''), 1500);
}

void load()
  .then((s) => {
    enabled.checked = s.enabled;
    targetLang.value = s.targetLang;
    provider.value = s.provider;
    setStatus('就绪');
  })
  .catch((e) => setStatus(e instanceof Error ? e.message : '加载失败', 'error'));

enabled.addEventListener('change', () => void save({ enabled: enabled.checked }));
targetLang.addEventListener('change', () => void save({ targetLang: targetLang.value }));
provider.addEventListener('change', () =>
  void save({ provider: provider.value as UserSettings['provider'] }),
);

document.getElementById('togglePage')!.addEventListener('click', async () => {
  setStatus('翻译中…');
  const res = await sendToBackground({ type: 'TOGGLE_TAB' });
  if (!res.ok) {
    setStatus('error' in res ? res.error : '操作失败', 'error');
    return;
  }
  setStatus('已发送，请看页面右下角提示', 'success');
});

document.getElementById('showOriginal')!.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'CLEAR' });
    setStatus('已恢复原文', 'success');
  } catch {
    setStatus('请先打开并刷新一个普通网页', 'error');
  }
});

document.getElementById('openOptions')!.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});
