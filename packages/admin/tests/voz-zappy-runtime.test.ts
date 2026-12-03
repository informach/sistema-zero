import { expect, test } from 'bun:test'

test('síntese real em processo isolado', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/voz-zappy-runtime.fixture.ts'],
    { cwd: import.meta.dir + '/..', stdout: 'pipe', stderr: 'pipe' },
  )
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ code, out, err }).toMatchObject({ code: 0 })
}, 15_000)
