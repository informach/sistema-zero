/**
 * Fixture do Turtle no Multiplayer (MP-39): uma partida de desenho da família, com as regras
 * declaradas em `sz.rules.*` no `main.py` e compiladas pelo compilador real da MP-08 (analisador
 * em CPython 3.14.2) com o descritor `python-turtle`.
 *
 * Unidades do kernel, y para cima, origem no centro do quadro (a ponte converte para a tela):
 * - uma TARTARUGA por vaga, com o controlador `drawing` do kernel (sem corpo físico), a `cor` e a
 *   `linha` atuais (públicas) e um campo do dono (`segredo`);
 * - o DESENHO DA SESSÃO são entidades `ponto` do mundo: `marcar` põe um ponto onde a tartaruga
 *   está, com a cor, a linha (que diz de quem é) e a `ordem` (contador global). Pontos da mesma
 *   linha se ligam. O
 *   `maxInstances` do ponto é o orçamento do desenho: o ponto seguinte é recusado pelo kernel;
 * - `nova-linha` começa outra linha; `trocar-cor` muda a cor e também começa outra linha;
 * - `limpar` tira todos os pontos (a vaga volta ao orçamento);
 * - ALVOS: passar perto marca o alvo (objetivo compartilhado `alvos` e pontos da família);
 * - CHEGADA nas fases de ação competitiva: quem chega primeiro dá o resultado, uma vez só (a
 *   marca global `terminou`);
 * - modo por vez com `passar`.
 *
 * Variantes: as três modalidades e a híbrida (cooperação → vez → ação competitiva).
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import {
  descriptor,
  pythonDocument,
  pythonFixtureSource,
  pythonParser,
} from '../../../../../python/extensions/multiplayer/__tests__/harness'
import { compileMultiplayerProject } from '../../../compiler'

export type TurtleRulesVariant = 'cooperative' | 'turn-based' | 'competitive-action' | 'hybrid'

type Json = Record<string, unknown>
type Point = readonly [number, number]

/** Onde fica cada coisa no quadro (unidades do kernel). */
export const TURTLE_LAYOUT = Object.freeze({
  turtles: {
    1: [-6, -4],
    2: [-2, -4],
    3: [2, -4],
    4: [6, -4],
  } as Readonly<Record<1 | 2 | 3 | 4, Point>>,
  targets: [
    { id: 20, at: [-6, 4] as Point },
    { id: 21, at: [0, 6] as Point },
    { id: 22, at: [6, 4] as Point },
  ],
  finish: { id: 30, at: [0, 9] as Point },
  /** Distância para marcar um alvo ou a chegada. */
  reach: 1,
})

/**
 * O orçamento do desenho da sessão: quantos pontos a partida guarda ao mesmo tempo. O teto vem do
 * kernel: o `limpar` tira um ponto por efeito, e um comando tem no máximo 32 efeitos.
 */
export const TURTLE_DRAWING_BUDGET = 32
/** As linhas de cada vaga começam em vaga × este número (a linha diz de quem é o traço). */
export const TURTLE_LINES_PER_PLAYER = 100_000

/** Índices de `kind` (ordem de `rules.entities`). */
export const TURTLE_KIND = Object.freeze({ turtle: 0, point: 1, target: 2, finish: 3 })

/** As cores da partida, pela ordem do campo `cor`. */
export const TURTLE_PALETTE = Object.freeze([
  '#ef4444',
  '#f59e0b',
  '#16a34a',
  '#2563eb',
  '#9333ea',
  '#111827',
])

const lit = (value: unknown) => ({ kind: 'literal', value })
const iterated = (iteratorId: string) => ({ kind: 'iterated', iteratorId })
const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
const arg = (argumentId: string) => ({ kind: 'argument', argumentId })
const actor = { kind: 'actor', definitionId: 'tartaruga' }
const playerOf = (iteratorId: string) => ({ kind: 'player', source: 'iterator', iteratorId })
const turtleOf = (iteratorId: string) => ({
  kind: 'player',
  definitionId: 'tartaruga',
  player: playerOf(iteratorId),
})
const field = (target: unknown, fieldId: string) => ({ kind: 'entity-field', target, fieldId })
const bin = (op: string, left: unknown, right: unknown) => ({ kind: 'binary', op, left, right })
const not = (value: unknown) => ({ kind: 'unary', op: 'not', value })
const at = (target: unknown, axis: number) => ({ kind: 'position', target, axis })
const near = (a: unknown, b: unknown) =>
  bin('lte', { kind: 'distance', a, b }, lit(TURTLE_LAYOUT.reach))

const NO_BODY = {
  sensor: true,
  gravityScale: 0,
  friction: 0,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 1,
}

const number = (minimum: number, maximum: number) => ({ kind: 'number', minimum, maximum })

/** As regras da partida, ainda como dados do projeto (antes de compilar). */
export function turtleRules(variant: TurtleRulesVariant): Json {
  const { turtles, targets, finish } = TURTLE_LAYOUT
  const hybrid = variant === 'hybrid'
  const actionPhase = hybrid ? 'action' : 'play'
  const competitive = hybrid || variant === 'competitive-action'
  const turns = hybrid || variant === 'turn-based'
  const instance = (
    entityId: number,
    definitionId: string,
    point: Point,
    ownerSlot: number | null = null,
    fields: { fieldId: string; value: unknown }[] = [],
  ) => ({
    entityId,
    generation: 1,
    definitionId,
    ownerSlot,
    position: [point[0], point[1], 0],
    rotation: [0, 0, 0, 1],
    fields,
    playerBinding: ownerSlot !== null,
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
        { kind: 'control', target: actor, axes: [arg('x'), arg('y'), lit(0)], jump: lit(false) },
      ],
    },
    {
      // Um ponto do desenho onde a tartaruga está; passado o orçamento, o kernel recusa.
      id: 'marcar',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'spawn',
          definitionId: 'ponto',
          owner: null,
          position: [at(actor, 0), at(actor, 1), lit(0)],
          fields: [
            { fieldId: 'cor', value: field(actor, 'cor') },
            { fieldId: 'linha', value: field(actor, 'linha') },
            { fieldId: 'ordem', value: { kind: 'global', fieldId: 'contador' } },
          ],
          bindPlayer: false,
        },
        {
          kind: 'set-global',
          fieldId: 'contador',
          value: bin('add', { kind: 'global', fieldId: 'contador' }, lit(1)),
        },
      ],
    },
    {
      id: 'nova-linha',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'set-entity',
          target: actor,
          fieldId: 'linha',
          value: bin('add', field(actor, 'linha'), lit(1)),
        },
      ],
    },
    {
      id: 'trocar-cor',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'set-entity',
          target: actor,
          fieldId: 'cor',
          value: bin('modulo', bin('add', field(actor, 'cor'), lit(1)), lit(TURTLE_PALETTE.length)),
        },
        {
          kind: 'set-entity',
          target: actor,
          fieldId: 'linha',
          value: bin('add', field(actor, 'linha'), lit(1)),
        },
      ],
    },
    {
      // Limpa o quadro compartilhado inteiro (a próxima marca recomeça o desenho).
      id: 'limpar',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'marca',
          definitionId: 'ponto',
          maxIterations: TURTLE_DRAWING_BUDGET,
          body: [{ kind: 'despawn', target: iterated('marca') }],
        },
      ],
    },
    {
      // Passar perto de um alvo o marca: objetivo da família e um ponto.
      id: 'visitar',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'jogador',
          maxIterations: 4,
          body: [
            {
              kind: 'if',
              condition: { kind: 'exists', target: turtleOf('jogador') },
              onTrue: [
                {
                  kind: 'for-entities',
                  iteratorId: 'alvo',
                  definitionId: 'alvo',
                  maxIterations: targets.length,
                  body: [
                    {
                      kind: 'if',
                      condition: bin(
                        'and',
                        not(field(iterated('alvo'), 'visitado')),
                        near(turtleOf('jogador'), iterated('alvo')),
                      ),
                      onTrue: [
                        {
                          kind: 'set-entity',
                          target: iterated('alvo'),
                          fieldId: 'visitado',
                          value: lit(true),
                        },
                        { kind: 'objective', objectiveId: 'alvos', value: lit(1) },
                        { kind: 'score', teamId: 'family', value: lit(1) },
                      ],
                      onFalse: [],
                    },
                  ],
                },
              ],
              onFalse: [],
            },
          ],
        },
      ],
    },
    {
      id: 'private-refresh',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: bin('eq', bin('modulo', { kind: 'elapsed-ticks' }, lit(30)), lit(0)),
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'jogador',
          maxIterations: 4,
          body: [
            {
              kind: 'if',
              condition: { kind: 'exists', target: turtleOf('jogador') },
              onTrue: [
                {
                  kind: 'set-entity',
                  target: turtleOf('jogador'),
                  fieldId: 'segredo',
                  value: {
                    kind: 'reveal',
                    value: { kind: 'choose', stream: 'private', choices: [0, 1, 2, 3] },
                  },
                },
              ],
              onFalse: [],
            },
          ],
        },
      ],
    },
  ]
  if (competitive)
    actions.push({
      // A chegada da corrida de desenho: quem chega primeiro dá o resultado.
      id: 'chegada',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [actionPhase],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'corredor',
          maxIterations: 4,
          body: [
            {
              kind: 'if',
              condition: bin(
                'and',
                not({ kind: 'global', fieldId: 'terminou' }),
                bin(
                  'and',
                  { kind: 'exists', target: turtleOf('corredor') },
                  near(turtleOf('corredor'), fixed(finish.id)),
                ),
              ),
              // O resultado sai uma vez só: repetido a cada tick depois do fim, o kernel derruba
              // a sala com RUNTIME_BUDGET_EXCEEDED (achado registrado no relatório da MP-39).
              onTrue: [
                { kind: 'set-global', fieldId: 'terminou', value: lit(true) },
                { kind: 'result', winner: playerOf('corredor') },
              ],
              onFalse: [],
            },
          ],
        },
      ],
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

  const definition = (
    id: string,
    owner: 'world' | 'player',
    controller: string,
    maxInstances: number,
    fields: Json[],
    physics: Json = NO_BODY,
  ) => ({ id, owner, bodyKind: 'none', controller, maxInstances, fields, physics, colliders: [] })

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
      definition(
        'tartaruga',
        'player',
        'drawing',
        4,
        [
          {
            id: 'cor',
            scope: 'public',
            valueType: number(0, TURTLE_PALETTE.length - 1),
            initialValue: 0,
          },
          { id: 'linha', scope: 'public', valueType: number(0, 1_000_000), initialValue: 0 },
          {
            id: 'segredo',
            scope: 'owner',
            valueType: {
              kind: 'choice',
              options: [0, 1, 2, 3].map((id) => ({ id, label: `Pista ${id + 1}` })),
            },
            initialValue: { kind: 'choice', id: 0 },
          },
        ],
        { ...NO_BODY, moveSpeed: 4, maxSpeed: 8 },
      ),
      definition('ponto', 'world', 'none', TURTLE_DRAWING_BUDGET, [
        {
          id: 'cor',
          scope: 'public',
          valueType: number(0, TURTLE_PALETTE.length - 1),
          initialValue: 0,
        },
        { id: 'linha', scope: 'public', valueType: number(0, 1_000_000), initialValue: 0 },
        { id: 'ordem', scope: 'public', valueType: number(0, 1_000_000), initialValue: 0 },
      ]),
      definition('alvo', 'world', 'none', targets.length, [
        { id: 'visitado', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
      ]),
      definition('chegada', 'world', 'none', 1, []),
    ],
    globals: [
      { id: 'contador', scope: 'public', valueType: number(0, 1_000_000), initialValue: 0 },
      { id: 'terminou', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
    ],
    teams: [{ id: 'family', players: [1, 2, 3, 4], initialScore: 0 }],
    objectives: [{ id: 'alvos', target: targets.length, initialProgress: 0 }],
    actions,
    initialState: {
      entities: [
        ...([1, 2, 3, 4] as const).map((slot) =>
          // Cada tartaruga começa com uma cor e com as linhas numeradas a partir de vaga × 100000:
          // a linha diz de quem é o traço (os pontos são do mundo, para qualquer um poder limpar).
          instance(slot, 'tartaruga', turtles[slot], slot, [
            { fieldId: 'cor', value: slot - 1 },
            { fieldId: 'linha', value: slot * TURTLE_LINES_PER_PLAYER },
          ]),
        ),
        ...targets.map((target) => instance(target.id, 'alvo', target.at)),
        instance(finish.id, 'chegada', finish.at),
      ],
      globals: [],
    },
    assets: [],
  }
}

/** O programa individual da criança: uma estrela e um texto, como um projeto Turtle comum. */
export const TURTLE_SOLO_SOURCE = `import turtle

caneta = turtle.Turtle()
caneta.speed(0)
caneta.color("#2563eb")
caneta.penup()
caneta.goto(-60, 40)
caneta.pendown()
for _ in range(5):
    caneta.forward(120)
    caneta.right(144)
caneta.penup()
caneta.goto(0, -120)
caneta.write("Meu desenho", align="center")
turtle.done()
`

/** O `main.py` do projeto: as regras em `sz.rules.*` e, depois, o programa da criança. */
export function turtleProjectSource(variant: TurtleRulesVariant, solo = TURTLE_SOLO_SOURCE) {
  return `${pythonFixtureSource(turtleRules(variant))}\n${solo}`
}

/** Compila a variante pelo compilador real (descritor de teste do Turtle). */
export async function compileTurtleRules(
  variant: TurtleRulesVariant,
  kernelHash: string,
  solo = TURTLE_SOLO_SOURCE,
) {
  const checked = validateRules(turtleRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const result = await compileMultiplayerProject(
    {
      project: pythonDocument(turtleProjectSource(variant, solo), 'python-turtle', 'bridge'),
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: descriptor('python-turtle'),
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return { compiled: result, rules: result.rules, declared: checked.value }
}
