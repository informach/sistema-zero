import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
// Só o tipo (apagado na execução): liga a página ao alcance estático dos testes
// (`bun run test:reachability`), que não segue o processo filho.
import type { CriarRead } from '../src/server/criar'

/** As partes de `readCriar` provadas no processo filho. */
const PARTES: readonly (keyof CriarRead)[] = ['dados', 'previa', 'aquecerEstudio']

// As leituras de Criar e do Tema do mês (Mesa da família, lote 5) num processo próprio: os dublês
// dos módulos do servidor não vazam para os outros arquivos. Os casos moram em
// `fixtures/criar-server.fixture.ts`.
test('as leituras de Criar e do Tema do mês, cada uma em melhor esforço', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/criar-server.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('11 pass')
  expect(PARTES).toHaveLength(3)
  expect(code).toBe(0)
}, 60_000)
