import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games'
import {
  arquitetoGames,
  arquitetoIntermediateGames,
  arquitetoTitle,
} from '../src/activity-games/arquiteto-financas'
import {
  arquitetoIntermediateCatalogue,
  arquitetoCatalogue as catalogue,
} from '../src/activity-games/catalog-arquiteto'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const doc = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
for (const level of ['basico', 'intermediario'] as const) {
  const mid = level === 'intermediario'
  const games = mid ? arquitetoIntermediateGames : arquitetoGames
  const roundsByGame = mid ? arquitetoIntermediateCatalogue : catalogue
  const slug = 'educacao-financeira-arquiteto-' + level
  const path = 'arquiteto/educacao-financeira/nativo/' + slug
  async function read(part: string) {
    const value = parseActivityManifestJson(
      await Bun.file(resolve(doc, path + '-' + part + '.biblioteca.json')).text(),
    )
    if (value.kind !== 'library') throw Error('Esperava uma biblioteca.')
    return value
  }
  test(
    'Arquiteto · ' +
      level +
      ' · o catálogo substitui duas partes, preservando as 48 origens e os objetivos',
    async () => {
      const lib = await read('jogos-03')
      const old = [...(await read('parte-01')).activities, ...(await read('parte-02')).activities]
      const catalog = await Bun.file(
        resolve(doc, 'educacao-financeira/_producao/catalogo-nativo.json'),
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
        expect(activity.content.title).toBe(arquitetoTitle(game.title, game.tier))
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
    'Arquiteto · ' +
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
              expect(submit(-1).marks).toEqual(['justificar'])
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
      expect(passed).toBe(mid ? 146 : 154)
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
}
test('Intermediário · a reserva da feira também exige respeitar o limite de vendas', () => {
  const game = arquitetoIntermediateCatalogue[0]
  expect(game?.rounds[0]?.solution.accepted).toEqual([
    [0, 5],
    [1, 2],
  ])
  const round = game?.rounds[1]
  if (!round) throw Error('Feira incompleta')
  const { config, solution } = round
  const over = evaluateFaiscaGame(config, solution, {
    kind: 'faisca_game',
    play: { mechanic: config.mechanic, values: [1, 3], reason: -1, proving: false },
  })
  expect(over.result).toBe('not_yet')
  expect(over.feedback).toContain('mais de três vendas')
  expect(arquitetoIntermediateGames.filter((g) => g.sources?.length === 9)).toHaveLength(20)
})
test('Intermediário · a pista identifica o único valor que precisa mudar', () => {
  const round = arquitetoIntermediateCatalogue[3]?.rounds[0]
  if (!round) throw Error('Falta o extrato')
  const { config, solution } = round
  const result = evaluateFaiscaGame(config, solution, {
    kind: 'faisca_game',
    play: { mechanic: config.mechanic, values: [3, 0], reason: -1, proving: false },
  })
  expect(result.marks).toEqual(['controle-1'])
  expect(result.feedback).toContain('Um dado já confere')
})
test('Contrasta alternativas da feira, orçamento com imprevisto e juros sem arredondamento intermediário', () => {
  expect(catalogue[0]?.rounds[0]?.solution.accepted).toEqual([
    [2, 2],
    [4, 1],
  ])
  const plan = catalogue[42]?.rounds[1]
  const controls = arquitetoGames[42]?.rounds[1]?.visual.controls
  if (!plan || !controls) throw Error('Sem orçamento')
  expect(
    plan.solution.accepted.map(([x = 0, y = 0]) => [
      controls[0]?.values[x],
      controls[1]?.values[y],
    ]),
  ).toEqual([160, 180, 210, 240].map((x) => [x, 150]))
  expect(catalogue[43]?.rounds[1]?.solution.accepted).toEqual([[6]])
  expect(catalogue[46]?.rounds[0]?.solution.reason).toBeGreaterThanOrEqual(0)
})
test('A demonstração de evidências usa outro caso. As fichas pertencem à última atividade.', () => {
  for (const { rounds } of arquitetoGames) {
    const report = rounds[2]
    expect(report?.training?.items).toHaveLength(3)
    expect(report?.training?.items).not.toEqual(report?.visual.items)
  }
  const config = catalogue[47]?.rounds[1]?.config,
    other = catalogue[1]?.rounds[1]?.config
  if (!config || !other) throw Error('Sem comparação')
  const state = createFaiscaGameState(config)
  const trial = {
    ...state,
    play: { ...state.play, opened: [true, false, true, false], audit: [true] },
  }
  const parsed = parseFaiscaGameState(config, trial)
  if (parsed.play?.mechanic !== 'fin_arquiteto') throw Error('Jogada inválida')
  expect(parsed.play.opened).toEqual(trial.play.opened)
  expect(parsed.play.audit).toEqual(trial.play.audit)
  expect(() => parseFaiscaGameState(other, trial)).toThrow()
})
