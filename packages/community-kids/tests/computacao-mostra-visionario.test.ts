import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import icons from '../public/computacao-visionario/avancado/icons.json'
import roteiro from '../public/computacao-visionario/avancado/roteiro.json'
import {
  mapaDeComputacao,
  mostraSustentavel,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { resposta } from '../src/components/kids/computacao/tentativas'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/visionario/bibliotecas/computacao',
)
const library = parseActivityManifestJson(readFileSync(resolve(dir, 'avancado.json'), 'utf8'))
if (library.kind !== 'library') throw Error()
const games = library.activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { issues, content } = diagnoseActivityDraft(draft, library.library)
  if (!content || issues.length) throw Error(JSON.stringify(issues))
  return content
})
const items = games.map((g) => ({
  title: g.title,
  activityId: crypto.randomUUID(),
  revisionId: crypto.randomUUID(),
  variants: g.variants.map((v) => ({ id: v.id, title: v.title })).reverse(),
  number: 1,
  levels: null,
  ageBand: 'visionario' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Mostra Sustentável exige as sete atividades, a área, a faixa e as variantes do avançado', () => {
  expect(mapaDeComputacao(items)).toBe('visionario-avancado')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 21 rodadas e suas evidências correspondem ao roteiro e às sete habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-avancado.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-visionario-avancado')
  expect(map.paradas).toHaveLength(7)
  expect(games.map((g) => g.title)).toEqual([...mostraSustentavel])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(Object.hasOwn(icons, game.icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('advanced')
    expect(g.record?.ageBand).toBe('visionario')
    expect(g.curricularReferences.map((ref) => ref.code)).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].bncc).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].evidencias).toEqual(roteiro.evidence[i])
    expect(g.criteria.map((c) => c.statement)).toEqual(roteiro.evidence[i]!)
    for (const v of g.variants) {
      expect(v.steps).toHaveLength(3)
      expect(v.steps.map((step) => step.title)).toEqual(map.paradas[i].rodadas)
      expect(v.steps.map((step) => step.title)).toEqual(game.rounds.map((r) => r[0]!))
    }
  }
  expect([...new Set(roteiro.games.flatMap((g) => g.bncc.split(' · ')))].sort()).toEqual([
    'EM13CO04',
    'EM13CO05',
    'EM13CO16',
    'EM13CO18',
    'EM13CO19',
    'EM13CO22',
    'EM13CO26',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-visionario/avancado/jogos.js'),
  'utf8',
)
const encode = runInNewContext(trechoDaResposta(js) + ';answer', {
  answers: roteiro.answers,
  sequences: roteiro.sequences,
  numDefaults: { 2: [5, 9] },
}) as (i: number, j: number, state: object) => string | string[]
function verify(i: number, j: number, state: object) {
  const g = games[i]!,
    v = g.variants[0]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(
    ws.interaction,
    resposta(home.steps[j]!, encode(i, j, { picks: [], ...state })),
  ).result
}

test('o avaliador aceita as 21 soluções sem receber anotações pessoais', () => {
  const rounds = [
    { picks: [1, 0] },
    { picks: [9] },
    { picks: [7, -1] },
    { picks: [0, 2, 1] },
    { picks: [0, 2, 2] },
    { picks: [1, 1] },
    { picks: [0, 1] },
    { picks: [35, 55] },
    { picks: [1, 0] },
    { list: [2, 0, 1] },
    { picks: [1, 0] },
    { picks: [2, 1] },
    { picks: [30, 0] },
    { picks: [1, 1] },
    { picks: [1, 1, 0] },
    { picks: [1, 0] },
    { picks: [0, 1] },
    { picks: [1, 0] },
    { picks: [0, 1] },
    { picks: [1, 0] },
    { picks: [1] },
  ]
  expect(rounds).toHaveLength(games.length * 3)
  for (const [m, state] of rounds.entries()) {
    const i = Math.floor(m / 3),
      j = m % 3
    expect(verify(i, j, state)).toBe('passed')
    const play = { picks: [], ...state }
    expect(
      encode(i, j, { ...play, notes: 'Previsão pessoal', artTitle: 'Meu canteiro', cover: 1 }),
    ).toEqual(encode(i, j, play))
  }
})
test('rejeita limites errados, certeza sem prova, inversão de tarefas e publicação aberta', () => {
  expect(verify(0, 1, { picks: [8] })).toBe('not_yet')
  expect(verify(1, 1, { picks: [0, 1, 1] })).toBe('not_yet')
  expect(verify(2, 1, { picks: [35, 50] })).toBe('not_yet')
  expect(verify(3, 0, { list: [0, 2, 1] })).toBe('not_yet')
  expect(verify(4, 2, { picks: [1, 1, 1] })).toBe('not_yet')
  expect(verify(5, 2, { picks: [0, 0] })).toBe('not_yet')
  expect(verify(6, 2, { picks: [0] })).toBe('not_yet')
  // A terceira escolha: vagas com vírgula, ligar sem ler e repetir o teste que já foi feito.
  expect(verify(0, 0, { picks: [1, 2] })).toBe('not_yet')
  expect(verify(2, 2, { picks: [1, 2] })).toBe('not_yet')
  expect(verify(4, 1, { picks: [1, 2] })).toBe('not_yet')
})
test('a regra de vagas e a volta do sinal mostram na tela o engano da terceira escolha', () => {
  const trecho = (de: string, ate: string) => js.slice(js.indexOf(de), js.indexOf(ate))
  const { compile, cycle } = runInNewContext(
    trecho('function compile(', 'function programBench(') +
      js.slice(js.indexOf('function cycle('), js.indexOf('function simulation(')) +
      ';({ compile, cycle })',
  ) as {
    compile: (tipo: number, max: number) => { run: (x: unknown) => boolean }
    cycle: (...x: unknown[]) => { on: boolean }[]
  }
  const passa = (tipo: number) => ['Horta', '', 2.5, 3].map((x) => compile(tipo, 6).run(x))
  expect(passa(0)).toEqual([false, false, false, true])
  expect(passa(1)).toEqual([true, false, true, true])
  expect(passa(2)).toEqual([false, false, true, true])
  const bomba = (valida: boolean, direto: boolean) =>
    cycle([29, null, null, 60], 35, 55, true, valida, direto).map((x) => x.on)
  expect(bomba(true, false)).toEqual([true, false, false, false])
  expect(bomba(false, false)).toEqual([true, false, true, false])
  expect(bomba(true, true)).toEqual([true, false, false, true])
})
test('os três mapas do Visionário reúnem as 26 habilidades do Ensino Médio', () => {
  const codes = new Set<string>()
  for (const level of ['basico', 'intermediario', 'avancado']) {
    const map = JSON.parse(readFileSync(resolve(dir, 'mapa-' + level + '.json'), 'utf8'))
    for (const item of map.paradas) for (const code of item.bncc) codes.add(code)
  }
  expect([...codes].sort()).toEqual(
    Array.from({ length: 26 }, (_, i) => 'EM13CO' + String(i + 1).padStart(2, '0')),
  )
})
test('o painel associa as evidências das sete habilidades ao avançado', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const lessons = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';lessons',
  ) as Record<string, unknown[][]>
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]?.find((l) => l[0] === 'Avançado' && l[1] === g.title)
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[4]).toBe('Manifesto')
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
})

test('ao anotar sem sinal, o foco volta à sonda mesmo sem controle numérico', () => {
  const data: { experiments: { id: number; text: string }[] } = { experiments: [] }
  let focused = false
  const capture = runInNewContext(
    js.slice(js.indexOf('function labMove('), js.lastIndexOf('restore()')) + ';labMove',
    {
      studio: { owner: 2, guess: '', signal: 1, outcome: 'Bomba desligada' },
      data,
      keyboard: true,
      keepTrial: () => {},
      show: () => {},
      modal: {
        querySelector: (selector: string) =>
          selector.includes('aria-pressed')
            ? {
                focus: () => {
                  focused = true
                },
              }
            : null,
      },
    },
  )
  capture('capture')
  expect(focused).toBe(true)
  expect(data.experiments).toEqual([{ id: 2, text: 'Bomba desligada' }])
})
