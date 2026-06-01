import { defineConfig } from 'wxt';
import { resolve } from 'node:path';

export default defineConfig({
  outDir: 'dist',
  alias: {
    '@translator/core': resolve(import.meta.dirname, '../../packages/core/src/index.ts'),
    '@translator/entitlements': resolve(import.meta.dirname, '../../packages/entitlements/src/index.ts'),
    '@translator/providers': resolve(import.meta.dirname, '../../packages/providers/src/index.ts'),
    '@translator/site-adapters': resolve(import.meta.dirname, '../../packages/site-adapters/src/index.ts'),
  },
  manifest: {
    name: '轻量翻译',
    description: '轻量双语网页翻译 — 段落对照、渐进加载、隐私优先',
    version: '0.2.0',
    permissions: ['storage', 'activeTab', 'scripting'],
    host_permissions: [
      '<all_urls>',
      'https://translate.googleapis.com/*',
      'https://api.cognitive.microsofttranslator.com/*',
      'https://api.translator.azure.cn/*',
    ],
    commands: {
      'toggle-translate': {
        suggested_key: { default: 'Alt+A', mac: 'Alt+A' },
        description: '切换当前页双语翻译',
      },
    },
    action: {
      default_title: '轻量翻译',
      default_icon: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        128: 'icon/128.png',
      },
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
});
