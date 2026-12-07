import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/**
 * Lote K (K6) e revisão do C2: o "Sair" do tablet da escola, num processo próprio.
 *
 * Os testes do relógio usam o relógio falso do Bun. No processo único da suíte do Kids, rodando ao
 * lado de outro pacote no CI, o primeiro deles parou duas vezes em quatro rodadas logo depois de
 * montar a página, sem nenhum erro, e o relógio parado derrubava os seguintes. Sozinho (180/180) e
 * na mesma sequência de arquivos aqui, nunca parou. Como em `school-tablet-pages`, o arquivo roda
 * isolado: o estado global que os arquivos anteriores deixam no processo não chega ao relógio falso.
 */
test('o "Sair" do tablet da escola e o relógio do crachá', async () => {
  const child = Bun.spawn([process.execPath, 'test', './tests/fixtures/school-exit.fixture.tsx'], {
    cwd: resolve(import.meta.dir, '..'),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, out + err).toBe(0)
}, 60_000)
