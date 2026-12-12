import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { StudioAuthoringCatalogSchema } from '@sistemazero/core/studio/authoring-catalog'
import { preparePythonPromotion } from './python-promotion-plan'
import { uploadPythonPromotion } from './python-promotion-r2'

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/** The baseline file comes from the pinned R2 key, never a browser or request.
 * All assembly and complete byte verification precede the optional upload connection.
 */
async function main() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  const [environment, command] = process.argv.slice(2)
  assert(['production', 'staging'].includes(environment ?? ''))
  assert(['prepare', 'upload'].includes(command ?? '') && process.argv.length === 4)
  const descriptor = JSON.parse(
    await readFile(`scripts/release/objectives-python-compiler-${environment}.json`, 'utf8'),
  )
  assert.equal(descriptor.environment, environment)
  const beforeBytes = await readFile(`qualified/${environment}-before.json`)
  assert.equal(digest(beforeBytes), descriptor.beforeSha256)
  const memberBytes = await readFile(
    `packages/members/src/infrastructure/config/studio-authoring-catalogs/${descriptor.afterPolicySha256}.json`,
  )
  assert.equal(digest(memberBytes), descriptor.afterPolicySha256)
  const members = StudioAuthoringCatalogSchema.parse(JSON.parse(memberBytes.toString('utf8')))
  const privatePolicies = members.releases.filter((r) => r.purpose === 'source-analysis')
  assert.equal(privatePolicies.length, 1)
  assert.equal(privatePolicies[0]!.runtime.manifestSha256, descriptor.compilerManifestSha256)
  members.releases = members.releases.filter((r) => r.purpose !== 'source-analysis')
  members.catalog.releases = members.catalog.releases.filter(
    (r) => r.profileId !== 'python-objective-compiler',
  )
  members.catalog.profiles = members.catalog.profiles.filter(
    (r) => r.id !== 'python-objective-compiler',
  )
  const plan = await preparePythonPromotion({
    version: 1,
    purpose: 'source-analysis',
    environment,
    target: descriptor.target,
    distribution: {
      directory: resolve(`qualified/python/${descriptor.distributionSha256}`),
      sha256: descriptor.distributionSha256,
    },
    release: {
      profileId: 'python-objective-compiler',
      releaseId: '2026-12-12-1',
      capabilities: ['execute'],
    },
    baseline: {
      worker: JSON.parse(beforeBytes.toString('utf8')),
      members,
      hosts: descriptor.hosts,
      previewOrigin: descriptor.target.runtimeOrigin,
      frameOrigins: descriptor.frameOrigins,
    },
  })
  assert.equal(plan.planSha256, descriptor.planSha256)
  assert.equal(plan.workerCatalog.sha256, descriptor.afterSha256)
  assert.equal(
    await sha256Hex(canonicalJson(plan.configuration.members)),
    descriptor.afterPolicySha256,
  )
  assert.equal(plan.markerSha256, descriptor.markerSha256)
  const receipt =
    command === 'upload'
      ? await uploadPythonPromotion(plan, descriptor.planSha256)
      : { prepared: true, planSha256: plan.planSha256, environment, uploaded: false }
  await writeFile(
    `qualified/${environment}-compiler-receipt.json`,
    JSON.stringify(receipt, null, 2),
  )
  console.log(JSON.stringify(receipt))
}
try {
  await main()
} catch {
  // SDK diagnostics may contain credentials; neither errors nor provider bodies enter logs.
  console.error(
    'Compilador não publicado. Confira integridade, plano e acesso; nenhum catálogo foi ativado.',
  )
  process.exitCode = 1
}
