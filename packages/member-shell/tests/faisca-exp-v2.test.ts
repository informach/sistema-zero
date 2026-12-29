import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// HappyDOM só no processo filho, como nos outros jogos da Faísca.
test('Explorador Avançado, jogos 05–08 (medidas, giros, códigos, nivelar): as rodadas jogam só com toques, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/faisca-exp-v2-dom.fixture.tsx'),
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
    expect(output).toMatch(/\b14 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 45_000)
