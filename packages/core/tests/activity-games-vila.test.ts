import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games'
import { VILA_JOGOS } from '../src/activity-games/catalog-vila'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { VILA_MISSOES, vilaScene, vilaTitle } from '../src/activity-games/vila'
import { areas } from '../src/activity-games/vila-map'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const doc = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
const slug = 'educacao-financeira-explorador-basico'
const path = 'explorador/educacao-financeira/nativo/' + slug
const read = async (part: string) => {
  const value = parseActivityManifestJson(
    await Bun.file(resolve(doc, path + '-' + part + '.biblioteca.json')).text(),
  )
  if (value.kind !== 'library') throw Error('Esperava uma biblioteca.')
  return value
}
test('a vila substitui as 44 origens em uma única biblioteca e preserva as habilidades', async () => {
  const lib = await read('jogos-03')
  const old = [...(await read('parte-01')).activities, ...(await read('parte-02')).activities]
  const catalog = await Bun.file(
    resolve(doc, 'educacao-financeira/_producao/catalogo-nativo.json'),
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
    expect(activity.content.title).toBe(vilaTitle(mission.title))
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
})
test('132 rodadas no avaliador privado, com alternativas, erros e palpites sem penalidade', () => {
  let count = 0
  expect(JSON.stringify(VILA_MISSOES)).not.toMatch(/"(good|win|accepted|solution)":/)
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
  expect(count).toBe(135)
})
