#!/usr/bin/env node
// 本地交互式更换 /radar/ 专属独立口令（仅写入随机盐值与 15 万次 PBKDF2-SHA256 二次校验哈希，绝不落盘明文）
// 用法：npm run radar:passwd

import { createHash, pbkdf2Sync, randomBytes } from 'node:crypto'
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

const pass = process.argv[2] ? process.argv[2].trim() : await promptHidden('请输入新的选题画廊专属口令（至少 8 位，输入不回显）：')
if (pass.length < 8) {
  console.error('❌ 口令长度至少 8 位')
  process.exit(1)
}

const salt = randomBytes(16)
const iterations = 150000
const derived = pbkdf2Sync(pass, salt, iterations, 32, 'sha256')
const verifyHash = createHash('sha256').update(derived).digest('hex')

const html = readFileSync(htmlPath, 'utf8')
const blockRe = /\/\* RADAR_OWNER_GATE_START \*\/[\s\S]*?\/\* RADAR_OWNER_GATE_END \*\//
if (!blockRe.test(html)) {
  console.error('❌ 未找到 RADAR_OWNER_GATE 配置块')
  process.exit(1)
}

const replacement = `/* RADAR_OWNER_GATE_START */
  var OWNER_GATE = {
    salt: "${salt.toString('hex')}",
    iterations: ${iterations},
    verifyHash: "${verifyHash}",
    tokenKey: "radar_owner_token_v1",
    lockKey: "radar_owner_lock_v1"
  };
  /* RADAR_OWNER_GATE_END */`

writeFileSync(htmlPath, html.replace(blockRe, replacement), 'utf8')
console.log('✅ 已更新 docs/public/radar/index.html 的专属口令哈希（随机盐 + 150,000 次 PBKDF2-SHA256，无明文落盘）。')
console.log('   运行 ./publish.sh 推送后即在线上生效。')
