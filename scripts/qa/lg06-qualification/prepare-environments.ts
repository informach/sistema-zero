if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Prepare only in GitHub Actions')
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { canonicalJson } from '../../../packages/core/src/creations'
import { packageStudioAuthoringPolicy } from '../../../packages/members/scripts/package-studio-authoring-policy'
import { preparePythonPromotion } from '../../../packages/studio-runtime/scripts/python-promotion-plan'

const directory = resolve('.cache/lg06/qualified')
const receipt = JSON.parse(await readFile(directory + '/receipt.json', 'utf8'))
const pins = JSON.parse(await readFile('scripts/qa/lg06-qualification/diagnostics.json', 'utf8'))
assert.equal(receipt.distributionSha256, pins.distribution)
assert.equal(receipt.manifestSha256, pins.manifest)
const summary = []
for (const environment of ['staging', 'production'] as const) {
  const base = 'scripts/qa/lg06-qualification/baselines/' + environment
  const baseline = JSON.parse(await readFile(base + '-configuration.json', 'utf8'))
  const observation = JSON.parse(await readFile(base + '-receipt.json', 'utf8'))
  assert.equal(observation.readOnly, true)
  const output = resolve('.cache/lg06/promotion/' + environment)
  await mkdir(output, { recursive: true })
  const input = {
    version: 1, environment,
    target: {
      accountId: 'bcc0f2d44140e05b69152cba326132f8',
      bucketName: 'sistemazero-studio-artifacts' + (environment === 'staging' ? '-staging' : ''),
      runtimeOrigin: baseline.previewOrigin,
      parentOrigins: baseline.worker.parentOrigins,
    },
    distribution: { directory: directory + '/python/' + pins.distribution, sha256: pins.distribution },
    release: { profileId: 'python-browser', releaseId: '2026-11-28-cenarios-1', capabilities: ['edit', 'execute', 'pause', 'publish', 'export-source', 'python-repl', 'assist'] },
    baseline,
  }
  const plan = await preparePythonPromotion(input)
  assert.equal(plan.deployment.release.manifestSha256, pins.manifest)
  assert.equal(plan.configuration.members.releases.filter(x => x.status === 'active' && x.runtime.profileId === 'python-browser').length, 1)
  assert.equal(plan.configuration.worker.deployments.filter(x => x.status === 'active' && x.deployment.release.profileId === 'python-browser').length, 1)
  for (const old of baseline.members.catalog.releases) assert.ok(plan.configuration.members.catalog.releases.some(x => canonicalJson(x) === canonicalJson(old)))
  assert.equal(canonicalJson(plan.configuration.frameOrigins), canonicalJson(baseline.frameOrigins), 'Unexpected CSP changes')
  assert.equal(plan.configuration.previewOrigin, baseline.previewOrigin)
  const policyPath = output + '/members-policy.json'
  const formattedPolicy = execFileSync('bun', ['x', '--no-install', 'biome', 'format', '--stdin-file-path=packages/members/src/infrastructure/config/studio-authoring-catalogs/lg06.json'], { input: JSON.stringify(JSON.parse(canonicalJson(plan.configuration.members)), null, 2) + '\n' })
  await writeFile(policyPath, formattedPolicy)
  const packaged = await packageStudioAuthoringPolicy(policyPath)
  for (const [name, value] of Object.entries({ input, plan, 'worker-bindings': plan.workerBindings, hosts: plan.configuration.hosts })) await writeFile(output + '/' + name + '.json', JSON.stringify(value, null, 2) + '\n')
  summary.push({ environment, baselineObservation: observation, planSha256: plan.planSha256, configurationSha256: plan.configurationSha256, membersPolicySha256: packaged.sha256, workerCatalog: plan.workerCatalog, workerBindings: plan.workerBindings, distribution: pins.distribution, manifest: pins.manifest, preservedReleases: baseline.members.catalog.releases.length, source: pins.candidate, productionWrites: false })
}
const out = '.cache/lg06/promotion'
await writeFile(out + '/receipt.json', JSON.stringify({ workflow: Number(process.env.GITHUB_RUN_ID), workflowSource: process.env.GITHUB_SHA, executionLocation: 'GitHub Actions', environments: summary }, null, 2) + '\n')
execFileSync('git', ['add', '--intent-to-add', '--', 'packages/members/src/infrastructure/config/studio-authoring-catalogs'])
const patch = execFileSync('git', ['diff', '--binary', '--full-index', '--', 'packages/members/src/infrastructure/config/studio-authoring-catalogs'], { maxBuffer: 8e6 })
await writeFile(out + '/catalogs.patch', patch)
execFileSync('git', ['apply', '--reverse', '--check', out + '/catalogs.patch'])
console.log(JSON.stringify(summary.map(x => ({ environment: x.environment, policy: x.membersPolicySha256, worker: x.workerCatalog.sha256, manifest: x.manifest }))))
