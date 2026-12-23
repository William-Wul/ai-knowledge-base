#!/usr/bin/env node
// 同步 AIHOT 模型榜（站内称「AI 模型排行榜」）到 docs/.vitepress/data/leaderboard.json
// 数据源：https://aihot.news/leaderboard（公开页面，综合榜 50 行 SSR 在 HTML 中）
// 官方 v1 API 暂无榜单端点（2026-08-10 核实），本脚本按公开页面结构解析；
// 页面改版或网络异常时保留上一份数据，并立即让同步任务失败，避免静默过期。
// 用法：
//   npm run sync:leaderboard      同步一次
//   node scripts/sync-leaderboard.mjs

import { writeFileSync, readFileSync, realpathSync, existsSync, renameSync, mkdirSync } from 'fs'
import { isDeepStrictEqual } from 'node:util'
import { rankingSourceTime, rankingWarning, validDate } from '../docs/.vitepress/theme/dataFreshness.js'
import { fetchWithRetry } from './fetch-with-retry.mjs'
import { join, dirname, resolve } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const DATA_DIR = join(__dirname, '..', 'docs', '.vitepress', 'data')
const OUT_FILE = join(DATA_DIR, 'leaderboard.json')
const TMP_FILE = OUT_FILE + '.tmp'

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
const PAGE_URL = 'https://aihot.news/leaderboard'
const RULES_URL = 'https://aihot.news/leaderboard/rules'

// 至少解析出这么多行才认为页面结构没变（2026-11 起正常为 50 行）
const MIN_ROWS = 20

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim()
}

function pick(re, block, name) {
  const m = block.match(re)
  if (!m) throw new Error(`字段解析失败: ${name}`)
  return decodeEntities(m[1])
}

export function parse(html) {
  // 只解析可见榜单；去除 React 插入的文本分隔注释，不依赖整页标签相邻关系。
  html = html.replace(/<!--[\s\S]*?-->/g, '')
  const text = (s) => decodeEntities(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
  const meta = text(visible).match(/(\d+)\s*项评测\s*·\s*(\d+)\s*家机构\s*·\s*(\d{1,2}\/\d{1,2}\s+\d{2}:\d{2})\s*更新/)
  if (!meta) throw new Error('榜单头部元信息未匹配（页面结构可能已改版）')
  const evaluationCount = Number(meta[1])
  const sourceCount = Number(meta[2])
  // 上游 2026-12 起把月/日改成不补零（11/30 → 12/7），这里统一补成两位，
  // 保持运行快照校验（scripts/check-site-health.mjs）与页面展示的既有格式。
  const sourceUpdatedAt = meta[3].replace(/^(\d{1,2})\/(\d{1,2})(\s)/, (_, month, day, gap) => `${month.padStart(2, '0')}/${day.padStart(2, '0')}${gap}`)
  if (!/^(?:0[1-9]|1[0-2])\/(?:0[1-9]|[12]\d|3[01]) (?:[01]\d|2[0-3]):[0-5]\d$/.test(sourceUpdatedAt)) {
    throw new Error(`榜单更新日期异常：${meta[3]}`)
  }
  // 按表头含义定位列，不绑定随页面样式变化的 CSS 类名。
  const tables = [...visible.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/g)].map(m => m[1])
  const candidates = tables.filter(t => /AIHOT\s*评分/.test(text(pick(/<thead[^>]*>([\s\S]*?)<\/thead>/, t, '表头'))))
  if (candidates.length !== 1) throw new Error('综合榜表格缺失或不唯一')
  const table = candidates[0]
  const headers = [...pick(/<thead[^>]*>([\s\S]*?)<\/thead>/, table, '表头').matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map(m => text(m[1]))
  const labels = ['名次', '模型', '上线日期', '评测证据', '缓存价格', '输入价格', '输出价格', 'AIHOT 评分']
  // 上游曾将“评测证据”改名为“评测覆盖”（2026-10）、“缓存价格”改名为“缓存命中”（2026-11-25）；
  // 仅兼容已核对含义一致的名称。未知列、缺列和重复列仍须失败，避免把错误字段当成有效数据发布。
  const ALIASES = { '评测证据': ['评测证据', '评测覆盖'], '缓存价格': ['缓存价格', '缓存命中'] }
  const columns = labels.map(label => {
    const aliases = ALIASES[label] || [label]
    const matches = headers.flatMap((header, index) => aliases.some(alias => header.startsWith(alias)) ? [index] : [])
    return matches.length === 1 ? matches[0] : -1
  })
  if (headers.length !== labels.length || columns.some(i => i < 0) || new Set(columns).size !== labels.length) throw new Error('榜单列结构异常')
  const body = pick(/<tbody[^>]*>([\s\S]*?)<\/tbody>/, table, '榜单内容')
  const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)]
  if (rows.length < MIN_ROWS) throw new Error(`榜单行数异常：仅解析到 ${rows.length} 行（预期 ≥ ${MIN_ROWS}）`)
  const models = rows.map(([_, block], i) => {
    const cells = [...block.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1])
    if (cells.length !== headers.length) throw new Error(`榜单单元格数量异常#${i}`)
    const cell = (label) => cells[columns[labels.indexOf(label)]]
    const rank = Number(text(cell('名次')))
    const model = cell('模型')
    const slug = pick(/href="\/leaderboard\/([a-z0-9-]+)"/, model, `slug#${i}`)
    const name = text(pick(/<strong[^>]*>([\s\S]*?)<\/strong>/, model, `name#${i}`))
    const provider = text(pick(/<small[^>]*>([\s\S]*?)<\/small>/, model, `provider#${i}`))
    const releaseDate = text(cell('上线日期'))
    const evidence = cell('评测证据')
    const evidenceCount = Number(pick(/(\d+)\s*项评测/, text(evidence), `evidenceCount#${i}`))
    const evidenceStatus = pick(/(覆盖\s*\d+\s*%)/, text(evidence), `evidenceStatus#${i}`).replace(/\s+/g, '')
    if (Number(evidenceStatus.match(/\d+/)[0]) > 100) throw new Error(`评测覆盖率异常#${i}`)
    const prices = ['缓存价格', '输入价格', '输出价格'].map(label => text(cell(label)))
    if (prices.some(p => !/^(?:¥(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|—|-|暂无|待核验|待定|免费|无官方价)$/.test(p))) {
      throw new Error(`价格字段异常#${i}(${name}): ${prices.join(' / ')}`)
    }
    const [cachePrice, inputPrice, outputPrice] = prices.map(p => /^(?:—|-|暂无)$/.test(p) ? null : p)
    const score = Number(pick(/<strong[^>]*>([\d.]+)<\/strong>/, cell('AIHOT 评分'), `score#${i}`))
    if (!Number.isFinite(score) || score < 0 || score > 100 || !Number.isInteger(evidenceCount) || evidenceCount < 0 || evidenceCount > evaluationCount || !validDate(releaseDate)) throw new Error(`模型字段异常#${i}`)
    return { rank, slug, name, provider, releaseDate, evidenceCount, evidenceStatus, cachePrice, inputPrice, outputPrice, score }
  })
  if (models.some((m, i) => m.rank !== i + 1) || new Set(models.map(m => m.slug)).size !== models.length) throw new Error('榜单名次不连续或模型重复，解析结果不可信')
  if (sourceCount < 1 || evaluationCount < 1) throw new Error('榜单来源数量异常')
  return { sourceCount, evaluationCount, sourceUpdatedAt, models }
}

export function shouldUpdateRanking(next, previous, now = Date.now()) {
  const warning = rankingWarning(next, now)
  if (warning) throw new Error(`${warning} 原榜时间 ${next.sourceUpdatedAt}`)
  if (!previous) return true
  if (rankingSourceTime(next) < rankingSourceTime(previous)) throw new Error('原榜时间早于已保存的榜单，拒绝回退')
  // 同一期的改分或勘误仍要发布，仅抓取时间变化时不重复部署。
  return !isDeepStrictEqual(next, { ...previous, syncedAt: next.syncedAt })
}

async function main() {
  const hadExisting = existsSync(OUT_FILE)
  try {
    const html = await fetchWithRetry(PAGE_URL, 'text', { 'User-Agent': UA, 'Cache-Control': 'no-cache' })
    const { sourceCount, evaluationCount, sourceUpdatedAt, models } = parse(html)

    const data = {
      source: 'AIHOT 模型榜',
      sourceUrl: PAGE_URL,
      rulesUrl: RULES_URL,
      sourceCount,
      evaluationCount,
      sourceUpdatedAt,
      syncedAt: new Date().toISOString(),
      models,
    }

    const previous = hadExisting ? JSON.parse(readFileSync(OUT_FILE, 'utf8')) : null
    if (!shouldUpdateRanking(data, previous)) {
      console.log(`原榜 ${sourceUpdatedAt} 内容未变，保留上次同步时间`)
      return
    }
    mkdirSync(DATA_DIR, { recursive: true })
    writeFileSync(TMP_FILE, JSON.stringify(data, null, 2) + '\n')
    renameSync(TMP_FILE, OUT_FILE)
    console.log(`✅ 榜单已同步：${models.length} 个模型，综合 ${sourceCount} 家来源，原榜更新于 ${sourceUpdatedAt}`)
    console.log(`   第 1 名：${models[0].name}（AIHOT 评分 ${models[0].score}）`)
  } catch (err) {
    console.error(`::error::榜单同步失败${hadExisting ? '，保留上一份数据' : ''}：${err.message}`)
    process.exitCode = 1
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(resolve(process.argv[1]))) main()
