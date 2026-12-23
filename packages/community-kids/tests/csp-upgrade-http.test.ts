import { describe, expect, it } from 'bun:test'
import { fileURLToPath } from 'node:url'

/**
 * `upgrade-insecure-requests` só vale com o app servido em HTTPS. O app Kids do ensaio da sala
 * online roda em `http://127.0.0.1` com o build de produção: com a regra, o WebKit subia para HTTPS
 * os pedidos da página ao endereço local, e a página não carregava os próprios scripts (o Chromium e
 * o Firefox poupam o endereço local). O `next.config.ts` lê o ambiente ao carregar, então cada caso
 * roda num processo próprio.
 */
const config = fileURLToPath(new URL('../next.config.ts', import.meta.url))

function cspWith(env: Record<string, string | undefined>): string {
  const script = `const mod = await import(${JSON.stringify(config)}); console.log(JSON.stringify(await mod.default.headers()))`
  const merged: Record<string, string> = {}
  for (const [key, value] of Object.entries({ ...process.env, NODE_ENV: 'production', ...env }))
    if (value !== undefined) merged[key] = value
  const result = Bun.spawnSync(['bun', '--no-env-file', '-e', script], {
    env: merged,
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (result.exitCode !== 0) throw new Error(result.stderr.toString())
  return result.stdout.toString()
}

describe('CSP: upgrade-insecure-requests só com o app em HTTPS', () => {
  it('em produção sem endereço declarado, a regra fica', () => {
    expect(cspWith({ APP_PUBLIC_URL: undefined })).toContain('upgrade-insecure-requests')
  })

  it('em produção com o endereço em HTTPS, a regra fica', () => {
    expect(cspWith({ APP_PUBLIC_URL: 'https://kids.sistemazero.com.br' })).toContain(
      'upgrade-insecure-requests',
    )
  })

  it('com o build declarado em HTTP (o ensaio local), a regra sai', () => {
    expect(cspWith({ APP_PUBLIC_URL: 'http://127.0.0.1:5420' })).not.toContain(
      'upgrade-insecure-requests',
    )
  })
})
