// A primeira vez num jogo de finanças abre pelo exemplo, numa tela pequena, com o nome das três
// rodadas. Depois que a pessoa mexe, o jogo volta direto para a rodada dela.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { FinanceEdition } from '../src/components/activity-library/games/construtor-financeira/screen'
import { liso } from './support/tela-das-financas'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

async function abrir(tier: FinanceEdition, progresso: object = {}) {
  const { mountFinance } = await import(
    '../src/components/activity-library/games/construtor-financeira/board.js'
  )
  const element = document.createElement('div')
  document.body.append(element)
  const board = mountFinance(element, {
    tier,
    screen: 'attempt',
    game: 1,
    level: 0,
    progress: { done: {}, draft: {}, last: 1, rounds: {}, ...progresso },
    speak: () => {},
    stop: () => {},
    onChange: () => {},
  })
  const raiz = element.shadowRoot as ShadowRoot
  const texto = (seletor: string) => liso(raiz.querySelector(seletor)?.textContent)
  return {
    texto,
    naAbertura: () => !!raiz.querySelector('.kz-telinha'),
    titulo: () => texto('.kz-telinha .kz-nome'),
    rodadas: () =>
      Array.from(raiz.querySelectorAll('.kz-nomes-das-rodadas li b'), (b) => liso(b.textContent)),
    toque: (acao: string) => raiz.querySelector<HTMLElement>(`[data-do="${acao}"]`)?.click(),
    fechar() {
      board.destroy()
      element.remove()
    },
  }
}

// Um nível de cada roteiro que desenha a mesa.
for (const [tier, convite] of [
  ['basico', 'Veja o exemplo. Depois é a sua vez!'],
  ['inventor-avancado', 'Veja o exemplo. Depois é a sua vez!'],
  ['arquiteto', 'Veja o exemplo antes de começar.'],
  ['arquiteto-intermediario', 'Veja o exemplo antes de começar.'],
  ['visionario', 'Veja o exemplo antes de começar.'],
  ['realizador-avancado', 'Veja o exemplo antes de começar.'],
] as const)
  test(`${tier} · a primeira vez mostra o exemplo e as três rodadas; o "Vamos!" começa`, async () => {
    const tela = await abrir(tier)
    expect(tela.naAbertura()).toBe(true)
    expect(tela.texto('.kz-balao')).toContain(convite)
    expect(tela.rodadas().length).toBe(3)
    expect(tela.rodadas().every(Boolean)).toBe(true)
    const total = Number(/passo 1 de (\d)/.exec(tela.titulo())?.[1])
    expect(total).toBeGreaterThan(1)
    for (let passo = 2; passo <= total; passo++) {
      tela.toque('demoNext')
      expect(tela.titulo()).toBe(`Exemplo, passo ${passo} de ${total}`)
    }
    tela.toque('againDemo')
    expect([tela.naAbertura(), tela.titulo()]).toEqual([true, `Exemplo, passo 1 de ${total}`])
    expect(tela.texto('.kz-abertura__acao')).toBe('Vamos!')
    tela.toque('endDemo')
    expect(tela.naAbertura()).toBe(false)
    expect(tela.texto('#palco')).not.toBe('')
    tela.fechar()
  })

test('quem já ganhou uma estrela ou deixou uma rodada no meio volta direto para o jogo', async () => {
  for (const progresso of [{ done: { '1-0': 1 }, rounds: { 1: 1 } }, { draft: { '1-1': {} } }]) {
    const tela = await abrir('basico', progresso)
    expect(tela.naAbertura()).toBe(false)
    tela.fechar()
  }
})
