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
import icons from '../public/computacao-visionario/basico/icons.json'
import roteiro from '../public/computacao-visionario/basico/roteiro.json'
import {
  festivalEmDados,
  mapaDeComputacao,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { resposta } from '../src/components/kids/computacao/tentativas'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/visionario/bibliotecas/computacao',
)
const library = parseActivityManifestJson(readFileSync(resolve(dir, 'basico.json'), 'utf8'))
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
test('o Festival em Dados exige as oito atividades, a área, a faixa e as variantes do básico', () => {
  expect(mapaDeComputacao(items)).toBe('visionario-basico')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 24 rodadas e suas evidências correspondem ao roteiro e às oito habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-basico.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-visionario-basico')
  expect(map.paradas).toHaveLength(8)
  expect(games.map((g) => g.title)).toEqual([...festivalEmDados])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(Object.hasOwn(icons, game.icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('basic')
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
    'EM13CO01',
    'EM13CO08',
    'EM13CO09',
    'EM13CO11',
    'EM13CO13',
    'EM13CO14',
    'EM13CO21',
    'EM13CO24',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-visionario/basico/jogos.js'),
  'utf8',
)
const encode = runInNewContext(trechoDaResposta(js) + ';answer', {
  answers: roteiro.answers,
  sequences: roteiro.sequences,
}) as (i: number, j: number, state: object) => string | string[]
function verify(i: number, j: number, state: object) {
  const g = games[i]!,
    v = g.variants[0]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(
    ws.interaction,
    resposta(home.steps[j]!, encode(i, j, { picks: [], marked: [], ...state })),
  ).result
}

test('as 24 jogadas passam no avaliador, incluindo os três ganhos e as três cores', () => {
  const rounds = [
    { list: [2, 1, 0] },
    { picks: [7, 4] },
    { picks: [1, 1] },
    { picks: [1, 2] },
    { marked: [3, 0, 1], picks: [8] },
    { picks: [1, 3] },
    { list: [1, 0] },
    { list: [1, 2, 0] },
    { picks: [0, 1, 2] },
    { marked: [1, 0] },
    { picks: [1, 0, 0] },
    { picks: [1, 1] },
    { picks: [3, 1] },
    { picks: [1] },
    { picks: [0, 1, 0, 1] },
    { list: [1, 2, 0] },
    { marked: [2, 1] },
    { picks: [1, 1] },
    { list: [1, 2, 0] },
    { picks: [1, 0] },
    { picks: [2, 1] },
    { picks: [0, 1] },
    { marked: [3, 1] },
    { picks: [0, 1] },
  ]
  for (const [m, state] of rounds.entries()) {
    const i = Math.floor(m / 3),
      j = m % 3
    expect(verify(i, j, state)).toBe('passed')
    const play = { picks: [], marked: [], ...state }
    expect(encode(i, j, { ...play, notes: 'Previsão pessoal' })).toEqual(encode(i, j, play))
  }
  for (const k of [0, 1, 2]) {
    expect(verify(4, 0, { picks: [k + 2, 1] })).toBe('passed')
    expect(verify(6, 2, { picks: [k, 1] })).toBe('passed')
    expect(verify(6, 2, { picks: [k, 1], view: 1, seen: 3 })).toBe('passed')
  }
  expect(verify(0, 0, { list: [1, 2, 0] })).toBe('not_yet')
  expect(verify(1, 1, { marked: [0, 1, 3], picks: [6] })).toBe('not_yet')
  expect(verify(2, 0, { list: [2, 0] })).toBe('not_yet')
  expect(verify(4, 0, { picks: [1, 1] })).toBe('not_yet')
  expect(verify(6, 2, { picks: [2, 0] })).toBe('not_yet')
})
test('o painel associa as evidências das oito habilidades ao básico', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const lessons = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';lessons',
  ) as Record<string, unknown[][]>
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]?.find((l) => l[0] === 'Básico' && l[1] === g.title)
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[4]).toBe('Manifesto')
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
})
