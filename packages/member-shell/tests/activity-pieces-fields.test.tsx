import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// HappyDOM vive somente no processo filho: os leitores HTTP do Pinta e os BFFs
// da mesma suíte precisam conservar fetch, Request e Response nativos do Bun.
test('as cinco provas da mesa de peças passam em um DOM isolado', async () => {
  const original = {
    fetch: globalThis.fetch,
    Request: globalThis.Request,
    Response: globalThis.Response,
  }
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/activity-pieces-fields-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 12_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b5 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
    expect(globalThis.fetch).toBe(original.fetch)
    expect(globalThis.Request).toBe(original.Request)
    expect(globalThis.Response).toBe(original.Response)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 15_000)

test('o bundle infantil de peças não inclui catálogo, referência ou conferência do servidor', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      resolve(import.meta.dirname, 'fixtures/activity-public-bundle.ts'),
      'pieces',
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 12_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out).toContain('activity-bundle-pieces: ok')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 15_000)
