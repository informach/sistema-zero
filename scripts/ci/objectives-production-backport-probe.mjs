import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

// Disposable rehearsal: only explicit, reviewed, blob-pinned conflict resolutions are admitted.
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
const resolutions = JSON.parse(
  readFileSync('scripts/release/objectives-backport-resolutions.json', 'utf8'),
)
assert(Array.isArray(resolutions))
const resolved = []
const exclusions = JSON.parse(
  readFileSync('scripts/release/objectives-production-exclusions.json', 'utf8'),
)
assert.equal(exclusions.production, inventory.production)
assert.equal(exclusions.candidate, inventory.candidate)
const excludedPaths = exclusions.files.map((file) => {
  assert.equal(
    git(['ls-tree', inventory.production, '--', file.path]).trim(),
    '',
    'Excluded integration already in production',
  )
  assert.equal(git(['rev-parse', `${inventory.candidate}:${file.path}`]).trim(), file.candidateBlob)
  return file.path
})
const excludedTouches = new Set(
  git([
    'log',
    '--format=%H',
    `${inventory.featureBase}..${inventory.candidate}`,
    '--',
    ...excludedPaths,
  ])
    .trim()
    .split('\n'),
)
const deferredAbsentIntegrations = []
// Reviewed outputs of validation-profile.ts. The reconstructed source must regenerate
// them on GitHub before any build/image qualification; an intermediate hash is no proof.
const generatedOutputs = new Set([
  ...[
    'validation-profile.json',
    'portable-path.generated.mjs',
    'python-playtest.generated.mjs',
    'python-sdk-curation.generated.mjs',
    'python-source-analysis.generated.mjs',
    'execution-observation.generated.mjs',
    'click-target.generated.mjs',
    'scene3d-pro.generated.mjs',
  ].map((name) => `packages/studio-runtime/runtime/${name}`),
  'packages/studio/src/three/scene3dProRuntime.generated.ts',
  'packages/studio/src/three/scene3dRuntime.generated.ts',
  'packages/pinta/src/export/phaser/regionPlayer.generated.ts',
])
// Historical integration notes must be rewritten for the actual production package,
// retaining the production certificate/migration notes rather than unrelated Family chapters.
const documentationOutputs = new Set([
  'packages/core/CLAUDE.md',
  'packages/members/CLAUDE.md',
  'docs/superpowers/plans/2026-12-06-objetivos-semanticos.md',
])
const deferredGenerated = []
const deferredDocumentation = []
let conflict
let currentCommit
const output = 'output/objectives-production-backport'
mkdirSync(output, { recursive: true })
process.on('uncaughtExceptionMonitor', (error) => {
  writeFileSync(
    `${output}/technical-failure.json`,
    `${JSON.stringify(
      {
        rehearsalOnly: true,
        productionMutated: false,
        currentCommit,
        appliedCommits: applied.length,
        message: error.message.slice(0, 500),
      },
      null,
      2,
    )}\n`,
  )
})
for (const commit of commits) {
  currentCommit = commit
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
  if (excludedTouches.has(commit)) {
    git(['rm', '--force', '--ignore-unmatch', '--sparse', '--', ...excludedPaths], directory)
    deferredAbsentIntegrations.push(commit)
  }
  if (result.status === 0) {
    applied.push(commit)
    continue
  }
  let files = git(['diff', '--name-only', '--diff-filter=U', '-z'], directory)
    .split('\0')
    .filter(Boolean)
  if (result.status === 1 && !files.length && excludedTouches.has(commit)) {
    git(['cherry-pick', '--quit'], directory)
    applied.push(commit)
    continue
  }
  if (result.status !== 1 || !files.length)
    throw new Error(`Backport probe Git failure ${result.status}, not a content conflict`)
  const deferredFiles = files.filter(
    (file) => generatedOutputs.has(file) || documentationOutputs.has(file),
  )
  if (deferredFiles.length) {
    for (const file of deferredFiles) {
      const source = git(['show', `:2:${file}`], directory)
      const destination = join(directory, file)
      mkdirSync(dirname(destination), { recursive: true })
      writeFileSync(destination, source)
      git(['add', '--sparse', '--', file], directory)
    }
    const generated = deferredFiles.filter((file) => generatedOutputs.has(file))
    const documentation = deferredFiles.filter((file) => documentationOutputs.has(file))
    if (generated.length) deferredGenerated.push({ commit, files: generated })
    if (documentation.length) deferredDocumentation.push({ commit, files: documentation })
    files = files.filter((file) => !deferredFiles.includes(file))
    if (!files.length) {
      git(['cherry-pick', '--quit'], directory)
      applied.push(commit)
      continue
    }
  }
  const reviewed = resolutions.filter((item) => item.commit === commit)
  assert(reviewed.length < 2, 'Duplicate resolution')
  if (reviewed.length === 1) {
    const resolution = reviewed[0]
    assert.deepEqual(
      resolution.files.map((file) => file.path).sort(),
      [...files].sort(),
      'Conflict set changed: review again',
    )
    for (const file of resolution.files) {
      assert(
        typeof file.path === 'string' &&
          !file.path.startsWith('/') &&
          !file.path.split('/').includes('..') &&
          validSha.test(file.sourceBlob),
      )
      assert(file.sourceKind === undefined || file.sourceKind === 'conflict')
      const actualBlob =
        file.sourceKind === 'conflict'
          ? git(['hash-object', '--', file.path], directory).trim()
          : git(['rev-parse', `:2:${file.path}`], directory).trim()
      assert.equal(actualBlob, file.sourceBlob)
      assert(file.replacementBlob === undefined || validSha.test(file.replacementBlob))
      assert(
        (file.replacementBlob === undefined && Array.isArray(file.substitutions)) ||
          (file.replacementBlob !== undefined && file.substitutions === undefined),
        'Resolution must have exactly one reviewed transformation',
      )
      let source =
        file.sourceKind === 'conflict'
          ? readFileSync(join(directory, file.path), 'utf8')
          : git(['show', file.replacementBlob ?? `:2:${file.path}`], directory)
      for (const substitution of file.substitutions ?? []) {
        assert.equal(source.split(substitution.before).length, 2, 'Reviewed hunk must match once')
        source = source.replace(substitution.before, substitution.after)
      }
      assert(!/^(<<<<<<<|=======|>>>>>>>)/m.test(source), 'Unresolved marker in reviewed result')
      const destination = join(directory, file.path)
      mkdirSync(dirname(destination), { recursive: true })
      writeFileSync(destination, source)
      git(['add', '--sparse', '--', file.path], directory)
    }
    assert.equal(git(['diff', '--name-only', '--diff-filter=U'], directory).trim(), '')
    git(['cherry-pick', '--quit'], directory)
    resolved.push({ commit, files, reason: resolution.reason })
    applied.push(commit)
    continue
  }
  conflict = {
    commit,
    subject: git(['show', '-s', '--format=%s', commit]).trim(),
    files,
    details: files.map((path) => ({
      path,
      indexEntries: git(['ls-files', '--unmerged', '--', path], directory).trim(),
      conflictBlob: existsSync(join(directory, path))
        ? git(['hash-object', '--', path], directory).trim()
        : null,
    })),
  }
  break
}
const report = {
  rehearsalOnly: true,
  productionMutated: false,
  remoteBranchesMutated: false,
  unreviewedConflictSideChosen: false,
  reviewedResolutions: resolved,
  deferredGenerated,
  deferredDocumentation,
  deferredAbsentIntegrations: { ...exclusions, commits: deferredAbsentIntegrations },
  requiresRemoteGenerationBeforeQualification: true,
  requiresDocumentationReconciliationBeforeRelease: true,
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
