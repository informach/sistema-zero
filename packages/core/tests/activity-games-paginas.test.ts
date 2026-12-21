import { describe, expect, test } from 'bun:test'
import { FAISCA_PAGINAS, faiscaPagina } from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'

const trilhas = [
  ['basico', FAISCA_BASICO_ACTIVITIES],
  ['intermediario', FAISCA_INTERMEDIARIO_ACTIVITIES],
  ['avancado', FAISCA_AVANCADO_ACTIVITIES],
] as const

describe('páginas dos jogos da Faísca', () => {
  for (const [level, activities] of trilhas) {
    test(`toda parada do ${level} tem a sua página`, () => {
      expect(activities).toHaveLength(13)
      for (const activity of activities) {
        const pagina = faiscaPagina(level, activity.number)
        expect(pagina, `parada ${activity.number}`).not.toBeNull()
        if (!pagina) continue
        expect(pagina.fala.trim().length).toBeGreaterThan(10)
        expect(pagina.rodadas).toHaveLength(activity.rounds.length)
        for (const rodada of pagina.rodadas) expect(rodada.trim().length).toBeGreaterThan(0)
        expect(pagina.ajudar.length).toBeGreaterThan(0)
        expect(pagina.observar.length).toBeGreaterThan(0)
      }
      expect(
        Object.keys(FAISCA_PAGINAS[level])
          .map(Number)
          .sort((a, b) => a - b),
      ).toEqual(activities.map((activity) => activity.number).sort((a, b) => a - b))
    })

    test(`a fala de cada parada do ${level} é própria`, () => {
      const falas = activities.map((activity) => faiscaPagina(level, activity.number)?.fala)
      expect(new Set(falas).size).toBe(falas.length)
    })
  }

  test('parada que não existe não tem página', () => {
    expect(faiscaPagina('basico', 14)).toBeNull()
    expect(faiscaPagina('intermediario', 0)).toBeNull()
    expect(faiscaPagina('avancado', 14)).toBeNull()
  })
})
