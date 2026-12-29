/**
 * As regras dos projetos de referência do Multiplayer (MP-51), como DADOS do projeto: o mesmo
 * formato que a criança declara com `mp.rules.*` (JavaScript) ou `sz.rules.*` (Python) e que o
 * compilador real da MP-08 lê. Quem interpreta tudo é o kernel; nada aqui roda na partida.
 *
 * Quatro arquétipos, um por modalidade, mais o híbrido:
 * - cooperação com objetivo único: encostar nos itens (ou marcar pontos, no Turtle) até a meta;
 * - turnos com vez e regra válida: somar 1, 2 ou 3 na sua vez, sem passar do alvo; quem chega
 *   exatamente no alvo vence, e a vez passa para o próximo jogador que está na sala;
 * - ação com resultado autoritativo: pega-bandeira (botão perto da bandeira), corrida até a
 *   chegada ou coleta competitiva (quem junta primeiro);
 * - híbrido: baús abertos por referência (cooperação), equipe escolhida na vez (turnos) e
 *   estrelas disputadas por equipe (ação), na mesma sala, com transições confirmadas.
 *
 * Coordenadas: o plano do jogo usa (x, y) da tabela; em 3D, y vira z (o chão é x/z, y para cima).
 */
import { MULTIPLAYER_COMPILER_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'

export type Json = Record<string, unknown>
export type PlanePoint = readonly [number, number]

export type ReferenceMode = 'cooperative' | 'turn-based' | 'competitive-action' | 'hybrid'

/** O espaço de um motor: dimensão, escala da tabela e o controle do personagem. */
export interface ExampleSpace {
  readonly dimension: '2d' | '3d'
  /** Multiplica as posições da tabela (motores com mais unidades por tela). */
  readonly spread: number
  /** O personagem: corpo físico com controle de cima (`top-down`) ou caneta do Turtle. */
  readonly hero: 'top-down' | 'drawing'
  /** Altura dos objetos no 3D. */
  readonly height: number
}

/** As vagas da sala: onde cada personagem começa. */
export const HERO_START: Readonly<Record<1 | 2 | 3 | 4, PlanePoint>> = Object.freeze({
  1: [-4, -3] as const,
  2: [4, -3] as const,
  3: [-4, 3] as const,
  4: [4, 3] as const,
})

/** Distância para encostar num item ou na chegada (unidades da tabela). */
export const REACH = 1
/** Velocidade do personagem (unidades da tabela por segundo). */
export const HERO_SPEED = 5
/** Tempo de cada vez nos turnos: 20 segundos a 30 ticks por segundo. */
export const TURN_TICKS = 600

export const HERO = 'heroi'
export const TEAM = 'turma'
export const OBJECTIVE = 'meta'
export const FINISHED = 'terminou'

// ------------------------------------------------------------------ expressões

export const lit = (value: unknown) => ({ kind: 'literal', value })
export const bin = (op: string, left: unknown, right: unknown) => ({
  kind: 'binary',
  op,
  left,
  right,
})
export const not = (value: unknown) => ({ kind: 'unary', op: 'not', value })
export const shared = (fieldId: string) => ({ kind: 'global', fieldId })
export const arg = (argumentId: string) => ({ kind: 'argument', argumentId })
export const iterated = (iteratorId: string) => ({ kind: 'iterated', iteratorId })
export const field = (target: unknown, fieldId: string) => ({
  kind: 'entity-field',
  target,
  fieldId,
})
export const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
/** Quem pediu a ação (o "meu jogador" dentro de uma regra). */
export const myPlayer = { kind: 'player', source: 'actor', iteratorId: null }
export const currentPlayer = { kind: 'player', source: 'current-turn', iteratorId: null }
export const playerOf = (iteratorId: string) => ({ kind: 'player', source: 'iterator', iteratorId })
export const actorHero = { kind: 'actor', definitionId: HERO }
export const heroOf = (iteratorId: string) => ({
  kind: 'player',
  definitionId: HERO,
  player: playerOf(iteratorId),
})
const near = (a: unknown, b: unknown, reach: number) =>
  bin('lte', { kind: 'distance', a, b }, lit(reach))
const and = (...values: unknown[]) => values.reduce((left, right) => bin('and', left, right))
const setShared = (fieldId: string, value: unknown) => ({ kind: 'set-global', fieldId, value })
const winner = (player: unknown) => ({ kind: 'result', winner: player })

// ------------------------------------------------------------------ definições

const number = (minimum: number, maximum: number) => ({ kind: 'number', minimum, maximum })
const BOOLEAN = { kind: 'boolean' }

function physics(space: ExampleSpace, sensor: boolean, speed = 0) {
  return {
    sensor,
    gravityScale: 0,
    friction: 0,
    restitution: 0,
    linearDamping: 0,
    angularDamping: 0,
    moveSpeed: speed * space.spread,
    jumpSpeed: 0,
    maxSpeed: Math.max(1, 2 * speed * space.spread),
  }
}

const collider = (assetId: string) => [
  { id: 'corpo', assetId, position: [0, 0, 0], rotation: [0, 0, 0, 1] },
]

/** As formas de colisão: o personagem e os objetos do mundo são bolinhas. */
function assets(space: ExampleSpace) {
  if (space.hero === 'drawing') return []
  return [
    { kind: 'sphere', id: 'personagem', radius: 0.4 * space.spread },
    { kind: 'sphere', id: 'objeto', radius: 0.3 * space.spread },
  ]
}

function heroDefinition(space: ExampleSpace, fields: Json[] = []) {
  if (space.hero === 'drawing')
    return {
      id: HERO,
      owner: 'player',
      bodyKind: 'none',
      controller: 'drawing',
      maxInstances: 4,
      fields,
      physics: physics(space, true, HERO_SPEED),
      colliders: [],
    }
  return {
    id: HERO,
    owner: 'player',
    bodyKind: 'dynamic',
    controller: 'top-down',
    maxInstances: 4,
    fields,
    physics: physics(space, false, HERO_SPEED),
    colliders: collider('personagem'),
  }
}

function worldDefinition(space: ExampleSpace, id: string, maxInstances: number, fields: Json[]) {
  if (space.hero === 'drawing')
    return {
      id,
      owner: 'world',
      bodyKind: 'none',
      controller: 'none',
      maxInstances,
      fields,
      physics: physics(space, true),
      colliders: [],
    }
  return {
    id,
    owner: 'world',
    bodyKind: 'static',
    controller: 'none',
    maxInstances,
    fields,
    physics: physics(space, true),
    colliders: collider('objeto'),
  }
}

/** A posição do kernel de um ponto da tabela. */
export function kernelPoint(space: ExampleSpace, point: PlanePoint): [number, number, number] {
  const [x, y] = point
  return space.dimension === '2d'
    ? [x * space.spread, y * space.spread, 0]
    : [x * space.spread, space.height, y * space.spread]
}

function instance(
  space: ExampleSpace,
  entityId: number,
  definitionId: string,
  point: PlanePoint,
  ownerSlot: number | null = null,
) {
  return {
    entityId,
    generation: 1,
    definitionId,
    ownerSlot,
    position: kernelPoint(space, point),
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: ownerSlot !== null,
  }
}

const heroes = (space: ExampleSpace) =>
  ([1, 2, 3, 4] as const).map((slot) => instance(space, slot, HERO, HERO_START[slot], slot))

/** O andar: as setas (ou o toque) movem o próprio personagem; o kernel confere a física. */
function moveAction(space: ExampleSpace) {
  const second = space.dimension === '2d' ? 'y' : 'z'
  return {
    id: 'andar',
    trigger: 'input',
    allowedRoles: ['player'],
    phaseIds: [],
    arguments: [
      { id: 'x', valueType: number(-1, 1) },
      { id: second, valueType: number(-1, 1) },
    ],
    condition: lit(true),
    effects: [
      {
        kind: 'control',
        target: actorHero,
        axes:
          space.dimension === '2d' ? [arg('x'), arg('y'), lit(0)] : [arg('x'), lit(0), arg('z')],
        jump: lit(false),
      },
    ],
  }
}

/** Passa a vez para o próximo jogador da sala (dá a volta no último). */
export function nextTurnEffects(): Json[] {
  const found = shared('achou')
  const passed = shared('passou')
  return [
    setShared('achou', lit(false)),
    setShared('passou', lit(false)),
    {
      kind: 'for-players',
      iteratorId: 'proximo',
      maxIterations: 4,
      body: [
        {
          kind: 'if',
          condition: and(passed, not(found)),
          onTrue: [{ kind: 'turn', player: playerOf('proximo') }, setShared('achou', lit(true))],
          onFalse: [],
        },
        {
          kind: 'if',
          condition: bin('eq', playerOf('proximo'), currentPlayer),
          onTrue: [setShared('passou', lit(true))],
          onFalse: [],
        },
      ],
    },
    {
      kind: 'for-players',
      iteratorId: 'primeiro',
      maxIterations: 4,
      body: [
        {
          kind: 'if',
          condition: not(found),
          onTrue: [{ kind: 'turn', player: playerOf('primeiro') }, setShared('achou', lit(true))],
          onFalse: [],
        },
      ],
    },
  ]
}

const turnGlobals = [
  { id: 'achou', scope: 'public', valueType: BOOLEAN, initialValue: false },
  { id: 'passou', scope: 'public', valueType: BOOLEAN, initialValue: false },
]

function phase(
  id: string,
  mode: Exclude<ReferenceMode, 'hybrid'>,
  next: string | null,
  transition: unknown,
) {
  return {
    id,
    mode,
    turnDurationTicks: mode === 'turn-based' ? TURN_TICKS : null,
    joinPolicy: 'safe-checkpoint',
    nextPhaseId: next,
    transition,
  }
}

/** As regras inteiras, já no formato que o compilador devolve (antes de separar as ações). */
export interface ReferenceRules {
  readonly configuration: Json
  readonly globals: readonly Json[]
  readonly objectives: readonly Json[]
  readonly actions: readonly Json[]
}

function base(
  space: ExampleSpace,
  mode: Exclude<ReferenceMode, 'hybrid'>,
  extra: {
    entities: Json[]
    instances: Json[]
    teams?: Json[]
    heroFields?: Json[]
  },
): Json {
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: MULTIPLAYER_COMPILER_VERSION,
    dimension: space.dimension,
    mode,
    enabledModes: [mode],
    phases: [phase('partida', mode, null, lit(false))],
    initialPhaseId: 'partida',
    entities: [heroDefinition(space, extra.heroFields), ...extra.entities],
    teams: extra.teams ?? [{ id: TEAM, players: [1, 2, 3, 4], initialScore: 0 }],
    initialState: { entities: [...heroes(space), ...extra.instances], globals: [] },
    assets: assets(space),
  }
}

const finishedGlobal = { id: FINISHED, scope: 'public', valueType: BOOLEAN, initialValue: false }

// ------------------------------------------------------------------ cooperação

export interface CooperativeTheme {
  /** O item que a turma junta (id da definição, sem acento). */
  readonly item: string
  /** Onde os itens ficam (o primeiro id é 20). */
  readonly items: readonly PlanePoint[]
}

/** Encostar nos itens até a meta: o servidor conta cada item uma vez só. */
export function cooperativeRules(space: ExampleSpace, theme: CooperativeTheme): ReferenceRules {
  const total = theme.items.length
  const configuration = base(space, 'cooperative', {
    entities: [
      worldDefinition(space, theme.item, total, [
        { id: 'pego', scope: 'public', valueType: BOOLEAN, initialValue: false },
      ]),
    ],
    instances: theme.items.map((point, index) => instance(space, 20 + index, theme.item, point)),
  })
  return {
    configuration,
    globals: [finishedGlobal],
    objectives: [{ id: OBJECTIVE, target: total, initialProgress: 0 }],
    actions: [
      moveAction(space),
      {
        id: 'encostar',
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
                kind: 'for-entities',
                iteratorId: 'item',
                definitionId: theme.item,
                maxIterations: total,
                body: [
                  {
                    kind: 'if',
                    condition: and(
                      not(field(iterated('item'), 'pego')),
                      near(heroOf('jogador'), iterated('item'), REACH * space.spread),
                    ),
                    onTrue: [
                      {
                        kind: 'set-entity',
                        target: iterated('item'),
                        fieldId: 'pego',
                        value: lit(true),
                      },
                      { kind: 'despawn', target: iterated('item') },
                      { kind: 'objective', objectiveId: OBJECTIVE, value: lit(1) },
                      { kind: 'score', teamId: TEAM, value: lit(1) },
                    ],
                    onFalse: [],
                  },
                ],
              },
            ],
          },
        ],
      },
      completion(),
    ],
  }
}

/** A meta completa encerra a rodada para todos, sem vencedor: a turma venceu junta. */
function completion() {
  return {
    id: 'meta-completa',
    trigger: 'tick',
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    condition: and({ kind: 'objective-completed', objectiveId: OBJECTIVE }, not(shared(FINISHED))),
    effects: [setShared(FINISHED, lit(true)), winner(null)],
  }
}

export interface DrawingTheme {
  /** Quantos pontos a turma precisa marcar (também o teto de pontos da partida). */
  readonly marks: number
}

/** Turtle: cada tartaruga marca pontos onde está; a figura da turma fica pronta na meta. */
export function drawingCooperativeRules(space: ExampleSpace, theme: DrawingTheme): ReferenceRules {
  const configuration = base(space, 'cooperative', {
    entities: [
      worldDefinition(space, 'ponto', theme.marks, [
        { id: 'cor', scope: 'public', valueType: number(1, 4), initialValue: 1 },
      ]),
    ],
    instances: [],
  })
  return {
    configuration,
    globals: [finishedGlobal],
    objectives: [{ id: OBJECTIVE, target: theme.marks, initialProgress: 0 }],
    actions: [
      moveAction(space),
      {
        // O ponto nasce onde a tartaruga está; passado o teto, o kernel recusa o pedido.
        id: 'marcar',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [],
        condition: not(shared(FINISHED)),
        effects: [
          {
            kind: 'spawn',
            definitionId: 'ponto',
            owner: null,
            position: [
              { kind: 'position', target: actorHero, axis: 0 },
              { kind: 'position', target: actorHero, axis: 1 },
              lit(0),
            ],
            fields: [{ fieldId: 'cor', value: lit(1) }],
            bindPlayer: false,
          },
          { kind: 'objective', objectiveId: OBJECTIVE, value: lit(1) },
          { kind: 'score', teamId: TEAM, value: lit(1) },
        ],
      },
      completion(),
    ],
  }
}

// ------------------------------------------------------------------ turnos

export interface TurnTheme {
  /** Onde a contagem termina: quem chega exatamente nele vence. */
  readonly target: number
  /** O maior passo de uma vez (2 ou 3). */
  readonly maxStep: 2 | 3
}

/** Na sua vez, some de 1 até o passo máximo, sem passar do alvo. A vez passa sozinha. */
export function turnRules(space: ExampleSpace, theme: TurnTheme): ReferenceRules {
  const configuration = base(space, 'turn-based', { entities: [], instances: [] })
  return {
    configuration,
    globals: [
      { id: 'total', scope: 'public', valueType: number(0, theme.target), initialValue: 0 },
      finishedGlobal,
      ...turnGlobals,
    ],
    objectives: [],
    actions: [
      moveAction(space),
      {
        id: 'somar',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [{ id: 'quantos', valueType: number(1, theme.maxStep) }],
        // A regra da jogada: um número inteiro que não passa do alvo.
        condition: and(
          not(shared(FINISHED)),
          bin('eq', bin('modulo', arg('quantos'), lit(1)), lit(0)),
          bin('lte', bin('add', shared('total'), arg('quantos')), lit(theme.target)),
        ),
        effects: [
          {
            kind: 'if',
            condition: bin('eq', bin('add', shared('total'), arg('quantos')), lit(theme.target)),
            onTrue: [
              setShared('total', lit(theme.target)),
              setShared(FINISHED, lit(true)),
              winner(myPlayer),
            ],
            onFalse: [
              setShared('total', bin('add', shared('total'), arg('quantos'))),
              ...nextTurnEffects(),
            ],
          },
        ],
      },
    ],
  }
}

// ------------------------------------------------------------------ ação

export type ActionTheme =
  | {
      readonly kind: 'flag'
      /** Onde fica a bandeira (id 30). */
      readonly flag: PlanePoint
      readonly item: string
    }
  | { readonly kind: 'race'; readonly finish: PlanePoint; readonly item: string }
  | {
      readonly kind: 'collect'
      readonly item: string
      readonly items: readonly PlanePoint[]
      /** Quantos itens dão a vitória. */
      readonly toWin: number
    }

export function actionRules(space: ExampleSpace, theme: ActionTheme): ReferenceRules {
  if (theme.kind === 'collect') return collectRules(space, theme)
  const configuration = base(space, 'competitive-action', {
    entities: [worldDefinition(space, theme.item, 1, [])],
    instances: [instance(space, 30, theme.item, theme.kind === 'flag' ? theme.flag : theme.finish)],
  })
  const reach = REACH * space.spread
  const result =
    theme.kind === 'flag'
      ? {
          // O botão perto da bandeira: o primeiro pedido confirmado vence, os outros são recusados.
          id: 'pegar-bandeira',
          trigger: 'input',
          allowedRoles: ['player'],
          phaseIds: [],
          arguments: [],
          condition: and(not(shared(FINISHED)), near(actorHero, fixed(30), reach * 1.5)),
          effects: [setShared(FINISHED, lit(true)), winner(myPlayer)],
        }
      : {
          // Quem chega primeiro: o servidor confere a chegada a cada tick, uma vez só.
          id: 'chegada',
          trigger: 'tick',
          allowedRoles: [],
          phaseIds: [],
          arguments: [],
          condition: not(shared(FINISHED)),
          effects: [
            {
              kind: 'for-players',
              iteratorId: 'corredor',
              maxIterations: 4,
              body: [
                {
                  kind: 'if',
                  condition: and(not(shared(FINISHED)), near(heroOf('corredor'), fixed(30), reach)),
                  onTrue: [setShared(FINISHED, lit(true)), winner(playerOf('corredor'))],
                  onFalse: [],
                },
              ],
            },
          ],
        }
  return {
    configuration,
    globals: [finishedGlobal],
    objectives: [],
    actions: [moveAction(space), result],
  }
}

function collectRules(
  space: ExampleSpace,
  theme: Extract<ActionTheme, { kind: 'collect' }>,
): ReferenceRules {
  const total = theme.items.length
  const points = field(heroOf('jogador'), 'pontos')
  const configuration = base(space, 'competitive-action', {
    entities: [
      worldDefinition(space, theme.item, total, [
        { id: 'pego', scope: 'public', valueType: BOOLEAN, initialValue: false },
      ]),
    ],
    instances: theme.items.map((point, index) => instance(space, 20 + index, theme.item, point)),
    heroFields: [{ id: 'pontos', scope: 'public', valueType: number(0, total), initialValue: 0 }],
  })
  return {
    configuration,
    globals: [finishedGlobal],
    objectives: [],
    actions: [
      moveAction(space),
      {
        id: 'disputar',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [],
        arguments: [],
        condition: not(shared(FINISHED)),
        effects: [
          {
            kind: 'for-players',
            iteratorId: 'jogador',
            maxIterations: 4,
            body: [
              {
                kind: 'for-entities',
                iteratorId: 'item',
                definitionId: theme.item,
                maxIterations: total,
                body: [
                  {
                    kind: 'if',
                    condition: and(
                      not(shared(FINISHED)),
                      not(field(iterated('item'), 'pego')),
                      near(heroOf('jogador'), iterated('item'), REACH * space.spread),
                    ),
                    onTrue: [
                      {
                        kind: 'set-entity',
                        target: iterated('item'),
                        fieldId: 'pego',
                        value: lit(true),
                      },
                      { kind: 'despawn', target: iterated('item') },
                      {
                        kind: 'set-entity',
                        target: heroOf('jogador'),
                        fieldId: 'pontos',
                        value: bin('add', points, lit(1)),
                      },
                      {
                        kind: 'if',
                        condition: bin('lte', lit(theme.toWin), points),
                        onTrue: [setShared(FINISHED, lit(true)), winner(playerOf('jogador'))],
                        onFalse: [],
                      },
                    ],
                    onFalse: [],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  }
}

// ------------------------------------------------------------------ híbrido

export interface HybridTheme {
  /** Os baús da cooperação (ids 20 em diante), abertos por referência. */
  readonly chests: readonly PlanePoint[]
  /** As estrelas da disputa (ids 40 em diante). */
  readonly stars: readonly PlanePoint[]
  /** Quantas estrelas dão a vitória a uma equipe. */
  readonly toWin: number
  readonly teams: readonly [{ id: string; label: string }, { id: string; label: string }]
}

/**
 * Cooperação → turnos → ação na mesma sala:
 * 1. `juntos`: a turma abre os baús (cada pedido leva a referência do baú e confere a distância);
 *    a fase muda quando o objetivo completa;
 * 2. `vez`: cada um, na sua vez, escolhe a equipe (um valor de escolha); a fase muda quando todos
 *    escolheram;
 * 3. `disputa`: as equipes disputam as estrelas; a que junta primeiro vence a rodada.
 */
export function hybridRules(space: ExampleSpace, theme: HybridTheme): ReferenceRules {
  const [first, second] = theme.teams
  const reach = REACH * space.spread
  const stars = theme.stars.length
  const scoreFor = (teamId: string) => [
    { kind: 'score', teamId, value: lit(1) },
    {
      kind: 'if',
      condition: and(
        not(shared(FINISHED)),
        bin('lte', lit(theme.toWin), { kind: 'team-score', teamId }),
      ),
      onTrue: [setShared(FINISHED, lit(true)), winner(playerOf('jogador'))],
      onFalse: [],
    },
  ]
  const configuration = {
    ...base(space, 'competitive-action', {
      entities: [
        worldDefinition(space, 'bau', theme.chests.length, [
          { id: 'aberto', scope: 'public', valueType: BOOLEAN, initialValue: false },
        ]),
        worldDefinition(space, 'estrela', stars, [
          { id: 'pega', scope: 'public', valueType: BOOLEAN, initialValue: false },
        ]),
      ],
      instances: [
        ...theme.chests.map((point, index) => instance(space, 20 + index, 'bau', point)),
        ...theme.stars.map((point, index) => instance(space, 40 + index, 'estrela', point)),
      ],
      // Cada um começa numa equipe e pode trocar na sua vez.
      teams: [
        { id: first.id, players: [1, 3], initialScore: 0 },
        { id: second.id, players: [2, 4], initialScore: 0 },
      ],
      heroFields: [{ id: 'escolheu', scope: 'public', valueType: BOOLEAN, initialValue: false }],
    }),
    enabledModes: ['cooperative', 'turn-based', 'competitive-action'],
    phases: [
      phase('juntos', 'cooperative', 'vez', {
        kind: 'objective-completed',
        objectiveId: OBJECTIVE,
      }),
      phase(
        'vez',
        'turn-based',
        'disputa',
        bin('eq', shared('escolhas'), { kind: 'player-count' }),
      ),
      phase('disputa', 'competitive-action', null, lit(false)),
    ],
    initialPhaseId: 'juntos',
  }
  return {
    configuration,
    globals: [
      { id: 'escolhas', scope: 'public', valueType: number(0, 4), initialValue: 0 },
      finishedGlobal,
      ...turnGlobals,
    ],
    objectives: [{ id: OBJECTIVE, target: theme.chests.length, initialProgress: 0 }],
    actions: [
      moveAction(space),
      {
        id: 'abrir-bau',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: ['juntos'],
        arguments: [
          { id: 'bau', valueType: { kind: 'entity-ref', definitionId: 'bau', ownership: 'any' } },
        ],
        condition: and(not(field(arg('bau'), 'aberto')), near(actorHero, arg('bau'), reach * 1.5)),
        effects: [
          { kind: 'set-entity', target: arg('bau'), fieldId: 'aberto', value: lit(true) },
          { kind: 'objective', objectiveId: OBJECTIVE, value: lit(1) },
        ],
      },
      {
        id: 'escolher-equipe',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: ['vez'],
        arguments: [
          {
            id: 'equipe',
            valueType: {
              kind: 'choice',
              options: [
                { id: 0, label: first.label },
                { id: 1, label: second.label },
              ],
            },
          },
        ],
        condition: not(field(actorHero, 'escolheu')),
        effects: [
          {
            kind: 'if',
            condition: bin('eq', arg('equipe'), lit({ kind: 'choice', id: 0 })),
            onTrue: [{ kind: 'set-team', teamId: first.id, player: myPlayer }],
            onFalse: [{ kind: 'set-team', teamId: second.id, player: myPlayer }],
          },
          { kind: 'set-entity', target: actorHero, fieldId: 'escolheu', value: lit(true) },
          setShared('escolhas', bin('add', shared('escolhas'), lit(1))),
          ...nextTurnEffects(),
        ],
      },
      {
        id: 'disputar',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: ['disputa'],
        arguments: [],
        condition: not(shared(FINISHED)),
        effects: [
          {
            kind: 'for-players',
            iteratorId: 'jogador',
            maxIterations: 4,
            body: [
              {
                kind: 'for-entities',
                iteratorId: 'item',
                definitionId: 'estrela',
                maxIterations: stars,
                body: [
                  {
                    kind: 'if',
                    condition: and(
                      not(field(iterated('item'), 'pega')),
                      near(heroOf('jogador'), iterated('item'), reach),
                    ),
                    onTrue: [
                      {
                        kind: 'set-entity',
                        target: iterated('item'),
                        fieldId: 'pega',
                        value: lit(true),
                      },
                      { kind: 'despawn', target: iterated('item') },
                      {
                        kind: 'if',
                        condition: {
                          kind: 'in-team',
                          teamId: first.id,
                          player: playerOf('jogador'),
                        },
                        onTrue: scoreFor(first.id),
                        onFalse: scoreFor(second.id),
                      },
                    ],
                    onFalse: [],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  }
}

/** As regras completas (como o compilador as monta): a configuração mais as declarações. */
export function assembleRules(rules: ReferenceRules): Json {
  return {
    ...rules.configuration,
    globals: [...rules.globals],
    objectives: [...rules.objectives],
    actions: [...rules.actions],
  }
}

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4
