import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// As leituras do Início (Mesa da família, lote 2) num processo próprio: os dublês dos módulos do
// servidor não vazam para os outros arquivos. Os casos moram em `fixtures/home-server.fixture.ts`.
test('as leituras do Início, cada uma em melhor esforço', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/home-server.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('12 pass')
  expect(code).toBe(0)
}, 60_000)
