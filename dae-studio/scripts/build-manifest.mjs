#!/usr/bin/env node
// 生成 / 校验 manifest.json
//
//   node scripts/build-manifest.mjs           # 重新生成清单
//   node scripts/build-manifest.mjs --check   # 只校验，不写文件；不一致或包内出现客户数据时报错退出
//
// 规则：
//   - framework     : 客户不用改的文件，更新时可直接覆盖
//   - user-editable : 客户可能按自己口径改的模板，更新时冲突要并列 .new，不静默覆盖
//   - 客户数据 client/、备份、zip、output 一律不进清单，出现即报错
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const MANIFEST = join(ROOT, 'manifest.json')

const SKIP_DIRS = new Set(['node_modules', '.git', 'output', 'local-tests', 'assets', '.backup'])
const SKIP_FILES = new Set(['manifest.json', '.DS_Store'])
const FORBIDDEN = [/^client(\/|$)/, /\.zip$/i, /^\.backup(\/|$)/, /^output(\/|$)/]

const OWNER = (rel) => {
  if (rel.startsWith('templates/')) return 'user-editable'
  if (rel.startsWith('references/') || rel.startsWith('evals/') || rel.startsWith('scripts/')) return 'framework'
  return 'framework'
}

const sha256 = (p) => createHash('sha256').update(readFileSync(p)).digest('hex')

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir).sort()) {
    const abs = join(dir, name)
    const rel = relative(ROOT, abs).split('\\').join('/')
    const st = statSync(abs)
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(name)) continue
      out.push(...walk(abs))
    } else {
      if (SKIP_FILES.has(name) || name.endsWith('.zip') || name.endsWith('.new')) continue
      out.push({ path: rel, bytes: st.size, sha256: sha256(abs), owner: OWNER(rel) })
    }
  }
  return out
}

// 先扫一遍包里有没有不该出现的东西
const problems = []
function scanForbidden(dir) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name)
    const rel = relative(ROOT, abs).split('\\').join('/')
    if (statSync(abs).isDirectory()) {
      if (SKIP_DIRS.has(name)) continue
      if (FORBIDDEN.some((re) => re.test(rel))) { problems.push(rel + '/'); continue }
      scanForbidden(abs)
    } else if (FORBIDDEN.some((re) => re.test(rel))) {
      problems.push(rel)
    }
  }
}
scanForbidden(ROOT)

const versionFile = existsSync(join(ROOT, 'VERSION')) ? readFileSync(join(ROOT, 'VERSION'), 'utf8').trim() : ''
const skill = readFileSync(join(ROOT, 'SKILL.md'), 'utf8')
const fmVersion = (skill.match(/^\s*dae-version:\s*(\S+)/m) || [])[1] || ''
const versionMismatch = versionFile !== fmVersion

const files = walk(ROOT)
const manifest = {
  name: 'dae-studio',
  schema: 1,
  version: versionFile,
  generated_at: new Date().toISOString().slice(0, 10),
  skill_metadata_version: fmVersion,
  user_data: {
    excludes: ['client/**', 'client/.backup/**'],
    note: '客户数据在包外；更新只替换 framework / 冲突处理 user-editable，永不写入 client。'
  },
  counts: {
    total: files.length,
    framework: files.filter((f) => f.owner === 'framework').length,
    user_editable: files.filter((f) => f.owner === 'user-editable').length
  },
  files
}

const fail = (msg) => {
  console.error('✗ ' + msg)
  process.exitCode = 1
}

if (problems.length) fail('包内出现不应打包的内容：' + problems.join('、'))
if (versionMismatch) fail(`VERSION (${versionFile || '空'}) 与 frontmatter dae-version (${fmVersion || '空'}) 不一致`)

if (CHECK) {
  if (!existsSync(MANIFEST)) {
    fail('manifest.json 不存在，先运行 node scripts/build-manifest.mjs')
  } else if (!process.exitCode) {
    const old = JSON.parse(readFileSync(MANIFEST, 'utf8'))
    const strip = (m) => (m.files || []).map((f) => `${f.path}:${f.sha256}:${f.owner}`).join('\n')
    if (old.version !== manifest.version) fail(`清单版本 ${old.version} 与 VERSION ${manifest.version} 不一致`)
    else if (strip(old) !== strip(manifest)) {
      const map = new Map((old.files || []).map((f) => [f.path, f.sha256]))
      const allChanged = manifest.files.filter((f) => map.get(f.path) !== f.sha256).map((f) => f.path)
      // 旁边有 .new 的，是客户保留的版本，等人工合并，不算失败
      const pending = allChanged.filter((p) => existsSync(join(ROOT, p + '.new')))
      const changed = allChanged.filter((p) => !pending.includes(p))
      const added = manifest.files.filter((f) => !map.has(f.path)).map((f) => f.path)
      const removed = [...map.keys()].filter((p) => !manifest.files.some((f) => f.path === p))
      if (pending.length) console.log(`· 待合并（客户保留版本，旁边有 .new）：${pending.join('、')}`)
      if (changed.length || added.length || removed.length) {
        fail('清单与文件不一致' + (changed.length ? `｜已改：${changed.join('、')}` : '') + (added.length ? `｜新增：${added.join('、')}` : '') + (removed.length ? `｜缺失：${removed.join('、')}` : ''))
      } else if (!process.exitCode) {
        console.log(`✓ 清单一致 · v${manifest.version} · ${files.length} 个文件（框架 ${manifest.counts.framework} / 可改模板 ${manifest.counts.user_editable}）`)
      }
    } else {
      console.log(`✓ 清单一致 · v${manifest.version} · ${files.length} 个文件（框架 ${manifest.counts.framework} / 可改模板 ${manifest.counts.user_editable}）`)
    }
  }
} else if (!process.exitCode) {
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
  console.log(`✓ 已生成 manifest.json · v${manifest.version} · ${files.length} 个文件（框架 ${manifest.counts.framework} / 可改模板 ${manifest.counts.user_editable}）`)
}
