import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { compileStatements } from '../../../generators/js'
import { parseJS } from '../../../parsers/js'
import { cenaVivaRuntime, cenaVivaRuntimeSource } from '../runtime'

/**
 * O motor da linguagem rodando como na prévia (o texto inteiro, no escopo global), com um relógio
 * de mentira: o teste avança o tempo e confere onde cada personagem está.
 */
type Fn = (...args: unknown[]) => unknown
interface CenaApi {
  runProject(fn: Fn): void
  cena(def: unknown): void
  restart(): void
  stop(): void
  pause(): void
  resume(): void
  disposeAll(): void
  tocar(name: string): void
  usarPalco(stage: Record<string, Fn>): void
  estado(): {
    cena: string
    luz: boolean
    estrelas: number
    fim: boolean
    rodando: number
    personagens: {
      quem: string
      coluna: number
      linha: number
      aparece: boolean
      tamanho: number
      cara: string
      desenho: number
    }[]
  }
}
type Win = typeof globalThis & { SZCenaViva?: CenaApi; __SZProjectLifecycle?: unknown }
const win = window as unknown as Win

// ---------------------------------------------------------------- relógio de mentira
let now = 0
let queue: { at: number; id: number; fn: () => void }[] = []
let nextId = 1
const realSetTimeout = globalThis.setTimeout
const realClearTimeout = globalThis.clearTimeout

function advance(ms: number) {
  const until = now + ms
  for (;;) {
    queue.sort((a, b) => a.at - b.at || a.id - b.id)
    const first = queue[0]
    if (!first || first.at > until) break
    queue.shift()
    now = first.at
    first.fn()
  }
  now = until
}

beforeEach(() => {
  now = 0
  queue = []
  globalThis.setTimeout = ((fn: () => void, ms?: number) => {
    const id = nextId++
    queue.push({ at: now + Math.max(0, ms ?? 0), id, fn })
    return id
  }) as unknown as typeof setTimeout
  globalThis.clearTimeout = ((id: number) => {
    queue = queue.filter((entry) => entry.id !== id)
  }) as unknown as typeof clearTimeout
  delete win.SZCenaViva
  delete win.__SZProjectLifecycle
})
afterEach(() => {
  win.SZCenaViva?.disposeAll()
  globalThis.setTimeout = realSetTimeout
  globalThis.clearTimeout = realClearTimeout
})

/** Roda um programa escrito como a Ponte o escreveria (o código passa pelo parser e o gerador). */
function boot(source: string): CenaApi {
  // O mesmo caminho do projeto: código → IR → código gerado (sem a casca do ciclo de vida).
  const code = compileStatements(parseJS(source), 0)
  new Function(cenaVivaRuntimeSource)()
  const api = win.SZCenaViva as CenaApi
  const program = new Function('SZCenaViva', code)
  api.runProject(() => program(api))
  return api
}

const where = (api: CenaApi, quem: string) => {
  const actor = api.estado().personagens.find((p) => p.quem === quem)
  return actor ? [actor.coluna, actor.linha] : null
}

const scene = (scripts: string, cast = '{ quem: "pronta:gato", coluna: 1, linha: 2 }') => `
SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  elenco: [${cast}],
  roteiros: [${scripts}],
});`

const script = (quando: string, quem: string, com: string, body: string) => `{
  quando: "${quando}", quem: "${quem}", com: [${com}],
  fazer: function (eu) { ${body} },
}`

describe('motor da Cena Viva', () => {
  test('o texto injetado não tem crase nem interpolação', () => {
    expect(cenaVivaRuntime.includes('`')).toBe(false)
    expect(cenaVivaRuntime.includes('${')).toBe(false)
  })

  test('começa sozinho e anda casa a casa, um passo de cada vez', () => {
    const api = boot(
      scene(script('comecar', 'pronta:gato', '', 'eu.andar("direita", 3); eu.andar("cima", 1);')),
    )
    expect(where(api, 'pronta:gato')).toEqual([1, 2])
    advance(0)
    expect(where(api, 'pronta:gato')).toEqual([2, 2])
    advance(360)
    expect(where(api, 'pronta:gato')).toEqual([3, 2])
    advance(360 * 2)
    expect(where(api, 'pronta:gato')).toEqual([4, 1])
    advance(1000)
    expect(api.estado().rodando).toBe(0)
  })

  test('na borda o personagem para (não sai do palco)', () => {
    const api = boot(scene(script('comecar', 'pronta:gato', '', 'eu.andar("esquerda", 4);')))
    advance(5000)
    expect(where(api, 'pronta:gato')).toEqual([0, 2])
  })

  test('repetir faz de novo; "sempre" não trava a página', () => {
    const api = boot(
      scene(
        script(
          'comecar',
          'pronta:gato',
          '',
          'eu.repetir(2, function () { eu.andar("direita", 1); });',
        ) +
          ',' +
          script(
            'tocar',
            'pronta:gato',
            '',
            'eu.repetir("sempre", function () { eu.cara("feliz"); eu.cara("triste"); });',
          ),
      ),
    )
    advance(2000)
    expect(where(api, 'pronta:gato')).toEqual([3, 2])
    api.tocar('pronta:gato')
    advance(100)
    expect(api.estado().rodando).toBe(1)
    expect(['feliz', 'triste']).toContain(api.estado().personagens[0]?.cara ?? '')
  })

  test('tocar, encostar, juntar estrelas e fim', () => {
    const api = boot(
      scene(
        [
          script('tocar', 'pronta:gato', '', 'eu.irAte("pronta:estrela");'),
          script(
            'encostar',
            'pronta:estrela',
            '"pronta:gato"',
            'eu.estrela(); eu.estrela(); eu.estrela(); eu.mostrar("sumir");',
          ),
          script('juntar', 'pronta:gato', '"3"', 'eu.cara("feliz"); eu.fim();'),
        ].join(','),
        '{ quem: "pronta:gato", coluna: 1, linha: 2 }, { quem: "pronta:estrela", coluna: 3, linha: 1 }',
      ),
    )
    advance(100)
    expect(api.estado().estrelas).toBe(0)
    api.tocar('pronta:gato')
    advance(5000)
    const estado = api.estado()
    expect(where(api, 'pronta:gato')).toEqual([3, 1])
    expect(estado.estrelas).toBe(3)
    expect(estado.personagens.find((p) => p.quem === 'pronta:estrela')?.aparece).toBe(false)
    expect(estado.personagens.find((p) => p.quem === 'pronta:gato')?.cara).toBe('feliz')
    expect(estado.fim).toBe(true)
    // Depois do fim, nada mais acontece.
    api.tocar('pronta:gato')
    advance(1000)
    expect(api.estado().rodando).toBe(0)
    expect(where(api, 'pronta:gato')).toEqual([3, 1])
  })

  test('luz: "Quando acender" só quando passa de apagada para acesa', () => {
    const api = boot(
      scene(
        [
          script(
            'comecar',
            'pronta:gato',
            '',
            'eu.luz("apagar"); eu.esperar(1); eu.luz("acender");',
          ),
          script('acender', 'pronta:gato', '', 'eu.tamanho("crescer");'),
        ].join(','),
      ),
    )
    advance(3000)
    expect(api.estado().luz).toBe(true)
    expect(api.estado().personagens[0]?.tamanho).toBe(1.25)
  })

  test('mudar de cena para o que estava acontecendo e começa a próxima parte', () => {
    const api = boot(
      scene(
        [
          script(
            'cena',
            'pronta:gato',
            '"pronta:praia"',
            'eu.mudarCena("pronta:floresta"); eu.andar("direita", 4);',
          ),
          script('cena', 'pronta:gato', '"pronta:floresta"', 'eu.pular(); eu.desenho(2);'),
        ].join(','),
      ),
    )
    advance(3000)
    expect(api.estado().cena).toBe('pronta:floresta')
    expect(where(api, 'pronta:gato')).toEqual([1, 2])
    expect(api.estado().personagens[0]?.desenho).toBe(2)
  })

  test('rodar de novo volta ao começo; voltar leva à casa onde começou', () => {
    const api = boot(
      scene(
        script('comecar', 'pronta:gato', '', 'eu.andar("direita", 2); eu.estrela(); eu.voltar();'),
      ),
    )
    advance(400)
    expect(where(api, 'pronta:gato')).not.toEqual([1, 2])
    advance(3000)
    expect(where(api, 'pronta:gato')).toEqual([1, 2])
    expect(api.estado().estrelas).toBe(1)
    api.restart()
    expect(api.estado().estrelas).toBe(0)
    advance(100)
    expect(where(api, 'pronta:gato')).toEqual([2, 2])
  })

  test('parar congela; pausar e continuar seguem de onde estavam', () => {
    const api = boot(scene(script('comecar', 'pronta:gato', '', 'eu.andar("direita", 4);')))
    advance(400)
    api.pause()
    const paused = where(api, 'pronta:gato')
    advance(2000)
    expect(where(api, 'pronta:gato')).toEqual(paused)
    api.resume()
    advance(2000)
    expect(where(api, 'pronta:gato')).toEqual([5, 2])
    api.restart()
    advance(400)
    api.stop()
    const stopped = where(api, 'pronta:gato')
    advance(2000)
    expect(where(api, 'pronta:gato')).toEqual(stopped)
  })

  test('o palco recebe cada mudança para desenhar', () => {
    const calls: string[] = []
    const api = boot(
      scene(
        script(
          'comecar',
          'pronta:gato',
          '',
          'eu.pular(); eu.som("sino"); eu.nota("mi"); eu.estrela();',
        ),
      ),
    )
    const stage: Record<string, Fn> = {}
    for (const name of ['mount', 'jump', 'sound', 'note', 'stars'])
      stage[name] = (...args: unknown[]) => {
        calls.push(`${name}:${args.map(String).join(',')}`)
      }
    api.usarPalco(stage)
    advance(5000)
    expect(calls[0]?.startsWith('mount:')).toBe(true)
    expect(calls.slice(1)).toEqual([
      'jump:pronta:gato,520',
      'sound:pronta:gato,sino',
      'note:pronta:gato,mi',
      'stars:1',
    ])
  })

  test('um palco que falha não derruba o jogo', () => {
    const api = boot(
      scene(script('comecar', 'pronta:gato', '', 'eu.pular(); eu.andar("direita", 1);')),
    )
    const warn = console.warn
    console.warn = () => {}
    try {
      api.usarPalco({
        jump: () => {
          throw new Error('quebrou')
        },
      })
      advance(3000)
    } finally {
      console.warn = warn
    }
    expect(where(api, 'pronta:gato')).toEqual([2, 2])
  })
})
