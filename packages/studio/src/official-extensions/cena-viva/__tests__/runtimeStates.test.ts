import { afterEach, describe, expect, test } from 'bun:test'
import { cenaEngineSource } from '../runtimeEngine'
import { CENA_VIEW_MARKER, cenaStageShellSource } from '../runtimeStage'
import {
  CENA_MAX_PENDING_SIGNALS,
  CENA_MAX_SIGNAL_DELIVERIES,
  CENA_MAX_UNTIL_ACTIVE_MS,
  CENA_MAX_UNTIL_ITERATIONS,
  type CenaCondition,
  type CenaSignal,
} from '../stateVocabulary'

interface Self {
  luz(value: 'acender' | 'apagar'): void
  cara(value: 'feliz' | 'triste' | 'bravo' | 'surpreso'): void
  andar(direction: string, count: number): void
  estrela(): void
  iniciarEstrelas(count: number): void
  acrescentarEstrelas(count: number): void
  retirarEstrelas(count: number): void
  reiniciarEstrelas(): void
  se(condition: CenaCondition, body: () => void): void
  repetirAte(condition: CenaCondition, body: () => void): void
  repetir(count: number | 'sempre', body: () => void): void
  esperar(time: number): void
  falar(recording: string): void
  enviarSinal(signal: CenaSignal): void
  mudarCena(scene: string): void
  fim(): void
}
interface Script {
  quando: string
  quem: string
  com: string[]
  fazer(self: Self): void
}
interface State {
  palco: '2d' | '3d'
  cena: string
  luz: boolean
  estrelas: number
  estrelasIniciais: number
  condicao: { id: CenaCondition; resultado: boolean } | null
  aviso: string
  sinal: string
  fim: boolean
  rodando: number
  personagens: { quem: string; coluna: number; linha: number; cara: string }[]
}
interface Api {
  cena(definition: unknown): void
  runProject(program: () => void): void
  estado(): State
  usarPalco(stage: Record<string, (...args: unknown[]) => unknown>): void
  tocar(actor: string): void
  pause(): void
  resume(): void
  stop(): void
  restart(): void
  disposeAll(): void
}

const CAT = 'pronta:gato'
const FISH = 'pronta:peixe'
const on = (quando: string, fazer: Script['fazer'], com: string[] = [], quem = CAT): Script => ({
  quando,
  quem,
  com,
  fazer,
})

/** Relógio e janela próprios: nenhum timer/global do runner precisa ser substituído. */
function harness(scripts: Script[], palco: '2d' | '3d' = '2d') {
  let now = 0
  let nextId = 1
  let queue: { id: number; at: number; fn: () => void }[] = []
  const calls: { method: string; args: unknown[] }[] = []
  const warnings: string[] = []
  const performance = { now: () => now }
  const win = {
    performance,
    addEventListener: () => {},
    removeEventListener: () => {},
  } as unknown as { SZCenaViva: Api; SZGame2D?: unknown; performance: typeof performance }
  const setTimer = (fn: () => void, ms = 0) => {
    const id = nextId++
    queue.push({ id, at: now + Math.max(0, ms), fn })
    return id
  }
  const clearTimer = (id: number) => {
    queue = queue.filter((timer) => timer.id !== id)
  }
  new Function('window', 'performance', 'setTimeout', 'clearTimeout', 'console', cenaEngineSource)(
    win,
    performance,
    setTimer,
    clearTimer,
    { warn: (message: string) => warnings.push(message) },
  )
  const api = win.SZCenaViva
  const stage: Record<string, (...args: unknown[]) => number> = {}
  for (const method of ['mount', 'stars', 'light', 'condition', 'notice', 'signal', 'celebrate'])
    stage[method] = (...args) => {
      calls.push({ method, args })
      return 0
    }
  api.usarPalco(stage)
  api.runProject(() =>
    api.cena({
      palco,
      inicio: 'pronta:praia',
      elenco: [
        { quem: CAT, coluna: 1, linha: 2 },
        { quem: FISH, coluna: 4, linha: 0 },
      ],
      roteiros: scripts,
    }),
  )
  function advance(ms: number) {
    const until = now + ms
    let executed = 0
    for (;;) {
      queue.sort((a, b) => a.at - b.at || a.id - b.id)
      const timer = queue[0]
      if (!timer || timer.at > until) break
      if (++executed > 100_000) throw new Error('O motor deixou de ceder o controle ao relógio.')
      queue.shift()
      now = timer.at
      timer.fn()
    }
    now = until
  }
  return { api, stage, calls, warnings, advance, win, setTimer, clearTimer, performance }
}

const face = (api: Api, actor = CAT) =>
  api.estado().personagens.find((person) => person.quem === actor)?.cara
const celebrateCount = (calls: ReturnType<typeof harness>['calls']) =>
  calls.filter((call) => call.method === 'celebrate').length

describe('Cena Viva: perguntas sobre o estado que está no palco', () => {
  test('a condição é consultada ao executar, depois das mudanças, e não ao gravar o roteiro', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.luz('apagar')
        eu.se('luz-acesa', () => eu.cara('bravo'))
        eu.se('luz-apagada', () => eu.cara('feliz'))
        eu.acrescentarEstrelas(2)
        eu.se('estrelas-0', () => eu.retirarEstrelas(2))
        eu.se('estrelas-2', () => eu.acrescentarEstrelas(1))
      }),
    ])
    h.advance(0)
    expect(face(h.api)).toBe('feliz')
    expect(h.api.estado().estrelas).toBe(3)
    expect(h.calls.filter((call) => call.method === 'condition').map((call) => call.args)).toEqual([
      ['luz-acesa', false],
      ['luz-apagada', true],
      ['estrelas-0', false],
      ['estrelas-2', true],
    ])
  })

  test('a pergunta volta a ler a quantidade a cada passagem pela repetição', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetir(3, () => {
          eu.se('estrelas-1', () => eu.cara('feliz'))
          eu.acrescentarEstrelas(1)
        })
      }),
    ])
    h.advance(0)
    expect(face(h.api)).toBe('feliz')
    expect(
      h.calls.filter((call) => call.method === 'condition').map((call) => call.args[1]),
    ).toEqual([false, true, false])
    expect(h.api.estado().condicao).toEqual({ id: 'estrelas-1', resultado: false })
  })

  test('uma condição fora do vocabulário não se transforma em comparação livre', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.se('estrelas-99' as CenaCondition, () => eu.fim())
        eu.repetirAte('luz || estrelas' as CenaCondition, () => eu.estrela())
        eu.cara('feliz')
      }),
    ])
    h.advance(100)
    expect(h.api.estado().estrelas).toBe(0)
    expect(h.api.estado().fim).toBe(false)
    expect(face(h.api)).toBe('feliz')
    expect(h.warnings.length).toBe(2)
  })
})

describe('Cena Viva: início e mudanças da contagem', () => {
  for (const palco of ['2d', '3d'] as const)
    test(`${palco}: reiniciar restaura o início configurado, sem virar conquista`, () => {
      const h = harness(
        [
          on('comecar', (eu) => {
            eu.iniciarEstrelas(2)
            eu.retirarEstrelas(3)
            eu.reiniciarEstrelas()
            eu.acrescentarEstrelas(3)
          }),
          on('juntar', (eu) => eu.cara('bravo'), ['2']),
          on('juntar', (eu) => eu.cara('feliz'), ['3']),
        ],
        palco,
      )
      h.advance(0)
      expect(h.api.estado().estrelasIniciais).toBe(2)
      expect(h.api.estado().estrelas).toBe(3)
      expect(face(h.api)).toBe('feliz')
      expect(h.calls.filter((call) => call.method === 'stars').map((call) => call.args)).toEqual([
        [2, 2],
        [0, 2],
        [2, 2],
        [3, 2],
      ])
    })

  test('iniciar, retirar e reiniciar nunca disparam juntar; saturação também não repete o evento', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.iniciarEstrelas(3)
        eu.retirarEstrelas(1)
        eu.reiniciarEstrelas()
        eu.acrescentarEstrelas(1)
      }),
      on('juntar', (eu) => eu.fim(), ['2']),
      on('juntar', (eu) => eu.fim(), ['3']),
    ])
    h.advance(100)
    expect(h.api.estado().fim).toBe(false)
    expect(celebrateCount(h.calls)).toBe(0)
    expect(h.api.estado().estrelas).toBe(3)
  })

  test('sem início configurado, reiniciar volta a zero; valores inválidos não mudam a contagem', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.acrescentarEstrelas(2)
        eu.reiniciarEstrelas()
        eu.iniciarEstrelas(1.5)
        eu.iniciarEstrelas(4)
        eu.acrescentarEstrelas(-1)
        eu.retirarEstrelas(Number.NaN)
      }),
    ])
    h.advance(0)
    expect(h.api.estado().estrelas).toBe(0)
    expect(h.api.estado().estrelasIniciais).toBe(0)
  })

  test('somar e tirar sem Começar com mantém o palco no mesmo lugar no primeiro toque', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.acrescentarEstrelas(1)
        eu.retirarEstrelas(1)
      }),
    ])
    h.advance(0)
    expect(h.calls.filter((call) => call.method === 'stars').map((call) => call.args)).toEqual([
      [1],
      [0],
    ])
  })

  test('estrela antigo mantém soma de uma e não pede o painel novo', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.estrela()
        eu.estrela()
        eu.estrela()
        eu.estrela()
      }),
    ])
    h.advance(0)
    expect(h.calls.filter((call) => call.method === 'stars').map((call) => call.args)).toEqual([
      [1],
      [2],
      [3],
    ])
    expect(h.api.estado().estrelas).toBe(3)
    expect(h.api.estado().condicao).toBeNull()
    expect(h.api.estado().aviso).toBe('')
  })
})

describe('Cena Viva: repetir até com término e interrupção', () => {
  test('já verdadeira: não executa o corpo nem uma vez', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetirAte('luz-acesa', () => eu.estrela())
        eu.cara('feliz')
      }),
    ])
    h.advance(100)
    expect(h.api.estado().estrelas).toBe(0)
    expect(face(h.api)).toBe('feliz')
    expect(h.api.estado().rodando).toBe(0)
  })

  test('a própria ação chega à condição, que fica observável antes da continuação', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetirAte('estrelas-3', () => eu.acrescentarEstrelas(1))
        eu.cara('feliz')
      }),
    ])
    h.advance(100)
    expect(h.api.estado().estrelas).toBe(3)
    expect(h.api.estado().condicao).toEqual({ id: 'estrelas-3', resultado: true })
    expect(face(h.api)).toBe('feliz')
    expect(h.api.estado().aviso).toBe('')
  })

  test('corpo instantâneo cede controle: outro toque pode satisfazer a condição', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.luz('apagar')
        eu.repetirAte('luz-acesa', () => eu.cara('triste'))
        eu.cara('feliz')
      }),
      on('tocar', (eu) => eu.luz('acender'), [], FISH),
    ])
    h.advance(100)
    expect(h.api.estado().rodando).toBe(1)
    h.api.tocar(FISH)
    h.advance(100)
    expect(face(h.api)).toBe('feliz')
    expect(h.api.estado().rodando).toBe(0)
  })

  test('corpo vazio também cede controle e termina no limite, sem executar a cauda', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetirAte('luz-apagada', () => {})
        eu.fim()
      }),
      on('tocar', (eu) => eu.cara('feliz'), [], FISH),
    ])
    h.advance(CENA_MAX_UNTIL_ITERATIONS * 16 + 100)
    expect(h.api.estado().aviso).toContain('não chegou à condição')
    expect(h.api.estado().rodando).toBe(0)
    expect(h.api.estado().fim).toBe(false)
    expect(celebrateCount(h.calls)).toBe(0)
    h.api.tocar(FISH)
    h.advance(0)
    expect(face(h.api, FISH)).toBe('feliz')
  })

  test('pausa longa não consome o limite de tempo ativo', () => {
    const h = harness([on('comecar', (eu) => eu.repetirAte('luz-apagada', () => eu.esperar(3)))])
    h.advance(1000)
    h.api.pause()
    h.advance(CENA_MAX_UNTIL_ACTIVE_MS * 2)
    expect(h.api.estado().aviso).toBe('')
    h.api.resume()
    h.advance(CENA_MAX_UNTIL_ACTIVE_MS - 1001)
    expect(h.api.estado().rodando).toBe(1)
    expect(h.api.estado().aviso).toBe('')
    h.advance(1)
    expect(h.api.estado().rodando).toBe(0)
    expect(h.api.estado().aviso).toContain('esperou demais')
  })

  test('um sempre aninhado não burla o limite externo de tempo', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetirAte('luz-apagada', () => eu.repetir('sempre', () => eu.cara('triste')))
        eu.fim()
      }),
    ])
    h.advance(CENA_MAX_UNTIL_ACTIVE_MS)
    expect(h.api.estado().rodando).toBe(0)
    expect(h.api.estado().aviso).toContain('esperou demais')
    expect(celebrateCount(h.calls)).toBe(0)
  })

  test('um contato que chegaria após o limite não reativa a sequência interrompida', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetirAte('luz-apagada', () => {
          eu.falar('fala-1')
          eu.andar('direita', 1)
        })
        eu.fim()
      }),
      on(
        'comecar',
        (eu) => {
          eu.andar('esquerda', 2)
          eu.andar('baixo', 2)
        },
        [],
        FISH,
      ),
      on('encostar', (eu) => eu.fim(), [CAT], FISH),
    ])
    h.stage.recording = () => CENA_MAX_UNTIL_ACTIVE_MS - 100
    h.advance(CENA_MAX_UNTIL_ACTIVE_MS + 360)
    expect(h.api.estado().aviso).toContain('esperou demais')
    expect(h.api.estado().rodando).toBe(0)
    expect(h.api.estado().fim).toBe(false)
    expect(celebrateCount(h.calls)).toBe(0)
  })

  for (const action of ['stop', 'disposeAll'] as const)
    test(`${action} cancela a repetição e sua continuação`, () => {
      const h = harness([
        on('comecar', (eu) => {
          eu.repetirAte('luz-apagada', () => eu.esperar(1))
          eu.fim()
        }),
      ])
      h.advance(100)
      h.api[action]()
      h.advance(CENA_MAX_UNTIL_ACTIVE_MS * 2)
      expect(h.api.estado().rodando).toBe(0)
      expect(celebrateCount(h.calls)).toBe(0)
      expect(h.warnings.length).toBe(0)
    })

  test('a pergunta do começo vê a luz que outro programa apagou, em qualquer ordem', () => {
    const apaga = on('comecar', (eu) => eu.luz('apagar'), [], FISH)
    const pergunta = on('comecar', (eu) => {
      eu.repetirAte('luz-acesa', () => eu.esperar(1))
      eu.cara('feliz')
    })
    for (const ordem of [
      [apaga, pergunta],
      [pergunta, apaga],
    ]) {
      const h = harness(ordem)
      h.advance(600)
      expect(h.api.estado().luz).toBe(false)
      expect(h.api.estado().rodando).toBe(1)
    }
  })

  test('reinício descarta o tempo/aviso anterior e não duplica a repetição', () => {
    const h = harness([on('comecar', (eu) => eu.repetirAte('luz-apagada', () => eu.esperar(3)))])
    h.advance(CENA_MAX_UNTIL_ACTIVE_MS)
    expect(h.api.estado().aviso.length > 0).toBe(true)
    h.api.restart()
    h.advance(1000)
    expect(h.api.estado().aviso).toBe('')
    expect(h.api.estado().rodando).toBe(1)
    h.advance(CENA_MAX_UNTIL_ACTIVE_MS - 1000)
    expect(h.api.estado().rodando).toBe(0)
  })

  test('mudar de cena encerra a repetição antes de seus próximos passos', () => {
    const h = harness([
      on('comecar', (eu) => {
        eu.repetirAte('luz-apagada', () => eu.mudarCena('pronta:floresta'))
        eu.fim()
      }),
      on('cena', (eu) => eu.cara('feliz'), ['pronta:floresta']),
    ])
    h.advance(1000)
    expect(h.api.estado().cena).toBe('pronta:floresta')
    expect(face(h.api)).toBe('feliz')
    expect(h.api.estado().rodando).toBe(0)
    expect(celebrateCount(h.calls)).toBe(0)
  })
})

describe('Cena Viva: sinais pictóricos cooperativos', () => {
  test('emissão é assíncrona e alcança todos os receptores do mesmo sinal', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on('sinal', (eu) => eu.cara('feliz'), ['sol']),
      on('sinal', (eu) => eu.cara('surpreso'), ['sol'], FISH),
      on('sinal', (eu) => eu.fim(), ['lua']),
    ])
    h.advance(0)
    expect(face(h.api)).toBe('')
    h.advance(16)
    expect(face(h.api)).toBe('feliz')
    expect(face(h.api, FISH)).toBe('surpreso')
    expect(h.api.estado().fim).toBe(false)
    expect(h.api.estado().sinal).toBe('sol')
  })

  test('ciclo direto interrompe a sequência sem executar sua cauda', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on(
        'sinal',
        (eu) => {
          eu.enviarSinal('sol')
          eu.fim()
        },
        ['sol'],
      ),
      on('tocar', (eu) => eu.cara('feliz'), [], FISH),
    ])
    h.advance(1000)
    expect(h.api.estado().aviso).toContain('mesmo programa')
    expect(h.api.estado().rodando).toBe(0)
    expect(celebrateCount(h.calls)).toBe(0)
    h.api.tocar(FISH)
    h.advance(0)
    expect(face(h.api, FISH)).toBe('feliz')
  })

  test('ciclo sol → lua → sol é interrompido', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on('sinal', (eu) => eu.enviarSinal('lua'), ['sol']),
      on(
        'sinal',
        (eu) => {
          eu.enviarSinal('sol')
          eu.fim()
        },
        ['lua'],
      ),
    ])
    h.advance(1000)
    expect(h.api.estado().aviso).toContain('mesmo programa')
    expect(h.api.estado().rodando).toBe(0)
    expect(celebrateCount(h.calls)).toBe(0)
  })

  test('a causalidade também atravessa eventos de luz: sinal → luz → sinal', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on(
        'sinal',
        (eu) => {
          eu.luz('apagar')
          eu.luz('acender')
        },
        ['sol'],
      ),
      on('acender', (eu) => {
        eu.enviarSinal('sol')
        eu.fim()
      }),
    ])
    h.advance(1000)
    expect(h.api.estado().aviso).toContain('mesmo programa')
    expect(h.api.estado().rodando).toBe(0)
    expect(celebrateCount(h.calls)).toBe(0)
  })

  test('emissões independentes posteriores continuam válidas', () => {
    const h = harness([
      on('tocar', (eu) => eu.enviarSinal('coracao')),
      on('sinal', (eu) => eu.acrescentarEstrelas(1), ['coracao'], FISH),
    ])
    for (let i = 0; i < 3; i++) {
      h.api.tocar(CAT)
      h.advance(32)
    }
    expect(h.api.estado().estrelas).toBe(3)
    expect(h.api.estado().aviso).toBe('')
  })

  test('trocar de cena conserva a causalidade e não abre um caminho para ciclos', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on('sinal', (eu) => eu.mudarCena('pronta:floresta'), ['sol']),
      on('cena', (eu) => eu.enviarSinal('lua'), ['pronta:floresta']),
      on('sinal', (eu) => eu.mudarCena('pronta:noite'), ['lua']),
      on(
        'cena',
        (eu) => {
          eu.enviarSinal('sol')
          eu.fim()
        },
        ['pronta:noite'],
      ),
    ])
    h.advance(1000)
    expect(h.api.estado().aviso).toContain('mesmo programa')
    expect(h.api.estado().rodando).toBe(0)
    expect(celebrateCount(h.calls)).toBe(0)
    expect(h.api.estado().cena).toBe('pronta:noite')
  })

  test('uma cadeia com receptores demais tem orçamento e não vira tempestade', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      ...Array.from({ length: CENA_MAX_SIGNAL_DELIVERIES + 1 }, () =>
        on('sinal', (eu) => eu.cara('feliz'), ['sol'], FISH),
      ),
    ])
    h.advance(1000)
    expect(h.api.estado().aviso).toContain('Muitos sinais')
    expect(h.api.estado().rodando).toBe(0)
    expect(celebrateCount(h.calls)).toBe(0)
  })

  test('a fila tem limite mesmo com emissões independentes simultâneas e volta a aceitar sinais', () => {
    const h = harness([
      ...Array.from({ length: CENA_MAX_PENDING_SIGNALS }, () =>
        on('comecar', (eu) => eu.enviarSinal('sol')),
      ),
      on('comecar', (eu) => {
        eu.enviarSinal('sol')
        eu.fim()
      }),
      on('tocar', (eu) => eu.enviarSinal('lua')),
      on('sinal', (eu) => eu.cara('feliz'), ['lua'], FISH),
    ])
    h.advance(0)
    expect(h.api.estado().aviso).toContain('Muitos sinais')
    expect(h.calls.filter((call) => call.method === 'signal').length).toBe(CENA_MAX_PENDING_SIGNALS)
    h.advance(32)
    expect(celebrateCount(h.calls)).toBe(0)
    h.api.tocar(CAT)
    h.advance(32)
    expect(face(h.api, FISH)).toBe('feliz')
    expect(h.api.estado().rodando).toBe(0)
  })

  test('pausar no instante zero conserva a entrega pendente até continuar', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('coracao')),
      on('sinal', (eu) => eu.cara('feliz'), ['coracao'], FISH),
    ])
    h.advance(0)
    h.api.pause()
    h.advance(1000)
    expect(face(h.api, FISH)).toBe('')
    h.api.resume()
    h.advance(15)
    expect(face(h.api, FISH)).toBe('')
    h.advance(1)
    expect(face(h.api, FISH)).toBe('feliz')
    expect(h.api.estado().aviso).toBe('')
  })

  test('parar antes da entrega cancela a emissão; reiniciar recebe uma única cadeia nova', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on('sinal', (eu) => eu.acrescentarEstrelas(1), ['sol']),
    ])
    h.advance(0)
    h.api.stop()
    h.advance(1000)
    expect(h.api.estado().estrelas).toBe(0)
    h.api.restart()
    h.advance(1000)
    expect(h.api.estado().estrelas).toBe(1)
    expect(h.api.estado().aviso).toBe('')
  })

  test('a emissão que ficou na cena anterior não chega à próxima', () => {
    const h = harness([
      on('comecar', (eu) => eu.enviarSinal('sol')),
      on('comecar', (eu) => eu.mudarCena('pronta:floresta'), [], FISH),
      on('sinal', (eu) => eu.fim(), ['sol']),
    ])
    h.advance(1000)
    expect(h.api.estado().cena).toBe('pronta:floresta')
    expect(celebrateCount(h.calls)).toBe(0)
    expect(h.api.estado().rodando).toBe(0)
  })
})

afterEach(() => {
  document.querySelectorAll('[data-sz-cena-viva]').forEach((node) => {
    node.remove()
  })
})

/** Só a casca compartilhada: o desenho 2D/WebGL tem seus próprios testes em navegador. */
function attachHud(h: ReturnType<typeof harness>, kind: '2d' | '3d') {
  h.win.SZGame2D = { gameLoop: () => () => {}, resumeGame: () => {}, playFx: () => {} }
  const view = `var VIEW = { kind: '${kind}' };
    function viewBuild(box) { return el('div', '', box); }
    function viewDraw() {}
    function viewActorAt() { return null; }
    function viewCellAt() { return null; }
    function viewCelebrate() {}
    function viewDispose() {}`
  new Function(
    'window',
    'document',
    'performance',
    'setTimeout',
    'clearTimeout',
    cenaStageShellSource.replace(CENA_VIEW_MARKER, () => view),
  )(h.win, document, h.performance, h.setTimer, h.clearTimer)
}

describe('Cena Viva: observações concretas no HUD compartilhado', () => {
  for (const kind of ['2d', '3d'] as const)
    test(`${kind}: preserva palco antigo e reutiliza o teste visível dos programas novos`, () => {
      const h = harness(
        [
          on('comecar', (eu) => eu.estrela()),
          on('tocar', (eu) => {
            eu.iniciarEstrelas(2)
            eu.se('estrelas-2', () => eu.cara('feliz'))
          }),
        ],
        kind,
      )
      attachHud(h, kind)
      h.advance(0)
      const panel = document.querySelector('[data-sz-cena-observations]') as HTMLElement
      expect(panel.style.display).toBe('none')
      expect(document.querySelector('[aria-label="Placar: 1 de 3 estrelas"]') !== null).toBe(true)
      h.api.tocar(CAT)
      h.advance(0)
      expect(panel.style.display).toBe('flex')
      expect(document.querySelector('[aria-label="Início da contagem: 2 estrelas"]') !== null).toBe(
        true,
      )
      const condition = document.querySelector('[data-sz-cena-observation="condition"]')
      expect(condition?.getAttribute('aria-label')).toBe('Último teste: 2 estrelas? Sim.')
      h.api.tocar(CAT)
      h.advance(0)
      expect(document.querySelector('[data-sz-cena-observation="condition"]') === condition).toBe(
        true,
      )
      h.api.restart()
      expect(panel.style.display).toBe('none')
      expect(h.api.estado().condicao).toBeNull()
    })

  for (const kind of ['2d', '3d'] as const)
    test(`${kind}: Faísca vê só o placar, e o Se continua funcionando`, () => {
      const h = harness(
        [
          on('tocar', (eu) => {
            eu.iniciarEstrelas(2)
            eu.se('estrelas-2', () => eu.cara('feliz'))
          }),
        ],
        kind,
      )
      Object.assign(h.win, { __szCenaVivaJeito: 'faisca' })
      attachHud(h, kind)
      h.api.tocar(CAT)
      h.advance(1800)
      expect(face(h.api)).toBe('feliz')
      expect(document.querySelector('[aria-label="Placar: 2 de 3 estrelas"]') !== null).toBe(true)
      expect(document.querySelector('[data-sz-cena-observation]') === null).toBe(true)
    })

  test('limite mostra aviso no palco, e reiniciar o limpa', () => {
    const h = harness([on('comecar', (eu) => eu.repetirAte('luz-apagada', () => {}))])
    attachHud(h, '2d')
    h.advance(CENA_MAX_UNTIL_ITERATIONS * 16 + 100)
    const notice = document.querySelector('[data-sz-cena-notice]')
    expect(notice?.getAttribute('role')).toBe('status')
    expect(notice?.textContent).toContain('não chegou à condição')
    h.api.restart()
    expect(document.querySelector('[data-sz-cena-notice]') === null).toBe(true)
  })
})
