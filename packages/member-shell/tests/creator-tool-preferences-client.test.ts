import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

// O documento do navegador e os mocks HTTP ficam fora do processo dos testes de BFF.
test('preferências das ferramentas: cliente isolado por perfil e confirmação do servidor', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      fileURLToPath(new URL('./fixtures/creator-tool-preferences.fixture.tsx', import.meta.url)),
    ],
    {
      cwd: fileURLToPath(new URL('../../..', import.meta.url)),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const timer = setTimeout(() => child.kill(), 20_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect({ code, output: code === 0 ? '' : stdout + stderr }).toEqual({ code: 0, output: '' })
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 25_000)
