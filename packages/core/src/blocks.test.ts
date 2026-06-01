import { describe, expect, it } from 'vitest';
import { isMostlyTargetLang } from './blocks';

describe('isMostlyTargetLang', () => {
  it('skips mostly Chinese when target is zh', () => {
    expect(isMostlyTargetLang('这是一段中文正文', 'zh-CN')).toBe(true);
  });

  it('does not skip English when target is zh', () => {
    expect(isMostlyTargetLang('Hello world from the docs', 'zh-CN')).toBe(false);
  });

  it('skips mostly English when target is en', () => {
    expect(isMostlyTargetLang('This is an English paragraph.', 'en')).toBe(true);
  });
});
