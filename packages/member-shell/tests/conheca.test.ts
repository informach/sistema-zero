import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

// A fixture registra um navegador de mentira (happy-dom): fica fora do processo dos testes do BFF,
// que precisam dos construtores HTTP nativos.
test('Conheça a aula: alvos, gesto e os três jeitos rodam num navegador isolado', async () => {
  const child = Bun.spawn([process.execPath, 'test', './tests/fixtures/conheca.fixture.tsx'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
  })
  const [stdout, stderr, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, stdout + stderr).toBe(0)
}, 60_000)
