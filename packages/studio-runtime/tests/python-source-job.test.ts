import { expect, test } from 'bun:test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pythonSourceFixture } from '../../core/tests/fixtures/python-source'
import { pythonDistributionFixture } from './python-distribution-fixture'

test('real workerd RPC and SQLite preserve private source lifecycle, cancellation, receipts and cleanup alarms across reset', async () => {
  const directory = resolve(
    import.meta.dirname,
    '../../../.cache/studio-python-l0/source-job',
    crypto.randomUUID(),
  )
  await mkdir(directory, { recursive: true })
  const runtime = await pythonDistributionFixture({ sourceAnalysis: true })
  const selection = {
    profileId: runtime.deployment.release.profileId,
    releaseId: runtime.deployment.release.releaseId,
    manifestSha256: runtime.deployment.release.manifestSha256,
  }
  const fixtures = Object.fromEntries(
    await Promise.all(
      ['happy', 'prestart', 'cleanup', 'race', 'lost'].map(async (name) => {
        const f = await pythonSourceFixture(
          selection,
          name === 'happy' ? { extraAssets: 180, sourceBytes: 1024 * 1024 } : {},
        )
        return [name, { ...f, data: [...f.data] }]
      }),
    ),
  )
  const worker = resolve(import.meta.dirname, 'fixtures/python-source-job-worker.ts'),
    config = resolve(directory, 'wrangler.json'),
    seed = resolve(directory, 'seed.json')
  await Bun.write(seed, JSON.stringify(fixtures))
  await Bun.write(
    config,
    JSON.stringify({
      name: 'python-private-source-proof',
      main: worker,
      compatibility_date: '2026-07-01',
      compatibility_flags: ['nodejs_compat'],
      vars: {
        STUDIO_PYTHON_DISTRIBUTIONS_SHA256: '1'.repeat(64),
        INTERNAL_TOKEN: 'source-proof-only',
        TEST_SEED: JSON.stringify({
          deployment: runtime.deployment,
          contents: Object.fromEntries(
            [...runtime.contents].map(([path, bytes]) => [path, [...bytes]]),
          ),
        }),
      },
      durable_objects: {
        bindings: [{ class_name: 'SourceJobProbe', name: 'PythonSourceAnalysisJobs' }],
      },
      migrations: [{ new_sqlite_classes: ['SourceJobProbe'], tag: 'v1' }],
    }),
  )
  const child = Bun.spawn(
    [
      process.env.STUDIO_PYTHON_TEST_NODE ?? 'node',
      resolve(import.meta.dirname, 'fixtures/python-source-job-workerd.cjs'),
      worker,
      seed,
      config,
    ],
    {
      cwd: resolve(import.meta.dirname, '..'),
      windowsHide: true,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        ...process.env,
        WRANGLER_SEND_METRICS: 'false',
        WRANGLER_LOG_PATH: resolve(directory, 'wrangler.log'),
      },
    },
  )
  const timer = setTimeout(() => child.kill(), 45000)
  try {
    const [exit, stdout, stderr] = await Promise.all([
      child.exited,
      Bun.readableStreamToText(child.stdout),
      Bun.readableStreamToText(child.stderr),
    ])
    await Bun.write(resolve(directory, 'result.json'), JSON.stringify({ exit, stdout, stderr }))
    if (exit !== 0) throw new Error(`Private source lifecycle proof failed: ${stdout}${stderr}`)
    expect(stdout).toContain('"verified":true')
    expect(stdout).toContain('"resetPreserved":true')
    expect(stdout).toContain('"cleanupRetry":true')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 50000)
