import { expect, test } from 'bun:test'

test('a conferência da ação da plataforma guarda o operationId só até chegar uma resposta', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/section-platform-action.fixture.tsx'],
    { stdout: 'pipe', stderr: 'pipe' },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, output + errors).toBe(0)
}, 30000)
