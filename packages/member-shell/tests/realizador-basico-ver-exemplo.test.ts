// O "Ver exemplo" do básico dos jogos de finanças do Realizador roda até a fala final nas 144 rodadas
// (arquiteto.js no modo `realizador`, revisão de 22/12/2026). A regra do conteúdo (o exemplo nunca passa
// pela resposta e devolve a vez) é conferida no core, em
// tests/activity-games-exemplos-realizador-basico.test.ts. Aqui: o player monta o exemplo de cada rodada
// (nas fichas em linhas, pelo treino, que é a própria mesa) e chega à fala final.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { realizadorGames } from '@sistemazero/core/activity-games/arquiteto-financas'
import { lerTela, liso, passarAbertura } from './support/tela-das-financas'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

test('realizador · o Ver exemplo de cada rodada do básico vai do primeiro passo à fala final', async () => {
  const { mountFinance } = await import(
    '../src/components/activity-library/games/construtor-financeira/board.js'
  )
  const falhas: string[] = []
  let rodadas = 0
  for (const [gi, game] of realizadorGames.entries())
    for (const [ri, round] of game.rounds.entries()) {
      const element = document.createElement('div')
      document.body.append(element)
      const board = mountFinance(element, {
        tier: 'realizador',
        screen: 'attempt',
        game: gi + 1,
        level: ri,
        progress: { done: {}, draft: {}, last: gi + 1, rounds: {} },
        speak: () => {},
        stop: () => {},
      })
      const root = element.shadowRoot
      passarAbertura(root)
      const click = (act: string) =>
        (root?.querySelector(`[data-do="${act}"]`) as HTMLElement | null)?.click()
      const id = `${gi + 1}.${ri + 1} ${round.kind}`
      try {
        click('demo')
        for (let k = 1; k < 4; k++) click('demoNext')
        const tela = lerTela(root)
        const passo = tela.passo().join(' de ')
        const fim = tela.balao()
        if (passo !== '4 de 4') falhas.push(`${id}: parou em ${passo}`)
        if (fim !== liso(round.lines?.[3])) falhas.push(`${id}: fala final "${fim}"`)
        if (!tela.temVerDeNovo()) falhas.push(`${id}: sem Repetir`)
        if (round.kind === 'pair') {
          const linha = root?.querySelector('#work .sumline')?.textContent ?? ''
          if (linha !== 'Agora é a sua vez') falhas.push(`${id}: resumo do exemplo "${linha}"`)
        }
        click('endDemo')
      } catch (error) {
        falhas.push(`${id}: ${String(error)}`)
      }
      rodadas++
      board.destroy()
      element.remove()
    }
  expect(falhas).toEqual([])
  expect(rodadas).toBe(144)
}, 120_000)
