import { Readability } from '@mozilla/readability';
import { getAdapterForHost } from '@translator/site-adapters';
import type { TextBlock } from './types';

const BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td';
const BLOCK_TAGS = new Set(BLOCK_SELECTOR.split(',').map((s) => s.trim().toUpperCase()));

function simpleHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

function getMainRoot(doc: Document): Element {
  try {
    const clone = doc.cloneNode(true) as Document;
    const parsed = new Readability(clone).parse();
    const snippet = parsed?.textContent?.trim().slice(0, 100) ?? '';

    if (snippet.length >= 40) {
      const probe = snippet.slice(0, 50);
      const candidates = [
        ...doc.querySelectorAll('article'),
        ...doc.querySelectorAll('main'),
        ...doc.querySelectorAll('[role="main"]'),
      ];
      for (const el of candidates) {
        if (el.textContent?.includes(probe)) return el;
      }
      const divs = doc.querySelectorAll('div');
      let best: Element = doc.body;
      let bestScore = 0;
      const bodyLen = doc.body.textContent?.length ?? 0;
      divs.forEach((div) => {
        const t = div.textContent ?? '';
        if (t.includes(probe) && t.length > bestScore && t.length < bodyLen * 0.85) {
          bestScore = t.length;
          best = div;
        }
      });
      if (bestScore > 0) return best;
    }
  } catch {
    /* readability failed — fall through */
  }

  return (
    doc.querySelector('article') ??
    doc.querySelector('main') ??
    doc.querySelector('[role="main"]') ??
    doc.body
  );
}

function isVisible(el: Element): boolean {
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function shouldSkipText(text: string): boolean {
  const t = text.trim();
  if (t.length < 2) return true;
  if (/^[\d\s\p{P}]+$/u.test(t)) return true;
  return false;
}

/** Skip containers that wrap smaller block elements (avoid duplicate translations). */
function hasNestedBlock(el: Element): boolean {
  for (const child of el.children) {
    if (BLOCK_TAGS.has(child.tagName)) return true;
    if (hasNestedBlock(child)) return true;
  }
  return false;
}

export function isMostlyTargetLang(text: string, targetLang: string): boolean {
  const t = text.trim();
  if (!t) return true;
  if (targetLang.startsWith('zh')) {
    const cjk = (t.match(/[\u4e00-\u9fff]/g) ?? []).length;
    return cjk / t.length > 0.35;
  }
  if (targetLang.startsWith('en')) {
    const latin = (t.match(/[a-zA-Z]/g) ?? []).length;
    return latin / t.length > 0.5;
  }
  return false;
}

function collectFromSelector(
  root: Element,
  targetLang: string,
  adapterExclude?: string[],
): TextBlock[] {
  const blocks: TextBlock[] = [];
  const seen = new Set<string>();
  const nodes = root.querySelectorAll(BLOCK_SELECTOR);

  nodes.forEach((el, index) => {
    if (!(el instanceof HTMLElement)) return;
    if (!isVisible(el)) return;
    if (hasNestedBlock(el)) return;
    if (el.closest('nav, footer, aside, header, script, style, noscript, .translator-bilingual-line')) return;
    if (adapterExclude?.some((sel) => el.closest(sel))) return;

    const text = el.innerText?.trim() ?? '';
    if (shouldSkipText(text) || isMostlyTargetLang(text, targetLang)) return;

    const path = `${el.tagName}:${index}:${simpleHash(text.slice(0, 80))}`;
    if (seen.has(path)) return;
    seen.add(path);
    blocks.push({ id: path, text, element: el });
  });

  return blocks;
}

/** Fallback: direct child div/section with text but no block tags inside. */
function collectFallbackDivs(root: Element, targetLang: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  const seen = new Set<string>();

  root.querySelectorAll(':scope > div, :scope > section').forEach((el, index) => {
    if (!(el instanceof HTMLElement)) return;
    if (!isVisible(el) || hasNestedBlock(el)) return;
    const text = el.innerText?.trim() ?? '';
    if (text.length < 20 || shouldSkipText(text) || isMostlyTargetLang(text, targetLang)) return;
    const path = `DIV:${index}:${simpleHash(text.slice(0, 80))}`;
    if (seen.has(path)) return;
    seen.add(path);
    blocks.push({ id: path, text, element: el });
  });

  return blocks;
}

export function collectBlocks(doc: Document, targetLang: string): TextBlock[] {
  const adapter = getAdapterForHost(window.location.hostname);
  let root = getMainRoot(doc);
  if (adapter?.contentSelector) {
    const narrowed = doc.querySelector(adapter.contentSelector);
    if (narrowed) root = narrowed;
  }

  let blocks = collectFromSelector(root, targetLang, adapter?.excludeSelectors);
  if (blocks.length < 2) {
    blocks = [...blocks, ...collectFallbackDivs(root, targetLang)];
  }

  return blocks;
}

export const TRANSLATION_CLASS = 'translator-bilingual-line';
export const ERROR_CLASS = 'translator-bilingual-error';

export function showBlockError(el: Element, message: string, onRetry: () => void): void {
  const host = el as HTMLElement;
  let line = host.nextElementSibling;
  if (!line?.classList.contains(ERROR_CLASS)) {
    line = document.createElement('div');
    line.className = ERROR_CLASS;
    host.insertAdjacentElement('afterend', line);
  }
  const box = line as HTMLElement;
  box.textContent = '';
  const span = document.createElement('span');
  span.textContent = message;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '重试';
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    box.remove();
    onRetry();
  });
  box.append(span, btn);
}

export function clearBlockError(el: Element): void {
  const host = el as HTMLElement;
  const next = host.nextElementSibling;
  if (next?.classList.contains(ERROR_CLASS)) next.remove();
}

export function insertTranslation(
  el: Element,
  translation: string,
  showOnlyTranslation: boolean,
): void {
  const host = el as HTMLElement;
  if (!host.dataset.translatorId) {
    host.dataset.translatorId = simpleHash(host.innerText.slice(0, 40));
  }

  let line = host.nextElementSibling;
  if (!line?.classList.contains(TRANSLATION_CLASS)) {
    line = document.createElement('div');
    line.className = TRANSLATION_CLASS;
    host.insertAdjacentElement('afterend', line);
  }
  line.textContent = translation;

  if (showOnlyTranslation) {
    host.style.display = 'none';
  }
}

export function removeAllTranslations(doc: Document = document): void {
  doc.querySelectorAll(`.${TRANSLATION_CLASS}, .${ERROR_CLASS}`).forEach((n) => n.remove());
  doc.querySelectorAll('[data-translator-id]').forEach((el) => {
    (el as HTMLElement).style.display = '';
    delete (el as HTMLElement).dataset.translatorId;
  });
}
