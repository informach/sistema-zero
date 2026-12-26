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
import { gunzipSync } from 'fflate'
import icons from '../public/computacao-arquiteto/intermediario/icons.json'
import roteiro from '../public/computacao-arquiteto/intermediario/roteiro.json'
import {
  estudio,
  mapaDeComputacao,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { prepararEstudio } from '../src/components/kids/computacao/estudio'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/arquiteto/bibliotecas/computacao',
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
  ageBand: 'arquiteto' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('o Estúdio em Rede exige as treze atividades, a área, a faixa e as variantes do intermediário', () => {
  expect(mapaDeComputacao(items)).toBe('arquiteto-intermediario')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 39 rodadas e suas evidências correspondem ao roteiro e às 14 habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-intermediario.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-arquiteto-intermediario')
  expect(map.paradas).toHaveLength(13)
  expect(games.map((g) => g.title)).toEqual([...estudio])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    for (const icon of game.icons) expect(Object.hasOwn(icons, icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('intermediate')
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
    'EF08CO03',
    'EF08CO06',
    'EF08CO07',
    'EF08CO09',
    'EF08CO10',
    'EF09CO03',
    'EF09CO05',
    'EF09CO09',
    'EF09CO10',
    'EF69CO02',
    'EF69CO03',
    'EF69CO07',
    'EF69CO08',
    'EF69CO10',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-arquiteto/intermediario/jogos.js'),
  'utf8',
)
const rodadas = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-comum/rodadas.js'),
  'utf8',
)
const encode = runInNewContext(rodadas + trechoDaResposta(js) + ';answer', {
  games: roteiro.games,
}) as (i: number, j: number, state: object, art?: number) => string | string[]
function verify(i: number, j: number, state: object, art = 1) {
  const g = games[i]!,
    v = g.variants[0]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(
    ws.interaction,
    resposta(home.steps[j]!, encode(i, j, { picks: [], ...state }, art)),
  ).result
}

const plays = [
  [{ picks: [1, 2, 0] }, { picks: [0, 1, 2] }, { picks: [1, 0] }],
  [{ list: [1, 2, 0] }, { picks: [1, 0] }, { picks: [0, 1] }],
  [{ picks: [1, 1] }, { picks: [0, 1] }, { picks: [1, 1, 0] }],
  [{ list: [2, 0, 1] }, { picks: [1, 0] }, { picks: [0, 1, 0] }],
  [{ picks: [1, 0] }, { picks: [1, 1] }, { list: [2, 0, 1] }],
  [{ picks: [1, 0] }, { picks: [0, 1] }, { picks: [1, 0] }],
  [{ picks: [2, 1] }, { picks: [2, 1] }, { picks: [0, 2, 1] }],
  [{ picks: [1, 0] }, { picks: [1, 0] }, { picks: [1, 1] }],
  [{ picks: [0, 1] }, { picks: [1, 1] }, { picks: [1, 0] }],
  [{ picks: [1, 0] }, { picks: [1, 0] }, { picks: [1, 1] }],
  [{ list: [1, 2, 0] }, { picks: [2, 2] }, { picks: [1, 1] }],
  [{ picks: [1, 2] }, { picks: [1, 2] }, { itens: [0, 1, 1, 2] }],
  [{ list: [3, 1, 4, 0, 2] }, { picks: [1, 0] }, { picks: [2, 2] }],
]
const mistakes = [
  [{ picks: [0, 2, 0] }, { picks: [1, 1, 2] }, { picks: [0, 0] }],
  [{ list: [2, 1, 0] }, { picks: [0, 0] }, { picks: [1, 1] }],
  [{ picks: [0, 1] }, { picks: [1, 1] }, { picks: [0, 1, 0] }],
  [{ list: [0, 2, 1] }, { picks: [0, 0] }, { picks: [1, 1, 0] }],
  [{ picks: [0, 0] }, { picks: [0, 1] }, { list: [0, 2, 1] }],
  [{ picks: [0, 0] }, { picks: [1, 1] }, { picks: [0, 0] }],
  [{ picks: [0, 2] }, { picks: [2, 2] }, { picks: [1, 2, 1] }],
  [{ picks: [0, 0] }, { picks: [0, 0] }, { picks: [0, 1] }],
  [{ picks: [1, 1] }, { picks: [0, 1] }, { picks: [0, 0] }],
  [{ picks: [0, 0] }, { picks: [0, 0] }, { picks: [0, 0] }],
  [{ list: [2, 1, 0] }, { picks: [0, 1] }, { picks: [2, 0] }],
  [{ picks: [1, 0] }, { picks: [0, 2] }, { itens: [1, 1, 1, 2] }],
  [{ list: [3, 4, 1, 0, 2] }, { picks: [2, 0] }, { picks: [0, 0] }],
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
  for (const art of [1, 2])
    for (const copy of [0, 1])
      for (const palette of [0, 1, 2]) {
        expect(verify(9, 0, { picks: [art, copy], palette })).toBe('passed')
      }
  expect(verify(9, 1, { picks: [0, 0] }, 2)).toBe('passed')
  expect(verify(9, 1, { picks: [1, 0] }, 2)).toBe('not_yet')
  expect(verify(0, 1, { picks: [0, 2, 1] })).toBe('not_yet')
  expect(verify(2, 1, { picks: [0, 2] })).toBe('not_yet')
  expect(verify(2, 2, { picks: [1, 1, 2] })).toBe('not_yet')
  expect(verify(6, 2, { picks: [0, 2, 2] })).toBe('not_yet')
})
test('as estrelas das treze atividades voltam pela tentativa mesmo sem rascunho local', async () => {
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
      if (game === 9) expect(session.cartaz).toEqual({ art: 1, copy: 0, palette: 0 })
    }
})

test('o painel associa as evidências das 14 habilidades ao intermediário', () => {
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

test('os materiais preservam a autoria, a compactação e as combinações autorizadas', async () => {
  const { dados, material } = prepararEstudio('video')
  expect(dados.confere).toBe(true)
  expect(dados.pacote).toBeLessThanOrEqual(2000)
  expect(dados.original).toBeGreaterThan(2000)
  const packed = new Uint8Array(await material({ kind: 'pacote' })!.arrayBuffer())
  const original = await material({ kind: 'original' })!.text()
  expect(new TextDecoder().decode(gunzipSync(packed))).toBe(original)
  expect(original).toContain('<metadata>Equipe Luz · versão 2</metadata>')
  expect(await material({ kind: 'contrato' })!.text()).toContain('Fila vazia')
  for (const art of [1, 2])
    for (const copy of [0, 1])
      for (const palette of [0, 1, 2]) {
        const file = material({ kind: 'cartaz', art, copy, palette })!
        const credit = (art === 1 ? 'Equipe Mar' : 'Equipe Sol') + ' · uso exclusivo da turma'
        expect(await file.text()).toBe(
          dados.modelos[art]![copy]![palette]!.replaceAll('CREDITO', credit),
        )
      }
  expect(material({ kind: 'cartaz', art: 0, copy: 0, palette: 0 })).toBeNull()
  expect(material({ kind: 'cartaz', art: 1, copy: 0, palette: '<svg>' })).toBeNull()
})

// Garante que toda combinação aceita pelo mapa também é aceita pelo manifesto,
// inclusive quando várias escolhas representam a mesma solução pedagógica.
test('o Core e o mapa concordam nas 263 combinações completas', () => {
  const tasks = runInNewContext(
    js.slice(js.indexOf('const states ='), js.indexOf('const transition =')) +
      js.slice(js.indexOf('const pairs ='), js.indexOf('function task()')) +
      ';tasks',
  ) as Array<{
    goal: Array<number | number[]>
    cards?: string[]
    opts?: string[]
    groups?: [string, string[]][]
  }>
  let count = 0
  for (const [index, t] of tasks.entries()) {
    let combinations: number[][] = [[]]
    for (const k of t.goal.keys()) {
      const options = t.cards ?? t.opts ?? t.groups![k]![1]
      combinations = combinations.flatMap((prefix) =>
        options.flatMap((_, v) => (t.cards && prefix.includes(v) ? [] : [[...prefix, v]])),
      )
    }
    for (const values of combinations) {
      const accepted = t.goal.every((goal, k) =>
        Array.isArray(goal) ? goal.includes(values[k]!) : values[k] === goal,
      )
      const state = t.cards ? { list: values } : { picks: values }
      expect(verify(Math.floor(index / 3), index % 3, state)).toBe(accepted ? 'passed' : 'not_yet')
      count++
    }
  }
  expect(count).toBe(263)
})
