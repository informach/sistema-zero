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
import roteiro from '../public/computacao-explorador/intermediario/roteiro.json'
import {
  estacao,
  festas,
  mapaDeComputacao,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { abrirRodada, abrirTela, trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/explorador/bibliotecas/computacao',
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
  ageBand: 'explorador' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a estação só substitui o catálogo do Explorador com as seis missões e as duas festas', () => {
  expect(mapaDeComputacao(items)).toBe('explorador-intermediario')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: a.variants.slice(0, 1) })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 18 rodadas e suas evidências correspondem ao roteiro e às cinco habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-intermediario.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-explorador-intermediario')
  expect(map.paradas).toHaveLength(6)
  expect(games.map((g) => g.title)).toEqual([...estacao])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('intermediate')
    expect(g.record?.ageBand).toBe('explorador')
    expect(g.curricularReferences.map((ref) => ref.code)).toEqual([game.bncc])
    expect(map.paradas[i].bncc).toEqual([game.bncc])
    expect(map.paradas[i].evidencias).toEqual(roteiro.evidence[i])
    expect(g.criteria.map((c) => c.statement)).toEqual(roteiro.evidence[i]!)
    for (const v of g.variants) {
      expect(v.steps).toHaveLength(3)
      expect(v.steps.map((step) => step.title)).toEqual(map.paradas[i].rodadas)
      expect(v.steps.map((step) => step.title)).toEqual(game.rounds.map((r) => r[0]!))
    }
  }
  expect([...new Set(roteiro.games.map((g) => g.bncc))].sort()).toEqual([
    'EF02CO02',
    'EF02CO06',
    'EF03CO01',
    'EF03CO06',
    'EF03CO08',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-explorador/intermediario/jogos.js'),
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
  return evaluateActivityInteraction(ws.interaction, resposta(home.steps[j]!, encode(i, j, state)))
    .result
}
test('o Core valida o que a cena envia, inclusive as seis danças e as duas festas', () => {
  const plays = [
    [
      { pair: ['star', 'moon'] },
      { pair: ['star', 'moon', 'moon'], count: 3 },
      { count: 3, fim: 'fim-star' },
    ],
    [
      { pair: ['clap', 'jump'] },
      { pair: ['clap', 'jump'] },
      { pair: ['jump', 'wave', 'clap'], count: 2 },
    ],
    [{ truth: ['yes'] }, { truth: ['yes'], neg: true }, { truth: ['yes', 'no'] }],
    [{ input: 'key' }, { input: 'mic', output: true }, { power: true }],
    [{ choice: 'ride' }, { choice: 'ride', theme: 'sky' }, { choice: 'ride' }],
    [{ choice: 'exit' }, { choice: 'adult' }, { cuidar: ['cup', 'edge', 'cable'] }],
  ]
  for (const [i, rounds] of plays.entries())
    for (const [j, state] of rounds.entries()) expect(verify(i, j, state)).toBe('passed')
  for (const a of ['clap', 'jump', 'wave'])
    for (const b of ['clap', 'jump', 'wave'])
      for (const c of ['clap', 'jump', 'wave']) {
        const pair = [a, b, c]
        if (new Set(pair).size < 3) expect(() => verify(1, 2, { pair, count: 2 })).toThrow()
        else expect(verify(1, 2, { pair, count: 2 })).toBe('passed')
      }
  for (const [n, choice] of ['ride', 'dance'].entries()) {
    for (const theme of ['sky', 'garden', 'space'])
      expect(verify(4, 1, { theme, choice }, n)).toBe('passed')
    for (const j of [0, 2]) {
      expect(verify(4, j, { choice }, n)).toBe('passed')
      expect(verify(4, j, { choice }, 1 - n)).toBe('not_yet')
    }
  }
  expect(verify(0, 0, { pair: ['moon', 'star'] })).toBe('not_yet')
  expect(verify(0, 1, { pair: ['star', 'moon', 'moon'], count: 4 })).toBe('not_yet')
  expect(verify(0, 2, { count: 4, fim: 'fim-star' })).toBe('not_yet')
  expect(verify(2, 1, { neg: false, truth: ['yes'] })).toBe('not_yet')
  expect(verify(2, 2, { truth: ['no', 'yes'] })).toBe('not_yet')
  expect(verify(3, 1, { input: 'mic', output: false })).toBe('not_yet')
  expect(verify(3, 2, { power: false })).toBe('not_yet')
  expect(verify(5, 0, { choice: 'hide' })).toBe('not_yet')
  expect(verify(5, 1, { choice: 'prize' })).toBe('not_yet')
  expect(verify(5, 1, { choice: 'half' })).toBe('not_yet')
  expect(verify(5, 2, { cuidar: ['cup'] })).toBe('not_yet')
})
test('festa e decoração voltam da tentativa ativa sem depender do navegador', async () => {
  const item = items[4]!,
    g = games[4]!
  for (const event of ['ride', 'dance'] as const)
    for (const theme of ['garden', 'sky', 'space'] as const) {
      const variant = item.variants.find((v) => v.title === festas[event])!
      const home = toLearnerActivityContent(g, variant.id)!
      const template = playerView({ content: home })
      const view: ActivityPlayerView = {
        ...template,
        attempt: { ...template.attempt, activityId: item.activityId, variantId: home.variantId },
        interactions: home.steps
          .slice(0, 2)
          .map((s, j) => ({
            stepId: s.id,
            state: resposta(s, encode(4, j, { theme, choice: event })),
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
                    state: 'in_progress',
                    updatedAt: new Date().toISOString(),
                  },
                ],
          ),
      )
      expect(session.stars[4]).toBe(2)
      expect(session.estacao).toEqual({ event, theme })
    }
})

test('o painel do adulto distingue os níveis e confere a evidência de cada rodada com o manifesto', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const { rows, lessons, bands, levels } = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) +
      ';({rows,lessons,bands,levels})',
  ) as {
    rows: string[][]
    lessons: Record<string, [string, string, string[], string, string, string[]?][]>
    bands: string[]
    levels: string[]
  }
  expect(rows).toHaveLength(141)
  expect(new Set(rows.map((r) => r[0])).size).toBe(141)
  for (const band of bands)
    for (const level of levels) {
      const selection = rows.filter((r) =>
        band === 'Realizador' ? r[12] === level : r[6] === band && r[7] === level,
      )
      expect([...new Set(selection.map((r) => r[5]))].sort()).toEqual([
        'Cultura digital',
        'Mundo digital',
        'Pensamento computacional',
      ])
    }
  const track = rows.filter((r) => r[6] === 'Explorador')
  expect(track).toHaveLength(15)
  const current = track.filter((r) => r[7] === 'Intermediário')
  expect(current).toHaveLength(5)
  for (const [i, g] of games.entries()) {
    const code = g.curricularReferences[0]!.code
    expect(current.some((row) => row[0] === code)).toBeTrue()
    const lesson = lessons[code]!.find(
      ([level, title]) => level === 'Intermediário' && title === g.title,
    )!
    expect(lesson[2]).toEqual(g.variants[0]!.steps.map((s) => s.title))
    expect(lesson[4]).toBe('Manifesto')
    expect(lesson[5]).toEqual(roteiro.evidence[i]!)
  }
})

test('"Mostrar os passos devagar" fica guardado com o rascunho', async () => {
  const t = abrirTela('explorador', 'intermediario', {})
  await abrirRodada(t, 'explorador', 0)
  t.botao('adult')?.click()
  const chave = () =>
    t.page.querySelector<HTMLButtonElement>('dialog[open] [data-go="slow"]') ?? undefined
  expect(chave()?.getAttribute('aria-checked')).toBe('false')
  chave()?.click()
  expect(chave()?.getAttribute('aria-checked')).toBe('true')
  expect(t.enviadas.at(-1)).toMatchObject({ type: 'draft', slow: true })
})
