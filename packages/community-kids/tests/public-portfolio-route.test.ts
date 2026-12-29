import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('BFF do portfólio protege viewer, documento e resposta privada em processo isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      './packages/community-kids/tests/fixtures/public-portfolio-route.fixture.ts',
    ],
    {
      cwd: resolve(import.meta.dir, '../../..'),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect(code, out + err).toBe(0)
}, 15000)
