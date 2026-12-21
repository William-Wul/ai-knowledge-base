#!/usr/bin/env node
// 「选题画廊」本地增强预览与云端偏好同步服务（默认端口 5178）
// 1. 完整支持 /radar/、/radar/index.html 与全站静态构建产物预览；
// 2. 提供 GET/POST /radar/api/preferences：点击 👍/✓/✕ 即自动落盘 docs/public/radar/data/preferences.json，
//    并在后台自动将最新 preferences.json 合并推送到远端 radar-data 分支，供每日云端 AI 定时同步读取；
// 3. 提供 POST /radar/api/resync：一键按最新口味画像立即重抓并重跑 AI 精选。

import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { mergePreferencesPayloads, normalizePreferencesPayload, runSync } from './sync-radar.mjs'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const RADAR_PUBLIC = join(ROOT, 'docs', 'public', 'radar')
const DATA_DIR = join(RADAR_PUBLIC, 'data')
const PREFS_FILE = join(DATA_DIR, 'preferences.json')
const DIST_DIR = join(ROOT, 'docs', '.vitepress', 'dist')
const PORT = Number(process.env.PORT || 5178)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function readLocalPrefs() {
  if (!existsSync(PREFS_FILE)) return normalizePreferencesPayload({})
  try {
    return normalizePreferencesPayload(JSON.parse(readFileSync(PREFS_FILE, 'utf8')))
  } catch {
    return normalizePreferencesPayload({})
  }
}

function writeLocalPrefs(prefs) {
  mkdirSync(DATA_DIR, { recursive: true })
  const normalized = normalizePreferencesPayload(prefs)
  const tmp = `${PREFS_FILE}.tmp`
  writeFileSync(tmp, JSON.stringify(normalized, null, 2) + '\n', 'utf8')
  renameSync(tmp, PREFS_FILE)
  return normalized
}

async function pullCloudPrefsOnBoot() {
  try {
    await execFileAsync('git', ['fetch', 'origin', 'radar-data', '--depth=1'], { cwd: ROOT, timeout: 12_000 })
    const { stdout } = await execFileAsync('git', ['show', 'origin/radar-data:preferences.json'], { cwd: ROOT, timeout: 5_000 })
    if (stdout && stdout.trim()) {
      const merged = mergePreferencesPayloads(readLocalPrefs(), JSON.parse(stdout))
      writeLocalPrefs(merged)
      console.log('☁️ 已从 origin/radar-data 合并最新云端口味画像')
    }
  } catch {
    // 远端尚未创建 preferences.json 或处于离线环境，静默跳过
  }
}

let cloudPushChain = Promise.resolve(false)
function pushPrefsToOriginBranch() {
  cloudPushChain = cloudPushChain.catch(() => false).then(async () => {
    const work = mkdtempSync(join(tmpdir(), 'radar-prefs-'))
    try {
      await execFileAsync('git', ['fetch', 'origin', 'radar-data', '--depth=1'], { cwd: ROOT, timeout: 15_000 }).catch(() => {})
      for (const f of ['latest.json', 'history.json']) {
        try {
          const { stdout } = await execFileAsync('git', ['show', `origin/radar-data:${f}`], { cwd: ROOT, maxBuffer: 15 * 1024 * 1024 })
          writeFileSync(join(work, f), stdout)
        } catch {
          const localFallback = join(DATA_DIR, f)
          if (existsSync(localFallback)) writeFileSync(join(work, f), readFileSync(localFallback))
        }
      }
      let mergedPrefs = readLocalPrefs()
      try {
        const { stdout } = await execFileAsync('git', ['show', 'origin/radar-data:preferences.json'], { cwd: ROOT })
        if (stdout && stdout.trim()) {
          mergedPrefs = mergePreferencesPayloads(JSON.parse(stdout), mergedPrefs)
          writeLocalPrefs(mergedPrefs)
        }
      } catch {}
      writeFileSync(join(work, 'preferences.json'), JSON.stringify(mergedPrefs, null, 2) + '\n', 'utf8')

      const { stdout: remoteUrlOut } = await execFileAsync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT })
      const remoteUrl = remoteUrlOut.trim()
      if (!remoteUrl) return false

      await execFileAsync('git', ['init', '-b', 'radar-data'], { cwd: work })
      await execFileAsync('git', ['config', 'user.name', 'radar-local-sync'], { cwd: work })
      await execFileAsync('git', ['config', 'user.email', 'radar-local@users.noreply.github.com'], { cwd: work })
      await execFileAsync('git', ['add', '.'], { cwd: work })
      await execFileAsync('git', ['commit', '-m', '🎯 同步导演热点口味画像 preferences.json'], { cwd: work })
      await execFileAsync('git', ['remote', 'add', 'origin', remoteUrl], { cwd: work })
      await execFileAsync('git', ['push', '--force', 'origin', 'radar-data'], { cwd: work, timeout: 20_000 })
      return true
    } catch {
      return false
    } finally {
      rmSync(work, { recursive: true, force: true })
    }
  })
  return cloudPushChain
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    let raw = ''
    req.on('data', chunk => {
      raw += chunk
      if (raw.length > 2 * 1024 * 1024) {
        rejectBody(new Error('请求体过大'))
        req.destroy()
      }
    })
    req.on('end', () => {
      try { resolveBody(raw ? JSON.parse(raw) : {}) }
      catch (e) { rejectBody(e) }
    })
    req.on('error', rejectBody)
  })
}

function resolveStaticFile(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.(\/|\\|$))+/, '')
  // /radar/* 优先直接映射 docs/public/radar/ 实时源文件，改代码或跑重抓后无需重新 vitepress build 即刻可见
  if (clean === '/radar' || clean === '/radar/') return join(RADAR_PUBLIC, 'index.html')
  if (clean.startsWith('/radar/')) {
    const rel = clean.slice('/radar/'.length)
    const direct = join(RADAR_PUBLIC, rel)
    if (existsSync(direct) && statSync(direct).isFile()) return direct
  }
  const pubDirect = join(ROOT, 'docs', 'public', clean)
  if (existsSync(pubDirect) && statSync(pubDirect).isFile()) return pubDirect

  if (existsSync(DIST_DIR)) {
    const candidates = [
      join(DIST_DIR, clean),
      `${join(DIST_DIR, clean)}.html`,
      join(DIST_DIR, clean, 'index.html'),
    ]
    for (const c of candidates) {
      if (existsSync(c) && statSync(c).isFile()) return c
    }
  }
  return ''
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`)
  const pathname = url.pathname

  if (pathname === '/radar/api/preferences' && req.method === 'GET') {
    const prefs = readLocalPrefs()
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(prefs))
    return
  }

  if (pathname === '/radar/api/preferences' && req.method === 'POST') {
    try {
      const incoming = await readJsonBody(req)
      const merged = mergePreferencesPayloads(readLocalPrefs(), incoming)
      writeLocalPrefs(merged)
      const pushedCloud = await pushPrefsToOriginBranch()
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ ok: true, pushedCloud, updatedAt: merged.updatedAt }))
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, error: err.message }))
    }
    return
  }

  if (pathname === '/radar/api/resync' && req.method === 'POST') {
    try {
      const { latestPayload } = await runSync({ outDir: DATA_DIR })
      pushPrefsToOriginBranch().catch(() => {})
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ ok: true, updatedAtBJ: latestPayload.updatedAtBJ, stats: latestPayload.stats, preferenceSummary: latestPayload.preferenceSummary }))
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, error: err.message }))
    }
    return
  }

  const filePath = resolveStaticFile(pathname)
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('404 Not Found')
    return
  }

  const ext = extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': pathname.startsWith('/radar/') ? 'no-store' : 'public, max-age=60',
  })
  res.end(readFileSync(filePath))
})

await pullCloudPrefsOnBoot()
server.listen(PORT, () => {
  console.log(`✅ 选题画廊本地增强服务已启动：http://localhost:${PORT}/radar/`)
  console.log('   支持三档兴趣实时落盘（preferences.json）并自动推送至云端 radar-data 分支')
})
