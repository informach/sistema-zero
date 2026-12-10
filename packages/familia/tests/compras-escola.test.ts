import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// Lote D1, revisão: a fonte Escola em Conta › Compras com o shell falso, num processo próprio (o dublê
// do shell não vaza para os outros arquivos). Os casos moram em `fixtures/compras-escola.fixture.tsx`.
test('Conta › Compras: a composição da fonte Escola e a página que não espera a escola', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/compras-escola.fixture.tsx'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('4 pass')
  expect(code).toBe(0)
}, 30_000)
