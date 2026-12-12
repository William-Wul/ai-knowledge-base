import { caseTagLabels } from './caseTags.js'
import { caseSourceName } from './caseSources.js'
import { CASE_COLLECTIONS } from './casesData.js'

const categories = { image: '图片案例', video: '视频案例', web: '网站与工具案例' }
const compact = value => value.normalize('NFKC').toLowerCase().replace(/[\s._·-]+/gu, '')
const catalog = new WeakMap()

// 全站只收录能帮助定位作品的字段。不要把提示词、重复的操作说明或媒体地址加入索引。
function keywords(item) {
  const models = item.models || []
  const tags = caseTagLabels(item.tags).map(tag => tag.name)
  const collections = CASE_COLLECTIONS.filter(c => c.slugs.includes(item.slug)).map(c => c.name)
  return [...tags, ...models, item.creator, caseSourceName(item), ...collections].filter(Boolean)
}

// VitePress 搜索标题以 HTML 展示，来源标题只允许纯文字。
export function searchTitle(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function caseSearchSection(item) {
  const text = [...keywords(item), ...(item.models || []).map(compact)].join(' ')
  return { anchor: '效果展示', titles: [categories[item.category], searchTitle(item.title)], text }
}

// 列表搜索额外覆盖摘要和用途。只缓存用过的对象，不影响无关键词时的清单顺序。
function searchable(item) {
  if (!catalog.has(item)) {
    const title = compact(item.title)
    // 字段之间保留边界，防止把作者末尾和来源开头误拼成一个关键词。
    const meta = [...keywords(item), categories[item.category]].filter(Boolean).map(compact).join(' ')
    const body = [item.summary, item.use].filter(Boolean).map(compact).join(' ')
    catalog.set(item, { title, meta, body })
  }
  return catalog.get(item)
}

export function rankCases(items, query) {
  const words = String(query || '').normalize('NFKC').trim().split(/[\s,，、]+/u).map(compact).filter(Boolean)
  if (!words.length) return items
  const phrase = words.join('')
  const matches = []
  for (const item of items) {
    const { title, meta, body } = searchable(item)
    let score = 0
    for (const word of words) {
      if (title.includes(word)) score += 4
      else if (meta.includes(word)) score += 2
      else if (body.includes(word)) score += 1
      else { score = 0; break }
    }
    if (!score) continue
    const priority = title === phrase ? 3 : title.startsWith(phrase) ? 2 : title.includes(phrase) ? 1 : 0
    matches.push({ item, score, priority })
  }
  return matches.sort((a, b) => b.priority - a.priority || b.score - a.score).map(match => match.item)
}
