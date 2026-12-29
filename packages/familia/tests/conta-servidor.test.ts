import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import type { readConta } from '../src/server/conta'

test('a Conta consulta o saldo assim que sabe quais assistentes estão disponíveis', async () => {
  const fluxo: keyof NonNullable<Awaited<ReturnType<typeof readConta>>> = 'ai'
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/conta-servidor.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`Conta (${fluxo}): ${out}\n${err}`)
  expect(out + err).toContain('1 pass')
}, 60_000)
