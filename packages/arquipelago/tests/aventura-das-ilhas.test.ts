import { expect, test } from 'bun:test'
import {
  AventuraDasIlhasSchema,
  criarSalvamentoInicial,
  GravarSalvamentoSchema,
  SalvamentoSchema,
} from '@sistemazero/arquipelago-contracts'
import { avaliarRota, propostas } from '../src/aventura/faixas'
import { conciliarSalvamento } from '../src/sistemas/conciliar-salvamento'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

const casa = { obra: LOTE_DA_CASA_GRANDE.obraInicial, roof: 0, decor: [['bed', -4, -6, 0]] }
const aventura = AventuraDasIlhasSchema.parse({
  phase: 6,
  houses: [casa, { ...casa, roof: 2 }],
  pos: [0, -446, 0],
  found: [0, 19],
  pets: [1, 5],
  farm: 2,
  fruit: 0,
  rides: 1,
  dirs: [1, -1],
  weather: true,
  mark: 1,
  mode: 'gray',
  signal: true,
})
test('a rota inicial e o desvio exigem duas decisões válidas', () => {
  expect(avaliarRota([-1, 1], false)).toBe(0)
  expect(avaliarRota([-1, -1], false)).toBe(2)
  expect(avaliarRota([1, 0], true)).toBe(2)
  expect(avaliarRota([-1, 1], true)).toBe(1)
  expect(avaliarRota([1, -1], true)).toBe(0)
})
test('as sete faixas têm objetivos e dicas próprios e a conta guarda os dois lotes', () => {
  expect(new Set(Object.values(propostas).map((p) => p.objetivo)).size).toBe(7)
  expect(new Set(Object.values(propostas).map((p) => p.dica)).size).toBe(7)
  const anterior = criarSalvamentoInicial(new Date())
  expect(SalvamentoSchema.parse(anterior)).toEqual(anterior)
  for (const faixaDaTrilha of Object.keys(propostas) as (keyof typeof propostas)[]) {
    const salvo = GravarSalvamentoSchema.parse({
      revisaoBase: 1,
      salvamento: { ...anterior, aventura: { ...aventura, faixaDaTrilha } },
    }).salvamento
    expect(salvo.aventura?.houses[1].roof).toBe(2)
    expect(salvo.casa).toEqual(anterior.casa)
    expect(salvo.aventura?.faixaDaTrilha).toBe(faixaDaTrilha)
  }
})
test('alterações incompatíveis de duas sessões não sobrescrevem a casa em silêncio', () => {
  const base = { ...criarSalvamentoInicial(new Date()), aventura }
  const a = structuredClone(base),
    b = structuredClone(base)
  a.aventura.houses[0].roof = 1
  b.aventura.houses[0].roof = 3
  expect(conciliarSalvamento(base, a, b)).toBeNull()
})
test('não aceita itens fora do catálogo, baús duplicados, fotos embutidas nem lotes extras', () => {
  for (const invalido of [
    { found: [1, 1] },
    { found: [20] },
    { houses: [casa, casa, casa] },
    { photos: ['url'] },
    { houses: [casa, { ...casa, decor: [['externo', 1, 1, 0]] }] },
  ])
    expect(AventuraDasIlhasSchema.safeParse({ ...aventura, ...invalido }).success).toBe(false)
})
