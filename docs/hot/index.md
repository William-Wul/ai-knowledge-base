---
title: AI 日报
description: 2026-12-01 AI 行业精选 · 由 AIHOT 同步
date: 2026-12-01
---

# 🔥 AI 日报 · 2026-12-01

> 📡 本期内容由 [AIHOT](https://aihot.news/) 自动同步 · 数据精选由数字生命卡兹克维护 · 完整精选请访问 [aihot.news](https://aihot.news/)

---

## Dario Amodei 提出五项前沿 AI 立法原则并披露 Anthropic 自愿安全行动

Dario Amodei 发布《We Must Pace the Frontier, Part 2》，提出五项 AI 立法原则：风险评估要求、政府测试与审计、员工级权限的嵌入评估员、防止完全 RSI 的速度限制、以及基于能力门槛的前沿发展限速。文章同时披露 Anthropic 已采取的自愿行动，包括对内部训练与部署开展风险评估、因误用分类器未达标而推迟新模型发布、为下一代模型预训练设置至少六周延迟以提升安全与对齐水平、以及设立 14 天 RSI 等待期等。

## 🤖 模型发布/更新

### 1. 字节 Seed 发布 Seed Audio 1.5，支持视频参考、音频分轨与 6 分钟长生成

字节 Seed 正式发布音频生成模型 Seed Audio 1.5，面向影视、广告、有声书等专业生产场景，已上线即梦、剪映，API 将于本周上线火山引擎。新模型新增视频模态参考并支持 30 多个语种的视频翻配，可独立输出人声、音效、环境声等分轨，单次生成时长从约 2 分钟提升至 6 分钟，时间戳控制扩展到全部音频要素；官方评测显示纯人声分轨可用率超过 96%，各时间戳控制任务可用率均超过 85%。

[阅读原文 →](https://seed.bytedance.com/zh/blog/%E4%BB%8E%E9%9F%B3%E9%A2%91%E5%88%9B%E4%BD%9C%E8%B5%B0%E5%90%91%E4%B8%93%E4%B8%9A%E7%94%9F%E4%BA%A7-seed-audio-1-5-%E6%AD%A3%E5%BC%8F%E5%8F%91%E5%B8%83) · 来源：字节 Seed：Research Feed

### 2. Mistral 发布开源多模态嵌入模型 Mistral Multimodal Embed（Clipstral）

Mistral 发布开源权重多模态嵌入模型 Mistral Multimodal Embed（Clipstral），参数量 1.24B，将图像、视频和多语言文本统一嵌入共享向量空间，在 4B 参数以内的开放模型中取得最强的图像与视频检索表现。

[阅读原文 →](https://mistral.ai/news/mistral-multimodal-embed/) · 来源：Mistral AI：News

### 3. Ai2 发布全开源混合架构小模型套件 Olmicro，含 275M 至 2.7B 五个尺寸

Ai2 发布 Olmicro，一套五个全开源基座语言模型，参数量从 275M 到 2.7B，采用 80% Gated DeltaNet 循环层加 20% 全注意力层的混合架构，支持 64K 上下文，65,536 token 时上下文内存约 1.55 GiB，远低于同等全注意力模型。

[阅读原文 →](https://allenai.org/blog/olmicro) · 来源：Ai2 / Allen Institute for AI

---

## 🚀 产品发布/更新

### 1. Claude projects 在 Team 和 Enterprise 套餐开启 beta

Anthropic 将重新设计的 projects 体验以 beta 形式带到 Team 和 Enterprise 套餐。每个项目有一个 coordinator 主对话，Claude 会把请求拆分到独立线程并行运行，云端线程可借助项目记忆在合上电脑后继续工作；旧项目更名为 classic projects 仍可使用，升级为可选且仅创建者能操作。

[阅读原文 →](https://claude.com/blog/claude-projects-beta-on-team-and-enterprise) · 来源：Claude：Blog

### 2. GitHub Copilot code review 重建 Lite 与 Balanced 档位并推出新 Max 档

GitHub Copilot code review 用多个独立互补的审查智能体重建了 Lite 和 Balanced 档位，并推出面向高风险 pull request 的 Max 档。

[阅读原文 →](https://github.blog/ai-and-ml/github-copilot/more-agents-fewer-blind-spots-inside-github-copilot-code-review/) · 来源：GitHub Blog

---

## 🌐 行业动态

### 1. Cursor 桌面端更名为 Grok Build，品牌统一但保留 Cursor 标志

Cursor 官方宣布将两个品牌统一为 Grok Build 名称，并保留 Cursor 标志。Cursor 桌面应用现更名为 Grok Build，终端中由 Grok Build TUI 运行 Cursor 的 agent harness；IDE、云端 agents 和第三方模型均照常工作。

[阅读原文 →](https://x.com/build/status/2127470306210312323) · 来源：X：Cursor (@build)

### 2. Apple 与多家新闻机构合作扩展 Siri AI 回答中的新闻内容

Apple 宣布与 Associated Press、BBC、CNN、The Guardian、The Washington Post 等多家新闻机构建立商业合作，将选定出版机构的历史与实时报道整合进 Siri AI 的通用知识回答中。回答会附带所引用来源的链接，用户可点入出版方平台深入了解；随着 Siri AI 向全球用户推出，Apple 还将与更多全球和地区出版机构合作提供本地化新闻内容。

[阅读原文 →](https://www.apple.com/newsroom/2026/11/apple-partnerships-expand-access-to-news-content-in-siri-ai-responses/) · 来源：Apple：Newsroom

### 3. NVIDIA 扩大国家安全与出口管制合规计划

NVIDIA 宣布扩大其国家安全与出口管制合规计划，加强对芯片销售、部署和访问的全球监管。

[阅读原文 →](https://nvidianews.nvidia.com/news/nvidia-announces-expanded-national-security-and-export-controls-compliance-programs) · 来源：NVIDIA：Newsroom

---

## 📚 论文研究

### 1. METR 试点测量固定研究任务上的 AI 提升：Fable 5 较 Opus 4.6 达约 2 倍改善

METR 试点了一种测量 AI 研究员提升的方法：17 名开发者随机使用 Fable 5 或 Opus 4.6，在 8 小时人机协作下优化微调脚本运行时。

[阅读原文 →](https://metr.org/notes/2026-11-30-measuring-ai-uplift-on-a-fixed-research-task/) · 来源：METR：Notes

---

## 💡 技巧与观点

### 1. Dario Amodei 提出五项前沿 AI 立法原则并披露 Anthropic 自愿安全行动

Dario Amodei 发布《We Must Pace the Frontier, Part 2》，提出五项 AI 立法原则：风险评估要求、政府测试与审计、员工级权限的嵌入评估员、防止完全 RSI 的速度限制、以及基于能力门槛的前沿发展限速。文章同时披露 Anthropic 已采取的自愿行动，包括对内部训练与部署开展风险评估、因误用分类器未达标而推迟新模型发布、为下一代模型预训练设置至少六周延迟以提升安全与对齐水平、以及设立 14 天 RSI 等待期等。

[阅读原文 →](https://www.darioamodei.com/post/we-must-pace-the-frontier-part-2) · 来源：Dario Amodei：Blog

### 2. OpenAI 提出超级智能控制原则：人必须掌握未来

OpenAI 发文阐述核心立场，即 AI 应最大化人类赋能、确保人类掌控未来，并呼吁各前沿实验室共同制定超级智能的共享安全标准。文章提出两条原则：对超级智能相对人类智能的水平设可演进的上限，以及跨越能力阈值需先证明具备足够防护措施；OpenAI 认为 perplexity 结合其他评估是建立能力阈值标准的最有希望的基础，并宣布将公开其 perplexity 进展。

[阅读原文 →](https://openai.com/index/people-must-remain-in-control-of-the-future) · 来源：OpenAI：官网动态

### 3. Google Antigravity 负责人 Varun Mohan 谈智能体如何重塑软件工程

Google 博客专访 Google Antigravity 负责人 Varun Mohan，介绍团队近期在 Antigravity 中推出 Gemini 4 Neon、Hydrogen、Carbon 及 Orchestrator、/swarm、Remote Agents 等智能体功能。

[阅读原文 →](https://blog.google/innovation-and-ai/technology/developers-tools/google-antigravity-varun-mohan/) · 来源：Google Blog：AI

---

## 📌 快讯

### 1. Recraft 插件接入 ChatGPT 实测：SVG 文件、样式与编辑用法指南

[阅读原文 →](https://www.recraft.ai/blog/how-to-use-recraft-in-chatgpt) · 来源：Recraft 自有模型与设计产品

### 2. Philipp Schmid 解析 Agent Swarm 的四个核心组件与 /swarm 实践用法

[阅读原文 →](https://x.com/_philschmid/status/2127436989637251123) · 来源：X：Philipp Schmid (@_philschmid)

---

## 📅 往期日报

- [2026-11-30](./2026-11-30) — 今日安静，无大事发生
- [2026-11-29](./2026-11-29) — MiniMax 评估内部模型逆向能力：200 万行 Rust 克隆知名二进制分析软件
- [2026-11-28](./2026-11-28) — 实测支付宝 SkillPay：手把手教你怎么把 Skill 挂上去卖钱
- [2026-11-27](./2026-11-27) — FT 报道 Nvidia 暂停向东南亚四国发运服务器
- [2026-11-26](./2026-11-26) — Anthropic 复盘 Messages API 从 Python 迁移到 Rust 的校验方法
- [2026-11-25](./2026-11-25) — Claude 推出 Install as app：artifacts 可安装为 Mac 和 Windows 桌面应用

[查看全部往期日报 →](./archive)

---

> 数据精选策略由 AIHOT 维护（5 维度打分 + 公式权重 + 事件聚类）。如需了解信源筛选 / 评分机制，可阅读[作者介绍原文](https://mp.weixin.qq.com/s/r6CE2U3Y0-pU05wF3_PuTQ)。
