import { describe, expect, test } from 'bun:test'
import path from 'node:path'

/**
 * Lote K (K1): a câmera do tablet da escola (o QR do crachá) é liberada só na entrada do tablet. O
 * resto do Kids continua com a câmera fechada. O `next.config.ts` lê o ambiente ao ser importado,
 * então a leitura roda num processo próprio.
 */
async function permissions(): Promise<[string, string][]> {
  const config = path.join(import.meta.dir, '..', 'next.config.ts')
  const script = `
    const mod = await import(${JSON.stringify(config)})
    const out = []
    for (const rule of await mod.default.headers())
      for (const header of rule.headers)
        if (header.key === 'Permissions-Policy') out.push([rule.source, header.value])
    console.log(JSON.stringify(out))
  `
  const proc = Bun.spawn([process.execPath, '-e', script], {
    cwd: path.join(import.meta.dir, '..'),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const text = await new Response(proc.stdout).text()
  await proc.exited
  return JSON.parse(text.trim().split('\n').at(-1) ?? '[]')
}

describe('a câmera do tablet da escola (lote K)', () => {
  test('só a entrada do tablet abre a câmera; o resto do Kids continua fechado', async () => {
    const rules = await permissions()
    const of = (source: string) => rules.filter(([s]) => s === source).map(([, v]) => v)
    expect(of('/escola/entrar')).toEqual(['camera=(self), microphone=(self), geolocation=()'])
    expect(of('/:path*')).toEqual(['camera=(), microphone=(self), geolocation=()'])
    // Nenhuma outra página do tablet ganha a câmera.
    expect(
      rules.filter(
        ([s, v]) =>
          s.startsWith('/escola') && s !== '/escola/entrar' && v.includes('camera=(self)'),
      ),
    ).toEqual([])
  }, 30_000)
})
