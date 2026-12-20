import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import roteiro from '../public/computacao-construtor/roteiro.json'
import { feira, mapaDeComputacao, ordemDosJogos } from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/computacao/bibliotecas',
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
  revisionId: ids.revision,
  variants: g.variants.map((v) => ({ id: v.id, title: v.title })).reverse(),
  number: 1,
  levels: null,
  ageBand: 'construtor' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Feira exige as seis missões, a área, a faixa e as variantes do básico', () => {
  expect(mapaDeComputacao(items)).toBe('construtor-basico')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 18 rodadas e suas evidências correspondem ao roteiro e às sete habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-basico.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-construtor-basico')
  expect(map.paradas).toHaveLength(6)
  expect(games.map((g) => g.title)).toEqual([...feira])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('basic')
    expect(g.record?.ageBand).toBe('construtor')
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
    'EF04CO01',
    'EF04CO02',
    'EF04CO06',
    'EF04CO08',
    'EF05CO01',
    'EF05CO05',
    'EF15CO06',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-construtor/jogos.js'),
  'utf8',
)
const encode = runInNewContext(
  js.slice(js.indexOf('function answer('), js.indexOf('let pending')) + ';answer',
) as (i: number, j: number, state: object) => string | string[]
function verify(i: number, j: number, state: object, variant = 0) {
  const g = games[i]!,
    v = g.variants[variant]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(ws.interaction, resposta(home.steps[j]!, encode(i, j, state)))
    .result
}

const plays = [
  [{ focus: 6 }, { line: 4, col: 3 }, { pos: 9, line: 3, col: 2 }],
  [{ list: [0, 1, 2, 3] }, { list: [0, 3, 2] }, { list: [2, 0, 3, 1] }],
  [{ links: [0, -1, -1, 3] }, { links: [-1, 1, 2, -1] }, { links: [0, 1, 2, 3] }],
  [{ path: [0, 1, 3] }, { off: 2, guess: 1 }, { off: 1, guess: 2 }],
  [{ proof: [1, 0] }, { which: 0 }, { which: 1, why: 0 }],
  [{ lines: [0, 1, 2] }, { stamp: [0, 1, 2, -1] }, { lines: [0, 1, 2, 3], stamp: [-1, -1, -1, 3] }],
]
test('o Core avalia as 18 jogadas da Feira e distingue os erros de cada missão', () => {
  for (const [i, rows] of plays.entries())
    for (const [j, state] of rows.entries()) expect(verify(i, j, state)).toBe('passed')
  expect(verify(0, 1, { line: 3, col: 4 })).toBe('not_yet')
  expect(verify(0, 2, { pos: 9, line: 1, col: 2 })).toBe('not_yet')
  expect(verify(1, 0, { list: [0, 2, 1, 3] })).toBe('not_yet')
  expect(verify(2, 2, { links: [0, 2, 1, 3] })).toBe('not_yet')
  expect(verify(3, 1, { off: 2, guess: 0 })).toBe('not_yet')
  expect(verify(4, 0, { proof: [1, 2] })).toBe('not_yet')
  expect(verify(4, 2, { which: 1, why: 1 })).toBe('not_yet')
  expect(verify(5, 2, { lines: [0, 1, 2, 4], stamp: [0, 1, 2, 3] })).toBe('not_yet')
})
test('as estrelas das seis missões voltam pela tentativa mesmo sem rascunho local', async () => {
  for (const game of plays.keys())
    for (const count of [1, 2, 3]) {
      const item = items[game]!,
        g = games[game]!
      const home = toLearnerActivityContent(g, g.variants[0]!.id)!
      const template = playerView({ content: home })
      const state = count === 3 ? 'completed' : 'in_progress'
      const view: ActivityPlayerView = {
        ...template,
        attempt: {
          ...template.attempt,
          state,
          activityId: item.activityId,
          variantId: home.variantId,
        },
        interactions: home.steps
          .slice(0, count)
          .map((step, j) => ({
            stepId: step.id,
            state: resposta(step, encode(game, j, plays[game]![j]!)),
            result: 'passed' as const,
            feedback: 'Ok',
            summary: 'Ok',
            withSupport: false,
            recordedAt: new Date().toISOString(),
          }))
          .reverse(),
      }
      const session = await conectar(
        ids.library,
        items,
        new AbortController().signal,
        { ...createActivityPlayerApi('/api/bibliotecas'), get: async () => view },
        async (url) =>
          Response.json(
            String(url).includes('/acesso/')
              ? {
                  title: 'Computação',
                  description: '',
                  libraryId: ids.library,
                  libraryLicenseId: ids.license,
                }
              : [
                  {
                    attemptId: ids.attempt,
                    activityId: item.activityId,
                    activityTitle: item.title,
                    libraryId: ids.library,
                    sharedSessionId: null,
                    state,
                    updatedAt: new Date().toISOString(),
                  },
                ],
          ),
      )

      expect(session.stars[game]).toBe(count)
    }
})
test('o painel reúne básico e intermediário do Construtor e mantém o avançado no plano', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const { rows, lessons } = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';({rows,lessons})',
  ) as {
    rows: string[][]
    lessons: Record<string, [string, string, string[], string, string, string[]?][]>
  }
  const track = rows.filter((r) => r[6] === 'Construtor')
  expect(track).toHaveLength(28)
  for (const row of track)
    expect(lessons[row[0]!]!.some((l) => l[0] === row[7] && l[4] === 'Manifesto')).toBe(
      row[7] === 'Básico' || row[7] === 'Intermediário',
    )
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]!.find((l) => l[1] === g.title && l[0] === 'Básico')
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
})
