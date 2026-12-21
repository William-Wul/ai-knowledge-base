#!/usr/bin/env node
// 使用选题画廊个人专属口令（PBKDF2 -> AES-256-GCM）加密绑定云端偏好同步用 Fine-grained GitHub Token
// 仓库内不落盘任何 Token 明文；电脑/手机输入专属口令解锁画廊后自动解密获得跨端云同步能力。
// 用法：npm run radar:bind-sync

import { createCipheriv, createHash, pbkdf2Sync, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const htmlPath = join(__dirname, '..', 'docs', 'public', 'radar', 'index.html')

function promptHidden(question) {
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    process.stdout.write(question)
    rl._writeToOutput = () => {}
    rl.question('', answer => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer.trim())
    })
  })
}

const html = readFileSync(htmlPath, 'utf8')
const blockMatch = html.match(/\/\* RADAR_OWNER_GATE_START \*\/([\s\S]*?)\/\* RADAR_OWNER_GATE_END \*\//)
if (!blockMatch) {
  console.error('❌ 未找到 RADAR_OWNER_GATE 配置块')
  process.exit(1)
}

const saltHex = blockMatch[1].match(/salt:\s*"([a-f0-9]+)"/i)?.[1]
const iterations = Number(blockMatch[1].match(/iterations:\s*(\d+)/)?.[1] || 150000)
const verifyHash = blockMatch[1].match(/verifyHash:\s*"([a-f0-9]+)"/i)?.[1]
if (!saltHex || !verifyHash) {
  console.error('❌ OWNER_GATE 配置不完整')
  process.exit(1)
}

const ownerPass = await promptHidden('1. 请输入当前选题画廊专属口令（用于派生加密密钥，不回显）：')
const derived = pbkdf2Sync(ownerPass, Buffer.from(saltHex, 'hex'), iterations, 32, 'sha256')
const checkHash = createHash('sha256').update(derived).digest('hex')
if (checkHash !== verifyHash) {
  console.error('❌ 画廊专属口令校验不匹配，未做任何修改')
  process.exit(1)
}

const pat = await promptHidden('2. 请粘贴仅授权限于本仓库 Contents+Actions 读写的 Fine-grained GitHub Token（不回显）：')
if (pat.length < 20) {
  console.error('❌ Token 长度异常，已取消')
  process.exit(1)
}

const aesKey = createHash('sha256')
  .update(Buffer.concat([derived, Buffer.from(':radar-cloud-sync-v1', 'utf8')]))
  .digest()
const iv = randomBytes(12)
const cipher = createCipheriv('aes-256-gcm', aesKey, iv)
const enc = Buffer.concat([cipher.update(pat, 'utf8'), cipher.final(), cipher.getAuthTag()])

const replacement = `/* RADAR_OWNER_GATE_START */
  var OWNER_GATE = {
    salt: "${saltHex}",
    iterations: ${iterations},
    verifyHash: "${verifyHash}",
    tokenKey: "radar_owner_token_v1",
    lockKey: "radar_owner_lock_v1",
    encryptedSync: {
      iv: "${iv.toString('hex')}",
      ciphertext: "${enc.toString('hex')}"
    }
  };
  /* RADAR_OWNER_GATE_END */`

writeFileSync(htmlPath, html.replace(/\/\* RADAR_OWNER_GATE_START \*\/[\s\S]*?\/\* RADAR_OWNER_GATE_END \*\//, replacement), 'utf8')
console.log('✅ 已使用专属口令（AES-256-GCM）加密写入云端偏好同步凭证（零明文落盘）。')
console.log('   运行 ./publish.sh 发布后，你在任意电脑或手机解锁画廊即可自动跨端同步 👍/✓/✕ 偏好。')
