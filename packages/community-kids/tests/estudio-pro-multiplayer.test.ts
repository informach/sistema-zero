import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/**
 * MP-44: a rota do Pro liga o Multiplayer pelo mesmo portão do `/estudio` clássico (a equipe recebe
 * o laboratório; a criança comum, nada; "Jogar junto" com a chave do responsável). A página roda à
 * parte: o cache de mocks do Bun é compartilhado entre os arquivos da suíte.
 */
test('a rota do Pro repassa o Multiplayer pelo portão do Clássico', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dirname, 'fixtures/estudio-pro-multiplayer.fixture.ts'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const deadline = setTimeout(() => child.kill(), 55_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, stdout + stderr).toBe(0)
    expect(stdout + stderr).toMatch(/\b4 pass\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 60_000)
