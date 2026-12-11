import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('o documento do Início permite ler o tempo do filho e continua preso à sessão original', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      './tests/fixtures/home-document-session.fixture.tsx',
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(code).toBe(0)
}, 20_000)
