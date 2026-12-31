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
