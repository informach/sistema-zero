import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Remote, disposable feasibility rehearsal. Never pushes, chooses conflict sides or contacts providers.
const inventory = JSON.parse(
  readFileSync('output/objectives-production-inventory/inventory.json', 'utf8'),
)
const validSha = /^[a-f0-9]{40}$/
for (const value of [inventory.production, inventory.featureBase, inventory.candidate])
  assert(validSha.test(value ?? ''))
assert(process.env.GITHUB_ACTIONS === 'true' && process.env.RUNNER_TEMP)
const git = (args, cwd = process.cwd()) =>
  execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60_000,
  })
const directory = join(process.env.RUNNER_TEMP, 'objectives-production-backport')
git(['worktree', 'add', '--detach', '--no-checkout', directory, inventory.production])
git(['sparse-checkout', 'init', '--cone'], directory)
git(['sparse-checkout', 'set', 'scripts', '.github', '.railway'], directory)
git(['checkout', '--detach', inventory.production], directory)
git(['config', 'user.name', 'Objetivos — ensaio descartável'], directory)
git(['config', 'user.email', 'noreply@invalid.example'], directory)
const commits = git([
  'log',
  '--reverse',
  '--first-parent',
  '--no-merges',
  '--format=%H',
  `${inventory.featureBase}..${inventory.candidate}`,
])
  .trim()
  .split('\n')
  .filter(Boolean)
assert(commits.length > 0 && commits.length < 1500)
const applied = []
let conflict
for (const commit of commits) {
  assert(validSha.test(commit))
  const result = spawnSync(
    'git',
    ['-c', 'core.fsmonitor=false', 'cherry-pick', '--no-commit', commit],
    {
      cwd: directory,
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
      timeout: 60_000,
    },
  )
  if (result.error) throw result.error
  if (result.status === 0) {
    applied.push(commit)
    continue
  }
  const files = git(['diff', '--name-only', '--diff-filter=U', '-z'], directory)
    .split('\0')
    .filter(Boolean)
  if (result.status !== 1 || !files.length)
    throw new Error(`Backport probe Git failure ${result.status}, not a content conflict`)
  conflict = {
    commit,
    subject: git(['show', '-s', '--format=%s', commit]).trim(),
    files,
  }
  break
}
const output = 'output/objectives-production-backport'
mkdirSync(output, { recursive: true })
const report = {
  rehearsalOnly: true,
  productionMutated: false,
  remoteBranchesMutated: false,
  conflictSideChosen: false,
  production: inventory.production,
  candidate: inventory.candidate,
  featureBase: inventory.featureBase,
  totalDirectCommits: commits.length,
  appliedCommits: applied.length,
  status: conflict ? 'MANUAL_REVIEW_REQUIRED' : 'APPLIED_NOT_QUALIFIED',
  conflict,
}
writeFileSync(`${output}/receipt.json`, `${JSON.stringify(report, null, 2)}\n`)
if (conflict) {
  writeFileSync(`${output}/conflicts.patch`, git(['diff', '--cc'], directory))
} else {
  writeFileSync(`${output}/backport.patch`, git(['diff', '--binary', 'HEAD'], directory))
}
console.log(JSON.stringify(report))
