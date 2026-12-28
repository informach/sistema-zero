import { expect, test } from 'bun:test'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import { nivelDeComputacao } from '../../src/components/kids/computacao/catalogo'
import { anteciparTela, carregarTela } from '../../src/components/kids/computacao/tela'

test('os 21 mapas de Computação antecipam somente o nível correto', () => {
  for (const faixa of Object.keys(MAPAS) as (keyof typeof MAPAS)[]) {
    for (const nivel of ['basico', 'intermediario', 'avancado'] as const) {
      expect(String(nivelDeComputacao(faixa, nivel))).toBe(
        faixa === 'faisca' ? nivel : `${faixa}-${nivel}`,
      )
    }
  }
})

test('o clique e a montagem não duplicam arquivos, trocar de etapa e sair cancelam a espera', async () => {
  const original = globalThis.fetch
  const pedidos: { url: string; signal: AbortSignal }[] = []
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const signal = init?.signal
      if (!signal) throw new Error('Faltou o sinal de saída.')
      pedidos.push({ url: String(input), signal })
      return new Promise<Response>((_, rejeitar) =>
        signal.addEventListener('abort', () => rejeitar(signal.reason), { once: true }),
      )
    },
    { preconnect: original.preconnect },
  )
  try {
    anteciparTela('basico')
    const total = pedidos.length
    expect(total).toBeGreaterThan(0)
    anteciparTela('basico')
    expect(pedidos).toHaveLength(total)
    anteciparTela('intermediario')
    expect(pedidos.slice(0, total).every((p) => p.signal.aborted)).toBe(true)
    expect(pedidos.some((p) => p.url.includes('intermediario/roteiro.json'))).toBe(true)
    expect(pedidos.some((p) => p.url.startsWith('/api/'))).toBe(false)
    const antes = pedidos.length
    const sair = new AbortController()
    const leitura = carregarTela(sair.signal, 'intermediario')
    anteciparTela('intermediario')
    expect(pedidos).toHaveLength(antes)
    sair.abort()
    await expect(leitura).rejects.toThrow()
    expect(pedidos.every((p) => p.signal.aborted)).toBe(true)
  } finally {
    globalThis.fetch = original
  }
})
