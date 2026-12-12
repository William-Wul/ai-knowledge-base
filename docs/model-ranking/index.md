---
lastUpdated: false
title: AI 模型排行榜
description: 聚合多家公开评测榜单的大模型综合排行，每日自动同步
---
<script setup>
import ModelRanking from '../.vitepress/theme/components/ModelRanking.vue'
</script>

# AI 模型排行榜

榜单汇集多家机构的公开评测，用 **AIHOT 评分**展示模型的综合表现。50 分代表参照组模型的平均水平，分数不是答题正确率。**评测证据**显示模型参加的评测数量和覆盖比例；覆盖较少不等于能力弱。**成本**为每百万 Token（模型处理文字时使用的小片段）的人民币参考价，输入和输出分别计费；“待核验”表示原榜尚未确认价格。榜单由 AIHOT（数字生命卡兹克）维护，本站每日尝试同步，仅作学习参考。原榜与评分规则见 [AIHOT 原榜 ↗](https://aihot.news/leaderboard) · [评分规则 ↗](https://aihot.news/leaderboard/rules)。

<ModelRanking />
