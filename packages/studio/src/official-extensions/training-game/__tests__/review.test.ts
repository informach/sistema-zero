import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { trainingGameRuntimeSource } from '../runtime'

type Api = Record<
  | 'runProject'
  | 'jogo'
  | 'disposeAll'
  | 'restart'
  | 'pause'
  | 'resume'
  | 'certa'
  | 'mostrar'
  | 'responder'
  | 'pecasParaMontar'
  | 'sortear'
  | 'valor'
  | 'quandoErrar'
  | 'cena'
  | 'escolha',
  (...args: unknown[]) => unknown
>
const win = window as unknown as Window & { SZTreino?: Api }
const button = (text: string) =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)
const status = () => document.querySelector('[role="status"]')?.textContent ?? ''
function boot(rule: (api: Api) => void, setup?: (api: Api) => void) {
  new Function(trainingGameRuntimeSource)()
  const api = win.SZTreino
  if (!api) throw Error('Motor ausente')
  api.runProject(() => api.jogo({ regra: () => rule(api), rodadas: () => setup?.(api) }))
  return api
}
beforeEach(() => {
  document.body.innerHTML = ''
  delete win.SZTreino
  document.getElementById('szt-style')?.remove()
})
afterEach(() => {
  win.SZTreino?.disposeAll()
})

describe('revisão de continuidade e representação do Jogo de Treino', () => {
  for (const value of [-2, 0.25, -2.5, 1234567]) {
    test(`o teclado permite concluir com a resposta ${value}`, () => {
      boot(
        (api) => api.certa(value),
        (api) => api.responder('digitar', 4),
      )
      for (const key of String(value).replace('.', ','))
        window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      button('Conferir')?.click()
      expect(status()).toContain('Isso!')
    })
  }

  test('juntar peças decimais não rejeita 0,1 + 0,2 como resposta de 0,3', () => {
    boot(
      (api) => {
        api.certa(0.3)
        api.pecasParaMontar('0.1, 0.2')
      },
      (api) => api.responder('montar', 4),
    )
    button('+0.1')?.click()
    button('+0.2')?.click()
    button('Conferir')?.click()
    expect(status()).toContain('Isso!')
  })

  test('números negativos continuam com alternativas distintas', () => {
    boot((api) => api.certa(-20))
    const answers = [...document.querySelectorAll('.szt-answers button')].map((b) => b.textContent)
    expect(answers.length).toBe(4)
    expect(new Set(answers).size).toBe(4)
  })

  test('jogar de novo conserva os ajustes escolhidos de som, voz, legenda e modo calmo', () => {
    const api = boot((a) => a.certa(1))
    api.pause()
    for (const label of [
      'Som: ligado',
      'Voz: ligado',
      'Legendas: desligado',
      'Modo calmo: desligado',
    ])
      button(label)?.click()
    api.resume()
    api.restart()
    api.pause()
    for (const label of [
      'Som: desligado',
      'Voz: desligado',
      'Legendas: ligado',
      'Modo calmo: ligado',
    ])
      expect(button(label) === undefined, label).toBe(false)
  })

  test('nomes da regra não se confundem com propriedades herdadas de Object', () => {
    boot((api) => {
      api.sortear('__proto__', 3, 3)
      api.certa(api.valor('__proto__'))
    })
    button('3')?.click()
    expect(status()).toContain('Isso!')
  })

  test('cenas com nomes como constructor têm suas escolhas próprias', () => {
    boot(
      (api) => {
        api.cena('constructor', 'O que fazer?')
        api.escolha('Pedir ajuda', 'fim', 'boa')
      },
      (api) => api.responder('historia', 4),
    )
    expect(button('Pedir ajuda') === undefined).toBe(false)
    button('Pedir ajuda')?.click()
    expect(status()).toContain('Boa escolha')
  })

  test('valores além do desenho não são substituídos silenciosamente pelo teto', () => {
    boot((api) => {
      api.mostrar('grupos', 20, 3)
      api.certa(60)
    })
    expect(document.querySelector('[aria-label="12 grupos com 3 em cada"]') === null).toBe(true)
    expect(document.querySelector('.szt-stage')?.textContent).toContain('20')
  })

  test('o dinheiro representa também os centavos restantes', () => {
    boot((api) => {
      api.mostrar('dinheiro', 1.23)
      api.certa(1.23)
    })
    expect(document.querySelector('[aria-label="R$ 1,23"]')?.textContent).toContain('1¢')
  })
})
