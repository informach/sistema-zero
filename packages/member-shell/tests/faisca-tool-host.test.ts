import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { EMPTY_HOST_CHROME } from '../src/lib/host-chrome'

test('o host chrome vazio não pede o "Me ajuda"', () => {
  expect(EMPTY_HOST_CHROME.askHelp).toBeNull()
})

test('a tela da Faísca e do Explorador nas ferramentas: tela cheia e "Me ajuda" (navegador isolado)', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      '--preload',
      resolve(import.meta.dirname, 'setup-env.ts'),
      resolve(import.meta.dirname, 'fixtures/faisca-tool-host.fixture.tsx'),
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
    expect(output).toMatch(/\b4 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 28_000)
