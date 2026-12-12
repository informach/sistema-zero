import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('teste interativo da equipe: autorização, projeção, limites e conferência privada isoladas', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--conditions=react-server',
      'test',
      './tests/fixtures/activity-try-handlers.ts',
    ],
    { cwd: fileURLToPath(new URL('..', import.meta.url)), stdout: 'pipe', stderr: 'pipe' },
  )
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exitCode, output: exitCode === 0 ? '' : stdout + stderr }).toEqual({
    exitCode: 0,
    output: '',
  })
}, 30000)

test('o teste da equipe não empacota o avaliador nem os catálogos privados no cliente', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', './tests/fixtures/activity-try-bundle.ts'],
    { cwd: fileURLToPath(new URL('..', import.meta.url)), stdout: 'pipe', stderr: 'pipe' },
  )
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exitCode, output: exitCode === 0 ? '' : stdout + stderr }).toEqual({
    exitCode: 0,
    output: '',
  })
}, 30000)
