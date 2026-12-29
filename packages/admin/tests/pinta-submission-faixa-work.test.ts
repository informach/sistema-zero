import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('o trabalho da faixa no desenho entregue (dublês do editor num processo à parte)', async () => {
  // Os mocks do Bun valem para o processo inteiro: o editor e a leitura de verdade ficam intactos
  // nos outros testes, qualquer que seja a ordem.
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/pinta-submission-faixa-work.fixture.tsx'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [output, errors, status] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(status, output + errors).toBe(0)
  expect(errors).toContain('2 pass')
}, 30_000)
