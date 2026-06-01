import { sendToBackground, type UserSettings } from '@translator/core';

const statusEl = document.getElementById('status')!;

function setStatus(text: string, type: '' | 'error' | 'success' = '') {
  statusEl.textContent = text;
  statusEl.className = `status ${type}`.trim();
}

async function load() {
  const res = await sendToBackground({ type: 'GET_SETTINGS' });
  if (!res.ok || !res.settings) return;
  const s = res.settings;
  (document.getElementById('cacheTtlDays') as HTMLInputElement).value = String(s.cacheTtlDays);
  (document.getElementById('blockedDomains') as HTMLTextAreaElement).value =
    s.blockedDomains.join('\n');
  (document.getElementById('microsoftKey') as HTMLInputElement).value = s.microsoftKey;
  (document.getElementById('microsoftRegion') as HTMLSelectElement).value = s.microsoftRegion;
  (document.getElementById('llmBaseUrl') as HTMLInputElement).value = s.llmBaseUrl;
  (document.getElementById('llmApiKey') as HTMLInputElement).value = s.llmApiKey;
  (document.getElementById('llmModel') as HTMLInputElement).value = s.llmModel;
  (document.getElementById('showOnlyTranslation') as HTMLInputElement).checked =
    s.showOnlyTranslation;
}

function readForm(): Partial<UserSettings> {
  const blockedRaw = (document.getElementById('blockedDomains') as HTMLTextAreaElement).value;
  return {
    cacheTtlDays: Math.max(
      1,
      Number((document.getElementById('cacheTtlDays') as HTMLInputElement).value) || 7,
    ),
    blockedDomains: blockedRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean),
    microsoftKey: (document.getElementById('microsoftKey') as HTMLInputElement).value.trim(),
    microsoftRegion: (document.getElementById('microsoftRegion') as HTMLSelectElement).value,
    llmBaseUrl: (document.getElementById('llmBaseUrl') as HTMLInputElement).value.trim(),
    llmApiKey: (document.getElementById('llmApiKey') as HTMLInputElement).value.trim(),
    llmModel: (document.getElementById('llmModel') as HTMLInputElement).value.trim(),
    showOnlyTranslation: (document.getElementById('showOnlyTranslation') as HTMLInputElement)
      .checked,
  };
}

function saveOnChange() {
  void sendToBackground({ type: 'SET_SETTINGS', settings: readForm() }).then((r) => {
    setStatus(r.ok ? '已保存' : 'error' in r ? r.error : '保存失败', r.ok ? 'success' : 'error');
  });
}

[
  'cacheTtlDays',
  'blockedDomains',
  'microsoftKey',
  'microsoftRegion',
  'llmBaseUrl',
  'llmApiKey',
  'llmModel',
  'showOnlyTranslation',
].forEach((id) => {
  const el = document.getElementById(id);
  el?.addEventListener('change', saveOnChange);
  el?.addEventListener('blur', saveOnChange);
});

document.getElementById('exportSettings')!.addEventListener('click', async () => {
  const res = await sendToBackground({ type: 'GET_SETTINGS' });
  if (!res.ok || !res.settings) return;
  const { llmApiKey: _a, microsoftKey: _b, ...safe } = res.settings;
  const blob = new Blob([JSON.stringify({ ...safe, _note: 'Keys omitted' }, null, 2)], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'light-translate-settings.json';
  a.click();
  URL.revokeObjectURL(a.href);
  setStatus('已导出（不含 Key）', 'success');
});

document.getElementById('importSettings')!.addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const json = JSON.parse(await file.text()) as Partial<UserSettings>;
      delete (json as { _note?: string })._note;
      const res = await sendToBackground({ type: 'SET_SETTINGS', settings: json });
      setStatus(res.ok ? '已导入' : 'error' in res ? res.error : '失败', res.ok ? 'success' : 'error');
      await load();
    } catch {
      setStatus('JSON 无效', 'error');
    }
  };
  input.click();
});

void load();
