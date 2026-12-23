# 版本记录

---

## v1.93 · 2026-12-23

### 修复深色模式下的登录、页面交互和模型榜单同步

- 首页导航与文章侧栏共用 `ThemeToggle.vue`。两种外观使用相同的初始图标结构，样式控制日月图标的显示，挂载后更新按钮说明。修复深色模式首次加载时脚本中断，导致密码按钮、案例筛选、测评和词汇本无响应的问题。
- `scripts/sync-leaderboard.mjs` 精确识别缓存、输入和输出价格中的“无官方价”，仍拒绝未知价格。补齐 12 月 23 日 08:05 的原榜数据，共 50 个模型、13 家来源、42 项评测。
- 新增两项导航结构测试和一项榜单价格测试。90 项自动测试、799 个案例、1,098 个页面的链接和资源检查通过。详见 [发布前测试报告](reports/theme-and-leaderboard-2026-12-23.md)。

---

## v1.92 · 2026-12-15

### AI 前沿新增《OpenAI 发布 Skydive，ChatGPT 能边听边操作 Mac 了》

- 新增 `docs/frontier/openai-skydive.md`（基于已入库素材 A292–A299 及 OpenAI 官方发布说明、帮助中心与安全系统卡附录交叉核验）：拆解 Skydive 的实时桌面操控与屏幕指路用法、实时视频流与原始音频流提速原理（GPT-6.1 Terra 对比旧版快速档单步点击快 17/26 倍、OSWorld 2.1 整项任务平均耗时从 11 分钟缩至约 2 分钟，并区分人工 1.6 小时中位数口径）、首批 Mac 高阶订阅门槛与共享额度（含 50% 额度自动暂停保护与后台监听扣费提醒），以及误开旧版文件、官方红队复测残留风险、接管与叫停机制和隐私边界。
- 配图 3 张本地化至 `docs/public/images/frontier/2026-12-15/`（Illustrator 改挂钟动图、樱花蒙版指路动图、Mac 版 Open Skydive 入口截图），逐张含动图关键帧核验实物并三方对齐；正文内含 2 张适配深浅色语义变量（`--kb-*`）的 HTML 数据对照卡。
- 同步更新 `docs/changelog.md` 读者向更新日志；本地 `npm run docs:check`（79 项测试、VitePress 生产构建、799 个案例与全站链接/资源检查）通过。

---

## v1.91 · 2026-12-12

### 自动更新、全站搜索与案例展示

- 日报、模型榜单和线上检查遇到超时、限流或服务端临时故障时最多请求三次。同步前校验日期，拒绝过期、未来和倒退的数据。榜单内容未变时保留原同步时间，允许同一期勘误。
- 首页、榜单页和巡检分别检查来源更新时间与本站同步时间。榜单和日报归档页隐藏容易被误认为数据日期的文件修改时间。
- 新增 GitHub 自动提醒，主分支的同步和发布分别计数。连续两轮失败创建一条 Issue，持续失败不重复创建，对应任务成功后自动关闭。同一轮重跑不重复计数。
- 全站搜索加入 799 个案例、视频课卡片、词汇本和测评。构建时逐个核对案例搜索入口，防止新增案例漏收录。搜索索引不收录案例提示词和媒体地址。
- 案例库支持组合关键词、工具、作者及来源搜索，优先显示标题匹配，支持保留关键词放宽筛选。手机端分类可换行。列表、预览和详情展示作者及出处，继续保留未实测标注。
- 本地验证通过 79 项测试。两种搜索逐一查询 799 个完整标题，目标均排在首位。提醒使用模拟接口验证，详见 `reports/site-update-search-2026-12-12.md`。

---

## v1.90 · 2026-12-08

### 修复 AI 模型排行榜连续 7 天未更新

- 原因：上游 aihot.news 榜单页头部的「原榜更新时间」把月/日改成不补零（11/30 → 12/7），`scripts/sync-leaderboard.mjs` 的元信息正则要求 `\d{2}\/\d{2}`，判定「榜单头部元信息未匹配（页面结构可能已改版）」，按设计保留旧数据并让任务失败。12-01 起每日同步的榜单步骤全部失败，线上榜单停在原榜 11/30 14:05；AI 日报同步、提交与部署均不受影响。
- 修复：元信息正则放宽为 `\d{1,2}\/\d{1,2}`，解析出的 `sourceUpdatedAt` 统一补零成两位，保持 `scripts/check-site-health.mjs` 运行快照校验与页面展示的既有 `MM/DD HH:mm` 格式；新增日期越界校验（月份 1–12、日 1–31、时 0–23、分 0–59），格式异常仍拒绝发布。
- 新增回归测试：不补零的 `12/7`、`1/5` 可解析并补零，`13/7`、`12/32`、`12/7 4:07` 仍被拒绝；顺带修正两处过期注释（榜单实际为 50 行）。
- 本地实跑同步成功：50 个模型、12 家来源、43 项评测、原榜 12/07 14:07；`docs/.vitepress/data/leaderboard.json` 随之更新（39 个模型名次变化、45 个分数变化，新增 MiniMax-M4、Amazon Ergo、Hy 4 Preview，移除 Claude Sonnet 5、Grok 4.5、Muse Spark 1.1）。
- 同步更新 `docs/changelog.md` 读者向更新日志；本地 `npm run docs:build` 通过：68 项测试、799 个案例、1081 个页面链接与锚点检查。

---

## v1.89 · 2026-12-01

### AI 实践案例集新增 100 个

- 从 Goodcase 增量收录 100 个真实案例：AI 生成图片 50 个、AI 创作视频 30 个、AI 做网站与工具 20 个，全库从 699 增至 799。旧 699 条正文、原文、顺序与标签保持不变。
- 每条新增案例保留创作者署名、原始出处、Goodcase 链接和完整公开提示词，并补齐中文说明、材料准备、操作步骤、检查标准、小练习及用途/题材标签；新增 100 张本地封面，来源作品均保留“本站未实测生成效果”状态。
- 筛选脚本新增 `--add 100` 配额（50/30/20），并加强中文完整性、重复原文和内容语境过滤；人工复阅封面后排除惊悚、暴力、擦边、未成年暗示及明显 IP 移植候选，替换为更适合员工学习的案例。
- 新增 699 → 799 的 Git 基线回归测试；本地 67 项测试、799 个案例完整性检查、1073 个页面链接与资源检查通过。验收记录见 `reports/practice-cases-799-test-report.md`。

---

## v1.88 · 2026-11-30

### AI 前沿新增全文转载《后 AI 时代最重要的问题》

- 新增 `docs/frontier/post-ai-era-most-important-question.md`（基于已入库素材 `A289`，全文转载自微信公众号 **冯骥Yocar** 2026-11-27 长文，保留原文 6 节正文、加粗重点与全部图注出处，顶部标注转载说明与版权出处，文末附扩展阅读与公众号音频收听提示）。
- 配图 9 张全量本地化至 `docs/public/images/frontier/2026-11-30/`，逐张核对实物并与素材原图 `md5` 一致；经正式构建与 HTML 核验无星号泄漏。
- 同步更新 `docs/changelog.md` 读者向更新日志；本地 `npm run docs:check`（测试、构建、案例与全站链接/资源检查）通过。

---

## v1.87 · 2026-11-30

### 修复 AI 模型排行榜连续 5 天未更新

- 原因：上游 aihot.news 约在 2026-11-25 把表头「缓存价格」改名为「缓存命中」，`scripts/sync-leaderboard.mjs` 按列名严格校验后判定「榜单列结构异常」，按设计保留旧数据并让任务失败。11-25 20:28 起 15 次每日同步均失败，线上榜单停在原榜 11/25 15:02。
- 修复：列名别名改为 `ALIASES` 表，「缓存价格」新增已核对含义一致的别名「缓存命中」（与此前「评测证据」→「评测覆盖」同一机制）；未知列、缺列、重复列仍然拒绝。
- 新增真实页面夹具 `tests/fixtures/leaderboard-2026-11-30.html` 与回归测试（50 行全字段、改成其他列名仍拒绝）。本地实跑同步成功：50 个模型、13 家来源、原榜 11/30 08:05。
- 本地正式构建通过：66 项测试、699 个案例、972 个页面链接与资源检查通过。

---

## v1.86 · 2026-11-17

### 高频教程时效复核（3 篇）与内部收尾

- `docs/stage-5/claude-code-guide.md`：路线选择表按 claude.com/pricing 改为 Pro $20 / Max $100 / Ultra $200 与 Fable 用量规则（Max、Ultra 每周额度一半可用 Fable，Pro 走 usage credits），最强模型由 Fable 5 改为 Fable 5.2（11-09）；"国内最便宜"按 AIHOT 榜单价格改为"最低的一档"（GLM-5.3 Flash、Qwen3.8 Flash Next 更低），DeepSeek 价格与高峰时段按官方定价页补充；国产模型型号更新为 DeepSeek V4.1、Kimi K3.1；"充 10 块钱能跑很久"改为"跑通入门任务足够"并提示 CC 用量增长快。新增 `lastReviewed` / `reviewScope`。
- `docs/stage-5/codex-guide.md`：按 learn.chatgpt.com 官方说明重写 Chat / Work / Codex 三卡（删去"嘴替/长工/手替"），明确 Work 与 Codex 能力重叠、共享额度、区别在技术细节呈现；Pro 改为 $100 / $200 / $500 三档。新增 `lastReviewed` / `reviewScope`。
- `docs/stage-4/ppt-ai-tools.md`：Coze 一节补企业版下线说明，`lastReviewed` 更新为 2026-11-17（仍未复测产品）。
- 经 William 批准调整 `.github/workflows/daily-sync.yml`：上游 AIHOT 日报每天北京时间 08:00 生成，而本仓库定时任务实测固定延迟约 6–8 小时（2026-10-30 至 11-16 全部记录，部分时段直接被跳过），新增 UTC 18:35、21:35 两个提前排队的时间点，延迟后约在北京时间上午与中午落地；原 UTC 02:35、11:15 保留作冗余。任务幂等，提前空跑不提交、不部署。
- 两份工作流升级运行环境：Node 20（2026-04 已停止维护）→ 22；`actions/checkout` v4 → v7、`actions/setup-node` v4 → v7、`actions/upload-pages-artifact` v3 → v5（构建产物无隐藏文件，不受 v4 起排除点文件的影响）、`actions/deploy-pages` v4 → v5，消除 Node 20 弃用警告。
- `reports/site-health-2026-11-03.md` 提交留档。本地：删除过期写作规范备份 `ai-site-writer.bak-20260814`；`AGENTS.md` 同步六板块结构、三方维护者与 Node 版本说明；写作规范新增"题眼写成完整判断句，禁对仗口号"（v1.85 写作反馈）。

---

## v1.85 · 2026-11-17

### AI 前沿新增《扣子企业版下线：手动连线搭工作流的时代过去了》

- 新增 `docs/frontier/coze-enterprise-shutdown.md`，基于素材 A283–A287。公告时间节点、专业版下线、首批模型下架、并入豆包体系核对官方帮助文档与产品动态；市场份额与规模（公有云约 2.5 亿元、扣子 19.3%；私有化约 17.5 亿元）核对 IDC 2026-06 发布的报道。模型下架总数只有第三方梳理，正文标注"据开发者梳理"；素材中作者推算的平台收入与迁移成本倍数未采用。
- 新增 HTML 时间线卡 1 张；配图 2 张（官方下线公告截图、扣子工作流编辑器截图），逐张核对实物，md5 与素材原图一致，存于 `docs/public/images/frontier/2026-11-17/`。原研发人员社媒截图含个人头像，未采用，正文只引原话、不署名。
- 本地正式构建通过：65 项测试、699 个案例、953 个页面链接与资源检查通过。

---

## v1.84 · 2026-11-11

### 全站架构瘦身、自动化收敛与现存运行缺陷修复

- **案例动态路由与包体瘦身**：699 个案例详情页改由 VitePress 动态路由（`docs/cases/[slug].md` + `[slug].paths.js`）按需渲染，从 Git 移除 699 个机器生成 `.md` 文件及孤立 JSON；详情页连续浏览改读轻量 `nav.json`（`useCaseOriginContext.js`），仅在携带搜索词 `?q=` 时动态加载完整目录。启用 `metaChunk: true` 抽离共享 `hashmap.json`，搜索索引在 `md.render` 前提前短路排除路径；6 个单页重组件从全局 `theme/index.js` 改为对应页面按需引入，同时移除 `config.js` 中与 VitePress 单一样式挂载冲突的 `cssCodeSplit: true`（并在 `check-site-links.mjs` 增加未挂载 CSS 产物门禁）。构建总产物从 274 MB 降至 200 MB（`dist/cases` 从 95 MB 降至 44 MB，单页 HTML `-55%`），全站公共 `theme.js` 从 215 KB 降至 82 KB（`-62%`），清理 30 张无引用孤立静态图与 `HomeFeatures.vue` 历史死样式。
- **自动化工作流 5 合 2 与闭环自愈**：合并原 `daily-hot-digest`、`daily-leaderboard`、`hot-digest-watchdog`、`site-health` 四套工作流为单一 `.github/workflows/daily-sync.yml`（配合 `deploy.yml`），隔离日报与榜单抓取失败、`push` 前执行 `git pull --rebase`、比对仓库快照与线上 `/site-health.json` 自动重触发未生效部署并支持 3 次重试；`sync-leaderboard.mjs` 价格异常日志补充模型名与原始文本并兼容免费/待定状态词。同步最新 `2026-11-11` 日报与榜单数据。
- **现存运行问题修复与逻辑去重**：修复未登录首次打开 `/vocab-book` 需二次输入密码及 `/vocab/index.html` 缺图标 404（外层解锁后挂载并通过同源 `postMessage` / `storage` 同步放行，保留独立直开保护）；修复禁用 `localStorage` 环境下 `readingState.js` 与头部暗色检查抛 `SecurityError`；补齐案例列表 `index.json` 的 `sourceUrl` 字段并恢复预览弹窗视频失败时的「打开原帖 ↗」按钮；抽离共用海外视频 15 秒卡顿守卫 `useOverseasVideoGuard.js`，榜单时间格式统一复用 `dataFreshness.js`。
- **构建与端到端验证**：65 项单元测试、699 个案例完整性检查、952 个页面链接与锚点检查及桌面/移动端真实浏览器巡检全部通过。

---

## v1.83 · 2026-11-03

### AI 实践案例集新增 100 个

- 增量收录 Goodcase 真实案例 100 个：图片 50、视频 30、网站与工具 20；总数从 599 增至 699，旧 599 条正文、原文、顺序与标签保持。
- 每条新增案例补中文标题、说明、材料要求、操作步骤、具体检查、小练习与用途/题材标签；保留作者署名、原始出处、Goodcase 链接和完整公开原文。
- 四条实际为日文的图标、流程图、食谱与角色动作表补完整中文译文；指出缺失参考图、三维模型、示例参数及来源指令中的矛盾，保持未实测生成效果的状态。
- 新增本地列表封面；来源图片与视频按需加载。增量校验基线为 `7db0b9e0144ee7b5a3de95879558d66e177aab8a`。验收结果见 `reports/practice-cases-699-test-report.md`。

---

## v1.82 · 2026-10-27

### 修复日报部署与模型榜单同步，补充上线检查

- `tests/hot-headings.test.mjs` 的固定新闻断言改读 `tests/fixtures/hot-headings-2026-10-09.md`；首页数据加载集成检查跟随最新实际日报，允许上游修订及无新闻日期，保留全部历史日报锚点检查。
- `scripts/sync-leaderboard.mjs` 明确兼容“评测证据 / 评测覆盖”两种列名；拒绝未知列、缺列和重复列，继续保留价格、名次及覆盖率校验、失败退出和旧数据保护。新增 10/26 真实页面样本与回归检查。
- 榜单已重新成功抓取 30 个模型；日报再次完整同步最近 7 期，最新可用一期为 10/26。
- 新增 `scripts/check-site-health.mjs` 与 `npm run check:online`：比较上游日报、仓库数据、公开部署快照及线上正文；发现停更、同日修订未发布、榜单超过 48 小时未同步、页面与快照不一致时退出失败。构建生成 `/site-health.json`，榜单正文增加同步时间属性供核对。
- 经 William 确认新增 `.github/workflows/site-health.yml`，计划每天北京时间 12:47、18:47 执行只读巡检，也支持手动触发，异常退出失败并保留检查摘要。现有抓取与部署工作流不变。
- 本地正式构建通过：64 项测试、599 个案例、836 个页面链接与资源检查通过。修复报告：`reports/site-update-fix-2026-10-27.md`。线上恢复状态待发布后验收。

---

## v1.81 · 2026-10-13

### AI 能力自测重做为「AI 协作力测评」

- 新组件 `AiCollabTest.vue` + 题库 `aiCollabBank.js`，替换并删除 `AiAbilityQuiz.vue`、`aiQuizBank.js`、`topicMap.js`（推荐链接改为写在题库 `areas.links`）。
- 认知题：6 块认知 × 3 题，每块随机抽 2 题共 12 题，有标准答案、答完即显示解析；含「点出可疑句」题型。
- 协作风格：4 条轴 × 2 题（五档选择），组合成 16 种类型、4 个家族；每型含名场面 / 翻车现场 / 你和 AI 像，结果页给互补搭档；测评首页和结果页底部列出 16 型一览并高亮自己的类型。
- 结果页：认知称号与认知地图、风格 × 认知交叉洞察（规则表 `insightRules`）、四个侧面解读、错题回顾、本周练习、可复制的 AI 深度点评请求、Canvas 分享图。
- 不接大模型：深度点评走复制提示词到用户常用 AI；作答只存本地 `ai_collab_test_v1`。
- 导航、侧栏、首页两张卡片改名「AI 协作力测评」，URL `/exams/` 不变；`tests/learning.test.mjs` 改为校验新题库完整性。

---

## v1.80 · 2026-10-13

### 回滚 v1.79 中的三项学习路径功能（William 验收不通过）

- 撤掉已读打勾与模块首页已读计数、首页「继续上次阅读」、首页「新手三步上手」；首页左列恢复为原「AI 学习小工具」两张卡片。
- 删除 `theme/learningProgress.js`，`index.js` 不再记录浏览；`ModuleArticles.vue` 保留文章卡片与「共 N 篇」，去掉已读状态。
- 保留 v1.79 其余改动（含手机端排行榜单列前 5 名）。读者浏览器里已写入的 `kb_read_v1` / `kb_last_read_v1` 不再被读取，无影响。

---

## v1.79 · 2026-10-13

### 体验优化批次（手机端、深色模式、学习路径、加载速度）

- 修复：手机汉堡菜单被 `.VPNav` backdrop-filter 困住（≤767px 去掉模糊）；深色模式内联图示改为最外层整体 invert+hue-rotate，替代旧的逐层 brightness 滤镜；PasswordGate 404 静默跳首页改为中文 notFound 页；head 内联脚本加 `kb-authed` 消除已登录密码层闪现。
- 导航：`transformPageData` 按侧栏板块分段计算 prev/next，日报单日页按日期串联；新增 `/hot/archive`（hotArchive.data.js）；AI 前沿侧栏按月分组；排行榜外链移入榜单正文。
- 学习路径：ModuleArticles（侧栏驱动的模块首页文章卡片 + articles.data.js）、learningProgress.js（已读 ✓、继续上次阅读，localStorage）、首页新手三步、ArticleMeta（发布日期 + 字号三档）。
- 性能：markdown 图片懒加载；38 张大图压缩、2 个 GIF 与 4 张照片类 PNG 转 WebP（约 25MB）；搜索 `_render` 排除案例详情/往期日报/搬家页，索引 6.2MB→1.2MB；字体非阻塞加载并去掉 Noto Sans SC。
- 组件：案例复制反馈、手机紧凑卡片、海外视频提示与 15s 卡顿兜底、滑动切换、详情计数口径；词汇本 `#词条` 深链与手机自适应高度；自测分享图内置浏览器长按保存浮层；Bilibili 按钮化 + autoplay + 高清外链；无障碍若干。
- 未做：GIF pcb-demo/tcell-demo 未转（WebP 收益不足）；预览「打开原帖」需在生成脚本加 sourceUrl 字段。

---

## v1.78 · 2026-10-13

### AI 前沿新增《AI逆向复刻一切软件，解读爆火的REA》

- 新增 `docs/frontier/rea-reverse-engineering.md`，基于素材 A270–A273，并对照 REA 官方 README、官网 DX-Ball 案例页与 GitHub 接口核实星标数、案例验证口径和使用声明。
- 配图 10 张（`docs/public/images/frontier/2026-10-13/`）+ 2 个 HTML 图示；纠正传播中“作者在逆向 Office”的误读。

---

## v1.77 · 2026-10-13

### Opus 5.5案例集扩至50例

- 新增34个视频案例：产品广告9、教学演示11、故事短片6、音乐动效3、作品集4、旅行剪辑1；专题从16例增至50例，全库599例。旧565条内容、顺序、作者原文指纹及标签保留。
- 每例补中文内容、素材准备、操作建议、学习点和练习；完整公开原文保留，附件、前文、工具调用与实际时长的缺口就近说明，均保留未复现状态。
- 增加JasonZhu.AI与apimodels来源支持，媒体索引与原作者分别留档；详情、原文提示、列表来源和下载笔记准确署名。来源名与域名、路径绑定校验。
- 新增34张本地封面，来源视频元数据与代表帧检查；游戏候选与缺少可辨认画面的候选已替换。
- 增量、来源归因、50例专题成员与浏览检查纳入验收；测试记录见 `reports/opus55-50-test-report.md`。

---

## v1.76 · 2026-10-12

### Opus 5.5案例集

- 新增独立专题 `/cases/opus-5-5/`，复用已有分类、标签、搜索、预览及详情导航；专题成员与媒介分类分开维护，16 个专题成员仍归视频类。
- 新增15个 Goodcase 视频案例，总库565条；复用原有印刷术案例并通过中文编辑覆盖补齐制作分工。保留550条旧来源数据、清单顺序与原文指纹。
- 每例配中文准备、步骤、学习点、练习、作者原文与来源；补点餐案例完整中文译文。公开节选保留截断，模型归因冲突明确说明；本站未复现生成效果。
- 来源媒体元数据与代表帧检查，剔除两条媒体与提示词错配的候选；新增15张本地封面，空白开场改为代表帧。
- 新增专题筛选、返回上下文、零结果与成员完整性检查。验收记录见 `reports/opus55-collection-test-report.md`。
- 2026-10-12 用户确认发布，按项目发布流程执行；验证状态仍为来源作品，未在生成工具中复现。

---

## v1.75 · 2026-10-10

### AI 实践案例集扩展至 550 个

- 新增 150 个 Goodcase 案例：图片 75、视频 45、网站与工具 30；累计 225/235/90，已发布的旧 400 条完整内容和选择顺序保留。
- 本批逐条整理适用场景、准备材料、可替换与固定条件、具体步骤、检查标准和小练习；作者原提示词、署名与来源另列，均保留未在生成工具中实测的说明。
- 每条新详情实时核对来源，剔除截断原文、缺段分镜、失效来源和分类不符候选；补齐完整中文译文，保护代码、地址、指定画面文字与台词。
- 新增 150 张本地封面；校验媒体可读取性，改善部分带提示词文字的列表缩略图；原效果媒体地址保留。
- 案例检查按实际选择清单计数，仍支持显式预期数量；新增 Git 发布基线增量校验，拒绝旧内容变化、重排、重复标识和重复原文。测试记录见 `reports/practice-cases-550-test-report.md`。

### 案例标签筛选

- 为全库 550 条独立整理用途与题材标签，保存在 `case-tags.json`；原作者字段、原文、案例顺序与媒体保持。
- 桌面点击标签，手机用两个紧凑选择框；两组标签与分类、关键词搜索取交集，显示匹配数量并支持分别取消或全部清除。
- 卡片和详情可点击标签查找同类案例；预览、详情前后、返回位置与刷新均保留筛选条件，列表位置按完整筛选组合分别保存。
- 标签白名单与归类数据进入生成检查，拒绝缺失、未知、重复标签；补组合筛选、链接往返、零结果和状态隔离测试。验收见 `reports/case-tags-test-report.md`。

---

## v1.74 · 2026-10-09

### 内容优化

- 复核 Jev 官方评测与训练解释、安全政策及提示词方法，展示日期和复核范围；PPT保留原评测日期并说明未重新实测，清理正文站内互链，修正工具教程的对话上下文说明。
- 案例原文、指纹、署名、媒体、来源与验证状态保持；13条具体教学覆盖独立保存，400页明确本站步骤/练习建议与未实测状态，禁止覆盖层改动来源字段。
- 视频13条补学习建议；Jev工具指南重新归组、保持地址，自测补材料/验收推荐与准确存储说明。

### 功能与检查

- 主站与静态词汇页共用摘要配置，去除静态页明文；处理存储不可用与当前页面内存认证，保留密码后深链恢复。
- 词汇中断恢复、单次请求超时/取消、备份校验/预览/去重合并及同源主题同步；取消前端等待不代表服务端已停止生成。
- 手机搜索、共用导航与视频入口、数据来源日期和过期提示；案例多词AND搜索；视频按钮与原生弹窗、焦点恢复、关闭停止播放。
- 固定案例复制/下载与自测完成动作统计仅在正式域名发送，不包含自由输入、答案、得分和作品，不把动作次数当作实际作品达标。
- 统一测试/构建/案例/链接检查，预测试生成必要静态配置，原构建入口与publish.sh自动执行；日报锚点使用VitePress实际解析结果，未修改GitHub Actions、base或CNAME。
- 同兼容范围依赖修复：Vue 3.5.43、PostCSS 8.5.29、nanoid 3.3.20、source-map-js 1.2.2；VitePress 1.x链仍有3项开发依赖审计提示，另作升级评估。

---

## v1.73 · 2026-10-06

### 预览链接保持密码访问流程

- 连续预览只在通过现有密码门后打开，避免原生弹窗位于访问密码页上方。
- 通过密码后继续打开链接中的目标案例；密码校验与访问标记保持原有规则。
- 补测未授权、错误标记和存储不可用场景，保留已授权的连续预览与返回行为。

---

## v1.72 · 2026-10-06

### 案例库连续预览与返回位置优化

- 列表封面打开大图/视频预览，按当前分类和搜索结果全量切换，显示计数与边界。
- 桌面支持左右方向键和 Esc；手机全屏展示，底部固定前后切换和查看方法。
- 详情顶部增加前后切换、返回预览与返回列表；明确携带来源列表，直接访问默认本分类。
- 按分类及搜索分别保存加载数量、原卡片与滚动位置；关闭或后退恢复原位。
- 切换和离开时停止视频，仅准备相邻封面；媒体失败保留封面、重试和继续浏览入口。
- 保留完整方法、提示词、作者与来源；生成 400 篇详情导航，完成构建和资源检查。

---

## v1.71 · 2026-10-06

### AI 创作视频新增 100 个案例

- 本次合并发布 v1.70 同步修复；发布前实抓最新排行榜与 2026-10-06 日报成功。
- 视频案例从 90 个增至 190 个，全库达到 400 个；原有 300 条数据和排序保留。
- 新增广告、烹饪、旅行、角色动画、动作和转场案例；补齐中文标题、摘要与 3 条完整中文译文。
- 细分分镜图制作、视频生成与界面演示的准备步骤；保存作者原文、署名、原始出处与 Goodcase 来源链接。
- 增量选取支持指定视频数量；导入校验批次数量、已有标识与重复原文，批次分类数量按实际计算。
- 本地封面逐张核对，替换 5 张过暗或主体尚未出现的开场封面；全库正文、来源原文校验、资源检查与构建通过。

---

## v1.70 · 2026-10-05

### 适配 AIHOT 新版排行榜与日报接口

- 排行榜按表头语义解析新版表格，迁移至 aihot.news，保留连续排名、重复模型、价格、评测数量和失败保留旧数据校验。
- 同步最新 30 个模型，展示 AIHOT 评分、评测覆盖比例和“待核验”价格，更新评分说明。
- 日报迁移至 /api/v1/dailies 与 /api/v1/dailies/{date}，适配 report、来源与链接字段，补齐每日概述和快讯。
- 最近 7 期全部抓取并校验后才写入；任一期失败则终止，避免入口回退或部分内容覆盖。历史文件保留。
- 使用真实页面/API 快照验证解析与故障保护；不修改 GitHub Actions 配置。

---

## v1.69 · 2026-10-05

### AI 实践案例集扩展至 300 个

- 新增 150 个 Goodcase 案例：图片 75、视频 45、网站与工具 30；累计 150/90/60，原有案例及顺序完整保留。
- 新增中文标题、摘要、步骤、来源原文和本地封面；补译 4 条完整提示词，整理常用镜头术语，保留代码、品牌及指定台词。
- 筛除重复原文、资料不全和图文不符候选；完善联系表单演示、提示词生成模板与视频编辑案例的使用边界。
- 采集和导入支持显式增量及重复导入保护；完整原文 SHA-256 校验、300 条页面资源检查和生产构建通过。
- 验证搜索、分页、双语复制、笔记下载、视频播放和手机宽度布局；未在生成工具中逐一复现作品。

---

## v1.68 · 2026-09-23

### 修复 AI 模型排行榜同步

- 适配 AIHOT 新版综合榜表格，同步机构数、评测数、评测证据、人民币价格与共识指数；校验行数、连续名次、重复模型和关键字段。
- 抓取或解析失败时保留原数据并立即让同步任务报错，取消两天内静默成功的处理。
- 榜单页面按浏览器当前时间检查，超过两天未同步时显示历史数据提醒和原榜入口；修正旧的美元及完整度说明。
- 不修改 GitHub Actions 配置；发布后沿用已有每日任务。

---

## v1.67 · 2026-09-23

### AI 实践案例集

- 新增三类案例入口、分类筛选、搜索和独立详情页；首批精选 150 个 Goodcase 案例（图片 75、视频 45、网站与工具 30）。
- 详情提供效果展示、中文讲解、完整原文与中文复制、笔记下载、作者来源。
- 从 1,206 条来源详情中按完整度、可复用性与题材分布筛选；语言不作为筛选条件。补译缺失中文，保留原文并校验 SHA-256。
- 案例快照随站构建，封面本地保存；视频按需从来源加载。移除文案分类，合并网页与工具为“AI 做网站与工具”。
- 首页增加案例入口，左侧导航使用AI 生成图片、AI 创作视频、AI 做网站与工具三分类；详情复用文章布局、面包屑和本页目录。
- 全局载入案例样式，修复生产页面样式缺失；卡片使用本地静态缩略图，移动端单列、适配深色模式。
- 案例 Markdown 由同一份数据生成，进入全站搜索；增加中文分词，修复中文关键词无法命中。
- 返回列表保留分类与搜索位置，视频支持分镜复制，工具组件支持一次复制中文指令和源码。
- 列表每次展示 12 条，仅读取摘要索引；完整提示词拆分到独立详情页面，避免一次加载全部案例。
- 将“来源标注的工具”统一改为“参考工具”，删除读者页中的未复现声明；内部保留来源与验证状态。
- 没有新增依赖或修改发布配置；完成构建、150 条资料校验及整站预览验收。

---

## v1.66 · 2026-09-22

### 进阶实践新文：《只输出判断的模型"Jev" 玩法指南》

- 新增 `docs/stage-2/jev-play-guide.md`：面向零基础读者的 Jev 上手文——主线是「只会涂答题卡的机器」：三种答题方式（选择题 Choice / 打分题 Score / 判断题 Noul）、怎么把工作拆成判断题（四句口诀）、四个玩法（批量过筛子 / 几道题一次问完 / 按把握大小分开处理 / 大模型干活 + Jev 验收）、什么时候别用（含自动驾驶默认倾向、自动交易翻车两个边界案例）
- 配图 10 张实拍 + 4 处 HTML 图示；配图经哈希对源重拷，去掉看不懂的「格式/工具调用报错率」柱状图；文案按 william 反馈两轮平实化（「都不是它的位置」→「都不适合用它」等）
- `stagesData.js` PRACTICE_LINKS 追加 `/stage-2/jev-play-guide`
- 素材：A251 / A252 / A254 / A258 / A259 + 主题笔记 system-one-decision-ai

---

## v1.65 · 2026-09-22

### AI 前沿新文：《Jev 背后的野心，是完全的自动化》

- 新增 `docs/frontier/jev-full-automation.md`：整理自公众号「橘AI」原创笔记（源：TypeSafe CEO Diogo Almeida 发布前演讲，YouTube 链接文内给出）——Jev 不生成文本、只输出带置信度的判断；正文六节：能力巅峰信任谷底 / RLHF 把人放进循环 / 谄媚与幻觉两个副产品 / 自动化为什么还没发生（RLVR×RLHF 拉扯）/ 软件行业窘境（量变非质变）/ Jev 第三条路（校准的决策），附 RLHF·RLVR·Jev 北极星对比表与"跟你有什么关系"三条
- 配图 1 处：原文头图（`docs/public/images/frontier/2026-09-22/jev-header.png`，1080×417，图源标注为公众号「橘AI」）
- frontier/ 目录按日期自动并入「AI 前沿」侧边栏，无需改 `stagesData.js`

---

## v1.64 · 2026-09-15

### 进阶实践新文：《跟 OpenAI 和 Anthropic 学写提示词》

- 新增 `docs/stage-2/learn-prompt-from-openai-anthropic.md`：从两份被公开的系统提示词（OpenAI Astra 5051 行 / Claude Opus 5 2049 行）+ 两家官方提示词指南里，提炼六条普通用户能直接抄的写法——正面说法代替否定式 / 角色一句话、重点写协作方式（两种人设模板）/ 批准放在最后一步（成品报批）/ 写清停止条件（三句可抄句式）/ 规则冲突听谁的（规矩三问自查 + 当场要求优先兜底句）/ AI 八股词黑名单（中文版可抄）；每课按"厂商原文 → 大白话转译 → 可抄写法"展开
- 配图 12 处：5 张真实截图（`docs/public/images/stage-2/2026-09-15/`，CL4R1T4S 仓库两份文件、Astra 权限段落、官方主动性提示词、官方 slop words 黑名单，逐张核查实物、图注按图片实际内容写、图源标一手出处）+ 7 张 HTML 图示卡（手册风格对照、正反对照、人设模板、派活对照、停止条件句式、规矩三问、六条自查清单）
- `stagesData.js` PRACTICE_LINKS 插入新文（位于 writing-no-ai-flavor 之后）
- 素材：A246 / A247（cxuan 系统提示词解读）、A244（官方指南六法则）；外部核验：OpenAI 官方博客 rethinking-skills-and-prompts-for-gpt-6-astra（真实可访问）、Anthropic 提示词工程文档（黄金法则、正面指导原则）
- 写作反馈：william 删去开头"最值得抄的作业"一句（铺垫腔），文章直接从两份文件公开切入

---

## v1.63 · 2026-09-12

### AI 前沿新文：《GPT-6 发布这一周回看：狂欢与思考》

- 新增 `docs/frontier/gpt6-week-review.md`：编年史结构回看 GPT-6 Astra 发布后七天——发布日能力+口号（Computer Use 首次解释）、同日官博跑分反复修改风波（幻觉率 4.2%→2.0%→恢复、Fable 5.1 87.8%→78%→83%、ARC-AGI-3 98.6%→99.99%，Fortune 背书）、民间实测爆发（10 个案例 + 边界：偏科/审美/稳定性/额度）、额度危机与推理档位科普（思考预算、Ultra=专项工作组、官方建议降档）、首席科学家《异类的心智》泼冷水（思维链监控变窄三原因、RSI 两根杠杆）、官方指南自曝五毛病 + slop words 黑名单、48 关验证码击穿 + 德语维基劫持插曲、Images 2.5 被忽略的更新；小结三个判断（进软件干活 / 跑分像广告位 / 盯规则补课速度）
- 配图 18 张（`docs/public/images/frontier/2026-09-11/`），全部逐张核查实物后选用：官方基准汇总、FrontierMath 对比图、Fortune 报道截图、办公室巡游/PCB/T 细胞演示（含 2 张原版 GIF）、祈年殿、海盗船自证、马里奥星球、金克斯失败对比、档位滑块 GIF、Tibo 降档建议帖、可监控性说明、官方指南首页、slop words 黑名单、reCAPTCHA 复选框、Images 2.5 换装/墨镜对比；图源均标一手出处（OpenAI 官博/开发者文档、Fortune、X 原帖、Google）
- 素材入库 A237–A245 共 9 篇（GPT-6 发布一周后实测/教程/官方文档簇，138 张图全部下载成功并逐张看过）；主题笔记 synthesize：openai-chatgpt-product-evolution（主更）、ai-agent-safety-risk、skill-design-methodology、ai-image-generation、llm-reshaping-software-and-work、desktop-agent-ecosystem、ai-learning-approach
- 关键数字核验：跑分修改细节对 A233 原文逐项核验；kb_curate 校验 258 篇 0 错误 0 警告

---

## v1.62 · 2026-09-08

### 视频课上新 ×2：Agent 沙箱科普 + AI 视频云端自部署

- 基础科普新增：小白debug《AI Agent的沙箱是什么？它和Docker容器/虚拟机有什么区别?》（BV14sorBiEgP，7:05，入库时 23.5 万播放）——物理机→虚拟机→容器→MicroVM 演进线 + 腾讯开源 CubeSandbox 架构，与 v003/v011 的 Harness 系列衔接出"执行环境"层
- 创作实战新增：小白debug《MiniMax-H3 API太贵？云端自部署，让成本压到 1/8》（BV1qebY6FEL6，9:47，入库时 22.6 万播放）——云 GPU 自部署视频模型全流程（Claude Code 当运维、SageAttention + Turbo LoRA 加速、RTX 超分、ComfyUI API 批量出片）；推荐语已标注 Akamai 商单属性
- 素材入库 V012、V013（转写稿 + 勘误表 + 帧导航 + notes）；主题笔记 synthesize：agent-harness-and-runtime（V012）、ai-agent-safety-risk（V012）
- V012 专名校验：Cubelet / E2B 兼容 / MiniMax 案例均对照 GitHub README 与公开报道核实；「原宝的在线编程」（4:09）查无公开署名，标 ❓ 待 William 裁决
- scripts 微调：kb_curate.py / kb_render_original_md.py 全文比对时忽略 Markdown 转义反斜杠（各 +2 行）

---

## v1.61 · 2026-09-04

### AI 前沿新文：《GPT-6 Astra 发布：Claude 封号潮后的白月光》

- 新增 `docs/frontier/gpt6-astra-after-claude-ban-wave.md`：以 Claude 封号潮（2025-09 地区限制 → 2025-11 首轮大规模封号 → 2026 年多轮收紧）为背景，拆解 GPT-6 Astra 发布——编程打平 Claude（平替而非升级）、Computer Use 独有优势、Codex 外部记忆、判断力、总账思维、安全新矛盾（行为更乖但思维链可监控性下降）、AGI 口径边界
- 配图 13 张（`docs/public/images/frontier/2026-09-04/`），全部逐张核查实物后选用：官方基准汇总、Altman 官宣帖、KiCad PCB、FreeCAD 变速箱、Computer Use / 编程 / OSWorld 成本 / 诱捕测试跑分表、PPT 与客户留存看板复刻对比、素数间隔论文、思维链可监控性说明、Claude 封号邮件实锤截图
- 素材来源：kb-articles A226–A230（GPT-6 Astra 发布五篇媒体资料簇）+ A213（Claude 封号个案）；封号潮规模数据经 WebSearch 交叉验证（Anthropic 透明度报告口径：2025 下半年封禁约 145 万账号、申诉成功率 3.3%）

---

## v1.60 · 2026-09-03

### 视频课上新 ×2：AI 常识（上）+ DeepSeek Harness 速通

- 基础科普新增：帧数燃烧《这才是你该知道的AI常识！(上)》（BV1bFXKBwECC，10:34，入库时 373.6 万播放）——与 v009 下集成对，基础科普板块凑齐"先看上集看关系、再看下集扫黑话"的组合
- 编程实战新增：程序员鱼皮《DeepSeek Harness 首发实测 + 入门教程》（BV1VkgK6NEZS，16:33，入库时 138.9 万播放），与 v002 Codex、v005 Claude Code 形成三件套
- 素材入库 V010、V011（转写稿 + 勘误表 + 帧导航 + notes）；主题笔记 synthesize：ai-learning-approach（V010）、agent-harness-and-runtime（V011）、deepseek-model-evolution（V011）
- 工具新增 scripts/chunk_transcribe.py：长音频按 210s/200s 分段转写再按时间戳合并（绕开单次执行 300s 上限），V010/V011 均为分段产物

---

## v1.59 · 2026-09-03

### 视频课上新：AI 黑话常识（下）· 帧数燃烧

- AI 基础科普板块新增第 9 条视频：帧数燃烧《耗时90天制作！这才是你最该学的AI常识！(下）》（BV1ri756dEzT，6:40，入库时 12.3 万播放）
- 素材入库为 V009（kb-articles/V009-ai-jargon-basics/：转写稿 + 勘误表 + 帧导航 + notes）；同步 synthesize 进 ai-learning-approach、agent-harness-and-runtime 两篇主题笔记
- 工具修复：kb_curate.py 此前只认 A 开头目录，视频条目全部误报 missing_article_dir（17 个假错误）；已支持 V 视频条目（校验 transcript.md / cover.jpg / bvid，豁免 original.json 等文章字段），验收首次全绿

---

## v1.58 · 2026-09-02

### 视频课卡片改均匀方块排版

- 所有卡片同尺寸（grid-auto-rows 等高 + 短标题），一行 4 张整齐平铺
- 卡片文字全部显示、零截断：去掉标题/推荐语 line-clamp 和 meta 省略号，放不下用小字号+紧行距消化
- 数据新增 cardTitle（卡片位短标题 ≤16 字），官方完整标题保留在弹窗

---

## v1.57 · 2026-09-02

### 视频课排版改紧凑 4 列

- 卡片墙桌面端一行 4 张（原 auto-fill 每行仅 2 张），窗口变窄逐级降 3/2/1 列
- 页面内容区借 pageClass 定向加宽到 1180px（照 vocab-book 加宽先例），卡片内字号/间距同步收紧（推荐语收敛到 3 行，卡高更齐）

---

## v1.56 · 2026-09-02

### 前言：第一条原则改写

- 「所有内容时效性均 ≤ 2 个月，持续更新」→「AI 更新速度很快，本站内容会持续更新」——旧表述承诺过硬（站内文章不乏超 2 个月仍有效的），新表述只承诺持续更新本身

---

## v1.55 · 2026-09-02

### 修复：视频课页标题分隔线在线上未消失

- v1.54 的覆盖样式写在页面 <style> 里，生产构建不加载该 CSS（线上只引 JS chunk），规则从未生效；改放进全站必加载的 custom.css（唯一 class 锁范围），构建产物已验证

---

## v1.54 · 2026-09-02

### 视频课页面：标题下分隔线去掉

- 页面标题不再带下划线（分类标题自带分隔线，双线显重复）；仅本页生效，文章页样式不动

---

## v1.53 · 2026-09-02

### 视频课页面精简

- `/videos/` 删除"这个板块讲什么"说明文案，进页面直接看卡片清单（William 反馈：不需要解释，大家都能看懂）

---

## v1.52 · 2026-09-02

### AI 视频课：首批 8 条全部上线

- `videosData.js` 从 2 条扩至 8 条（对应素材库 kb-articles V001–V008，视频入库流水线产物），新增 7 张官方封面 `docs/public/videos/covers/`
- 分类定型为五类：AI 基础科普 / AI 办公实操 / 提示词与 Agent 技巧 / AI 编程实战 / AI 创作实战（新分类，V007 漫剧）
- 推荐语执行新规范：≤60 字、写读者能得到什么、不写视频内部结构（2026-09-01 William 反馈沉淀，待按提案制并入 ai-site-writer）
- 内容构成：马克的技术工作坊 3 条（Agent Skill 底层逻辑 179万播放 / Harness / Codex）、秋芝2046 2 条（桌面 Agent / Claude Code 156万播放）、大梁Max WorkBuddy 教程、GenJi AI 漫剧全流程、跟我学个P 的 AI PPT 五家横评

---

## v1.51 · 2026-09-01

### 新文章：《用 AI 写材料，怎么才没有"AI 味"》（AI 进阶实践）

- `docs/stage-2/writing-no-ai-flavor.md`，物理存 stage-2 活动目录，PRACTICE_LINKS 注册在第 4 位（context-management 之后）
- 素材 A168（活人感写作 Skill 规则原文，含双版本快照）+ A221（StoryScope 研究）+ 外部对照搜索（检测工具看节奏指纹、post-editing 骨架残留研究、AI 味技术成因）
- 与 8-30 前沿文《为什么 AI 写的东西越来越一个味》主动错位：那篇讲"为什么"（认知），本篇只讲"怎么做"（操作手册），StoryScope 数据只取 2 个核心数字不展开四个习惯
- 结构：平均化本质 → 材料门槛（五件具体材料）→ 材料不够让 AI 追问/查/写短 → 四句写作规矩 → 三层自查；HTML 组件 4 个（三步分工流程卡、派活对照卡、追问提示词卡、自查表）
- william 两轮反馈修订：①去掉"三个带走的判断："标签式收尾，改为自然段落；②补视觉元素——开头加三步分工结构图、第一节配 StoryScope 叙事分布散点图（论文 Figure 2 裁掉正文残段，落 `docs/public/images/stage-2/2026-09-01/`）
- 验证：`npm run docs:build` 通过；Chrome headless 真实渲染确认四个组件、配图、侧边栏位置（进阶实践第 4 位）；自检清单全过（破折号 0、无夸张词、无说教、来源名仅扩展阅读、加粗标点无泄漏）

### 新板块：AI 视频课（/videos/）

- B 站 AI 学习视频精选卡片墙：`docs/videos/index.md` + `docs/.vitepress/videosData.js`（唯一数据源，头注释含入库→推荐→发布流程）+ `theme/components/VideoBoard.vue` 渲染
- 导航与侧边栏各加「AI 视频课」入口（config.js）；BOARDS 已含 videos 归属
- `BilibiliVideo.vue` 新增可选 `cover` 属性：封面本地路径（`docs/public/videos/covers/`），不传回退黑底占位；`stage-1/ai-terminology.md` 视频卡片补上封面
- 首批 2 条：V001 桌面 Agent 教程（秋芝2046）+ AI 术语视频封面补挂
- 随本次一起入库的脚本改动：`scripts/kb_render_original_md.py`、`scripts/kb_source_risk.py`（素材库工具链），`kb_curate.py` / `kb_ingest.py` / `wechat_fetch.py` 配套更新
- 验证：build 通过；/videos/ 页面 Chrome headless 渲染确认（侧边栏入口、分类、封面卡片、推荐语）

---

## v1.50 · 2026-08-30

### 新文章：《为什么 AI 写的东西越来越一个味？》（AI 前沿）

- `docs/frontier/ai-writing-same-flavor.md`，素材 A220（五模型同题仿写体感）+ A221（StoryScope 研究）
- 主线：StoryScope（arXiv:2604.03136，马里兰大学 / Google DeepMind，COLM 2026）用 10,272 道题 × 6 来源共 61,608 篇故事证明 AI 味在叙事骨架不在词句（304 项叙事特征、93.2% macro-F1）；四个结构习惯数字对照（讲透主题 77% vs 52%、无支线 79% vs 57%、闭环收尾 69% vs 46%、展示而非直说 81% vs 38%）；趋同三因（后训练磨平、评测奖励平均分、合成数据回流，按证据边界写为风险机制）；表面改写实验（95.5%→93.9%）+ 模型自评与人盲选对不上的体感对照
- 收尾按 william 反馈从"三样值钱的东西"（偏判断）改为"材料、结构、句子"三层落地去法，附「可以直接抄进提示词的四句」卡片
- 配图 2 张：论文 Figure 1（流程）、Figure 2（叙事分布散点），均裁掉原图下方论文残段后落 `docs/public/images/frontier/2026-08-30/`；模型自评打分表按素材原图用 HTML 重画（原图是一手出处之外的作者自制表，规避图源归属问题）
- 验证：`npm run docs:build` 通过；`dist/frontier/ai-writing-same-flavor.html` 存在且 grep 到正文；自检清单全过（无破折号、加粗标点在外、来源名仅扩展阅读）

---

## v1.49 · 2026-08-24

### 修复：全站 18 处加粗失效、星号在页面上原样显示

- 现象：多篇文章正文出现字面 `**` 符号（如"**医疗是最典型的对照组。**"），加粗未生效——william 读文时发现
- 根因：CommonMark 规则——闭界定符 `**` 前面是标点（。或 "）、后面紧跟汉字时不构成合法强调，星号按字面输出；段落收尾的 `**` 不受影响
- 扫描方法：markdown-it（commonmark 预设）逐行渲染全站 docs/，输出残留 `**` 即失效点；命中 4 个文件 18 处：`frontier/ai-amplifier-not-replacement`（5 处）、`frontier/ai-race-three-fronts`（3 处）、`frontier/org-form-moat`（1 处）、`stage-4/workbuddy-word-excel-ppt`（9 处）
- 修法：句号移出加粗（`**……。**X` → `**……**。X`）；org-form-moat 一处引号收尾的改为把"存在"并入加粗（`**新的"人"**存在：` → `**新的"人"存在**：`）
- 验证：复扫 0 残留；`npm run docs:build` 无报错
- 规范沉淀：`skills/ai-site-writer/SKILL.md` 自检清单与 AVOID 各补一条——加粗整句时结尾标点放 `**` 外面（william 已批准）

---

## v1.48 · 2026-08-24

### 修复：模型排行榜同步脚本适配源站改版，榜单恢复更新

- 故障：8/21 起 `daily-leaderboard.yml` 每天正常运行（绿色），但榜单数据停在 8/20——脚本报 warning「字段解析失败: score#0」后按既有设计保留旧数据、exit 0 静默退出
- 根因：源站 aihot.virxact.com/leaderboard 页面改版——①分数 `<strong>` 新增 aria-hidden 属性，旧正则要求裸标签匹配失败（报错点）②价格区 `lb-pricing` 容器拆成 `lb-input-price` / `lb-output-price` 两个独立单元格，旧正则静默失效
- 修复 `scripts/sync-leaderboard.mjs`：score 正则放宽为 `<strong[^>]*>`；价格改为按两个单元格分别解析（单元格内无 `<strong>` 即「暂无」，保持 null）
- 新增防呆：解析失败时若旧数据已超 2 天未更新，exit 1 让工作流变红（触发 Actions 失败通知），避免再次静默过期；2 天内的偶发失败仍保留旧数据、不中断
- 本地实测：30/30 行解析成功，榜单同步至「8月21日 20:00」（源站自身最新即此）；各模型价格从全 null 补全为人民币价格；排名有真实变化（GLM-5.3 升至第 5、Gemini 3.7 Flash 新上榜第 6）
- 验证：`npm run docs:build` 无报错

---

## v1.47 · 2026-08-23

### 内容：进阶实践新文《Harness 解读与 DIY 玩法》

- 新增 `docs/stage-2/harness-diy.md`：Harness 进阶实战——①六个零件拆解（工具/提示词/上下文/运行日志/权限审批/界面，HTML 对照表）②同模型跨 Harness 实测（同一个 V4 Flash 在 DeepSeek Harness / Reasonix / Codex 做同一 Three.js 滑沙游戏，产物差异肉眼可见，注明单次案例边界）③DIY 三档：一档"你已经在 DIY"（做过的事 ↔ 零件对照表 + 三个实战动作：重复劳动写成 Skill、项目写 AGENTS.md、MCP 按工作流接线）；二档 DeepSeek Harness 三玩法（换模型接 40 家厂商 / 切四种预设模式 / 装插件：官方仓库 + dsh-plugin 标签页 + 设置页 ZIP + 创造模式自己写）；三档 Codex Harness 开源三接法（App Server / codex exec / SDK）④风险与权限三档
- 素材出处：kb-articles A177–A180、A195、A197、A009 七篇 + `topics/agent-harness-and-runtime.md` 主题笔记；官方 GitHub 仓库核实安装命令（`npx @deepseek-ai/dsh web`）、产品形态（Web UI / TUI / Headless，无独立桌面客户端）与 `dsh-plugin` 社区插件标签
- 配图 13 张拷至 `docs/public/images/stage-2/harness-diy/`：候选 20+ 张逐张视觉核查后选定（跨壳对比三产物、Codex 翻本地项目过程、模型切换、四种模式预设页、插件配置页、社区插件 2 张、轨迹视图、架构总览、权限三档、Codex 嵌入架构）；素材笔记三处图文标注不符（A178/016 实为 Codex 插件商店、A180/011 实为 API Key 弹窗、A197/024 实为插件配置页），全部按实物写图注或弃用；结构图 4 张 HTML/CSS 内联
- `stagesData.js` 的 PRACTICE_LINKS 末尾登记 `/stage-2/harness-diy`，池内 8 篇；侧边栏自动收录
- 写作过程：选题三方案带推荐 → william 选方案 A → 大纲确认 → 初稿 → william 三轮反馈修订（定义句去"站得住"、加粗只留核心短语；正文统一称 Harness、"壳"只留开头解释段；一档补三个实战动作；玩法三补安装命令/插件获取三渠道/具体插件实例；标题瘦身防侧边栏截断；结尾改名"三句话收尾"）
- 验证：`npm run docs:build` 无报错；dist 产物确认 13 张图全部输出；本地预览页面 200；自检正文 0 破折号、无夸张词、来源名仅出现在扩展阅读

---

## v1.46 · 2026-08-21

### 内容：进阶实践新文《如何用 AI 做深度行业调研》

- 新增 `docs/stage-4/ai-industry-research.md`（约 4500 字）：AI 深度调研五步流程——①说清楚任务（随口发问 vs 决策式提问对照卡）②让 AI 出调研任务简报（五模块：要帮什么忙/有哪些想当然/拆成小问题/去哪找证据/交成什么样，附可直接复制的简报提示词）③AI 搜集、人盯证据（硬证据与软信息分级表；OpenAI 2025 幻觉论文：考核机制奖励给答案、惩罚说不知道；社媒看"怎么说"、交易平台看"买不买"）④逐项核对（抽查来源/重算指标/让 AI 找反例/标把握程度，含公安部网安局通报"80 后死亡率"假数据、ChatGPT 编造《华盛顿邮报》出处两个公开案例）⑤结合调研形成自己的判断（AI 参谋、人拍板；值得试/再看看/别干了三选一；小成本验证带停止条件；项目文件夹沉淀模板）
- 素材出处：kb-articles A189–A194 六篇调研主题素材 + `topics/ai-deep-research-methodology.md` 主题笔记；外部补充 OpenAI 幻觉根因论文（Datawhale 转译）、深度研究工具"先出计划再确认"机制；扩展阅读 6 条
- 配图 2 张拷至 `docs/public/images/stage-4/2026-08-21/`：7 张候选逐张视觉核查后选定（WorkBuddy 调研任务界面、小红书博主分析报告成品截图）；手绘概念图与带课程水印的 PPT 弃用，结构图全部 HTML/CSS 内联
- `stagesData.js` 的 PRACTICE_LINKS 末尾登记 `/stage-4/ai-industry-research`，池内 7 篇；侧边栏自动收录
- 写作过程：william 三轮反馈修订（"便宜/值钱"等经济学隐喻与"假设树/前提审计"黑话全部改大白话；第二节重排为"先让 AI 出简报"动作优先；第五节改为"结合 AI 调研，形成自己的判断"并明确 AI 参谋、人拍板）
- 验证：`npm run docs:build` 无报错；dist 产物抽查通过（页面标题、收尾句、两张图片均输出）；自检正文 0 破折号、无夸张词、来源名仅出现在扩展阅读

---

## v1.45 · 2026-08-19

### 内容：AI 前沿新文《AI 能放大人的能力，但替代不了人》

- 新增 `docs/frontier/ai-amplifier-not-replacement.md`（约 3500 字）：基于李飞飞 Huberman Lab 82 分钟访谈，论证"AI 是放大器不是替代者"——视觉智能来路与 ImageNet、"统计规律的懂 ≠ 体验的懂"、私人体验无数据是替代论根上站不住的原因；给出"数据够不够、失败代价大不大、人保留哪些控制权"三问分工框架（HTML 对照图），套医疗 / 影视 / 机器人三个场景；教育节落在依赖与封禁之间的第三条路 + 苏格拉底式追问；收尾三个带走判断
- 素材出处：kb-articles A182（量子位中文编辑版）+ A188（观澜翰墨中英对照转录），同一场访谈的速读版与长篇转录配套使用；文末扩展阅读附两文 + Huberman Lab 原帖外链
- 配图 3 张拷至 `docs/public/images/frontier/2026-08-19/`：候选 28 张逐张视觉核查后选定（访谈画面 2 张 + 《超能陆战队》大白 1 张），图注标一手出处（Huberman Lab / 迪士尼）
- 选题按前沿文流程走：素材聚类 → 3 方案带推荐 → william 选定方案 A 并改定标题 → 大纲确认后动笔
- 验证：`npm run docs:build` 无报错；dist 产物抽查通过（页面标题、正文专有词、图片引用）；临时 dev server 访问文章页与图片均 200（已关闭）；自检全文 0 破折号、来源名仅出现在扩展阅读

---

## v1.44 · 2026-08-14

### 内容：AI 前沿新文《后训练、Harness、价格战，AI竞赛的三条战线》

- 新增 `docs/frontier/ai-race-three-fronts.md`（约 4500 字）：以 8 月 12–14 日 72 小时内三波新闻为线索，讲清 AI 竞赛同时开打的三条战线——后训练（GLM-5.3 / V4 Pro 基座不动、能力大涨）、Harness（DeepSeek 开源 Agent 框架，"模型 + 壳"）、价格战（V4 Pro 涨价 12 倍 + Gemini/Grok 性价比反攻），收尾给三个带走判断
- 素材出处：kb-articles 当日入库 A171–A181（文末扩展阅读已附 10 篇公众号原文外链）：量子位 / cxuanAI / AI科技评论（GLM-5.3 三篇）、机器之心 / 爱范儿 / 智东西 / 数字生命卡兹克（DeepSeek Harness 四篇）、AI范儿 ×2（涨价分析 + 海外反攻）、橘AI（V4 Pro 快讯）
- 配图 7 张拷至 `docs/public/images/frontier/ai-race-three-fronts/`，全部经视觉核查后选定（素材笔记标注与图片实物不符的 1 张已弃用换选），图注均标来源
- 侧边栏与首页动态面板由 autoItems 自动收录，无配置改动；写作规范：独立成篇无站内互链，外链仅在扩展阅读区
- 验证：`npm run docs:build` 无报错；dist 产物抽查（页面标题、首页 2 处引用）

---

## v1.43 · 2026-08-10

### 内容：下线两篇进阶实践文章

- 删除 `docs/stage-4/read-long-doc.md`、`docs/stage-4/merge-messy-tables.md`（william 评审后决定下线；两文无配图、无落地页引用，无残留资源）
- `stagesData.js` 的 PRACTICE_LINKS 同步移除两条，池内恢复 6 篇；侧边栏自动消失
- 站内更新日志 2026-08-10 分节中对应两条新文章公告一并撤下
- 验证：`npm run docs:build` 无报错

---

## v1.42 · 2026-08-10

### 修复：侧边栏「AI 模型排行榜」格式与同级栏目对齐

- 问题：「🏆 AI 模型排行榜」为裸直链，与「🔥 AI 日报」「🔭 AI 前沿」的折叠组样式不一致（缺展开箭头）
- 修复：改为「链接 + 折叠组」结构（config.js），子项：完整榜单（/model-ranking/）、AIHOT 原榜 ↗、共识分计算规则 ↗
- 验证：`npm run docs:build` 无报错

---

## v1.41 · 2026-08-10

### 功能：AI 模型排行榜（AIHOT 数据每日自动同步）

- 新增站内栏目 `/model-ranking/`：`docs/model-ranking/index.md` + `docs/.vitepress/theme/components/ModelRanking.vue`，展示 AIHOT 模型榜前 30 名（排名/厂商/上线日期/评测完整度/输入输出成本/共识分），附三指标读法说明、来源署名与原榜/规则页外链
- 数据链路：新增 `scripts/sync-leaderboard.mjs`（`npm run sync:leaderboard`），抓取 AIHOT 公开榜单页 SSR HTML 解析生成 `docs/.vitepress/data/leaderboard.json`（官方 v1 API 暂无榜单端点，2026-08-10 核实 openapi-v1.json）；解析失败保留旧数据、构建不中断（输出 ::warning::）
- 自动化：新增 `.github/workflows/daily-leaderboard.yml`，每天北京时间 11:12 同步，数据变化时自动 commit 并触发 deploy（机制与 daily-hot-digest 相同）
- 首页（`HomeHero.vue`）：动态面板置顶「🏆 AI 模型排行榜」条目——金色实心徽章（108px 与标签列对齐）、左列 No.1-5 右列 No.6-10 双列网格（grid-auto-flow: column）、前三名名次统一金色、附共识分（如 87.7分）；面板整体压缩（标题 16px、正文 12.5px、行距收紧）；左列文案改垂直居中消除大段空白；页头「查看本期」改「查看全部」指向 /hot/；移除底部「每日自动同步 · AIHOT 精选 / 全部日报」栏
- 侧边栏：「AI 最新动态」板块新增 🏆 AI 模型排行榜入口（config.js）；组件注册 theme/index.js
- 许可核查：AIHOT 公开使用规则 v1.0（2026-08-10 生效）——组织内部使用免费无需申请，本站密码门 + noindex 定位内部学习，来源署名保留；iframe 嵌入已被对方 X-Frame-Options: SAMEORIGIN 禁止，故采用数据同步自渲染
- 同批带上：进阶实践 2 篇新文入库配置（stagesData.js：`/stage-4/read-long-doc`、`/stage-4/merge-messy-tables`，文章文件随本次首次入库）；`.gitignore` 增补（iCloud 冲突副本、私有工作资料排除）；`publish.sh` 新增 iCloud 冲突副本提交拦截
- 验证：`npm run docs:build` 无报错；dist 产物逐项核验（榜单 30 行/首页条目置顶/侧边栏/来源与规则外链/无旧名残留/无 footer 残留）

---

## v1.40 · 2026-08-03

### 内容：进阶实践新文《给 AI 派活：把任务说清楚，把"完成"定义明白》

- 新增 `docs/stage-2/define-done.md`（约 2900 字）：面向非技术读者讲"派活"——操作指令 vs 完成定义的观念转变、任务适合度判断表（吴恩达三条 + 别派清单）、五格任务单（最终结果/范围/约束/完成条件/停止条件）、模糊形容词天敌、大纲→初稿→修改的迭代节奏、意图衰减与重申目标、普通人四招验收法
- 素材出处（kb-articles，文末扩展阅读已附原文外链）：A010 Z Potentials/吴恩达（迭代工作流、适合度判断）、A052 AI的岔路口（/goal 五段式、意图衰减、架构师握手）、A140 cxuanAI（验证器、定义结果与验收）
- 配图 3 张（取自 A052 原文水墨配图，图注已标出处）：`goal-vs-command.webp`（指令 vs 目标）、`task-brief-five-grids.webp`（五格任务单）、`intent-decay.jpg`（意图衰减）
- 文章顺序：`PRACTICE_LINKS` 第 1 位插入 `/stage-2/define-done`，池内顺序现为 派活 → 提示词 → 上下文 → Skill → Loop → 多 AI 协同；侧边栏与 stage-4 落地页自动收录
- 写作规范遵守：独立成篇无站内互链（已扫描 0 处）、/goal 与 Steering 等概念全部去工具化改写、与 loop-engineering 的机器验证内容做了边界切分
- 文件：`docs/stage-2/define-done.md`、`docs/.vitepress/stagesData.js`、`docs/public/images/stage-2/` 新增 3 图
- 验证：`npm run docs:build` 无报错；dist 页面与 3 图产物逐一确认；git status 无 iCloud 冲突杂文件；dev 服务器实测文章页/配图/首页均 200

---

## v1.39 · 2026-08-03

### 内容：进阶实践新文《上下文管理：AI 为什么会"忘事"，以及怎么喂对资料》

- 新增 `docs/stage-2/context-management.md`（约 2900 字）：面向非技术读者讲上下文管理——AI"忘事/跑题"的桌面类比、常驻（稳定事实+红线）vs 按需（SOP/资料）分流、"数据先于提示词"、长任务分治/隔离/压缩三招、个人背景文档、投喂安全底线
- 素材出处（kb-articles，文末扩展阅读已附原文外链）：A099 赛博禅心（常驻 vs 按需、中间过程隔离）、A141 董科含（数据先于提示词、个人背景文档）、A044 大刘（喂对上下文、安全底线）、A108 Datawhale（上下文机制综述）
- 文章顺序：`PRACTICE_LINKS` 第 2 位插入 `/stage-2/context-management`（Prompt 进阶之后、写好 Skill 之前），池内顺序现为 提示词 → 上下文 → Skill → Loop → 多 AI 协同；侧边栏与 stage-4 落地页自动收录，config.js 零改动
- 写作规范遵守：独立成篇无站内互链（已全文扫描 0 处）、去工具化表述（Claude Code 概念全部翻译成通用语言）、2 个内联样式表格 + 总结卡片沿用既有绿色样式体系
- 文件：`docs/stage-2/context-management.md`、`docs/.vitepress/stagesData.js`
- 验证：`npm run docs:build` 无报错；dist 产物、落地页收录、无站内互链逐项检查通过；dev 服务器实测首页与文章页均 200

---

## v1.38 · 2026-08-03

### 功能：全站深色模式上线（深绿配色，延续品牌色）

- 核心机制：`config.js` 由 `appearance: false` 改为 `appearance: true`，恢复 VitePress 原生深色切换（首次访问跟随系统偏好，用户手动切换后自动写入 `localStorage` 记住选择）
- 配色策略：不沿用 VitePress 默认中性灰，自建 `--kb-*` 语义变量在 `:root`（浅色）与 `.dark`（深色）双套定义；深色背景取墨绿黑（`#1f2e24`/`#16261c`），主题色提亮到浅绿（`#6dbf8a`）保证暗背景对比度
- 切换入口：文章页侧栏顶部图标组（收起/沉浸/搜索）新增第 4 个 ☀️/🌙 图标，调用 `useData().isDark` 切换；窄屏沿用 VitePress 汉堡菜单内原生按钮
- 文章内联彩色块的深色兼容：多篇深度文章（world-model、loop-engineering 等）用内联 style 写了浅色对比卡片，**文章源码零改动**，统一用一条 `.dark .vp-doc div[style*="background"]` 全局滤镜 `brightness(0.82) contrast(1.05)` 压暗
- 首页夜景：`HomeLayout` 深色覆盖色板 token（`--green-*`/`--ink`/`--cream`）；`HomeHero` 山水 SVG 用 `filter: brightness(0.5) saturate(0.6)` 整体压暗成夜景，白色半透明玻璃面板换深绿半透明
- 组件适配：`PasswordGate`（密码门夜景）、`AiAbilityQuiz`（`--paper`/`--muted` token 深色覆盖，Canvas 分享图保持浅色不变）、`HomeNav`（导航/搜索框深色）
- 关键修复：`:root` 里曾把 `--vp-c-text-1` 硬设成深绿（浅色文字色），导致深色背景下文章正文「深字配深底」看不清；在 `.dark` 块补上 `--vp-c-text-1/2/3` 的浅色覆盖，正文恢复正常可读
- 遗留：词汇本 `/vocab-book` 为 iframe 嵌入，深色仅跟随系统 `prefers-color-scheme`，暂不响应主站点手动切换，留作后续优化
- 文件：`docs/.vitepress/config.js`、`docs/.vitepress/theme/custom.css`、`docs/.vitepress/theme/HomeLayout.vue`、`docs/.vitepress/theme/components/{HomeHero,HomeNav,SidebarHeader}.vue`、`docs/.vitepress/theme/PasswordGate.vue`、`docs/.vitepress/theme/components/AiAbilityQuiz.vue`
- 验证：`npm run docs:build` 无报错；浏览器实测文章正文色值由 `#1a2e20` 修正为 `#d6e0db`，深色下清晰可读

---

## v1.37 · 2026-08-01

### 功能：首页「AI 最新动态」新增前沿头条
- 列表第一条固定展示最新 AI 前沿专题：新增构建时数据加载器 `docs/.vitepress/data/frontierLatest.data.js`，按 frontmatter `date` 时间戳取 `frontier/` 最新一篇（排除 index.md 落地页），发布新专题后自动更新，无需手动维护
- 日报条目从 6 条减为 5 条，面板总条数与高度不变；头条直达专题文章页，其余条目仍指向当日日报锚点
- 样式：头条标签为金色「🔭 最新前沿观察」；所有分类标签统一固定宽度 108px + 内容左对齐，符号与标题整列严格对齐
- 修复：frontmatter `date` 被 YAML 解析为 Date 对象，初版按字符串排序导致取到旧文章，已改为时间戳排序
- 文件：`docs/.vitepress/theme/components/HomeHero.vue`、`docs/.vitepress/data/frontierLatest.data.js`
- 验证：`npm run docs:build` 无报错；构建产物逐条检查头条链接、标签样式、列表条数均正确

---

## v1.36 · 2026-08-01

### 内容：AI 前沿新增 DeepSeek 专题《DeepSeek 这盘棋：不追“最强”，追“够用、够快、够便宜”》
- 专题视角：把 2026-04-24 V4 首发（混合注意力架构把百万 token 推理计算量降到前代 27%、国产算力 Day 0 适配）与 2026-07-31 V4-Flash 正式版（不动架构只重做后训练、Agent 基准反超 Pro 预览版、Responses API + Codex 适配）串成一条线，讲清 DeepSeek 在 Agent 时代“够用、够快、够便宜、好接入”的打法
- 事实边界处理：官方跑分统一标注“DeepSeek 官方公布”并给出三问读法（谁跑的 / 是否同一套题 / 运行环境是否一致）；“Flash 反超 Pro”加了测试集版本与测试条件限定；融资估值数字标明仅为媒体消息（据凤凰网科技报道）
- 素材来源：kb-articles A137 / A138 / A139（2026-07-31 三篇）+ A018 / A019（2026-04-24 背景两篇）
- 文件：`docs/frontier/deepseek-v4-playbook.md`；配图 5 张存于 `docs/public/images/frontier/deepseek-v4/`
- 同日清理：删除两份同主题重复稿（`docs/frontier/deepseek-v4-posttraining.md` 与根目录 `deepseek-v4-posttraining.GLM版备份.md`）
- 验证：`npm run docs:build` 无报错

---

## v1.35 · 2026-07-31

### 安全：密码门改哈希比对（去明文）
- 现象：访问密码 `ai2026` 以明文硬编码在 `PasswordGate.vue`，F12 查看 source 即可看到
- 修复：改用浏览器原生 Web Crypto API 做 SHA-256 摘要比对，代码里只存十六进制哈希值，不再出现明文
- 影响：密码不变、用户无感；改密码方式见 `PasswordGate.vue` 顶部注释（`printf '%s' '新密码' | shasum -a 256`）

### 清理：移除未使用的本地内容后台（admin/）
- 背景：本地 Keystatic 后台（`admin/`，Next.js）自 2026-07-31 确认不再使用，AGENTS.md 已标注优先级最低；占 740M（含 node_modules 547M、4.7 万文件）
- 删除：`admin/` 整目录、`打开内容后台.command` 启动脚本、`package.json` 的 `admin:dev`/`admin:build` 脚本、`.gitignore` 中失效的 `admin/.next/` 与 `admin/out/` 规则
- 影响：网站本身不受影响；后续改依赖不再需要评估 admin

### 架构：自测题库去硬编码，改 topicMap 间接映射
- 问题：`aiQuizBank.js` 的 `dimensions[].links` 和 `levels[].stages` 把文章 `{text, href}` 写死在题库里，违反 AGENTS.md「不做站内互链」原则，且文章改 URL 自测推荐会坏
- 改造：新增 `topicMap.js` 作为推荐路径的单一映射源；题库只存稳定 `topic` 标识（如 `prompt-advanced`），`AiAbilityQuiz.vue` 渲染时经 `resolveLinks()` 解析为 `{text, href}`，未知 topic 自动跳过、去重
- 附带：`levels[系统构建者]` 的阶段推荐由已废弃的 `/stage-6/one-person-company` 改为 `/frontier/`（AI 前沿专区），更稳定
- 验证：`npm run docs:build` 无报错；node 跑通 5 组 resolveLinks 测试（去重/跳过未知/全 topic 完整性）均通过

### 新功能：词汇本上线「常见热词」（公共词库 + 两 tab 架构重构）
- 背景：词汇本原是纯个人查词工具（输入英文术语→调 AI 实时解析→存 localStorage），知识不共享、不沉淀；且原「学习历史」「查看词库」两个 tab 数据源完全相同（都来自 `words`，仅排序不同），存在重复
- 信息架构重构：精简为两个 tab——「我的词库」（默认，用户所有词按字母分组，含自查词 + 看过的热词）+「🔥 常见热词」（收录 39 个常见 AI 术语，站内高频 + AI 圈通用）；删掉重复的「学习历史」tab 及死函数 `getHistoryWords`
- 数据：新建 `docs/public/vocab/dictionary.json`（静态文件，随网站发布）；`index.html` 启动时 `fetch` 加载，不参与 VitePress 构建
- 热词落地机制：热词点开看详情即「落地」成个人词条（`adoptDictionaryWord`，幂等），自动从「常见热词」消失、进入「我的词库」——两个 tab 零重复、总数守恒（39 词始终找得到）
- 功能对齐：落地后的热词复用全部现有功能（懂了/还没懂/重新解读/深化解读/加星），状态持久化；唯一区别是热词无删除按钮（避免删公共词）。`bindCardEvents` 用 `ensureOperable()` 统一拦截 `dict_` 开头 id 的状态操作，先落地再执行
- 渲染：复用现有字母分组和 `renderCard` 卡片样式；`hideDelete` 选项控制删除按钮显隐，`isDictionary` 控制是否显示「加入我的词库」（落地后自动消失）
- 边界：词典词条 id 用 `dict_` 前缀与个人词条 `w_` 区分；字母索引点击在 dictionary 模式指向 `dict-group-*`；状态函数对无字段词条安全返回 false
- 验证：`npm run docs:build` 无报错；node 跑通多组测试（字段完整性/字母分组/搜索过滤/落地幂等/两 tab 不重复不遗漏/状态流转）均通过

---

## v1.34 · 2026-07-31

### 修复：文章日期行（.post-meta）被 H1 分隔线从文字中间穿过
- 现象：news 文章标题下的「日期 · 分类」小灰字被 H1 的 border-bottom 横线穿过，看起来像删除线，全站 16 篇 news 文章全部中招
- 原因：`.vp-doc h1` 带 `border-bottom: 2px solid #e2ebe5` + `padding-bottom: 0.5rem`，而 `.vp-doc .post-meta` 写了 `margin: -0.9rem 0 1.5rem` 向上贴标题，把日期行拉进了标题的边框区
- 修复：`.post-meta` 负 margin 改为 `0.5rem 0 1.5rem`，日期行落在分隔线下方；custom.css 注释补警告防止复发
- 验证：`npm run docs:build` 无报错；浏览器实测 2 篇 news 文章标题区渲染正常（线在上、日期在下）

---

## v1.33 · 2026-07-30

### 「AI 进阶实践」板块重做：5 篇旧文重写为 4 篇新文
- 素材全部取自 kb-articles 库内公众号笔记（A002/A008/A041/A090/A094/A104/A105/A106/A107/A108/A109/A113/A118/A119/A120），每篇附扩展阅读注明原作者与原文链接
- **删除**：`stage-3/agentic-ai.md`、`stage-3/ai-harness.md`（两页及其概念不再单独成文）
- **重写**：`stage-2/prompt-cases.md`（Prompt 进阶技巧：三个误区 + 四要素基本功 + 六个心法 + 两个万能加句）、`stage-3/loop-engineering.md`（五问题/五件套/定目标/古德哈特陷阱/L1-L3 上手路径/非编程场景）、`stage-4/multi-agent-teamwork.md`（拆派接验四步实践法 + 五种新型角色）
- **新增**：`stage-3/write-good-skill.md`（跑通-复盘-封装-回溯四步法、三层结构、Gene 研究的控制密度结论、最小模板）
- `stagesData.js` 的 PRACTICE_LINKS 更新为 4 篇（顺序即侧边栏顺序）；stage-3/4 index 页文案同步
- 题库 `aiQuizBank.js` 三处推荐链接改指新文；`ai-tool-data-flow.md`、`news/2026-07-17-kimi-k3.md` 中对 agentic-ai 的引用改为内联解释
- 验证：`npm run docs:build` 无报错；dist 中已删两页不存在；构建产物 grep 无指向已删页面的死链（hot/2026-07-08 一处为 fastcompany 外链 slug，非站内链接）

### 全站文章去站内互链：每篇独立成篇
- 起因：进阶实践四篇新文按"文章独立、不做站内互跳"原则写作后，全站普查同类问题
- 清理 16 个正文文件共 30 处站内互链：stage 学习文章 7 文件 12 处、frontier 前沿 5 文件 12 处（多为"本知识库的相关延伸"小节，整节移除）、news 新闻 4 文件 6 处（"上次报道"时间线引用，链接去掉了保留文字背景）
- 处理方式：链接改纯文字或改写为自足表述，不牺牲上下文可读性
- 保留不动：stage-3/5/6 index 三个"内容已搬家"导航跳转页（本身是导航）；`docs/changelog.md` 历史日志（带日期的历史记录，30 处链接均为当时事实陈述）
- 验证：全站 grep 正文（除索引页与 changelog）无残留站内链接；`npm run docs:build` 无报错

---

## v1.32 · 2026-07-30

### 内容归属重组：8 篇文章按四大板块新定位归位（URL 零变更）
- **工具快速上手扩至 8 篇**：WorkBuddy / Claude Code / Codex 三篇保姆级教程（原 stage-5）与 WorkBuddy 办公三案例、PPT 工具横评（原 stage-4）归入，按"通用对话工具 → 说话方法 → 场景横评 → 办公助手 → AI 编程工具"排序
- **使用注意事项补第 3 篇**：《AI 工具会把你的数据传到哪里》从工具上手移入
- **AI 进阶实践定为"不绑单一工具的技巧方法"扁平池（5 篇）**：Prompt 进阶（自 stage-2 移入）→ Agentic AI → AI Harness → Loop Engineering → 多 AI 协同；后续 Skill 写法、提示词新要求类新内容统一进这里
- **《一人公司》移入 AI 前沿**：补 `date: 2026-06-01`（git 首次提交日期），与专题按日期混排
- 实现方式：沿用"展示与目录解耦"原则，物理文件全部不动；`stagesData.js` 新增 TOOL_LINKS / PRACTICE_LINKS / FRONTIER_EXTRA_LINKS 清单作为唯一数据源，侧边栏（新增 `linkItems()`、`mergedItems()` 支持目录外长文）与面包屑（文件级显式归属优先于目录级默认）共用；stage-3/4/5 目录新增文件仍自动追加到对应模块
- stage-3/5/6 不再承接新文章，其 index 页改为"内容已搬家"指引；stage-2、stage-4 落地页文案按新定位重写
- 题库修复：`/stage-2/agent-tools` 坏链（404）改为 marvis-guide；推荐学习路径"阶段一/二/三/五/六"旧名换新板块名
- 7 篇正文旧叫法文字修正（"阶段三""第五阶段""AI Agent 使用板块"→ 新板块名），链接 URL 均未变
- 验证：`npm run docs:build` 无报错；构建产物脚本校验侧边栏顺序（工具 8 篇 / 注意 3 篇 / 进阶 5 篇）与面包屑归属（教程→基础学习、一人公司→最新动态/前沿、Prompt 进阶→进阶实践、数据文→注意事项）全部通过

---

## v1.31 · 2026-07-28

### 新闻：Kimi K3 正式开源（附「开源战争」产业解读）
- 新增 `news/2026-07-28-kimi-k3-open-source.md`：7 月 27 日 K3 兑现开源承诺（权重 + 47 页技术报告 + MoonEP/FlashKDA/AgentENV 三套基础设施），黄仁勋公开信与几十家公司签名墙、Anthropic 缺席并唱反调、「退出能力」选型建议；素材取自当日入库的 5 篇公众号笔记（A131–A135）
- 配图 2 张（公开信签名墙、技术报告成本—能力对比），存 `docs/public/images/news/2026-07-28/`，图注标注公众号图源

### 新闻标题去掉日期前缀（15 篇批量）
- 老格式「2026/07/17 · 标题」改为「纯标题 + H1 下小灰字日期行」：侧边栏不再被日期拉长（其实 `mergedItems()` 本来就正则去前缀，本次是把源头洗干净），文章页仍保留日期上下文
- 15 篇老新闻 frontmatter `title:` 与 H1 同步去前缀，文件名/URL/frontmatter `date:` 均不动，无外链失效风险
- custom.css 新增 `.post-meta` 规则（13px 灰字、负 margin 贴近 H1），新稿与 15 篇老稿统一用 `<p class="post-meta">日期 · AI 新闻</p>`
- 验证：`npm run docs:build` 无报错；构建产物抽查新稿日期行/双图、老稿新标题均正常

---

## v1.30 · 2026-07-28

### 词汇本去壳融合：与站点页面一体化
- 嵌入站内时（检测 iframe 自动加 `embedded` 类）脱掉词汇本自身外壳：去卡片边框/圆角/阴影/渐变背景/四周留白，绿色面板与内容区边缘对边缘平铺，消除"页面套页面"的多层边框线；直开 `/vocab/` 保留原卡片外观
- `/vocab-book` 页 VPDoc/vp-doc 内边距清零，iframe 正好填满内容区，外层不滚动
- 暗色模式补全：dark 下 surface/text 系列变量从藏蓝系改为绿灰系（v1.28 漏改，暗色下卡片呈藏蓝色），侧边栏暗色压深；嵌入模式暗色背景对齐 VitePress `#1b1b1f`
- 验证：构建无报错；无头 Chrome 截图浅色桌面/手机/暗色三视角验收（证据在 `qa-shots/`）

---

## v1.29 · 2026-07-28

### 词汇本嵌入页改用文档布局（体验与文章页统一）
- `/vocab-book` 从 `layout: page` 全宽页改为标准文档布局：左侧站点目录正常展示并高亮当前项，词汇本压缩进右侧内容区，桌面端与其他攻略页观感一致（顶导航同样自动隐藏）
- frontmatter 用 `aside: false`（去掉右侧空目录栏，同时让 780px 正文宽度限制不生效）+ `pageClass: vocab-book-page`（定制样式挂载点）
- `VocabEmbed.vue` 高度改为 `calc(100dvh - var(--vp-nav-height) - 偏移量)`，偏移量按断点适配文档布局上下留白；custom.css 新增该页内容区放宽与吃掉 VPDoc 底部留白的规则，保持外层不滚动、无双滚动条
- 移动端保持顶部导航 + 汉堡菜单，与文章页一致

---

## v1.28 · 2026-07-28

### AI 学习词汇本接入站内，不再跳转新标签页
- 新增站内嵌入页 `/vocab-book`：`layout: page` + 新组件 `VocabEmbed.vue`，iframe 全视口嵌入（保留顶部导航、无文档侧边栏、无双滚动条）
- 全部入口改为站内跳转：顶部导航、内容页侧边栏、首页导航栏（HomeNav）、首页工具卡片（HomeHero）、首页特色专区数据源（HomeFeatures）
- 老地址 `/vocab/` 仍可直开，已分享链接不受影响；词条数据（localStorage key 未动）与密码门（`kb_auth_v1` 与主站共用，不重复弹门）均不受影响

### 词汇本 UI 对齐主站深绿风
- 31 处配色从紫蓝渐变系替换为主站深绿系（侧边栏、主按钮、卡片、标签、暗色模式变量等；密码门原本已是深绿未动）
- 应用图标由原紫蓝 PNG 色相旋转生成深绿版 `app-icon-green.png`（256px / 47KB，原图保留未删）
- 仅改 CSS 与图标，词汇本 JS 逻辑零改动

### 技术
- `VocabEmbed.vue`：iframe 高度 `calc(100dvh - var(--vp-nav-height))`，外层页面不滚动
- 验证：`npm run docs:build` 无报错；首页全部链接与构建产物逐一比对；无头 Chrome 截图验收（桌面 1440×900 / 移动 390×844，证据在 `qa-shots/`，已 gitignore 不入库）

---

## v1.27 · 2026-07-28

### 首页全面改版
- 新 slogan：「零门槛学 AI，成为 AI 时代超级个体」（两行排版，桌面端防折行），删除副标题
- 按钮改为「进入 AI 基础学习」（→ /stage-1/）与「发现更多 AI 实践」（→ /stage-4/）
- 右侧原六阶段路径图替换为「AI 最新动态」面板：构建时自动解析 hot/ 最新一期日报，展示 6 条动态（分类标签 + 标题），点击条目锚点跳转到日报页对应内容（站内跳转，不依赖外网）；面板头尾保留「查看本期 / 全部日报」入口
- 「AI 学习小工具」（AI 能力自测 + AI 学习词汇本两张卡片）并入首屏左列，首页合并为完整一屏；左右两列顶底对齐，容器收窄至 1280px
- 页脚收成一行细条，文案全站统一为「仅用作个人 AI 学习，请勿商用」（含 config.js themeConfig.footer）

### 全站内容结构改版（四大板块）
- 顶部导航（首页 + 内容页统一）：AI 最新动态 / AI 基础学习 / AI 进阶实践 / AI 能力自测 / AI 学习词汇本
- **AI 最新动态** = AI 日报（hot/，侧栏带最近 7 期归档）+ AI 前沿（原 news/ 15 篇与 frontier/ 9 篇合并，按日期倒序混排，显示时剥离日期前缀）
- **AI 基础学习** = AI 快速认知（stage-1）+ AI 工具快速上手（stage-2 教程类）+ AI 使用注意事项（新模块：安全红线 + 学新不学旧）
- **AI 进阶实践**（原「AI 实践技巧」改名）= 扁平文章池不设模块：思路方法（stage-3）+ 岗位实战（stage-4）+ Agent 教程（stage-5）+ 创意创业（stage-6）
- stage-1~6 全部摘除「阶段」序号，相关页面标题与正文交叉引用同步改写（changelog 历史记录未动）
- 面包屑升级为「板块 / 模块」两级；所有目录与 URL 保持不变，旧链接全部有效
- 已不在侧栏的旧栏目首页（/news/、/stage-3/、/stage-5/、/stage-6/）仍可通过链接直达

### 侧边栏 UI 重构
- 三级层级分明：一级板块（衬线加粗墨绿 15.5px，无图标）/ 二级模块（无衬线 14px，带图标）/ 文章（13px + 左侧竖向导轨）
- 模块标题不参与当前页高亮，绿色高亮只留给具体文章；前言居首、更新日志收尾，按 href 定向套用一级标题样式
- 板块与模块默认全部折叠（手风琴），仅自动展开包含当前页的那一条链

### 技术
- 新增构建时数据 loader `docs/.vitepress/data/hotLatest.data.js`：取最新日报前 6 条，按与 VitePress 一致的 slug 规则计算条目锚点（已逐条对照构建产物验证）
- config.js：`autoItems` 新增 limit / exclude 选项；新增 `mergedItems` 跨目录按日期合并；`stagesData.js` 重写为四大板块唯一数据源（BASIC_MODULES / CAUTION_LINKS / PRACTICE_DIRS / BOARDS）
- 侧边栏层级样式按渲染后 DOM（h2/h3/p + level-N 类）精确编写，前言/更新日志的裸容器底距压回折叠分组标准值
- package.json 补 `npm run dev` 别名

---

## v1.26 · 2026-07-03

### 功能
- 新增 AI 能力自测页面：[AI 能力自测](docs/exams/index.md)，题库 36 道（12 题位 × 3 变体，独立文件 `aiQuizBank.js`），每次随机抽 12 道场景题（单选 + 多选），从提问力、上下文力、流程力、Agent 力、判断力五个维度评估使用方式，生成测评报告：五档综合水平（刚起步 → 系统构建者）+ 百分制综合得分、五边形能力雷达图（SVG，每维 0–100 分）+ 逐项诊断、按短板和水平推荐站内文章（William 反馈：分数比"强项/短板"标签更能激发追分和听建议的意愿；雷达图 + 分享比纯文字报告更直观）
- 一键分享：Canvas 生成 750×980 分享图（段位 + 得分 + 雷达图 + 总结 + 站点署名）。主按钮"复制分享图"直接把图片写入剪贴板（粘贴即一张图，Safari 用 Promise 形式 ClipboardItem 保持用户手势内创建），不支持时依次回退系统分享 / 下载；另设独立"下载图片"按钮
- 防"选看起来正确的"设计（William 2026-07-03 反馈）：选项不带提示小字、抽题时选项随机排序、埋"听起来高级实为坏做法"的陷阱选项（长角色设定空提示词、资料一股脑全贴、让 AI 自我核对多遍等）、行为回忆题占比提高
- 交互为一题一屏逐题作答，多选题带"都没做过"互斥选项；结果存浏览器本地供复测对比，重测自动换一批题
- 学习测试入口接入顶部导航、侧边栏、首页特色专区、面包屑数据源（`/exams/`）

### 技术与协作
- `AiAbilityQuiz` 组件由 Claude Code 按方案 C 重写（替换 Codex 的游戏化段位版本，2026-07-03 经 William 评审拍板）：删除段位 / 玩家地图 / 装饰图形，视觉对齐站点极简风；题库与五维算分逻辑沿用原版并微调文案
- 所有答题、算分和复测记录均在浏览器本地完成，不依赖后端、不收集测试结果

---

## v1.25 · 2026-07-03

### 内容
- 上线 stage-2 文章：[Prompt 进阶：让 AI 帮你想](docs/stage-2/prompt-cases.md)（替换原"建设中"占位页），四个进阶技巧：五要素框架（HTML 表格呈现）、让 AI 先追问、让 AI 挑毛病（反对者 / 预演失败 / 对抗式审查）、寓言故事理解概念；素材来自 A104 / A105 / A106 / A107 / A108
- 配图 5 张（追问式对话、对抗式审查、寓言 Prompt、检验题、Prompt→Loop 演进），全部经原文语境核对；上一会话误配的 5 张图（Priya Parker 网站截图等）已删除
- 公开更新日志补记 2026-07-03 条目

---

## v1.24 · 2026-06-17

### 内容
- 新增 stage-3 文章：[Loop Engineering：从"盯着 AI 干活"到"让 AI 自己干完"](docs/stage-3/loop-engineering.md)，面向零基础读者讲清"循环工程"概念：发动机→设计者的角色转变、从 Prompt 到 Loop 的四级变迁、一个循环的组成（五零件 + 状态文件，用"管小团队"类比）、定目标这一核心能力、古德哈特陷阱与护栏、token 成本门槛、普通人适用场景；配 4 处内联 HTML 图示（绿色调），参考素材 A090 / A091 / A094
- 侧栏 stage-3 分组新增该文条目（`docs/.vitepress/config.js`）

### 写作沉淀
- 按 William 反馈调整写作风格：标题直接命名内容、开门见山给定义、删除"本文将讲…"类元叙述铺垫、每篇文章独立成文不交叉引用其他文章（已固化进记忆 feedback_write_direct）

---

## v1.23 · 2026-06-16

### 内容
- AI 日报连续同步 2026-06-13 至 2026-06-16 四期（[06-13](docs/hot/2026-06-13.md) / [06-14](docs/hot/2026-06-14.md) / [06-15](docs/hot/2026-06-15.md) / [06-16](docs/hot/2026-06-16.md)），覆盖 MiniMax M3 开源权重及 MSA 论文、智谱 GLM-5.2 全量开放（1M 上下文、下周开源）、Kimi K2.7-Code 及高速版、Anthropic 秘密申请上市（估值约 9650 亿美元）与暂停新模型访问、Meta 撤销 20 亿美元收购 Manus、字节豆包"任务模式"、Grok Build Agent Dashboard、Salesforce 36 亿美元收购 Fin、Flash-KMeans 等行业精选内容

### 维护
- 本期无文章 / 功能改动，仅日报自动同步，公开更新日志补记 2026-06-16 条目

---

## v1.22 · 2026-06-11

### 内容
- 新增 stage-5 文章：[WorkBuddy 从零开始：保姆级完整教程](docs/stage-5/workbuddy-guide.md)，面向零基础读者讲清国产 Agent WorkBuddy 的下载安装、微信扫码登录、界面设置、Ask / Plan / Craft 模式、办公实战、专家 / 技能 / 连接器、定时自动化和手机远程控制，并配套 27 张截图
- 新增 news 文章：[Claude Fable 5：最强的 Claude 开放了，但戴着镣铐](docs/news/2026-06-10-claude-fable-5.md)，围绕 Anthropic 发布 Claude Fable 5 / Mythos 5，解释公开版与受限版的区别、能力跑分、安全降级机制、监管背景和定价
- AI 日报连续同步至 [2026-06-11](docs/hot/2026-06-11.md)，补充 Claude Fable 5 / Mythos 5、Google Gemma 4、Claude Managed Agents、DiffusionGemma、MiMo Code、Cursor Bugbot 等行业精选内容

### 体验
- 优化全站图注样式：自动识别“图片后一段纯斜体文字”的旧写法，统一套用小字灰色图注样式，并让图注跟随居中图片对齐
- 优化本页目录展示：文章内长标题完整换行显示，不再截断省略，改善 WorkBuddy 等长教程的章节定位体验

---

## v1.21 · 2026-06-09

### 内容
- AI 日报更新至 [2026-06-09](docs/hot/2026-06-09.md)，补充 Apple Foundation Models、OpenAI S-1 草案、微信 AI 内测、NotebookLM 升级、ChatGPT 图表生成、Kimi Code 升级等行业精选内容

### 修复
- 修复 AI 日报线上停留在 2026-06-04 的问题：自动同步脚本原本只保留最近 7 期并删除旧日报，但公开更新日志仍引用历史日报，导致 VitePress 构建因 dead link 失败
- 调整 `scripts/sync-aihot.mjs`：入口页继续只展示最近 7 期，但保留历史日报文件，避免后续公开链接再次被自动清理
- 恢复 2026-05-29、2026-05-30、2026-05-31、2026-06-01 四期历史日报文件，修复公开更新日志中的历史链接

---

## v1.20 · 2026-06-05

### 内容
- 新增 stage-5 文章：[Codex 从零开始：保姆级完整教程](docs/stage-5/codex-guide.md)，面向零基础读者讲清 Codex 桌面 App 的定位、下载安装、ChatGPT 账号登录、首个任务、计划模式、AGENTS.md 和国内接入方案，并配套 14 张步骤截图
- AI 日报连续同步至 [2026-06-04](docs/hot/2026-06-04.md)，补充 MiniMax M3、OpenAI Codex on AWS、Claude Code 动态工作流、微软自研推理模型、WhatsApp Business AI Agent、OpenClaw 2026.6.1 等行业精选内容

---

## v1.19 · 2026-06-02

### 内容
- 新增 frontier 文章：[AI 时代的技术面试会变成什么样子](docs/frontier/tech-interview-future.md)，围绕 Steve Yegge《The Last Technical Interview》讲清技术面试信号失效、AI 对简历/线上面试的冲击，以及“真实工作试炼 / 篝火模式”的替代方向
- 新增 news 文章：[英伟达 RTX Spark：把"能跑大模型的 AI 电脑"搬上你的桌面](docs/news/2026-06-01-nvidia-rtx-spark.md)，解释 RTX Spark、统一内存、CUDA 生态、本地大模型和本地 Agent PC 的意义，并配套 10 张发布会与架构图
- AI 日报更新至 [2026-06-01](docs/hot/2026-06-01.md)，同步 AIHOT 当日行业精选，并更新日报入口页
- 补充公开更新日志，记录入门文章重写，避免遗漏读者可见的内容更新

### 维护
- 本地资料库补充 6 篇参考素材，覆盖 AI 时代技术面试、RTX Spark / AI PC、世界模型 Project Eden 等主题，为后续 frontier、stage-5、stage-6 内容创作做资料准备

---

## v1.18 · 2026-06-01

### 内容
- 新增 stage-6 文章：[一人公司：一个人 + 一堆 AI，真能当一家公司用吗？](docs/stage-6/one-person-company.md)，讲清一人公司的定义、和个体户的区别、真实机会与风险
- 阶段六首页从“建设中”更新为正式内容入口，展示一人公司文章
- 重写 stage-1 入门文章：[一文看懂AI是什么](docs/stage-1/what-is-ai.md)，用更适合零基础读者的方式讲清楚 AI、机器学习、深度学习和大模型之间的关系
- AI 日报连续同步 2026-05-29 至 2026-05-31，补充 Claude Opus 4.8、Codex Windows 计算机使用、OpenAI 实时翻译、AI 风险等行业精选内容

---

## v1.17 · 2026-05-29

### 工程
- 新增本地内容后台初版源码（`admin/`），基于 Keystatic + Next.js，用于后续文章编辑、配图校准和本地内容管理
- 根项目新增 `admin:dev` / `admin:build` 命令，便于启动和验证本地后台
- `.gitignore` 增加 Codex 本地私有文件与后台构建产物忽略规则，避免发布时误提交本地工作手册、钩子和启动脚本
- 更新 `PROJECT_STATUS.md`，记录本地内容后台初版已接入

---

## v1.16 · 2026-05-29

### 内容
- 新增 news：[Claude Opus 4.8：一次「不炸裂」的更新，但藏着转向](docs/news/2026-05-29-claude-opus-48.md)

### 功能
- 新增公开版更新日志页面：[更新日志](docs/changelog.md)
- 在侧边栏底部增加「🧾 更新日志」入口，方便读者查看近期内容更新、功能优化和体验修复
- 更新日志从 2026-05-29 起开始记录，历史更新暂不追溯；后续每次读者可感知的更新都需要判断是否写入

---

## v1.15 · 2026-05-20

### 内容
- 新增 news：[Google I/O 2026：主角是 Agent](docs/news/2026-05-20-google-io-2026.md)
  - 基于 kb-articles A039（数字生命卡兹克 · Google I/O 2026 总结）的二次创作，按非技术员工调性改写
  - 主线：Agent 是这场发布会的真主角，从模型（Gemini 3.5 Flash）、开发工具（Antigravity 2.0）、个人助手（Spark）、手机系统（Android Halo）、搜索、电商三件套（UCP/AP2/Universal Cart）到 TPU 8 代双芯片，全部围绕 Agent 落地铺基础设施
  - 共 9 节 + 12 张配图，每张图都做了「图里有什么、对应文中哪个论点」的图注

---

## v1.14 · 2026-05-08

### 工程
- 加 `.github/dependabot.yml`：Dependabot 每周自动扫 GitHub Actions 版本，任何 action 有新版（如 `actions/checkout@v4` → `v5`）会自动开 PR，一键 merge 即完成升级
- 替代"6 月前升级 Node 24"这类需要人记的待办，改为 GitHub 主动通知 + 一键合并的零负担流程
- 不监控 npm 依赖（vitepress / medium-zoom 量少，避免周期性噪音 PR）

---

## v1.13 · 2026-05-08

### 修复 / 完善
- **AI 日报自动化重新接通**：v1.12 删除 `scripts/build_hot_digest.py` 但忘了一并改 `daily-hot-digest.yml`（旧 workflow 仍依赖该 Python 脚本 + TrendRadar），会导致次日 10:30 自动同步失败
- 把 `.github/workflows/daily-hot-digest.yml` 的核心步骤替换为 `node scripts/sync-aihot.mjs`：
  - 去掉 Python 3.12 / uv / TrendRadar 克隆 / `OPENROUTER_API_KEY` 依赖
  - 耗时从 ~5-10 分钟降到 ~5 秒
  - cron 保持 UTC 02:30 = 北京 10:30（AIHOT 8 点生成后 2.5 小时拉，稳）
- watchdog（兜底检查）文件 `hot-digest-watchdog.yml` 保持不动 —— 它的逻辑（检查 `docs/hot/$TODAY.md` 是否存在 → 否则触发 daily-hot-digest）跟新 workflow 完全兼容
- `OPENROUTER_API_KEY` secret 不再被 hot 板块使用（但保留在仓库 secret 里，以备其他用途）

---

## v1.12 · 2026-05-08

### 重构
- **AI 热点板块（`/hot/`）改造**：从原本"自己抓全网热度 + 写 200-300 字深度概述"切换为同步 [AIHOT](https://aihot.virxact.com/)（数字生命卡兹克的 AI 行业精选），原因是 AIHOT 的信源筛选（168 个 AI 一手源 T1/T1.5/T2 三级 + 5 维评分 + 事件聚类）质量与我们对学习平台的"AI 行业要闻"诉求高度对齐，自建管线性价比偏低
  - 新脚本：`scripts/sync-aihot.mjs`，调 AIHOT 公开 API（`/api/public/dailies` + `/api/public/daily/{date}`），生成单日 markdown
  - 新命令：`npm run sync:hot`，每天/每周手动跑一次
  - 入口页 `/hot/` 改为直接渲染当日完整内容（5 个分类：模型发布、产品发布、行业动态、论文研究、技巧与观点），底部列往期 6 天链接，超过 7 期的旧日报自动清理（不做长期归档，鼓励看新不看旧）
  - 单日详情页底部加"← 返回 AI 日报"链接，方便往期阅读
  - 来源名清理：去除全角括号内的内部备注（如"OpenAI：官网动态（RSS · 排除企业/客户案例）"→"OpenAI：官网动态"），保留半角括号（如 X 用户名 `(@username)`）
  - 归属：每期顶部 banner + 底部"想看完整精选请访问 AIHOT 官方站点"链接，给原作者引流

### 删除
- 旧的 `scripts/build_hot_digest.py`（自建抓取/聚合脚本，已被 `sync-aihot.mjs` 替代）
- `docs/hot/` 下 2026-04-22 至 2026-05-01 共 10 期旧格式日报（保留最近 7 期）

---

## v1.11 · 2026-05-08

### 新增
- **news 新闻**：《语音输入法时代正在到来》2026-05-08 新闻稿（首版 + opus 4.6 润色版）
  - 主题：OpenAI 5/7 发布三个实时语音模型 + 亲子号作者已用豆包语音输入替代打字
  - 核心判断：AI 入口正在从聊天框变成麦克风
  - 结构：两条线索指向同一方向 → 上游能力到位（GPT-Realtime-2 / Translate / Whisper）→ 下游用户已迁移（豆包输入法三个杀手细节）→ 三个证据 + 一条边界声明 → 三种语音使用模式
  - 引用文章：A033（AI范儿，OpenAI 三个语音模型）+ A034（小小包麻麻，豆包 4 玩法）

### 润色调整（同日二次发布）
- 标题"已经到来"→"正在到来"，更精准
- 第一节："撞到了一起"修正为"前后隔了将近两个月"，符合时间事实
- 第四节新增**边界声明**：开放式办公室、公共交通、密码隐私场景语音不适用，避免论断过满
- 删除原版第六节（行动清单）和第七节（开放问题），让文章更聚焦判断本身

---

## v1.10 · 2026-05-07

### 调整
- **密码门体验优化**：`PasswordGate.vue` 把 `sessionStorage` 改成 `localStorage`，密码输入一次后跨标签页/重启浏览器都记得，解决了之前"每次新标签都要重输"的问题
- **/vocab/ 工具页加密码门**：`docs/public/vocab/index.html` 注入了一段轻量原生 JS 密码门，逻辑/密码/`STORAGE_KEY = 'kb_auth_v1'` 与主站完全一致，三处效果：
  - 主站登录过的人，进入 /vocab/ 不再二次输入
  - /vocab/ 单独输入过的人，进入主站也不再二次输入
  - 同时在 `<head>` 加了 `<meta name="robots" content="noindex, nofollow">`，搜索引擎不会索引这个工具页

---

## v1.9 · 2026-05-07

### 新增
- **AI 学习词汇本上线**：新路由 `/vocab/`，独立工具页（codex 交付的 `web/vocab/index.html`，作为静态页放在 `docs/public/vocab/`）
  - 入口三处：首页自定义顶栏（`HomeNav.vue`）、首页特色专区第 4 张卡片（`HomeFeatures.vue`）、VitePress 内页顶栏（`config.js` themeConfig.nav）；均新标签打开
  - 数据策略：词库存在用户浏览器 localStorage（key: `ailinkstart:vocab:words`），用户可手动导出备份；不收集用户数据，不让用户填 API Key
  - AI 后端：单独一个 Cloudflare Worker（`ai-vocab-api`，代码仓库在 `claude专用/vocab-worker/`），路由 `ailinkstart.com/api/vocab/*`
    - 模型：DeepSeek `deepseek-chat`，Key 存在 Worker Secret `DEEPSEEK_API_KEY`，不进前端、不进仓库
    - CORS：仅放行 `https://ailinkstart.com`
    - 支持两种 mode：`interpret`（解读，返回严格 JSON：`displayTerm/fullName/fullNameParts/breakdown/translation/explanation/example` 等字段）和 `supplement`（换角度补充：`analogy/deeper/example/custom`，返回 `{content}`）
    - 防刷：Cloudflare WAF Rate limiting，按 IP 5 次 / 10 秒 → Block 10 秒（Free 套餐限制下的最稳配置）

---

## v1.8 · 2026-05-06

### 新增
- **news 新闻**：《ChatGPT 更新默认模型，更少废话更准确》2026-05-06 新闻稿
  - 主题：OpenAI 把 ChatGPT 默认快速模型升级到 GPT-5.5 Instant
  - 核心要点：高风险话题幻觉减少 52.5%、回答用词减 30%、新增"记忆来源"控制面板、免费用户也能用
  - 配图 2 张：数学题原图 + Memory sources UI 截图（`docs/public/images/news/2026-05-06/`）
  - 引用文章：A028（OpenAI 官方）+ A029（量子位）+ A030（AI范儿）

---

## v1.7 · 2026-04-28

### 新增
- **stage-4 新文章**：《PPT 场景：怎么用 AI 做 PPT》，国内外主流工具横评（豆包/Coze/美图设计室/NotebookLM/Claude Code），附 36 张截图 + 提示词模板
- **news 新闻**：《AI Agent 9 秒删库事故》2026-04-28 新闻稿

### 修复
- 删除 `docs/news/` 和 `docs/public/images/stage-4/` 目录下多余的 ` 2` 副本文件（macOS 拷贝时自动产生）

---

## v1.6 · 2026-04-23

### 新增
- **🔥 AI 热点专区自动化上线**:新路由 `/hot/`,导航栏 + 侧边栏已接入,日报按日期倒序
  - 每日北京时间 21:00,GitHub Actions(`.github/workflows/daily-hot-digest.yml`)自动触发
  - 数据源:TrendRadar 抓 11 个国内热榜(微博/知乎/B 站/头条/百度/澎湃 等) + Hacker News RSS
  - LLM 合并去重 + 生成摘要:OpenRouter 聚合网关,默认走 DeepSeek Chat,单次成本约 $0.002
  - 综合打分维度:重要性、时效性、讨论度、影响面 4 个维度 → 前端仅显示 🔥 数量(1-5 档)
  - 每条热点默认折叠,展开后显示 200-300 字概述 + 代表链接
  - 关键词表:`.trendradar-config/frequency_words.txt`,三层结构(核心层 / 玩家层 / 应用层)
  - API key 通过 GitHub Secret `OPENROUTER_API_KEY` 注入,不出现在代码里

### 调整
- 专区入口页精简:去掉"覆盖平台清单""每条热点包含什么""更新频率""关键词表维护""数据来源致谢"等对读者无用的内部字段
- 日报 MD 顶部只保留抓取时间行,"今日速览(一段话看完)" 简化为"今日速览"
- `autoItems()` 支持 `reverse: true` 参数,AI 热点侧边栏按日期倒序(最新在上)

### 相关文件
- `scripts/build_hot_digest.py` — SQLite → LLM → MD 的生成脚本
- `.trendradar-config/frequency_words.txt` — AI 关键词表
- `.github/workflows/daily-hot-digest.yml` — 定时任务
- `BUILD_JOURNAL.md`(新建)— 整站建设历程的叙事回顾

---

## v1.5.2 · 2026-04-22

### 新增
- **news 专区首篇新闻稿**：《2026/04/22 · OpenAI 发布 GPT-Image-2，一句话出专业设计稿》
  - 路径：`docs/news/2026-04-22-gpt-image-2.md`
  - 基于三位一线作者（卡兹克、AI 范儿、歸藏）的实测合稿，配 12 张原图，分布在"三个新能力 / 日常场景 / 行业共识分歧 / 要警惕什么"四个章节
  - 图片托管在 `docs/public/images/news/2026-04-22/`（22 张，其中 12 张正文使用）
  - 飞书镜像已同步

### 调整
- **侧边栏长标题自动截断**：2 行上限 + 字号 13px + 行高 1.45，避免长标题撑开侧边栏（`.VPSidebarItem .link .text`）
- **文章内图片尺寸限制**：`.vp-doc img` 加 `max-height: 520px`，保证一屏可看完整张图；同时加 6px 圆角 + 极淡投影
- **新增图注样式 `.figcaption`**：13px / `#8a8a8a` / 居中容器左对齐文本，放在图下方不抢正文视觉；内链同样灰色 hover 才变主题绿

---

## v1.5.1 · 2026-04-22

### 调整
- **侧边栏去掉"阶段简介 / 专区介绍"二级项**：每个一级 section header 直接链接到 `/stage-N/` 或 `/frontier/` 等，点击 section 标题即可查看简介内容；改动符合"点击一级就看简介，不要多一层重复"的预期。
- **Gene vs Skill 文章开头精简**：从 4 行冗余 metadata（所属专区 / 阅读时长 / 面向读者 / 原文引用）收敛成 1 行 `> 预计阅读时间：8 分钟 · 适合日常用 AI 但没有技术背景的同事`，与其他文章风格一致。
- **autoItems 自动跳过 `index.md`**：防止以后新增 section 时简介页意外出现在子侧边栏。

### 修复
- `.gitignore` 补充 `CLAUDE.md` 和 `kb-articles/` 两条（上次提交漏 stage），防止未来发布再次误带内部文件。

---

## v1.5 · 2026-04-22

### 新增
- **frontier 专区首篇文章**：《给 AI 写一份超详细的说明书，反而让它变笨了？》
  - 路径：`docs/frontier/gene-vs-skill.md`
  - 基于清华 × EvoMap 论文《From Procedural Skills to Strategy Genes》解读，面向非技术员工读者
  - 两张自制配图：Skill vs Gene 得分对比 + 结构对比
  - 飞书 Wiki 镜像已同步

---

## v1.4 · 2026-04-21

### 首页改版（山水登山路径风格）
- Hero 区重构：5 层 SVG 叠山 + 蜿蜒小路 + 6 个节点 + 右上太阳光晕，视觉意境化呈现"从零基础走向 AI 时代超级个体"的学习路径
- 6 阶段节点支持点击直达各阶段简介页；06 终点做深色差异化 + 呼吸光环
- 新增首页专属 sticky 毛玻璃导航栏（品牌 + 搜索 + 学习路径下拉 + 专区入口）
- 新增首页专属 footer（品牌 + 声明 + 版权）
- 字体切换为 Noto Serif SC / Noto Sans SC / JetBrains Mono（通过 fonts.loli.net 镜像加载，对大陆友好）
- 首页 body 改为天空绿→米色的 5 色渐变背景（内页保持原样）

### 新增
- 6 个阶段的"阶段简介"首页（`/stage-N/`）：每页约 200-400 字，说明该阶段讲什么、含哪些文章、读完去哪
- 侧边栏每个 stage 新增"阶段简介"条目，固定在文章列表之前

### 保持
- 密码门、GA、robots meta、侧边栏自动同步逻辑无变化
- 内页文章页布局、导航栏、侧边栏样式全部不动

---

## v1.3 · 2026-04-21

### 修复
- 修复所有文章正文不显示的 P0 生产 bug：登录后进入任何 stage 文章仅见侧边栏和"上/下篇"导航，正文区域完全空白
- 根因：PasswordGate 作为 DefaultTheme.Layout 的父级 slot 包裹器，导致 VitePress 路由数据加载时机错位，文章 full chunk 未被加载
- 解法：将 PasswordGate 改为与 DefaultTheme.Layout 平级的覆盖层组件（position: fixed 遮罩），Layout 从初始渲染即挂载

---

## v1.2 · 2026-04-15

### 新增
- 接入 Google Analytics（G-6TV8DT9DEY），支持访问量、文章阅读量、停留时长统计
- 导航栏添加「📝 学习测试」入口，链接至内部问卷工具

### 优化
- 首页改版：六阶段学习路径升级为阶梯卡片布局，渐进配色，每张卡片可点击跳转
- 首页特色专区独立展示，顺序调整为：AI 新闻、AI 前沿探讨、AI 编程
- 导航栏顺序调整：学习测试移至学习路径右侧
- 隐藏暗色模式切换按钮，固定为浅色主题

### 修复
- 修复微信内置浏览器密码门「进入」按钮无法点击的问题
- 修复密码门「眼睛」图标在微信内置浏览器中失效的问题
- 优化移动端触摸响应区域

---

## v1.1 · 2026-04 （历史版本）

### 新增
- 全站内容填充：18 篇文章覆盖六个学习阶段
- 后台 CMS 升级：中文界面，支持新建/删除文章，增加日期字段

### 优化
- 全站结构升级为 6 阶段 + 3 专区
- 侧边栏自动同步文件，新增/删除文章无需手动维护

### 修复
- 修复 Netlify Identity 邀请链接跨域登录失败
- 修复后台 token hash 格式问题

---

## v1.0 · 2026-04 （初始版本）

- VitePress + Netlify 完成基础搭建
- 密码门保护全站访问
- 绿色主题配色
- 六阶段学习路径基础结构
