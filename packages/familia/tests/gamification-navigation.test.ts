import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('o progresso do adulto acompanha navegação e prêmios com o roteador real', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      './tests/fixtures/gamification-navigation.fixture.tsx',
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
