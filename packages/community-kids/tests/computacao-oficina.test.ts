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
import roteiro from '../public/computacao-construtor/intermediario/roteiro.json'
import {
  mapaDeComputacao,
  oficina,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/bibliotecas/computacao',
)
const library = parseActivityManifestJson(readFileSync(resolve(dir, 'intermediario.json'), 'utf8'))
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
test('a Oficina exige todas as missões, a área, a faixa e as variantes do intermediário', () => {
  expect(mapaDeComputacao(items)).toBe('construtor-intermediario')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as rodadas e suas evidências correspondem ao roteiro e às habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-intermediario.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-construtor-intermediario')
  expect(map.paradas).toHaveLength(11)
  expect(games.map((g) => g.title)).toEqual([...oficina])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('intermediate')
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
    'EF04CO03',
    'EF04CO04',
    'EF04CO05',
    'EF04CO07',
    'EF05CO02',
    'EF05CO03',
    'EF05CO04',
    'EF05CO06',
    'EF05CO07',
    'EF05CO09',
    'EF15CO03',
    'EF15CO07',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-construtor/intermediario/jogos.js'),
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
  [{ sel: [0] }, { picks: [0, 1, 0] }, { picks: [0, 1, -1], guess: 0 }],
  [
    { picks: [0], sel: [0] },
    { picks: [1], sel: [2, 0, 1] },
    { picks: [1, 1], sel: [2, 1] },
  ],
  [{ links: ['AB', 'CD', 'BD', 'AC'] }, { sel: [0, 2, 3] }, { cut: true, sel: [2, 1] }],
  [{ bits: '101000101' }, { bits: '101010101' }, { bits: '101010101' }],
  [
    { letras: [67, 65, 66, 65] },
    { focus: 1, rgb: [255, 255, 0] },
    { focus: 4, rgb: [255, 128, 0] },
  ],
  [{ picks: [1, 0] }, { picks: [0, 1] }, { picks: [0, 1] }],
  [{ media: 0 }, { media: 3 }, { picks: [1, 0] }],
  [
    { net: true, left: 1, remote: 1 },
    { net: false, left: 2, remote: 1 },
    { net: true, left: 2, remote: 2 },
  ],
  [{ list: [0, 1, 2] }, { list: [0, 1] }, { paper: true, copy: false, tested: true }],
  [{ picks: [1, 0] }, { list: [0, 1, 2] }, { picks: [0, 1, 1] }],
  [{ guess: 2 }, { picks: [0, 1, 1] }, { picks: [0, 1, 1] }],
]
test('o Core avalia as 33 montagens e distingue os erros de cada missão', () => {
  for (const [i, rounds] of plays.entries())
    for (const [j, state] of rounds.entries()) expect(verify(i, j, state)).toBe('passed')
  expect(verify(0, 1, { picks: [1, 1, 0] })).toBe('not_yet')
  expect(verify(1, 2, { picks: [1, 1], sel: [0, 1, 2] })).toBe('not_yet')
  expect(verify(2, 1, { sel: [3, 2, 0] })).toBe('not_yet')
  expect(verify(3, 1, { bits: '101000101' })).toBe('not_yet')
  expect(verify(4, 0, { letras: [67, 66, 65, 65] })).toBe('not_yet')
  expect(verify(4, 1, { focus: 3, rgb: [255, 255, 0] })).toBe('not_yet')
  expect(verify(5, 0, { picks: [0, 0] })).toBe('not_yet')
  expect(verify(6, 1, { media: 2 })).toBe('not_yet')
  expect(verify(7, 2, { net: true, left: 1, remote: 1 })).toBe('not_yet')
  expect(verify(8, 2, { paper: true, tested: true, copy: true })).toBe('not_yet')
  expect(verify(9, 1, { list: [0, 2, 1] })).toBe('not_yet')
  expect(verify(10, 0, { guess: 1 })).toBe('not_yet')
  expect(verify(10, 1, { picks: [0, 0, 1] })).toBe('not_yet')
  expect(verify(10, 2, { picks: [0, 0, 1] })).toBe('not_yet')
})
test('as estrelas das missões voltam pela tentativa mesmo sem rascunho local', async () => {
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

test('o painel associa as evidências das habilidades ao intermediário', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const lessons = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';lessons',
  ) as Record<string, unknown[][]>
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]?.find((l) => l[0] === 'Intermediário' && l[1] === g.title)
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[4]).toBe('Manifesto')
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
})

test('o caminho do pedido fora de ordem diz o que faltou antes', () => {
  for (const [n, v] of [
    [0, 1],
    [0, 2],
    [1, 2],
  ] as const)
    expect(roteiro.msg.first[n]?.[v]).toMatch(/\S.+[.]$/)
})
