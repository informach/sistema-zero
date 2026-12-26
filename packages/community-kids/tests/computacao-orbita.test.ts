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
import icons from '../public/computacao-inventor/intermediario/icons.json'
import roteiro from '../public/computacao-inventor/intermediario/roteiro.json'
import { mapaDeComputacao, orbita, ordemDosJogos } from '../src/components/kids/computacao/catalogo'
import { prepararMissao } from '../src/components/kids/computacao/pacote'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/inventor/bibliotecas/computacao',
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
  ageBand: 'inventor' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Missão Órbita exige as oito atividades, a área, a faixa e as variantes do intermediário', () => {
  expect(mapaDeComputacao(items)).toBe('inventor-intermediario')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 24 rodadas e suas evidências correspondem ao roteiro e às nove habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-intermediario.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-inventor-intermediario')
  expect(map.paradas).toHaveLength(8)
  expect(games.map((g) => g.title)).toEqual([...orbita])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    for (const icon of game.icons) expect(Object.hasOwn(icons, icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('intermediate')
    expect(g.record?.ageBand).toBe('inventor')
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
    'EF06CO03',
    'EF06CO08',
    'EF07CO01',
    'EF07CO02',
    'EF07CO04',
    'EF07CO07',
    'EF07CO09',
    'EF69CO09',
    'EF69CO10',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-inventor/intermediario/jogos.js'),
  'utf8',
)
const rodadas = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-comum/rodadas.js'),
  'utf8',
)
const encode = runInNewContext(rodadas + trechoDaResposta(js) + ';answer', {
  games: roteiro.games,
}) as (i: number, j: number, state: object) => string | string[]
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
  [{ sel: 1, picks: [1] }, { list: [2, 0, 1], picks: [0] }, { picks: [1] }],
  [{ loads: [6, 3, 6] }, { list: [2, 3, 0] }, { picks: [1] }],
  [{ edge: [2, 3], picks: [2] }, { list: [0, 2, 3, 4] }, { sel: 3, picks: [1] }],
  [
    { list: [1, 2], seen: [0, 1, 2] },
    { packed: true, picks: [1] },
    { tested: true, seen: [1], picks: [1, 1] },
  ],
  [
    { list: [1, 2], picks: [1] },
    { sessions: [true, false], factor: true, picks: [1] },
    { tested: true, picks: [1, 1] },
  ],
  [{ list: [2, 1] }, { tested: true, picks: [0, 0] }, { picks: [1, 1, 0] }],
  [{ list: [2, 4, 0, 3] }, { picks: [1, 1] }, { picks: [3] }],
  [{ picks: [1, 0] }, { picks: [0, 2] }, { list: [1, 4, 0, 3] }],
]
const mistakes = [
  [{ sel: 1, picks: [0] }, { list: [2, 0, 4], picks: [2] }, { picks: [2] }],
  [{ loads: [6, 3, 4] }, { list: [2, 1, 0] }, { picks: [2] }],
  [{ edge: [2, 3], picks: [1] }, { list: [0, 1, 2, 3, 4] }, { sel: 0, picks: [0] }],
  [
    { list: [0, 1], seen: [0, 1] },
    { packed: true, picks: [0] },
    { tested: true, seen: [1], picks: [0, 1] },
  ],
  [
    { list: [0, 2], picks: [1] },
    { sessions: [true, true], factor: true, picks: [1] },
    { tested: true, picks: [0, 1] },
  ],
  [{ list: [1, 3] }, { tested: true, picks: [1, 0] }, { picks: [0, 0, 1] }],
  [{ list: [2, 4, 1, 3] }, { picks: [0, 1] }, { picks: [2] }],
  [{ picks: [1, 1] }, { picks: [1, 2] }, { list: [1, 2, 0, 3] }],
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
  expect(verify(0, 1, { list: [2, 0, 3], picks: [1] })).toBe('passed')
  expect(verify(0, 1, { list: [2, 0, 3], picks: [0] })).toBe('not_yet')
  expect(verify(5, 2, { picks: [0, 0, 0] })).toBe('passed')
  expect(verify(3, 0, { list: [2, 1], seen: [2, 1] })).toBe('not_yet')
  expect(verify(4, 1, { sessions: [true, false], factor: false, picks: [1] })).toBe('not_yet')
  for (const senha of [0, 2])
    expect(verify(4, 1, { sessions: [true, false], factor: true, picks: [senha] })).toBe('not_yet')
})
test('as estrelas das oito atividades voltam pela tentativa mesmo sem rascunho local', async () => {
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

test('o painel associa as evidências das nove habilidades ao intermediário', () => {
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

test('o pacote restaura a rota nova, o mapa e os metadados originais', () => {
  const svg = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-inventor/intermediario/mapa.svg'),
    'utf8',
  )
  const { pacote, dados } = prepararMissao(svg)
  expect(pacote.type).toBe('application/zip')
  expect(pacote.size).toBe(dados.size)
  expect(dados.size).toBeLessThan(dados.raw)
  expect(dados.docs).toEqual([
    ['mapa.svg', '11/05', 'Dedé', svg],
    ['rota.txt', '12/05', 'Debinha', 'Destino · cratera Azul'],
  ])
})
