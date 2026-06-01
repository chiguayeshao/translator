# 轻量翻译

轻量 Chrome 扩展：网页段落双语对照，替代臃肿的沉浸式翻译。

## 功能（v1）

- **Alt+A** / Popup：切换当前页主内容区双语翻译
- 默认 **Google 翻译**（免 API Key）
- 可选 **Microsoft Translator**、**OpenAI 兼容 LLM**（设置页 BYOK）
- Readability + 启发式主内容识别，滚动渐进翻译
- 块级缓存（可调 TTL）、失败块 **重试** 按钮
- 域名黑名单、设置导出/导入（默认不含 Key）

## 安装

```bash
pnpm install
pnpm build
```

构建产物在 **`apps/extension/dist/`**（可见文件夹，不是隐藏的 `.output`）。

**Chrome**：`chrome://extensions` → 开发者模式 → 加载已解压 → 选 `apps/extension/dist/chrome-mv3`

**Edge**：`edge://extensions` → 开发人员模式 → 加载解压缩的扩展 → 选 `apps/extension/dist/edge-mv3`

```bash
pnpm build                              # Chrome 包
cd apps/extension && pnpm exec wxt build -b edge   # Edge 包
```

开发热更新：`pnpm dev` 后加载 `apps/extension/dist/chrome-mv3-dev`

### Edge 使用步骤

1. `pnpm build:edge`
2. `edge://extensions` → 开发人员模式 → 加载 `apps/extension/dist/edge-mv3`
3. 打开 **https://** 英文文章页（如 Wikipedia、BBC），按 **Alt+A** 或点扩展图标「翻译当前页」
4. 页面右下角会出现状态提示（如「已开启双语 · N 段」）

### 常见问题

| 现象 | 处理 |
|------|------|
| 点了没反应 | 刷新目标网页；不要用 `edge://`、扩展商店页 |
| 提示「未识别到段落」 | 换正文较多的文章页，避免纯仪表盘 SPA |
| 翻译失败 | 检查网络；Popup 引擎选 Google；失败段落可点「重试」 |
| 与沉浸式冲突 | 禁用沉浸式翻译后重试 |

### 测试

```bash
pnpm test && pnpm typecheck && pnpm build
```

## 开发

```bash
pnpm dev
pnpm typecheck
```

## 仓库结构

```
apps/extension/     # WXT 扩展
packages/core/        # DOM、缓存、类型
packages/providers/   # 翻译引擎适配器
packages/entitlements/# FeatureGate（商业化预留）
packages/site-adapters/
docs/                 # 隐私与商业化说明
```

## 与沉浸式翻译对比

| 支持 | 轻量翻译 v1 |
|------|-------------|
| 网页双语 | ✅ |
| PDF / 视频字幕 / 划词 / 输入框 | ❌ |
| 20+ 引擎 / 术语库 | ❌ |

## 文档

- [隐私](docs/PRIVACY.md)
- [商业化边界](docs/COMMERCIAL.md)
- [贡献](CONTRIBUTING.md)

## 许可

Apache-2.0
