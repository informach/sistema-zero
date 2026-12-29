import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

const pacote = resolve(import.meta.dirname, '..')

// O DOM vive só no processo filho, para o resto da suíte ficar com o fetch do Bun.
test('nas sete faixas, a Digitação da aula confere sozinha e deixa fazer de novo', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/digitacao-na-aula-dom.fixture.tsx'),
    ],
    { cwd: pacote, stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 60_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    if (code) throw new Error(`${out}\n${err}`.slice(-16_000))
    expect(err).toContain('10 pass')
  } finally {
    clearTimeout(timer)
  }
}, 70_000)
