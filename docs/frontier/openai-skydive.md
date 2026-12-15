---
title: OpenAI 发布 Skydive，ChatGPT 能边听边操作 Mac 了
description: 北京时间 12 月 15 日凌晨，OpenAI 发布 Mac 版 ChatGPT 实时桌面操控功能 Skydive，能边听边看屏幕、直接操作软件或圈出按钮教学。本文拆解它的实际用法、提速原理、订阅门槛与安全边界。
date: 2026-12-15
---

# OpenAI 发布 Skydive，ChatGPT 能边听边操作 Mac 了

北京时间 12 月 15 日凌晨，OpenAI 发布了 **Skydive**。它是嵌在 Mac 版 ChatGPT 里的实时桌面操控功能，经过授权后，ChatGPT 就像坐在工位旁边的搭档一样，能一边盯着我们的屏幕、听我们说话，一边在不同软件里移动鼠标、点击和打字。和过去“说一句、干等半天”的电脑助手不同，很多时候我们话还没说完，它就已经动手了。

发布会上，演示者让它在绘图软件 Adobe Illustrator 里画一面教室里常见的挂钟。圆圈、数字和指针画好后，他看了一眼，临时改主意，想换成瑞士火车站里那种经典款式。

Skydive 没有推倒重来，而是在画布右边直接画出参考图，列出三条要改的地方：把数字换成粗刻度、加宽黑指针、添一根红色秒针。接着回到画布上逐项修改，每改完一项，就在清单旁边打个绿勾。

![Skydive 在 Illustrator 中给挂钟加上数字和指针，再按右侧的参考图改成粗刻度](/images/frontier/2026-12-15/skydive-clock.gif)
<div class="figcaption">左边是正在修改的画稿，右边是 Skydive 临时画出的参考图和修改清单，改完一项打一个绿勾。图源为 <a href="https://www.youtube.com/watch?v=suIHOhNhgao&amp;t=490s" target="_blank" rel="noopener noreferrer">OpenAI 发布会</a>。</div>

这场演示里，最像我们平时改稿的，是画完数字又把数字删掉。**很多工作要求，本来就是看过第一版才说得出来的**。Skydive 带来的最大变化，是不用再提前写一大段滴水不漏的指令，而是可以看着它做，随时插话，接着改眼前这份稿子。

---

## 既能替我们动手，也能在屏幕上指路

**Skydive 在电脑上有两种主要用法：赶活时交给它直接动手，学陌生软件时把鼠标留在自己手里，让它只负责指路**。

先看直接动手。在 Gmail 邮箱的演示里，几个人一边聊天出主意，一边让 Skydive 写一首短诗，给产品名加下划线，再把不同段落换成不同字体和字号。大家讨论没停，屏幕上的邮件草稿也跟着实时变，它还能分清哪句是闲聊、哪句是真要改。

再看只指路不动手。比如修一张樱花照片，只想把花调亮、背景保持原样。修图软件里有个常用功能叫“图层蒙版”，相当于给照片盖上一张剪了孔的纸，让调色只落到露出来的部分。可对新手来说，连第一步“怎么把花选出来”都找不到按钮。

这时候开口问 Skydive，它会在软件窗口上方铺一层透明浮层，直接画出箭头指向左侧的“快速选择”工具，并写明操作步骤。

![Skydive 在樱花照片上方写出操作提示，用箭头指向左侧的快速选择工具](/images/frontier/2026-12-15/skydive-guide.gif)
<div class="figcaption">箭头直接指向左侧的“快速选择”工具。觉得白底提示不够显眼，开口就能让它换成绿色。图源为 <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">OpenAI 产品演示</a>。</div>

以前搜图文或视频教程，最容易卡在“我的软件界面和教程不一样”。现在助手看得到我们打开的窗口，指着眼前的按钮讲；提示只浮在画面最上面，用完就能移走，不会印在原图里。

对普通办公的人来说，动嘴操作电脑是图省事；对用不了键鼠的人来说，这件事的分量要重得多。发布会播放的一段短片里，患有肌营养不良症、已无法使用实体键鼠的创作者 Steve Way，和同样患病的好友 Danny Kurtzman 一起，全程用语音指挥 Skydive 操作剪辑软件 Premiere，调画面、改声音，不满意就退回去重来。Steve 说，在 35 岁这一年，他找回了曾以为永远失去的创作能力。

---

## 响应快了 17 到 26 倍，靠的不是换新模型

**Skydive 速度大幅提升，并不是换了更聪明的新模型，而是把 AI 看屏幕和听声音的底层方式彻底重做了一遍**。

以前，ChatGPT 操作电脑像在微信上靠截图教同事用软件：让对方点开菜单，得等一张新截图传回来、分析完画面，才能决定下一步点哪儿。切换窗口、打开文件、翻下一页，每一步都要停下来等一轮。语音指令也一样，得等你把整句话说完、先转成文字，模型才收得到。

Skydive 把这套“一步一截屏”的回合制，换成了**连续的桌面实时视频流和原始音频流**。鼠标还在移动，它就已经看见菜单弹了出来；我们话还没说完，声音就直接流进了模型，甚至演示中打个响指它都能听懂并执行发送。**它省掉的，是每做一步就停下来等截图、等转写的那一大截空转时间**。

为了验证这套新机制到底快了多少，OpenAI 用同一个已有模型 **GPT-6.1 Terra** 做了两组对照。第一组测反应速度：从屏幕上出现新目标开始计时，到鼠标点中它为止，对比基准是旧版 ChatGPT 电脑操作里最快的“快速档”。第二组跑的是 **OSWorld 2.1**（行业里专门考 AI 在真实桌面软件中完成多步任务的测试集），既看平均花多久，也查最后做对了没有。

<div style="filter:none;color:var(--kb-text-1);margin:20px 0 8px;border:1px solid var(--kb-border);border-radius:14px;overflow:hidden;font-variant-numeric:tabular-nums;">
  <div style="padding:18px 20px;background:var(--kb-surface-soft);">
    <div style="font-weight:650;color:var(--kb-text-1);">单步点击反应：从看见目标到点中它</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;text-align:center;margin-top:16px;">
      <div><div style="font-size:14px;color:var(--kb-text-2);">旧版快速档</div><div style="font-size:26px;line-height:1.6;font-weight:650;color:var(--kb-text-2);">1 倍</div></div>
      <div style="border-left:1px solid var(--kb-border);"><div style="font-size:14px;color:var(--kb-text-2);">Skydive 默认档</div><div style="font-size:26px;line-height:1.6;font-weight:650;color:var(--kb-brand);">17 倍</div></div>
      <div style="border-left:1px solid var(--kb-border);"><div style="font-size:14px;color:var(--kb-text-2);">Skydive 极速档</div><div style="font-size:26px;line-height:1.6;font-weight:650;color:var(--kb-brand);">26 倍</div></div>
    </div>
  </div>
  <div style="padding:18px 20px 21px;border-top:1px solid var(--kb-border);background:var(--kb-surface);">
    <div style="font-weight:650;margin-bottom:14px;">整项桌面任务平均耗时（OSWorld 2.1）</div>
    <div style="display:flex;justify-content:space-between;font-size:14px;"><span>旧版电脑操作</span><b>11 分钟</b></div>
    <div aria-hidden="true" style="height:10px;border-radius:6px;background:var(--kb-text-3);margin:5px 0 12px;"></div>
    <div style="display:flex;justify-content:space-between;font-size:14px;color:var(--kb-brand);"><span>Skydive</span><b>约 2 分钟</b></div>
    <div aria-hidden="true" style="height:10px;border-radius:6px;background:var(--kb-surface-muted);margin-top:5px;"><div style="width:18.18%;height:100%;border-radius:6px;background:var(--kb-brand);"></div></div>
  </div>
</div>
<p class="figcaption">上半张比单步点击反应速度，下半张比完成整项任务的平均时间，两种方案的任务准确率相近。数据来自 <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">OpenAI 官方测试</a>。</p>

不少报道标题写着“比人快 50 倍”，这笔账不能直接照搬到日常工作里。OpenAI 列出的人工参考时间是 1.6 小时（96 分钟），这是**中位数**（把所有人的耗时从短到长排好，取正中间那个数），而 Skydive 的约 2 分钟是**平均耗时**，两者统计口径本就不一样。就算粗略拿 96 除以 2 接近 50，也不代表我们干活能省下那么多时间。

原因很简单：它再快，也管不了软件和网页本身有多慢。比如剪视频，点开菜单、找导出按钮，AI 确实飞快；可要是电脑光渲染导出就得十分钟，鼠标点得再快，这十分钟也一秒省不掉。遇到网页转圈加载，或者网站限制点击频率，Skydive 同样只能跟着干等。

---

## 首批开放范围、订阅门槛与每周用量

**Skydive 已经开始在 Mac 上分批推送，但现阶段门槛不低，只面向高阶付费用户**。

具体覆盖两类人：一类是个人 **ChatGPT Pro** 用户（分为每月 100、200、500 美元三档），首批暂不包括欧洲经济区、英国和瑞士；另一类是在企业版 **ChatGPT Business** 里分配到 **Premium 席位**的成员，覆盖 ChatGPT 提供服务的所有地区。

免费版和每月 20 美元的 Plus 用户目前不在首发名单里，Windows 版也还在开发中、暂未公布时间。不过 OpenAI 提到，年底假期期间会给 Plus 和 Business Standard 用户提供有限的免费体验时长。

把 Mac 客户端更新到最新版后，入口就在侧栏左下角（账号或空间名旁边）。首次启用时，需要在 Mac 系统设置里分别打开“屏幕录制”（让它看到屏幕）和“辅助功能”（让它代为点击、打字）两项权限。如果只打字交代任务，可以不开麦克风。

![Mac 版 ChatGPT 侧栏左下角，鼠标悬停在图标上显示 Open Skydive](/images/frontier/2026-12-15/skydive-entry.png)
<div class="figcaption">鼠标移到侧栏左下角这个图标上会显示“Open Skydive”。首次打开后它会常驻程序坞，后续按 Control + Space 可直接唤出，按 Command + D 能在语音和打字间切换。图源为 <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">OpenAI 发布说明</a>。</div>

算用量时，有两个容易踩的坑。第一，Skydive 不单开时长池，而是和 ChatGPT 的工作功能、OpenAI 自家的 AI 编程工具 **Codex** 共用同一份账号额度，下面表里的时长并不是额外赠送的。第二，**只要开着麦克风挂在后台听，哪怕一句话也没说，额度也在持续扣减**。

好在官方加了一道保险：每个周期头一回用到 5 小时额度或每周额度的一半时，系统会自动暂停任务、关掉监听，弹窗问我们要不要继续，省得不知不觉把整个账号的额度全烧光。

<div style="filter:none;color:var(--kb-text-1);margin:20px 0 8px;border:1px solid var(--kb-border);border-radius:14px;padding:18px 20px;background:var(--kb-surface-soft);">
  <div style="font-weight:650;line-height:1.6;">如果一周的共享额度全部用来跑 Skydive</div>
  <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px 12px;margin-top:14px;font-size:15px;line-height:1.6;font-variant-numeric:tabular-nums;">
    <span>Pro 100（100 美元/月）</span><b style="text-align:right;">约 5 小时</b>
    <span>Pro 200（200 美元/月）</span><b style="text-align:right;">约 10 小时</b>
    <span>Business Premium 席位</span><b style="text-align:right;">约 5 小时</b>
    <div style="grid-column:1/-1;border-top:1px solid var(--kb-border);"></div>
    <span>Pro 500（500 美元/月）· 默认档</span><b style="text-align:right;color:var(--kb-brand);">约 25 小时</b>
    <span>Pro 500（500 美元/月）· 极速档</span><b style="text-align:right;color:var(--kb-brand);">约 2.7 小时</b>
  </div>
</div>
<p class="figcaption">只有 Pro 500 能开 26 倍极速档，且消耗速度是默认档的 9 倍多；最后两行共用同一份额度，不能相加。时长为 <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">OpenAI 首发估算</a>。</p>

如果只是想跟着学软件，怕鼠标蹿得太快看不清，可以在设置里把速度拆开调：“操作速度”管鼠标移动、点击和打字有多快，“模型速度”管 AI 反应有多快。学操作时把鼠标调慢盯着看，赶活时再调快。

---

## 手速快了，犯错和隐私风险也跟着放大

**AI 点击快到一秒好几次之后，看清它正在动什么、发现不对立刻叫停，比速度本身更重要**。

一位提前试用的开发者碰上过一件挺别扭的事：电脑上明明已经开着 AI 编程工具 Codex，他让 Skydive 把窗口调出来，结果助手跑去系统搜索里翻出一个他早已不用的旧版本打开。换成我们的日常办公场景，桌面上开着今天的报价单，文件夹里还存着上周的版本，两份都叫“最终版”。助手动作再利索、每个数字都改对了，只要改在旧文件里，整趟活就全白搭。

OpenAI 上线前也做过集中安全压测。根据官方安全系统卡附录（记录模型风险与测试结果的官方技术文档）披露，18 位真人专家花了约 400 小时，专门用钓鱼诱导、隐私泄露、越权操作等场景去试探，初轮挖出 31 个问题。团队升级实时拦截防护后复测了其中 24 个，仍有 6 个能复现、2 个部分复现。这组数字测的是已知风险用例，不能等同于日常每次操作出错的概率，但它至少说明：**目前的安全防线还远没到可以放心撒手不管的程度**。

实际用起来，要分清“暂时接手”和“彻底叫停”的区别：

- **动一下鼠标或敲键盘，只是暂时接手**。这时个别已经发出的动作仍可能继续，手一松，Skydive 也可能重新拿回鼠标控制权。
- **真正结束当前任务，直接点屏幕上的 Stop（停止），或在一秒内连按两次 Esc**。如果输入框里正闪着光标，点 Stop 更稳妥，按 Esc 可能会顺手清掉还没发出的指令。
- **高风险操作会停一下，但发出去就收不回**。遇到发送消息、永久删除文件这类不可逆操作时，Skydive 会暂停几秒请人检查。但**停止任务不会撤销已经完成的操作**，邮件发出后再点 Stop 就晚了。

隐私边界同样不能忽略。Skydive 实时看到的是**整块桌面**，微信刚弹出来的消息预览、开着的敏感表格都会直接入画。OpenAI 承诺不会出于任何原因保存屏幕图像、视频和麦克风录音，也不会拿 Skydive 数据训练模型，但有两处例外要注意：一是如果安全检查发现异常，系统仍可能保留指令或语音的文字记录、屏幕内容的文字摘要和操作记录；二是如果任务过程中顺手打开了 ChatGPT 或 Codex 的常规文字对话，那部分文字对话仍按你账号原有的隐私设置处理。

因此，涉及网银、账号密码或机密资料的事，现阶段别交给它代劳；平时试用，也最好用虚构数据，顺手关掉无关窗口和桌面消息预览。

---

## 小结

- **Skydive 真正解决的，是 AI 操作电脑过去“慢到用不下去”的痛点**。底层模型没换，靠把“一步一截屏”改成连续看画面、听声音，把互动拉进了边看边插话改稿的节奏，也能直接在软件里圈按钮教人操作。
- **对“快 26 倍”“比人快 50 倍”的宣传保持冷静**。26 倍测的是单次点击反应，50 倍是拿平均时间去比人工中位数；放到一整项桌面任务里大约快 5 倍，而且软件加载、文件导出这些慢环节它省不掉。
- **绝大多数人现在没必要为了它专门加钱升级**。首批只支持 Mac，起步就要每月 100 美元的 Pro 套餐，还要和其他功能共用额度、开麦发呆也扣时长；等年底假期限时体验，或者后续放开普通套餐和 Windows 版再试更划算。
- **它现在是“人在旁边盯着用的副手”，还不是能撒手托管的替身**。手速变快会让改错旧文件、误点发送的后果来得更快，官方复测里也还有未清零的风险用例，上手前先记熟点 Stop 停任务，离核心资料远一点。

AI 操控鼠标和键盘的速度已经追上我们说话的节奏，接下来真正决定它能不能放心用进日常工作的，不再是手速还能再快几倍，而是我们能不能看清它每一步在动什么、并在关键动作前稳稳握住开关。

---

## 扩展阅读

- [《Meet Skydive》](https://openai.com/index/meet-skydive/) · **OpenAI**（发布说明与测试数据）
- [《Using Skydive on your Mac》](https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac) · **OpenAI 帮助中心**（使用方法、权限与额度）
- [《Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Skydive)》](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive) · **OpenAI**（安全评估与红队复测附录）
- [《Use your computer at the speed of thought》](https://www.youtube.com/watch?v=suIHOhNhgao) · **OpenAI**（发布会回放）
- [《刚刚，ChatGPT Skydive 重新定义 AI 操控电脑，苹果最担心的事情发生了》](https://mp.weixin.qq.com/s/85YbQjGMuYFyZUEEArb1AA) · **APPSO**（微信公众号）
- [《OpenAI最新Agent发布！完全接管电脑，完全动嘴就行》](https://mp.weixin.qq.com/s/IKvvMNjHv4DtJkSvFTMH8Q) · **量子位**（微信公众号）
- [《OpenAI 发布 Skydive：语音直控电脑，比人快50倍》](https://mp.weixin.qq.com/s/o6Xo_H-B9brsaK81sDn7-w) · **赛博禅心**（微信公众号）
- [《OpenAI 发布 Skydive，语音实时操控电脑，比之前快 17 倍》](https://mp.weixin.qq.com/s/tMgqtC4TBqsXYe3NiYQQAg) · **夕小瑶科技说**（微信公众号）
- [《刚刚，OpenAI 发布 Skydive！说话实时操控 Mac，响应最高快 26 倍》](https://mp.weixin.qq.com/s/oOUlOf4VBoLO6XeAwVHx1A) · **AI范儿**（微信公众号）
- [《刚刚，OpenAI Skydive颠覆AI操控电脑！随时叫停，速度狂飙26倍》](https://mp.weixin.qq.com/s/zQdcWebVlwnWZMJpaC0QjA) · **机器之心**（微信公众号）
