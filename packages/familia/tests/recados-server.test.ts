import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
// Só o tipo (apagado na execução): liga a leitura ao alcance estático dos testes
// (`bun run test:reachability`), que não segue o processo filho.
import type { readRecados } from '../src/server/recados'

/** As partes da leitura provadas no processo filho. */
const PARTES: readonly (keyof Awaited<ReturnType<typeof readRecados>>)[] = [
  'itens',
  'cursor',
  'falhas',
  'novos',
]

// Mesa da família, lote 6: os dublês dos módulos do servidor ficam no processo filho e não vazam
// para os outros arquivos. Os casos moram em `fixtures/recados-server.fixture.ts`.
test('as leituras dos Recados, cada fonte em melhor esforço', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/recados-server.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('7 pass')
  expect(PARTES).toHaveLength(4)
  expect(code).toBe(0)
}, 60_000)
