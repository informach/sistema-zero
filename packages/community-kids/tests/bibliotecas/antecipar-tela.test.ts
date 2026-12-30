import { expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import { recursosDaEtapa } from '../../src/components/kids/bibliotecas/mapas/arte-da-etapa'
import { pacotesDaTela } from '../../src/components/kids/computacao/arquivos'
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
    const roteiro =
      process.env.NODE_ENV === 'production'
        ? pacotesDaTela('intermediario').jogo
        : 'intermediario/roteiro.json'
    expect(pedidos.some((p) => p.url.includes(roteiro))).toBe(true)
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
        if (process.env.NODE_ENV === 'production') {
          expect(caminhos.filter((c) => c.startsWith('/computacao-mapas/'))).toEqual(
            Object.values(pacotesDaTela(chave)),
          )
        } else {
          expect(caminhos.filter((c) => c.startsWith('/zappy/'))).toHaveLength(4)
          expect(caminhos.filter((c) => c.includes('rosto-helena'))).toHaveLength(1)
        }
        expect(caminhos).toHaveLength(new Set(caminhos).size)
        const Recursos = recursosDaEtapa({ default: niveis })
        const html = renderToStaticMarkup(createElement(Recursos, { nivel, tela: chave }))
        const comRoteiro = renderToStaticMarkup(
          createElement(Recursos, { nivel, tela: chave, comRoteiro: true }),
        )
        expect(comRoteiro).not.toContain('/computacao-mapas/')
        if (cena) expect(comRoteiro).toContain(`/mapas/${cena}.svg`)
        const links = Array.from(html.matchAll(/href="([^"]+)"/g), (m) => m[1])
        expect(links).toEqual([
          ...(process.env.NODE_ENV === 'production' ? Object.values(pacotesDaTela(chave)) : []),
          ...(cena ? [`/mapas/${cena}.svg`] : []),
        ])
      }
    }
  } finally {
    globalThis.fetch = original
  }
})
