#!/usr/bin/env node
// 同步 AIHOT 公开 API 的 AI 日报到 docs/hot/
// 入口页 /hot/ = 当日完整内容 + 往期 6 天列表
// 用法：
//   npm run sync:hot              全量同步（覆盖现有）
//   node scripts/sync-aihot.mjs   同上

import { writeFileSync, existsSync, mkdirSync, realpathSync, readdirSync } from 'fs'
import { fetchWithRetry } from './fetch-with-retry.mjs'
import { validDate, isDailyStale } from '../docs/.vitepress/theme/dataFreshness.js'
import { join, dirname, resolve } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const HOT_DIR = join(__dirname, '..', 'docs', 'hot')

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
const API_BASE = 'https://aihot.news/api/v1'
const AIHOT_HOMEPAGE = 'https://aihot.news/'
const AUTHOR_ARTICLE = 'https://mp.weixin.qq.com/s/r6CE2U3Y0-pU05wF3_PuTQ'
const KEEP_DAYS = 7

const SECTION_EMOJI = {
  '模型发布/更新': '🤖',
  '产品发布/更新': '🚀',
  '行业动态': '🌐',
  '论文研究': '📚',
  '技巧与观点': '💡',
}

function fetchJSON(url) {
  return fetchWithRetry(url, 'json', { 'User-Agent': UA, 'Cache-Control': 'no-cache' })
}

export function selectDailies(list, previous, now = Date.now()) {
  const all = list?.schemaVersion === 1 && Array.isArray(list.items) ? list.items : []
  const dates = all.map(d => d?.date)
  if (!dates.length || !dates.every(validDate) || new Set(dates).size !== dates.length) throw new Error('日报列表为空、日期异常或重复')
  const keep = [...all].sort((a, b) => b.date.localeCompare(a.date)).slice(0, KEEP_DAYS)
  const latest = keep[0].date
  if (Date.parse(latest + 'T00:00:00+08:00') > now) throw new Error('上游日报日期位于未来')
  if (latest < previous) throw new Error(`上游日报 ${latest} 早于已保存的 ${previous}，拒绝回退`)
  if (isDailyStale(latest, now)) throw new Error(`上游日报已超过两天未更新，最新一期为 ${latest}`)
  return keep
}

// 外部数据写进 Markdown 前转义 HTML 敏感字符，
// 防止数据源被篡改时往页面里注入可执行代码（XSS）
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function clean(s) {
  return escapeHtml((s || '').replace(/\r/g, '').trim())
}

// 链接只放行 http/https，并转义会破坏 Markdown 链接语法的字符
function safeUrl(u) {
  try {
    const protocol = new URL(String(u)).protocol
    if (protocol !== 'http:' && protocol !== 'https:') return ''
    return String(u).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\s/g, '%20')
  } catch {
    return ''
  }
}

// 清理信源名：去除全角括号包裹的内部备注（保留半角括号，例如 X 用户名 (@username)）
function cleanSource(s) {
  return clean(s).replace(/（[^）]*）/g, '').trim()
}

function renderSections(sections) {
  const lines = []
  for (const section of sections || []) {
    const label = clean(section.label)
    const emoji = SECTION_EMOJI[label] || '📌'
    lines.push(`## ${emoji} ${label}`)
    lines.push('')

    const items = section.items || []
    if (!items.length) {
      lines.push('_（本日此分类无精选条目）_')
      lines.push('')
      continue
    }

    items.forEach((item, idx) => {
      const title = clean(item.title) || '（无标题）'
      const summary = clean(item.summary)
      const url = safeUrl(item.sourceUrl)
      const sourceName = cleanSource(item.sourceName)

      lines.push(`### ${idx + 1}. ${title}`)
      lines.push('')
      if (summary) {
        lines.push(summary)
        lines.push('')
      }
      const meta = []
      if (url) meta.push(`[阅读原文 →](${url})`)
      if (sourceName) meta.push(`来源：${sourceName}`)
      if (meta.length) {
        lines.push(meta.join(' · '))
        lines.push('')
      }
    })

    lines.push('---')
    lines.push('')
  }
  return lines.join('\n')
}

// 校验完整一期后再写文件，空白日报必须有来源明确提供的概述。
export function normalizeDaily(payload, expectedDate) {
  const d = payload?.report
  if (payload?.schemaVersion !== 1 || !d || d.date !== expectedDate || !Array.isArray(d.sections) || !Array.isArray(d.flashes) || !d.lead || typeof d.lead.title !== 'string' || typeof d.lead.leadParagraph !== 'string' || !d.lead.leadParagraph.trim()) throw new Error(`日报结构或日期异常：${expectedDate}`)
  const item = i => {
    if (!i || typeof i.title !== 'string' || !i.title.trim() || (i.summary !== undefined && typeof i.summary !== 'string') || typeof i.source?.name !== 'string' || !safeUrl(i.links?.original)) throw new Error(`日报条目异常：${expectedDate}`)
    return { ...i, sourceName: i.source.name, sourceUrl: i.links.original }
  }
  return { ...d, sections: d.sections.map(s => {
    if (typeof s.label !== 'string' || !s.label.trim() || !Array.isArray(s.items)) throw new Error(`日报分类异常：${expectedDate}`)
    return { ...s, items: s.items.map(item) }
  }), flashes: d.flashes.map(item) }
}

function renderDaily(daily) {
  const parts = [`## ${clean(daily.lead.title)}`, '', clean(daily.lead.leadParagraph), '', renderSections(daily.sections)]
  if (daily.flashes.length) parts.push(renderSections([{ label: '快讯', items: daily.flashes }]))
  return parts.join('\n')
}

// 单日详情页（往期点进来用）
export function dailyToMarkdown(daily) {
  const date = daily.date
  const lines = []
  lines.push('---')
  lines.push(`title: ${date} · AI 日报`)
  lines.push(`description: ${date} AI 行业精选（数据来自 AIHOT）`)
  lines.push(`date: ${date}`)
  lines.push('---')
  lines.push('')
  lines.push(`# ${date} · AI 日报`)
  lines.push('')
  lines.push(`> 📡 本期内容由 [AIHOT](${AIHOT_HOMEPAGE}) 自动同步 · 数据精选由数字生命卡兹克维护 · 完整精选请访问 [aihot.news](${AIHOT_HOMEPAGE})`)
  lines.push('')
  lines.push('---')
  lines.push('')
  lines.push(renderDaily(daily))
  lines.push(`[← 返回 AI 日报](./)`)
  lines.push('')
  return lines.join('\n')
}

// 入口页 = 今日完整内容 + 往期列表（6 天）
function indexToMarkdown(latestDaily, otherMetas) {
  const date = latestDaily.date
  const lines = []
  lines.push('---')
  lines.push('title: AI 日报')
  lines.push(`description: ${date} AI 行业精选 · 由 AIHOT 同步`)
  lines.push(`date: ${date}`)
  lines.push('---')
  lines.push('')
  lines.push(`# 🔥 AI 日报 · ${date}`)
  lines.push('')
  lines.push(`> 📡 本期内容由 [AIHOT](${AIHOT_HOMEPAGE}) 自动同步 · 数据精选由数字生命卡兹克维护 · 完整精选请访问 [aihot.news](${AIHOT_HOMEPAGE})`)
  lines.push('')
  lines.push('---')
  lines.push('')
  lines.push(renderDaily(latestDaily))

  if (otherMetas.length) {
    lines.push(`## 📅 往期日报`)
    lines.push('')
    for (const d of otherMetas) {
      const lead = d.leadTitle ? ` — ${clean(d.leadTitle)}` : ''
      lines.push(`- [${d.date}](./${d.date})${lead}`)
    }
    lines.push('')
    lines.push(`[查看全部往期日报 →](./archive)`)
    lines.push('')
  }

  lines.push('---')
  lines.push('')
  lines.push(`> 数据精选策略由 AIHOT 维护（5 维度打分 + 公式权重 + 事件聚类）。如需了解信源筛选 / 评分机制，可阅读[作者介绍原文](${AUTHOR_ARTICLE})。`)
  lines.push('')

  return lines.join('\n')
}

async function main() {
  if (!existsSync(HOT_DIR)) mkdirSync(HOT_DIR, { recursive: true })

  console.log('→ 拉取 AIHOT 归档列表 /dailies')
  const list = await fetchJSON(`${API_BASE}/dailies`)
  const previous = readdirSync(HOT_DIR).filter(name => /^20\d\d-\d\d-\d\d\.md$/.test(name)).sort().at(-1)?.slice(0, 10)
  const keep = selectDailies(list, previous)

  console.log(`→ 拉取保留期详情（${keep.length} 期）`)
  const details = []
  for (const meta of keep) {
    const date = meta.date
    process.stdout.write(`  ${date} ... `)
    try {
      const detail = normalizeDaily(await fetchJSON(`${API_BASE}/dailies/${date}`), date)
      details.push({ meta, detail })
      console.log('✓')
    } catch (err) {
      throw new Error(`拉取 ${date} 失败，保留原日报：${err.message}`)
    }
  }

  const [latest, ...others] = details
  const index = indexToMarkdown(latest.detail, others.map(o => o.meta))
  console.log('→ 写入单日详情页')
  for (const { meta, detail } of details) {
    writeFileSync(join(HOT_DIR, `${meta.date}.md`), dailyToMarkdown(detail), 'utf-8')
  }

  console.log('→ 写入入口页 hot/index.md（=今日完整内容 + 往期列表）')
  writeFileSync(join(HOT_DIR, 'index.md'), index, 'utf-8')

  console.log(`→ 保留历史日报文件（入口页只展示最近 ${KEEP_DAYS} 期）`)

  console.log(`\n✅ 完成 · 入口页 = ${latest.meta.date} · 往期 ${others.length} 期`)
}

if (process.argv[1] && __filename === realpathSync(resolve(process.argv[1]))) main().catch(err => {
  console.error('❌ 同步失败：', err.stack || err.message)
  process.exit(1)
})
