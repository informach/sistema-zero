import { expect, test } from 'bun:test'
import {
  constructorGames,
  constructorTitle,
} from '@sistemazero/core/activity-games/construtor-financas'
import { temMapaDoConstrutorEmDiante } from '../src/components/kids/construtor/mapa-da-etapa'
import { catalogues } from '../src/components/kids/construtor/matematica/niveis'

/** A etapa biblioteca da trilha abre o mesmo mapa da página Bibliotecas, nunca o formulário. */
test('todo nível de Matemática do Construtor em diante abre o mapa pela trilha', () => {
  for (const cases of Object.values(catalogues)) {
    const atividades = [...new Map(cases.map((c) => [c.id, c.atividade]))].map(([id, title]) => ({
      id,
      title,
    }))
    expect(temMapaDoConstrutorEmDiante(atividades)).toBe(true)
    expect(temMapaDoConstrutorEmDiante(atividades.slice(1))).toBe(false)
  }
})

test('Educação financeira abre o mapa com todas as missões e a biblioteca comum segue na lista', () => {
  const missoes = constructorGames.map((g, i) => ({
    id: `m${i}`,
    title: constructorTitle(g.title),
  }))
  expect(temMapaDoConstrutorEmDiante(missoes)).toBe(true)
  expect(temMapaDoConstrutorEmDiante(missoes.slice(1))).toBe(false)
  expect(temMapaDoConstrutorEmDiante([{ id: 'a1', title: 'Contar moedas' }])).toBe(false)
  expect(temMapaDoConstrutorEmDiante([])).toBe(false)
})
