import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { type CenaPlay, playCenaViva } from '@sistemazero/core/learning'
import { compileStatements } from '../../../generators/js'
import { normalizeSZIR } from '../../../ir/index'
import { parseJS } from '../../../parsers/js'
import { cenaVivaRuntimeSource } from '../runtime'

/**
 * A conferência das aulas (`cenaVivaResult`, no core) simula a partida pelos dados do projeto. Ela
 * só presta se vir a MESMA partida que a criança vê: aqui cada programa roda no motor de verdade,
 * com um relógio de mentira, e no simulador, e os dois contam a mesma história.
 */
type Fn = (...args: unknown[]) => unknown
interface CenaApi {
  runProject(fn: Fn): void
  disposeAll(): void
  tocar(name: string): void
  usarPalco(stage: Record<string, Fn>): void
  estado(): {
    luz: boolean
    estrelas: number
    fim: boolean
    personagens: { quem: string; coluna: number; linha: number; altura?: number }[]
  }
}
type Win = typeof globalThis & {
  SZCenaViva?: CenaApi
  __SZProjectLifecycle?: unknown
  __szCenaVivaJeito?: string
}
const win = window as unknown as Win

let now = 0
let queue: { at: number; id: number; fn: () => void }[] = []
let nextId = 1
const realSetTimeout = globalThis.setTimeout
const realClearTimeout = globalThis.clearTimeout
const realNow = performance.now

function advance(ms: number) {
  const until = now + ms
  for (;;) {
    let first = queue[0]
    for (const entry of queue)
      if (first && (entry.at < first.at || (entry.at === first.at && entry.id < first.id)))
        first = entry
    if (!first || first.at > until) break
    const { id } = first
    queue = queue.filter((entry) => entry.id !== id)
    now = first.at
    first.fn()
  }
  now = until
}

function clearEngine() {
  delete win.SZCenaViva
  delete win.__SZProjectLifecycle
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
  performance.now = () => now
  clearEngine()
  // A troca de pose leva um passo no jeito da Faísca, que é o de quem faz estas aulas.
  win.__szCenaVivaJeito = 'faisca'
})
afterEach(() => {
  win.SZCenaViva?.disposeAll()
  clearEngine()
  delete win.__szCenaVivaJeito
  globalThis.setTimeout = realSetTimeout
  globalThis.clearTimeout = realClearTimeout
  performance.now = realNow
})

const LIMIT = 20_000

/** O que cada um conta: os feitos em ordem e onde tudo ficou. */
const told = (play: CenaPlay) => ({
  deeds: play.deeds
    .filter((d) => !['meet', 'star'].includes(d.does))
    .map((d) => `${d.does} ${d.who}`),
  actors: play.actors.map((a) => [a.who, a.column, a.row, a.level]),
  stars: play.stars,
  light: play.light,
  ended: play.ended,
})

function engine(source: string) {
  clearEngine()
  queue = []
  now = 0
  const code = compileStatements(parseJS(source), 0)
  new Function(cenaVivaRuntimeSource)()
  const api = win.SZCenaViva
  if (!api) throw new Error('O motor da Cena Viva não registrou a API ao iniciar.')
  let deeds: string[] = []
  const at = new Map<string, string>()
  const hidden = new Map<string, { cell: string; waited: boolean }>()
  let light = true
  api.usarPalco({
    mount: (info) => {
      for (const a of (info as { actors: { quem: string; col: number; row: number }[] }).actors)
        at.set(a.quem, `${a.col},${a.row}`)
    },
    move: (who, col, row) => {
      const cell = `${col},${row}`
      if (at.get(String(who)) !== cell) deeds.push(`walk ${who}`)
      at.set(String(who), cell)
    },
    agindo: (who, action) => {
      const state = hidden.get(String(who))
      if (state && action === 'esperar') state.waited = true
    },
    visible: (who, visible) => {
      const id = String(who)
      const previous = hidden.get(id)
      if (!visible && !previous) {
        hidden.set(id, { cell: at.get(id)!, waited: false })
        deeds.push(`hide ${id}`)
      } else if (visible && previous) {
        if (previous.waited) deeds.push(`return-after-wait ${id}`)
        if (previous.cell !== at.get(id)) deeds.push(`return-elsewhere ${id}`)
        hidden.delete(id)
      }
    },
    jump: (who) => deeds.push(`jump ${who}`) && 0,
    sound: (who) => deeds.push(`sound ${who}`) && 0,
    note: (who) => deeds.push(`note ${who}`) && 0,
    face: (who) => deeds.push(`face ${who}`) && 0,
    light: (on) => {
      if (on !== light) deeds.push(on ? 'light-on' : 'light-off')
      light = Boolean(on)
    },
    celebrate: () => deeds.push('finish') && 0,
  })
  const program = new Function('SZCenaViva', code)
  const phase = () => {
    advance(LIMIT)
    const state = api.estado()
    const played = {
      deeds,
      actors: state.personagens.map((p) => [p.quem, p.coluna, p.linha, p.altura ?? 0]),
      stars: state.estrelas,
      light: state.luz,
      ended: state.fim,
    }
    deeds = []
    return played
  }
  return {
    start() {
      api.runProject(() => program(api))
      return phase()
    },
    tap(who: string) {
      api.tocar(who)
      return phase()
    },
  }
}

/** A luz e o fim não dizem quem fez no palco: tira o nome para comparar. */
const semNome = (deeds: string[]) =>
  deeds.map((d) => (/^(light|finish)/.test(d) ? (d.split(' ')[0] as string) : d))

function compare(source: string, taps: string[] = ['pronta:gato', 'pronta:estrela']) {
  const ir = JSON.parse(
    JSON.stringify(
      normalizeSZIR({
        html: [],
        css: [],
        js: parseJS(source),
        extensions: [{ extensionId: 'cena-viva' }],
      }),
    ),
  )
  const simulated = playCenaViva({ ir })
  if (!simulated) throw new Error('o código não virou uma cena')
  const real = engine(source)
  const startPlay = simulated.start(LIMIT)
  // O que passa do teto de ações é lido só até ele: não há o que comparar.
  if (startPlay.cut) return false
  const simStart = told(startPlay)
  expect({ ...simStart, deeds: semNome(simStart.deeds) }).toEqual(real.start())
  for (const who of taps) {
    const tapPlay = simulated.tap(who, LIMIT)
    if (tapPlay.cut) return false
    const simTap = told(tapPlay)
    expect({ ...simTap, deeds: semNome(simTap.deeds) }).toEqual(real.tap(who))
  }
  return true
}

const cast =
  '{ quem: "pronta:gato", coluna: 1, linha: 2 }, { quem: "pronta:estrela", coluna: 3, linha: 1 }'
const scene = (scripts: string[], palco = '2d', elenco = cast) =>
  `SZCenaViva.cena({ palco: "${palco}", inicio: "pronta:praia", elenco: [${elenco}], roteiros: [${scripts.join(',')}] });`
const script = (quando: string, quem: string, com: string, body: string) =>
  `{ quando: "${quando}", quem: "pronta:${quem}", com: [${com}], fazer: function (eu) { ${body} } }`

describe('a conferência vê a mesma partida que o palco', () => {
  test('os programas das aulas e as bordas do palco', () => {
    for (const source of [
      scene([
        script(
          'comecar',
          'gato',
          '',
          'eu.mostrar("sumir"); eu.esperar(3); eu.andar("direita", 1); eu.mostrar("aparecer");',
        ),
      ]),
      scene([script('comecar', 'gato', '', 'eu.andar("direita", 5); eu.pular();')]),
      scene([script('comecar', 'gato', '', 'eu.pular(); eu.andar("esquerda", 3);')]),
      scene([
        script('comecar', 'gato', '', 'eu.irAte("pronta:estrela"); eu.voltar();'),
        script('encostar', 'gato', '"pronta:estrela"', 'eu.som("sino"); eu.cara("feliz");'),
      ]),
      scene([
        script('comecar', 'estrela', '', 'eu.luz("apagar");'),
        script('tocar', 'estrela', '', 'eu.luz("acender");'),
        script('acender', 'gato', '', 'eu.repetir("sempre", function () { eu.pular(); });'),
      ]),
      scene([
        script('comecar', 'gato', '', 'eu.repetir(4, function () { eu.estrela(); eu.pular(); });'),
        script('juntar', 'gato', '"3"', 'eu.nota("sol"); eu.fim();'),
      ]),
      scene(
        [
          script(
            'comecar',
            'gato',
            '',
            'eu.andar("subir", 2); eu.andar("direita", 2); eu.andar("cima", 1); eu.andar("descer", 5);',
          ),
          script('encostar', 'estrela', '"pronta:gato"', 'eu.estrela();'),
        ],
        '3d',
      ),
      scene([
        script('comecar', 'gato', '', 'eu.enviarSinal("sol"); eu.esperar(1); eu.pular();'),
        script('sinal', 'estrela', '"sol"', 'eu.som("sino"); eu.enviarSinal("lua");'),
        script('sinal', 'gato', '"lua"', 'eu.enviarSinal("sol");'),
      ]),
      scene([
        script('comecar', 'gato', '', 'eu.mudarCena("pronta:floresta"); eu.pular();'),
        script('cena', 'estrela', '"pronta:floresta"', 'eu.som("sino");'),
      ]),
    ])
      expect(compare(source)).toBe(true)
  })

  describe('240 programas sorteados', () => {
    let seed = 20261223
    const pick = <T>(list: readonly T[]): T => {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
      return list[(seed >> 8) % list.length] as T
    }
    const other = (who: string) => (who === 'gato' ? 'estrela' : 'gato')
    const line = (who: string, depth: number): string => {
      const kind = pick([
        'andar',
        'andar',
        'andar',
        'pular',
        'som',
        'nota',
        'cara',
        'luz',
        'estrela',
        'irAte',
        'voltar',
        'mostrar',
        'esperar',
        'retirar',
        'desenho',
        'sinal',
        'fim',
        'repetir',
        'se',
        'repetirAte',
      ] as const)
      const body = () => (depth < 2 ? lines(who, depth + 1) : 'eu.pular();')
      switch (kind) {
        case 'andar':
          return `eu.andar("${pick(['direita', 'esquerda', 'cima', 'baixo'])}", ${pick([1, 2, 3, 5])});`
        case 'pular':
          return 'eu.pular();'
        case 'som':
          return 'eu.som("sino");'
        case 'nota':
          return 'eu.nota("sol");'
        case 'cara':
          return 'eu.cara("feliz");'
        case 'luz':
          return `eu.luz("${pick(['acender', 'apagar'])}");`
        case 'estrela':
          return 'eu.estrela();'
        case 'retirar':
          return 'eu.retirarEstrelas(1);'
        case 'irAte':
          return `eu.irAte("pronta:${other(who)}");`
        case 'voltar':
          return 'eu.voltar();'
        case 'mostrar':
          return `eu.mostrar("${pick(['sumir', 'aparecer'])}");`
        case 'esperar':
          return `eu.esperar(${pick([1, 2, 3])});`
        case 'desenho':
          return 'eu.desenho(2);'
        case 'sinal':
          return `eu.enviarSinal("${pick(['sol', 'lua'])}");`
        case 'fim':
          return pick(['eu.fim();', 'eu.pular();', 'eu.pular();'])
        case 'repetir':
          return `eu.repetir(${pick(['2', '3', '4', '"sempre"'])}, function () { ${body()} });`
        case 'se':
          return `eu.se("${pick(['luz-acesa', 'luz-apagada'])}", function () { ${body()} });`
        case 'repetirAte':
          return `eu.repetirAte("${pick(['luz-acesa', 'luz-apagada', 'estrelas-2'])}", function () { ${body()} });`
      }
    }
    const lines = (who: string, depth = 0): string =>
      Array.from({ length: pick([1, 2, 3]) }, () => line(who, depth)).join(' ')
    // Sorteie uma vez, em ordem. Cada lote roda sozinho sem depender dos testes anteriores.
    const programs = Array.from({ length: 240 }, () => {
      const scripts = ['gato', 'estrela'].flatMap((who) =>
        (['comecar', 'tocar', 'encostar', 'juntar', 'acender', 'sinal'] as const)
          .filter((event) => event === 'comecar' || pick([true, false]))
          .map((event) =>
            script(
              event,
              who,
              event === 'encostar'
                ? `"pronta:${other(who)}"`
                : event === 'juntar'
                  ? `"${pick([1, 2, 3])}"`
                  : event === 'sinal'
                    ? `"${pick(['sol', 'lua'])}"`
                    : '',
              lines(who),
            ),
          ),
      )
      return scene(scripts, pick(['2d', '3d']))
    })
    for (let start = 0; start < programs.length; start += 60) {
      test(`programas ${start + 1} a ${start + 60}`, () => {
        const batch = programs.slice(start, start + 60)
        expect(batch.filter((source) => compare(source)).length).toBeGreaterThan(50)
      })
    }
  })
})
