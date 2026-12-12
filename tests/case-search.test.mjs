import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { caseSearchSection, rankCases } from '../docs/.vitepress/caseSearch.js'
import { filterCases, resolveCaseContext, buildListPath } from '../docs/.vitepress/theme/components/caseBrowsing.js'

const cases = JSON.parse(readFileSync(new URL('../docs/.vitepress/data/cases-generated/index.json', import.meta.url)))
const target = cases.find(c => c.slug === 'case-aa3e3c074ac1')

test('案例搜索兼容大小写、全角、工具名称连写和多种分隔符，仍受分类和标签约束', () => {
  for (const q of ['高端极简矢量旅行海报', '旅行，海报　ＭＡＨＮＯＯＲＡＩ１２', 'Goodcase、@MahnoorAi12 gpt-image-2', 'GPTIMAGE2 海报插画 自然旅行']) {
    assert.ok(filterCases(cases, 'image', q, { purpose: 'poster' }).includes(target), q)
    assert.ok(!filterCases(cases, 'web', q).includes(target))
    assert.ok(!filterCases(cases, 'image', q, { purpose: 'product-ad' }).includes(target))
  }
  assert.ok(filterCases(cases, 'all', 'JasonZhu.AI').every(c => c.sourceName === 'JasonZhu.AI'))
  assert.ok(filterCases(cases, 'all', 'JasonZhu.AI').length > 0)
  assert.equal(rankCases([target], 'MahnoorAi12Goodcase').length, 0)
})

test('完整标题优先于前缀、部分标题和摘要，详情上下一条沿用相同排序', () => {
  const items = ['车站','海边的旅行海报','旅行海报版式','旅行海报'].map((title, i) =>
    ({category:'image',slug:'poster-' + i,title,summary:'旅行海报'}))
  const results = rankCases(items, '旅行 海报')
  assert.deepEqual(results.map(c => c.slug), ['poster-3','poster-2','poster-1','poster-0'])
  const context = resolveCaseContext(items[2], items, buildListPath('all', '旅行 海报'))
  assert.equal(context.previous, items[3])
  assert.equal(context.next, items[1])
  assert.deepEqual(rankCases(items, ''), items)
})

test('全站结果包含可检索的来源、工具、标签，保留标题纯文本，避免收录提示词和媒体地址', () => {
  const section = caseSearchSection({...target, title:'旅行 <示例> & 参考', promptOriginal:'secret original', promptZh:'独立提示词'})
  assert.deepEqual(section.titles, ['图片案例','旅行 &lt;示例&gt; &amp; 参考'])
  assert.equal(section.anchor, '效果展示')
  for (const term of ['@MahnoorAi12','GPT Image 2','海报插画','Goodcase']) assert.ok(section.text.includes(term))
  assert.doesNotMatch(JSON.stringify(section), /secret original|独立提示词|https:|<示例>/)
})
