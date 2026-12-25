// O "Ver exemplo" dos jogos de finanças do Construtor e do Inventor roda até o fim em todas as rodadas:
// a tela conta os passos pelo exemplo (de um a três) e mostra uma fala por passo e a fala final. A regra
// do conteúdo (o exemplo nunca passa pela resposta) é conferida no core, em
// tests/activity-games-exemplos-financas.test.ts.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  advancedGames,
  constructorGames,
  intermediateGames,
} from '@sistemazero/core/activity-games/construtor-financas'
import { CASO_DO_BILHETE } from '@sistemazero/core/activity-games/exemplos-financas'
import {
  inventorAdvancedGames,
  inventorGames,
  inventorIntermediateGames,
} from '@sistemazero/core/activity-games/inventor-financas'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  // O happy-dom não anima: o board só pede a animação quando o movimento não está reduzido.
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

const edicoes = [
  ['basico', constructorGames],
  ['intermediario', intermediateGames],
  ['avancado', advancedGames],
  ['inventor', inventorGames],
  ['inventor-intermediario', inventorIntermediateGames],
  ['inventor-avancado', inventorAdvancedGames],
] as const

// Um teste por jogo: o limite de tempo vale para as três rodadas do jogo, e não para a coleção inteira
// (132 a 138 rodadas num teste só ficavam a 20% do limite e caíam com a máquina cheia).
for (const [tier, games] of edicoes)
  for (const [gi, game] of games.entries())
    test(`${tier} ${gi + 1} · o Ver exemplo de cada rodada vai do primeiro passo à fala final`, async () => {
      const { mountFinance } = await import(
        '../src/components/activity-library/games/construtor-financeira/board.js'
      )
      const falhas: string[] = []
      for (const [ri] of game.rounds.entries()) {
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
        const id = tier + ' ' + (gi + 1) + '.' + (ri + 1)
        try {
          click('demo')
          const total = Number(
            root?.querySelector('.meta')?.textContent?.match(/de (\d)/)?.[1] ?? Number.NaN,
          )
          if (!(total >= 2 && total <= 4)) falhas.push(id + ': ' + total + ' quadros')
          for (let k = 1; k < total; k++) click('demoNext')
          const fim = root?.querySelector('.demoBox h2')?.textContent ?? ''
          const meta = root?.querySelector('.meta')?.textContent ?? ''
          if (meta !== 'Exemplo · ' + total + ' de ' + total) falhas.push(id + ': parou em ' + meta)
          if (!fim) falhas.push(id + ': sem fala final')
          const kind = game.rounds[ri]?.kind
          if (kind === 'link' && tier !== 'basico' && fim !== CASO_DO_BILHETE.lines[3])
            falhas.push(id + ': bilhete sem o caso de treino')
          if (!root?.querySelector('[data-do="againDemo"]')) falhas.push(id + ': sem Repetir')
          click('endDemo')
        } catch (error) {
          falhas.push(id + ': ' + String(error))
        }
        board.destroy()
        element.remove()
      }
      expect(falhas).toEqual([])
    })
