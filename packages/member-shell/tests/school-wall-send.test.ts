import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// C4: o botão "Mandar para o mural da escola" e o jogo do mural no Escola rodam no happy-dom num
// processo próprio (o registro global do DOM não vaza para o resto da suíte), como os outros fixtures.
test('mandar o jogo da aula para o mural da escola confirma o rascunho antes', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dirname, 'fixtures/school-wall-send.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 20_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out + err).toContain('5 pass')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 25_000)
