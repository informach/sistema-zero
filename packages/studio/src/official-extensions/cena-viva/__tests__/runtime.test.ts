import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { extensionEsmImports } from '../../../extensions/runtime'
import { compileStatements } from '../../../generators/js'
import { parseJS } from '../../../parsers/js'
import {
  buildGameTwoDRuntime,
  composeGameTwoDEngineSource,
  gameTwoDRuntime,
} from '../../game-2d/runtime'
import { cenaVivaExtension } from '..'
import { CENA_READY_ART, svgDataUrl } from '../art'
import {
  cenaRuntimeArtUrl,
  cenaViva3DRuntime,
  cenaVivaRuntime,
  cenaVivaRuntimeForVariant,
  cenaVivaRuntimeSource,
} from '../runtime'
import { cenaAudio } from '../runtimeAudio'
import { cenaVivaRuntimeVariant } from '../variant'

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
      virado: boolean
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

  test('o motor é o Jogo 2D inteiro mais uma camada pequena (catraca de tamanho)', () => {
    // ⚠️ Catraca com piso: o teto é o tamanho medido em 08/12/2026 com folga pequena; o piso pega
    // um motor que sumiu. Subir o teto só com o motivo escrito aqui.
    // - 35.036: a primeira medida (a maior parte nas figuras SVG das artes prontas e das caras);
    // - 38.433: a revisão do C3 (o Parar volta ao começo, o som para) e a casca comum aos dois
    //   palcos (C6), com a vista 2D à parte.
    // - 54.574: condições pictóricas, contagem inicial/restauração, repetir até com guardas e
    //   sinais cooperativos; inclui o HUD comum e suas figuras de estado. Teto de 55.500:
    //   926 caracteres de folga (1,7%), sem retirar a composição com o Jogo 2D inteiro.
    // - 58.681: o jeito do Explorador (L8, 11/12/2026): a linha de cada passo e o aviso das linhas
    //   que rodam (o bloco aceso), o Começo, o número das estrelas, o nome embaixo dos botões e o
    //   selo "Repetindo: vez N de M". Tudo dorme sem a dica do Estúdio. Teto de 59.500 (1,4%).
    // - 66.947: as figuras novas do Pensa Faísca (15/12/2026: sapo, cachorro, pássaro, robô,
    //   foguete e a lagoa), que o palco precisa desenhar quando a ideia vira cena no Estúdio.
    //   Teto de 67.800 (1,3%).
    // - 68.224: a proposta do canvas da Faísca (L1 a L4, 15/12/2026). A faixa e o + saíram do
    //   jogo (65.550 depois do L2); voltaram o guia da Faísca (bloco aceso, Começo, rastro), a casa
    //   de destino acesa ao arrastar, a estrela que voa ao placar e a estrela grande do fim.
    //   Teto de 69.250 (1,5%).
    // - 72.053: os itens que faltavam do canvas (15/12/2026): o halo e o balão de quem age (as
    //   figuras dos blocos, sem o cabeçalho do SVG repetido), o tremor da casa ocupada e o
    //   "encaixou". Teto de 73.150 (1,5%).
    // - 72.252: o palco escuro do canvas "Cena Viva: blocos e palco redesenhados" (15/12/2026):
    //   botões, estrelas, tabuleiro na cena inteira com a grade tracejada e a casa dourada. Mesmo
    //   teto.
    // - 72.589: o Andar até 5 casas e o bloco Virar (16/12/2026: o espelho do personagem nas
    //   duas vistas). Mesmo teto.
    // - 69.984: os personagens prontos olham para o lado (16/12/2026, "olhos para o lado": a arte
    //   cresceu) e a arte entra no motor pelo endereço curto (`cenaRuntimeArtUrl`). Mesmo teto.
    // - 73.508: na aula, o jogo pronto espera a bandeira (23/12/2026): ela pulsa e ninguém fica
    //   escolhido. Teto de 74.300 (1,1%).
    const base = buildGameTwoDRuntime(composeGameTwoDEngineSource('', cenaAudio))
    expect(gameTwoDRuntime).not.toContain('cena-clap')
    expect(cenaVivaRuntime.startsWith(base)).toBe(true)
    // - 78.469: rostos 2D nas duas poses das nove figuras e do Zappy (24/12/2026).
    //   O motor compõe os SVGs sob demanda. Teto de 79.300 (1,1%).
    // - 80.885 (27/12/2026). As duas poses do peixe e a lagoa que cobre o trajeto inteiro
    //   acrescentam 2.416 caracteres de SVG. Mantemos a folga de 831 e medimos a arte à parte.
    const fishAndPond = CENA_READY_ART.filter((a) => a.id === 'peixe' || a.id === 'lagoa')
      .flatMap((a) => (a.svg2 ? [a.svg, a.svg2] : [a.svg]))
      .reduce((sum, svg) => sum + cenaRuntimeArtUrl(svg).length, 0)
    expect(fishAndPond).toBeLessThanOrEqual(3_838)
    const layer = cenaVivaRuntime.length - gameTwoDRuntime.length
    // A floresta com árvores soma 1.156 caracteres aos 280 do cenário de duas cores.
    // O encontro no Ir até cabe no orçamento já reservado ao motor.
    const forest = cenaRuntimeArtUrl(CENA_READY_ART.find((a) => a.id === 'floresta')!.svg).length
    expect(forest).toBeLessThanOrEqual(1_436)
    expect(layer - fishAndPond - forest).toBeLessThanOrEqual(77_598)
    expect(layer).toBeLessThanOrEqual(82_872)
    expect(layer).toBeGreaterThanOrEqual(19_000)
  })

  test('a mesa 3D é outra variante: módulo com o three, e só ela pede o importmap', () => {
    const code3d = 'SZCenaViva.cena({\n  palco: "3d",\n  inicio: "pronta:praia",'
    const code2d = 'SZCenaViva.cena({\n  palco: "2d",\n  inicio: "pronta:praia",'
    expect(cenaVivaRuntimeVariant({ code: code3d })).toBe('3d')
    expect(cenaVivaRuntimeVariant({ code: code2d })).toBe('')
    expect(cenaVivaRuntimeVariant({ code: '// palco: "3d"' })).toBe('')
    expect(cenaVivaRuntimeForVariant('3d')).toBe(cenaViva3DRuntime)
    expect(cenaVivaRuntimeForVariant('')).toBe(cenaVivaRuntime)
    // O 2D continua script clássico (sem importmap); o 3D pede o three e os addons do carregador.
    expect(extensionEsmImports(cenaVivaExtension, { code: code2d })).toBeUndefined()
    const imports3d = extensionEsmImports(cenaVivaExtension, { code: code3d }) ?? {}
    expect(Object.keys(imports3d).sort()).toEqual([
      'three',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/utils/SkeletonUtils.js',
    ])
    expect(cenaViva3DRuntime.startsWith("import * as THREE from 'three';\n")).toBe(true)
    expect(cenaViva3DRuntime.includes('`')).toBe(false)
    expect(cenaViva3DRuntime.includes('${')).toBe(false)
    expect(cenaViva3DRuntime.split('function createSzModels(').length).toBe(2)
    expect(cenaViva3DRuntime.includes('__SZ_THREE_MODELS_RUNTIME__')).toBe(false)
    expect(cenaVivaRuntime.includes('createSzModels')).toBe(false)
    expect(cenaVivaRuntime.includes('THREE.')).toBe(false)
  })

  test('altura na mesa é independente do chão e Voltar também pousa', () => {
    const code = scene(
      script(
        'comecar',
        'pronta:gato',
        '',
        'eu.andar("subir", 2); eu.andar("cima", 1); eu.andar("descer", 1); eu.voltar();',
      ),
    )
    const api = boot(code.replace('"2d"', '"3d"'))
    advance(360)
    expect(api.estado().personagens[0]).toMatchObject({ altura: 2, linha: 2, coluna: 1 })
    advance(720)
    expect(api.estado().personagens[0]).toMatchObject({ altura: 1, linha: 1, coluna: 1 })
    advance(1500)
    expect(api.estado().personagens[0]).toMatchObject({ altura: 0, linha: 2, coluna: 1 })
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

  test('anda até 5 casas: a largura inteira do palco (16/12/2026)', () => {
    const api = boot(
      scene(
        script('comecar', 'pronta:gato', '', 'eu.andar("esquerda", 1); eu.andar("direita", 5);'),
      ),
    )
    advance(5000)
    expect(where(api, 'pronta:gato')).toEqual([5, 2])
  })

  test('a arte pronta no motor tem o endereço curto e é a mesma imagem (16/12/2026)', () => {
    for (const art of CENA_READY_ART) {
      for (const svg of [art.svg, art.svg2].filter((s): s is string => !!s)) {
        const url = cenaRuntimeArtUrl(svg)
        expect(url.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
        expect(/[\s"<>#]/.test(url)).toBe(false)
        const back = decodeURIComponent(url.slice(url.indexOf(',') + 1)).replace(/'/g, '"')
        expect(back).toBe(svg)
        expect(cenaVivaRuntime.includes(JSON.stringify(url))).toBe(true)
      }
    }
    expect(cenaRuntimeArtUrl("<svg a='1'/>")).toBe(svgDataUrl("<svg a='1'/>"))
  })

  test('virar espelha o personagem; virar de novo desfaz; o começo desvira (16/12/2026)', () => {
    const uma = boot(scene(script('comecar', 'pronta:gato', '', 'eu.virar();')))
    expect(uma.estado().personagens[0]?.virado).toBe(false)
    advance(2000)
    expect(uma.estado().personagens[0]?.virado).toBe(true)
    expect(where(uma, 'pronta:gato')).toEqual([1, 2])
    uma.disposeAll()
    delete win.SZCenaViva
    const duas = boot(scene(script('comecar', 'pronta:gato', '', 'eu.virar(); eu.virar();')))
    advance(2000)
    expect(duas.estado().personagens[0]?.virado).toBe(false)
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

  test('dá tempo de ver Sumir antes de Aparecer mesmo com os dois blocos juntos', () => {
    const api = boot(
      scene(script('comecar', 'pronta:gato', '', 'eu.mostrar("sumir"); eu.mostrar("aparecer");')),
    )
    advance(50)
    expect(api.estado().personagens[0]?.aparece).toBe(false)
    advance(1000)
    expect(api.estado().personagens[0]?.aparece).toBe(true)
  })

  test('sem roteiros de cena, mudar o fundo continua a sequência e preserva os outros personagens', () => {
    const api = boot(
      scene(
        [
          script(
            'comecar',
            'pronta:gato',
            '',
            'eu.mudarCena("pronta:floresta"); eu.mostrar("sumir");',
          ),
          script('comecar', 'pronta:peixe', '', 'eu.esperar(1); eu.estrela();'),
        ].join(','),
        '{ quem: "pronta:gato", coluna: 1, linha: 2 }, { quem: "pronta:peixe", coluna: 2, linha: 1 }',
      ),
    )
    advance(3000)
    expect(api.estado().cena).toBe('pronta:floresta')
    expect(api.estado().personagens.map((actor) => actor.aparece)).toEqual([false, true])
    expect(api.estado().estrelas).toBe(1)
    expect(api.estado().rodando).toBe(0)
  })

  test('escolher o mesmo fundo não interrompe o próximo bloco da história', () => {
    const api = boot(
      scene(script('comecar', 'pronta:gato', '', 'eu.mudarCena("pronta:praia"); eu.estrela();')),
    )
    advance(1000)
    expect(api.estado().estrelas).toBe(1)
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

  test('pausar guarda o tempo que faltava (continuar não pula a espera)', () => {
    const api = boot(
      scene(script('comecar', 'pronta:gato', '', 'eu.esperar(3); eu.andar("direita", 1);')),
    )
    advance(100)
    api.pause()
    advance(5000)
    api.resume()
    advance(1800)
    expect(where(api, 'pronta:gato')).toEqual([1, 2])
    advance(200)
    expect(where(api, 'pronta:gato')).toEqual([2, 2])
  })

  test('sumir e aparecer na mesma casa é um encontro novo', () => {
    const api = boot(
      scene(
        [
          script(
            'comecar',
            'pronta:gato',
            '',
            'eu.irAte("pronta:estrela"); eu.mostrar("sumir"); eu.esperar(1); eu.mostrar("aparecer");',
          ),
          script('encostar', 'pronta:estrela', '"pronta:gato"', 'eu.estrela();'),
        ].join(','),
        '{ quem: "pronta:gato", coluna: 1, linha: 2 }, { quem: "pronta:estrela", coluna: 2, linha: 2 }',
      ),
    )
    advance(5000)
    expect(api.estado().estrelas).toBe(2)
  })

  test('uma segunda cena substitui a primeira por inteiro', () => {
    const api = boot(
      scene(
        script('comecar', 'pronta:gato', '', 'eu.repetir("sempre", function () { eu.pular(); });'),
      ),
    )
    advance(1000)
    expect(api.estado().rodando).toBe(1)
    api.cena({
      palco: '2d',
      inicio: 'pronta:praia',
      elenco: [{ quem: 'pronta:peixe', coluna: 0, linha: 0 }],
      roteiros: [],
    })
    advance(2000)
    expect(api.estado().rodando).toBe(0)
    expect(api.estado().personagens.map((p) => p.quem)).toEqual(['pronta:peixe'])
  })

  test('mudar para a cena em que já se está não vira laço', () => {
    const calls: string[] = []
    const api = boot(
      scene(script('cena', 'pronta:gato', '"pronta:praia"', 'eu.mudarCena("pronta:praia");')),
    )
    api.usarPalco({
      scene: (name: unknown) => {
        calls.push(String(name))
      },
    })
    advance(2000)
    expect(calls).toEqual([])
    expect(api.estado().rodando).toBe(0)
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

describe('código sem o ciclo de vida (escrito à mão)', () => {
  test('o Rodar roda de novo a última cena', () => {
    new Function(cenaVivaRuntimeSource)()
    const api = win.SZCenaViva as CenaApi
    new Function(
      'SZCenaViva',
      compileStatements(
        parseJS(scene(script('comecar', 'pronta:gato', '', 'eu.andar("direita", 2);'))),
        0,
      ),
    )(api)
    advance(5_000)
    expect(where(api, 'pronta:gato')).toEqual([3, 2])
    api.restart()
    expect(where(api, 'pronta:gato')).toEqual([1, 2])
    advance(5_000)
    expect(where(api, 'pronta:gato')).toEqual([3, 2])
  })
})

describe('o jogo das três estrelas (trilha da Faísca, item 7)', () => {
  test.each([
    '',
    'eu.som("palma");',
    'eu.som("bicho"); eu.pular();',
  ])('o andar da estrela vem pronto e a criança põe os blocos embaixo: três estrelas e fim (%s)', (depois) => {
    const api = boot(
      scene(
        [
          script(
            'comecar',
            'pronta:gato',
            '',
            'eu.repetir(3, function () { eu.andar("direita", 1); eu.pular(); });',
          ),
          script(
            'encostar',
            'pronta:estrela',
            '"pronta:gato"',
            `eu.andar("direita", 1); eu.estrela(); ${depois}`,
          ),
          script('juntar', 'pronta:gato', '"3"', 'eu.cara("feliz"); eu.fim();'),
        ].join(','),
        '{ quem: "pronta:gato", coluna: 0, linha: 1 }, { quem: "pronta:estrela", coluna: 1, linha: 1 }',
      ),
    )
    advance(20_000)
    const estado = api.estado()
    expect({ estrelas: estado.estrelas, fim: estado.fim }).toEqual({ estrelas: 3, fim: true })
  })
})
