import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('parent pages keep guardian navigation separate from purchaser queries', async () => {
  const child = Bun.spawn(
    [Bun.which('bun') ?? 'bun', 'test', './tests/fixtures/guarded-parent-pages.fixture.tsx'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', env: { ...Bun.env } },
  )
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  if (code !== 0) throw new Error(`${output}\n${errors}`)
  expect(output + errors).toContain('5 pass')
  expect(code).toBe(0)
}, 20_000)
