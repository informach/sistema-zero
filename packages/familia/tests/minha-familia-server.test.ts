import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// A leitura da visão geral de Minha família (Mesa da família, lote 3) num processo próprio: os
// dublês dos módulos do servidor não vazam para os outros arquivos. Os casos moram em
// `fixtures/minha-familia-server.fixture.ts`.
test('a visão geral da família, cada leitura em melhor esforço', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/minha-familia-server.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('6 pass')
  expect(code).toBe(0)
}, 60_000)
