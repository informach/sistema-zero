/**
 * Fixture do Pygame Zero no Multiplayer (MP-40): uma partida de naves da família, com as regras
 * declaradas em `sz.rules.*` no `main.py` e compiladas pelo compilador real da MP-08 (analisador
 * em CPython 3.14.2) com o descritor `python-pgzero`.
 *
 * Unidades do kernel, y para cima, origem no centro da tela (a ponte converte para a tela):
 * - uma NAVE por vaga, `dynamic` com o controlador `top-down` do kernel e um collider box
 *   declarado (o tamanho nunca vem da imagem da nave); campo público `estrelas` e campo do dono
 *   `ficha`, revelado a cada 30 ticks;
 * - ESTRELAS sensor (cinemáticas, movidas só pela regra): encostar (colisão declarada, decidida pelo kernel) dá um ponto e a estrela
 *   reaparece do outro lado do campo (`transform`);
 * - um PERIGO sensor no centro: encostar devolve a nave ao começo dela (respawn por regra, efeito
 *   `teleport`);
 * - `turbo` (botão): liga e desliga um campo público da nave;
 * - cooperação: a família junta estrelas (objetivo e pontos do time `familia`); competição: cada
 *   vaga pontua no próprio time, e quem junta 2 estrelas primeiro vence (uma vez só); por vez com
 *   `passar`; híbrido: cooperação → vez → ação competitiva.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import {
  descriptor,
  pythonDocument,
  pythonFixtureSource,
  pythonParser,
} from '../../../../../python/extensions/multiplayer/__tests__/harness'
import { compileMultiplayerProject } from '../../../compiler'
import { PGZERO_LAYOUT } from './layout'

export { PGZERO_KIND, PGZERO_LAYOUT, PGZERO_PALETTE } from './layout'

export type PgzeroRulesVariant = 'cooperative' | 'turn-based' | 'competitive-action' | 'hybrid'

type Json = Record<string, unknown>
type Point = readonly [number, number]
type Slot = 1 | 2 | 3 | 4

const SLOTS: readonly Slot[] = [1, 2, 3, 4]
const lit = (value: unknown) => ({ kind: 'literal', value })
const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
const iterated = (iteratorId: string) => ({ kind: 'iterated', iteratorId })
const actor = { kind: 'actor', definitionId: 'nave' }
const shipOf = (slot: Slot) => ({
  kind: 'player',
  definitionId: 'nave',
  player: lit({ kind: 'player-ref', slot }),
})
const field = (target: unknown, fieldId: string) => ({ kind: 'entity-field', target, fieldId })
const bin = (op: string, left: unknown, right: unknown) => ({ kind: 'binary', op, left, right })
const not = (value: unknown) => ({ kind: 'unary', op: 'not', value })
const negate = (value: unknown) => ({ kind: 'unary', op: 'negate', value })
const at = (target: unknown, axis: number) => ({ kind: 'position', target, axis })
const number = (minimum: number, maximum: number) => ({ kind: 'number', minimum, maximum })

const body = (sensor: boolean, physics: Partial<Record<string, number>> = {}) => ({
  sensor,
  gravityScale: 0,
  friction: 0,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 4,
  jumpSpeed: 0,
  maxSpeed: 8,
  ...physics,
})
const collider = (assetId: string) => [
  { id: 'corpo', assetId, position: [0, 0, 0], rotation: [0, 0, 0, 1] },
]

/** As regras da partida, ainda como dados do projeto (antes de compilar). */
export function pgzeroRules(variant: PgzeroRulesVariant): Json {
  const { ships, stars, hazard, shipHalf, starRadius, hazardHalf } = PGZERO_LAYOUT
  const hybrid = variant === 'hybrid'
  const actionPhase = hybrid ? 'action' : 'play'
  const competitive = hybrid || variant === 'competitive-action'
  const turns = hybrid || variant === 'turn-based'
  const instance = (
    entityId: number,
    definitionId: string,
    point: Point,
    ownerSlot: number | null = null,
  ) => ({
    entityId,
    generation: 1,
    definitionId,
    ownerSlot,
    position: [point[0], point[1], 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: ownerSlot !== null,
  })

  /** O que acontece com a nave de uma vaga a cada tick: estrelas e perigo (colisão declarada). */
  const touches = (slot: Slot) => ({
    kind: 'if',
    condition: { kind: 'exists', target: shipOf(slot) },
    onTrue: [
      {
        kind: 'for-entities',
        iteratorId: 'estrela',
        definitionId: 'estrela',
        maxIterations: stars.length,
        body: [
          {
            kind: 'if',
            condition: { kind: 'touching', a: shipOf(slot), b: iterated('estrela') },
            onTrue: [
              // A estrela reaparece do outro lado do campo (espelhada no centro).
              {
                kind: 'transform',
                target: iterated('estrela'),
                position: [
                  negate(at(iterated('estrela'), 0)),
                  negate(at(iterated('estrela'), 1)),
                  lit(0),
                ],
              },
              {
                kind: 'set-entity',
                target: shipOf(slot),
                fieldId: 'estrelas',
                value: bin('add', field(shipOf(slot), 'estrelas'), lit(1)),
              },
              { kind: 'objective', objectiveId: 'estrelas', value: lit(1) },
              {
                kind: 'score',
                teamId: variant === 'competitive-action' ? `p${slot}` : 'familia',
                value: lit(1),
              },
            ],
            onFalse: [],
          },
        ],
      },
      {
        kind: 'if',
        condition: { kind: 'touching', a: shipOf(slot), b: fixed(hazard.id) },
        onTrue: [
          {
            kind: 'transform',
            target: shipOf(slot),
            position: [lit(ships[slot][0]), lit(ships[slot][1]), lit(0)],
          },
        ],
        onFalse: [],
      },
    ],
    onFalse: [],
  })

  const actions: Json[] = [
    {
      id: 'move',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        { id: 'x', valueType: number(-1, 1) },
        { id: 'y', valueType: number(-1, 1) },
      ],
      condition: lit(true),
      effects: [
        {
          kind: 'control',
          target: actor,
          axes: [
            { kind: 'argument', argumentId: 'x' },
            { kind: 'argument', argumentId: 'y' },
            lit(0),
          ],
          jump: lit(false),
        },
      ],
    },
    {
      id: 'turbo',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'set-entity',
          target: actor,
          fieldId: 'turbo',
          value: not(field(actor, 'turbo')),
        },
      ],
    },
    {
      id: 'colisoes',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: SLOTS.map(touches),
    },
    {
      id: 'private-refresh',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: bin('eq', bin('modulo', { kind: 'elapsed-ticks' }, lit(30)), lit(0)),
      effects: SLOTS.map((slot) => ({
        kind: 'if',
        condition: { kind: 'exists', target: shipOf(slot) },
        onTrue: [
          {
            kind: 'set-entity',
            target: shipOf(slot),
            fieldId: 'ficha',
            value: {
              kind: 'reveal',
              value: { kind: 'choose', stream: 'private', choices: [0, 1, 2, 3] },
            },
          },
        ],
        onFalse: [],
      })),
    },
  ]
  if (competitive)
    actions.push({
      // Quem junta as estrelas primeiro dá o resultado, uma vez só (a marca global `terminou`).
      id: 'vitoria',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [actionPhase],
      arguments: [],
      condition: not({ kind: 'global', fieldId: 'terminou' }),
      effects: SLOTS.map((slot) => ({
        kind: 'if',
        condition: bin(
          'and',
          not({ kind: 'global', fieldId: 'terminou' }),
          bin(
            'and',
            { kind: 'exists', target: shipOf(slot) },
            bin('lte', lit(PGZERO_LAYOUT.winningStars), field(shipOf(slot), 'estrelas')),
          ),
        ),
        onTrue: [
          { kind: 'set-global', fieldId: 'terminou', value: lit(true) },
          { kind: 'result', winner: lit({ kind: 'player-ref', slot }) },
        ],
        onFalse: [],
      })),
    })
  if (turns)
    actions.push({
      id: 'passar',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [hybrid ? 'turns' : 'play'],
      arguments: [],
      condition: lit(true),
      effects: [{ kind: 'turn', player: lit({ kind: 'player-ref', slot: 2 }) }],
    })

  const phases = hybrid
    ? [
        {
          id: 'coop',
          mode: 'cooperative',
          turnDurationTicks: null,
          joinPolicy: 'safe-checkpoint',
          nextPhaseId: 'turns',
          transition: bin('lte', lit(30), { kind: 'phase-elapsed-ticks' }),
        },
        {
          id: 'turns',
          mode: 'turn-based',
          turnDurationTicks: 30,
          joinPolicy: 'safe-checkpoint',
          nextPhaseId: 'action',
          transition: bin('lte', lit(60), { kind: 'phase-elapsed-ticks' }),
        },
        {
          id: 'action',
          mode: 'competitive-action',
          turnDurationTicks: null,
          joinPolicy: 'safe-checkpoint',
          nextPhaseId: null,
          transition: lit(false),
        },
      ]
    : [
        {
          id: 'play',
          mode: variant,
          turnDurationTicks: variant === 'turn-based' ? 90 : null,
          joinPolicy: 'safe-checkpoint',
          nextPhaseId: null,
          transition: lit(false),
        },
      ]

  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '2d',
    mode: hybrid ? 'competitive-action' : variant,
    enabledModes: hybrid ? ['cooperative', 'turn-based', 'competitive-action'] : [variant],
    phases,
    initialPhaseId: hybrid ? 'coop' : 'play',
    entities: [
      {
        id: 'nave',
        owner: 'player',
        bodyKind: 'dynamic',
        controller: 'top-down',
        maxInstances: 4,
        fields: [
          { id: 'estrelas', scope: 'public', valueType: number(0, 1_000_000), initialValue: 0 },
          { id: 'turbo', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
          {
            id: 'ficha',
            scope: 'owner',
            valueType: {
              kind: 'choice',
              options: [0, 1, 2, 3].map((id) => ({ id, label: `Ficha ${id + 1}` })),
            },
            initialValue: { kind: 'choice', id: 0 },
          },
        ],
        physics: body(false),
        colliders: collider('nave-corpo'),
      },
      {
        id: 'estrela',
        owner: 'world',
        // Cinemática (sem controlador): só a regra a move, quando reaparece.
        bodyKind: 'kinematic',
        controller: 'none',
        maxInstances: stars.length,
        fields: [],
        physics: body(true),
        colliders: collider('estrela-corpo'),
      },
      {
        id: 'perigo',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: body(true),
        colliders: collider('perigo-corpo'),
      },
    ],
    globals: [
      { id: 'terminou', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
    ],
    teams:
      variant === 'competitive-action'
        ? SLOTS.map((slot) => ({ id: `p${slot}`, players: [slot], initialScore: 0 }))
        : [{ id: 'familia', players: [1, 2, 3, 4], initialScore: 0 }],
    objectives: [{ id: 'estrelas', target: PGZERO_LAYOUT.familyGoal, initialProgress: 0 }],
    actions,
    initialState: {
      entities: [
        ...SLOTS.map((slot) => instance(slot, 'nave', ships[slot], slot)),
        ...stars.map((star) => instance(star.id, 'estrela', star.at)),
        instance(hazard.id, 'perigo', hazard.at),
      ],
      globals: [],
    },
    assets: [
      { kind: 'box', id: 'nave-corpo', halfExtents: [shipHalf[0], shipHalf[1], 0] },
      { kind: 'sphere', id: 'estrela-corpo', radius: starRadius },
      { kind: 'box', id: 'perigo-corpo', halfExtents: [hazardHalf[0], hazardHalf[1], 0] },
    ],
  }
}

/**
 * O jogo individual da criança: uma nave dela, um placar dela e os hooks do Pygame Zero, como um
 * projeto comum. Nada disso vai para a partida.
 */
export const PGZERO_SOLO_SOURCE = `import pgzrun

WIDTH = 640
HEIGHT = 480
TITLE = "Minha nave"

nave = Actor("nave", (100, 400))
meus_pontos = 0


def update(dt):
    if keyboard.left:
        nave.x -= 4
    if keyboard.right:
        nave.x += 4


def draw():
    screen.fill((20, 24, 60))
    nave.draw()
    screen.draw.text("Meus pontos: " + str(meus_pontos), (10, 450), color="white")


def on_key_down(key):
    global meus_pontos
    if key == keys.SPACE:
        meus_pontos += 1


pgzrun.go()
`

/** O `main.py` do projeto: as regras em `sz.rules.*` e, depois, o jogo da criança. */
export function pgzeroProjectSource(variant: PgzeroRulesVariant, solo = PGZERO_SOLO_SOURCE) {
  return `${pythonFixtureSource(pgzeroRules(variant))}\n${solo}`
}

/** Compila a variante pelo compilador real (descritor de teste do Pygame Zero). */
export async function compilePgzeroRules(
  variant: PgzeroRulesVariant,
  kernelHash: string,
  solo = PGZERO_SOLO_SOURCE,
) {
  const checked = validateRules(pgzeroRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const result = await compileMultiplayerProject(
    {
      project: pythonDocument(pgzeroProjectSource(variant, solo), 'python-pgzero', 'bridge'),
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: descriptor('python-pgzero'),
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return { compiled: result, rules: result.rules, declared: checked.value }
}
