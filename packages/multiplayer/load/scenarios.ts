import { MULTIPLAYER_LIMITS_V1 as limits, validateRules } from '@sistemazero/core/multiplayer'
import race2d from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../multiplayer-sim/tests/fixtures/3d-race.json'
import cards from '../../multiplayer-sim/tests/fixtures/rules/cards.json'

/**
 * MP-58: os jogos da certificação de carga. Três cenários separados, como o plano pede:
 *
 * - `coop-2d`: a corrida cooperativa 2D (a mesma da medição da MP-54): movimento a cada tick, uma
 *   ação a cada 2 s por pessoa e uma regra de relógio do servidor que dá efeito em TODO tick (o pior
 *   caso do diário: cada tick espera o banco antes de seguir);
 * - `turnos-privados`: cartas na mão de cada pessoa (estado privado), vez que passa pelo prazo e uma
 *   jogada por pessoa a cada 2 s (só a da vez vale; as outras são recusadas pelo kernel, e também
 *   vão ao diário e ganham ACK);
 * - `acao-3d-limite`: a corrida 3D com as faíscas no teto de corpos dinâmicos (64) e vida longa:
 *   cada pessoa atira a cada 400 ms e o mundo fica cheio de corpos andando.
 *
 * Os jogos são montados a partir das regras de teste do `multiplayer-sim` e validados aqui
 * (`validateRules`): a carga nunca roda regra que a publicação recusaria.
 */
export type ScenarioName = 'coop-2d' | 'turnos-privados' | 'acao-3d-limite'

export interface ClientAction {
  action: string
  entityId: number | null
  values: number[]
}

export interface LoadScenario {
  name: ScenarioName
  dimension: '2d' | '3d'
  rules: unknown
  /** O movimento da vaga no tick (vai a cada tick, 30 por segundo). */
  move(tick: number, slot: number): ClientAction | null
  /** A ação confirmável (ACK depois do diário) e a cada quanto cada pessoa a manda. */
  command: ClientAction
  commandEveryMs: number
}

const clone = <T>(value: T): T => structuredClone(value)

/** Turnos com mão privada: as cartas do `cards.json`, vez de 2 s e a jogada `play` na vez. */
export function turnRules(): unknown {
  const rules = clone(cards) as unknown as Record<string, unknown> & {
    phases: Record<string, unknown>[]
    actions: Record<string, unknown>[]
  }
  rules.phases[0]!.turnDurationTicks = 2 * limits.authoritativeHz
  rules.actions.push({
    id: 'play',
    trigger: 'input',
    allowedRoles: ['player'],
    phaseIds: [],
    arguments: [],
    condition: { kind: 'literal', value: true },
    // A carta nova vai só para a mão de quem jogou (campo do dono): estado privado por pessoa. O
    // sorteio privado só vale nas regras do servidor; na jogada, o público basta para a carga.
    effects: [
      {
        kind: 'set-entity',
        target: {
          kind: 'player',
          definitionId: 'hand',
          player: { kind: 'player', source: 'actor', iteratorId: null },
        },
        fieldId: 'card',
        value: { kind: 'choose', stream: 'public', choices: [0, 1, 2, 3] },
      },
    ],
  })
  return rules
}

/** As faíscas da corrida 3D no teto de corpos dinâmicos e com vida de 10 s. */
export function actionLimitRules(): unknown {
  const rules = clone(race3d) as unknown as {
    entities: { id: string; bodyKind: string; maxInstances: number }[]
    actions: { id: string; effects: Record<string, unknown>[] }[]
  }
  const dynamic = rules.entities
    .filter((entity) => entity.bodyKind === 'dynamic' && entity.id !== 'spark')
    .reduce((total, entity) => total + entity.maxInstances, 0)
  const spark = rules.entities.find((entity) => entity.id === 'spark')!
  spark.maxInstances = limits.maxDynamicBodies - dynamic
  const life = rules.actions.find((action) => action.id === 'spark-life')!
  const loop = life.effects[0] as {
    maxIterations: number
    body: { condition: { left: { value: number } } }[]
  }
  loop.maxIterations = spark.maxInstances
  loop.body[0]!.condition.left.value = 10 * limits.authoritativeHz
  return rules
}

function checked(name: string, rules: unknown): unknown {
  const parsed = validateRules(rules)
  if (!parsed.ok)
    throw new Error(`As regras do cenário ${name} não validam: ${JSON.stringify(parsed)}`)
  return rules
}

export function loadScenarios(): Record<ScenarioName, LoadScenario> {
  return {
    'coop-2d': {
      name: 'coop-2d',
      dimension: '2d',
      rules: checked('coop-2d', race2d),
      move: (tick, slot) => ({
        action: 'move',
        entityId: null,
        values: [Math.sin((tick + slot * 7) / 15), Math.cos((tick + slot * 11) / 17)],
      }),
      command: { action: 'fire', entityId: null, values: [] },
      commandEveryMs: 2_000,
    },
    'turnos-privados': {
      name: 'turnos-privados',
      dimension: '2d',
      rules: checked('turnos-privados', turnRules()),
      // Turno: ninguém se move; só a jogada.
      move: () => null,
      command: { action: 'play', entityId: null, values: [] },
      commandEveryMs: 2_000,
    },
    'acao-3d-limite': {
      name: 'acao-3d-limite',
      dimension: '3d',
      rules: checked('acao-3d-limite', actionLimitRules()),
      move: (tick, slot) => ({
        action: 'move',
        entityId: null,
        values: [
          Math.sin((tick + slot * 7) / 15),
          Math.cos((tick + slot * 11) / 17),
          (tick + slot) % 45 === 0 ? 1 : 0,
        ],
      }),
      command: { action: 'fire', entityId: null, values: [] },
      commandEveryMs: 400,
    },
  }
}

/** O mix: os três cenários em rodízio (a mesma quantidade de cada, sobra no 2D cooperativo). */
export function mixOf(rooms: number): ScenarioName[] {
  const order: ScenarioName[] = ['coop-2d', 'acao-3d-limite', 'turnos-privados']
  return Array.from({ length: rooms }, (_, index) => order[index % order.length]!)
}
