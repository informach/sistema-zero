import { describe, expect, it } from 'bun:test'

/**
 * "Falar em vez de escrever" do lado dos pais (14/10/2026): o microfone só é liberado para a
 * própria origem. O guia dos pais, o formulário do perfil, a novidade na Família e a criação da
 * criança mudaram com a área dos pais para o Família (`packages/familia/tests/voice-parents.test.tsx`).
 */

describe('Permissions-Policy: o microfone só para a própria origem', () => {
  it('libera o microfone para a página (self) e mantém a câmera fechada', async () => {
    const mod = (await import('../next.config')) as {
      default: { headers?: () => Promise<unknown> }
    }
    const emitidos = JSON.stringify(await mod.default.headers?.())
    const politicas = [...emitidos.matchAll(/"Permissions-Policy","value":"([^"]*)"/g)].map(
      (m) => m[1] ?? '',
    )
    expect(politicas.length).toBeGreaterThan(0)
    for (const p of politicas) {
      expect(p).toContain('microphone=(self)')
      expect(p).not.toContain('microphone=*')
    }
    // A política GERAL (a primeira) segue com a câmera fechada: só uma rota própria (a sala das
    // oficinas ao vivo) pode abri-la, e não é a fala que decide isso.
    expect(politicas[0]).toContain('camera=()')
  })
})
