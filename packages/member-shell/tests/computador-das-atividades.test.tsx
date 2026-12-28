import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import {
  type Command,
  type Machine,
  reproduzir,
  type SimConfig,
  type SimSolution,
  simLogica,
} from '@sistemazero/core/activity-games/simulador'
import { Glob } from 'bun'
import { renderToStaticMarkup } from 'react-dom/server'
import { faltaNoExplorador } from '../src/components/activity-library/games/explorador/falta-no-jogo'
import MesaVirtual from '../src/components/simulador'
import { desenhoDoComputador } from '../src/components/simulador/desenhos'
import { comMaisUma, pedidoDoPasso, semAUltima } from '../src/components/simulador/registro'

const raiz = resolve(import.meta.dir, '../../..')
const TELAS = resolve(import.meta.dir, '../src/components/simulador')
const PECAS = resolve(import.meta.dir, '../../ui/src/kids')

type Rodada = { onde: string; config: SimConfig; solution: SimSolution }
type Interacao = { interaction?: Omit<Rodada, 'onde'> }
type Manifesto = {
  activities?: { key: string; content: { variants: { steps: { workspace: Interacao }[] }[] } }[]
  blocks?: { key: string; content?: { activity?: { momentos?: Interacao[] } } }[]
}
/** As rodadas das bibliotecas e as missões das aulas. */
const rodadas = (): Rodada[] =>
  [...new Glob('docs/aulas-interativas/*/simuladores/**/*.json').scanSync(raiz)].flatMap(
    (arquivo) => {
      const { activities = [], blocks = [] }: Manifesto = JSON.parse(
        readFileSync(join(raiz, arquivo), 'utf8'),
      )
      const grupos: [string, Interacao[]][] = [
        ...activities.map((a): [string, Interacao[]] => [
          a.key,
          a.content.variants.flatMap((v) => v.steps.map((passo) => passo.workspace)),
        ]),
        ...blocks.map((b): [string, Interacao[]] => [
          `${arquivo}, ${b.key}`,
          b.content?.activity?.momentos ?? [],
        ]),
      ]
      return grupos.flatMap(([onde, passos]) =>
        passos.flatMap(({ interaction }, i) =>
          interaction?.config.mechanic === 'simulador'
            ? [{ ...interaction, onde: `${onde}, rodada ${i + 1}` }]
            : [],
        ),
      )
    },
  )

const mesa = (config: SimConfig, steps: Command[]) =>
  renderToStaticMarkup(
    <MesaVirtual
      config={config}
      play={{ mechanic: 'simulador', id: config.id, steps }}
      disabled={false}
      marks={new Set()}
      onPlay={() => {}}
      onSay={() => {}}
    />,
  )

test('cada rodada abre no começo, no meio e no fim, e o caminho certo passa na conferência', () => {
  const todas = rodadas()
  expect(todas.length).toBeGreaterThanOrEqual(100)
  for (const { onde, config, solution } of todas) {
    const { example } = solution
    for (const n of new Set([0, 1, Math.ceil(example.length / 2), example.length])) {
      const html = mesa(config, example.slice(0, n) as Command[])
      expect(html, `${onde}, ação ${n}`).toContain('kz-computador')
      expect(html, `${onde}, ação ${n}`).not.toMatch(/NaN|undefined|\[object/)
    }
    const conferir = (steps: Command[]) =>
      simLogica.evaluate(
        config,
        solution,
        { mechanic: 'simulador', id: config.id, steps },
        {} as never,
      ).result
    expect(conferir(example as Command[]), onde).toBe('passed')
    expect(conferir([]), `${onde}, sem nenhuma ação`).toBe('not_yet')
  }
})

test('toda figura pedida pelas missões tem desenho', () => {
  const artes = new Set<string>()
  const juntar = (x: unknown) => {
    if (Array.isArray(x)) for (const y of x) juntar(y)
    else if (x && typeof x === 'object')
      for (const [chave, valor] of Object.entries(x)) {
        if (chave !== 'art') juntar(valor)
        else for (const nome of [valor].flat()) if (nome) artes.add(String(nome))
      }
  }
  for (const { config } of rodadas()) juntar(config)
  expect([...artes].filter((nome) => !desenhoDoComputador(nome))).toEqual([])
})

test('as telas usam só as peças do design system: nenhuma classe solta, nenhuma sem visual', () => {
  const css = ['computador/moldura.css', 'computador/programas.css', 'pecas.css']
    .map((a) => readFileSync(join(PECAS, a), 'utf8'))
    .join('\n')
  const achados: string[] = []
  for (const arquivo of readdirSync(TELAS)) {
    const texto = readFileSync(join(TELAS, arquivo), 'utf8')
    for (const [, classes = ''] of texto.matchAll(/className="([^"]*)"/g))
      for (const classe of classes.split(/\s+/)) {
        // A figura ocupa a caixa que a peça deu a ela.
        if (classe === 'size-full' && arquivo === 'figura.tsx') continue
        if (!classe.startsWith('kz-')) achados.push(`${arquivo}: ${classe} não é do design system`)
        else if (!new RegExp(`\\.${classe}(?![\\w-])`).test(css))
          achados.push(`${arquivo}: ${classe} não tem visual`)
      }
    // Cor escrita à mão só em ilustração e nas tintas do desenho.
    if (arquivo === 'desenhos.ts') continue
    for (const [linha] of texto.matchAll(/^.*style=\{.*#[0-9a-f]{3,8}.*$/gim))
      achados.push(`${arquivo}: cor à mão em ${linha.trim()}`)
  }
  expect(achados).toEqual([])
})

test('o balão pede o passo da vez, com a dica dele, e depois manda conferir', () => {
  const config = {
    ...(rodadas()[0] as Rodada).config,
    apps: ['Ajustes' as const],
    steps: [
      {
        title: 'Desligar a internet',
        app: 'Ajustes' as const,
        say: 'Desligue a internet.',
        tip: 'Abra Ajustes e toque em Internet.',
        done: [{ key: 'net', is: 'off' }],
      },
    ],
  }
  const estado = (steps: Command[]) => reproduzir(config, steps) as Machine
  expect(pedidoDoPasso(config, estado([]))).toEqual({
    pergunta: 'Desligue a internet.',
    dica: 'Abra Ajustes e toque em Internet.',
  })
  const pronto = pedidoDoPasso(config, estado([['net', 'off']]))
  expect(pronto?.dica).toBeNull()
  expect(pronto?.pergunta).toMatch(/[Cc]onfer/)
})

test('escrever conta como uma ação só, e Desfazer tira a última', () => {
  const { config } = rodadas()[0] as Rodada
  let acoes: Command[] = []
  for (const texto of ['O', 'Oi', 'Oi!'])
    acoes = comMaisUma(config, acoes, ['rascunho:Texto', texto])
  expect(acoes).toEqual([['rascunho:Texto', 'Oi!']])
  const play = { mechanic: 'simulador' as const, id: config.id, steps: acoes }
  expect(semAUltima(play).steps).toEqual([])
})

test('Conferir antes de começar diz por onde a missão começa', () => {
  // Sem passos, quem manda é a ordem dos programas da missão.
  const config = { ...(rodadas()[0] as Rodada).config, steps: undefined }
  expect(faltaNoExplorador({ ...config, apps: ['Arquivos', 'Texto'] } as FaiscaGameConfig)).toBe(
    'Falta começar. Abra Arquivos.',
  )
  expect(
    faltaNoExplorador({ ...config, apps: ['Laboratório', 'Calculadora'] } as FaiscaGameConfig),
  ).toBe('Falta começar. A missão está no computador.')
})
