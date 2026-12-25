import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
  faiscaPagina,
  faltaNoPlano,
  isFaiscaGameAnswered,
  movimentoVazio,
  PARTE_CERTA,
  parseFaiscaGameState,
} from '../src/activity-games'
import {
  createFaiscaFinancasIntermediarioManifest,
  PLANOS_FINANCEIROS,
} from '../src/activity-games/catalog-planejamento'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const folder = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/importacao',
)
const read = async (name: string) =>
  parseActivityManifestJson(
    await Bun.file(
      resolve(folder, `educacao-financeira-faisca-intermediario-${name}.biblioteca.json`),
    ).text(),
  )

test('mesma biblioteca, mesmas 16 origens, só o baú é novo e os 17 jogos são publicáveis', async () => {
  const old = await read('parte-01')
  const lib = await read('jogos-03')
  expect(lib).toEqual(createFaiscaFinancasIntermediarioManifest())
  if (old.kind !== 'library' || lib.kind !== 'library') throw Error('Esperava bibliotecas')
  expect(lib.key).toBe(old.key)
  expect(lib.sourceNamespace).toBe(old.sourceNamespace)
  expect(lib.contentVersion).toBeGreaterThan(old.contentVersion)
  expect(lib.activities).toHaveLength(17)
  const index = JSON.parse(
    await Bun.file(
      resolve(
        folder,
        '../../../../../aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json',
      ),
    ).text(),
  )
  const selected = index.libraries.filter((entry: { slug: string }) => entry.slug === lib.key)
  expect(selected).toHaveLength(1)
  expect(selected[0].activities).toBe(lib.activities.length)
  expect(selected[0].files).toEqual([
    'docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-intermediario-jogos-03.biblioteca.json',
  ])
  for (const prior of old.activities) {
    const current = lib.activities.find(
      (x) => x.key === prior.key && x.sourceNamespace === prior.sourceNamespace,
    )
    expect(current?.content.learning?.skillKeys).toEqual(prior.content.learning?.skillKeys)
    expect(current?.content.learning?.prerequisiteKeys).toEqual(
      prior.content.learning?.prerequisiteKeys,
    )
    expect(current?.content.learning?.sourceKind).toBe(prior.content.learning?.sourceKind)
    expect(current?.contentVersion).toBeGreaterThan(prior.contentVersion)
  }
  let seq = 0
  for (const item of lib.activities) {
    const draft = materializeActivityManifestContent(
      item.content,
      () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
    )
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.issues).toEqual([])
    expect(diagnosis.content?.variants[0]?.steps).toHaveLength(3)
  }
})

test('as 51 rodadas validam no servidor, sem gabarito no conteúdo infantil', () => {
  for (const activity of PLANOS_FINANCEIROS) {
    const page = faiscaPagina('financas-intermediario', activity.number)
    expect(page?.fala).toBeTruthy()
    expect(page?.fala).not.toBe(activity.rounds[0].prompt)
    for (const round of activity.rounds) {
      const { config, solution } = round
      if (config.mechanic !== 'planejamento' || solution.mechanic !== 'planejamento')
        throw Error('Mecânica incorreta')
      const start = createFaiscaGameState(config)
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: 1,
        kind: 'faisca_game',
        ...round,
      })
      const publicView = toLearnerActivityInteraction(definition)
      expect(JSON.stringify(publicView)).not.toMatch(/"(solution|rules|accepted|answer|reasons)":/)
      expect(faiscaGameHasCheckButton(config)).toBe(true)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
      if (config.card) {
        expect(config.card.options).toHaveLength(3)
        const recados = new Set<string>()
        for (let choice = 0; choice < 3; choice++) {
          const end = { ...start, choice, tested: true }
          expect(faiscaGameDecides(config, start, end)).toBe(false)
          const conferida = evaluateFaiscaGame(config, solution, end)
          expect(conferida.result).toBe(choice === solution.card?.answer ? 'passed' : 'not_yet')
          recados.add(conferida.feedback)
          expect(round.hints).not.toContain(conferida.feedback)
        }
        // Cada alternativa tem o seu recado.
        expect(recados.size).toBe(3)
        continue
      }
      for (const [i, rule] of solution.rules.entries())
        for (const answer of rule.accepted) {
          const moves = config.steps.map((step, j) => {
            const a = i === j ? answer : (solution.rules[j]?.accepted[0] ?? [])
            return step.mode === 'dividir'
              ? { ...movimentoVazio(), amounts: a }
              : {
                  ...movimentoVazio(),
                  picks: a,
                  trials: step.mode === 'comparar' ? step.options.map((_, k) => k) : [],
                }
          })
          const state = { ...start, play: { ...start.play, moves } }
          expect(isFaiscaGameAnswered(config, state)).toBe(true)
          expect(evaluateFaiscaGame(config, solution, state).result).toBe('passed')
        }
    }
  }
})
test('cada parte é conferida antes da seguinte: errada, volta com o recado dela', () => {
  let erros = 0
  for (const { number, rounds } of PLANOS_FINANCEIROS) {
    const { config, solution } = rounds[0]
    if (config.mechanic !== 'planejamento' || solution.mechanic !== 'planejamento')
      throw Error('Mecânica incorreta')
    const mover = (i: number, answer: readonly number[]) => {
      const step = config.steps[i]
      if (!step) throw Error('Etapa')
      return step.mode === 'dividir'
        ? { ...movimentoVazio(), amounts: answer }
        : {
            ...movimentoVazio(),
            picks: answer,
            trials: step.mode === 'comparar' ? step.options.map((_, k) => k) : [],
          }
    }
    const conferir = (step: number, answers: (readonly number[])[]) => {
      const start = createFaiscaGameState(config)
      const moves = config.steps.map((_, i) => {
        const answer = answers[i]
        return answer ? mover(i, answer) : movimentoVazio()
      })
      const state = parseFaiscaGameState(config, {
        ...start,
        play: { mechanic: 'planejamento', step, moves },
      })
      return {
        pode: isFaiscaGameAnswered(config, state),
        ...evaluateFaiscaGame(config, solution, state),
      }
    }
    const certas = solution.rules.map((rule) => rule.accepted[0] ?? [])
    for (const [i, step] of config.steps.entries()) {
      expect(conferir(i, certas.slice(0, i)).pode).toBe(false)
      expect(faltaNoPlano(step, movimentoVazio())).toBeTruthy()
      const certa = conferir(i, certas.slice(0, i + 1))
      expect(certa.pode).toBe(true)
      if (i + 1 < config.steps.length) {
        expect(certa.result).toBe('not_yet')
        expect(certa.marks).toEqual([`etapa-${i + 1}`, PARTE_CERTA])
      } else expect(certa.result).toBe('passed')
      if (!['escolha', 'comparar', 'transferir'].includes(step.mode)) continue
      for (const [k] of step.options.entries()) {
        if (solution.rules[i]?.accepted.some((row) => row[0] === k)) continue
        const errada = conferir(i, [...certas.slice(0, i), [k]])
        expect(errada.marks).toEqual([`etapa-${i}`])
        const regra = solution.rules[i]
        expect(errada.feedback).toBe(regra?.enganos?.[k] ?? regra?.hint ?? '')
        // O recado do erro não repete a dica daquela parte.
        if (config.steps.length === 1 || rounds[0].hints.length === config.steps.length)
          expect(rounds[0].hints).not.toContain(errada.feedback)
        erros++
      }
    }
    // Duas partes do mesmo jogo nunca dividem o mesmo recado de erro.
    const recados = config.steps.flatMap((step, i) =>
      ['escolha', 'comparar', 'transferir'].includes(step.mode)
        ? [solution.rules[i]?.hint ?? '']
        : [],
    )
    expect([number, new Set(recados).size]).toEqual([number, recados.length])
  }
  expect(erros).toBeGreaterThan(15)
})

test('recusa cesta fora do saldo, duas frutas, índice desconhecido e comparação sem segundo teste', () => {
  const game = PLANOS_FINANCEIROS[0]
  if (!game) throw Error('Mercadinho')
  const [basket, comparison] = game.rounds
  for (const picks of [[1, 3], [0, 1], [4]]) {
    expect(() =>
      parseFaiscaGameState(basket.config, {
        kind: 'faisca_game',
        play: { mechanic: 'planejamento', step: 0, moves: [{ ...movimentoVazio(), picks }] },
      }),
    ).toThrow()
  }
  for (const [picks, trials] of [
    [[0], [0]],
    [[1], [0, 1]],
  ]) {
    expect(
      evaluateFaiscaGame(comparison.config, comparison.solution, {
        kind: 'faisca_game',
        play: {
          mechanic: 'planejamento',
          step: 0,
          moves: [{ ...movimentoVazio(), picks, trials }],
        },
      }).result,
    ).toBe('not_yet')
  }
})
