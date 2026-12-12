import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { CASE_CATEGORIES, CASE_COLLECTIONS } from '../docs/.vitepress/casesData.js'
import { loadCases } from './practice-cases-data.mjs'
import { renderCaseDetailMarkdown } from './generate-practice-cases.mjs'
import { createHash } from 'node:crypto'
import { expectedCatalogSize, validateCatalog } from './case-catalog-integrity.mjs'
import { caseSourceName, hasValidCaseSource } from '../docs/.vitepress/caseSources.js'
const cases = loadCases()
const selection = JSON.parse(readFileSync('docs/.vitepress/data/practice-cases-selection.json', 'utf8')).cases
const expected = expectedCatalogSize(selection, process.argv[2])
validateCatalog({ cases, selection }, expected)
const index = JSON.parse(readFileSync('docs/.vitepress/data/cases-generated/index.json', 'utf8'))
assert.equal(index.length, expected)
assert.deepEqual(index.map(item => item.slug), selection.map(item => item.slug), '列表与清单顺序不一致')
assert(index.every(c => !('promptZh' in c) && !('promptOriginal' in c)), '列表不应包含完整提示词')
assert(index.every(c => c.sourceUrl?.startsWith('https://')), '列表缺少有效原帖链接 sourceUrl')
const ids = new Set()
const dist = 'docs/.vitepress/dist'
// 用实际构建产物核对动态路由，防止页面存在但被全站搜索漏掉。
const chunks = dist + '/assets/chunks'
const searchChunk = readdirSync(chunks).find(name => name.startsWith('@localSearchIndexroot.') && name.endsWith('.js'))
assert(searchChunk, '未生成全站搜索索引')
const search = JSON.parse((await import(pathToFileURL(chunks + '/' + searchChunk))).default)
const searchIds = new Set(Object.values(search.documentIds))
const checkPage = path => {
  const html = readFileSync(`${dist}/cases/${path}.html`, 'utf8')
  const css = [...html.matchAll(/<link rel="[^"]*stylesheet" href="(\/assets\/[^\"]+\.css)"/g)].map(m => m[1])
  assert(css.length, `页面缺少样式引用：${path}`)
  assert(css.some(file => readFileSync(`${dist}${file}`, 'utf8').includes('.case-grid')), `案例样式没有进入页面加载链：${path}`)
  for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)) assert(existsSync(`${dist}${m[1]}`), `资源缺失：${m[1]}`)
  assert(html.includes('VPSidebarNav'), `侧边栏缺失：${path}`)
  return html
}
for (const c of cases) {
  assert(!ids.has(c.slug), `重复案例：${c.slug}`)
  ids.add(c.slug)
  assert(CASE_CATEGORIES.some(category => category.id === c.category))
  for (const field of ['title', 'summary', 'creator', 'preparation', 'promptOriginal', 'promptZh', 'translationNote']) assert(c[field]?.trim(), `${c.slug} 缺少 ${field}`)
  assert(hasValidCaseSource(c), `来源名与地址不匹配：${c.slug}`)
  assert(c.sourceUrl?.startsWith('https://'))
  assert(c.steps.length >= 3)
  for (const path of [c.cover, c.thumbnail].filter(Boolean)) assert(existsSync(`docs/public${path}`), `图片不存在：${path}`)
  const html = checkPage(c.slug)
  assert(searchIds.has(`/cases/${c.slug}#效果展示`), `全站搜索缺少案例：${c.slug}`)
  assert(html.includes(caseSourceName(c)), `来源署名缺失：${c.slug}`)
  for (const heading of ['效果展示', '开始前准备', '怎么做', '改成自己的内容', '作者与来源']) assert(html.includes(`id="${heading}"`), `缺少可定位的正文标题：${heading}`)
  assert(html.includes('复制完整内容') && html.includes('下载完整案例笔记'))
  assert(html.includes('参考工具') && !html.includes('来源标注的工具') && !html.includes('尚未在生成工具中复现'))
  assert(/[\u4e00-\u9fff]/.test(c.promptZh) && /[\u4e00-\u9fff]/.test(c.title) && /[\u4e00-\u9fff]/.test(c.summary), `中文不全：${c.slug}`)
  const selected = selection.find(s => s.slug === c.slug)
  assert.equal(createHash('sha256').update(c.promptOriginal).digest('hex'), selected.sourcePromptSha256, `原文偏离来源：${c.slug}`)
  assert(!html.includes('**值得学习'))
  assert(html.includes('作者原文') || html.includes('完整源码'))
  assert(html.includes('以下步骤与练习由本站整理') && html.includes('本站练习建议'), `缺少本站教学来源说明：${c.slug}`)
  if (c.tested !== true) assert(html.includes('本站未实测生成效果'), `未实测状态缺少读者提示：${c.slug}`)
  const markdown = renderCaseDetailMarkdown(c)
  assert(markdown.includes('值得学习的写法') && markdown.includes('## 开始前准备') && html.includes('值得学习的写法'), '学习内容未进入案例详情正文')
  if (c.promptParts) {
    assert(c.promptParts.every(p => c.promptOriginal.includes(p.original) && c.promptZh.includes(p.zh)), '分段提示词偏离完整原文')
  }
}
checkPage('index')
for (const category of CASE_CATEGORIES) checkPage(`${category.id}/index`)
for (const collection of CASE_COLLECTIONS) {
  const html = checkPage(`${collection.id}/index`)
  assert(html.includes(collection.name), `专题标题缺失：${collection.id}`)
  assert(html.includes(`${collection.slugs.length} 个案例`), `专题数量不符：${collection.id}`)
  assert(collection.slugs.every(slug => ids.has(slug)), `专题案例缺失：${collection.id}`)
}
console.log(`通过：${cases.length} 个案例、${CASE_CATEGORIES.length} 个分类、完整正文、资源和页面实际引用的案例样式。`)
