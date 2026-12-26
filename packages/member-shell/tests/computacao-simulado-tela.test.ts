import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// HappyDOM só no processo filho, como nos outros simulados.
test('Simulado de Computação das seis faixas: guardar, entregar, corrigir e treinar, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--timeout',
      '45000',
      resolve(import.meta.dirname, 'fixtures/computacao-simulado-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 80_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b6 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 90_000)
