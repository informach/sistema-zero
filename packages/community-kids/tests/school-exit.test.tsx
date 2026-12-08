import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/**
 * Lote K (K6) e revisão do C2: o "Sair" do tablet da escola, num processo próprio.
 *
 * Os testes do relógio usavam o relógio falso do Bun, e no Linux do CI o primeiro parava logo depois
 * de montar a página, mesmo isolado: o estado do React mudado por um timer falso dentro do `act` (a
 * volta do `SchoolTabletWatch`) não voltava até o prazo do teste estourar, e os seguintes caíam
 * juntos. Agora o tempo anda pelo relógio de cada componente (`now`), sem relógio falso. Como em
 * `school-tablet-pages`, o arquivo continua num processo próprio: os módulos trocados aqui não
 * vazam para a suíte, e o estado global dos arquivos anteriores não chega aqui.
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
