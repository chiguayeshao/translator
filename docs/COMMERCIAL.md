# 商业化与开源边界

## 开源范围（Apache-2.0）

以下包随本仓库发布，可自由使用、修改与商用（需保留许可声明）：

- `packages/core` — DOM 双语引擎、消息协议、缓存
- `packages/providers` — Google / Microsoft / BYOK LLM 适配器
- `packages/entitlements` — 能力门控接口（v1 实现为全免费）
- `packages/site-adapters` — 站点适配注册表（默认可为空）
- `apps/extension` — Chrome MV3 扩展壳

## 可闭源扩展（未实现）

未来 Pro 能力建议放在 **独立私有仓库**（如 `translator-pro`），通过 `entitlements` 换绑实现，避免污染开源核心的简洁性：

| 能力 | 说明 |
|------|------|
| 中继翻译 API | 用户免配 Key，按量计费 |
| 账号 / 订阅 | 与 Chrome Web Store 或自建 SaaS 联动 |
| PDF / 字幕 / 图片 | 独立模块，非 v1 范围 |
| 云同步配置 | 可选含 Key 的加密同步 |

## 依赖许可

- `@mozilla/readability` — Apache-2.0
- 不得将 GPL/AGPL 浏览器扩展源码复制进本仓库（见 CONTRIBUTING）

## FeatureGate

业务代码应通过 `FeatureGate.canUseProvider()` / `canUseRelay()` 判断能力，不要在各处硬编码 `plan === 'pro'`。
