import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { TRAINING_PIECES } from '../catalog'
import { trainingGameRuntime, trainingGameRuntimeSource } from '../runtime'

type Fn = (...args: unknown[]) => unknown
/** Os métodos do `window.SZTreino` que os testes chamam (todos obrigatórios, para o typecheck). */
type Api = Record<
  | 'runProject'
  | 'jogo'
  | 'cena'
  | 'escolha'
  | 'personagem'
  | 'cenario'
  | 'pause'
  | 'resume'
  | 'disposeAll'
  | 'nome'
  | 'sortear'
  | 'valor'
  | 'conta'
  | 'mostrar'
  | 'perguntar'
  | 'certa'
  | 'dizer'
  | 'sequencia'
  | 'separar'
  | 'caixa'
  | 'resto'
  | 'itemTem'
  | 'e'
  | 'nao'
  | 'malha'
  | 'roboInicio'
  | 'tesouro'
  | 'responder'
  | 'rodadas'
  | 'tempo'
  | 'quandoAcertar'
  | 'quandoErrar'
  | 'quandoTerminar',
  Fn
>
type Win = Window & {
  SZTreino?: Api
  __szReportRound?: (info: Record<string, unknown>) => void
  __SZProjectLifecycle?: unknown
  __szTreinoExtraCss?: string[]
  __szTreinoInternals?: { ART: { paintScene: (root: unknown, art: string) => void } }
  __SZGAME_ASSETS?: Record<string, string>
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

function reset() {
  document.body.innerHTML = ''
  for (const key of ['SZTreino', '__szReportRound', '__SZProjectLifecycle', '__szTreinoExtraCss'])
    delete (win as unknown as Record<string, unknown>)[key]
  document.getElementById('szt-style')?.remove()
}
beforeEach(reset)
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
    expect(status()).toContain('cesto')
    // No cenário inicial, cada item tem um cesto de destino.
    const items = buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Item '))
    expect(items).toHaveLength(4)
    for (const item of items) {
      const name = item.getAttribute('aria-label') ?? ''
      item.click()
      const box = name.includes('vermelho') ? 'A' : 'B'
      buttons()
        .find((b) => b.getAttribute('aria-label') === `Cesto ${box}`)
        ?.click()
    }
    byText('Conferir')?.click()
    expect(status()).toContain('Isso! Vermelho de um lado, azul do outro.')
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
    byText('Andar')?.click()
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
    expect(document.body.textContent).toContain('Qual vagão falta no fim do trem?')
    expect(document.body.textContent).toContain('14')
    buttons()
      .find((b) => b.getAttribute('aria-label') === '17')
      ?.click()
    expect(status()).toContain('Encaixou! Lá vai o trem!')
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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const dialog = () => document.querySelector('[role="dialog"]')
const key = (k: string, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))

describe('motor do Jogo de Treino: defeitos consertados', () => {
  test('pondo na reta: a resposta certa é sempre uma das marcas, inteira ou não', () => {
    for (const right of [9, 0, 3, 25, 2.5, -3, 0.33, 1000]) {
      document.body.innerHTML = ''
      delete (win as unknown as Record<string, unknown>).SZTreino
      boot((api) =>
        api.jogo({
          regra: () => api.certa(right),
          rodadas: () => api.responder('reta', 4),
        }),
      )
      const mark = byText(String(right).replace('.', ',').replace('-', '−'))
      expect(mark === undefined, `marca ${right}`).toBe(false)
      mark?.click()
      expect(status(), `resposta ${right}`).toContain('Isso!')
      win.SZTreino?.disposeAll?.()
    }
  })

  test('o erro de verdadeiro ou falso repete a proposta com vírgula sem trocar o valor', () => {
    boot((api) => api.jogo({ regra: () => api.certa(0.7), rodadas: () => api.responder('vf', 4) }))
    const prompt = status()
    expect(prompt).toStartWith('A resposta é ')
    expect(prompt).not.toMatch(/\d\.\d/)
    const truth = prompt === 'A resposta é 0,7?'
    byText(truth ? 'Falso' : 'Verdadeiro')?.click()
    expect(status()).toBe(prompt + ' Quase. Tente outra vez.')
    byText(truth ? 'Verdadeiro' : 'Falso')?.click()
    expect(status()).toBe('Isso! A resposta é 0,7.')
  })

  test('pausar logo depois de acertar não trava: a próxima rodada espera o Continuar', async () => {
    const api = boot((a) => a.jogo({ regra: () => a.certa(1) }))
    byText('1')?.click()
    expect(status()).toContain('Isso!')
    api.pause()
    await wait(1500)
    expect(dialog()?.getAttribute('aria-label')).toBe('Em pausa')
    expect(document.body.textContent).toContain('Rodada 1 de 10')
    api.resume()
    expect(dialog() === null).toBe(true)
    await wait(2350)
    expect(document.body.textContent).toContain('Rodada 2 de 10')
    byText('1')?.click()
    expect(status()).toContain('Isso!')
  }, 10000)

  test('pausar com o robô andando: os passos esperam o Continuar', async () => {
    const api = boot((a) =>
      a.jogo({
        regra: () => {
          a.malha(2, 2)
          a.roboInicio(1, 1)
          a.tesouro(2, 2)
        },
        rodadas: () => a.responder('caminho', 0),
      }),
    )
    buttons()
      .find((b) => b.getAttribute('aria-label') === 'Andar para baixo')
      ?.click()
    buttons()
      .find((b) => b.getAttribute('aria-label') === 'Andar para a direita')
      ?.click()
    byText('Andar')?.click()
    api.pause()
    await wait(800)
    expect(dialog()?.getAttribute('aria-label')).toBe('Em pausa')
    api.resume()
    await wait(900)
    expect(status()).toContain('O robô chegou ao tesouro')
  }, 10000)

  test('regra sem resposta certa: aviso para quem montou e botão de seguir, nunca "undefined"', () => {
    const cases: [string, (api: Api) => void, string, string][] = [
      ['áreas vazias', () => {}, 'tocar', 'Falta a resposta certa'],
      [
        'só Perguntar',
        (api) => api.perguntar('Quanto é 2 + 2?'),
        'tocar',
        'Falta a resposta certa',
      ],
      ['caixas sem separar', (api) => api.certa(3), 'caixas', 'Separar itens'],
      ['ordenar sem números', (api) => api.certa(3), 'ordenar', 'pôr em ordem'],
      ['verdadeiro ou falso sem resposta', () => {}, 'vf', 'Falta a resposta certa'],
    ]
    for (const [name, rule, mechanic, warning] of cases) {
      document.body.innerHTML = ''
      delete (win as unknown as Record<string, unknown>).SZTreino
      const rounds: Record<string, unknown>[] = []
      win.__szReportRound = (info) => rounds.push(info)
      let hits = 0
      boot((api) =>
        api.jogo({
          regra: () => rule(api),
          rodadas: () => {
            api.responder(mechanic, 4)
            api.quandoAcertar(() => {
              hits += 1
            })
          },
        }),
      )
      expect(document.body.textContent?.includes('undefined'), name).toBe(false)
      expect(document.querySelector('[role="alert"]')?.textContent, name).toContain(warning)
      byText('Próxima rodada')?.click()
      expect(document.body.textContent, name).toContain('Rodada 2 de 10')
      expect(hits, name).toBe(0)
      expect(rounds, name).toHaveLength(0)
      win.SZTreino?.disposeAll?.()
    }
  })

  test('tempo para responder: relógio na barra, para na pausa e passa a rodada sem tirar pontos', async () => {
    const rounds: Record<string, unknown>[] = []
    win.__szReportRound = (info) => rounds.push(info)
    let misses = 0
    const api = boot((a) =>
      a.jogo({
        regra: () => a.certa(1),
        rodadas: () => {
          a.tempo(1)
          a.quandoErrar(() => {
            misses += 1
          })
        },
      }),
    )
    expect(document.querySelector('.szt-clock')?.textContent).toContain('1')
    api.pause()
    await wait(1200)
    expect(status().includes('tempo acabou')).toBe(false)
    api.resume()
    await wait(1150)
    expect(status()).toContain('O tempo acabou')
    expect(rounds).toEqual([{ round: 1, total: 10, correct: false, firstTry: false }])
    expect(misses).toBe(0)
    await wait(2350)
    expect(document.body.textContent).toContain('Rodada 2 de 10')
  }, 10000)

  test('tempo para responder: acertar para o relógio; sem tempo não há relógio', async () => {
    boot((a) =>
      a.jogo({
        regra: () => a.certa(1),
        rodadas: () => a.tempo(1),
      }),
    )
    byText('1')?.click()
    await wait(1100)
    expect(status()).toContain('Isso!')
    win.SZTreino?.disposeAll?.()
    document.body.innerHTML = ''
    delete (win as unknown as Record<string, unknown>).SZTreino
    boot((a) => a.jogo({ regra: () => a.certa(1) }))
    expect(document.querySelector('.szt-clock') === null).toBe(true)
  }, 10000)

  test('legendas: começam desligadas; ligadas na pausa, a fala aparece numa faixa e some ao desligar', () => {
    const api = boot((a) =>
      a.jogo({
        regra: () => {
          a.perguntar('Quanto é 1 + 1?')
          a.certa(2)
        },
      }),
    )
    const caption = () => document.querySelector('.szt-cap')?.textContent ?? null
    expect(caption()).toBeNull()
    api.pause()
    byText('Legendas: desligado')?.click()
    api.resume()
    api.dizer('Vamos lá!')
    expect(caption()).toBe('Vamos lá!')
    api.pause()
    byText('Legendas: ligado')?.click()
    api.resume()
    expect(caption()).toBeNull()
    api.dizer('Outra fala')
    expect(caption()).toBeNull()
  })

  test('digitando o número: o teclado segue depois de errar e de pausar; Enter no Conferir responde uma vez', () => {
    let misses = 0
    const api = boot((a) =>
      a.jogo({
        regra: () => a.certa(7),
        rodadas: () => {
          a.responder('digitar', 4)
          a.quandoErrar(() => {
            misses += 1
          })
        },
      }),
    )
    const typed = () => document.querySelector('.szm-typed')?.textContent?.trim()
    key('3')
    expect(typed()).toBe('3')
    key('Enter')
    expect(status()).toContain('Quase')
    expect(misses).toBe(1)
    key('4')
    expect(typed()).toBe('4')
    api.pause()
    api.resume()
    key('Backspace')
    key('5')
    expect(typed()).toBe('5')
    const confirm = byText('Conferir') as HTMLButtonElement
    confirm.focus()
    key('Enter', confirm)
    expect(misses).toBe(1)
    confirm.click()
    expect(misses).toBe(2)
    key('7')
    key('Enter')
    expect(status()).toContain('Isso!')
  })

  test('o listener do teclado sai no disposeAll', () => {
    let misses = 0
    const api = boot((a) =>
      a.jogo({
        regra: () => a.certa(7),
        rodadas: () => {
          a.responder('digitar', 4)
          a.quandoErrar(() => {
            misses += 1
          })
        },
      }),
    )
    api.disposeAll()
    key('3')
    key('Enter')
    expect(misses).toBe(0)
  })

  test('números grandes não congelam: reta e dinheiro mostram uma versão resumida', () => {
    boot((api) =>
      api.jogo({
        regra: () => {
          api.mostrar('reta', 0, 1000000)
          api.certa(1)
        },
      }),
    )
    expect(document.querySelectorAll('.szp-tick').length).toBeLessThanOrEqual(12)
    expect(
      document.querySelector('[aria-label="Reta numérica: começa em 0 e salta 1000000"]') === null,
    ).toBe(false)
    win.SZTreino?.disposeAll?.()
    document.body.innerHTML = ''
    delete (win as unknown as Record<string, unknown>).SZTreino
    boot((api) =>
      api.jogo({
        regra: () => {
          api.mostrar('dinheiro', 1000000)
          api.certa(1)
        },
      }),
    )
    const money = document.querySelector('[aria-label="R$ 1000000,00"]')
    expect(money === null).toBe(false)
    expect(money?.querySelectorAll('.szp-note, .szp-coin').length).toBeLessThanOrEqual(9)
    expect(money?.textContent).toContain('× 50000')
  })

  test('continuar na tela de fim só redesenha: quandoTerminar e a fala não se repetem', async () => {
    let ends = 0
    const api = boot((a) =>
      a.jogo({
        regra: () => a.certa(1),
        rodadas: () => {
          a.rodadas(1)
          a.quandoTerminar(() => {
            ends += 1
          })
        },
      }),
    )
    byText('1')?.click()
    await wait(2350)
    expect(document.body.textContent).toContain('Você jogou 1 rodada')
    expect(ends).toBe(1)
    api.pause()
    api.resume()
    expect(ends).toBe(1)
    expect(document.body.textContent).toContain('Você jogou 1 rodada')
    expect(document.querySelector('.jt-award p')?.textContent).toBe('1 de primeira.')
    expect(byText('Jogar de novo') === undefined).toBe(false)
  }, 10000)

  test('a arte do projeto no fundo não injeta CSS pelo endereço', () => {
    boot((api) => api.jogo({ regra: () => api.certa(1) }))
    const internals = win.__szTreinoInternals
    expect(internals === undefined).toBe(false)
    win.__SZGAME_ASSETS = { fundo: 'x.png"); color: red; background: url(\\evil' }
    const fake: { style: { background?: string } } = { style: {} }
    try {
      internals?.ART.paintScene(fake, 'fundo')
    } finally {
      delete win.__SZGAME_ASSETS
    }
    const inner =
      /^center \/ cover no-repeat url\("(.*)"\)$/.exec(fake.style.background ?? '')?.[1] ?? ''
    expect(inner).toBe('x.png%22%29;%20color:%20red;%20background:%20url%28%5Cevil')
  })
})

describe('Cena final e devolução das peças', () => {
  test('os cartões de procurar cabem no quadro com a palavra inteira, do celular ao computador', () => {
    const sizes = { clientWidth: 0, clientHeight: 0 }
    const saved = Object.entries(sizes).map(([key]) => {
      const before = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get: () => sizes[key as keyof typeof sizes],
      })
      return [key, before] as const
    })
    try {
      for (const [width, height, area] of [
        [320, 560, [366 / 390, 448 / 740]],
        [390, 740, [366 / 390, 448 / 740]],
        [1013, 720, [681 / 1013, 457 / 720]],
      ] as const)
        for (const pairs of [1, 2, 3, 4, 5, 6, 8]) {
          Object.assign(sizes, { clientWidth: width, clientHeight: height })
          reset()
          const api = boot((g) => {
            const more = g as Api & Record<'espalhar' | 'parecido' | 'quantosAchar', Fn>
            g.jogo({
              regra: () => {
                more.espalhar('borboleta')
                more.parecido('dinossauro')
                more.quantosAchar(pairs)
              },
              rodadas: () => g.rodadas(2),
            })
          })
          const row = document.querySelector('.jt-cards') as HTMLElement
          const value = (name: string) => Number.parseFloat(row.style.getPropertyValue(name))
          const columns = value('--tracks') / 2
          const lines = Math.ceil((pairs * 2) / columns)
          const room = (width * area[0] - 10 * (columns - 1)) / columns - 10
          const tall = lines * value('--high') + 10 * (lines - 1) + 64
          expect([width, pairs, tall <= height * area[1] + 0.5]).toEqual([width, pairs, true])
          expect([width, pairs, 'dinossauro'.length * value('--type') * 0.6 <= room + 0.5]).toEqual(
            [width, pairs, true],
          )
          expect(Number(row.dataset.rest)).toBe((pairs * 2) % columns)
          expect(row.querySelectorAll('button')).toHaveLength(pairs * 2)
          api.disposeAll()
        }
    } finally {
      for (const [key, before] of saved) {
        if (before) Object.defineProperty(HTMLElement.prototype, key, before)
        else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key]
      }
    }
  })

  test('A última decisão conserva a Nina calma durante a festa', async () => {
    boot((a) =>
      a.jogo({
        visual: () => a.personagem('pronta:gata'),
        regra: () => {
          a.cena('início', 'A Nina ficou brava.')
          a.escolha('Contar', 'calma', 'boa')
          a.cena('calma', 'Você contou tudo. A raiva foi ficando menor.')
          a.escolha('Pensar no próximo treino', 'fim', 'boa')
        },
        rodadas: () => {
          a.responder('historia', 2)
          a.rodadas(2)
        },
      }),
    )
    const choose = (name: string) =>
      buttons()
        .find((b) => b.getAttribute('aria-label') === name)
        ?.click()
    choose('Contar')
    expect(status()).toContain('foi ficando menor')
    expect(document.querySelector('.szt-host')?.getAttribute('data-pose')).toContain('hug')
    await wait(2350)
    choose('Pensar no próximo treino')
    expect(status()).toContain('Boa escolha!')
    expect(status()).toContain('foi ficando menor')
    expect(status()).not.toContain('ficou brava')
  })
  for (const n of [1, 2, 3]) {
    test('Oito peças em uma das ' + n + ' caixas mantêm seus próprios lugares', () => {
      const items = ['peteca', 'pano', 'tecido', 'sacola', 'pipoca', 'tomate', 'peruca', 'chapéu']
      boot((a) =>
        a.jogo({
          visual: () => a.cenario('pronta:aeroporto'),
          regra: () => {
            a.separar(8, items.join(','))
            a.caixa('A', a.itemTem('e'))
            if (n === 3) a.caixa('C', a.itemTem('o'))
            a.resto(n === 1 ? 'A' : 'B')
          },
          rodadas: () => a.responder('caixas', 4),
        }),
      )
      const hit = (name: string) =>
        buttons()
          .find((b) => b.getAttribute('aria-label') === name)
          ?.click()
      for (const item of items) {
        hit('Item ' + item)
        hit('Caixa A')
      }
      expect(document.querySelectorAll('.jt-crate')).toHaveLength(n)
      const packed = [...document.querySelectorAll<HTMLElement>('.jt-parcel')]
      expect(packed).toHaveLength(8)
      expect(
        new Set(packed.map((cell) => cell.style.gridColumn + '-' + cell.style.gridRow)).size,
      ).toBe(8)
      byText('Conferir')?.click()
      const expected = items.filter((item) => n !== 1 && !item.includes('e'))
      expect(document.querySelectorAll('.jt-item')).toHaveLength(expected.length)
      for (const item of expected)
        expect(buttons().some((b) => b.getAttribute('aria-label') === 'Item ' + item)).toBe(true)
    })
  }
})
