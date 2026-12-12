import { expect, test } from 'bun:test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pythonSdkFixture } from '../../core/tests/fixtures/python-sdk'
import { pythonDistributionFixture } from './python-distribution-fixture'
import { runPythonNativeProof } from './python-native-proof'

test('private SDK coordinator preserves SQL/retirement/cleanup across restart and concurrent cancellation', async () => {
  expect(process.env.GITHUB_ACTIONS).toBe('true')
  const directory = resolve(
    import.meta.dirname,
    '../../../.cache/studio-python-l0/sdk-job',
    crypto.randomUUID(),
  )
  await mkdir(directory, { recursive: true })
  const runtime = await pythonDistributionFixture({ missions: true, playtest: true })
  const selection = {
    profileId: runtime.deployment.release.profileId,
    releaseId: runtime.deployment.release.releaseId,
    manifestSha256: runtime.deployment.release.manifestSha256,
  }
  const fixtures = Object.fromEntries(
    await Promise.all(
      ['happy', 'prestart', 'cleanup', 'lost', 'race', 'revoked', 'expiry'].map(async (name) => [
        name,
        await pythonSdkFixture(selection, name === 'happy'),
      ]),
    ),
  )
  const worker = resolve(import.meta.dirname, 'fixtures/python-sdk-job-worker.ts'),
    seed = resolve(directory, 'seed.json'),
    config = resolve(directory, 'wrangler.json')
  await Bun.write(seed, JSON.stringify(fixtures))
  await Bun.write(
    config,
    JSON.stringify({
      name: 'python-private-sdk-proof',
      main: worker,
      compatibility_date: '2026-07-01',
      compatibility_flags: ['nodejs_compat'],
      vars: {
        INTERNAL_TOKEN: 'sdk-proof-only',
        STUDIO_PYTHON_DISTRIBUTIONS_SHA256: '1'.repeat(64),
        TEST_SEED: JSON.stringify({
          deployment: runtime.deployment,
          contents: Object.fromEntries(
            [...runtime.contents].map(([file, bytes]) => [file, [...bytes]]),
          ),
        }),
      },
      durable_objects: { bindings: [{ class_name: 'SdkJobProbe', name: 'PythonSdkCurationJobs' }] },
      migrations: [{ new_sqlite_classes: ['SdkJobProbe'], tag: 'v1' }],
    }),
  )
  const stdout = await runPythonNativeProof({
    directory,
    worker,
    seed,
    config,
    driver: resolve(import.meta.dirname, 'fixtures/python-sdk-job-workerd.cjs'),
    timeoutMs: 80000,
  })
  expect(stdout).toContain('"verified":true')
  expect(stdout).toContain('"cases":7')
  expect(stdout).toContain('"nativeSql":true')
}, 85000)
