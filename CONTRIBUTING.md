# 贡献指南

## 许可

贡献代码即表示你同意以 [Apache-2.0](LICENSE) 授权。

## 禁止事项

- **不要** 从 GPL-3.0 / AGPL-3.0 的浏览器扩展项目（如 BrowserTranslate、Read Frog、TapWord）复制粘贴源码
- 可参考其 UX 与架构思路，须独立实现

## 开发

```bash
pnpm install
pnpm dev      # 扩展热更新
pnpm build
pnpm typecheck
```

加载路径：`apps/extension/dist/chrome-mv3-dev`

## 目录约定

- 新翻译引擎 → `packages/providers/src/`
- 站点特例 → `packages/site-adapters` 注册 `SiteAdapter`
- 付费能力 → 先扩展 `packages/entitlements`，避免在 UI 散落 `if (pro)`

## Pull Request

- 保持 PR 聚焦单一功能
- 说明是否涉及第三方 API 或隐私行为变更
