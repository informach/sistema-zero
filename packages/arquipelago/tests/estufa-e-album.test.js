import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { Group } from 'three'
import { desenho, novaOficina } from '../src/aventura/autoria'
import { distribuir, painelEstufa, reordenar, situacao } from '../src/aventura/estufaCasa'
import { niveis } from '../src/aventura/expedicoes'
import { oficina } from '../src/aventura/oficinas'
import { criarRotina } from '../src/aventura/vida'

test('A água percorre só as calhas abertas. Regar à mão e colher não altera outro vaso', () => {
  const antes = [25, 10, 19]
  const r = distribuir(antes, 0, 'agua', 0, 3, [0, 0, 99])
  expect(antes).toEqual([25, 10, 19])
  expect(r.molhados).toEqual([0])
  expect(r.vasos).toEqual([28, 10, 19])
  const colheita = distribuir(r.vasos, 0, 'colher', 0, 3, r.cesta, true)
  expect(colheita.cesta).toEqual([2, 0, 99])
  expect(colheita.vasos).toEqual([24, 10, 19])
  expect(distribuir(colheita.vasos, 0, 'colher', 0, 3, colheita.cesta, true)).toBeUndefined()
  const manual = distribuir(colheita.vasos, 2, 'regar', 0, 3, colheita.cesta)
  expect(situacao(manual.vasos[2]).pronta).toBe(true)
  expect(distribuir(manual.vasos, 2, 'colher', 0, 3, manual.cesta).vasos).toEqual(manual.vasos)
})
test('Plantas acompanham os vasos, inclusive na reserva, e as duas casas cabem no mapa', () => {
  const a = [],
    b = [],
    c = []
  expect(reordenar([a, b, c], [29, 4, 1], [c, a])).toEqual([1, 29, 4])
  expect(reordenar([c, a], [1, 29, 4], [a, b, c])).toEqual([29, 4, 1])
  const mapa = AventuraDasIlhasSchema.shape.mapa
  for (const vasos of [undefined, [[1, 29, 4], [30]], [[], Array(120).fill(19)]])
    expect(mapa.safeParse({ paginas: [], vasos }).success).toBe(true)
  for (const vasos of [
    [[7], []],
    [[], [23]],
    [[31], []],
    [[], Array(121).fill(19)],
  ])
    expect(mapa.safeParse({ paginas: [], vasos }).success).toBe(false)
})
for (const faixa of Object.keys(niveis)) {
  test(
    faixa + ' • a estreia e a versão atual podem dividir a parede, mas cópias iguais não',
    () => {
      const e = novaOficina(11, faixa)
      const paginas = [0, 1].map((id) => ({
        id,
        primeira: [0, 1, 0],
        atual: [2, 2, 0],
        desenhos: { primeira: desenho(id, faixa), atual: desenho(id, faixa, [2, 2, 0]) },
      }))
      const agir = (k) => oficina(e, { paginas }).acoes.get(k)()
      for (const k of ['pendurar0', 'pendurar0', 'pendurar1', 'testar']) agir(k)
      expect(e.concluido).toBeFalsy()
      agir('versaoParede')
      agir('testar')
      expect(e.concluido).toBe(true)
      expect(desenho(11, faixa, null, e.d).versoes).toEqual(1)
      const html = painelEstufa(
        { vaso: 0 },
        [],
        [0, 0, 0],
        3,
        faixa,
        (k) => k,
        (k) => k,
      )
      expect(html).toContain('vaso-semear:2')
      expect(html).not.toContain('undefined')
    },
  )
}
test('A ponte sustenta o esquilo em todas as alturas e a ovelha passa fora da toalha', () => {
  for (const id of [13, 17]) {
    const grupo = new Group()
    const obj = (nome) => {
      const o = new Group()
      o.name = nome
      grupo.add(o)
      return o
    }
    const o = obj(id === 13 ? 'squirrel' : 'sheep')
    const rotina = criarRotina(id, grupo, obj)
    for (const altura of [0, 1, 2]) {
      const d = { altura, abrigo: 1, rotina: 0, visitasCampo: 7 }
      for (let i = 0; i < 120; i++) {
        const tempo = i * 0.05
        rotina(d, tempo, { tempo, concluido: true }, true, false)
        const { x, y, z } = o.position
        if (id === 13 && tempo > 2) expect(y).toBeGreaterThanOrEqual(1.32 + altura * 1.82)
        if (id === 17) expect(Math.hypot(x, z)).toBeGreaterThan(2)
        rotina.restaurar()
        expect(o.position.length()).toEqual(0)
      }
    }
  }
})
