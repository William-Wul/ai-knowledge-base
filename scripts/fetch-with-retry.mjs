import { setTimeout as sleep } from 'node:timers/promises'

// 日报单次共 8 个请求，另有榜单请求。全程重试仍须给 8 分钟的任务留出提交、部署时间。
export async function fetchWithRetry(url, format, headers, { wait = sleep, request = fetch } = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    let response
    try {
      response = await request(url, { headers, signal: AbortSignal.timeout(12_000) })
      if (response.ok) return await response[format]()
      await response.body?.cancel()
      throw new Error(`HTTP ${response.status} ${url}`)
    } catch (err) {
      const code = response?.status
      const transient = !response || response.ok || code === 408 || code === 429 || code >= 500
      if (!transient || err instanceof SyntaxError || attempt === 3) throw err
      const retryAfter = Number(response?.headers?.get('retry-after')) || 0
      if (retryAfter > 5) throw err
      const delay = Math.max(retryAfter * 1000, 500 * attempt)
      console.warn(`请求失败（${err.message}），${delay}ms 后重试 ${attempt}/2`)
      await wait(delay)
    }
  }
}
