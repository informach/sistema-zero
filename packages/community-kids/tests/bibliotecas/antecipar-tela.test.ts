import { expect, test } from 'bun:test'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import { antecipacoesDaTela } from '../../src/components/kids/computacao/arquivos'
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

test('os retratos e a celebração são lidos uma vez por nível, com ou sem antecipação', async () => {
  const original = globalThis.fetch
  const caminhos: string[] = []
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => {
      caminhos.push(String(input))
      const signal = init?.signal
      if (!signal) throw new Error('Sem cancelamento.')
      return new Promise<Response>((_, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason), { once: true }),
      )
    },
    { preconnect: original.preconnect },
  )
  try {
    for (const faixa of Object.keys(MAPAS) as (keyof typeof MAPAS)[]) {
      for (const nivel of ['basico', 'intermediario', 'avancado'] as const) {
        const chave = nivelDeComputacao(faixa, nivel)
        if (!chave) throw new Error('Mapa sem chave.')
        const { default: niveis } = await MAPAS[faixa].computacao()
        const cena = niveis[nivel].cena
        caminhos.length = 0
        const sair = new AbortController()
        const leitura = carregarTela(sair.signal, chave)
        anteciparTela(chave)
        sair.abort()
        await expect(leitura).rejects.toThrow()
        expect(caminhos.filter((c) => c.startsWith('/zappy/'))).toHaveLength(4)
        expect(caminhos.filter((c) => c.includes('rosto-helena'))).toHaveLength(1)
        expect(caminhos).toHaveLength(new Set(caminhos).size)
        const publicos = caminhos.filter((url) => /\.(js|json|css)(\?|$)/.test(url))
        if (cena) publicos.push(`/mapas/${cena}.svg`)
        expect(antecipacoesDaTela(chave).sort()).toEqual(publicos.sort())
      }
    }
  } finally {
    globalThis.fetch = original
  }
})
