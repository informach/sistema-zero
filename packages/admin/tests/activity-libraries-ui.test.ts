import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('bibliotecas: autoria, prévia, revisão, publicação, material e retirada em processo isolado', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/activity-libraries-ui.tsx'],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      stdout: 'pipe',
      stderr: 'pipe',
    },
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
}, 30_000)

test('FAM27: complete authoring pagination, selection and late ACK in isolated production UI', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/activity-authoring-pagination-ui.tsx'],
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
}, 30_000)
