---
title: AI 日报
description: 2026-12-28 AI 行业精选 · 由 AIHOT 同步
date: 2026-12-28
---

# 🔥 AI 日报 · 2026-12-28

> 📡 本期内容由 [AIHOT](https://aihot.news/) 自动同步 · 数据精选由数字生命卡兹克维护 · 完整精选请访问 [aihot.news](https://aihot.news/)

---

## OpenAI 在 GitHub 推送预印本宣称证明强 BSD 猜想，距弱形式证明仅 6 天

OpenAI 于 12 月 25 日在官方 GitHub 数学仓库上传多篇预印本，宣称证明了强 BSD 猜想以及数域上阿贝尔簇版本的 BSD 猜想，附 Lean 形式化证明文件。

## 🌐 行业动态

### 1. Google DeepMind 为 Gemini 上线密码分析防护

Google DeepMind 更新生成式 AI 禁止使用政策，明确禁止用模型削弱广泛使用的密码学安全性，并已在最新 Gemini 模型（Carbon 与 Neon）上开始上线防护措施。防护旨在阻止 Gemini 破解常用密码方案或削弱密码学难度假设，但网络安全防御者仍可用其迁移至后量子密码、加固软件，学术研究与数学证明辅助也不受影响。

[阅读原文 →](https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/) · 来源：Google DeepMind：Blog

---

## 📚 论文研究

### 1. OpenAI 在 GitHub 推送预印本宣称证明强 BSD 猜想，距弱形式证明仅 6 天

OpenAI 于 12 月 25 日在官方 GitHub 数学仓库上传多篇预印本，宣称证明了强 BSD 猜想以及数域上阿贝尔簇版本的 BSD 猜想，附 Lean 形式化证明文件。

[阅读原文 →](https://www.ithome.com/1/048/260.htm) · 来源：IT之家·人工智能

### 2. Greg Brockman 转引 OpenAI math 仓库更新：给出完整 Birch and Swinnerton-Dyer 猜想的证明

Greg Brockman 转引 @danintheory 的消息，称 math 仓库于 2026 年 12 月 25 日做了更新，内容包括完整 Birch and Swinnerton-Dyer 猜想的证明以及一些相关理论发展。详情见 GitHub 仓库 openai/math 的 history.md。

[阅读原文 →](https://x.com/gdb/status/2137109245749575957) · 来源：X：Greg Brockman (@gdb)

---

## 💡 技巧与观点

### 1. Addy Osmani 分享让智能体 shift left 修正出错流程的方法与提示词

Addy Osmani 提出，发现智能体出错时让它 shift left，把检查尽量前移到错误最早可被捕获的环节。例如智能体漏写权限检查时，让它写一个对缺少权限检查的 endpoint 必然失败的测试并接入 CI，下次智能体会在 review 前自行修复；类型或 lint 规则比测试更早暴露问题，复杂并发可用 TLA+ 在写代码前检查设计。

[阅读原文 →](https://x.com/addyosmani/status/2137071457217786299) · 来源：X：Addy Osmani (@addyosmani)

### 2. Boris Cherny 分享在大型旧代码库试用 Claude Code 的提示词：从历史 bug 反推 CI 检查

Boris Cherny 分享一条适合大型存量代码库的提示词：让 Claude 查看每一个历史 bug 和回归，实现能防止它们的 CI 检查，优先使用类型和 lint 规则等简单检查，并迭代优化直到找到可防止约 90% 历史故障的护栏。作者称 Claude 难以达到 90%，但在 Claude Code 代码库上工作一夜后轻松达到了约 30-40%。

[阅读原文 →](https://x.com/bcherny/status/2136982002243101156) · 来源：X：Boris Cherny (@bcherny)

---

## 📅 往期日报

- [2026-12-27](./2026-12-27) — 蚂蚁百灵开源 Ling-3.3-flash：1M Token 上下文，智能指数从 30 提升至 41
- [2026-12-26](./2026-12-26) — 《科学》研究：13 款 AI 模型问诊遭患者质疑后超八成对话放弃安全建议
- [2026-12-25](./2026-12-25) — 腾讯混元发布开源模型 Hy4.1 flash，220B 总参数 12B 激活，支持 1M 上下文
- [2026-12-24](./2026-12-24) — OpenAI 提议设立联邦机构对最强 AI 模型的智能水平设上限
- [2026-12-23](./2026-12-23) — Moonshot AI 发布 Kimi K3.2 Flash，主打速度与成本效率
- [2026-12-22](./2026-12-22) — Anthropic 发布 Claude Opus 5.6 与 Sonnet 5.6

[查看全部往期日报 →](./archive)

---

> 数据精选策略由 AIHOT 维护（5 维度打分 + 公式权重 + 事件聚类）。如需了解信源筛选 / 评分机制，可阅读[作者介绍原文](https://mp.weixin.qq.com/s/r6CE2U3Y0-pU05wF3_PuTQ)。
