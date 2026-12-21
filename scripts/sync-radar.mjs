#!/usr/bin/env node
// 「选题画廊 · 每日视频热点追踪与灵感雷达」全源采集、日历借势预警与 DeepSeek 增量精选引擎
// 零第三方依赖（Node 22 原生 fetch），专攻「大众母题借势 · 真实奇观 · 桌面可视化/AI可拍」的 9:16 竖屏选题。

import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const DEFAULT_OUT_DIR = join(__dirname, '..', 'docs', 'public', 'radar', 'data')

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const WIKI_UA = 'AILinkStartTopicRadar/4.0 (https://ailinkstart.com)'
const MAX_SNAPSHOTS = 72
const CACHE_TTL_MS = 7 * 86400_000
const PROMPT_VERSION = 4
const MIN_SOURCES_REQUIRED = 6

export const DOMAINS = Object.freeze([
  '历史与文明',
  '大众情绪',
  '科技与AI',
  '地球与自然',
  '宇宙与时间',
  '生命与人体',
  '数学与结构',
  '物质与光',
  '文艺与音乐',
])

export const CHANNELS = Object.freeze([
  { id: 'wave', label: '可借势热浪', desc: '全网热搜、知乎/维基热议与 AI 行业风向，可嫁接国民母题与情绪共鸣' },
  { id: 'wonder', label: '奇观与原件', desc: '公版古籍手稿、天文深空、数据图表、前沿科学与视觉艺术' },
  { id: 'video', label: '视觉爆款', desc: 'B站知识/科技高赞单集、海外顶级视觉科普与 AI 视觉创意案例' },
])

export const ANGLE_TRAIT_RULES = Object.freeze([
  { id: 'map_rank', label: '沙盘舆图与排行', re: /沙盘|舆图|地图|高程|航线|各省|各国|版图|地形|路径|分布图/ },
  { id: 'data_line', label: '数据折线与对比', re: /折线|曲线|数据|统计|走势|排行|对比|比例|图表|时间轴/ },
  { id: 'archive_wit', label: '原件手稿与活人吐槽', re: /手稿|原件|古画|古籍|真迹|长卷|红圈|吐槽|嘴替|打工人|考勤|职场|史料|反转/ },
  { id: 'interactive', label: '互动抽卡与二选一', re: /抽卡|本命|命格|签|二选一|站哪边|测试|博弈|互动/ },
  { id: 'ai_visual', label: 'AI奇观与结构推演', re: /短片|生视频|演化|剖面|推演|拆解|结构|几何|对称|物理|天文|光路/ },
])

export const SOURCE_META = Object.freeze({
  // A. 中文实时可借势热浪（全网热榜聚簇 + AI 行业风向 + 维基热查）
  douyin: { name: '抖音热榜', family: 'douyin', channel: 'wave', lang: 'zh', tier: 1.0, home: 'https://www.douyin.com/hot' },
  weibo: { name: '微博热搜', family: 'weibo', channel: 'wave', lang: 'zh', tier: 1.0, home: 'https://s.weibo.com/top/summary' },
  zhihu: { name: '知乎热榜', family: 'zhihu', channel: 'wave', lang: 'zh', tier: 1.0, home: 'https://www.zhihu.com/hot' },
  baidu_hot: { name: '百度热搜', family: 'baidu', channel: 'wave', lang: 'zh', tier: 0.92, home: 'https://top.baidu.com/board?tab=realtime' },
  baidu_phrase: { name: '百度热梗榜', family: 'baidu', channel: 'wave', lang: 'zh', tier: 0.92, home: 'https://top.baidu.com/board?tab=phrase' },
  zhwiki_hot: { name: '中文维基热读', family: 'zhwiki', channel: 'wave', lang: 'zh', tier: 0.95, home: 'https://zh.wikipedia.org/' },
  aihot: { name: 'AI 行业日报热浪', family: 'aihot', channel: 'wave', lang: 'zh', tier: 0.98, home: 'https://aihot.news/' },

  // B. 国内外顶级视觉科普、B站知识/科技单集与 AI 创意案例
  bili_knowledge: { name: 'B站知识区排行', family: 'bilibili', channel: 'video', lang: 'zh', tier: 1.0, home: 'https://www.bilibili.com/v/popular/rank/knowledge' },
  bili_popular: { name: 'B站科技与创意榜', family: 'bilibili', channel: 'video', lang: 'zh', tier: 0.95, home: 'https://www.bilibili.com/v/popular/rank/tech' },
  goodcase: { name: 'Goodcase AI 视觉', family: 'goodcase', channel: 'video', lang: 'zh', tier: 0.98, home: 'https://goodcase.ai/' },
  yt_visual: { name: '海外视觉科普', family: 'youtube', channel: 'video', lang: 'en', tier: 0.98, home: 'https://www.youtube.com/' },

  // C. 全球视觉艺术、公版古籍原件、NASA 每日影像、科学与数据视觉
  nasa_apod: { name: 'NASA 每日影像', family: 'nasa', channel: 'wonder', lang: 'en', tier: 1.0, home: 'https://www.nasa.gov/image-of-the-day/' },
  pdr: { name: 'Public Domain Review', family: 'pdr', channel: 'wonder', lang: 'en', tier: 1.0, home: 'https://publicdomainreview.org/' },
  wiki_featured: { name: '维基公版原图/史事', family: 'wiki', channel: 'wonder', lang: 'zh', tier: 0.96, home: 'https://commons.wikimedia.org/' },
  owid: { name: 'Our World in Data', family: 'owid', channel: 'wonder', lang: 'en', tier: 0.96, home: 'https://ourworldindata.org/' },
  flowingdata: { name: 'FlowingData', family: 'flowingdata', channel: 'wonder', lang: 'en', tier: 0.93, home: 'https://flowingdata.com/' },
  quanta: { name: 'Quanta 科学', family: 'quanta', channel: 'wonder', lang: 'en', tier: 0.96, home: 'https://www.quantamagazine.org/' },
  colossal: { name: 'Colossal 视觉艺术', family: 'colossal', channel: 'wonder', lang: 'en', tier: 0.94, home: 'https://www.thisiscolossal.com/' },
  nautilus: { name: 'Nautilus 科学艺术', family: 'nautilus', channel: 'wonder', lang: 'en', tier: 0.9, home: 'https://nautil.us/' },
  smithsonian: { name: 'Smithsonian 历史', family: 'smithsonian', channel: 'wonder', lang: 'en', tier: 0.88, home: 'https://www.smithsonianmag.com/history/' },
  atlas: { name: 'Atlas Obscura', family: 'atlas', channel: 'wonder', lang: 'en', tier: 0.86, home: 'https://www.atlasobscura.com/' },
  weread: { name: '微信读书飙升', family: 'weread', channel: 'wonder', lang: 'zh', tier: 0.86, home: 'https://weread.qq.com/web/category/rising' },
})

// ============================================================
// 未来日历借势节点库（2026–2028 节气/节日/天文/历史整数周年 + 可复用母体提示）
// ============================================================
export const CALENDAR_EVENTS = Object.freeze([
  { date: '2026-12-22', title: '冬至 · 数九寒天开始', type: '节气民俗', domain: '地球与自然', tip: '北半球白昼最短之日，民间数九、南北饮食与过冬差异家庭群高转发节点', asset: '可重发/二创《九九消寒图》或套 3D 政区沙盘做《中国最抗冻省份排行》' },
  { date: '2026-12-27', title: '达尔文贝格尔号启航 195 周年', type: '历史周年', domain: '生命与人体', tip: '22 岁达尔文登船五年环游，从加拉帕戈斯雀鸟手稿改写人类演化认知', asset: '适合「环球航线舆图 + 亲笔演化树手稿局部高亮」' },
  { date: '2027-01-01', title: '2027 元旦 · 跨年与年度新签', type: '国民节点', domain: '大众情绪', tip: '跨年许愿与年度运势参与高峰，也是历法时间尺度盘点窗口', asset: '黄金抽卡节点：复用单卡/八签抽卡母体做《2027 开年命格/本命签》' },
  { date: '2027-01-03', title: '象限仪座流星雨极大', type: '天文奇观', domain: '宇宙与时间', tip: '唯一以「已废除古星座」命名的三大流星雨，峰值短但火流星比例高', asset: '古星图废除史 + 夜空辐射点几何示意' },
  { date: '2027-01-05', title: '小寒 · 二十四节气最冷时段', type: '节气民俗', domain: '历史与文明', tip: '「小寒胜大寒」气象实测数据 + 古人硬核过冬装备（火墙/手炉/冰窖）', asset: '古籍器物图鉴或历代气候冷暖大折线' },
  { date: '2027-01-07', title: '伽利略木星四卫星观测手稿日', type: '科学节点', domain: '宇宙与时间', tip: '1610 年连续多夜手绘木星旁四个小星点移位，亲眼戳破地心说', asset: '原件手稿逐夜对齐动画（两秒看穿对称与轨道奇迹）' },
  { date: '2027-01-15', title: '腊八节 · 年俗序幕', type: '节气民俗', domain: '历史与文明', tip: '从先秦岁终腊祭到寺院施粥演变，家庭群转发年味的起点', asset: '南北腊八食材地图沙盘' },
  { date: '2027-01-20', title: '大寒 · 二十四节气收官', type: '节气民俗', domain: '地球与自然', tip: '二十四节气闭环之日，适合做全年二十四节气物候/传统色一镜长卷', asset: '复用 9:16 竖屏横移长卷母体' },
  { date: '2027-01-30', title: '北方小年 · 祭灶官宣休假', type: '节气民俗', domain: '历史与文明', tip: '灶王爷作为天庭驻人间纪检员的汇报制度，以及官三民四船五的清代由来', asset: '复用《神仙业务分工/古人吐槽》活人共鸣风' },
  { date: '2027-02-04', title: '立春 · 生肖交接争议日', type: '节气民俗', domain: '历史与文明', tip: '生肖到底从立春算还是大年初一算？历法权威口径一次讲清', asset: '高争议评论区互动短片（强转发辟谣）' },
  { date: '2027-02-06', title: '2027 丁未羊年春节 & 日环食', type: '国民节点', domain: '历史与文明', tip: '「三阳开泰」与历代羊尊国宝名录；同日南美与非洲上演金环日食', asset: '主力加码档：国宝名录长卷或新春专属抽卡' },
  { date: '2027-02-20', title: '元宵节 & 半影月食同夜', type: '节气民俗', domain: '历史与文明', tip: '古代上元夜宵禁解除的狂欢 + 走马灯机械原理与满月月食同框', asset: '古画《上元灯彩图》局部放大慢游' },
  { date: '2027-02-21', title: '斯宾诺莎逝世 350 周年', type: '人文周年', domain: '数学与结构', tip: '靠磨光学镜片谋生的哲学家，竟用欧几里得几何公理格式推演人类欲望', asset: '一镜空间命题结构图纸推演' },
  { date: '2027-03-06', title: '惊蛰 · 叫醒虫子的真凶', type: '节气民俗', domain: '生命与人体', tip: '古人以为春雷震醒蛰虫，真实生理开关其实是土壤地下等温线抬升', asset: '地下土壤剖面温度抬升可视化' },
  { date: '2027-03-21', title: '春分 · 昼夜平分与竖蛋真相', type: '节气民俗', domain: '宇宙与时间', tip: '晨昏线垂直切过南北极的球面几何，顺手拆穿「只有春分能立蛋」', asset: '3D 地球晨昏线实时推演' },
  { date: '2027-03-26', title: '贝多芬逝世 200 周年（1827–2027）', type: '文艺周年', domain: '文艺与音乐', tip: '全聋状态下仅凭内心听觉写下《第九交响曲》，总谱结构堪称建筑奇迹', asset: '主力加码档：复用《巴赫的镜子》乐谱可视化母体' },
  { date: '2027-03-31', title: '牛顿逝世 300 周年（1727–2027）', type: '科学周年', domain: '物质与光', tip: '躲瘟疫乡下闭关两年连出微积分、棱镜分光与万有引力，晚年留百万字炼金手稿', asset: '人生时间轴 + 棱镜色散光路还原' },
  { date: '2027-04-05', title: '清明 · 节气与寒食合流史', type: '节气民俗', domain: '历史与文明', tip: '唯一既是节气又是法定节日的节点，放大《清明上河图》看宋代真实清明', asset: '公版真迹长卷高倍局部讲故事' },
  { date: '2027-04-22', title: '天琴座流星雨 · 人类最早天象记录', type: '天文奇观', domain: '宇宙与时间', tip: '公元前 687 年《春秋》「夜中星陨如雨」，跨越 2700 年的同一束彗星尘埃', asset: '两千七百年史书天象记录大折线' },
  { date: '2027-04-30', title: '高斯诞辰 250 周年（1777–2027）', type: '科学周年', domain: '数学与结构', tip: '19 岁尺规作出正十七边形并刻上墓碑意向，钟形正态分布统治现代统计', asset: '尺规几何生长动画 + 正态粒子落球' },
  { date: '2027-08-02', title: '本世纪陆地最长日全食（6分23秒）', type: '天文奇观', domain: '宇宙与时间', tip: '月影掠过直布罗陀与埃及卢克索神庙上空，白昼黑夜长达 6 分钟', asset: '3D 地球月影扫掠路径与神庙天光推演' },
  { date: '2027-08-20', title: '旅行者 2 号升空 50 周年', type: '科学周年', domain: '宇宙与时间', tip: '借 176 年一遇四行星连珠引力弹弓一次掠过木土天王海王星，携金唱片飞向星际', asset: '太阳系引力弹弓轨道一镜加速线' },
])

export function buildCalendarRadar(nowMs = Date.now()) {
  const bjNow = new Date(nowMs + 8 * 3600_000)
  const todayUtcMidnight = Date.UTC(bjNow.getUTCFullYear(), bjNow.getUTCMonth(), bjNow.getUTCDate())
  return CALENDAR_EVENTS
    .map(ev => {
      const [y, m, d] = ev.date.split('-').map(Number)
      const evMs = Date.UTC(y, m - 1, d)
      const daysLeft = Math.round((evMs - todayUtcMidnight) / 86400_000)
      if (daysLeft < -1 || daysLeft > 110) return null
      let stage = 'upcoming'
      let stageLabel = '提前储备'
      if (daysLeft <= 0) { stage = 'today'; stageLabel = '就是今天' }
      else if (daysLeft <= 9) { stage = 'imminent'; stageLabel = '临近冲刺' }
      else if (daysLeft <= 38) { stage = 'golden'; stageLabel = '黄金开拍期' }
      return { ...ev, daysLeft, stage, stageLabel }
    })
    .filter(Boolean)
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

// ============================================================
// 文本规范化、硬过滤（含电视剧/网综/手游买量PV/连载分集）与跨平台聚簇
// ============================================================

const TRAD_MAP = new Map([
  ['復', '复'], ['聯', '联'], ['國', '国'], ['際', '际'], ['體', '体'], ['機', '机'], ['學', '学'], ['華', '华'],
  ['電', '电'], ['視', '视'], ['劇', '剧'], ['網', '网'], ['絡', '络'], ['臺', '台'], ['灣', '湾'], ['龍', '龙'],
  ['記', '记'], ['錄', '录'], ['夢', '梦'], ['雙', '双'], ['襲', '袭'], ['時', '时'], ['開', '开'], ['發', '发'],
  ['變', '变'], ['進', '进'], ['實', '实'], ['經', '经'], ['濟', '济'], ['專', '专'], ['業', '业'], ['醫', '医'],
  ['藥', '药'], ['銀', '银'], ['車', '车'], ['飛', '飞'], ['軍', '军'], ['戰', '战'], ['爭', '争'], ['選', '选'],
  ['舉', '举'], ['總', '总'], ['統', '统'], ['會', '会'], ['議', '议'], ['關', '关'], ['稅', '税'], ['漲', '涨'],
  ['價', '价'], ['賣', '卖'], ['買', '买'], ['樂', '乐'], ['獎', '奖'], ['賽', '赛'], ['奪', '夺'], ['隊', '队'],
  ['員', '员'], ['導', '导'], ['藝', '艺'], ['術', '术'], ['書', '书'], ['畫', '画'], ['詩', '诗'], ['詞', '词'],
  ['歷', '历'], ['傳', '传'], ['說', '说'], ['遊', '游'], ['戲', '戏'], ['動', '动'], ['設', '设'], ['計', '计'],
  ['軟', '软'], ['腦', '脑'], ['訊', '讯'], ['報', '报'], ['評', '评'], ['論', '论'], ['觀', '观'], ['點', '点'],
  ['問', '问'], ['題', '题'], ['萬', '万'], ['億', '亿'], ['後', '后'], ['頭', '头'], ['風', '风'], ['雲', '云'],
  ['長', '长'], ['門', '门'], ['東', '东'], ['廣', '广'], ['陽', '阳'], ['陰', '阴'], ['線', '线'], ['圖', '图'],
  ['場', '场'], ['聲', '声'], ['響', '响'], ['邊', '边'], ['過', '过'], ['還', '还'], ['這', '这'], ['個', '个'],
  ['與', '与'], ['為', '为'], ['無', '无'], ['從', '从'], ['來', '来'], ['對', '对'], ['讓', '让'], ['給', '给'],
  ['寫', '写'], ['讀', '读'], ['聽', '听'], ['見', '见'], ['愛', '爱'], ['紅', '红'], ['藍', '蓝'], ['綠', '绿'],
  ['黃', '黄'], ['鐵', '铁'], ['號', '号'], ['區', '区'], ['廠', '厂'], ['幣', '币'], ['檔', '档'],
])

const STOP_CHARS = new Set([
  '的', '了', '是', '在', '有', '和', '与', '就', '都', '而', '及', '着', '或', '被', '把', '将', '对', '为', '从', '向', '于', '也', '又', '还', '很', '最', '更', '已', '称', '说', '看', '做', '让', '给', '到', '上', '下', '中', '里', '后', '前', '年', '月', '日', '这', '那', '你', '我', '他', '她', '它', '们', '什', '么', '如', '何', '怎', '样', '啥', '吗', '呢', '吧', '啊', '呀',
])

const GENERIC_LCS = [
  '官方通报', '警方通报', '最新回应', '回应称已', '网友热议', '如何看待', '如何评价', '为什么会', '是什么梗', '冲上热搜', '引起关注', '引发热议', '最新进展', '最新消息', '正式发布', '年度报告', '怎么看待', '值得关注', '首次曝光', '重磅发布', '年度盘点', '年度好物', '每日新闻', '早餐fm', '新变化', '新特性', '这些变化', '究竟是怎么',
]

// 严厉过滤：时政通稿、恶性刑案、考试押题、股市个股、明星绯闻、手游买量PV + 电视/网综/番剧/老纪录片分集
const HARD_NOISE_RE = /(?:警方通报|坠亡|刑拘|行政拘留|判刑|监禁|杀害|遇袭命案|车祸身亡|失联找到|考研英语|考研政治|考研数学|四六级答案|中央农村工作会议|习近平|国务院办公厅|政协委员|人大代表|A股|涨停|跌停|沪指|创业板|布油|美股指|领馆提醒|出轨|离婚传闻|恋情曝光|官宣分手|机场路透|红毯生图|守护解放西|闪闪的儿科医生|流言终结者|可以跟着去你家吗|航拍中国|但是还有书籍|第\d+集|总第\d+集|传承季|精选版|【独家】.*第\d+集|番剧|先导片|预告PV|首曝概念PV|角色EP|版本PV|前瞻特别节目|绝区零|崩坏：?星穹铁道|鸣潮|明日方舟.*PV|入驻B站)/

export function toSimplified(str) {
  let out = ''
  for (const ch of String(str || '')) out += TRAD_MAP.get(ch) || ch
  return out
}

export function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
}

export function cleanText(str) {
  return decodeHtmlEntities(str)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// 清除残余违禁套路词，保证落盘文案干净平实
export function sanitizeCuratedText(str, isEmotion = false) {
  let s = cleanText(str)
  if (!s) return ''
  if (isEmotion) {
    return s.replace(/震撼/g, '惊叹').replace(/硬核/g, '过瘾').slice(0, 10)
  }
  s = s
    .replace(/颠覆(?:了)?传统认知/g, '改写了原有判断')
    .replace(/引发(?:了)?(?:全网|网友)?热议/g, '讨论度极高')
    .replace(/令人震撼|极具震撼力|十分震撼|非常震撼/g, '视觉冲击极强')
    .replace(/震撼/g, '惊艳')
    .replace(/干货满满|硬核|王炸|炸裂/g, '扎实')
    .replace(/反直觉的是，?/g, '更让人意外的是，')
    .replace(/反直觉/g, '出人意料')
  return s.trim()
}

export function normalizeTitle(title) {
  let s = toSimplified(cleanText(title)).normalize('NFKC').toLowerCase()
  s = s
    .replace(/复联(\d+)/g, '复仇者联盟$1')
    .replace(/[【】\[\]（）()《》<>「」『』""''#·•|｜—–\-_:：,，.。!！?？、~～/\\]/g, ' ')
    .replace(/(?:如何看待|如何评价|怎么看待|怎么评价|是什么原因|是什么造成的|什么梗|冲上热搜|引发热议|最新回应|网友热议)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return s
}

function stripDatesForMatch(s) {
  let out = s
    .replace(/20[12]\d年?(?:\d{1,2}月)?(?:\d{1,2}日)?/g, ' ')
    .replace(/\d{1,2}月\d{1,2}日/g, ' ')
    .replace(/^\d{3,4}年今天/g, ' ')
    .replace(/第\d+[期季集话]/g, ' ')
    .replace(/\btop\s*\d+\b/gi, ' ')
  for (const g of GENERIC_LCS) out = out.split(g).join(' ')
  return out.replace(/\s+/g, ' ').trim()
}

function extractSequelPairs(compact) {
  const map = new Map()
  for (const m of compact.matchAll(/([\u4e00-\u9fff]{3,10})(\d{1,2})(?!\d)/g)) {
    const nextChar = compact.slice(m.index + m[0].length, m.index + m[0].length + 1)
    if (!/万|亿|元|岁|人|天|年|月|日|层|级|种|只|颗/.test(nextChar)) map.set(m[1], m[2])
  }
  return map
}

export function extractFeatures(title) {
  const norm = normalizeTitle(title)
  const compact = norm.replace(/\s+/g, '')
  const matchNorm = stripDatesForMatch(norm)
  const matchCompact = matchNorm.replace(/\s+/g, '')
  const grams = new Set()
  for (const run of matchNorm.match(/[\u4e00-\u9fff0-9a-z]+/g) || []) {
    if (/^[a-z0-9]{2,}$/.test(run)) { grams.add(run); continue }
    const filtered = [...run].filter(ch => !STOP_CHARS.has(ch)).join('')
    const seq = filtered.length >= 2 ? filtered : run
    if (seq.length === 2) grams.add(seq)
    for (let i = 0; i <= seq.length - 2; i++) grams.add(seq.slice(i, i + 2))
    for (let i = 0; i <= seq.length - 3; i++) grams.add(seq.slice(i, i + 3))
  }
  return { norm, compact, matchCompact, grams, sequels: extractSequelPairs(compact) }
}

function longestCommonSubstring(a, b) {
  if (!a || !b) return ''
  const sa = a.slice(0, 48), sb = b.slice(0, 48)
  let best = ''
  const dp = new Int16Array(sb.length + 1)
  for (let i = 1; i <= sa.length; i++) {
    for (let j = sb.length; j >= 1; j--) {
      if (sa[i - 1] === sb[j - 1]) {
        dp[j] = dp[j - 1] + 1
        if (dp[j] > best.length) best = sa.slice(i - dp[j], i)
      } else dp[j] = 0
    }
  }
  return best
}

export function isRelated(featA, featB) {
  if (!featA.compact || !featB.compact) return false
  if (featA.compact === featB.compact) return true
  for (const [p, nA] of featA.sequels) {
    const nB = featB.sequels.get(p)
    if (nB && nB !== nA) return false
  }
  const cA = featA.matchCompact || featA.compact
  const cB = featB.matchCompact || featB.compact
  if (!cA || !cB) return false
  const [shorter, longer] = cA.length <= cB.length ? [cA, cB] : [cB, cA]
  const shorterCjk = (shorter.match(/[\u4e00-\u9fff]/g) || []).length
  if (shorter.length >= 3 && shorter.length <= 12 && longer.includes(shorter)) {
    if (shorterCjk >= 4 || (shorterCjk >= 2 && /\d/.test(shorter))) return true
    if (shorter.length === 3 && shorterCjk === 3 && ![...shorter].some(c => STOP_CHARS.has(c))) return true
  }
  const lcs = longestCommonSubstring(cA, cB)
  if (lcs.length >= 4) {
    const cjkInLcs = (lcs.match(/[\u4e00-\u9fff]/g) || []).filter(c => !STOP_CHARS.has(c)).length
    if (cjkInLcs >= 4) return true
  }
  if (featA.grams.size >= 3 && featB.grams.size >= 3) {
    let overlap = 0
    for (const g of featA.grams) if (featB.grams.has(g)) overlap++
    if ((2 * overlap) / (featA.grams.size + featB.grams.size) >= 0.44 && overlap >= 3) return true
  }
  return false
}

export function isHardNoise(title, summary = '') {
  return HARD_NOISE_RE.test(`${title} ${summary}`)
}

export function formatHeat(n, unit = '') {
  const v = Number(n)
  if (!Number.isFinite(v) || v <= 0) return ''
  if (v >= 1e8) return `${(v / 1e8).toFixed(2)}亿${unit}`
  if (v >= 1e4) return `${(v / 1e4).toFixed(1)}万${unit}`
  return `${Math.round(v)}${unit}`
}

export function extractYouTubeId(url) {
  const s = String(url || '')
  const m = s.match(/(?:[?&]v=|\/shorts\/|youtu\.be\/|\/embed\/)([A-Za-z0-9_-]{6,16})/)
  return m ? m[1] : ''
}

function cleanCacheKey(url, sourceId, cleanedTitle) {
  if (url && /^https?:\/\//.test(url) && !url.includes('/search')) {
    try {
      const u = new URL(url)
      // 严防把频道首页/列表首页当成单条内容的永久缓存键
      if (u.pathname === '/' || /\/astropix\.html$/i.test(u.pathname)) {
        return `${sourceId}::${normalizeTitle(cleanedTitle)}`
      }
      const keepParams = new URLSearchParams()
      for (const [k, v] of u.searchParams.entries()) {
        if (/^(?:v|id|p|bvid|aid|contId|slug)$/i.test(k)) keepParams.set(k, v)
      }
      const qs = keepParams.toString()
      return `${u.origin}${u.pathname}${qs ? `?${qs}` : ''}`
    } catch { /* fallback below */ }
  }
  return `${sourceId}::${normalizeTitle(cleanedTitle)}`
}

function normalizeImageUrl(raw) {
  const s = decodeHtmlEntities(String(raw || '')).trim()
  if (!/^https?:\/\//i.test(s)) return ''
  if (/\.svg(?:\?|$)|favicon|avatar|icon|logo|1x1|pixel|blank\./i.test(s)) return ''
  return s.replace(/^http:\/\//i, 'https://')
}

// 统一将卡片列表配图控制在高清轻量区间（~960px），彻底杜绝 30MB+ 维基超清原图和 YouTube 4:3 黑边图
export function optimizeImageUrl(raw) {
  const url = normalizeImageUrl(raw)
  if (!url) return ''
  // 1. Wikimedia 已有缩略图若大于 1200px（如 3840px / 1920px），收敛至官方标准档位 960px
  if (/(?:upload|thumb)\.wikimedia\.org\/.*\/thumb\//i.test(url)) {
    return url.replace(/\/(?:1280|1920|2560|3840)px-([^/?#]+)/i, '/960px-$1')
  }
  // 2. YouTube hqdefault (4:3 上下黑边) -> 16:9 无黑边 mqdefault（若由 fetchYouTubeVisual 生成则优先 maxresdefault + fallback）
  if (/i\d*\.ytimg\.com\/vi\/([^/]+)\/hqdefault\.jpg/i.test(url)) {
    return url.replace(/\/hqdefault\.jpg/i, '/maxresdefault.jpg')
  }
  // 3. NASA WordPress VIP 原图加 ?w=960 走官方边缘缩放
  if (/^https:\/\/www\.nasa\.gov\/wp-content\/uploads\/[^?]+\.(?:jpg|jpeg|png|webp)$/i.test(url)) {
    return `${url}?w=960`
  }
  // 4. B站封面追加 @672w_378h_1c.webp 轻量高清后缀（若无后缀）
  if (/^https:\/\/i\d\.hdslb\.com\/bfs\/archive\/[^@?]+\.(?:jpg|png)$/i.test(url)) {
    return `${url}@672w_378h_1c.webp`
  }
  return url
}

function makeItem(sourceId, rank, title, url, { heatText = '', heatNum = 0, tag = '', summary = '', image = '', fullImage = '', fallbackImage = '', author = '', publishedAt = '' } = {}) {
  const cleaned = cleanText(title)
  if (!cleaned) return null
  const normFull = normalizeImageUrl(fullImage || image)
  const optThumb = optimizeImageUrl(image)
  let fb = normalizeImageUrl(fallbackImage)
  if (!fb && /\/maxresdefault\.jpg/i.test(optThumb)) {
    fb = optThumb.replace(/\/maxresdefault\.jpg/i, '/mqdefault.jpg')
  }
  return {
    id: `${sourceId}:${normalizeTitle(cleaned).replace(/\s+/g, '').slice(0, 28) || rank}`,
    cacheKey: cleanCacheKey(url, sourceId, cleaned),
    sourceId,
    sourceName: SOURCE_META[sourceId]?.name || sourceId,
    channel: SOURCE_META[sourceId]?.channel || 'wonder',
    lang: SOURCE_META[sourceId]?.lang || 'zh',
    rank,
    title: cleaned,
    url: url || SOURCE_META[sourceId]?.home || '',
    heatText: cleanText(heatText),
    heatNum: Number(heatNum) || 0,
    tag: cleanText(tag),
    summary: cleanText(summary).slice(0, 200),
    image: optThumb,
    ...(normFull && normFull !== optThumb ? { fullImage: normFull } : {}),
    ...(fb && fb !== optThumb ? { fallbackImage: fb } : {}),
    author: cleanText(author),
    publishedAt: publishedAt || '',
  }
}

async function fetchJson(url, headers = {}, timeoutMs = 10_000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*', ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return await res.json()
}

async function fetchText(url, headers = {}, timeoutMs = 10_000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return await res.text()
}

// 增强型 RSS/Atom 解析器：自动解转义 CDATA & HTML 实体，提取高清媒体配图
export function parseFeedXml(xml) {
  const entries = []
  const blocks = [
    ...[...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(m => m[1]),
    ...[...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map(m => m[1]),
  ]
  const pickTag = (block, tag) => {
    const m = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))
    return m ? cleanText(m[1]) : ''
  }
  const pickAttr = (block, re) => {
    const m = block.match(re)
    return m ? decodeHtmlEntities(m[1]).trim() : ''
  }
  for (const b of blocks) {
    const title = pickTag(b, 'title')
    if (!title) continue
    let link = pickTag(b, 'link')
    if (!link) link = pickAttr(b, /<link\b[^>]*rel="alternate"[^>]*href="([^"]+)"/i) || pickAttr(b, /<link\b[^>]*href="([^"]+)"/i)
    const desc = pickTag(b, 'description') || pickTag(b, 'summary') || pickTag(b, 'media:description') || pickTag(b, 'content:encoded') || pickTag(b, 'content')
    const author = pickTag(b, 'dc:creator') || pickTag(b, 'author') || pickTag(b, 'name')
    const published = pickTag(b, 'pubDate') || pickTag(b, 'published') || pickTag(b, 'updated')
    const decodedBlock = decodeHtmlEntities(b)
    const imgCandidates = [
      pickAttr(b, /<media:thumbnail\b[^>]*url="(https?:\/\/[^"]+)"/i),
      pickAttr(b, /<enclosure\b[^>]*url="(https?:\/\/[^"]+)"[^>]*type="image/i),
      pickAttr(b, /<enclosure\b[^>]*type="image[^"]*"[^>]*url="(https?:\/\/[^"]+)"/i),
      pickAttr(b, /<media:content\b[^>]*medium="image"[^>]*url="(https?:\/\/[^"]+)"/i),
      pickAttr(b, /<media:content\b[^>]*url="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp|avif)[^"]*)"/i),
      pickAttr(b, /<media:content\b[^>]*url="(https?:\/\/(?!www\.youtube\.com\/v\/)[^"]+)"[^>]*type="image/i),
      pickAttr(decodedBlock, /<img\b[^>]*src=["'](https?:\/\/[^"']+)["']/i),
      pickAttr(decodedBlock, /<img\b[^>]*data-src=["'](https?:\/\/[^"']+)["']/i),
    ]
    const image = imgCandidates.map(normalizeImageUrl).find(Boolean) || ''
    const views = pickAttr(b, /<media:statistics\b[^>]*views="(\d+)"/i)
    entries.push({ title, link, desc, author, published, image, views: Number(views) || 0 })
  }
  return entries
}

// 补抓单篇文章的高清 og:image（用于 PDR / Quanta / OWID 等 RSS 缺图文章，结果进缓存永不重复拉）
async function fetchOgImage(url) {
  if (!url || !/^https?:\/\//.test(url)) return ''
  try {
    const html = await fetchText(url, { 'User-Agent': UA }, 7000)
    const m =
      html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i)
    if (!m) return ''
    const resolved = new URL(decodeHtmlEntities(m[1]), url).href
    return optimizeImageUrl(resolved)
  } catch { return '' }
}

// 依据维基 API 返回的 originalimage 真实像素宽度安全升级缩略图至 960px（高清且零 404、零巨图炸弹）
function pickSafeWikiThumb(thumbObj, origObj) {
  const thumb = normalizeImageUrl(thumbObj?.source || '')
  const orig = normalizeImageUrl(origObj?.source || '')
  const origW = Number(origObj?.width || 0)
  if (thumb) {
    if (origW >= 960) return thumb.replace(/\/\d+px-([^/?#]+)/, '/960px-$1')
    if (orig && origW > 0 && origW <= 1080) return orig
    return thumb
  }
  if (orig && origW > 0 && origW <= 1280) return orig
  return ''
}

// 通过维基百科词条摘要给无图中文热点补一张真实公版配图（严控缩略图尺寸，拒绝几十 MB 超清原图塞入列表）
async function fetchWikiImage(term) {
  const q = cleanText(term)
  if (!q || q.length < 2) return ''
  for (const lang of ['zh', 'en']) {
    try {
      const j = await fetchJson(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`, { 'User-Agent': WIKI_UA }, 5000)
      const picked = pickSafeWikiThumb(j.thumbnail, j.originalimage)
      if (picked) return picked
    } catch { /* try next */ }
  }
  return ''
}

// ============================================================
// 各频道数据源采集器
// ============================================================

async function fetchNasaApod() {
  // NASA 已将旧 astropix.html 迁移至 WordPress，改抓官方每日影像 RSS 源，每条具备独立永久链接、真实标题与高清图
  const xml = await fetchText('https://www.nasa.gov/feeds/iotd-feed/', { 'User-Agent': WIKI_UA }, 9000)
  const entries = parseFeedXml(xml)
    .filter(e => e.title && e.image && !/^(?:NASA(?:\s+Science)?|Astronomy Picture of the Day)$/i.test(e.title))
  if (!entries.length) throw new Error('NASA 每日影像无有效条目')
  return entries.slice(0, 2).map((e, idx) => makeItem('nasa_apod', idx + 1, e.title, e.link, {
    tag: 'NASA 每日实拍 · 公版',
    image: e.image,
    fullImage: e.image,
    summary: e.desc,
    publishedAt: e.published,
  })).filter(Boolean)
}

async function fetchWikiFeaturedGallery() {
  // 拉取最近 3 天 Wikimedia Commons 每日精选公版高清摄影/古画 + 今日中文历史上的今天
  const out = []
  let rank = 1
  const dates = [0, 1, 2].map(ago => {
    const d = new Date(Date.now() + 8 * 3600_000 - ago * 86400_000)
    return {
      y: d.getUTCFullYear(),
      m: String(d.getUTCMonth() + 1).padStart(2, '0'),
      day: String(d.getUTCDate()).padStart(2, '0'),
      ago,
    }
  })

  const settled = await Promise.allSettled(
    dates.map(async dt => {
      const [enRes, zhRes] = await Promise.allSettled([
        fetchJson(`https://en.wikipedia.org/api/rest_v1/feed/featured/${dt.y}/${dt.m}/${dt.day}`, { 'User-Agent': WIKI_UA }),
        dt.ago === 0 ? fetchJson(`https://zh.wikipedia.org/api/rest_v1/feed/featured/${dt.y}/${dt.m}/${dt.day}`, { 'User-Agent': WIKI_UA }) : Promise.resolve(null),
      ])
      return { dt, en: enRes.status === 'fulfilled' ? enRes.value : null, zh: zhRes.status === 'fulfilled' ? zhRes.value : null }
    })
  )

  for (const s of settled) {
    if (s.status !== 'fulfilled') continue
    const { dt, en, zh } = s.value
    const featImg = pickSafeWikiThumb(en?.image?.thumbnail, en?.image?.image)
    if (featImg) {
      out.push(makeItem('wiki_featured', rank++, en.image.description?.text?.slice(0, 90) || en.image.title || 'Wikimedia 每日公版精选图', en.image.file_page || 'https://commons.wikimedia.org/', {
        tag: `公版精选图 ${dt.m}/${dt.day}`,
        image: featImg,
        summary: en.image.description?.text || '',
      }))
    }
    const tfaImg = pickSafeWikiThumb(en?.tfa?.thumbnail, en?.tfa?.originalimage)
    if (dt.ago === 0 && en?.tfa?.titles?.normalized && tfaImg) {
      out.push(makeItem('wiki_featured', rank++, en.tfa.titles.normalized, en.tfa.content_urls?.desktop?.page || 'https://en.wikipedia.org/', {
        tag: '维基典范专题',
        image: tfaImg,
        summary: en.tfa.extract || '',
      }))
    }
    if (dt.ago === 0 && zh?.onthisday) {
      for (const otd of zh.onthisday.slice(0, 5)) {
        const page = otd.pages?.find(p => p.thumbnail?.source) || otd.pages?.[0]
        const otdImg = pickSafeWikiThumb(page?.thumbnail, page?.originalimage)
        if (!otdImg) continue
        out.push(makeItem('wiki_featured', rank++, `${otd.year}年今天：${toSimplified(otd.text)}`, page?.content_urls?.desktop?.page || 'https://zh.wikipedia.org/', {
          tag: `历史上的${dt.m}/${dt.day}`,
          image: otdImg,
          summary: toSimplified(page.extract || otd.text),
        }))
      }
    }
  }
  return out.filter(Boolean)
}

async function fetchRssSource(sourceId, url, limit = 8, tag = '') {
  const xml = await fetchText(url, { 'User-Agent': WIKI_UA })
  const entries = parseFeedXml(xml)
  if (!entries.length) throw new Error('RSS 空列表')
  return entries.slice(0, limit).map((e, idx) => makeItem(sourceId, idx + 1, e.title, e.link, {
    summary: e.desc,
    image: e.image,
    author: e.author,
    tag,
    publishedAt: e.published,
  })).filter(Boolean)
}

async function fetchWeRead() {
  const j = await fetchJson('https://weread.qq.com/web/bookListInCategory/rising?rank=1')
  return (j.books || []).slice(0, 12).map((it, idx) => {
    const info = it.bookInfo || {}
    return makeItem('weread', idx + 1, `《${info.title}》`, `https://weread.qq.com/web/search/books?keyword=${encodeURIComponent(info.title || '')}`, {
      heatText: formatHeat(it.readingCount, '人在读'),
      heatNum: it.readingCount || 0,
      tag: info.category || '飙升好书',
      author: info.author || '',
      image: info.cover || '',
      summary: info.intro || '',
    })
  }).filter(Boolean)
}

async function fetchBiliPopularPool() {
  const pages = await Promise.allSettled([
    fetchJson('https://api.bilibili.com/x/web-interface/popular?ps=40&pn=1', { Referer: 'https://www.bilibili.com/' }),
    fetchJson('https://api.bilibili.com/x/web-interface/popular?ps=40&pn=2', { Referer: 'https://www.bilibili.com/' }),
  ])
  const all = []
  const seen = new Set()
  for (const p of pages) {
    if (p.status !== 'fulfilled') continue
    for (const it of p.value.data?.list || []) {
      if (it.bvid && !seen.has(it.bvid)) { seen.add(it.bvid); all.push(it) }
    }
  }
  return all
}

async function fetchBiliKnowledge() {
  try {
    const j = await fetchJson('https://api.bilibili.com/x/web-interface/ranking/v2?rid=36&type=all', { Referer: 'https://www.bilibili.com/' })
    const list = (j.data?.list || []).filter(it => !isHardNoise(it.title, it.desc))
    if (list.length > 0) {
      return list.slice(0, 15).map((it, idx) => makeItem('bili_knowledge', idx + 1, it.title, `https://www.bilibili.com/video/${it.bvid}`, {
        heatText: formatHeat(it.stat?.view, '播放'),
        heatNum: it.stat?.view || 0,
        tag: it.tname || '知识区热门',
        author: it.owner?.name || '',
        image: it.pic || '',
        fullImage: it.pic || '',
        summary: it.rcmd_reason?.content || it.desc || '',
      })).filter(Boolean)
    }
  } catch { /* fallback to popular pool */ }
  const pool = await fetchBiliPopularPool()
  const re = /知识|科普|人文|历史|社科|科学|野生技术|心理|财经|科技|动物|生物|天文|地理|博物|数学|设计|艺术|音乐|演奏/
  return pool.filter(it => re.test(`${it.tname || ''} ${it.title || ''}`) && !isHardNoise(it.title, it.desc))
    .slice(0, 14)
    .map((it, idx) => makeItem('bili_knowledge', idx + 1, it.title, `https://www.bilibili.com/video/${it.bvid}`, {
      heatText: formatHeat(it.stat?.view, '播放'),
      heatNum: it.stat?.view || 0,
      tag: it.tname || '知识科普',
      author: it.owner?.name || '',
      image: it.pic || '',
      fullImage: it.pic || '',
      summary: it.rcmd_reason?.content || it.desc || '',
    })).filter(Boolean)
}

async function fetchBiliTechAndCreative() {
  // 优先抓 B 站科技区排行（rid=188，覆盖极客可视化、AI 实验、工程拆解），彻底告别全站热门里的手游买量 PV
  try {
    const j = await fetchJson('https://api.bilibili.com/x/web-interface/ranking/v2?rid=188&type=all', { Referer: 'https://www.bilibili.com/' })
    const gameNoise = /原神|蒙德|璃月|崩坏|星穹铁道|绝区零|鸣潮|王者荣耀|和平精英|英雄联盟|CS2|无畏契约|装机配置推荐|电脑故障|买前必看|性价比神机/
    const list = (j.data?.list || []).filter(it => !isHardNoise(it.title, it.desc) && !gameNoise.test(`${it.title} ${it.tname || ''}`))
    if (list.length >= 6) {
      return list.slice(0, 12).map((it, idx) => makeItem('bili_popular', idx + 1, it.title, `https://www.bilibili.com/video/${it.bvid}`, {
        heatText: formatHeat(it.stat?.view, '播放'),
        heatNum: it.stat?.view || 0,
        tag: it.tname || '科技创意',
        author: it.owner?.name || '',
        image: it.pic || '',
        fullImage: it.pic || '',
        summary: it.rcmd_reason?.content || it.desc || '',
      })).filter(Boolean)
    }
  } catch { /* fallback below */ }
  const pool = await fetchBiliPopularPool()
  return pool.filter(it => !isHardNoise(it.title, it.desc))
    .slice(0, 12)
    .map((it, idx) => makeItem('bili_popular', idx + 1, it.title, `https://www.bilibili.com/video/${it.bvid}`, {
      heatText: formatHeat(it.stat?.view, '播放'),
      heatNum: it.stat?.view || 0,
      tag: it.tname || '',
      author: it.owner?.name || '',
      image: it.pic || '',
      fullImage: it.pic || '',
      summary: it.rcmd_reason?.content || it.desc || '',
    })).filter(Boolean)
}

async function fetchYouTubeVisual() {
  const channels = [
    { name: 'Kurzgesagt', id: 'UCsXVk37bltHxD1rDPwtNM8Q' },
    { name: 'Veritasium', id: 'UCHnyfMqiRRG1u-2MsSQLbXA' },
    { name: '3Blue1Brown', id: 'UCYO_jab_esuFRV4b17AJtAw' },
    { name: 'Vox', id: 'UCLXo7UDZvByw2ixzpQCufnA' },
    { name: 'TED-Ed', id: 'UCsooa4yRKGN_zEE8iknghZA' },
    { name: 'RealLifeLore', id: 'UCP5tjEmvPItGyLhmjdwP7Ww' },
    { name: 'Johnny Harris', id: 'UCmGSJVG3mCRXVOP4yZrU1Dw' },
  ]
  const settled = await Promise.allSettled(
    channels.map(async ch => {
      const xml = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`, { 'User-Agent': WIKI_UA }, 8000)
      return parseFeedXml(xml).slice(0, 2).map(e => ({ ...e, _channel: ch.name }))
    })
  )
  const rows = []
  for (const s of settled) if (s.status === 'fulfilled') rows.push(...s.value)
  rows.sort((a, b) => Date.parse(b.published || 0) - Date.parse(a.published || 0))
  return rows.slice(0, 14).map((e, idx) => {
    const vid = extractYouTubeId(e.link)
    // 16:9 纯净无黑边大图优先 maxresdefault，前端遇到老视频无 maxres 时自动无缝回退 16:9 mqdefault
    const thumb = vid ? `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg` : e.image
    const fb = vid ? `https://i.ytimg.com/vi/${vid}/mqdefault.jpg` : ''
    return makeItem('yt_visual', idx + 1, e.title, e.link, {
      heatText: e.views ? formatHeat(e.views, '观看') : e._channel,
      heatNum: e.views || 0,
      tag: e._channel,
      author: e._channel,
      image: thumb,
      fullImage: thumb,
      fallbackImage: fb,
      summary: e.desc,
      publishedAt: e.published,
    })
  }).filter(Boolean)
}

async function fetchGoodcase() {
  const j = await fetchJson('https://goodcase.ai/api/public/cases?limit=12&sort=hot')
  return (j.items || []).slice(0, 12).map((it, idx) => {
    const models = Array.isArray(it.recommendedModels) ? it.recommendedModels.slice(0, 2).join(' / ') : ''
    const img = it.posterUrl || (it.mediaType === 'image' ? it.mediaUrl : '')
    return makeItem('goodcase', idx + 1, it.title, it.url || `https://goodcase.ai/cases/${it.slug}`, {
      heatText: it.sourceLikeCount ? formatHeat(it.sourceLikeCount, '赞') : 'AI 视觉',
      heatNum: it.sourceInteractionCount || it.sourceLikeCount || 0,
      tag: models || (it.category === 'video' ? 'AI 视频' : 'AI 视觉'),
      author: it.creator || '',
      image: img,
      fullImage: img,
      summary: it.summary || it.promptTranslationZh || '',
      publishedAt: it.sourcePublishedAt || '',
    })
  }).filter(Boolean)
}

async function fetchAiHot() {
  const list = await fetchJson('https://aihot.news/api/v1/dailies', {}, 8000)
  const latestDate = list.items?.map(x => x?.date).filter(Boolean).sort().at(-1)
  if (!latestDate) throw new Error('AIHOT 日期列表为空')
  const detail = await fetchJson(`https://aihot.news/api/v1/dailies/${latestDate}`, {}, 8000)
  const sections = detail.report?.sections || []
  const flashes = detail.report?.flashes || []
  const rawItems = [
    ...sections.flatMap(sec => (sec.items || []).map(it => ({ ...it, _cat: sec.label || 'AI 动态' }))),
    ...flashes.map(it => ({ ...it, _cat: 'AI 快讯' })),
  ]
  return rawItems.slice(0, 10).map((it, idx) => makeItem('aihot', idx + 1, it.title, it.links?.original || 'https://aihot.news/', {
    heatText: `${latestDate.slice(5)} AI热点`,
    heatNum: (12 - idx) * 10000,
    tag: it._cat,
    author: it.source?.name || 'AIHOT',
    summary: it.summary || '',
  })).filter(Boolean)
}

async function fetchDouyin() {
  for (const ep of ['https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/', 'https://aweme.snssdk.com/aweme/v1/hot/search/list/']) {
    try {
      const j = await fetchJson(ep, { Referer: 'https://www.douyin.com/' })
      const list = j.word_list || j.data?.word_list || []
      if (!list.length) continue
      return list.slice(0, 30).map((it, idx) => makeItem('douyin', idx + 1, it.word, `https://www.douyin.com/search/${encodeURIComponent(it.word || '')}`, {
        heatText: formatHeat(it.hot_value),
        heatNum: it.hot_value,
      })).filter(Boolean)
    } catch { /* next */ }
  }
  throw new Error('抖音热榜暂不可用')
}

async function fetchWeibo() {
  const j = await fetchJson('https://weibo.com/ajax/side/hotSearch', { Referer: 'https://weibo.com/' })
  return (j.data?.realtime || []).filter(it => !it.is_ad && !it.is_gov && it.word).slice(0, 30)
    .map((it, idx) => makeItem('weibo', idx + 1, it.word, `https://s.weibo.com/weibo?q=${encodeURIComponent('#' + it.word + '#')}`, {
      heatText: formatHeat(it.num),
      heatNum: it.num,
      tag: it.category || it.label_name || '',
    })).filter(Boolean)
}

async function fetchZhihu() {
  const j = await fetchJson('https://api.zhihu.com/topstory/hot-list?limit=30')
  return (j.data || []).slice(0, 30).map((it, idx) => {
    const t = it.target || {}
    const heatText = it.detail_text || ''
    const m = heatText.match(/([\d.]+)\s*万/)
    const img = it.children?.[0]?.thumbnail || ''
    return makeItem('zhihu', idx + 1, t.title, t.id ? `https://www.zhihu.com/question/${t.id}` : 'https://www.zhihu.com/hot', {
      heatText,
      heatNum: m ? Math.round(Number(m[1]) * 10000) : 0,
      image: img,
      summary: t.excerpt || '',
    })
  }).filter(Boolean)
}

async function fetchBaiduBoard(tab, sourceId, { skipTop = true, limit = 22 } = {}) {
  const j = await fetchJson(`https://top.baidu.com/api/board?platform=wise&tab=${tab}`)
  const list = j.data?.cards?.[0]?.content?.[0]?.content || []
  const rows = skipTop ? list.filter(it => !it.isTop) : list
  return rows.slice(0, limit).map((it, idx) => {
    const title = it.word || it.title || it.query || ''
    const heatNum = typeof it.hotScore === 'object' ? Number(it.hotScore?.value || 0) : Number(it.hotScore || 0)
    const desc = Array.isArray(it.desc) ? it.desc.filter(Boolean).join(' · ') : (it.desc || '')
    const rawImg = typeof it.img === 'string' ? it.img : ''
    // 统一给桌面端清爽百度搜索链接，避免在电脑上点开 m.baidu.com 移动窄版页面
    const desktopUrl = `https://www.baidu.com/s?wd=${encodeURIComponent(it.query || title)}`
    return makeItem(sourceId, idx + 1, title, desktopUrl, {
      heatText: formatHeat(heatNum),
      heatNum,
      image: rawImg,
      summary: desc,
    })
  }).filter(Boolean)
}

async function fetchZhWikiHot() {
  const skip = /^(Main_Page|Special:|Wikipedia:|File:|Help:|Portal:|Category:|Template:|Talk:|User:|MediaWiki:|首页|-)/i
  for (let daysAgo = 1; daysAgo <= 3; daysAgo++) {
    const d = new Date(Date.now() - daysAgo * 86400_000)
    const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, '0'), day = String(d.getUTCDate()).padStart(2, '0')
    try {
      const j = await fetchJson(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/zh.wikipedia/all-access/${y}/${m}/${day}`, { 'User-Agent': WIKI_UA })
      const rows = (j.items?.[0]?.articles || []).filter(a => a.article && !skip.test(a.article) && !a.article.includes(':'))
      if (!rows.length) continue
      return rows.slice(0, 22).map((a, idx) => makeItem('zhwiki_hot', idx + 1, toSimplified(a.article.replace(/_/g, ' ')), `https://zh.wikipedia.org/wiki/${encodeURIComponent(a.article)}`, {
        heatText: formatHeat(a.views, '查阅'),
        heatNum: a.views,
        tag: `${m}/${day}热查`,
      })).filter(Boolean)
    } catch { /* retry */ }
  }
  throw new Error('中文维基热读暂不可用')
}

const FETCHERS = {
  douyin: fetchDouyin,
  weibo: fetchWeibo,
  zhihu: fetchZhihu,
  baidu_hot: () => fetchBaiduBoard('realtime', 'baidu_hot', { skipTop: true, limit: 22 }),
  baidu_phrase: () => fetchBaiduBoard('phrase', 'baidu_phrase', { skipTop: false, limit: 18 }),
  zhwiki_hot: fetchZhWikiHot,
  aihot: fetchAiHot,

  bili_knowledge: fetchBiliKnowledge,
  bili_popular: fetchBiliTechAndCreative,
  goodcase: fetchGoodcase,
  yt_visual: fetchYouTubeVisual,

  nasa_apod: fetchNasaApod,
  pdr: () => fetchRssSource('pdr', 'https://publicdomainreview.org/rss.xml', 7, '公版古籍奇物'),
  wiki_featured: fetchWikiFeaturedGallery,
  owid: () => fetchRssSource('owid', 'https://ourworldindata.org/atom.xml', 6, '全球开放数据'),
  flowingdata: () => fetchRssSource('flowingdata', 'https://flowingdata.com/feed', 5, '数据可视化'),
  quanta: () => fetchRssSource('quanta', 'https://www.quantamagazine.org/feed/', 6, '前沿科学'),
  colossal: () => fetchRssSource('colossal', 'https://www.thisiscolossal.com/feed/', 6, '视觉艺术'),
  nautilus: () => fetchRssSource('nautilus', 'https://nautil.us/feed/', 5, '科学艺术'),
  smithsonian: () => fetchRssSource('smithsonian', 'https://www.smithsonianmag.com/rss/history/', 5, '博物馆历史'),
  atlas: () => fetchRssSource('atlas', 'https://www.atlasobscura.com/feeds/latest', 5, '世界奇观'),
  weread: fetchWeRead,
}

// ============================================================
// 热浪去重聚簇 + 全频道精选后跨源同题去重
// ============================================================

export function clusterWaves(waveItems) {
  const filtered = waveItems.filter(it => !isHardNoise(it.title, it.summary))
  const sorted = [...filtered].sort((a, b) => {
    const sa = 100 * Math.pow(0.935, a.rank - 1) * (SOURCE_META[a.sourceId]?.tier || 0.85)
    const sb = 100 * Math.pow(0.935, b.rank - 1) * (SOURCE_META[b.sourceId]?.tier || 0.85)
    return sb - sa
  })

  const clusters = []
  for (const item of sorted) {
    const feat = extractFeatures(item.title)
    if (!feat.compact) continue
    let matched = null
    for (const c of clusters) {
      if (c.sourceIds.has(item.sourceId)) continue
      if (isRelated(c.anchorFeat, feat)) { matched = c; break }
    }
    if (matched) {
      matched.items.push(item)
      matched.sourceIds.add(item.sourceId)
      matched.families.add(SOURCE_META[item.sourceId]?.family || item.sourceId)
      if (item.title.length >= 4 && item.title.length <= 22 && matched.title.length > 24) matched.title = item.title
    } else {
      clusters.push({
        title: item.title,
        anchorFeat: feat,
        items: [item],
        sourceIds: new Set([item.sourceId]),
        families: new Set([SOURCE_META[item.sourceId]?.family || item.sourceId]),
      })
    }
  }

  return clusters.map(c => {
    const familyBest = new Map()
    for (const it of c.items) {
      const m = SOURCE_META[it.sourceId] || { family: it.sourceId, tier: 0.85 }
      const s = 100 * Math.pow(0.935, it.rank - 1) * m.tier
      if (!familyBest.has(m.family) || s > familyBest.get(m.family)) familyBest.set(m.family, s)
    }
    const vals = [...familyBest.values()].sort((a, b) => b - a)
    const crossCount = familyBest.size
    const raw = (vals[0] || 0) * 0.72 + vals.slice(1).reduce((a, v, i) => a + v * (0.2 / (1 + i * 0.35)), 0) + (crossCount > 1 ? Math.log2(crossCount) * 14.5 : 0)
    const heatScore = Number((raw <= 78 ? raw : 78 + 21.5 * (1 - Math.exp(-(raw - 78) / 36))).toFixed(1))

    const lead = c.items[0]
    // 多平台热浪优先把主跳转链接指向深度文字/讨论平台（知乎问题 > 维基百科 > 一手报道 > 微博 > 百度 > 短视频搜索页）
    const deepRank = id => (id === 'aihot' || id === 'zhihu' || id === 'zhwiki_hot' ? 4 : id === 'weibo' ? 3 : id.startsWith('baidu') ? 2 : 1)
    const bestLinkItem = [...c.items].sort((a, b) => deepRank(b.sourceId) - deepRank(a.sourceId) || a.rank - b.rank)[0] || lead
    const bestImg = c.items.find(x => x.image)?.image || ''
    return {
      cacheKey: lead.sourceId === 'aihot' ? lead.cacheKey : `wave::${c.anchorFeat.compact.slice(0, 32)}`,
      key: c.anchorFeat.compact.slice(0, 32),
      channel: 'wave',
      lang: 'zh',
      sourceId: lead.sourceId,
      sourceName: lead.sourceName,
      title: c.title,
      url: bestLinkItem.url,
      heatText: lead.heatText,
      heatScore,
      crossCount,
      summary: c.items.find(x => x.summary)?.summary || '',
      image: bestImg,
      mentions: c.items.map(it => ({
        sourceName: it.sourceName,
        rank: it.rank,
        title: it.title,
        url: it.url,
        heatText: it.heatText,
      })),
    }
  }).sort((a, b) => b.heatScore - a.heatScore)
}

// 精选后再做一次跨条目语义/标题/备选片名近似合并，彻底消除同题双卡（如知乎与 AI 日报同讲「AI 摸鱼办婚礼」或两条「美国人口零增长」）
export function dedupeCuratedItems(items) {
  const out = []
  const feats = []
  const vFeats = []
  for (const it of items) {
    if (!it) continue
    const f = extractFeatures(it.zhTitle || it.title)
    const vf = it.videoTitle ? extractFeatures(it.videoTitle) : null
    let dupIdx = -1
    for (let i = 0; i < out.length; i++) {
      if (out[i].cacheKey === it.cacheKey) { dupIdx = i; break }
      if (isRelated(feats[i], f)) { dupIdx = i; break }
      if (vf && vFeats[i] && isRelated(vFeats[i], vf)) { dupIdx = i; break }
    }
    if (dupIdx >= 0) {
      const target = out[dupIdx]
      if (!target.image && it.image) target.image = it.image
      const existingUrls = new Set((target.mentions || []).map(m => m.url).concat(target.url))
      if (it.url && !existingUrls.has(it.url)) {
        target.mentions = [
          ...(target.mentions || [{ sourceName: target.sourceName, rank: target.rank || 1, title: target.zhTitle || target.title, url: target.url, heatText: target.heatText || '' }]),
          { sourceName: it.sourceName, rank: it.rank || 1, title: it.zhTitle || it.title, url: it.url, heatText: it.heatText || '' },
        ]
        if (target.channel === 'wave') {
          target.crossCount = Math.max(target.crossCount || 1, new Set(target.mentions.map(m => m.sourceName)).size)
        }
      }
    } else {
      out.push({ ...it })
      feats.push(f)
      vFeats.push(vf)
    }
  }
  return out
}

// ============================================================
// 导演兴趣反馈画像引擎（很感兴趣 👍 / 感兴趣 ✓ / 不感兴趣 ✕ -> 动态调优领域与特点）
// ============================================================

const VOTE_WEIGHTS = Object.freeze({ love: 2.4, like: 1.0, dislike: -1.8 })
const CHANNEL_LABELS = Object.freeze({ wave: '可借势热浪', video: '视觉爆款', wonder: '奇观与原件' })

export function detectItemTraits(item = {}) {
  const text = `${item.angle || ''} ${item.insight || ''} ${item.videoTitle || ''} ${item.zhTitle || item.title || ''} ${item.tag || ''}`
  const found = []
  for (const rule of ANGLE_TRAIT_RULES) {
    if (rule.re.test(text)) found.push(rule.label)
  }
  if (item.channel === 'wave' && (item.crossCount || 1) >= 2) found.push('多平台共振热浪')
  return [...new Set(found)]
}

export function normalizePreferencesPayload(raw = {}) {
  const votes = {}
  const srcVotes = raw && typeof raw.votes === 'object' && raw.votes ? raw.votes : {}
  for (const [k, v] of Object.entries(srcVotes)) {
    if (!k || !v || typeof v !== 'object') continue
    const level = ['love', 'like', 'dislike', 'none'].includes(v.level) ? v.level : 'none'
    votes[k] = {
      cacheKey: k,
      level,
      ratedAt: Number(v.ratedAt) || 0,
      zhTitle: cleanText(v.zhTitle || '').slice(0, 48),
      videoTitle: cleanText(v.videoTitle || '').slice(0, 32),
      domain: DOMAINS.includes(v.domain) ? v.domain : (cleanText(v.domain || '').slice(0, 16) || ''),
      channel: ['wave', 'video', 'wonder'].includes(v.channel) ? v.channel : '',
      sourceId: cleanText(v.sourceId || '').slice(0, 24),
      sourceName: cleanText(v.sourceName || '').slice(0, 24),
      emotion: cleanText(v.emotion || '').slice(0, 10),
      traits: Array.isArray(v.traits) ? v.traits.map(x => cleanText(x)).filter(Boolean).slice(0, 5) : [],
      insight: cleanText(v.insight || '').slice(0, 100),
      angle: cleanText(v.angle || '').slice(0, 110),
      image: normalizeImageUrl(v.image || ''),
      url: cleanText(v.url || '').slice(0, 300),
      note: cleanText(v.note || '').slice(0, 240),
    }
  }
  return {
    schemaVersion: 1,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    customNote: cleanText(raw?.customNote || '').slice(0, 220),
    customNoteUpdatedAt: Number(raw?.customNoteUpdatedAt) || 0,
    votes,
  }
}

export function mergePreferencesPayloads(a, b) {
  const pa = normalizePreferencesPayload(a)
  const pb = normalizePreferencesPayload(b)
  const mergedVotes = { ...pa.votes }
  for (const [k, vb] of Object.entries(pb.votes)) {
    const va = mergedVotes[k]
    if (!va || (vb.ratedAt || 0) >= (va.ratedAt || 0)) {
      mergedVotes[k] = {
        ...vb,
        note: vb.note || va?.note || '',
      }
    }
  }
  const useBNote = (pb.customNoteUpdatedAt || 0) > (pa.customNoteUpdatedAt || 0)
  const latestMs = Math.max(Date.parse(pa.updatedAt) || 0, Date.parse(pb.updatedAt) || 0, Date.now())
  return {
    schemaVersion: 1,
    updatedAt: new Date(latestMs).toISOString(),
    customNote: useBNote ? pb.customNote : (pa.customNote || pb.customNote),
    customNoteUpdatedAt: Math.max(pa.customNoteUpdatedAt || 0, pb.customNoteUpdatedAt || 0),
    votes: mergedVotes,
  }
}

export function buildPreferenceProfile(rawPrefs = {}, nowMs = Date.now()) {
  const prefs = normalizePreferencesPayload(rawPrefs)
  const activeEntries = Object.values(prefs.votes)
    .filter(v => v.level === 'love' || v.level === 'like' || v.level === 'dislike')
    .sort((a, b) => (b.ratedAt || 0) - (a.ratedAt || 0))

  const domainWeights = {}
  const channelWeights = {}
  const emotionWeights = {}
  const traitWeights = {}
  const sourceWeights = {}
  const sourceNames = {}
  const dislikedKeys = new Set()
  const likedKeys = new Set()
  const lovedKeys = new Set()

  let loveCount = 0
  let likeCount = 0
  let dislikeCount = 0

  for (const v of activeEntries) {
    if (v.level === 'love') { loveCount++; lovedKeys.add(v.cacheKey) }
    else if (v.level === 'like') { likeCount++; likedKeys.add(v.cacheKey) }
    else if (v.level === 'dislike') { dislikeCount++; dislikedKeys.add(v.cacheKey) }

    const base = VOTE_WEIGHTS[v.level] || 0
    const ageDays = v.ratedAt > 0 ? Math.max(0, (nowMs - v.ratedAt) / 86400_000) : 0
    const decay = ageDays <= 14 ? 1.0 : ageDays <= 45 ? 0.72 : 0.45
    const w = base * decay

    if (v.domain) domainWeights[v.domain] = Number(((domainWeights[v.domain] || 0) + w).toFixed(2))
    if (v.channel) channelWeights[v.channel] = Number(((channelWeights[v.channel] || 0) + w).toFixed(2))
    if (v.emotion) emotionWeights[v.emotion] = Number(((emotionWeights[v.emotion] || 0) + w).toFixed(2))
    if (v.sourceId) {
      sourceWeights[v.sourceId] = Number(((sourceWeights[v.sourceId] || 0) + w).toFixed(2))
      if (v.sourceName) sourceNames[v.sourceId] = v.sourceName
    }
    const traits = v.traits?.length ? v.traits : detectItemTraits(v)
    for (const tr of traits) {
      traitWeights[tr] = Number(((traitWeights[tr] || 0) + w).toFixed(2))
    }
  }

  const boostedDomains = Object.entries(domainWeights)
    .filter(([, s]) => s >= 1.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, score]) => ({ name, score }))

  const mutedDomains = Object.entries(domainWeights)
    .filter(([, s]) => s <= -1.6)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(([name, score]) => ({ name, score }))

  const traitPool = [
    ...Object.entries(traitWeights).map(([name, score]) => ({ kind: '切口', name, score })),
    ...Object.entries(emotionWeights).map(([name, score]) => ({ kind: '调性', name: `${name}调性`, raw: name, score })),
    ...Object.entries(channelWeights).map(([id, score]) => ({ kind: '频道', name: CHANNEL_LABELS[id] || id, raw: id, score })),
    ...Object.entries(sourceWeights).map(([id, score]) => ({ kind: '信源', name: sourceNames[id] || SOURCE_META[id]?.name || id, raw: id, score })),
  ]

  const boostedTraits = traitPool
    .filter(x => x.score >= 1.4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)

  const mutedTraits = traitPool
    .filter(x => x.score <= -1.6)
    .sort((a, b) => a.score - b.score)
    .slice(0, 5)

  const loveExamples = activeEntries.filter(v => v.level === 'love' && v.zhTitle).slice(0, 8)
  const likeExamples = activeEntries.filter(v => v.level === 'like' && v.zhTitle).slice(0, 6)
  const dislikeExamples = activeEntries.filter(v => v.level === 'dislike' && v.zhTitle).slice(0, 10)

  return {
    hasSignals: activeEntries.length > 0 || Boolean(prefs.customNote),
    updatedAt: prefs.updatedAt,
    customNote: prefs.customNote,
    counts: { total: activeEntries.length, love: loveCount, like: likeCount, dislike: dislikeCount },
    domainWeights,
    channelWeights,
    emotionWeights,
    traitWeights,
    sourceWeights,
    boostedDomains,
    mutedDomains,
    boostedTraits,
    mutedTraits,
    dislikedKeys,
    likedKeys,
    lovedKeys,
    loveExamples,
    likeExamples,
    dislikeExamples,
    loveFeats: loveExamples.map(v => ({ title: v.zhTitle, feat: extractFeatures(v.zhTitle) })),
    likeFeats: likeExamples.map(v => ({ title: v.zhTitle, feat: extractFeatures(v.zhTitle) })),
    dislikeFeats: dislikeExamples.map(v => ({ title: v.zhTitle, feat: extractFeatures(v.zhTitle) })),
  }
}

export function scoreItemByPreference(item, profile) {
  if (!profile || !profile.hasSignals) return { delta: 0, reason: '', blocked: false }
  if (profile.dislikedKeys?.has(item.cacheKey)) {
    return { delta: -100, reason: '已标不感兴趣', blocked: true }
  }

  const itemFeat = extractFeatures(item.zhTitle || item.title || '')
  let delta = 0
  const reasons = []

  for (const d of profile.dislikeFeats || []) {
    if (isRelated(itemFeat, d.feat)) {
      delta -= 9.5
      reasons.push('避开相似不感兴趣话题')
      break
    }
  }

  let matchedPositiveTopic = false
  for (const l of profile.loveFeats || []) {
    if (item.cacheKey && !profile.lovedKeys.has(item.cacheKey) && isRelated(itemFeat, l.feat)) {
      delta += 6.2
      reasons.push('贴近高赞母题')
      matchedPositiveTopic = true
      break
    }
  }
  if (!matchedPositiveTopic) {
    for (const l of profile.likeFeats || []) {
      if (item.cacheKey && !profile.likedKeys.has(item.cacheKey) && isRelated(itemFeat, l.feat)) {
        delta += 3.0
        break
      }
    }
  }

  const domW = profile.domainWeights?.[item.domain] || 0
  if (Math.abs(domW) >= 0.8) {
    const domDelta = Math.tanh(domW / 4.2) * 6.5
    delta += domDelta
    if (domDelta >= 2.2) reasons.push(`偏爱${item.domain}`)
  }

  const srcW = profile.sourceWeights?.[item.sourceId] || 0
  if (Math.abs(srcW) >= 0.8) {
    const srcDelta = Math.tanh(srcW / 3.6) * 3.2
    delta += srcDelta
    if (srcDelta >= 1.6 && reasons.length < 2) reasons.push(`常看${item.sourceName || item.sourceId}`)
  }

  const chW = profile.channelWeights?.[item.channel] || 0
  if (Math.abs(chW) >= 1.0) {
    delta += Math.tanh(chW / 5.0) * 2.0
  }

  const emoW = profile.emotionWeights?.[item.emotion] || 0
  if (Math.abs(emoW) >= 0.8) {
    const emoDelta = Math.tanh(emoW / 3.5) * 2.2
    delta += emoDelta
    if (emoDelta >= 1.3 && reasons.length < 2) reasons.push(`${item.emotion}调性`)
  }

  const itemTraits = detectItemTraits(item)
  let bestTraitW = 0
  let bestTraitName = ''
  let worstTraitW = 0
  for (const tr of itemTraits) {
    const tw = profile.traitWeights?.[tr] || 0
    if (tw > bestTraitW) { bestTraitW = tw; bestTraitName = tr }
    if (tw < worstTraitW) worstTraitW = tw
  }
  if (bestTraitW >= 0.9) {
    const trDelta = Math.tanh(bestTraitW / 3.5) * 3.5
    delta += trDelta
    if (trDelta >= 1.5 && reasons.length < 2) reasons.push(bestTraitName)
  }
  if (worstTraitW <= -1.0) {
    delta += Math.tanh(worstTraitW / 3.5) * 3.0
  }

  const clamped = Math.max(-15, Math.min(15, Number(delta.toFixed(1))))
  return {
    delta: clamped,
    reason: clamped >= 3.2 ? (reasons[0] || '契合近期口味') : '',
    blocked: false,
  }
}

export function buildPreferencePromptBlock(profile) {
  if (!profile || !profile.hasSignals) return ''
  const lines = [
    '',
    '【导演个人口味画像 · 动态调整指令（基于导演过往 👍很感兴趣 / ✓感兴趣 / ✕不感兴趣 真实反馈自动生成）】',
    '请在保持全站约 20% 跨界新鲜感（避免信息茧房）的前提下，按以下口味倾向动态调整入选门槛、fitScore 打分与切口构思：',
  ]
  if (profile.customNote) {
    lines.push(`- 🎯 导演手写优先叮嘱（最高优先级）：「${profile.customNote}」`)
  }
  if (profile.boostedDomains.length) {
    lines.push(`- 📈 重点加码领域：${profile.boostedDomains.map(d => `${d.name}(+${d.score})`).join('、')} —— 对此类题材放宽入选门槛，切口对路时 fitScore 可上浮 +5~+10 分。`)
  }
  if (profile.mutedDomains.length) {
    lines.push(`- 📉 主动收缩领域：${profile.mutedDomains.map(d => `${d.name}(${d.score})`).join('、')} —— 除非是全民级罕见大爆点或极强视觉奇观，否则平庸线索果断判 keep=false 或压低 fitScore。`)
  }
  if (profile.boostedTraits.length) {
    lines.push(`- ✨ 偏爱的内容特点与呈现方式：${profile.boostedTraits.map(t => t.name).join('、')} —— 构思 videoTitle 与 angle 时优先往这些桌面武器和情绪调性上靠拢。`)
  }
  if (profile.mutedTraits.length) {
    lines.push(`- 🚫 审美疲劳/排斥特点：${profile.mutedTraits.map(t => t.name).join('、')} —— 减少此类平淡特征的入选比例。`)
  }
  if (profile.loveExamples.length) {
    const ex = profile.loveExamples.slice(0, 6).map(v => `《${v.videoTitle || v.zhTitle}》(${v.domain || '综合'}${v.emotion ? `·${v.emotion}` : ''})`).join('；')
    lines.push(`- 👍 导演点过「很感兴趣」的标杆样本：${ex} —— 遇到具备相似母题张力或反差切口的线索请重点保留并给高分！`)
  } else if (profile.likeExamples.length) {
    const ex = profile.likeExamples.slice(0, 5).map(v => `《${v.videoTitle || v.zhTitle}》(${v.domain || '综合'})`).join('；')
    lines.push(`- ✓ 导演点过「感兴趣」的方向样本：${ex}`)
  }
  if (profile.dislikeExamples.length) {
    const ex = profile.dislikeExamples.slice(0, 7).map(v => `《${v.zhTitle}》(${v.sourceName || v.domain || ''})`).join('；')
    lines.push(`- ✕ 导演点过「不感兴趣」的雷区样本：${ex} —— 凡遇同类琐碎题材、无共鸣地方小事或高度同质话题，一律判 keep=false 或 fitScore ≤ 48。`)
  }
  return lines.join('\n')
}

export function buildPreferenceSummary(profile) {
  if (!profile) {
    return { active: false, totalVotes: 0, loveCount: 0, likeCount: 0, dislikeCount: 0, customNote: '', boostedDomains: [], mutedDomains: [], boostedTraits: [], mutedTraits: [] }
  }
  return {
    active: Boolean(profile.hasSignals),
    updatedAt: profile.updatedAt || '',
    totalVotes: profile.counts.total,
    loveCount: profile.counts.love,
    likeCount: profile.counts.like,
    dislikeCount: profile.counts.dislike,
    customNote: profile.customNote || '',
    boostedDomains: profile.boostedDomains.map(d => d.name),
    mutedDomains: profile.mutedDomains.map(d => d.name),
    boostedTraits: profile.boostedTraits.map(t => t.name),
    mutedTraits: profile.mutedTraits.map(t => t.name),
  }
}

// ============================================================
// DeepSeek 增量精选层（视频号导演视角：大众借势 + 桌面引擎切口 + 大白话备选片名）
// ============================================================

function resolveLlmConfig() {
  if (process.env.RADAR_SKIP_LLM === '1') return null
  if (process.env.DEEPSEEK_API_KEY) {
    return {
      provider: 'deepseek',
      endpoint: 'https://api.deepseek.com/chat/completions',
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: process.env.RADAR_LLM_MODEL || 'deepseek-v4-pro',
      fallbackModel: 'deepseek-flash',
    }
  }
  if (process.env.OPENROUTER_API_KEY) {
    const envModel = process.env.RADAR_LLM_MODEL || ''
    return {
      provider: 'openrouter',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: process.env.OPENROUTER_API_KEY,
      model: envModel.includes('/') ? envModel : 'deepseek/deepseek-chat',
      fallbackModel: 'google/gemini-2.5-flash',
    }
  }
  return null
}

const SYSTEM_PROMPT = `你是服务于微信视频号 9:16 竖屏导演的「热点追踪与选题总编」。
导演的真实制作方式是【纯桌面端创作】（绝无外景实拍团队！），手握五大王牌视觉武器：
A. 历史舆图/3D沙盘 + 动态大折线（适合讲国民家底演变、各省/各国数据排行对比）
B. 9:16 竖屏一镜到底名录长卷 / 空间制度拆解图纸（适合完整序列盘点、权力/系统结构推演）
C. 公版古画/手稿/历史原件局部高亮 + 古今打工人活人吐槽（适合千年古人替今人嘴替、黑色幽默打脸）
D. 无缝循环防糊抽卡 / 结尾强二选一（适合强绑观众自身命格、性格、职场身份的互动博弈）
E. AI 风格化生图/生视频概念短片（适合科幻奇观、神话史诗、把抽象科学规律演成视觉奇景）

【核心选品与评分标准】
1. 坚决淘汰（keep=false）：
   - 电视剧/综艺/番剧/老纪录片分集更新、手游买量PV、明星绯闻八卦、恶性刑案与治安纠纷、时政会议通稿、股市个股、考试押题、日常普通天气提醒、欧美党派政治口水战。
   - 纯西方地方冷门掌故（如美国某州老砖房、某小城咖啡馆、纯地方物种分类等中国大众毫无认知与情绪共鸣的对象，直接 keep=false 或 fitScore ≤ 58）。
2. 对 channel="wave"（中文实时热浪 & AI 行业热点）采用【借势嫁接思维】（保留约 30%~45%，确保热浪充足！）：
   - 不要死板要求新闻本身有自然奇观！只要热搜背后的【大众情绪或国民话题】能借势嫁接成好视频，就果断保留（keep=true，fitScore 78~96）：
     * 职场/生活痛点热搜（如工时制、背锅、失眠、南北湿冷差异）→ 嫁接古人打工考勤、人体科学可视化、南北3D沙盘对比；
     * AI/科技争议与突破（如大模型限制用户、目标漂移、跑分翻车、算力暴涨）→ 嫁接科技巨头走势对比或黑色幽默审计批判；
     * 自然奇观/历史文化/全民温情热搜 → 嫁接地理高程推演、古籍原件或情感共鸣短片。
3. 对 channel="wonder" 与 channel="video"：优先高审美、世界级认知对象、一眼看穿的数学/音乐/物理对称结构、公版真迹奇书与 AI 惊艳视觉新玩法。

【写作铁律】
- 平实、鲜活、具体的人话！严禁出现「不是……而是……」「反直觉」「震撼」「硬核」「干货满满」「王炸」「颠覆传统认知」「引发热议」等套路虚词。
- "angle" 严禁写无法在桌面实现的外景实拍废话（禁用“无人机航拍”“街头采访路人”“法医现场采样”“请专家解读”）；必须写清【桌面可做的前 2 秒画面钩子 + 推荐视觉载体（如3D沙盘/大折线/原卷红圈吐槽/AI短片/抽卡）+ 观众转发或暂停评论的理由】。
- "videoTitle" 必须按微信视频号爆款逻辑拟一个【大白话直给备选片名】（≤18字，一眼看懂“看完能得到什么”或带强烈反差钩子，绝不用翻译腔新闻标题）。

【输出 JSON 格式】
返回严格 JSON：{"results": [ ... ]}，每项包含：
- "id": 原样回传整数 id
- "keep": boolean
- "zhTitle": string（准确干净的中文事实标题，≤24字；外文黑话如 Iceberg 需意译为“分级图鉴/深水区盘点”）
- "videoTitle": string（视频号大白话备选片名，≤18字）
- "insight": string（1 句具体事实说清核心看点或大众借势点，≤46字）
- "angle": string（桌面可落地的 9:16 前 2 秒钩子 + 视觉形式 + 传播按钮，≤56字）
- "domain": 9 选 1：历史与文明 | 大众情绪 | 科技与AI | 地球与自然 | 宇宙与时间 | 生命与人体 | 数学与结构 | 物质与光 | 文艺与音乐
- "emotion": 1 个纯净情绪词（仅从：惊叹 / 好奇 / 好笑 / 共鸣 / 温情 / 爽感 / 玩心 / 美感 中选）
- "fitScore": 整数 1–100（大众共鸣强、桌面视觉冲击足给 85–96；keep=false 给 0–40）
- "wikiTerm": string（仅当 hasImage=false 时，给 1 个最易在维基百科查到真实高清公版图的实体词，如「西湖」「南海海槽」「故宫」「克劳德·香农」；已有图或纯抽象词填 ""）`

async function callLlmBatch(cfg, batch, prefPromptBlock = '') {
  const payloadItems = batch.map((it, idx) => ({
    id: idx,
    channel: it.channel,
    source: it.sourceName,
    title: it.title,
    hasImage: Boolean(it.image),
    heat: it.heatText || '',
    crossPlatforms: it.crossCount || 1,
    summary: (it.summary || '').slice(0, 150),
  }))

  const systemContent = prefPromptBlock ? `${SYSTEM_PROMPT}\n${prefPromptBlock}` : SYSTEM_PROMPT

  const body = model => JSON.stringify({
    model,
    temperature: 0.3,
    response_format: { type: 'json_object' },
    ...(cfg.provider === 'deepseek' ? { thinking: { type: 'disabled' } } : {}),
    messages: [
      { role: 'system', content: systemContent },
      { role: 'user', content: `请审核并提炼以下 ${payloadItems.length} 条选题线索，仅输出严格 JSON：\n${JSON.stringify(payloadItems)}` },
    ],
  })

  const models = [cfg.model, cfg.fallbackModel].filter(Boolean)
  let lastErr
  for (const model of models) {
    try {
      const res = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
        body: body(model),
        signal: AbortSignal.timeout(70_000),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status} (${model}): ${(await res.text().catch(() => '')).slice(0, 120)}`)
      const j = await res.json()
      const content = j.choices?.[0]?.message?.content || '{}'
      const parsed = JSON.parse(content.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim())
      return { modelUsed: j.model || model, usage: j.usage || {}, results: Array.isArray(parsed.results) ? parsed.results : [] }
    } catch (err) { lastErr = err }
  }
  throw lastErr
}

export async function curateCandidates(candidates, prevCache = {}, nowMs = Date.now(), preferenceProfile = null, { forceRecurate = false } = {}) {
  const skipLlm = process.env.RADAR_SKIP_LLM === '1'
  const nextCache = {}
  if (!forceRecurate) {
    for (const [k, v] of Object.entries(prevCache || {})) {
      // 测试离线模式兼容旧缓存结构；正式联网同步要求匹配最新 PROMPT_VERSION 以升级切口与片名质量
      const verOk = skipLlm || v.pv === PROMPT_VERSION
      if (v && verOk && Number.isFinite(v.ts) && nowMs - v.ts < CACHE_TTL_MS) {
        nextCache[k] = {
          ...v,
          resolvedImage: optimizeImageUrl(v.resolvedImage || ''),
        }
      }
    }
  }

  const uncached = candidates.filter(c => !nextCache[c.cacheKey])
  const llmCfg = resolveLlmConfig()
  const prefPromptBlock = buildPreferencePromptBlock(preferenceProfile)
  const llmStats = {
    enabled: Boolean(llmCfg),
    provider: llmCfg?.provider || 'none',
    model: llmCfg?.model || 'fallback-rules',
    cachedHits: candidates.length - uncached.length,
    newlyProcessed: 0,
    promptTokens: 0,
    completionTokens: 0,
    personalizedPrompt: Boolean(prefPromptBlock),
    error: null,
  }

  if (llmCfg && uncached.length > 0) {
    const BATCH_SIZE = 26
    const batches = []
    for (let i = 0; i < uncached.length; i += BATCH_SIZE) batches.push(uncached.slice(i, i + BATCH_SIZE))
    const settled = await Promise.allSettled(batches.map(b => callLlmBatch(llmCfg, b, prefPromptBlock)))
    settled.forEach((res, bIdx) => {
      const batch = batches[bIdx]
      if (res.status !== 'fulfilled') { llmStats.error = res.reason?.message || 'LLM 批次调用失败'; return }
      const { modelUsed, usage, results } = res.value
      llmStats.model = modelUsed
      llmStats.promptTokens += Number(usage.prompt_tokens || 0)
      llmStats.completionTokens += Number(usage.completion_tokens || 0)
      const byId = new Map(results.map(r => [Number(r.id), r]))
      batch.forEach((item, idx) => {
        const r = byId.get(idx)
        if (!r) return
        const domain = DOMAINS.includes(r.domain) ? r.domain : '历史与文明'
        const zhTitle = sanitizeCuratedText(r.zhTitle || item.title).slice(0, 36)
        const videoTitle = sanitizeCuratedText(r.videoTitle || '').slice(0, 26)
        nextCache[item.cacheKey] = {
          pv: PROMPT_VERSION,
          ts: nowMs,
          keep: Boolean(r.keep),
          zhTitle,
          videoTitle: videoTitle && videoTitle !== zhTitle ? videoTitle : '',
          insight: sanitizeCuratedText(r.insight || '').slice(0, 88),
          angle: sanitizeCuratedText(r.angle || '').slice(0, 100),
          domain,
          emotion: sanitizeCuratedText(r.emotion || '好奇', true),
          fitScore: Math.max(0, Math.min(100, Math.round(Number(r.fitScore) || 60))),
          wikiTerm: cleanText(r.wikiTerm || '').slice(0, 24),
          resolvedImage: optimizeImageUrl(item.image || ''),
        }
        llmStats.newlyProcessed++
      })
    })
  }

  // 补写最新鲜的优化后源图
  for (const item of candidates) {
    const cur = nextCache[item.cacheKey]
    const opt = optimizeImageUrl(item.image || '')
    if (cur && opt && opt !== cur.resolvedImage) {
      cur.resolvedImage = opt
    }
  }

  // 为通过筛选但暂时缺图的条目并发补抓真实轻量高清配图（og:image -> 维基百科 960px 缩略图）
  const needImg = candidates.filter(it => {
    const c = nextCache[it.cacheKey]
    return c && c.keep && !it.image && !c.resolvedImage
  })
  if (needImg.length > 0 && !skipLlm) {
    await Promise.allSettled(
      needImg.slice(0, 32).map(async it => {
        const c = nextCache[it.cacheKey]
        let img = ''
        if (it.channel !== 'wave' || it.sourceId === 'aihot') img = await fetchOgImage(it.url)
        if (!img && c.wikiTerm) img = await fetchWikiImage(c.wikiTerm)
        if (!img && it.sourceId === 'zhwiki_hot') img = await fetchWikiImage(it.title)
        if (img) c.resolvedImage = optimizeImageUrl(img)
      })
    )
  }

  const enriched = candidates.map(item => {
    const cur = nextCache[item.cacheKey]
    if (cur) {
      return {
        ...item,
        keep: cur.keep,
        zhTitle: sanitizeCuratedText(cur.zhTitle || item.title),
        videoTitle: sanitizeCuratedText(cur.videoTitle || ''),
        origTitle: item.lang === 'en' ? item.title : '',
        insight: sanitizeCuratedText(cur.insight),
        angle: sanitizeCuratedText(cur.angle),
        domain: cur.domain,
        emotion: sanitizeCuratedText(cur.emotion, true),
        fitScore: cur.fitScore,
        image: optimizeImageUrl(item.image || cur.resolvedImage || ''),
        curatedByLlm: true,
      }
    }
    const fallbackKeep = item.channel !== 'wave' || item.sourceId === 'aihot' || (item.crossCount >= 2 && !isHardNoise(item.title, item.summary))
    return {
      ...item,
      keep: fallbackKeep,
      zhTitle: item.title,
      videoTitle: '',
      origTitle: '',
      insight: item.summary ? item.summary.slice(0, 60) : '',
      angle: '',
      domain: item.sourceId === 'quanta' || item.sourceId === 'nasa_apod' ? '宇宙与时间' : item.sourceId === 'owid' || item.sourceId === 'flowingdata' ? '数学与结构' : item.sourceId === 'goodcase' || item.sourceId === 'aihot' ? '科技与AI' : '历史与文明',
      emotion: '好奇',
      fitScore: Math.round(item.heatScore || 65),
      curatedByLlm: false,
    }
  })

  return { enriched, nextCache, llmStats }
}

export function applyHistory(items, prevHistory, nowIso) {
  const rawSnapshots = Array.isArray(prevHistory?.snapshots) ? prevHistory.snapshots : []
  const nowMs = Date.parse(nowIso)
  const lastRaw = rawSnapshots.at(-1) || null
  const lastRawMs = lastRaw ? Date.parse(lastRaw.ts) : 0
  const replaceLast = Boolean(lastRaw && Number.isFinite(lastRawMs) && nowMs - lastRawMs < 20 * 60_000)
  const prevSnapshots = replaceLast ? rawSnapshots.slice(0, -1) : rawSnapshots
  const isBootstrap = prevSnapshots.length === 0
  const recentSnaps = prevSnapshots.slice(-15)
  const lastSnap = prevSnapshots.at(-1) || null

  const withTrend = items.map(it => {
    const k = it.cacheKey
    let firstSeenMs = nowMs
    let seenCount = 0
    let prevScore = null
    let peakScore = it.displayScore
    for (const snap of prevSnapshots) {
      const entry = snap.items?.[k]
      if (entry) {
        seenCount++
        const sm = Date.parse(snap.ts)
        if (Number.isFinite(sm) && sm < firstSeenMs) firstSeenMs = sm
        if (entry.s > peakScore) peakScore = entry.s
      }
    }
    if (lastSnap?.items?.[k]) prevScore = lastSnap.items[k].s
    const sparkline = recentSnaps.map(snap => Number((snap.items?.[k]?.s || 0).toFixed(1)))
    sparkline.push(Number(it.displayScore.toFixed(1)))
    const durationHours = Math.max(0, Number(((nowMs - firstSeenMs) / 3600_000).toFixed(1)))
    const scoreDelta = prevScore == null ? null : Number((it.displayScore - prevScore).toFixed(1))
    // 18 小时内首次冒头的条目均视为「今日新上榜」，避免一天三轮云端定时同步把早间新热点提前洗成旧闻
    const isNew = !isBootstrap && (seenCount === 0 || durationHours <= 18)

    let status = 'steady'
    let statusLabel = '持续在榜'
    if (it.channel === 'wave' && (it.crossCount || 1) >= 2) { status = 'burst'; statusLabel = `${it.crossCount}端共振` }
    else if (isNew) { status = 'new'; statusLabel = '今日新上榜' }
    else if (scoreDelta != null && scoreDelta >= 4) { status = 'surge'; statusLabel = `热度+${Math.round(scoreDelta)}` }
    else if (durationHours >= 24) { status = 'persistent'; statusLabel = durationHours >= 48 ? `在榜${Math.floor(durationHours / 24)}天` : '跨天热度' }

    return {
      ...it,
      trend: { status, statusLabel, isNew, firstSeenAt: new Date(firstSeenMs).toISOString(), durationHours, seenCount: seenCount + 1, scoreDelta, peakScore: Number(peakScore.toFixed(1)), sparkline },
    }
  })

  const snapItems = {}
  for (const it of withTrend.slice(0, 140)) {
    snapItems[it.cacheKey] = { s: Number(it.displayScore.toFixed(1)), c: it.channel, d: it.domain, t: (it.zhTitle || '').slice(0, 28) }
  }

  const nextSnapshots = [...prevSnapshots, { ts: nowIso, items: snapItems }]
  return { items: withTrend, snapshots: nextSnapshots.slice(-MAX_SNAPSHOTS) }
}

function dedupeByKey(arr) {
  const seen = new Set()
  const out = []
  for (const it of arr) {
    if (!it || seen.has(it.cacheKey)) continue
    seen.add(it.cacheKey)
    out.push(it)
  }
  return out
}

function formatBeijingTime(iso) {
  const d = new Date(Date.parse(iso) + 8 * 3600_000)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

function writeAtomicJson(filePath, data) {
  mkdirSync(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp`
  writeFileSync(tmp, JSON.stringify(data) + '\n', 'utf8')
  renameSync(tmp, filePath)
}

export async function runSync({ outDir = DEFAULT_OUT_DIR, prefsPath = '', forceRecurate = false, now = new Date() } = {}) {
  const startedAt = Date.now()
  const nowIso = now.toISOString()
  const nowMs = now.getTime()
  const historyPath = join(outDir, 'history.json')
  const latestPath = join(outDir, 'latest.json')
  const resolvedPrefsPath = prefsPath ? resolve(prefsPath) : join(outDir, 'preferences.json')

  let rawPrefs = null
  if (existsSync(resolvedPrefsPath)) {
    try { rawPrefs = JSON.parse(readFileSync(resolvedPrefsPath, 'utf8')) } catch { /* ignore invalid prefs */ }
  }
  const preferenceProfile = buildPreferenceProfile(rawPrefs || {}, nowMs)

  let prevHistory = { schemaVersion: 3, snapshots: [], curatedCache: {} }
  if (existsSync(historyPath)) {
    try {
      const parsed = JSON.parse(readFileSync(historyPath, 'utf8'))
      if (parsed?.schemaVersion === 3) prevHistory = parsed
    } catch { /* fresh cache */ }
  }

  let prevLatest = null
  if (existsSync(latestPath)) {
    try { prevLatest = JSON.parse(readFileSync(latestPath, 'utf8')) } catch { /* ignore */ }
  }

  const sourceIds = Object.keys(FETCHERS)
  const results = await Promise.allSettled(
    sourceIds.map(async id => {
      const t0 = Date.now()
      const items = await FETCHERS[id]()
      return { id, items, ms: Date.now() - t0 }
    })
  )

  const sourceStatus = []
  const waveRaw = []
  const wonderRaw = []
  const videoRaw = []

  results.forEach((res, idx) => {
    const id = sourceIds[idx]
    const meta = SOURCE_META[id]
    if (res.status === 'fulfilled' && res.value.items.length > 0) {
      const { items, ms } = res.value
      sourceStatus.push({ id, name: meta.name, channel: meta.channel, ok: true, count: items.length, ms })
      if (meta.channel === 'wave') waveRaw.push(...items)
      else if (meta.channel === 'wonder') wonderRaw.push(...items)
      else videoRaw.push(...items)
    } else {
      const reason = res.status === 'rejected' ? (res.reason?.message || 'error') : 'empty'
      sourceStatus.push({ id, name: meta.name, channel: meta.channel, ok: false, count: 0, error: reason.slice(0, 80) })
    }
  })

  const okCount = sourceStatus.filter(s => s.ok).length
  if (okCount < MIN_SOURCES_REQUIRED) {
    throw new Error(`可用数据源过少（${okCount}/${sourceIds.length}），保留原有数据`)
  }

  // Pre-LLM 候选池偏好预排：剔除已点「不感兴趣 ✕」条目，优先让偏爱信源与贴近高赞母题的线索进入 DeepSeek 精选名额
  const preRankCandidates = (arr, limit) => {
    if (!preferenceProfile.hasSignals) return arr.slice(0, limit)
    return arr
      .filter(it => !preferenceProfile.dislikedKeys.has(it.cacheKey))
      .map((it, idx) => {
        const srcW = preferenceProfile.sourceWeights[it.sourceId] || 0
        const srcBonus = Math.tanh(srcW / 3.5) * 8
        const feat = extractFeatures(it.title || '')
        let topicBonus = 0
        if (preferenceProfile.dislikeFeats.some(d => isRelated(feat, d.feat))) topicBonus -= 14
        else if (preferenceProfile.loveFeats.some(l => isRelated(feat, l.feat))) topicBonus += 9
        return { it, pri: (100 - idx * 1.15) + srcBonus + topicBonus }
      })
      .sort((a, b) => b.pri - a.pri)
      .slice(0, limit)
      .map(x => x.it)
  }

  const waveCandidates = preRankCandidates(clusterWaves(waveRaw), 46)
  const wonderCandidates = preRankCandidates(dedupeByKey(wonderRaw.filter(it => !isHardNoise(it.title, it.summary))), 62)
  const videoCandidates = preRankCandidates(dedupeByKey(videoRaw.filter(it => !isHardNoise(it.title, it.summary))), 48)
  const allCandidates = dedupeByKey([...waveCandidates, ...videoCandidates, ...wonderCandidates])

  const { enriched, nextCache, llmStats } = await curateCandidates(
    allCandidates,
    prevHistory.curatedCache,
    nowMs,
    preferenceProfile,
    { forceRecurate },
  )

  const scored = dedupeCuratedItems(
    enriched
      .filter(it => it.keep && !isHardNoise(it.zhTitle || it.title, it.insight))
      .map(it => {
        const crossBoost = it.channel === 'wave' ? Math.min(9, ((it.crossCount || 1) - 1) * 4) + 2 : 0
        const zhBoost = it.lang === 'zh' ? 1.5 : 0
        const imgBoost = it.image ? 2.5 : 0
        const baseScore = Math.min(99, Number((it.fitScore + crossBoost + zhBoost + imgBoost).toFixed(1)))
        const pref = scoreItemByPreference(it, preferenceProfile)
        if (pref.blocked) return null
        const displayScore = Math.max(1, Math.min(99, Number((baseScore + pref.delta).toFixed(1))))
        // 被强力降权后低于及格线（< 56）的平庸条目自动让位给更契合导演口味的内容
        if (preferenceProfile.hasSignals && pref.delta <= -4.5 && displayScore < 56) return null
        return {
          ...it,
          baseScore,
          displayScore,
          ...(pref.delta !== 0 ? { prefDelta: pref.delta } : {}),
          ...(pref.reason ? { prefReason: pref.reason } : {}),
          traits: detectItemTraits(it),
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.displayScore - a.displayScore)
  )

  // 云端海外机房防清零兜底：若中文热榜被机房风控导致本轮精选热浪 < 3 条，自动续接最近 48 小时内上一轮有效热浪
  let mergedItems = scored
  const currentWaveCount = scored.filter(x => x.channel === 'wave').length
  if (currentWaveCount < 3 && Array.isArray(prevLatest?.waves) && prevLatest.waves.length > 0) {
    const prevAgeMs = nowMs - (Date.parse(prevLatest.updatedAt) || 0)
    if (prevAgeMs < 48 * 3600_000) {
      const carryWaves = prevLatest.waves
        .filter(w => !preferenceProfile.dislikedKeys.has(w.cacheKey) && !scored.some(s => s.cacheKey === w.cacheKey))
        .slice(0, 8)
        .map(w => ({ ...w, image: optimizeImageUrl(w.image || '') }))
      mergedItems = dedupeCuratedItems([...scored, ...carryWaves]).sort((a, b) => b.displayScore - a.displayScore)
    }
  }

  const { items: trackedItems, snapshots } = applyHistory(mergedItems, prevHistory, nowIso)

  // 根据频道偏好动态微调各频道入选席位（保留至少 75% 基础底盘防偏科，最多倾斜 ±6 席）
  const chTilt = ch => Math.round(Math.tanh((preferenceProfile.channelWeights[ch] || 0) / 4.5) * 6)
  const wavesLimit = Math.max(18, Math.min(32, 24 + chTilt('wave')))
  const videosLimit = Math.max(24, Math.min(42, 34 + chTilt('video')))
  const wondersLimit = Math.max(28, Math.min(48, 42 + chTilt('wonder')))

  const waves = trackedItems.filter(x => x.channel === 'wave').slice(0, wavesLimit)
  const videos = trackedItems.filter(x => x.channel === 'video').slice(0, videosLimit)
  const wonders = trackedItems.filter(x => x.channel === 'wonder').slice(0, wondersLimit)
  const finalItems = dedupeByKey([...waves, ...videos, ...wonders]).sort((a, b) => b.displayScore - a.displayScore)

  // 首屏电影感三联头图：三大频道（今日热浪借势 + 视觉爆款 + 全球奇观原件）各占一席，新上榜高分带图优先
  const hero = []
  const usedHero = new Set()
  const usedHeroSrc = new Set()
  const sortHeroPool = arr => [...arr].sort((a, b) => ((b.trend?.isNew ? 3 : 0) + b.displayScore) - ((a.trend?.isNew ? 3 : 0) + a.displayScore))
  const pickHero = arr => {
    for (const it of sortHeroPool(arr)) {
      if (!it.image || usedHero.has(it.cacheKey) || usedHeroSrc.has(it.sourceId)) continue
      hero.push(it)
      usedHero.add(it.cacheKey)
      usedHeroSrc.add(it.sourceId)
      return true
    }
    return false
  }
  pickHero(waves)
  pickHero(wonders.filter(w => ['nasa_apod', 'pdr', 'wiki_featured', 'colossal', 'quanta', 'owid'].includes(w.sourceId)))
  pickHero(videos)
  while (hero.length < 3) {
    if (!pickHero(finalItems)) break
  }
  // 让三联中综合分数最高的一张坐镇左侧最大主视觉位
  hero.sort((a, b) => b.displayScore - a.displayScore)

  const calendar = buildCalendarRadar(nowMs)
  const withImgCount = finalItems.filter(x => x.image).length
  const newCount = finalItems.filter(x => x.trend?.isNew).length
  const elapsedMs = Date.now() - startedAt

  const latestPayload = {
    schemaVersion: 3,
    promptVersion: PROMPT_VERSION,
    updatedAt: nowIso,
    updatedAtBJ: formatBeijingTime(nowIso),
    runner: process.env.GITHUB_ACTIONS ? 'github-actions' : 'local',
    stats: {
      sourcesOk: okCount,
      sourcesTotal: sourceIds.length,
      rawScanned: waveRaw.length + wonderRaw.length + videoRaw.length,
      candidatesEvaluated: allCandidates.length,
      curatedCount: finalItems.length,
      newCount,
      withImageCount: withImgCount,
      imageCoverage: finalItems.length ? Math.round((withImgCount / finalItems.length) * 100) : 0,
      wavesCount: waves.length,
      videosCount: videos.length,
      wondersCount: wonders.length,
      calendarCount: calendar.length,
      snapshotsStored: snapshots.length,
      elapsedMs,
    },
    llm: llmStats,
    preferenceSummary: buildPreferenceSummary(preferenceProfile),
    domains: DOMAINS,
    channels: CHANNELS,
    sourceStatus,
    calendar,
    hero,
    items: finalItems,
    waves,
    videos,
    wonders,
  }

  const nextHistory = { schemaVersion: 3, updatedAt: nowIso, snapshots, curatedCache: nextCache }
  writeAtomicJson(latestPath, latestPayload)
  writeAtomicJson(historyPath, nextHistory)
  return { latestPayload, history: nextHistory }
}

function parseArgs(argv) {
  const opts = { outDir: DEFAULT_OUT_DIR, prefsPath: '', forceRecurate: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out-dir' && argv[i + 1]) { opts.outDir = resolve(argv[i + 1]); i++ }
    else if (argv[i] === '--prefs' && argv[i + 1]) { opts.prefsPath = resolve(argv[i + 1]); i++ }
    else if (argv[i] === '--recurate') { opts.forceRecurate = true }
  }
  return opts
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(resolve(process.argv[1]))) {
  const opts = parseArgs(process.argv.slice(2))
  runSync(opts)
    .then(({ latestPayload }) => {
      const s = latestPayload.stats
      const l = latestPayload.llm
      const estCny = ((l.promptTokens * 2 + l.completionTokens * 3) / 1_000_000).toFixed(4)
      console.log(`✅ 选题画廊同步完成（${latestPayload.updatedAtBJ}，耗时 ${(s.elapsedMs / 1000).toFixed(1)}s）`)
      console.log(`   数据源：${s.sourcesOk}/${s.sourcesTotal} 在线 | 精选 ${s.curatedCount} 条（热浪 ${s.wavesCount} · 视频 ${s.videosCount} · 奇观 ${s.wondersCount} · 新上榜 ${s.newCount}）`)
      console.log(`   高清配图率：${s.imageCoverage}%（${s.withImageCount}/${s.curatedCount}） | 模型：${l.model} | 缓存 ${l.cachedHits} · 新精选 ${l.newlyProcessed}（约 ¥${estCny}）`)
      const ps = latestPayload.preferenceSummary
      if (ps?.active) {
        console.log(`   🎯 口味调优已生效：累计 ${ps.totalVotes} 条反馈（👍${ps.loveCount} · ✓${ps.likeCount} · ✕${ps.dislikeCount}）${ps.boostedDomains.length ? ` | 加码领域：${ps.boostedDomains.join('、')}` : ''}${ps.boostedTraits.length ? ` | 偏爱特点：${ps.boostedTraits.slice(0, 3).join('、')}` : ''}`)
      }
      const failed = latestPayload.sourceStatus.filter(x => !x.ok)
      if (failed.length) console.warn(`   ⚠️ 未返回源：${failed.map(f => `${f.name}(${f.error})`).join('、')}`)
      console.log('\n   🎬 今日封面三联头图：')
      latestPayload.hero.forEach((h, i) => console.log(`   ${i + 1}. [${h.channel}|${h.sourceName}] ${h.zhTitle}（备选片名：${h.videoTitle || '同上'}）`))
    })
    .catch(err => {
      console.error(`❌ 选题画廊同步失败：${err.message}`)
      process.exitCode = 1
    })
}
