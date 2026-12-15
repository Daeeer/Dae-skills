#!/usr/bin/env node
// 版本检查：24 小时内最多联网一次；有新版时输出一行可直接转述的提醒，其余情况不输出。
//
//   node scripts/check-update.mjs           # 检查（有输出 = 有新版本）
//   node scripts/check-update.mjs --force   # 忽略 24 小时缓存，强制查一次
//
// 只读：不下载新包、不改动本地文件，只更新缓存时间戳 ~/.dae/update_check_at。
// 任何失败（无网络、仓库不可达、超时）都静默退出，退出码始终为 0，不影响本次任务。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { get } from 'node:https'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(homedir(), '.dae', 'update_check_at')
const TTL = 24 * 60 * 60 * 1000
const TIMEOUT = 5000
const FORCE = process.argv.includes('--force')
// 与 update.mjs 的远端地址保持一致
const REMOTE = process.env.DAE_REMOTE || 'https://raw.githubusercontent.com/Daeeer/Dae-skills/main/dae-studio/manifest.json'

const VER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

// 缓存可能是秒级时间戳（本脚本写入），也可能是 ISO 字符串（update.mjs 写入）
function lastCheckMs() {
  if (!existsSync(CACHE)) return 0
  const raw = readFileSync(CACHE, 'utf8').trim()
  if (/^\d+$/.test(raw)) return Number(raw) * 1000
  const t = Date.parse(raw)
  return Number.isFinite(t) ? t : 0
}

function higher(a, b) {
  const pa = String(a).split('.').map(Number)
  const pb = String(b).split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0)
  return false
}

function fetchJson(url) {
  return new Promise((ok, err) => {
    const req = get(url, { headers: { 'user-agent': 'dae-studio-check' } }, (r) => {
      if (r.statusCode !== 200) { r.resume(); return err(new Error('HTTP ' + r.statusCode)) }
      let body = ''
      r.on('data', (c) => (body += c))
      r.on('end', () => { try { ok(JSON.parse(body)) } catch (e) { err(e) } })
    })
    req.on('error', err)
    req.setTimeout(TIMEOUT, () => req.destroy(new Error('timeout')))
  })
}

let local = ''
try { local = readFileSync(join(PKG, 'VERSION'), 'utf8').trim() } catch { process.exit(0) }
if (!VER.test(local)) process.exit(0)

if (!FORCE && Date.now() - lastCheckMs() < TTL) process.exit(0)

// 先记时间再联网：一次失败不会变成每次使用都重试
try {
  mkdirSync(dirname(CACHE), { recursive: true })
  writeFileSync(CACHE, String(Math.floor(Date.now() / 1000)) + '\n')
} catch {}

let remote = ''
try { remote = String((await fetchJson(REMOTE)).version || '') } catch { process.exit(0) }

if (!VER.test(remote) || !higher(remote, local)) process.exit(0)

// 提醒里不带版本号，也不出现任何技术标识，用户直接回 1 即触发更新
console.log('我这边更新了一版，回复 1，我现在就帮你换上。')
