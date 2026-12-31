import { expect, test } from 'bun:test'
import { historicoDoLote } from '../src/aventura/construcao/historico'
import { casaInicial } from '../src/aventura/construcao/inicial'
import { reordenar } from '../src/aventura/estufaCasa'
import { loteDaCasa } from '../src/sistemas/construcao/lote'

test('histórico limita as versões por edição e invalida o refazer em outra mudança', () => {
  const h = historicoDoLote()
  const casas = Array.from({ length: 62 }, () => casaInicial(loteDaCasa(1), 0))
  for (const c of casas.slice(0, 61)) h.registrar(c)
  let atual = casas[61]!
  for (let i = 60; i >= 1; i--) {
    atual = h.desfazer(atual)
    expect(atual).toBe(casas[i]!)
  }
  expect(h.podeDesfazer).toBeFalse()
  expect(h.desfazer(atual)).toBe(atual)
  expect(h.refazer(atual)).toBe(casas[2]!)
  h.registrar(casas[2]!)
  expect(h.podeRefazer).toBeFalse()
  h.limpar()
  expect(h.podeDesfazer).toBeFalse()
})
test('retomar o lote preserva a identidade dos vasos que ligam as culturas ao desenho', () => {
  const h = historicoDoLote()
  const casa = casaInicial(loteDaCasa(1), 1)
  casa.decor = [
    ['pot', 0, 1, 0],
    ['pot', 2, 3, 1],
  ]
  const nova = { ...casa, decor: casa.decor.slice().reverse() }
  h.registrar(casa)
  const antes = h.desfazer(nova)
  expect(reordenar(casa.decor, [3, 4], antes.decor)).toEqual([3, 4])
  expect(reordenar(casa.decor, [3, 4], h.refazer(antes).decor)).toEqual([4, 3])
})
