import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { parse } from '../scripts/sync-leaderboard.mjs'
const html = readFileSync(new URL('./fixtures/leaderboard-2026-10-05.html', import.meta.url), 'utf8')
const currentHtml = readFileSync(new URL('./fixtures/leaderboard-2026-10-26.html', import.meta.url), 'utf8')
const cacheHitHtml = readFileSync(new URL('./fixtures/leaderboard-2026-11-30.html', import.meta.url), 'utf8')
test('真实新版原榜的元信息、排名、证据和三种价格', () => {
  const d = parse(html)
  assert.equal(d.models.length, 30)
  assert.equal(d.sourceCount, 7)
  assert.equal(d.evaluationCount, 27)
  assert.equal(d.sourceUpdatedAt, '10/05 20:08')
  assert.equal(d.models[1].name, 'Gemini 4 Argon')
  assert.equal(d.models[0].score, 74.2)
  assert.equal(d.models[0].evidenceCount, 25)
  assert.equal(d.models[0].evidenceStatus, '覆盖96%')
  assert.equal(d.models[0].cachePrice, '¥1.34')
  assert.equal(d.models[0].inputPrice, '¥26.82')
  assert.equal(d.models[0].outputPrice, '¥134.09')
  assert.equal(d.models[1].cachePrice, '待核验')
})
test('兼容原榜改名为评测覆盖，保留当前实际页面的全部字段', () => {
  const d = parse(currentHtml)
  assert.equal(d.models.length, 30)
  assert.equal(d.sourceCount, 7)
  assert.equal(d.evaluationCount, 35)
  assert.equal(d.sourceUpdatedAt, '10/26 20:05')
  assert.equal(d.models[0].name, 'Claude Opus 5.5')
  assert.equal(d.models[0].provider, 'Anthropic')
  assert.equal(d.models[0].evidenceCount, 34)
  assert.equal(d.models[0].evidenceStatus, '覆盖96%')
  assert.equal(d.models[0].cachePrice, '¥1.33')
  assert.equal(d.models[0].inputPrice, '¥26.68')
  assert.equal(d.models[0].outputPrice, '¥133.4')
  assert.equal(d.models[0].score, 73.2)
  assert.equal(d.models[1].provider, 'Google')
})
test('兼容原榜把缓存价格改名为缓存命中（2026-11-25 改版），50 行全部字段可解析', () => {
  const d = parse(cacheHitHtml)
  assert.equal(d.models.length, 50)
  assert.equal(d.sourceCount, 13)
  assert.equal(d.evaluationCount, 41)
  assert.equal(d.sourceUpdatedAt, '11/30 08:05')
  assert.equal(d.models[0].name, 'Claude Fable 5.2')
  assert.equal(d.models[0].provider, 'Anthropic')
  assert.equal(d.models[0].evidenceCount, 38)
  assert.equal(d.models[0].evidenceStatus, '覆盖90%')
  assert.equal(d.models[0].cachePrice, '¥1.33')
  assert.equal(d.models[0].inputPrice, '¥53.24')
  assert.equal(d.models[0].outputPrice, '¥266.18')
  assert.equal(d.models[0].score, 78.3)
  assert.equal(d.models[49].rank, 50)
  // 别名只放行含义一致的旧名，改成其他名字仍须拒绝
  assert.throws(() => parse(cacheHitHtml.replace(/缓存命中/g, '缓存折扣')), /列结构异常/)
})
test('三种价格均保留“无官方价”，其他未知价格仍拒绝整榜', () => {
  const sample = cacheHitHtml.replace('¥1.33', '无官方价').replace('¥53.24', '无官方价').replace('¥266.18', '无官方价')
  const expected = parse(cacheHitHtml)
  Object.assign(expected.models[0], { cachePrice: '无官方价', inputPrice: '无官方价', outputPrice: '无官方价' })
  assert.deepEqual(parse(sample), expected)
  assert.throws(() => parse(sample.replace('无官方价', '无官方价待核验')), /价格字段异常#0/)
})
test('兼容原榜把月/日改成不补零（2026-12 改版），统一补成两位', () => {
  for (const [raw, padded] of [['11/30 08:05', '11/30 08:05'], ['12/7 14:07', '12/07 14:07'], ['1/5 09:30', '01/05 09:30']]) {
    const d = parse(cacheHitHtml.replace('11/30 08:05', raw))
    assert.equal(d.sourceUpdatedAt, padded)
    assert.equal(d.models.length, 50)
  }
  // 越界日期和残缺时间仍须拒绝，避免把错误数据发布上线
  assert.throws(() => parse(cacheHitHtml.replace('11/30 08:05', '13/7 14:07')), /更新日期异常/)
  assert.throws(() => parse(cacheHitHtml.replace('11/30 08:05', '12/32 14:07')), /更新日期异常/)
  assert.throws(() => parse(cacheHitHtml.replace('11/30 08:05', '12/7 4:07')), /元信息未匹配/)
})
test('兼容已知列名仍拒绝未知列名、缺列、重复列和错误覆盖率', () => {
  assert.throws(() => parse(currentHtml.replace('评测覆盖', '未知字段')), /列结构异常/)
  assert.throws(() => parse(currentHtml.replace('缓存价格', '评测覆盖')), /列结构异常/)
  assert.throws(() => parse(currentHtml.replace(/<th\b[^>]*>[\s\S]*?<\/th>/, '')), /列结构异常/)
  const withoutComments = currentHtml.replace(/<!--[\s\S]*?-->/g, '')
  assert.throws(() => parse(withoutComments.replaceAll('覆盖 96%', '覆盖 196%')), /覆盖率异常/)
})
test('拒绝截断、重复模型、错误价格和不连续排名', () => {
  assert.throws(() => parse(html.replaceAll(parse(html).models[0].releaseDate, '2026-02-30')), /模型字段异常/)
  assert.throws(() => parse(html.replace(/<tbody>[\s\S]*?<\/tbody>/, '<tbody></tbody>')), /行数异常/)
  assert.throws(() => parse(html.replace('href="/leaderboard/gemini-4-argon"', 'href="/leaderboard/claude-fable-5-1"')), /重复/)
  assert.throws(() => parse(html.replace('¥26.82', '$26.82')), /价格字段异常#0\(Claude Opus 5\.5\): .*\$26\.82/)
  assert.equal(parse(html.replace('¥26.82', '免费')).models[0].inputPrice, '免费')
  assert.equal(parse(html.replace('¥26.82', '-')).models[0].inputPrice, null)
  assert.throws(() => parse(html.replace('>02</span>', '>99</span>')), /名次/)
  assert.throws(() => parse('<html>Access denied</html>'))
})
test('抓取失败和页面改版均退出失败，且旧数据逐字保留', () => {
  const root = mkdtempSync(join(tmpdir(), 'leaderboard-test-'))
  try {
    mkdirSync(join(root, 'docs/.vitepress/theme'), { recursive: true })
    copyFileSync(new URL('../docs/.vitepress/theme/dataFreshness.js', import.meta.url), join(root, 'docs/.vitepress/theme/dataFreshness.js'))
    mkdirSync(join(root, 'scripts'))
    mkdirSync(join(root, 'docs/.vitepress/data'), { recursive: true })
    copyFileSync(new URL('../scripts/fetch-with-retry.mjs', import.meta.url), join(root, 'scripts/fetch-with-retry.mjs'))
    copyFileSync(new URL('../scripts/sync-leaderboard.mjs', import.meta.url), join(root, 'scripts/sync-leaderboard.mjs'))
    const file = join(root, 'docs/.vitepress/data/leaderboard.json')
    const old = '{"syncedAt":"2026-09-23T00:00:00Z","models":["preserved"]}\n'
    writeFileSync(file, old)
    for (const mock of ["globalThis.fetch=async()=>{throw new Error('network down')}", "globalThis.fetch=async()=>({ok:true,text:async()=>'<html>changed</html>'})"]) {
      writeFileSync(join(root, 'mock.mjs'), mock)
      const run = spawnSync(process.execPath, ['--import', join(root, 'mock.mjs'), join(root, 'scripts/sync-leaderboard.mjs')], { encoding: 'utf8' })
      assert.equal(run.status, 1)
      assert.match(run.stderr, /::error::/)
      assert.equal(readFileSync(file, 'utf8'), old)
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
})
