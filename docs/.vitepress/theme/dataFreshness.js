const DAY_MS = 86400_000
const DISPLAY_TIME_ZONE = 'Asia/Shanghai'
const CHINA_OFFSET = 8 * 3600_000
const MAX_SKEW = 5 * 60_000
const MAX_RANKING_AGE = 2 * DAY_MS

// 原榜只给北京时间的月日、时分。取最接近抓取时刻的年份，跨年后打开旧页面也不会改变年份。
export function rankingSourceTime({ sourceUpdatedAt, syncedAt }) {
  const match = /^(\d{2})\/(\d{2}) ([01]\d|2[0-3]):([0-5]\d)$/.exec(sourceUpdatedAt)
  const sync = Date.parse(syncedAt)
  if (!match || !Number.isFinite(sync)) return NaN
  const year = new Date(sync + CHINA_OFFSET).getUTCFullYear()
  const [, month, day, hour, minute] = match.map(Number)
  const stamp = y => Date.UTC(y, month - 1, day, hour, minute) - CHINA_OFFSET
  const closest = [year, year - 1, year + 1].map(stamp)
    .sort((a, b) => Math.abs(a - sync) - Math.abs(b - sync))[0]
  const date = new Date(closest + CHINA_OFFSET)
  if (date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day || closest > sync + MAX_SKEW) return NaN
  return closest
}

export function rankingWarning(ranking, now = Date.now()) {
  const source = rankingSourceTime(ranking)
  if (!Number.isFinite(source) || Date.parse(ranking.syncedAt) > now + MAX_SKEW) return '榜单时间异常，请核对原榜。'
  if (isTimestampStale(ranking.syncedAt, now)) return '本站榜单超过 48 小时未同步，当前显示历史数据。'
  if (now - source > MAX_RANKING_AGE) return '这份原榜数据已超过 48 小时，当前显示历史数据。'
  return ''
}

export function isTimestampStale(value, now = Date.now(), days = 2) {
  const timestamp = Date.parse(value)
  return !Number.isFinite(timestamp) || now - timestamp > days * DAY_MS
}

export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

// 日报只提供日期。按北京时间的自然日判断，避免浏览器时区和发稿时刻影响提示。
export function isDailyStale(value, now = Date.now(), days = 2) {
  if (!validDate(value)) return true
  const date = Date.parse(`${value}T00:00:00+08:00`)
  return Math.floor((now + CHINA_OFFSET) / DAY_MS) - Math.floor((date + CHINA_OFFSET) / DAY_MS) > days
}

export function formatSyncTime(value) {
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return '日期暂缺'
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: DISPLAY_TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(timestamp))
  const get = type => parts.find(part => part.type === type)?.value || ''
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`
}
