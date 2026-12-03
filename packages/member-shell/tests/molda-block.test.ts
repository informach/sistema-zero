import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/** O bloco de Molda da aula num DOM de mentira, num processo próprio (o HappyDOM é global). */
test('bloco de Molda: ordem da semente, rascunho da conta, envio e tetos', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', resolve(import.meta.dirname, 'fixtures/molda-block.fixture.tsx')],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const deadline = setTimeout(() => child.kill(), 30_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, stdout + stderr).toBe(0)
    expect(stdout + stderr).toMatch(/\b29 pass\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
  }
}, 35_000)
