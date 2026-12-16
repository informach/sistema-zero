import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
// Só o tipo (apagado na execução): liga a página ao alcance estático dos testes
// (`bun run test:reachability`), que não segue o processo filho.
import type { CriancaRead } from '../src/server/crianca'

/** As quatro saídas de `readChildPage`, todas provadas no processo filho. */
const SAIDAS: readonly CriancaRead['kind'][] = ['ok', 'login', 'fora', 'indisponivel']

// As leituras da página da criança (Mesa da família, lote 3) num processo próprio: os dublês dos
// módulos do servidor não vazam para os outros arquivos. Os casos moram em
// `fixtures/crianca-server.fixture.ts`.
test('as leituras da página da criança, só a aba aberta e cada uma em melhor esforço', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/crianca-server.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('14 pass')
  expect(SAIDAS).toHaveLength(4)
  expect(code).toBe(0)
}, 60_000)
