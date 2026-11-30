import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// Fault injection uses Pinta's physical codec mock. Its global module registry must not
// replace the callable native idb-keyval store used by Studio and the rest of this suite.
test('produtor integral da aula: raiz, peças, falhas e captura concorrente', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dir, 'fixtures/pinta-lesson-draft-document.fixture.ts'),
    ],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const deadline = setTimeout(() => child.kill(), 15_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, stdout + stderr).toBe(0)
    expect(stdout + stderr).toMatch(/\b5 pass\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
  }
}, 18_000)
