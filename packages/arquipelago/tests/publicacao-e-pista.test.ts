import { expect, test } from 'bun:test'
import { emblemas, novaOficina } from '../src/aventura/autoria'
import { finalizarPista } from '../src/aventura/oficinas/pista'
import { publicacao } from '../src/aventura/oficinas/publicacao'
import type { Edicao } from '../src/aventura/oficinas/sessao'

function criar(id: number): Edicao {
  const e = novaOficina(id, 'faisca')
  return {
    ...e,
    pecas: emblemas(id, e.d),
    passo: -1,
    acoes: new Map(),
    concluido: true,
    mudou: true,
  }
}
for (const erro of ['recusa', 'exceção']) {
  test('álbum e edição sobrevivem a ' + erro, () => {
    const g = { pets: [2] },
      antes = g.pets,
      a = criar(12)
    const publicador = publicacao(
      g,
      (id) => ({ id }),
      () => {
        expect(g.pets).toEqual([2, 4])
        if (erro === 'exceção') throw Error('conexão')
        return false
      },
    )
    if (erro === 'exceção') expect(() => publicador.publicar(a)).toThrow('conexão')
    else publicador.publicar(a)
    expect(g.pets).toBe(antes)
    expect(g.pets).toEqual([2])
    expect(a.mudou).toBeTrue()
    expect(a.concluido).toBeTrue()
  })
}
test('publicar duas vezes não duplica a recompensa e o visitante não grava', () => {
  const g = { pets: [] as number[] },
    a = criar(12)
  let salvos = 0
  const publicador = publicacao(
    g,
    (id) => ({ id }),
    () => {
      salvos++
      return true
    },
  )
  publicador.publicar(a)
  publicador.publicar(a)
  expect(g.pets).toEqual([4])
  a.visitante = true
  a.concluido = true
  publicador.publicar(a)
  expect(publicador.rascunho(a)).toBeFalse()
  expect(salvos).toBe(1)
})
for (const id of [4, 21]) {
  test('pista ' + id + ' registra apenas o primeiro fim e respeita o modo visitante', () => {
    for (const visitante of [true, false]) {
      const a = criar(id)
      if (a.id !== 4 && a.id !== 21) throw Error('pista')
      a.visitante = visitante
      a.passo = 6
      finalizarPista(a, { id }, 15, true)
      finalizarPista(a, { id }, 3, true)
      expect(a.recorde).toBe(visitante ? undefined : 15000)
      expect(a.visitas).toBe(visitante ? undefined : 2)
      expect(a.passo).toBe(-1)
    }
  })
}

import { corridaDaOficina } from '../src/aventura/oficinas/corrida'
import { ponto } from '../src/aventura/oficinas/pista'

for (const id of [4, 21]) {
  test('queda, retomada e seis pousos completam a pista ' + id + ' uma única vez', () => {
    const a = criar(id)
    if (a.id !== 4 && a.id !== 21) throw Error('pista')
    const land = () => 0
    let voltas = 0,
      reposicoes = 0
    const pista = corridaDaOficina({
      atual: () => a,
      land,
      pagina: (id) => ({ id }),
      prepararPisos() {},
      place() {
        reposicoes++
      },
      guiar() {},
      exibirCircuito() {},
      parar() {
        voltas++
      },
      desenhar() {},
    })
    pista.iniciar('andar')
    expect(a.passo).toBe(0)
    pista.simular({ x: 0, y: 0, z: -2000 }, 1 / 60, true)
    expect(reposicoes).toBe(2)
    expect(a.passo).toBe(0)
    for (let j = 1; j <= 6; j++) {
      const alvo = ponto(land, a, j)
      pista.simular(alvo, 1 / 60, false)
      expect(a.passo).toBe(j - 1)
      pista.simular(alvo, 1 / 60, true)
    }
    expect(a.passo).toBe(-1)
    pista.simular(ponto(land, a, 6), 1 / 60, true)
    expect(voltas).toBe(1)
    expect(a.visitas).toBe(1)
    expect(a.recorde).toBeUndefined()
    pista.iniciar('andar')
    expect(pista.acao('fimPista')).toBeTrue()
    expect(a.passo).toBe(-1)
    expect(a.visitas).toBe(1)
  })
}
