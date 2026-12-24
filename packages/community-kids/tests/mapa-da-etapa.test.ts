import { expect, test } from 'bun:test'
import {
  EXPLORADOR_BASICO_STOPS,
  FAISCA_TRAILS,
  type FaiscaTrail,
} from '@sistemazero/core/activity-games'
import { VILA_MISSOES, vilaTitle } from '@sistemazero/core/activity-games/vila'
import { temMapaDoExplorador } from '../src/components/kids/explorador/mapa-da-etapa'

const atividades = (titulos: readonly string[]) =>
  titulos.map((title, i) => ({ id: `a${i}`, title, revisionId: `r${i}` }))
const titulos = (trilha: FaiscaTrail | undefined) => trilha?.stops.map((stop) => stop.title) ?? []

test('a trilha do Explorador abre o mapa de Matemática e o da Vila das Moedas completos', () => {
  expect(temMapaDoExplorador(atividades(EXPLORADOR_BASICO_STOPS.map((s) => s.title)))).toBe(true)
  expect(temMapaDoExplorador(atividades(VILA_MISSOES.map((g) => vilaTitle(g.title))))).toBe(true)
  expect(temMapaDoExplorador(atividades(VILA_MISSOES.map((g) => g.title)))).toBe(true)
})

test('a biblioteca incompleta, de outra faixa ou sem mapa continua na lista', () => {
  expect(temMapaDoExplorador(atividades(VILA_MISSOES.slice(1).map((g) => g.title)))).toBe(false)
  const faisca = FAISCA_TRAILS.find((t) => t.perfil === 'faisca' && t.level === 'basico')
  expect(titulos(faisca).length).toBeGreaterThan(0)
  expect(temMapaDoExplorador(atividades(titulos(faisca)))).toBe(false)
  expect(temMapaDoExplorador(atividades(['Contar moedas', 'Placar na tela']))).toBe(false)
  expect(temMapaDoExplorador([])).toBe(false)
})
