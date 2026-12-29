#!/usr/bin/env node
// 版本号一致性检查 / 同步
//
//   node scripts/check-version.mjs               # 只检查，不一致就退出 1
//   node scripts/check-version.mjs --apply       # 以 VERSION 为准，回写其他位置
//   node scripts/check-version.mjs --set 1.6.0   # 先写 VERSION，再回写其他位置
//
// 唯一真源：VERSION（本目录）
// 必须一致的位置：
//   1. SKILL.md        frontmatter 的 dae-version
//   2. manifest.json   version 与 skill_metadata_version
//   3. 仓库根 README.md 的 dae-studio 徽章
//   4. CHANGELOG.md    最顶部条目（内容需人工写，脚本只检查、不回写）
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO_DIR = resolve(SKILL_DIR, '..')

const VERSION_FILE = join(SKILL_DIR, 'VERSION')
const SKILL_FILE = join(SKILL_DIR, 'SKILL.md')
const MANIFEST_FILE = join(SKILL_DIR, 'manifest.json')
const CHANGELOG_FILE = join(SKILL_DIR, 'CHANGELOG.md')
const README_FILE = join(REPO_DIR, 'README.md')

const argv = process.argv.slice(2)
const setIdx = argv.indexOf('--set')
const setArg = setIdx === -1 ? null : argv[setIdx + 1]
// --set 本身就是一次回写，不必再带 --apply
const apply = argv.includes('--apply') || setIdx !== -1

const readOr = (p, d = '') => (existsSync(p) ? readFileSync(p, 'utf8') : d)

if (setArg !== null && !/^\d+\.\d+\.\d+$/.test(setArg)) {
  console.error(`✗ --set 要写成 主.次.修，例如 1.6.0；收到：${setArg || '空'}`)
  process.exit(1)
}

// 1. 定版本：--set 优先，否则读 VERSION
const version = setArg || readOr(VERSION_FILE).trim()
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`✗ VERSION 内容不是 主.次.修 格式：${version || '空'}`)
  process.exit(1)
}
if (setArg !== null && readOr(VERSION_FILE).trim() !== version) {
  writeFileSync(VERSION_FILE, version + '\n')
  console.log(`· 已把 VERSION 写成 ${version}`)
}

const rows = []

// 2. SKILL.md frontmatter
{
  const src = readOr(SKILL_FILE)
  const m = src.match(/^(\s*dae-version:\s*)(\S+)/m)
  const cur = m ? m[2] : '(缺失)'
  const ok = cur === version
  if (!ok && apply && m) writeFileSync(SKILL_FILE, src.replace(/^(\s*dae-version:\s*)\S+/m, `$1${version}`))
  rows.push({ where: 'SKILL.md · dae-version', cur, ok, fixed: !ok && apply && !!m })
}

// 3. manifest.json
{
  const src = readOr(MANIFEST_FILE, '{}')
  let obj = {}
  try { obj = JSON.parse(src) } catch {}
  const cur = obj.version || '(缺失)'
  const ok = cur === version && obj.skill_metadata_version === version
  if (!ok && apply) {
    obj.version = version
    obj.skill_metadata_version = version
    writeFileSync(MANIFEST_FILE, JSON.stringify(obj, null, 2) + '\n')
  }
  rows.push({ where: 'manifest.json · version', cur, ok, fixed: !ok && apply })
}

// 4. 仓库根 README.md 徽章
{
  const src = readOr(README_FILE)
  const m = src.match(/dae--studio-v(\d+\.\d+\.\d+)-/)
  const cur = m ? m[1] : '(缺失)'
  const ok = cur === version
  if (!ok && apply && m) writeFileSync(README_FILE, src.replace(/dae--studio-v\d+\.\d+\.\d+-/, `dae--studio-v${version}-`))
  rows.push({ where: 'README.md · dae-studio 徽章', cur, ok, fixed: !ok && apply && !!m })
}

// 5. CHANGELOG.md 顶部条目（人工写，不回写）
{
  const src = readOr(CHANGELOG_FILE)
  const m = src.match(/^##\s*\[(\S+?)\]/m)
  const cur = m ? m[1] : '(缺失)'
  rows.push({ where: 'CHANGELOG.md · 顶部条目', cur, ok: cur === version, manual: true })
}

console.log(`版本号一致性 · 真源 VERSION = ${version}\n`)
let bad = 0
for (const r of rows) {
  if (r.ok) {
    console.log(`✓ ${r.where}：${r.cur}`)
  } else if (r.fixed) {
    console.log(`· ${r.where}：${r.cur} → ${version}（已回写）`)
  } else if (r.manual) {
    console.log(`✗ ${r.where}：${r.cur}，请在 CHANGELOG.md 顶部补 [${version}] 条目`)
    bad++
  } else {
    console.log(`✗ ${r.where}：${r.cur}（应为 ${version}）`)
    bad++
  }
}

if (bad) {
  console.error(`\n✗ 还有 ${bad} 处不一致` + (apply ? '' : '；跑 node scripts/check-version.mjs --apply 可按 VERSION 回写（CHANGELOG 需人工补）'))
  process.exit(1)
}
console.log(`\n✓ 版本号全部一致 · v${version}`)
