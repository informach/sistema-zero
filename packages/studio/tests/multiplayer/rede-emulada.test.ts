import { describe, expect, test } from 'bun:test'
import {
  Enlace,
  type PerfilDeRede,
  sorteioCom,
} from '../../e2e/fixtures/multiplayer-dispositivos/rede'

/** A rede emulada da MP-57: a fila de cada direção do socket, sem navegador. */
const base: PerfilDeRede = {
  nome: 'teste',
  atrasoMs: 30,
  variacaoMs: 0,
  perda: 0,
  retransmissaoMs: 0,
  bandaBps: 1_000_000_000,
}

function enlace(perfil: PerfilDeRede, semente = 7) {
  const chegou: { dado: string; ms: number }[] = []
  const inicio = performance.now()
  const canal = new Enlace(perfil, sorteioCom(semente), (dado) =>
    chegou.push({ dado: String(dado), ms: performance.now() - inicio }),
  )
  return { canal, chegou, inicio }
}

const espera = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('Enlace da rede emulada', () => {
  test('entrega depois do atraso, nunca antes', async () => {
    const { canal, chegou } = enlace(base)
    canal.enviar('a')
    await espera(10)
    expect(chegou).toEqual([])
    await espera(60)
    expect(chegou.map((item) => item.dado)).toEqual(['a'])
    expect(chegou[0]?.ms ?? 0).toBeGreaterThanOrEqual(29)
  })

  test('a variação nunca troca a ordem das mensagens (o TCP entrega em ordem)', async () => {
    const { canal, chegou } = enlace({ ...base, atrasoMs: 5, variacaoMs: 40 }, 3)
    const enviadas = Array.from({ length: 40 }, (_, i) => `m${i}`)
    for (const dado of enviadas) canal.enviar(dado)
    await espera(150)
    expect(chegou.map((item) => item.dado)).toEqual(enviadas)
  })

  test('o pacote perdido espera a retransmissão e segura os de trás', async () => {
    const { canal, chegou } = enlace({ ...base, atrasoMs: 5, perda: 1, retransmissaoMs: 80 })
    canal.enviar('a')
    canal.enviar('b')
    await espera(40)
    expect(chegou).toEqual([])
    await espera(120)
    expect(chegou.map((item) => item.dado)).toEqual(['a', 'b'])
    expect(canal.contagem.retransmissoes).toBe(2)
    expect(chegou[0]?.ms ?? 0).toBeGreaterThanOrEqual(84)
  })

  test('a banda transmite uma mensagem por vez', async () => {
    // 1.000 bytes a 100 kbit/s: 80 ms cada.
    const { canal, chegou } = enlace({ ...base, atrasoMs: 0, bandaBps: 100_000 })
    canal.enviar('x'.repeat(1_000))
    canal.enviar('y'.repeat(1_000))
    await espera(200)
    expect(chegou).toHaveLength(2)
    expect(chegou[1]?.ms ?? 0).toBeGreaterThanOrEqual(159)
    expect(canal.contagem.bytes).toBe(2_000)
  })

  test('o fechamento chega depois do que já estava a caminho', async () => {
    const { canal, chegou } = enlace(base)
    const ordem: string[] = []
    canal.enviar('ultima')
    canal.fechar(() => ordem.push(`fim depois de ${chegou.length}`))
    await espera(80)
    expect(ordem).toEqual(['fim depois de 1'])
  })

  test('a queda descarta o que estava a caminho e nada mais passa', async () => {
    const { canal, chegou } = enlace(base)
    canal.enviar('perdida')
    canal.parar()
    canal.enviar('depois')
    await espera(80)
    expect(chegou).toEqual([])
  })

  test('a piscada segura tudo e depois entrega na ordem, sem perder nada', async () => {
    const { canal, chegou } = enlace({ ...base, atrasoMs: 5 })
    canal.enviar('a')
    canal.segurar(80)
    canal.enviar('b')
    await espera(50)
    expect(chegou).toEqual([])
    await espera(80)
    expect(chegou.map((item) => item.dado)).toEqual(['a', 'b'])
    expect(chegou[0]?.ms ?? 0).toBeGreaterThanOrEqual(79)
  })

  test('a mesma semente dá a mesma rede', () => {
    const a = sorteioCom(42)
    const b = sorteioCom(42)
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b))
  })
})
