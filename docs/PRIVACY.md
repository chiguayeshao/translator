# 隐私说明

## v1 原则

- **无账号**：不收集登录信息
- **无自有服务器**：翻译请求由浏览器直连第三方
- **无遥测**：不上报浏览历史、不嵌入分析 SDK

## 数据去向

| 引擎 | 请求发往 | 用户需知 |
|------|----------|----------|
| Google（默认） | `translate.googleapis.com` | 非官方客户端接口，可能随 Google 政策变化 |
| Microsoft | Azure Translator 端点 | 需在设置页填写你自己的 API Key |
| LLM | 你配置的 Base URL | 文本发往 OpenAI 兼容服务商（如 DeepSeek、OpenAI） |

## 本地存储

- `chrome.storage.local` 保存：用户设置、按段落缓存的译文（可设 TTL，默认 7 天）
- API Key 仅存本地，导出设置时 **默认不包含** Key

## 权限

- `storage` — 设置与缓存
- `activeTab` — 在当前标签页注入双语 UI
- `<all_urls>` — 在任意网页阅读时翻译（你可自行用域名黑名单限制）

## 后续若增加账号/中继

将更新本文件与 Chrome Web Store 隐私披露，并在扩展内明确勾选同意。
