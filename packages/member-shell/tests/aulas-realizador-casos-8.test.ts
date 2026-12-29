import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// HappyDOM só no processo filho, como nos jogos das aulas da Faísca.
test('Aulas do Realizador, módulo 8 (aulas 43 a 47, como o curso usa): os momentos jogam só com toques até a situação nova, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/aulas-realizador-casos-8-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 40_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b10 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 45_000)
