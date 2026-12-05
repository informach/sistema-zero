import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import { demoPrivateInitializationContext } from '../../scripts/activity-demo-private-context'

const values = {
  project: 'test-project',
  environment: 'staging',
  'environment-id': 'staging-id',
  'app-env': 'staging',
  'members-service': 'members-id',
  'members-deployment': 'members-deployment-id',
  'members-sha': 'a'.repeat(40),
  'family-service': 'family-id',
  'family-deployment': 'family-deployment-id',
  'family-sha': 'b'.repeat(40),
  'old-demo-writers': 'verified-stopped',
  'evidence-sha256': 'c'.repeat(64),
}
const args = Object.entries(values).map(([key, value]) => `--${key}=${value}`)
const runtime = {
  RAILWAY_PROJECT_ID: values.project,
  RAILWAY_ENVIRONMENT_NAME: values.environment,
  RAILWAY_ENVIRONMENT_ID: values['environment-id'],
  APP_ENV: values['app-env'],
  RAILWAY_SERVICE_ID: values['members-service'],
  RAILWAY_DEPLOYMENT_ID: values['members-deployment'],
  RAILWAY_GIT_COMMIT_SHA: values['members-sha'],
}

test('operator initialization requires exact actual runtime, no format-only or local fallback', () => {
  expect(demoPrivateInitializationContext(args, runtime).sha256.length).toBe(64)
  for (const key of Object.keys(runtime)) {
    expect(() =>
      demoPrivateInitializationContext(args, { ...runtime, [key]: 'wrong-runtime' }),
    ).toThrow('contexto de implantação real')
    expect(() => demoPrivateInitializationContext(args, { ...runtime, [key]: undefined })).toThrow(
      'contexto de implantação real',
    )
  }
  expect(() => demoPrivateInitializationContext(args, {})).toThrow()
})

test('real script refuses mismatched deployment BEFORE inspecting or connecting DATABASE_URL', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', './scripts/initialize-activity-demo-private.ts', ...args],
    {
      cwd: fileURLToPath(new URL('../../', import.meta.url)),
      env: {
        ...process.env,
        ...runtime,
        RAILWAY_PROJECT_ID: 'other-project',
        DATABASE_URL: 'THIS_IS_NOT_A_DATABASE_URL',
      },
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const timer = setTimeout(() => child.kill(), 10_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code).toBe(1)
    expect(stdout).toBe('')
    expect(stderr.includes('contexto de implantação real')).toBe(true)
    expect(stderr.includes('THIS_IS_NOT_A_DATABASE_URL')).toBe(false)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) {
      child.kill()
      await child.exited
    }
  }
})
