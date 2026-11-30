import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, posix, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
function json(root, relative) {
  return JSON.parse(readFileSync(resolve(root, relative), 'utf8'))
}
function git(reference, ...args) {
  return execFileSync('git', args, { cwd: reference })
}

export function verifyFixtureSource(reference, sourceCommit, packageName, source) {
  const imports = [...source.matchAll(/from\s+['"](\.\.\/\.\.\/src\/[^'"]+)['"]/g)]
  assert(imports.length > 0, 'A fixture precisa usar componentes reais da main.')
  for (const match of imports) {
    const base = posix.normalize(posix.join('packages', packageName, 'tests/fixtures', match[1]))
    assert(base.startsWith(`packages/${packageName}/src/`))
    const paths = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]
    const exists = paths.some(
      (path) => git(reference, 'ls-tree', sourceCommit, '--', path).length > 0,
    )
    assert(exists, `Componente ausente na main congelada: ${base}`)
  }
  return imports.length
}

/** Inspects stored evidence against actual source blobs; never contacts providers or writes data. */
export function inspectBaseline({ root = defaultRoot, reference = root, manifest: supplied } = {}) {
  const manifest = supplied ?? json(root, 'docs/implantacao/fase-1/baseline-revisao.json')
  assert.equal(manifest.sourceRef, 'origin/main')
  assert.match(manifest.sourceCommit, /^[a-f0-9]{40}$/)
  assert.equal(manifest.stagingInspected, true, 'O adendo exige a staging dos lotes1–19.')
  const changed = git(
    reference,
    'diff',
    '--name-only',
    manifest.previousMainCommit,
    manifest.sourceCommit,
  )
    .toString()
    .trim()
    .split('\n')
    .filter(Boolean)
    .sort()
  assert.deepEqual(
    manifest.mainChanges.map((row) => row.path).sort(),
    changed,
    'Toda mudança da main deve estar classificada.',
  )
  for (const row of manifest.mainChanges) {
    assert(row.group && row.integrationTask && row.decision)
    assert(
      ['same_content', 'pending_integration', 'diverged_review_required'].includes(
        row.relationship,
      ),
    )
    assert.equal(
      digest(git(reference, 'show', `${manifest.sourceCommit}:${row.path}`)),
      row.observedMainSha256,
      row.path,
    )
  }
  for (const row of manifest.visualSources)
    assert.equal(
      digest(git(reference, 'show', `${manifest.sourceCommit}:${row.path}`)),
      row.sourceSha256,
      row.path,
    )
  for (const row of manifest.documentSources) {
    const file = resolve(root, row.path)
    assert(file.startsWith(resolve(root) + sep), 'Referência documental fora do workspace.')
    assert.equal(digest(readFileSync(file)), row.sha256, row.path)
  }
  for (const [name, packageName] of [
    ['kids', 'community-kids'],
    ['community', 'community'],
  ])
    verifyFixtureSource(
      reference,
      manifest.sourceCommit,
      packageName,
      readFileSync(resolve(root, `scripts/proposta/baseline-visual/${name}.tsx`), 'utf8'),
    )
  const production = json(root, 'docs/implantacao/fase-1/inventario-producao.json')
  assert.equal(production.mode, 'read-only')
  assert.equal(production.environmentId, '19c212a5-85c0-493c-9630-a7a0569e8412')
  const rights = production.records.members.results[1]
  assert(rights.length > 0 && rights.every((row) => Number.isInteger(row.count) && row.count > 0))
  const resources = json(root, 'docs/implantacao/fase-1/inventario-recursos.json')
  assert.equal(resources.mode, 'read-only')
  assert.equal(resources.transactionReadOnly, 'on')
  assert.equal(resources.environmentId, production.environmentId)
  const live = resources.resourceCounts.filter((row) => row.schema === 'members')
  assert(live.length > 0 && live.every((row) => row.table.startsWith('live_') && row.records === 0))
  assert(resources.directionClarification.arquipelago.includes('equipe admin'))
  const observation = resources.pythonObjectObservation
  assert.equal(
    Object.values(observation.counts).reduce((sum, count) => sum + count, 0),
    observation.registeredCommittedProjects,
  )
  assert.equal(observation.counts.python, 0)
  assert.equal(observation.counts.unreadable, 0)
  assert.equal(observation.counts.hash_mismatch, 0)
  return {
    ref: manifest.sourceRef,
    sourceCommit: manifest.sourceCommit,
    stagingInspected: manifest.stagingInspected,
    productionRightsInventoried: true,
    classifiedMainFiles: changed.length,
    visualSourceFiles: manifest.visualSources.length,
    // Source/evidence integrity is not human UX acceptance or final release qualification.
    evidenceScope: 'baseline_integrity_only',
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(
    JSON.stringify(
      inspectBaseline({ reference: process.env.BASELINE_REFERENCE_ROOT ?? defaultRoot }),
      null,
      2,
    ),
  )
