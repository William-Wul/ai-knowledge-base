import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchWithRetry } from '../scripts/fetch-with-retry.mjs'
import { selectDailies } from '../scripts/sync-aihot.mjs'
import { shouldUpdateRanking } from '../scripts/sync-leaderboard.mjs'
import { rankingSourceTime, rankingWarning } from '../docs/.vitepress/theme/dataFreshness.js'

const now = Date.parse('2026-12-31T16:10:00Z') // 北京时间元旦 00:10
const board = (time, sync = now) => ({
  sourceUpdatedAt: time, syncedAt: new Date(sync).toISOString(), models: [{ score: 70 }],
})

test('按抓取年份处理跨年、闰年、时钟偏差及 48 小时边界', () => {
  assert.equal(rankingSourceTime(board('12/31 23:55')), Date.parse('2026-12-31T15:55Z'))
  assert.equal(rankingWarning(board('01/01 00:15'), now), '')
  assert.match(rankingWarning(board('01/01 00:16'), now), /异常/)
  assert.equal(rankingWarning(board('12/30 00:10'), now), '')
  assert.match(rankingWarning(board('12/30 00:09'), now), /原榜.*48/)
  assert.match(rankingWarning(board('12/31 23:55'), now + 49 * 3600000), /未同步/)
  assert.ok(Number.isNaN(rankingSourceTime(board('02/30 01:20'))))
  assert.ok(Number.isNaN(rankingSourceTime(board('02/29 01:20', Date.parse('2026-03-01')))))
  assert.equal(rankingSourceTime(board('02/29 01:20', Date.parse('2028-03-01'))), Date.parse('2028-02-28T17:20Z'))
})

test('不重复提交相同数据，允许同一期改分，拒绝回退、过期与未来原榜', () => {
  const prev = board('12/31 22:15', now - 3600000)
  const unchanged = board('12/31 22:15')
  assert.equal(shouldUpdateRanking(unchanged, prev, now), false)
  assert.equal(shouldUpdateRanking({ ...unchanged, models: [{ score: 71 }] }, prev, now), true)
  assert.equal(shouldUpdateRanking(board('01/01 00:05'), prev, now), true)
  assert.throws(() => shouldUpdateRanking(board('12/31 22:00'), prev, now), /回退/)
  assert.throws(() => shouldUpdateRanking(board('12/28 22:00'), null, now), /超过 48/)
  assert.throws(() => shouldUpdateRanking(board('01/01 01:00'), prev, now), /异常/)
})

test('凌晨可继续使用昨天日报，旧列表、错误日历与日期倒退都不会覆盖日报', () => {
  const select = (...dates) => selectDailies({ schemaVersion: 1, items: dates.map(date => ({date})) }, '2026-12-31', now)
  assert.equal(select('2026-12-30', '2026-12-31')[0].date, '2026-12-31')
  assert.equal(select('2027-01-01')[0].date, '2027-01-01')
  assert.throws(() => select('2026-12-30'), /回退/)
  assert.throws(() => select('2027-01-02'), /未来/)
  assert.throws(() => select('2026-12-32'), /日期异常/)
  assert.throws(() => select('2026-12-31', '2026-12-31'), /重复/)
  assert.throws(() => selectDailies({schemaVersion:1,items:[{date:'2026-12-28'}]}, '', now), /超过两天/)
})

test('连接超时、临时故障重试后恢复，持续失败最多三次，不重试永久错误', async () => {
  const waits = []
  let attempts = 0
  const fetchMock = fn => fetchWithRetry('https://example.test', 'json', {}, {
    wait: async ms => waits.push(ms), request: async () => fn(++attempts)
  })
  const data = await fetchMock(i => {
    if (i === 1) throw new Error('timeout')
    if (i === 2) return new Response(null, {status: 503})
    return Response.json({ ok: true })
  })
  assert.deepEqual(data, {ok:true})
  assert.deepEqual(waits, [500, 1000])
  for (const [status, count] of [[429,3], [500,3], [404,1], [403,1]]) {
    attempts = 0
    await assert.rejects(fetchMock(() => new Response(null, {status})), new RegExp('HTTP ' + status))
    assert.equal(attempts, count)
  }
})
