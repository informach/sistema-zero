import { expect, test } from 'bun:test'
import { treinos } from '@sistemazero/core/activity-games/simulador'
import {
  lerHistorico,
  type Resultado,
  registrar,
  ritmo,
} from '../../src/kids/computador/historico-digitacao'

const salvo: Resultado = { hits: 1, errors: 0, chars: 1, elapsed: 0, counts: { a: [1, 0] } }
const faixa = treinos.faisca
test('uma rodada inválida não apaga as outras nem acrescenta estrelas', () => {
  for (const r of [
    null,
    42,
    {},
    { ...salvo, elapsed: -1 },
    { ...salvo, counts: { z: [1, 0] } },
    { ...salvo, counts: { e: [-1, 0] } },
    { ...salvo, errors: 2 },
    { ...salvo, chars: 0 },
  ]) {
    expect(lerHistorico(JSON.stringify({ '0-0': salvo, '0-1': r, '4-0': salvo }), faixa)).toEqual({
      '0-0': salvo,
    })
  }
  expect(lerHistorico('[', faixa)).toEqual({})
  expect(lerHistorico(null, faixa)).toEqual({})
})

test('o resultado de uma aba preserva a outra e o treino continua sem armazenamento', () => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    let texto = ''
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => texto,
        setItem: (_: string, valor: string) => {
          texto = valor
        },
      },
    })
    const segunda = { ...salvo, counts: { e: [1, 0] as [number, number] } }
    registrar('treino', faixa, {}, '0-0', salvo)
    const resultado = registrar('treino', faixa, {}, '0-1', segunda)
    expect(resultado.salvo).toBe(true)
    expect(JSON.parse(texto)).toEqual({ '0-0': salvo, '0-1': segunda })
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw Error('bloqueado')
      },
    })
    expect(registrar('treino', faixa, {}, '0-0', salvo)).toEqual({
      salvo: false,
      dados: { '0-0': salvo },
    })
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('o ritmo não mostra estimativas de uma só tecla ou de uma fração de segundo', () => {
  expect(ritmo(1, 1000)).toBeNull()
  expect(ritmo(3, 90)).toBeNull()
  expect(ritmo(15, 6000)).toBe(30)
})
