import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { verifyStudioPythonDeployment } from '../../../packages/core/src/studio/python-runtime-distribution'
import { uploadPythonPromotion } from '../../../packages/studio-runtime/scripts/python-promotion-r2'
import type { RuntimeDistributionBucket } from '../../../packages/studio-runtime/src/python-distributions'
const { getPlatformProxy } = createRequire(new URL('../../../packages/studio-runtime/package.json', import.meta.url))('wrangler')

async function main() {
if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Upload only in GitHub Actions')
const mode = process.argv[2]
assert.ok(mode === 'preflight' || mode === 'upload')
const evidence = [
  { run: 46195427017, source: 'c1663bdb96530b85be10e57ff9b3a9a5d39b819d', names: ['prepare', 'scenarios', 'gallery', 'browser (pygame)', 'browser (pgzero)', 'browser (pinta-regional)'] },
  { run: 46197154019, source: '3029ee1d3e5e01be20a55416c4383dfb9144ba65', names: ['browser (pinta-2d)'] },
  { run: 46197517518, source: 'e1a3e3a3279b9323793e40b132572db20c815f0a', names: ['native-policy', 'browser (raylib)'] },
  { run: 46198163802, source: '6f266590aaf4eea08f57cdb65945bf8aa8219db6', names: ['full-scene'] },
]
async function api(path: string) {
  const response = await fetch('https://api.github.com/repos/informach/sistema-zero/' + path, { headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept: 'application/vnd.github+json' } })
  assert.equal(response.status, 200)
  return response.json()
}
for (const proof of evidence) {
  const run = await api('actions/runs/' + proof.run)
  assert.equal(run.head_sha, proof.source)
  assert.equal(run.run_attempt, 1)
  const jobs = await api('actions/runs/' + proof.run + '/jobs?per_page=100')
  for (const name of proof.names) assert.ok(jobs.jobs.some((job: { name: string; conclusion: string }) => job.name === name && job.conclusion === 'success'), 'Unqualified job: ' + name)
}
const preparation = JSON.parse(await readFile('.cache/lg06/promotion/receipt.json', 'utf8'))
assert.equal(preparation.workflow, 46197668114)
assert.equal(preparation.workflowSource, '78ff5f6557df00abcc70e9791b86bc96723a9cc3')
for (const target of ['staging', 'production'] as const) {
  const plan = JSON.parse(await readFile('.cache/lg06/promotion/' + target + '/plan.json', 'utf8'))
  const approved = preparation.environments.find((x: { environment: string }) => x.environment === target)
  assert.equal(plan.planSha256, approved.planSha256)
  assert.equal(plan.input.environment, target)
  assert.equal(plan.input.distribution.sha256, '6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31')
  assert.equal(plan.deployment.release.manifestSha256, 'cd2b449386dfcc7975b29faac0a378f8ce8c4daf222ce02e6de334e721a4a07e')
  if (mode === 'preflight') {
    console.log(JSON.stringify({ target, phase: 'native-binding-connect', runtime: process.versions.node }))
    await mkdir('.cache/lg06/preflight', { recursive: true })
    const configPath = new URL('../../../.cache/lg06/preflight/' + target + '.json', import.meta.url).pathname
    await writeFile(configPath, JSON.stringify({ name: 'sistemazero-python-runtime-promotion-' + target, account_id: plan.input.target.accountId, compatibility_date: '2026-07-01', r2_buckets: [{ binding: 'PYTHON_RUNTIME', bucket_name: plan.input.target.bucketName, remote: true }] }))
    const platform = await getPlatformProxy({ configPath, remoteBindings: true, persist: false, envFiles: [] })
    try {
      const object = await platform.env.PYTHON_RUNTIME.get('runtime-configs/' + approved.baselineObservation.workerSelector + '.json')
      assert.ok(object)
      try { assert.equal(Buffer.from(object.checksums.sha256).toString('hex'), approved.baselineObservation.workerSelector) }
      finally { await object.body.cancel() }
    } finally { await platform.dispose() }
    console.log(JSON.stringify({ target, phase: 'native-binding-readonly-passed' }))
    continue
  }
  console.log(JSON.stringify({ target, phase: 'canonical-immutable-upload-started', activationPerformed: false }))
  const verified = await verifyStudioPythonDeployment(plan.deployment)
  const expected = [
    ...plan.deployment.distribution.files.map((file: { path: string; bytes: number; sha256: string }) => ({ key: plan.prefix + 'files/' + file.path, bytes: file.bytes, sha256: file.sha256 })),
    { key: plan.prefix + 'complete.json', bytes: new TextEncoder().encode(verified.marker).byteLength, sha256: verified.markerSha256 },
    { key: plan.workerCatalog.key, bytes: plan.workerCatalog.bytes, sha256: plan.workerCatalog.sha256 },
  ]
  let verifiedObjects = 0
  const result = await uploadPythonPromotion(plan, approved.planSha256, async (configPath) => {
    const platform = await getPlatformProxy({ configPath, remoteBindings: true, persist: false, envFiles: [] })
    const native = platform.env.PYTHON_RUNTIME as RuntimeDistributionBucket
    return {
      env: { PYTHON_RUNTIME: native },
      async dispose() {
        try {
          for (const file of expected) {
            const object = await native.get(file.key)
            assert.ok(object, 'Missing immutable object')
            try {
              assert.equal(object.size, file.bytes)
              const checksum = object.checksums?.sha256
              assert.ok(checksum)
              assert.equal(Buffer.from(checksum).toString('hex'), file.sha256)
              verifiedObjects++
            } finally { await object.body.cancel() }
          }
        } finally { await platform.dispose() }
      },
    }
  })
  assert.equal(verifiedObjects, expected.length)
  await mkdir('.cache/lg06/upload', { recursive: true })
  await writeFile('.cache/lg06/upload/' + target + '.json', JSON.stringify({ ...result, verifiedObjects, nativeSha256Readback: true, activationPerformed: false, workflow: Number(process.env.GITHUB_RUN_ID), workflowSource: process.env.GITHUB_SHA, at: new Date().toISOString() }, null, 2) + '\n')
  console.log(JSON.stringify({ environment: target, verifiedObjects, activationPerformed: false }))
}
}
main().catch(() => { console.error('LG06 native binding operation failed; inspect the public phase, no activation performed.'); process.exit(1) })
