import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { TRAINING_PIECES } from '../catalog'
import { trainingGameRuntime, trainingGameRuntimeSource } from '../runtime'

type Api = Record<string, (...args: unknown[]) => unknown>
type Win = Window & {
  SZTreino?: Api
  __szReportRound?: (info: Record<string, unknown>) => void
  __SZProjectLifecycle?: unknown
  __szTreinoExtraCss?: string[]
}
const win = window as unknown as Win

function boot(project: (api: Api) => void): Api {
  // O teste roda o motor como a prévia roda: o texto inteiro, de uma vez, no escopo global.
  new Function(trainingGameRuntimeSource)()
  const api = win.SZTreino as Api
  api.runProject(() => project(api))
  return api
}

const buttons = () => [...document.querySelectorAll('button')] as HTMLButtonElement[]
const byText = (text: string) => buttons().find((b) => b.textContent?.trim() === text)
const status = () => document.querySelector('[role="status"]')?.textContent ?? ''

beforeEach(() => {
  document.body.innerHTML = ''
  for (const key of ['SZTreino', '__szReportRound', '__SZProjectLifecycle', '__szTreinoExtraCss'])
    delete (win as unknown as Record<string, unknown>)[key]
  document.getElementById('szt-style')?.remove()
})
afterEach(() => {
  win.SZTreino?.disposeAll?.()
})

describe('motor do Jogo de Treino', () => {
  test('o texto injetado não tem crase nem interpolação', () => {
    expect(trainingGameRuntime.includes('`')).toBe(false)
    expect(trainingGameRuntime.includes('${')).toBe(false)
  })

  test('a partida começa sozinha, mostra a pergunta e as opções da regra', () => {
    boot((api) =>
      api.jogo({
        visual: () => api.nome('Fábrica de grupos'),
        regra: () => {
          api.sortear('grupos', 3, 3)
          api.sortear('itens', 4, 4)
          api.mostrar('grupos', api.valor('grupos'), api.valor('itens'))
          api.perguntar('Quantas maçãs ao todo?')
          api.certa(api.conta('grupos', '*', 'itens'))
        },
        rodadas: () => api.responder('tocar', 4),
      }),
    )
    expect(document.body.textContent).toContain('Quantas maçãs ao todo?')
    expect(document.body.textContent).toContain('Rodada 1 de 10')
    expect(byText('12')).toBeDefined()
    expect(document.querySelector('[aria-label="3 grupos com 4 em cada"]')).not.toBeNull()
  })

  test('errar mantém a pergunta e não conta acerto; acertar avisa a rodada', () => {
    const rounds: Record<string, unknown>[] = []
    win.__szReportRound = (info) => rounds.push(info)
    boot((api) =>
      api.jogo({
        regra: () => {
          api.perguntar('2 + 3?')
          api.certa(5)
        },
      }),
    )
    const wrong = buttons().find((b) => /^\d+$/.test(b.textContent ?? '') && b.textContent !== '5')
    wrong?.click()
    expect(status()).toContain('Quase')
    expect(document.body.textContent).toContain('2 + 3?')
    expect(rounds).toHaveLength(0)
    byText('5')?.click()
    expect(status()).toContain('Isso!')
    expect(rounds).toEqual([{ round: 1, total: 10, correct: true, firstTry: false }])
  })

  test('as caixas rodam a regra de novo para cada item', () => {
    let api!: Api
    boot((a) => {
      api = a
      a.jogo({
        regra: () => {
          a.separar(4, 'círculo vermelho, triângulo azul, círculo azul, quadrado vermelho')
          a.caixa('A', a.e(a.itemTem('vermelho'), a.nao(a.itemTem('triângulo'))))
          a.resto('B')
        },
        rodadas: () => a.responder('caixas', 2),
      })
    })
    expect(api).toBeDefined()
    // Cada item aparece como botão; a resposta esperada é uma caixa por item.
    const items = buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Item '))
    expect(items).toHaveLength(4)
    for (const item of items) {
      const name = item.getAttribute('aria-label') ?? ''
      item.click()
      const box = name.includes('vermelho') ? 'A' : 'B'
      buttons()
        .find((b) => b.getAttribute('aria-label') === `Caixa ${box}`)
        ?.click()
    }
    byText('Conferir')?.click()
    expect(status()).toContain('Tudo na caixa certa')
  })

  test('o robô chega ao tesouro pelos comandos', async () => {
    boot((api) =>
      api.jogo({
        regra: () => {
          api.malha(2, 2)
          api.roboInicio(1, 1)
          api.tesouro(2, 2)
        },
        rodadas: () => api.responder('caminho', 0),
      }),
    )
    buttons()
      .find((b) => b.getAttribute('aria-label') === 'Andar para baixo')
      ?.click()
    buttons()
      .find((b) => b.getAttribute('aria-label') === 'Andar para a direita')
      ?.click()
    byText('Rodar o robô')?.click()
    await new Promise((resolve) => setTimeout(resolve, 900))
    expect(status()).toContain('O robô chegou ao tesouro')
  })

  test('pausar e continuar; descartar tira a tela', () => {
    const api = boot((a) => a.jogo({ regra: () => a.certa(1) }))
    api.pause()
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Em pausa')
    api.resume()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    api.disposeAll()
    expect(document.querySelector('.szt')).toBeNull()
  })

  test('a sequência pede o próximo número', () => {
    boot((api) =>
      api.jogo({
        regra: () => api.sequencia(2, 3),
        rodadas: () => api.responder('sequencia', 3),
      }),
    )
    expect(document.body.textContent).toContain('Qual é o próximo número?')
    expect(document.body.textContent).toContain('14')
    buttons()
      .find((b) => b.getAttribute('aria-label') === '17')
      ?.click()
    expect(status()).toContain('Isso!')
  })

  test('toda peça da paleta desenha a pergunta com rótulo para o leitor de tela', () => {
    const samples: Record<string, [unknown, unknown]> = {
      grafico: ['maçã: 5, banana: 8', ''],
      roleta: ['vermelho, azul, amarelo', ''],
      formas: [5, ''],
      dinheiro: [7.5, ''],
    }
    for (const [, kind] of TRAINING_PIECES) {
      document.body.innerHTML = ''
      delete (win as unknown as Record<string, unknown>).SZTreino
      const [a, b] = samples[kind] ?? [3, 4]
      boot((api) =>
        api.jogo({
          regra: () => {
            api.mostrar(kind, a, b)
            api.certa(1)
          },
        }),
      )
      const stage = document.querySelector('.szt-stage')
      expect(stage?.children.length, kind).toBeGreaterThan(0)
      expect(stage?.querySelector('[role="img"]')?.getAttribute('aria-label'), kind).toBeTruthy()
      win.SZTreino?.disposeAll?.()
    }
  })
})
