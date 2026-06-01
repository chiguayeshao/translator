import { defineBackground } from 'wxt/utils/define-background';
import {
  cacheKey,
  DEFAULT_SETTINGS,
  makeCacheEntry,
  parseCacheEntry,
  type BgMessage,
  type BgResponse,
  type UserSettings,
} from '@translator/core';
import { translateBatch } from '@translator/providers';

const SETTINGS_KEY = 'userSettings';

async function loadSettings(): Promise<UserSettings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(stored[SETTINGS_KEY] as Partial<UserSettings> | undefined) };
}

async function saveSettings(partial: Partial<UserSettings>): Promise<UserSettings> {
  const current = await loadSettings();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

async function toggleTab(tabId: number): Promise<BgResponse> {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'TOGGLE' });
    return { ok: true };
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content-scripts/content.js'],
      });
      await chrome.tabs.sendMessage(tabId, { type: 'TOGGLE' });
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        error:
          e instanceof Error
            ? e.message
            : '无法在此页面翻译。请刷新普通网页（http/https）后重试',
      };
    }
  }
}

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((message: BgMessage, sender, sendResponse) => {
    (async () => {
      try {
        if (message.type === 'GET_SETTINGS') {
          sendResponse({ ok: true, settings: await loadSettings() } satisfies BgResponse);
          return;
        }
        if (message.type === 'SET_SETTINGS') {
          sendResponse({ ok: true, settings: await saveSettings(message.settings) } satisfies BgResponse);
          return;
        }
        if (message.type === 'TOGGLE_TAB') {
          const tabId = sender.tab?.id;
          if (!tabId) {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.id) {
              sendResponse({ ok: false, error: '没有活动标签页' } satisfies BgResponse);
              return;
            }
            sendResponse(await toggleTab(tab.id));
            return;
          }
          sendResponse(await toggleTab(tabId));
          return;
        }
        if (message.type === 'TRANSLATE_BATCH') {
          const settings = await loadSettings();
          const pageUrl = sender.tab?.url ?? 'unknown';
          const keys = message.blockIds.map((id) =>
            cacheKey(pageUrl, id, settings.targetLang, settings.provider),
          );
          const storageGet = await chrome.storage.local.get(keys);
          const out = new Array<string>(message.texts.length);
          const toFetch: { index: number; text: string; blockId: string }[] = [];

          message.texts.forEach((text, index) => {
            const hit = parseCacheEntry(storageGet[keys[index]]);
            if (hit) out[index] = hit;
            else toFetch.push({ index, text, blockId: message.blockIds[index] });
          });

          if (toFetch.length > 0) {
            const translated = await translateBatch(
              toFetch.map((x) => x.text),
              settings,
            );
            const writes: Record<string, ReturnType<typeof makeCacheEntry>> = {};
            toFetch.forEach((item, j) => {
              const text = translated[j] ?? '';
              out[item.index] = text;
              if (text) {
                writes[cacheKey(pageUrl, item.blockId, settings.targetLang, settings.provider)] =
                  makeCacheEntry(text, settings.cacheTtlDays);
              }
            });
            if (Object.keys(writes).length > 0) {
              await chrome.storage.local.set(writes);
            }
          }

          sendResponse({ ok: true, translations: out } satisfies BgResponse);
          return;
        }
      } catch (e) {
        sendResponse({
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        } satisfies BgResponse);
      }
    })();
    return true;
  });

  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-translate') return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    await toggleTab(tab.id);
  });
});
