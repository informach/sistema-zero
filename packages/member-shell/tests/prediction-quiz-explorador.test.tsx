import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// Os listeners do React e o documento do happy-dom precisam pertencer à mesma janela
// do início ao fim, independentemente da ordem dos outros testes do member-shell.
test('a previsão no Kids e no Família usa um DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      '--preload',
      resolve(import.meta.dirname, 'setup-env.ts'),
      resolve(import.meta.dirname, 'fixtures/prediction-quiz-explorador.fixture.tsx'),
    ],
    {
      cwd: resolve(import.meta.dirname, '../../..'),
      stdout: 'pipe',
      stderr: 'pipe',
      windowsHide: true,
    },
  )
  const deadline = setTimeout(() => child.kill(), 25_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${stdout}${stderr}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b16 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 28_000)
