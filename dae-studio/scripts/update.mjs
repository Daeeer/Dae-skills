#!/usr/bin/env node
// 更新 / 迁移工具（含旧版 content-production-system 的一次性迁移）
//
//   node scripts/update.mjs            # 预览：只打印计划，不落盘
//   node scripts/update.mjs --apply    # 执行
//   node scripts/update.mjs --check            # 只看本地状态
//   node scripts/update.mjs --check --remote   # 再对比远端版本（需联网）
//
// 原则：
//   - 客户数据 client/ 只搬不覆盖，搬完逐字节核对；核对不过就中止，旧目录不动
//   - 客户改过的文件一律并列 .new，不静默覆盖
//   - 旧目录退役到备份，不硬删；框架旧文件也进备份
//   - 默认预览，必须 --apply 才动文件
import { createHash } from 'node:crypto'
import {
  copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync
} from 'node:fs'
import { homedir } from 'node:os'
import { get } from 'node:https'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HOME = homedir()
const TODAY = new Date().toISOString().slice(0, 10)
const argv = process.argv.slice(2)
const has = (f) => argv.includes(f)
const val = (f, d) => {
  const i = argv.indexOf(f)
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d
}
const APPLY = has('--apply')

const remoteUrl = (() => {
  const i = argv.indexOf('--remote')
  if (i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--')) return argv[i + 1]
  return process.env.DAE_REMOTE || 'https://raw.githubusercontent.com/Daeeer/Dae-skills/main/dae-studio/manifest.json'
})()

function fetchJson(url) {
  return new Promise((ok, err) => {
    get(url, { headers: { 'user-agent': 'dae-studio-update' } }, (r) => {
      if (r.statusCode !== 200) { r.resume(); return err(new Error('HTTP ' + r.statusCode)) }
      let body = ''
      r.on('data', (c) => (body += c))
      r.on('end', () => { try { ok(JSON.parse(body)) } catch (e) { err(e) } })
    }).on('error', err)
  })
}

const cmpVer = (a, b) => {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0)
  return 0
}
const CHECK = has('--check')
const QUIET = has('--quiet')

const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex')
const exists = (p) => existsSync(p)
const isDir = (p) => exists(p) && statSync(p).isDirectory()
const rel = (root, p) => p.slice(root.length + 1).split('\\').join('/')
const show = (p) => p.replace(HOME, '~')

function walk(root, skip = new Set()) {
  const out = []
  const go = (d) => {
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n)
      if (statSync(p).isDirectory()) { if (skip.has(n)) continue; go(p) } else out.push(rel(root, p))
    }
  }
  go(root)
  return out
}

function copyTree(src, dst, conflicts = [], tag = '') {
  let n = 0
  const go = (s, d) => {
    mkdirSync(d, { recursive: true })
    for (const name of readdirSync(s)) {
      const sp = join(s, name), dp = join(d, name)
      if (statSync(sp).isDirectory()) { go(sp, dp); continue }
      if (exists(dp)) {
        if (sha(sp) === sha(dp)) continue
        const ext = (dp.match(/\.\w+$/) || [''])[0]
        const alt = dp.slice(0, dp.length - ext.length) + '.migrated-' + TODAY + ext
        copyFileSync(sp, alt)
        conflicts.push(`${tag}${alt}（目标已有同名不同内容，旧内容另存）`)
        n++
        continue
      }
      copyFileSync(sp, dp)
      n++
    }
  }
  go(src, dst)
  return n
}

function sameTree(a, b, skip = new Set()) {
  const fa = walk(a, skip), fb = walk(b, skip)
  if (fa.length !== fb.length) return { ok: false, why: `文件数不一致 ${fa.length} vs ${fb.length}` }
  for (const f of fa) {
    if (!exists(join(b, f))) return { ok: false, why: '缺失 ' + f }
    if (sha(join(a, f)) !== sha(join(b, f))) return { ok: false, why: '内容不一致 ' + f }
  }
  return { ok: true, count: fa.length }
}

// ---------- 定位 ----------
function installCandidates() {
  if (val('--install-dir')) return [resolve(val('--install-dir'))]
  if (process.env.DAE_SKILL_DIR) return [resolve(process.env.DAE_SKILL_DIR)]
  return [
    join(HOME, '.doubao/agent_mode/workspace/.user_skills/dae-studio'),
    join(HOME, '.agents/skills/dae-studio'),          // npx skills add 的通用落点
    join(HOME, '.claude/skills/dae-studio'),
    join(process.cwd(), '.claude/skills/dae-studio'),
    join(HOME, '.dae/install/dae-studio')
  ]
}

function legacyCandidates(installDir) {
  if (val('--legacy')) return [resolve(val('--legacy'))]
  const parents = new Set([
    dirname(installDir),
    join(HOME, '.doubao/agent_mode/workspace/.user_skills'),
    join(HOME, '.agents/skills'),
    join(HOME, '.claude/skills'),
    join(process.cwd(), '.claude/skills'),
    join(HOME, '.dae/install')
  ])
  return [...parents].map((p) => join(p, 'content-production-system')).filter(exists)
}

// 客户数据落在哪：单客户 → clientBase；多客户 → ~/.dae/<标识>/client
function clientSlots(dir, clientBase) {
  const slots = []
  const root = join(dir, 'client')
  if (!isDir(root)) return slots
  const entries = readdirSync(root)
  const flat = entries.filter((n) => /^(账号档案|客户配置|成长记录)\.md$/.test(n))
  if (flat.length) return [{ src: root, dst: clientBase }]
  for (const n of entries) {
    const p = join(root, n)
    if (isDir(p)) slots.push({ src: p, dst: join(HOME, '.dae', n, 'client') })
  }
  if (!slots.length) slots.push({ src: root, dst: clientBase })
  return slots
}

// ---------- 读源 ----------
const version = readFileSync(join(PKG, 'VERSION'), 'utf8').trim()
const pkgManifest = JSON.parse(readFileSync(join(PKG, 'manifest.json'), 'utf8'))
const legacy = JSON.parse(readFileSync(join(PKG, 'scripts/legacy.json'), 'utf8'))
const legacyMap = new Map(Object.entries(legacy.files || {}))

const install = installCandidates().find(exists) || installCandidates()[0]
const clientBase = resolve(val('--client-dir', join(HOME, '.dae/client')))
const BACKUP = join(HOME, '.dae/.backup', `skill-${version}-${TODAY}`)

const installed = exists(join(install, 'SKILL.md'))
const prev = exists(join(install, 'manifest.json')) ? JSON.parse(readFileSync(join(install, 'manifest.json'), 'utf8')) : null
const prevMap = new Map((prev?.files || []).map((f) => [f.path, f.sha256]))

const legacies = legacyCandidates(install)
const clientPlan = legacies.flatMap((d) => clientSlots(d, clientBase))

const result = { added: [], replaced: [], skipped: [], conflicts: [], clients: [], retired: [], backups: [] }

// 框架差异
const plan = []
for (const f of pkgManifest.files) {
  const dst = join(install, f.path)
  if (!exists(dst)) { plan.push({ kind: 'add', ...f }); continue }
  const cur = sha(dst)
  if (cur === f.sha256) { result.skipped.push(f.path); continue }
  const untouched = prevMap.has(f.path) ? cur === prevMap.get(f.path) : legacyMap.get(f.path) === cur
  plan.push({ kind: untouched ? 'replace' : 'conflict', ...f })
}

if (!QUIET) {
  console.log(`源（新包）  ${show(PKG)}  v${version}`)
  console.log(`目标目录    ${show(install)}  ${installed ? `v${prev?.version || '未知（无清单）'}` : '（未安装）'}`)
  console.log('')
}

if (CHECK) {
  console.log(`本地状态：${installed ? '已安装 v' + (prev?.version || '未知') : '未安装'}`)
  console.log(`客户数据：${clientPlan.length ? clientPlan.map((s) => show(s.src) + ' → ' + show(s.dst)).join('；') : '包内没有 client/'}`)
  console.log(`旧目录：${legacies.length ? legacies.map(show).join('、') : '无'}`)
  console.log(`待更新：新增 ${plan.filter((p) => p.kind === 'add').length}，覆盖 ${plan.filter((p) => p.kind === 'replace').length}，冲突 ${plan.filter((p) => p.kind === 'conflict').length}`)
  if (has('--remote')) {
    try {
      const rm = await fetchJson(remoteUrl)
      const delta = (rm.files || []).filter((f) => !exists(join(install, f.path)) || sha(join(install, f.path)) !== f.sha256).length
      const c = cmpVer(rm.version, version)
      console.log(`远端：v${rm.version}${c > 0 ? '（有新版本）' : c === 0 ? '（与本包一致）' : '（比本包旧）'} · 与本机不同的文件 ${delta} 个`)
      if (c > 0) console.log(`  更新：下载 v${rm.version} 的新包，在新包目录执行 node scripts/update.mjs，确认后加 --apply`)
    } catch (e) {
      console.log(`远端检查失败（网络或仓库不可达）：${e.message}`)
    }
  }
  process.exit(0)
}

if (!APPLY) {
  console.log('预览（未落盘）：')
  for (const s of clientPlan) console.log(`  客户数据  ${show(s.src)}  →  ${show(s.dst)}`)
  if (legacies.length) console.log(`  旧目录    退役到 ${show(BACKUP)}（不硬删）`)
  for (const p of plan) console.log(`  ${{ add: '新增  ', replace: '覆盖  ', conflict: '并列.new' }[p.kind]}  ${p.path}`)
  console.log('')
  console.log(`合计：新增 ${plan.filter((p) => p.kind === 'add').length}，覆盖 ${plan.filter((p) => p.kind === 'replace').length}，冲突 ${plan.filter((p) => p.kind === 'conflict').length}；跳过未变 ${result.skipped.length}`)
  console.log('确认无误后加 --apply 执行。')
  process.exit(0)
}

// ---------- 执行 ----------
// 1) 客户数据：全部复制并核对，通过后才把原件移进备份
for (const dir of legacies) {
  const slots = clientSlots(dir, clientBase)
  const verified = []
  for (const s of slots) {
    copyTree(s.src, s.dst, result.conflicts)
    const v = sameTree(s.src, s.dst)
    if (!v.ok) {
      console.error(`✗ 客户数据核对失败（${v.why}）→ 已停止，旧目录与客户数据均未改动`)
      process.exit(1)
    }
    verified.push({ s, count: v.count })
    if (!QUIET) console.log(`✓ 客户数据 ${v.count} 个文件 → ${show(s.dst)}（已逐字节核对）`)
  }
  for (const { s, count } of verified) {
    const keep = join(BACKUP, 'client-original', basename(s.src))
    if (!exists(keep)) {
      mkdirSync(dirname(keep), { recursive: true })
      try { renameSync(s.src, keep) } catch {
        copyTree(s.src, keep)
        if (!sameTree(s.src, keep).ok) { console.error(`✗ 备份核对失败，保留 ${show(s.src)}`); continue }
        rmSync(s.src, { recursive: true, force: true })
      }
    }
    result.clients.push({ to: show(s.dst), files: count })
    result.backups.push(show(keep))
  }
}

// 2) 框架：先备份再覆盖；改过的并列 .new
for (const p of plan) {
  const dst = join(install, p.path)
  if (p.kind === 'add') {
    mkdirSync(dirname(dst), { recursive: true })
    copyFileSync(join(PKG, p.path), dst)
    result.added.push(p.path)
    continue
  }
  const keep = join(BACKUP, 'framework-original', p.path)
  mkdirSync(dirname(keep), { recursive: true })
  copyFileSync(dst, keep)
  result.backups.push(show(keep))
  if (p.kind === 'replace') { copyFileSync(join(PKG, p.path), dst); result.replaced.push(p.path) }
  else { copyFileSync(join(PKG, p.path), dst + '.new'); result.conflicts.push(p.path + ' → ' + p.path + '.new') }
}
mkdirSync(install, { recursive: true })
writeFileSync(join(install, 'manifest.json'), readFileSync(join(PKG, 'manifest.json')))
writeFileSync(join(install, 'VERSION'), version + '\n')

// 3) 安装校验：框架文件必须与清单一致（.new 不算）
const keptPaths = new Set(result.conflicts.map((c) => c.split(' → ')[0]))
let bad = 0
for (const f of pkgManifest.files) {
  if (keptPaths.has(f.path)) continue
  if (sha(join(install, f.path)) !== f.sha256) bad++
}
if (bad) console.error(`✗ 安装后校验：${bad} 个文件与清单不一致`)
if (keptPaths.size) console.log(`· ${keptPaths.size} 个文件保留客户版本，新版本已并列 .new，等客户合并`)

// 4) 退役旧目录到备份
for (const dir of legacies) {
  const c = join(dir, 'client')
  if (isDir(c) && walk(c).length) { console.error(`✗ ${show(dir)} 里仍有 client/ 内容，保留不动`); continue }
  const keep = join(BACKUP, 'legacy-' + basename(dir))
  mkdirSync(dirname(keep), { recursive: true })
  try { renameSync(dir, keep) } catch {
    copyTree(dir, keep)
    if (!sameTree(dir, keep).ok) { console.error(`✗ 退役备份核对失败，保留 ${show(dir)}`); continue }
    rmSync(dir, { recursive: true, force: true })
  }
  result.retired.push(show(keep))
  if (!QUIET) console.log(`✓ 旧目录退役 → ${show(keep)}`)
}

// 5) 记录
mkdirSync(join(HOME, '.dae'), { recursive: true })
writeFileSync(join(HOME, '.dae/update_check_at'), new Date().toISOString())
mkdirSync(join(HOME, '.dae/update-log'), { recursive: true })
const log = join(HOME, '.dae/update-log', `${version}-${TODAY}-${Date.now()}.json`)
writeFileSync(log, JSON.stringify({ at: new Date().toISOString(), version, install: show(install), ...result }, null, 2) + '\n')

console.log('')
console.log(`完成 v${version}  ${bad ? '（有校验失败）' : ''}`)
console.log(`  新增 ${result.added.length}｜覆盖 ${result.replaced.length}｜跳过未变 ${result.skipped.length}｜冲突 ${result.conflicts.length}`)
if (result.clients.length) console.log(`  客户数据 ${result.clients.reduce((a, c) => a + c.files, 0)} 个文件已搬好并核对，原件在备份`)
if (result.retired.length) console.log(`  旧目录已退役 ${result.retired.length} 个`)
if (result.conflicts.length) console.log('  需人工处理：' + result.conflicts.join('；'))
console.log(`  日志 ${show(log)}`)
