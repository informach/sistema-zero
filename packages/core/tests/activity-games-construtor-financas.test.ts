import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games'
import {
  advancedCatalogue,
  constructorCatalogue,
  intermediateCatalogue,
} from '../src/activity-games/catalog-construtor'
import {
  advancedGames,
  constructorGames,
  constructorTitle,
  intermediateGames,
} from '../src/activity-games/construtor-financas'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { PARTE_CERTA } from '../src/activity-games/planejamento'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const doc = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const catalogue =
    tier === 'avancado'
      ? advancedCatalogue
      : tier === 'basico'
        ? constructorCatalogue
        : intermediateCatalogue
  const slug = 'educacao-financeira-construtor-' + tier
  const path = 'construtor/bibliotecas/educacao-financeira/importacao/' + slug
  async function read(part: string) {
    const value = parseActivityManifestJson(
      await Bun.file(resolve(doc, path + '-' + part + '.biblioteca.json')).text(),
    )
    if (value.kind !== 'library') throw Error('Esperava uma biblioteca.')
    return value
  }
  test(
    'Construtor · ' +
      tier +
      ' · o catálogo substitui duas partes, preservando as 44 origens e os objetivos',
    async () => {
      const lib = await read('jogos-03')
      const old = [...(await read('parte-01')).activities, ...(await read('parte-02')).activities]
      const catalog = await Bun.file(
        resolve(
          doc,
          '../aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json',
        ),
      ).json()
      expect(catalog.libraries.find((l: { slug: string }) => l.slug === slug).files).toEqual([
        'docs/aulas-interativas/' + path + '-jogos-03.biblioteca.json',
      ])
      expect(lib.key).toBe(slug)
      expect(lib.activities).toHaveLength(44)
      expect(lib.activities.map((a) => a.key)).toEqual(old.map((a) => a.key))
      expect(new Set(lib.activities.map((a) => a.content.title)).size).toBe(44)
      for (const [i, activity] of lib.activities.entries()) {
        const prior = old[i],
          game = catalogue[i]
        if (!game || !prior) throw Error('Sem origem')
        expect(activity.contentVersion).toBeGreaterThan(prior.contentVersion)
        expect(activity.sourceNamespace).toBe(prior.sourceNamespace)
        expect(activity.content.learning).toEqual(prior.content.learning)
        expect(activity.content.title).toBe(constructorTitle(game.title, tier))
        expect(activity.content.objectives.map((o) => o.observableResult)).toEqual(
          prior.content.objectives.map((o) => o.observableResult),
        )
        const content = materializeActivityManifestContent(activity.content, () =>
          crypto.randomUUID(),
        )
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
    },
  )
  test(
    'Construtor · ' +
      tier +
      ' · 132 rodadas, alternativas válidas e revisão da justificativa sem expor o gabarito',
    () => {
      expect(
        JSON.stringify(
          tier === 'avancado'
            ? advancedGames
            : tier === 'basico'
              ? constructorGames
              : intermediateGames,
        ),
      ).not.toMatch(/"(reason|accepted|solution|keys)":/)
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
          const twice = !config.tier && config.game === 1 && config.round === 3
          for (const values of solution.accepted) {
            const first = twice ? solution.accepted.find((v) => v !== values) : undefined
            const play = {
              mechanic: config.mechanic,
              values,
              ...(first ? { first } : {}),
              reason: solution.reason,
              proving: config.round === 3,
            }
            const state = { ...start, play }
            expect(isFaiscaGameAnswered(config, state)).toBe(true)
            expect(evaluateFaiscaGame(config, solution, state).result).toBe('passed')
            passed++
            if (twice) {
              expect(
                evaluateFaiscaGame(config, solution, { ...start, play: { ...play, first: values } })
                  .result,
              ).toBe('not_yet')
              expect(() =>
                parseFaiscaGameState(config, { ...start, play: { ...play, first: [1, 0, 0] } }),
              ).toThrow()
            }
            if (config.round === 3) {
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
      expect(passed).toBe(tier === 'basico' ? 160 : tier === 'avancado' ? 148 : 164)
    },
  )
}

test('Avançado · restrições e alternativas da carteira, salas ocupadas e divisão da reserva', () => {
  function check(game: number, round: number, values: number[]) {
    const activity = advancedCatalogue[game - 1]?.rounds[round - 1]
    if (!activity) throw Error('Rodada ausente')
    const { config, solution } = activity
    return evaluateFaiscaGame(config, solution, {
      kind: 'faisca_game',
      play: { mechanic: config.mechanic, values, reason: -1, proving: false },
    })
  }
  for (const v of [
    [0, 2],
    [2, 1],
    [4, 0],
  ])
    expect(check(1, 1, v).result).toBe('passed')
  expect(check(1, 2, [7, 0]).feedback).toContain('valor está certo')
  expect(check(1, 2, [1, 3]).result).toBe('passed')
  expect(check(36, 2, [1, 1, 0, 2]).result).toBe('not_yet')
  for (const v of [
    [0, 1, 0, 2],
    [1, 0, 0, 2],
    [0, 0, 1, 2],
  ])
    expect(check(36, 2, v).result).toBe('passed')
  for (const v of [
    [4, 7],
    [5, 6],
    [6, 5],
  ])
    expect(check(39, 2, v).result).toBe('passed')
  expect(check(39, 2, [4, 8]).feedback).toContain('Devolva')
  expect(check(39, 2, [3, 8]).result).toBe('not_yet')
  expect(() => check(39, 2, [6, 7])).toThrow()
  expect(check(8, 2, [1, 0]).feedback).toContain('preço atualizado')
})
