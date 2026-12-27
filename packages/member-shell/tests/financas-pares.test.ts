import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { passarAbertura } from './support/tela-das-financas'

const registrar = typeof document === 'undefined'
beforeAll(() => {
  if (registrar) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (registrar) await GlobalRegistrator.unregister()
})

for (const [tier, game, level] of [
  ['basico', 27, 2],
  ['inventor', 27, 0],
  ['arquiteto', 29, 0],
  ['visionario', 29, 0],
  ['realizador', 29, 0],
] as const) {
  test(`${tier} · os fios seguem a ordem das fichas, a troca e o desfazer`, async () => {
    const { mountFinance } = await import(
      '../src/components/activity-library/games/construtor-financeira/board.js'
    )
    const element = document.createElement('div')
    document.body.append(element)
    const board = mountFinance(element, {
      tier,
      screen: 'attempt',
      game,
      level,
      progress: { done: {}, draft: {}, last: game, rounds: {} },
      speak: () => {},
      stop: () => {},
      onChange: () => {},
    })
    try {
      const root = element.shadowRoot
      passarAbertura(root)
      const tocar = (seletor: string) => {
        const botao = root?.querySelector<HTMLButtonElement>(seletor)
        if (!botao) throw new Error(`Faltou o botão ${seletor}`)
        botao.click()
      }
      const fios = () =>
        Array.from(root?.querySelectorAll('[data-fio]') ?? [], (e) => e.getAttribute('data-fio'))
      expect(fios()).toEqual([])
      tocar('.cards .pick:nth-child(2)')
      tocar('[data-do="place:0"]')
      expect(fios()).toEqual(['1'])
      tocar('.cards .pick:first-child')
      tocar('[data-do="place:1"]')
      expect(fios()).toEqual(['1', '0'])
      tocar('.cards .pick:first-child')
      tocar('[data-do="place:0"]')
      expect(fios()).toEqual(['0', '1'])
      tocar('[data-do="undo"]')
      expect(fios()).toEqual(['1', '0'])
    } finally {
      board.destroy()
      element.remove()
    }
  })
}
