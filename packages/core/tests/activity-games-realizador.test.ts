import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games'
import {
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  realizadorTitle,
} from '../src/activity-games/arquiteto-financas'
import {
  realizadorAdvancedCatalogue,
  realizadorCatalogue,
  realizadorIntermediateCatalogue,
} from '../src/activity-games/catalog-realizador'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const doc = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
for (const level of ['basico', 'intermediario', 'avancado'] as const) {
  const advanced = level === 'avancado',
    mid = level === 'intermediario',
    games = advanced
      ? realizadorAdvancedGames
      : mid
        ? realizadorIntermediateGames
        : realizadorGames,
    catalogue = advanced
      ? realizadorAdvancedCatalogue
      : mid
        ? realizadorIntermediateCatalogue
        : realizadorCatalogue,
    roundsByGame = catalogue
  const slug = 'educacao-financeira-realizador-' + level
  const path = 'realizador/bibliotecas/educacao-financeira/importacao/' + slug
  async function read(part: string) {
    const value = parseActivityManifestJson(
      await Bun.file(resolve(doc, path + '-' + part + '.biblioteca.json')).text(),
    )
    if (value.kind !== 'library') throw Error('Esperava uma biblioteca.')
    return value
  }
  test(
    'Realizador · ' +
      level +
      ' · o catálogo substitui duas partes, preservando as 48 origens e os objetivos',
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
      expect(lib.activities).toHaveLength(48)
      expect(lib.activities.map((a) => a.key)).toEqual(old.map((a) => a.key))
      expect(new Set(lib.activities.map((a) => a.content.title)).size).toBe(48)
      for (const [i, activity] of lib.activities.entries()) {
        const prior = old[i],
          game = roundsByGame[i]
        if (!game || !prior) throw Error('Sem origem')
        expect(activity.contentVersion).toBeGreaterThan(prior.contentVersion)
        expect(activity.sourceNamespace).toBe(prior.sourceNamespace)
        expect(activity.content.learning).toEqual(prior.content.learning)
        expect(activity.content.title).toBe(
          realizadorTitle(game.title, level === 'basico' ? undefined : level),
        )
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
    'Realizador · ' +
      level +
      ' · 144 rodadas, alternativas válidas e revisão da justificativa sem expor o gabarito',
    () => {
      expect(JSON.stringify(games)).not.toMatch(
        /"(reason|accepted|solution|keys|prediction|target)":/,
      )
      let passed = 0
      for (const game of roundsByGame)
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
              ...(solution.investigation !== undefined
                ? { investigation: solution.investigation }
                : {}),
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
              expect(submit(-1).marks).toEqual(['justificar', 'parte-certa'])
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
      expect(passed).toBe(advanced ? 183 : mid ? 146 : 154)
    },
  )

  test(
    level +
      ' · Previsões não valem pontos. A nova decisão não pode ser pulada. Anotações livres ficam fora do servidor.',
    () => {
      let changes = 0
      for (const game of roundsByGame) {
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
          parseFaiscaGameState(config, {
            kind: 'faisca_game',
            play: { ...play, text: 'anotação' },
          }),
        ).toThrow()
        expect(() =>
          parseFaiscaGameState(config, { kind: 'faisca_game', play: { ...play, guess: 3 } }),
        ).toThrow()
        if (play.proving) changes++
      }
      expect(changes).toBe(48)
    },
  )

  test(
    level + ' · As 48 demonstrações de argumentação apresentam outro caso e duas evidências',
    () => {
      for (const { rounds } of games) {
        const third = rounds[2]
        expect(third?.training?.items).toHaveLength(3)
        expect(third?.training?.q).not.toEqual(third?.q)
        expect(third?.lines).toHaveLength(4)
        expect(third?.training?.items).not.toEqual(third?.visual.items)
      }
      expect(catalogue[0]?.rounds[0]?.solution.accepted).toEqual(
        advanced
          ? [
              [1, 2],
              [3, 1],
            ]
          : mid
            ? [
                [0, 5],
                [1, 2],
              ]
            : [
                [2, 2],
                [4, 1],
              ],
      )
      expect(games[24]?.rounds[1]?.ask).not.toBe(games[11]?.rounds[1]?.ask)
    },
  )
  test(level + ' · A terceira estrela do Realizador exige a investigação do caso correto', () => {
    for (const game of catalogue) {
      const third = game.rounds[2]
      if (!third) throw Error('Sem terceira estrela')
      const { config, solution } = third
      const submit = (investigation?: number) =>
        evaluateFaiscaGame(config, solution, {
          kind: 'faisca_game',
          play: {
            mechanic: config.mechanic,
            values: solution.accepted[0],
            reason: solution.reason,
            proving: true,
            investigation,
          },
        })
      if (mid || advanced) {
        expect(submit(1).result).toBe('not_yet')
        expect(submit(2).result).toBe('not_yet')
      }
      expect(submit().result).toBe('not_yet')
      expect(submit(solution.investigation === 0 ? 1 : 0).result).toBe('not_yet')
      expect(submit(solution.investigation).result).toBe('passed')
    }
  })

  test(
    level + ' · O índice de investigação respeita a etapa e os limites de cada teste ou fonte',
    () => {
      for (const game of catalogue)
        for (const { config } of game.rounds) {
          const scene = games[config.game - 1]?.rounds[config.round - 1]
          const start = createFaiscaGameState(config)
          const outside = (scene?.testLimit ?? -1) + 1
          expect(() =>
            parseFaiscaGameState(config, {
              ...start,
              play: { ...start.play, investigation: outside },
            }),
          ).toThrow()
        }
    },
  )
}

test('Realizador avançado · a troca da demonstração conserva o valor e reduz o número de notas', () => {
  for (const [index, total] of [30, 60].entries()) {
    const round = realizadorAdvancedGames[0]?.rounds[index]
    const start = round?.training?.init
    expect(start).toEqual([total / 10, 0])
    expect(round?.example).toEqual([
      ['inc', 0, -1],
      ['inc', 0, -1],
      ['inc', 1, 1],
    ])
    expect(round?.init).toEqual([0, 0])
  }
})
