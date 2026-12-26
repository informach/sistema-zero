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
import icons from '../public/computacao-arquiteto/basico/icons.json'
import roteiro from '../public/computacao-arquiteto/basico/roteiro.json'
import {
  festival,
  mapaDeComputacao,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/arquiteto/bibliotecas/computacao',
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
  ageBand: 'arquiteto' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('o Festival em Código exige as seis atividades, a área, a faixa e as variantes do básico', () => {
  expect(mapaDeComputacao(items)).toBe('arquiteto-basico')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 18 rodadas e suas evidências correspondem ao roteiro e às seis habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-basico.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-arquiteto-basico')
  expect(map.paradas).toHaveLength(6)
  expect(games.map((g) => g.title)).toEqual([...festival])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    for (const icon of game.icons) expect(Object.hasOwn(icons, icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('basic')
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
    'EF08CO02',
    'EF08CO08',
    'EF09CO04',
    'EF69CO01',
    'EF69CO05',
    'EF69CO11',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-arquiteto/basico/jogos.js'),
  'utf8',
)
const encode = runInNewContext(trechoDaResposta(js) + ';answer') as (
  i: number,
  j: number,
  state: object,
) => string | string[]
function verify(i: number, j: number, state: object, variant = 0) {
  const g = games[i]!,
    v = g.variants[variant]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(
    ws.interaction,
    resposta(home.steps[j]!, encode(i, j, { picks: [], ...state })),
  ).result
}

const plays = [
  [{ picks: [1, 1] }, { list: [2, 3, 0] }, { picks: [2, 0] }],
  [{ targets: [0, 1, 2] }, { picks: [1, 0] }, { picks: [1, 1] }],
  [{ targets: [1, 1, 2] }, { picks: [1], targets: [0, 0, 1] }, { picks: [0, 1] }],
  [{ list: [3, 0] }, { targets: [1, 2, 0] }, { picks: [1, 0] }],
  [{ list: [2, 0, 1] }, { targets: [2, 0, 3] }, { picks: [1, 1] }],
  [{ picks: [1] }, { picks: [1, 0] }, { picks: [1, 2] }],
]
const mistakes = [
  [{ picks: [0, 1] }, { list: [2, 1, 0] }, { picks: [0, 0] }],
  [{ targets: [1, 1, 2] }, { picks: [0, 0] }, { picks: [0, 1] }],
  [{ targets: [0, 1, 2] }, { picks: [0], targets: [0, 0, 1] }, { picks: [1, 1] }],
  [{ list: [3, 0, 2] }, { targets: [1, 0, 2] }, { picks: [1, 1] }],
  [{ list: [0, 2, 1] }, { targets: [0, 2, 3] }, { picks: [1, 0] }],
  [{ picks: [0] }, { picks: [0, 0] }, { picks: [1, 1] }],
]
test('o Core distingue as respostas e as alternativas válidas, sem enviar notas pessoais', () => {
  for (const [i, rounds] of plays.entries()) {
    for (const [j, state] of rounds.entries()) {
      expect(verify(i, j, state)).toBe('passed')
      expect(encode(i, j, { picks: [], ...state, notes: 'Texto local' })).toEqual(
        encode(i, j, { picks: [], ...state }),
      )
      expect(verify(i, j, mistakes[i]![j]!)).toBe('not_yet')
    }
  }
  expect(verify(3, 0, { list: [0, 3] })).toBe('passed')
  expect(verify(0, 2, { picks: [2, 1] })).toBe('not_yet')
  expect(verify(2, 1, { picks: [1], targets: [0, 1, 1] })).toBe('not_yet')
  expect(verify(2, 2, { picks: [0, 0] })).toBe('not_yet')
  expect(verify(2, 2, { picks: [0, 2] })).toBe('not_yet')
  expect(verify(5, 2, { picks: [0, 2] })).toBe('not_yet')
})
test('as estrelas das seis atividades voltam pela tentativa mesmo sem rascunho local', async () => {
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
            state: resposta(step, encode(game, j, { picks: [], ...plays[game]![j]! })),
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

test('o painel associa as evidências das seis habilidades ao básico', () => {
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
