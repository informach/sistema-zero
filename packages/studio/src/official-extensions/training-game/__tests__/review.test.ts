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
  | 'escolha'
  | 'ordenarNumeros'
  | 'comandosRobo'
  | 'malha'
  | 'roboInicio'
  | 'tesouro'
  | 'parede',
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
  test('nomes desconhecidos de mecânica e peça usam a representação padrão, sem propriedades herdadas', () => {
    boot(
      (api) => {
        api.mostrar('constructor', 12, '')
        api.certa(12)
      },
      (api) => api.responder('constructor', 4),
    )
    expect(document.querySelector('.szp-number')?.textContent).toBe('12')
    button('12')?.click()
    expect(status()).toContain('Isso!')
  })
  test('oito alternativas continuam distintas junto do zero e em números grandes', () => {
    for (const value of [0, 1e20]) {
      win.SZTreino?.disposeAll()
      delete win.SZTreino
      document.body.innerHTML = ''
      boot(
        (api) => api.certa(value),
        (api) => api.responder('tocar', 8),
      )
      const answers = [...document.querySelectorAll('.szt-answers button')].map(
        (b) => b.textContent,
      )
      expect(answers.length).toBe(8)
      expect(new Set(answers).size).toBe(8)
    }
  })

  test('descartar antes do DOM pronto não cria um jogo órfão depois', () => {
    const original = Object.getOwnPropertyDescriptor(document, 'readyState')
    Object.defineProperty(document, 'readyState', { configurable: true, value: 'loading' })
    try {
      const api = boot((a) => a.certa(1))
      api.disposeAll()
      document.dispatchEvent(new Event('DOMContentLoaded'))
      expect(document.querySelector('.szt') === null).toBe(true)
    } finally {
      if (original) Object.defineProperty(document, 'readyState', original)
      else Reflect.deleteProperty(document, 'readyState')
    }
  })

  test('descartar o jogo também encerra os temporizadores do código do projeto', async () => {
    const api = boot((a) => a.certa(1))
    const lifecycle = (
      window as unknown as {
        __SZProjectLifecycle: { begin(): { setTimeout(fn: () => void, ms: number): unknown } }
      }
    ).__SZProjectLifecycle
    let called = 0
    lifecycle.begin().setTimeout(() => {
      called++
    }, 30)
    api.disposeAll()
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(called).toBe(0)
  })

  test('ordenar termina mesmo quando o sorteio repete sempre o mesmo número', () => {
    const original = Math.random
    let calls = 0
    Math.random = () => {
      if (++calls > 100) throw Error('Sorteio sem limite')
      return 0
    }
    try {
      boot(
        (api) => api.ordenarNumeros(3, 1, 3),
        (api) => api.responder('ordenar', 4),
      )
      expect(document.querySelectorAll('.szt-answers button').length).toBe(3)
      expect(calls).toBeLessThan(25)
    } finally {
      Math.random = original
    }
  })

  test('verdadeiro ou falso respeita uma regra cuja resposta é falsa', () => {
    boot(
      (api) => api.certa(false),
      (api) => api.responder('vf', 2),
    )
    button('Falso')?.click()
    expect(status()).toContain('Isso!')
  })

  test('o foco do teclado continua no jogo depois de tentar uma resposta', () => {
    boot((api) => api.certa(2))
    const wrong = [...document.querySelectorAll<HTMLButtonElement>('.szt-answers button')].find(
      (b) => b.textContent !== '2',
    )
    wrong?.focus()
    wrong?.click()
    expect(document.querySelector('.szt')?.contains(document.activeElement)).toBe(true)
  })

  test('o robô oferece e executa a condição de parede anunciada pela paleta', async () => {
    boot(
      (api) => {
        api.malha(2, 2)
        api.roboInicio(1, 1)
        api.tesouro(2, 1)
        api.parede(1, 2)
        api.comandosRobo('se')
      },
      (api) => api.responder('caminho', 4),
    )
    const conditional = document.querySelector<HTMLButtonElement>(
      '[aria-label="Se houver parede à direita, andar para baixo"]',
    )
    expect(conditional === null).toBe(false)
    conditional?.click()
    button('Andar')?.click()
    await new Promise((resolve) => setTimeout(resolve, 750))
    expect(status()).toContain('O robô chegou')
  })

  test('edita uma seta depois de bater na borda e preserva o trecho que não alcançou o baú', async () => {
    boot(
      (api) => {
        api.malha(3, 3)
        api.roboInicio(1, 1)
        api.tesouro(3, 3)
        api.comandosRobo('se')
      },
      (api) => api.responder('caminho', 4),
    )
    const cmd = (name: string) => {
      const b = document.querySelector<HTMLButtonElement>('[aria-label="' + name + '"]')
      if (!b) throw Error(name)
      b.click()
    }
    const line = () =>
      Array.from(document.querySelectorAll('.jt-strip button:not(.jt-empty)'), (b) =>
        b.getAttribute('aria-label'),
      )
    cmd('Andar para cima')
    cmd('Andar para baixo')
    button('Andar')?.click()
    expect(status()).toContain('beira')
    expect(line()[0]).toContain('foi aqui')
    cmd('Andar para a direita')
    expect(line()).toEqual(['Seta 1 de 2, para a direita', 'Seta 2 de 2, para baixo'])
    cmd('Apagar')
    expect(line()).toEqual(['Seta 1 de 1, para a direita'])
    cmd('Repetir o último comando')
    expect(line()[1]).toContain('direita')
    cmd('Seta 1 de 2, para a direita')
    cmd('Andar para baixo')
    button('Andar')?.click()
    await new Promise((resolve) => setTimeout(resolve, 880))
    expect(status()).toContain('parou aqui')
    expect(line()).toHaveLength(2)
    expect(document.querySelector('.jt-empty[aria-current]')).not.toBeNull()
    cmd('Apagar')
    expect(line()).toHaveLength(1)
    button('Recomeçar')?.click()
    expect(line()).toHaveLength(0)
  })
  test('recomeçar o robô cancela a execução anterior sem registrar uma tentativa errada', async () => {
    let misses = 0
    boot(
      (api) => {
        api.malha(2, 2)
        api.roboInicio(1, 1)
        api.tesouro(2, 2)
      },
      (api) => {
        api.responder('caminho', 4)
        api.quandoErrar(() => {
          misses++
        })
      },
    )
    document.querySelector<HTMLButtonElement>('[aria-label="Andar para a direita"]')?.click()
    button('Andar')?.click()
    button('Recomeçar')?.click()
    await new Promise((resolve) => setTimeout(resolve, 750))
    expect(misses).toBe(0)
    expect(status()).not.toContain('Quase')
  })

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
    for (const value of ['+0,10', '+0,20']) {
      const coin = button(value)
      expect(coin).toBeDefined()
      coin?.click()
    }
    expect(document.querySelectorAll('.jt-coin')).toHaveLength(2)
    button('Conferir')?.click()
    expect(status()).toBe('Isso! A resposta é R$\u00a00,30.')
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

  test('Cena interpreta negação e prioridade e respeita as escolhas manuais', () => {
    for (const [text, face, companion, manual] of [
      ['A raiva foi ficando menor.', 'calma', 'ninguem'],
      ['Perdeu a disputa e ficou brava.', 'brava', 'ninguem'],
      ['Não ficou com raiva, ficou triste.', 'triste', 'ninguem'],
      ['Ficou com medo e contou tudo.', 'medo', 'pronta:gata'],
      ['Não contou, mas conseguiu!', 'alegre', 'ninguem'],
      ['Conversou e respirou.', 'duvida', 'ninguem', true],
      ['Perdeu o jogo.', 'festa', 'pronta:coruja', true],
      ['Uma praça.', 'alegre', 'ninguem'],
    ] as const) {
      const game = boot(
        (api) => {
          api.cena('inicio', text, manual ? { cara: face, junto: companion } : undefined)
          api.escolha('Sair', 'fim', 'boa')
        },
        (api) => api.responder('historia', 2),
      )
      const host = document.querySelector<HTMLElement>('.szt-host')
      expect(host?.dataset.face, text).toBe(face)
      expect(host?.dataset.companion, text).toBe(companion)
      game.disposeAll()
    }
  })

  test('a consequência de uma escolha sai da pergunta quando a história segue', () => {
    boot(
      (api) => {
        api.cena('1', 'A Nina perdeu a corrida.')
        api.escolha('Jogar o tênis longe', '2', 'repensar')
        api.escolha('Contar pra alguém', '3', 'boa')
        api.cena('2', 'O tênis voou longe, e a raiva continuou.')
        api.cena('3', 'A raiva foi ficando menor.')
        api.escolha('Pensar no próximo treino', '1', 'boa')
      },
      (api) => api.responder('historia', 2),
    )
    const tela = () => document.body.textContent ?? ''
    const primeira = 'O que você faz?'
    expect(tela()).toContain(primeira)
    button('Jogar o tênis longe')?.click()
    expect(tela()).toContain('O tênis voou longe')
    expect(tela()).not.toContain(primeira)
    button('Contar pra alguém')?.click()
    expect(tela()).toContain('A raiva foi ficando menor.')
    expect(tela()).not.toContain('O tênis voou longe')
    expect(tela()).toContain('E agora?')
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
