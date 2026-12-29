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
import roteiro from '../public/computacao-explorador/roteiro.json'
import { mapaDeComputacao, ordemDosJogos, vila } from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/explorador/bibliotecas/computacao',
)
const library = parseActivityManifestJson(readFileSync(resolve(dir, 'basico.json'), 'utf8'))
if (library.kind !== 'library') throw Error()
const games = library.activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { issues, content } = diagnoseActivityDraft(draft, { curriculumFramework: 'BNCC' })
  if (!content || issues.length) throw Error(JSON.stringify(issues))
  const variant = content.variants[0]!
  const home = toLearnerActivityContent(content, variant.id)!
  return { content, variant, home }
})
const items = games.map(({ home }) => ({
  title: home.title,
  activityId: crypto.randomUUID(),
  revisionId: ids.revision,
  variants: [{ id: home.variantId, title: home.variantTitle }],
  number: 1,
  levels: null,
  ageBand: 'explorador' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))

test('a trilha reconhece a vila completa e mantém os outros catálogos na tela de origem', () => {
  expect(mapaDeComputacao(items)).toBe('explorador-basico')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, activityId: ids.activity })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
})
test('mapa e manifesto têm as mesmas seis missões, referências e 18 rodadas do roteiro', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-basico.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-explorador-basico')
  expect(map.paradas).toHaveLength(6)
  expect(games.map((g) => g.home.title)).toEqual([...vila])
  for (const [i, { content, variant }] of games.entries()) {
    const game = roteiro.games[i]!
    expect(content.title).toBe(game.title)
    expect(map.paradas[i].titulo).toBe(game.title)
    expect(map.paradas[i].bncc).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].rodadas).toEqual(variant.steps.map((s) => s.title))
    expect(content.record?.ageBand).toBe('explorador')
    expect(content.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('basic')
    expect(variant.steps).toHaveLength(3)
  }
  expect(
    [
      ...new Set(games.flatMap((g) => g.content.curricularReferences.map((ref) => ref.code))),
    ].sort(),
  ).toEqual(['EF02CO01', 'EF02CO02', 'EF02CO03', 'EF02CO04', 'EF02CO05', 'EF03CO04'])
})
// Exercita a codificação que a própria cena envia à porta do Kids.
const source = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-explorador/jogos.js'),
  'utf8',
)
const responder = runInNewContext(trechoDaResposta(source) + ';answer') as (
  game: number,
  round: number,
  estado: { arr: (boolean | string | number)[]; stamp?: number },
) => string | string[]
const encode = (i: number, j: number, arr: (boolean | string | number)[], stamp?: number) =>
  responder(i, j, { arr, stamp })
function verify(i: number, j: number, answer: string | string[]) {
  const { home, variant } = games[i]!
  const workspace = variant.steps[j]!.workspace
  if (workspace.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(workspace.interaction, resposta(home.steps[j]!, answer)).result
}
test('o avaliador aceita os planos da vila e distingue as alternativas incorretas', () => {
  const plays = [
    [['R'], ['R', 'U', 'R'], ['R', 'R', 'U']],
    [
      [true, true, false],
      [true, false, false],
      [2, 2],
    ],
    [
      ['paper', 'print'],
      ['go', 'go', 'stop'],
      ['paper', 'print'],
    ],
    [['keyboard'], ['app'], ['screen']],
    [['camera'], ['mic'], ['mic', 'camera']],
    [['years'], ['degrees'], ['degrees', 'years']],
  ]
  for (const [i, rounds] of plays.entries())
    for (const [j, arr] of rounds.entries()) {
      const good = encode(i, j, arr, 1)
      expect(verify(i, j, good)).toBe('passed')
      const ws = games[i]!.variant.steps[j]!.workspace
      if (ws.kind === 'interactive' && ws.interaction.kind === 'choice') {
        for (const c of ws.interaction.config.choices)
          if (c.id !== good) expect(verify(i, j, c.id)).toBe('not_yet')
      }
    }
  for (const path of ['URR', 'RUR', 'RRU'])
    for (const j of [1, 2]) expect(verify(0, j, encode(0, j, [...path]))).toBe('passed')
  for (const path of ['UUU', 'LLL', 'RUD', 'RRR'])
    expect(verify(0, 1, encode(0, 1, [...path]))).toBe('not_yet')
  expect(() => verify(0, 0, ['E', 'E'])).toThrow()
  expect(() => verify(0, 1, ['X'])).toThrow()
  expect(verify(2, 0, ['print', 'paper'])).toBe('not_yet')
  expect(verify(2, 1, ['go-0', 'stop', 'go-1'])).toBe('not_yet')
  expect(verify(3, 1, ['stamp', 'house', 'bird', 'star'])).toBe('not_yet')
  expect(verify(4, 2, encode(4, 2, ['camera', 'mic']))).toBe('passed')
})
test('rota e carimbo da segunda rodada voltam do histórico sem rascunho local', async () => {
  for (const i of [0, 3])
    for (const [index, path] of ['RRU', 'RUR', 'URR'].entries()) {
      const item = items[i]!,
        home = games[i]!.home,
        template = playerView({ content: home })
      const view: ActivityPlayerView = {
        ...template,
        attempt: { ...template.attempt, activityId: item.activityId, variantId: home.variantId },
        interactions: home.steps
          .slice(0, 2)
          .map((s, j) => ({
            stepId: s.id,
            state: resposta(
              s,
              encode(
                i,
                j,
                i === 0 ? (j === 0 ? ['R'] : [...path]) : [j === 0 ? 'keyboard' : 'app'],
                index,
              ),
            ),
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
          String(url).includes('/acesso/')
            ? Response.json({
                title: 'Computação',
                description: '',
                libraryId: ids.library,
                libraryLicenseId: ids.license,
              })
            : Response.json([
                {
                  attemptId: ids.attempt,
                  activityId: item.activityId,
                  activityTitle: item.title,
                  libraryId: ids.library,
                  sharedSessionId: null,
                  state: 'in_progress',
                  updatedAt: new Date().toISOString(),
                },
              ]),
      )
      expect(session.stars[i]).toBe(2)
      expect(session.vila).toEqual(i === 0 ? { plan: [...path] } : { stamp: index })
    }
})
