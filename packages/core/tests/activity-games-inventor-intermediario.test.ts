import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games'
import { inventorIntermediateCatalogue as catalogue } from '../src/activity-games/catalog-inventor'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { inventorIntermediateGames, inventorTitle } from '../src/activity-games/inventor-financas'
import { PARTE_CERTA } from '../src/activity-games/planejamento'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const doc = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
const slug = 'educacao-financeira-inventor-intermediario'
const path = 'inventor/bibliotecas/educacao-financeira/importacao/' + slug
async function read(part: string) {
  const value = parseActivityManifestJson(
    await Bun.file(resolve(doc, path + '-' + part + '.biblioteca.json')).text(),
  )
  if (value.kind !== 'library') throw Error('Esperava uma biblioteca.')
  return value
}
test('Inventor · Intermediário · o catálogo substitui duas partes, preservando as 46 origens e os objetivos', async () => {
  const lib = await read('jogos-03')
  const old = [...(await read('parte-01')).activities, ...(await read('parte-02')).activities]
  const catalog = await Bun.file(
    resolve(doc, '../aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json'),
  ).json()
  expect(catalog.libraries.find((l: { slug: string }) => l.slug === slug).files).toEqual([
    'docs/aulas-interativas/' + path + '-jogos-03.biblioteca.json',
  ])
  expect(lib.key).toBe(slug)
  expect(lib.activities).toHaveLength(46)
  expect(lib.activities.map((a) => a.key)).toEqual(old.map((a) => a.key))
  expect(new Set(lib.activities.map((a) => a.content.title)).size).toBe(46)
  for (const [i, activity] of lib.activities.entries()) {
    const prior = old[i],
      game = catalogue[i]
    if (!game || !prior) throw Error('Sem origem')
    expect(activity.contentVersion).toBeGreaterThan(prior.contentVersion)
    expect(activity.sourceNamespace).toBe(prior.sourceNamespace)
    expect(activity.content.learning).toEqual(prior.content.learning)
    expect(activity.content.title).toBe(inventorTitle(game.title, 'intermediario'))
    expect(activity.content.objectives.map((o) => o.observableResult)).toEqual(
      prior.content.objectives.map((o) => o.observableResult),
    )
    const content = materializeActivityManifestContent(activity.content, () => crypto.randomUUID())
    expect(diagnoseActivityDraft(content, { curriculumFramework: null }).issues).toEqual([])
    const steps = content.variants[0]?.steps ?? []
    expect(steps).toHaveLength(3)
    for (const [j, step] of steps.entries()) {
      if (step.workspace?.kind !== 'interactive') throw Error('Rodada não jogável')
      expect(step.workspace.interaction).toMatchObject({
        kind: 'faisca_game',
        ...game.rounds[j],
      })
    }
  }
})
test('Inventor · Intermediário · 138 rodadas, alternativas válidas e revisão da justificativa sem expor o gabarito', () => {
  expect(JSON.stringify(inventorIntermediateGames)).not.toMatch(
    /"(reason|accepted|solution|keys|prediction|target)":/,
  )
  let passed = 0
  for (const game of catalogue)
    for (const round of game.rounds) {
      const { config, solution } = round
      const interaction = ActivityInteractionDefinitionSchema.parse({
        kind: 'faisca_game',
        version: 1,
        ...round,
      })
      expect(JSON.stringify(toLearnerActivityInteraction(interaction))).not.toMatch(
        /"(accepted|solution|answer)":/,
      )
      const start = createFaiscaGameState(config)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
      for (const values of solution.accepted) {
        const play = {
          mechanic: config.mechanic,
          values,
          trials: [values, values],
          reason: solution.reason,
          proving: solution.reason >= 0,
        }
        const state = { ...start, play }
        expect(isFaiscaGameAnswered(config, state)).toBe(true)
        expect(evaluateFaiscaGame(config, solution, state).result).toBe('passed')
        passed++
        expect(() =>
          parseFaiscaGameState(config, { ...state, play: { ...play, trials: [[99]] } }),
        ).toThrow()
        expect(() =>
          parseFaiscaGameState(config, {
            ...state,
            play: { ...play, trials: [values, values, values] },
          }),
        ).toThrow()
        if (solution.reason >= 0) {
          const submit = (reason: number) =>
            evaluateFaiscaGame(config, solution, {
              ...start,
              play: { ...play, reason, proving: reason >= 0 },
            })
          expect(submit(-1).marks).toEqual(['justificar', PARTE_CERTA])
          expect(submit((solution.reason + 1) % 3).marks).toEqual(['justificativa'])
        } else
          expect(() =>
            parseFaiscaGameState(config, { ...state, play: { ...play, proving: true } }),
          ).toThrow()
        expect(() =>
          parseFaiscaGameState(config, { ...state, play: { ...play, values: [99] } }),
        ).toThrow()
      }
    }
  expect(passed).toBe(154)
})

test('Previsões não valem pontos. A nova decisão não pode ser pulada. Anotações livres ficam fora do servidor.', () => {
  let changes = 0
  for (const game of catalogue) {
    const round = game.rounds[1]
    if (!round) throw Error('Sem investigação')
    const { config, solution } = round
    const values = solution.accepted[0]
    const play = {
      mechanic: config.mechanic,
      values,
      reason: solution.reason,
      proving: solution.reason >= 0,
    }
    for (const guess of [1, 2]) {
      const result = evaluateFaiscaGame(config, solution, {
        kind: 'faisca_game',
        play: { ...play, guess },
      })
      expect(result.result).toBe('passed')
      expect(result.feedback.split('\n')[2]).toBe(solution.prediction)
    }
    expect(() =>
      parseFaiscaGameState(config, { kind: 'faisca_game', play: { ...play, text: 'anotação' } }),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(config, { kind: 'faisca_game', play: { ...play, guess: 3 } }),
    ).toThrow()
    if (play.proving) changes++
  }
  expect(changes).toBe(19)
})
test('Não troca níveis nem compra a bola com saldo insuficiente. As quatro formas de marcar três quartos valem.', () => {
  const first = catalogue[0]?.rounds[1]
  if (!first) throw Error('Sem feira')
  const { config, solution } = first
  const play = { mechanic: config.mechanic, reason: -1, proving: false, values: [2, 0] }
  const state = { kind: 'faisca_game', play }
  expect(evaluateFaiscaGame(config, solution, state).feedback).toContain('R$ 1')
  expect(() =>
    parseFaiscaGameState(config, { ...state, play: { ...play, values: [2, 1] } }),
  ).toThrow()
  expect(() =>
    ActivityInteractionDefinitionSchema.parse({
      kind: 'faisca_game',
      version: 1,
      ...first,
      config: { ...config, tier: undefined },
    }),
  ).toThrow()
  expect(catalogue[6]?.rounds[1]?.solution.accepted).toHaveLength(4)
})
