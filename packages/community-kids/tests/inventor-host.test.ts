import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/**
 * As telas do Inventor e do Arquiteto no Pinta e no Molda: o apelido e o "Falar" do Registro
 * (`src/server/inventor-host.ts`). O cache de mocks do Bun é compartilhado: roda à parte.
 */
test('o host do Inventor vale para o Inventor e o Arquiteto', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', resolve(import.meta.dirname, 'fixtures/inventor-host.fixture.ts')],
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
    expect(stdout + stderr).toMatch(/\b3 pass\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 35_000)
