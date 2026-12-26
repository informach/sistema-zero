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
import icons from '../public/computacao-arquiteto/avancado/icons.json'
import roteiro from '../public/computacao-arquiteto/avancado/roteiro.json'
import {
  mapaDeComputacao,
  mostraEmMovimento,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { resposta } from '../src/components/kids/computacao/tentativas'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/arquiteto/bibliotecas/computacao',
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
  ageBand: 'arquiteto' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Mostra em Movimento exige as treze atividades, a área, a faixa e as variantes do avançado', () => {
  expect(mapaDeComputacao(items)).toBe('arquiteto-avancado')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 39 rodadas e suas evidências correspondem ao roteiro e às 15 habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-avancado.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-arquiteto-avancado')
  expect(map.paradas).toHaveLength(13)
  expect(games.map((g) => g.title)).toEqual([...mostraEmMovimento])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    for (const icon of game.icons) expect(Object.hasOwn(icons, icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('advanced')
    expect(g.record?.ageBand).toBe('arquiteto')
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
    'EF08CO01',
    'EF08CO04',
    'EF08CO05',
    'EF08CO11',
    'EF09CO01',
    'EF09CO02',
    'EF09CO06',
    'EF09CO07',
    'EF09CO08',
    'EF69CO02',
    'EF69CO03',
    'EF69CO04',
    'EF69CO06',
    'EF69CO09',
    'EF69CO12',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-arquiteto/avancado/jogos.js'),
  'utf8',
)
const rodadas = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-comum/rodadas.js'),
  'utf8',
)
const encode = runInNewContext(
  rodadas +
    js.slice(js.indexOf('function pathOf('), js.indexOf('function graph(')) +
    trechoDaResposta(js) +
    ';answer',
  { tasks: roteiro.tasks, games: roteiro.games },
) as (i: number, j: number, state: object) => string | string[]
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

test('as 295 respostas possíveis das dez primeiras atividades são avaliadas da mesma forma no mapa e no Core', () => {
  const tasks = roteiro.tasks as Array<{
    goal: number[]
    cards?: string[]
    opts?: string[]
    groups?: [string, string[]][]
  }>
  let count = 0
  const validRoutes = [0, 0]
  for (const [index, t] of tasks.entries()) {
    let combinations: number[][] = [[]]
    for (const k of t.goal.keys()) {
      const options = t.cards ?? t.opts ?? t.groups![k]![1]
      combinations = combinations.flatMap((prefix) =>
        options.flatMap((_, v) => (t.cards && prefix.includes(v) ? [] : [[...prefix, v]])),
      )
    }
    for (const values of combinations) {
      const i = Math.floor(index / 3),
        j = index % 3
      // No mapa aberto, basta mudar o trajeto ou o turno de saída.
      // Com a ponte fechada, ambas usam P, em turnos diferentes.
      const accepted =
        index === 1
          ? values[0] !== values[1]
          : index === 2
            ? values.includes(2) && values.includes(3)
            : t.goal.every((goal, k) => values[k] === goal)
      if (accepted && (index === 1 || index === 2)) validRoutes[index - 1]!++
      const state = t.cards ? { list: values } : { picks: values }
      expect(verify(i, j, state)).toBe(accepted ? 'passed' : 'not_yet')
      expect(encode(i, j, { ...state, notes: 'Observação pessoal' })).toEqual(encode(i, j, state))
      count++
    }
  }
  expect(count).toBe(295)
  expect(validRoutes).toEqual([12, 2])
})
test('as nove rodadas novas separam a resposta certa do engano', () => {
  const certas = [
    [{ picks: [2, 1] }, { list: [1, 3, 0, 2, 4] }, { picks: [1, 0] }],
    [{ picks: [0, 1, 1] }, { picks: [2, 2] }, { picks: [1, 1] }],
    [{ list: [5, 2, 7, 0, 4, 6, 3] }, { picks: [1, 1] }, { picks: [0, 2] }],
  ]
  const erradas = [
    [{ picks: [0, 1] }, { list: [1, 0, 3, 2, 4] }, { picks: [1, 1] }],
    [{ picks: [1, 0, 1] }, { picks: [2, 0] }, { picks: [0, 1] }],
    [{ list: [5, 2, 7, 4, 0, 6, 3] }, { picks: [0, 1] }, { picks: [1, 2] }],
  ]
  for (const [i, rounds] of certas.entries())
    for (const [j, state] of rounds.entries()) {
      expect(verify(i + 10, j, state)).toBe('passed')
      expect(verify(i + 10, j, erradas[i]![j]!)).toBe('not_yet')
    }
})
test('o painel associa as evidências das 15 habilidades ao avançado', () => {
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
