import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// A soma das decisões do responsável (Mesa da família) num processo próprio: os dublês dos módulos
// do servidor não vazam para os outros arquivos. Os casos moram em
// `fixtures/pending-decisions-server.fixture.ts`.
test('a soma das decisões que esperam pelo responsável', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/pending-decisions-server.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('3 pass')
  expect(code).toBe(0)
}, 30_000)
