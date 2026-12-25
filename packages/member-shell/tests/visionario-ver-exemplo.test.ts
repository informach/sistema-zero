// O "Ver exemplo" dos jogos de finanças do Visionário roda até a fala final em todas as rodadas dos três
// níveis (arquiteto.js no modo Visionário no básico, arquiteto-intermediario.js no modo Visionário no
// intermediário e no avançado). A regra do conteúdo (o exemplo nunca passa pela resposta e devolve a vez) é
// conferida no core, em tests/activity-games-exemplos-visionario.test.ts.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '@sistemazero/core/activity-games/arquiteto-financas'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

const edicoes = [
  ['visionario', visionarioGames],
  ['visionario-intermediario', visionarioIntermediateGames],
  ['visionario-avancado', visionarioAdvancedGames],
] as const

for (const [tier, games] of edicoes)
  test(`${tier} · o Ver exemplo de cada rodada vai do primeiro passo à fala final`, async () => {
    const { mountFinance } = await import(
      '../src/components/activity-library/games/construtor-financeira/board.js'
    )
    const falhas: string[] = []
    for (const [gi, game] of games.entries())
      for (const [ri, round] of game.rounds.entries()) {
        const element = document.createElement('div')
        document.body.append(element)
        const board = mountFinance(element, {
          tier,
          screen: 'attempt',
          game: gi + 1,
          level: ri,
          progress: { done: {}, draft: {}, last: gi + 1, rounds: {} },
          speak: () => {},
          stop: () => {},
        })
        const root = element.shadowRoot
        const click = (act: string) =>
          (root?.querySelector(`[data-do="${act}"]`) as HTMLElement | null)?.click()
        const id = `${tier} ${gi + 1}.${ri + 1}`
        try {
          click('demo')
          for (let k = 1; k < 4; k++) click('demoNext')
          const meta = root?.querySelector('.meta')?.textContent ?? ''
          const fim = root?.querySelector('.demoBox h2')?.textContent ?? ''
          if (!meta.startsWith('Exemplo · 4 de 4')) falhas.push(`${id}: parou em ${meta}`)
          if (fim !== round.lines?.[3]) falhas.push(`${id}: fala final "${fim}"`)
          if (!root?.querySelector('[data-do="againDemo"]')) falhas.push(`${id}: sem Repetir`)
          click('endDemo')
        } catch (error) {
          falhas.push(`${id}: ${String(error)}`)
        }
        board.destroy()
        element.remove()
      }
    expect(falhas).toEqual([])
    // Monta o jogo inteiro em cada rodada: passa dos 5 s padrão numa máquina ocupada.
  }, 30_000)
