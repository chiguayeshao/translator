import './styles/bilingual.css';
import { defineContentScript } from 'wxt/utils/define-content-script';
import {
  clearBlockError,
  collectBlocks,
  insertTranslation,
  removeAllTranslations,
  sendToBackground,
  showBlockError,
  type TextBlock,
} from '@translator/core';
import { FeatureGate } from '@translator/entitlements';

const ROOT_FLAG = '__lightTranslateMounted';

function isBlockedHost(hostname: string, blocked: string[]): boolean {
  return blocked.some(
    (d) => d && (hostname === d || hostname.endsWith(`.${d.replace(/^\./, '')}`)),
  );
}

function showToast(message: string, type: 'info' | 'error' | 'success' = 'info') {
  const id = 'light-translate-toast';
  let el = document.getElementById(id) as HTMLElement | null;
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.className = 'light-translate-toast';
    document.documentElement.appendChild(el);
  }
  el.dataset.type = type;
  el.textContent = message;
  el.classList.add('visible');
  window.clearTimeout((el as unknown as { _t?: number })._t);
  (el as unknown as { _t?: number })._t = window.setTimeout(() => {
    el?.classList.remove('visible');
  }, 3200);
}

type LightTranslateApi = {
  toggle: () => Promise<void>;
  clear: () => void;
};

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    const root = document.documentElement;
    const win = window as unknown as {
      __lightTranslate?: LightTranslateApi;
    };
    const alreadyMounted = (root as unknown as Record<string, boolean>)[ROOT_FLAG];

    let active = false;
    let blocks: TextBlock[] = [];
    let observer: IntersectionObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    const pending = new Set<string>();
    const translated = new Set<string>();

    async function getSettings() {
      const res = await sendToBackground({ type: 'GET_SETTINGS' });
      if (!res.ok) throw new Error('error' in res ? res.error : 'settings');
      if (!res.settings) throw new Error('settings missing');
      return res.settings;
    }

    async function translateBlocks(batch: TextBlock[]) {
      if (batch.length === 0) return;
      const ids = batch.map((b) => b.id);
      const texts = batch.map((b) => b.text);
      batch.forEach((b) => pending.add(b.id));

      const res = await sendToBackground({
        type: 'TRANSLATE_BATCH',
        blockIds: ids,
        texts,
      });

      batch.forEach((b) => pending.delete(b.id));

      if (!res.ok || !res.translations) {
        const err = !res.ok && 'error' in res ? res.error : '翻译失败';
        batch.forEach((b) => {
          showBlockError(b.element, err, () => void translateBlocks([b]));
        });
        showToast(err, 'error');
        return;
      }

      const settings = await getSettings();
      batch.forEach((b, i) => {
        const t = res.translations![i];
        if (!t) {
          showBlockError(b.element, '空译文', () => void translateBlocks([b]));
          return;
        }
        clearBlockError(b.element);
        translated.add(b.id);
        insertTranslation(b.element, t, settings.showOnlyTranslation);
      });
    }

    function scheduleVisible() {
      if (!active) return;
      const batchSize = FeatureGate.getMaxBatchSize();
      const visible = blocks.filter((b) => {
        const rect = b.element.getBoundingClientRect();
        return rect.top < window.innerHeight + 320 && rect.bottom > -320;
      });
      const todo = visible.filter((b) => !translated.has(b.id) && !pending.has(b.id));
      for (let i = 0; i < todo.length; i += batchSize) {
        void translateBlocks(todo.slice(i, i + batchSize));
      }
    }

    function watchDom() {
      mutationObserver?.disconnect();
      mutationObserver = new MutationObserver(() => {
        if (!active) return;
        void getSettings().then((s) => {
          const fresh = collectBlocks(document, s.targetLang);
          const known = new Set(blocks.map((b) => b.element));
          const added = fresh.filter((b) => !known.has(b.element));
          if (added.length === 0) return;
          blocks = [...blocks, ...added];
          added.forEach((b) => observer?.observe(b.element));
          scheduleVisible();
        });
      });
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    }

    async function enable() {
      const settings = await getSettings();
      if (isBlockedHost(window.location.hostname, settings.blockedDomains)) {
        showToast('当前域名在黑名单中', 'error');
        return;
      }

      blocks = collectBlocks(document, settings.targetLang);
      translated.clear();
      pending.clear();

      if (blocks.length === 0) {
        showToast('未识别到可翻译段落，请换一篇文章页面试试', 'error');
        active = false;
        return;
      }

      observer?.disconnect();
      observer = new IntersectionObserver(() => scheduleVisible(), {
        root: null,
        rootMargin: '360px 0px',
        threshold: 0,
      });
      blocks.forEach((b) => observer!.observe(b.element));
      watchDom();
      scheduleVisible();
      showToast(`已开启双语 · ${blocks.length} 段`, 'success');
    }

    function disable() {
      mutationObserver?.disconnect();
      mutationObserver = null;
      observer?.disconnect();
      observer = null;
      blocks = [];
      translated.clear();
      pending.clear();
      removeAllTranslations();
      showToast('已恢复原文', 'info');
    }

    async function toggle() {
      if (active) {
        active = false;
        disable();
        return;
      }
      active = true;
      try {
        await enable();
      } catch (e) {
        active = false;
        showToast(e instanceof Error ? e.message : '启动失败', 'error');
      }
    }

    win.__lightTranslate = {
      toggle,
      clear: () => {
        active = false;
        disable();
      },
    };

    chrome.runtime.onMessage.addListener((msg) => {
      if (msg?.type === 'TOGGLE') void win.__lightTranslate?.toggle();
      if (msg?.type === 'CLEAR') win.__lightTranslate?.clear();
    });

    if (alreadyMounted) return;
    (root as unknown as Record<string, boolean>)[ROOT_FLAG] = true;

    void (async () => {
      try {
        const s = await getSettings();
        if (s.enabled && !isBlockedHost(window.location.hostname, s.blockedDomains)) {
          active = true;
          await enable();
        }
      } catch {
        /* ignore */
      }
    })();
  },
});
