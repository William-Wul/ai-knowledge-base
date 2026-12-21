import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import {
  applyHistory,
  buildCalendarRadar,
  buildPreferenceProfile,
  buildPreferencePromptBlock,
  clusterWaves,
  curateCandidates,
  dedupeCuratedItems,
  detectItemTraits,
  extractFeatures,
  extractYouTubeId,
  isHardNoise,
  isRelated,
  mergePreferencesPayloads,
  optimizeImageUrl,
  parseFeedXml,
  sanitizeCuratedText,
  scoreItemByPreference,
  toSimplified,
} from '../scripts/sync-radar.mjs'

test('噪音预过滤拦下刑案、考试、通稿、手游买量PV及剧集连载分集，保留奇观与大众话题', () => {
  assert.equal(toSimplified('復仇者聯盟：末日崛起'), '复仇者联盟：末日崛起')
  assert.equal(isHardNoise('警方通报某商场坠亡事件'), true)
  assert.equal(isHardNoise('2027考研英语一难度飙升'), true)
  assert.equal(isHardNoise('守护解放西·传承季 第5集'), true)
  assert.equal(isHardNoise('【独家】《凡人修仙传》第29集【总第205集】'), true)
  assert.equal(isHardNoise('《绝区零》耀嘉音角色EP | 十万次心跳'), true)
  assert.equal(isHardNoise('西湖初雪美成古风壁纸'), false)
  assert.equal(isHardNoise('18世纪冰岛埃达神话手绘插图'), false)
})

test('图片优化器收敛维基超清巨图、消除 YouTube 黑边并支持 Shorts ID 提取，文案清洗违禁套路词', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=TH9gLyvOmlA'), 'TH9gLyvOmlA')
  assert.equal(extractYouTubeId('https://www.youtube.com/shorts/_ak28Nr7JAU'), '_ak28Nr7JAU')
  assert.equal(extractYouTubeId('https://youtu.be/abc_123'), 'abc_123')

  assert.equal(
    optimizeImageUrl('https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/West_Lake.jpg/3840px-West_Lake.jpg'),
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/West_Lake.jpg/960px-West_Lake.jpg',
  )
  assert.equal(
    optimizeImageUrl('https://i4.ytimg.com/vi/_ak28Nr7JAU/hqdefault.jpg'),
    'https://i4.ytimg.com/vi/_ak28Nr7JAU/maxresdefault.jpg',
  )
  assert.equal(
    optimizeImageUrl('https://www.nasa.gov/wp-content/uploads/2026/12/iss075e0311075orig.jpg'),
    'https://www.nasa.gov/wp-content/uploads/2026/12/iss075e0311075orig.jpg?w=960',
  )
  assert.equal(sanitizeCuratedText('震撼', true), '惊叹')
  assert.ok(!sanitizeCuratedText('罕见影像颠覆传统认知，反直觉且干货满满').includes('反直觉'))
})

test('热浪聚簇与跨源精选去重：防续集误并，准确合并同题双卡并保留多出处', () => {
  assert.equal(isRelated(extractFeatures('复仇者联盟5'), extractFeatures('复仇者联盟4：终局之战')), false)
  assert.equal(isRelated(extractFeatures('2026年人民军队年终盘点'), extractFeatures('我的 2026 年度好物')), false)
  assert.equal(isRelated(extractFeatures('西湖初雪美成古风壁纸'), extractFeatures('西湖初雪太美了')), true)

  const clustered = clusterWaves([
    { sourceId: 'douyin', sourceName: '抖音热榜', rank: 1, title: '西湖初雪美成古风壁纸', url: 'https://a', heatText: '1100万', summary: '' },
    { sourceId: 'weibo', sourceName: '微博热搜', rank: 2, title: '西湖初雪美成水墨画', url: 'https://b', heatText: '300万', summary: '' },
    { sourceId: 'weibo', sourceName: '微博热搜', rank: 1, title: '警方通报某地刑拘三人', url: 'https://c', heatText: '500万', summary: '' },
  ])
  assert.equal(clustered.length, 1)
  assert.equal(clustered[0].crossCount, 2)

  const deduped = dedupeCuratedItems([
    { cacheKey: 'fd::1', sourceName: 'FlowingData', zhTitle: '美国人口几乎零增长', url: 'https://fd/1', displayScore: 82, image: '' },
    { cacheKey: 'fd::2', sourceName: 'OWID', zhTitle: '美国人口增长停滞接近零', url: 'https://owid/2', displayScore: 79, image: 'https://owid/img.png' },
  ])
  assert.equal(deduped.length, 1)
  assert.equal(deduped[0].image, 'https://owid/img.png')
  assert.equal(deduped[0].mentions.length, 2)
})

test('RSS/Atom 解析优先取真图缩略图，不把 YouTube /v/ 视频链接当图片', () => {
  const xml = `
    <feed xmlns:media="http://search.yahoo.com/mrss/">
      <entry>
        <title>Why Does Nature Rhyme?</title>
        <link rel="alternate" href="https://www.youtube.com/watch?v=abc123"/>
        <author><name>Kurzgesagt</name></author>
        <media:content url="https://www.youtube.com/v/abc123?version=3" type="application/x-shockwave-flash"/>
        <media:thumbnail url="https://i.ytimg.com/vi/abc123/hqdefault.jpg"/>
        <media:statistics views="1234567"/>
      </entry>
    </feed>
  `
  const entries = parseFeedXml(xml)
  assert.equal(entries.length, 1)
  assert.equal(entries[0].image, 'https://i.ytimg.com/vi/abc123/hqdefault.jpg')
  assert.equal(entries[0].views, 1234567)
})

test('日历借势雷达准确计算倒计时、黄金开拍窗口与可复用母体建议', () => {
  const nowMs = Date.parse('2026-12-21T12:00:00+08:00')
  const cal = buildCalendarRadar(nowMs)
  const dongzhi = cal.find(x => x.date === '2026-12-22')
  const chunjie = cal.find(x => x.date === '2027-02-06')
  assert.ok(dongzhi && chunjie)
  assert.equal(dongzhi.daysLeft, 1)
  assert.equal(dongzhi.stage, 'imminent')
  assert.ok(dongzhi.asset.includes('九九消寒图'))
  assert.equal(chunjie.daysLeft, 47)

  const janMs = Date.parse('2027-01-10T12:00:00+08:00')
  assert.equal(buildCalendarRadar(janMs).find(x => x.date === '2027-02-06').stage, 'golden')
})

test('增量精选缓存复用已点评条目并追踪跨轮历史趋势', async () => {
  const prevSkip = process.env.RADAR_SKIP_LLM
  process.env.RADAR_SKIP_LLM = '1'
  try {
    const nowMs = Date.parse('2026-12-21T12:00:00Z')
    const cache = {
      'https://www.youtube.com/watch?v=x1': {
        pv: 4,
        ts: nowMs - 3600_000,
        keep: true,
        zhTitle: '人能否拥有两颗心脏？',
        videoTitle: '如果人长了两颗心脏会发生什么',
        insight: '解剖学推演双心脏带来的利弊',
        angle: '前2秒胸腔双心同步搏动示意图，对比单双循环血压曲线',
        domain: '生命与人体',
        emotion: '好奇',
        fitScore: 88,
        resolvedImage: 'https://i.ytimg.com/vi/x1/maxresdefault.jpg',
      },
    }
    const { enriched, llmStats } = await curateCandidates([
      { cacheKey: 'https://www.youtube.com/watch?v=x1', channel: 'video', sourceId: 'yt_visual', sourceName: '海外视觉科普', lang: 'en', title: 'Could You Have Two Hearts?', url: 'https://www.youtube.com/watch?v=x1', image: '' },
    ], cache, nowMs)

    assert.equal(llmStats.cachedHits, 1)
    assert.equal(enriched[0].videoTitle, '如果人长了两颗心脏会发生什么')
    assert.equal(enriched[0].image, 'https://i.ytimg.com/vi/x1/maxresdefault.jpg')

    const t0 = applyHistory([{ ...enriched[0], displayScore: 88 }], { snapshots: [] }, '2026-12-19T00:00:00Z')
    const t1 = applyHistory([
      { ...enriched[0], displayScore: 88 },
      { cacheKey: 'new::1', channel: 'wonder', domain: '历史与文明', zhTitle: '新发现文物', displayScore: 85 },
    ], { snapshots: t0.snapshots }, '2026-12-21T02:00:00Z')
    assert.equal(t1.items[0].trend.status, 'persistent')
    assert.equal(t1.items[1].trend.status, 'new')
  } finally {
    if (prevSkip === undefined) delete process.env.RADAR_SKIP_LLM
    else process.env.RADAR_SKIP_LLM = prevSkip
  }
})

test('导演三档兴趣反馈画像准确归纳偏爱领域与内容特点，动态生成 AI 调优提示词并倾斜打分', () => {
  const nowMs = Date.parse('2026-12-21T14:00:00Z')
  const merged = mergePreferencesPayloads(
    {
      customNote: '旧叮嘱',
      customNoteUpdatedAt: 100,
      votes: {
        'k::ai1': { cacheKey: 'k::ai1', level: 'love', ratedAt: nowMs - 1000, zhTitle: 'OpenAI 内部 AI 摸鱼办婚礼', domain: '科技与AI', channel: 'wave', sourceId: 'zhihu', sourceName: '知乎热榜', emotion: '好笑', angle: '原卷红圈加打工人嘴替吐槽', note: '可做短平快吐槽' },
        'k::art1': { cacheKey: 'k::art1', level: 'dislike', ratedAt: nowMs - 2000, zhTitle: '某小镇街头玻璃雕塑展', domain: '文艺与音乐', channel: 'wonder', sourceId: 'colossal', sourceName: 'Colossal 视觉艺术', emotion: '美感', angle: '静态摄影欣赏' },
      },
    },
    {
      customNote: '多推 AI 打工人共鸣与历史制度拆解，少推西方地方装置展',
      customNoteUpdatedAt: 200,
      votes: {
        'k::ai2': { cacheKey: 'k::ai2', level: 'like', ratedAt: nowMs - 500, zhTitle: '程序员用 AI 自动回周报翻车', domain: '科技与AI', channel: 'wave', sourceId: 'zhihu', sourceName: '知乎热榜', emotion: '好笑', angle: '手稿对比与职场打工人吐槽' },
        'k::art1': { cacheKey: 'k::art1', level: 'dislike', ratedAt: nowMs - 1500, zhTitle: '某小镇街头玻璃雕塑展', domain: '文艺与音乐', channel: 'wonder', sourceId: 'colossal', sourceName: 'Colossal 视觉艺术', emotion: '美感', angle: '静态摄影欣赏' },
      },
    },
  )

  assert.equal(merged.customNote, '多推 AI 打工人共鸣与历史制度拆解，少推西方地方装置展')
  assert.equal(merged.votes['k::ai1'].note, '可做短平快吐槽')
  assert.ok(detectItemTraits(merged.votes['k::ai1']).includes('原件手稿与活人吐槽'))

  const profile = buildPreferenceProfile(merged, nowMs)
  assert.equal(profile.counts.love, 1)
  assert.equal(profile.counts.like, 1)
  assert.equal(profile.counts.dislike, 1)
  assert.ok(profile.boostedDomains.some(d => d.name === '科技与AI'))
  assert.ok(profile.mutedDomains.some(d => d.name === '文艺与音乐'))
  assert.ok(profile.boostedTraits.some(t => t.name === '原件手稿与活人吐槽'))

  const promptBlock = buildPreferencePromptBlock(profile)
  assert.ok(promptBlock.includes('科技与AI'))
  assert.ok(promptBlock.includes('原件手稿与活人吐槽'))
  assert.ok(promptBlock.includes('多推 AI 打工人共鸣与历史制度拆解'))
  assert.ok(promptBlock.includes('某小镇街头玻璃雕塑展'))

  const goodMatch = scoreItemByPreference({
    cacheKey: 'k::new_ai',
    zhTitle: '大厂员工用 AI 摸鱼写年终总结',
    domain: '科技与AI',
    channel: 'wave',
    sourceId: 'zhihu',
    sourceName: '知乎热榜',
    emotion: '好笑',
    angle: '古今打工人考勤手稿对比吐槽',
  }, profile)
  assert.ok(goodMatch.delta >= 6, `契合口味条目应显著加分，实测 ${goodMatch.delta}`)
  assert.ok(goodMatch.reason.length > 0)

  const blocked = scoreItemByPreference({ cacheKey: 'k::art1', zhTitle: '某小镇街头玻璃雕塑展', domain: '文艺与音乐' }, profile)
  assert.equal(blocked.blocked, true)

  const badClone = scoreItemByPreference({
    cacheKey: 'k::art2',
    zhTitle: '某小镇街头玻璃雕塑展览开幕',
    domain: '文艺与音乐',
    channel: 'wonder',
    sourceId: 'colossal',
  }, profile)
  assert.ok(badClone.delta <= -8, `撞题不感兴趣条目应强力降权，实测 ${badClone.delta}`)
})

test('选题画廊隐蔽安全、门禁拦截未授权加载、横向四列瀑布流零重复且五大视图正常', async () => {
  const html = readFileSync('docs/public/radar/index.html', 'utf8')
  const appCode = readFileSync('docs/public/radar/app.js', 'utf8')
  const configJs = readFileSync('docs/.vitepress/config.js', 'utf8')
  const indexMd = readFileSync('docs/index.md', 'utf8')
  const latest = JSON.parse(readFileSync('docs/public/radar/data/latest.json', 'utf8'))

  assert.ok(html.includes('name="robots" content="noindex, nofollow, noarchive"'))
  assert.ok(html.includes('name="referrer" content="no-referrer"'))
  assert.ok(!html.includes('/kb-access-config.js'), '私人画廊必须与主站客户密码完全隔离')
  assert.ok(!html.includes('kb_auth_v1'), '私人画廊不得复用主站客户登录态')
  assert.ok(html.includes('PBKDF2') && html.includes('150000') && html.includes('radar_owner_token_v1'))
  const footerBlock = html.match(/<footer>[\s\S]*?<\/footer>/)?.[0] || ''
  assert.ok(!footerBlock.includes('github.com/'), '页脚不应暴露私人 GitHub Actions 链接')
  assert.ok(!configJs.includes('/radar'))
  assert.ok(!indexMd.includes('/radar'))
  assert.ok(latest.stats.imageCoverage >= 80, `配图率应 ≥ 80%，实测 ${latest.stats.imageCoverage}%`)
  assert.equal(latest.items.filter(x => x.image && /3840px-/.test(x.image)).length, 0, '不应包含 3840px 巨幅缩略图')
  assert.equal(latest.items.filter(x => x.origTitle === 'NASA Science').length, 0, '不应出现 NASA 站名假卡片')
  assert.equal(new Set(latest.items.map(x => x.cacheKey)).size, latest.items.length)

  const makeHarness = (gateLocked = false) => {
    const els = new Map()
    const winListeners = {}
    let fetchCalls = 0
    const mkEl = (id, extra = {}) => ({
      id, innerHTML: '', textContent: '', value: '', className: '', disabled: false, style: {}, dataset: {}, listeners: {},
      classList: { set: new Set(), add(c){this.set.add(c)}, remove(c){this.set.delete(c)}, toggle(c,f){ if(f===undefined){this.set.has(c)?this.set.delete(c):this.set.add(c)} else if(f){this.set.add(c)} else {this.set.delete(c)} } },
      addEventListener(ev, fn) { this.listeners[ev] = fn },
      ...extra,
    })
    for (const id of [
      'ailinkstart-gate', 'toast', 'status-time', 'cnt-wonder', 'cnt-video', 'cnt-wave', 'cnt-fav', 'cnt-prefs',
      'domain-bar', 'search-input', 'search-clear', 'main-content', 'lightbox', 'lb-shell',
      'modal-llm-info', 'modal-sources-body', 'btn-reload', 'btn-theme', 'btn-sources', 'info-modal', 'modal-close',
      'btn-prefs', 'prefs-modal', 'prefs-close', 'prefs-modal-body',
    ]) els.set(id, mkEl(id, id === 'ailinkstart-gate' ? { style: { display: gateLocked ? 'flex' : 'none' } } : {}))

    const navBtns = ['gallery', 'wave', 'video', 'wonder', 'calendar'].map(v => mkEl(`nav-${v}`, { dataset: { view: v } }))
    const document = {
      getElementById: id => els.get(id),
      querySelectorAll: sel => (sel === '.nav-btn' ? navBtns : []),
      documentElement: { dataset: { theme: 'dark' }, style: {} },
      addEventListener() {},
    }
    const window = {
      innerWidth: 1440,
      __RADAR_AUTH_READY: !gateLocked,
      scrollTo() {},
      addEventListener(ev, fn) { winListeners[ev] = fn },
    }
    runInNewContext(appCode, {
      document, window,
      localStorage: { getItem: () => null, setItem() {} },
      navigator: { clipboard: { writeText: async () => {} } },
      fetch: async () => { fetchCalls++; return { ok: true, status: 200, async json() { return latest } } },
      setTimeout, clearTimeout, Date, Number, String, Array, Object, Set, Map, Math,
    })
    return { els, navBtns, winListeners, getFetchCalls: () => fetchCalls }
  }

  // 1. 验证门禁锁定态不会提前偷跑 fetch，解锁后才拉取数据
  const locked = makeHarness(true)
  await new Promise(r => setTimeout(r, 20))
  assert.equal(locked.getFetchCalls(), 0, '门禁未解锁前不应提前拉取 latest.json')
  locked.winListeners['radar:unlocked']()
  await new Promise(r => setTimeout(r, 30))
  assert.equal(locked.getFetchCalls(), 1)

  // 2. 验证今日画廊横向四列瀑布流、卡片一键直达原文链接（无 m.baidu 窄版）、零重复与五大视图切换
  const { els, navBtns } = makeHarness(false)
  await new Promise(r => setTimeout(r, 30))
  const galleryHtml = els.get('main-content').innerHTML
  assert.ok(galleryHtml.includes('hero-spread'))
  assert.ok(galleryHtml.includes('masonry-col'))
  assert.ok(galleryHtml.includes('class="card-hit-link"'))
  assert.ok(!galleryHtml.includes('https://m.baidu.com/'), '移动端百度链接应自动转为桌面版')
  const renderedKeys = [...galleryHtml.matchAll(/class="card-hit-link"[^>]*data-read="([^"]+)"/g)].map(m => m[1])
  assert.ok(renderedKeys.length >= 10, '每张卡片均应具备一键直达原文链接')
  assert.equal(new Set(renderedKeys).size, renderedKeys.length, '画廊首屏不应出现重复展示条目')

  // 3. 验证每张卡片都提供「很感兴趣（点赞）/ 感兴趣（对勾）/ 不感兴趣（叉叉）」三档按钮，且点选后即时折叠与联动口味条
  const loveButtons = [...galleryHtml.matchAll(/data-vote="([^"]+)"\s+data-vote-level="love"/g)]
  const likeButtons = [...galleryHtml.matchAll(/data-vote="([^"]+)"\s+data-vote-level="like"/g)]
  const dislikeButtons = [...galleryHtml.matchAll(/data-vote="([^"]+)"\s+data-vote-level="dislike"/g)]
  assert.equal(loveButtons.length, renderedKeys.length, '每张卡片均应包含很感兴趣（点赞）按钮')
  assert.equal(likeButtons.length, renderedKeys.length, '每张卡片均应包含感兴趣（对勾）按钮')
  assert.equal(dislikeButtons.length, renderedKeys.length, '每张卡片均应包含不感兴趣（叉叉）按钮')

  const firstKey = renderedKeys[0]
  const secondKey = renderedKeys[1]
  const clickVote = (key, level) => {
    els.get('main-content').listeners.click({
      preventDefault() {},
      stopPropagation() {},
      target: {
        id: '',
        closest: sel => (sel === '[data-vote]' ? { dataset: { vote: key, voteLevel: level } } : null),
      },
    })
  }
  clickVote(firstKey, 'love')
  clickVote(secondKey, 'dislike')
  const afterVoteHtml = els.get('main-content').innerHTML
  assert.ok(afterVoteHtml.includes('AI 口味调优生效中'), '点选反馈后应立即激活 AI 口味调优提示条')
  assert.ok(afterVoteHtml.includes('✨ 按我口味'), '点选反馈后应出现按我口味个性化排序')
  const afterKeys = [...afterVoteHtml.matchAll(/class="card-hit-link"[^>]*data-read="([^"]+)"/g)].map(m => m[1])
  assert.ok(!afterKeys.includes(secondKey), '标记不感兴趣（叉叉）的卡片应立即从主画廊折叠隐藏')
  assert.equal(els.get('cnt-fav').textContent, '1')

  for (const [idx, expected] of [
    [1, '全网去噪可借势热浪与 AI 行业风向'],
    [2, '国内外视觉科普、B站双榜与 AI 创意案例'],
    [3, '全球奇观、公版真迹与数据视觉'],
    [4, '未来 110 天日历借势表'],
  ]) {
    navBtns[idx].listeners.click()
    assert.ok(els.get('main-content').innerHTML.includes(expected), `视图 ${idx} 应包含 ${expected}`)
  }
  assert.ok(els.get('main-content').innerHTML.includes('我的感兴趣选题库'), '日历与已选视图应展示感兴趣选题库')
})
