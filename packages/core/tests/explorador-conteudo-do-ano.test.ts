import { describe, expect, test } from 'bun:test'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { EXPLORADOR_BASICO_ACTIVITIES } from '../src/activity-games/catalog-explorador'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from '../src/activity-games/catalog-explorador-avancado'
import { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } from '../src/activity-games/catalog-explorador-intermediario'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { jogadaCertaDoAno } from '../src/activity-games/explorador/aula-exp-ano'
import { EXPLORADOR_AVANCADO_STOPS } from '../src/activity-games/explorador-avancado'
import { EXPLORADOR_BASICO_STOPS } from '../src/activity-games/explorador-basico'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from '../src/activity-games/explorador-intermediario'
import {
  createFaiscaGameState,
  type FaiscaGameConfig,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  type FaiscaGameSolution,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
} from '../src/activity-games/schemas'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

type Rodada = Readonly<{
  onde: string
  prompt: string
  hints: readonly string[]
  config: FaiscaGameConfig
  solution: FaiscaGameSolution
}>
const doAno = (numero: number) => numero >= 19
const daAula: Rodada[] = Object.entries(AULAS_EXPLORADOR)
  .flatMap(([aula, par]) => par.map((m, i) => ({ onde: `aula ${aula}.${i + 1}`, ...m })))
  .filter((r) => r.config.mechanic === 'aula_exp_ano')
const daBiblioteca: Rodada[] = [
  ['básico', EXPLORADOR_BASICO_ACTIVITIES] as const,
  ['intermediário', EXPLORADOR_INTERMEDIARIO_ACTIVITIES] as const,
  ['avançado', EXPLORADOR_AVANCADO_ACTIVITIES] as const,
].flatMap(([nivel, jogos]) =>
  jogos
    .filter((jogo) => doAno(jogo.number))
    .flatMap((jogo) =>
      jogo.rounds.map((r, i) => ({ onde: `${nivel} ${jogo.number}.${i + 1}`, ...r })),
    ),
)
const jogar = (r: Rodada, patch: Record<string, unknown>) => {
  const start = createFaiscaGameState(r.config)
  return evaluateFaiscaGame(r.config, r.solution, {
    ...start,
    play: { ...start.play, ...patch } as FaiscaGamePlay,
  })
}

describe('Explorador: o conteúdo do ano (aulas e paradas 19 a 32)', () => {
  test('14 aulas novas, os terceiros momentos (6, 9, 10, 21, 22 e 23) e 14 paradas com três rodadas em cada nível', () => {
    expect(daAula).toHaveLength(34)
    expect(daBiblioteca).toHaveLength(14 * 3 * 3)
    for (const stops of [
      EXPLORADOR_BASICO_STOPS,
      EXPLORADOR_INTERMEDIARIO_STOPS,
      EXPLORADOR_AVANCADO_STOPS,
    ])
      expect(stops.map((s) => s.number)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1))
  })

  test('toda rodada é válida, começa por resolver e tem uma jogada certa', () => {
    const problemas: string[] = []
    for (const r of [...daAula, ...daBiblioteca]) {
      const config = FaiscaGameConfigSchema.safeParse(r.config)
      const solution = FaiscaGameSolutionSchema.safeParse(r.solution)
      if (!config.success || !solution.success) {
        problemas.push(`${r.onde}: ${config.error?.message ?? solution.error?.message}`)
        continue
      }
      const issue = faiscaGameSolutionIssue(config.data, solution.data)
      if (issue) problemas.push(`${r.onde}: ${issue}`)
      if (r.config.mechanic !== 'aula_exp_ano' || r.solution.mechanic !== 'aula_exp_ano') continue
      const interacao = ActivityInteractionDefinitionSchema.safeParse({
        version: 1,
        kind: 'faisca_game',
        prompt: r.prompt,
        hints: r.hints,
        config: r.config,
        solution: r.solution,
      })
      if (!interacao.success) {
        problemas.push(`${r.onde}: ${interacao.error.message}`)
        continue
      }
      const publico = JSON.stringify(toLearnerActivityInteraction(interacao.data))
      if (publico.includes(r.solution.explanation)) problemas.push(`${r.onde}: vaza a solução`)
      if (jogar(r, {}).result !== 'not_yet') problemas.push(`${r.onde}: já começa certa`)
      const valores = jogadaCertaDoAno(r.config, r.solution)
      const fim = jogar(r, { valores, resposta: r.solution.resposta ?? null })
      if (!r.config.card && fim.result !== 'passed')
        problemas.push(`${r.onde}: ${fim.result} ${fim.feedback}`)
      r.config.cartas?.forEach((_, resposta) => {
        if (r.solution.mechanic !== 'aula_exp_ano' || resposta === r.solution.resposta) return
        const volta = jogar(r, { valores, resposta })
        if (volta.result === 'passed' || !r.solution.porques?.[resposta])
          problemas.push(`${r.onde}: carta ${resposta} sem retorno`)
      })
    }
    expect(problemas).toEqual([])
  })

  test('a certa do cartão não fica sempre na mesma letra', () => {
    const letras = daBiblioteca.flatMap(({ solution }) =>
      'card' in solution && solution.card ? [solution.card.answer] : [],
    )
    expect(letras).toHaveLength(42)
    for (const letra of [0, 1, 2, 3, 4])
      expect(letras.filter((l) => l === letra).length).toBeGreaterThan(2)
    expect(
      Math.max(...[0, 1, 2, 3, 4].map((l) => letras.filter((x) => x === l).length)),
    ).toBeLessThan(16)
  })
})
