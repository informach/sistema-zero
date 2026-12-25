import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
  PARTE_CERTA,
  parseFaiscaGameState,
} from '../src/activity-games'
import {
  VILA_JOGOS as basicGames,
  VILA_JOGOS_AVANCADO,
  VILA_JOGOS_INTERMEDIARIO,
} from '../src/activity-games/catalog-vila'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  VILA_MISSOES as basicMissions,
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  vilaScene,
  vilaTitle,
} from '../src/activity-games/vila'
import { areas } from '../src/activity-games/vila-map'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const doc = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const advanced = tier === 'avancado'
  const middle = tier === 'intermediario'
  const VILA_JOGOS = advanced ? VILA_JOGOS_AVANCADO : middle ? VILA_JOGOS_INTERMEDIARIO : basicGames
  const VILA_MISSOES = advanced ? VILA_AVANCADO : middle ? VILA_INTERMEDIARIO : basicMissions
  const slug = 'educacao-financeira-explorador-' + tier
  const path = 'explorador/bibliotecas/educacao-financeira/importacao/' + slug
  const read = async (part: string) => {
    const value = parseActivityManifestJson(
      await Bun.file(resolve(doc, path + '-' + part + '.biblioteca.json')).text(),
    )
    if (value.kind !== 'library') throw Error('Esperava uma biblioteca.')
    return value
  }
  test(
    tier + ' · a vila substitui as 44 origens em uma única biblioteca e preserva as habilidades',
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
      expect(areas.flatMap((a) => [...a[4]] as number[]).sort((a, b) => a - b)).toEqual(
        VILA_MISSOES.map((g) => g.id),
      )
      let seq = 0
      for (const [index, activity] of lib.activities.entries()) {
        const prior = old[index]
        const mission = VILA_JOGOS[index]
        if (!mission || !prior) throw Error('Missão sem origem.')
        expect(activity.contentVersion).toBeGreaterThan(prior.contentVersion)
        expect(activity.sourceNamespace).toBe(prior.sourceNamespace)
        expect(activity.content.learning).toEqual(prior.content.learning)
        expect(activity.content.title).toBe(vilaTitle(mission.title, tier))
        const content = materializeActivityManifestContent(
          activity.content,
          () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
        )
        expect(diagnoseActivityDraft(content, { curriculumFramework: null }).issues).toEqual([])
        const steps = content.variants[0]?.steps ?? []
        expect(steps).toHaveLength(3)
        for (const [i, step] of steps.entries()) {
          if (step.workspace?.kind !== 'interactive') throw Error('Rodada não jogável.')
          expect(step.workspace.interaction).toMatchObject({
            kind: 'faisca_game',
            ...mission.rounds[i],
          })
        }
      }
    },
  )
  test(
    tier + ' · 132 rodadas no avaliador privado, com alternativas, erros e palpites sem penalidade',
    () => {
      let count = 0
      expect(JSON.stringify(VILA_MISSOES)).not.toMatch(/"(good|win|reason|accepted|solution)":/)
      for (const game of VILA_JOGOS)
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
          for (const play of solution.accepted) {
            const state = { ...start, play }
            expect(isFaiscaGameAnswered(config, state)).toBe(true)
            expect(evaluateFaiscaGame(config, solution, state).result).toBe('passed')
            if ((middle || advanced) && config.round === 3) {
              const { why, ...choice } = play
              expect(why).toBeDefined()
              const draft = { ...start, play: { ...choice, proving: true } }
              expect(parseFaiscaGameState(config, draft)).toEqual(draft)
              // A resposta é conferida antes da pista: a errada volta sem falar de pista.
              expect(isFaiscaGameAnswered(config, draft)).toBe(true)
              const half = evaluateFaiscaGame(config, solution, draft)
              expect(half.result).toBe('not_yet')
              expect(half.marks).toEqual(['justificativa', PARTE_CERTA])
              const { proving: _, ...open } = draft.play
              const total = vilaScene(config).opts.length
              const missed = evaluateFaiscaGame(config, solution, {
                ...start,
                play: { ...open, answer: (choice.answer + 1) % total },
              })
              expect(missed.result).toBe('not_yet')
              expect(missed.marks).toBeUndefined()
              expect(missed.feedback).toBe(solution.hint)
              const retry = evaluateFaiscaGame(config, solution, {
                ...start,
                play: { ...choice, why: why === 1 ? 0 : 1 },
              })
              expect(retry.result).toBe('not_yet')
              expect(retry.marks).toEqual(['justificativa'])
            } else {
              expect(() =>
                parseFaiscaGameState(config, { ...start, play: { ...play, why: 1 } }),
              ).toThrow()
            }
            const scene = vilaScene(config)
            const wrong =
              play.answer < 0
                ? { ...play, links: [1, 0] }
                : { ...play, answer: (play.answer + 1) % scene.opts.length }
            expect(evaluateFaiscaGame(config, solution, { ...start, play: wrong }).result).toBe(
              'not_yet',
            )
            if (scene.mode === 'split' && config.round === 3)
              expect(
                evaluateFaiscaGame(config, solution, {
                  ...start,
                  play: { ...play, idea: wrong.answer },
                }).result,
              ).toBe('passed')
            for (const invalid of [
              { ...play, a: 16 },
              { ...play, links: [1, 1] },
              { ...play, answer: scene.opts.length },
            ]) {
              expect(() => parseFaiscaGameState(config, { ...start, play: invalid })).toThrow()
            }
            count++
          }
        }
      expect(count).toBe(advanced ? 134 : 135)
    },
  )
}

test('avançado · notas, reserva e comparação entre os casos da segunda e da terceira rodada', () => {
  const config = { mechanic: 'vila', tier: 'avancado', game: 1, round: 3 } as const
  const state = createFaiscaGameState(config)
  if (state.play.mechanic !== 'vila') throw new Error('Esperava um tabuleiro da Vila.')
  const play = { ...state.play, a: 4, b: 1 }
  expect(parseFaiscaGameState(config, { ...state, play }).play).toEqual(play)
  expect(() => parseFaiscaGameState(config, { ...state, play: { ...play, a: 6, b: 0 } })).toThrow()
  expect(() => parseFaiscaGameState(config, { ...state, play: { ...play, answer: 0 } })).toThrow()
  expect(() =>
    parseFaiscaGameState({ ...config, game: 4 }, { ...state, play: { ...play, a: 0, b: 1 } }),
  ).toThrow()
  const plans = VILA_JOGOS_AVANCADO[38]?.rounds[2]?.solution.accepted
  expect(plans?.map((p) => [p.a, p.b]).sort()).toEqual([
    [3, 5],
    [4, 4],
    [5, 3],
  ])
  const cases = VILA_AVANCADO.filter((g) => g.compare)
  expect(cases).toHaveLength(23)
  for (const game of cases) {
    expect(game.compare).toHaveLength(2)
    expect(game.compare?.every((card) => card.length === 3 && card.every(Boolean))).toBe(true)
  }
  expect(new Set(VILA_AVANCADO.map((game) => game.whyHint)).size).toBe(44)
})
