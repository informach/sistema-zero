/**
 * Fixture do Mundo 3D no Multiplayer (MP-38): uma partida na floresta da família, com as regras
 * declaradas em `mp.rules.*` e compiladas pelo compilador real da MP-08 com o descritor `world-3d`.
 * Depois o mapa PUBLICADO (a foto do mundo da criança) entra pelas regras (`withWorld3dMap`): o
 * terreno é um heightfield, a árvore e a pedra são caixas e os limites do jogador são paredes.
 *
 * Metros do mundo, y para cima, origem no centro do terreno:
 * - avatares `platformer` em cápsula (um por vaga), com `vida` (pública, 3), `estado` de
 *   apresentação (parado/tonto, a FSM autoritativa) e um campo privado do dono (`segredo`);
 * - CRISTAIS sensores com coleta concorrente (`coletar`) e o OBJETIVO COMPARTILHADO `cristais`;
 * - DELTAS LIMITADOS da partida: `quebrar` (ferramenta 1) tira uma pedra solta perto (até 6) e
 *   `bandeira` (ferramenta 2) finca uma bandeira onde o avatar está (até 6). Nada disso edita o
 *   mundo publicado: são entidades das regras, e a próxima sala começa sem elas;
 * - CHEGADA da corrida nas fases de ação competitiva: quem encosta primeiro dá o resultado;
 * - acerto instantâneo `acenar` (só na ação competitiva, com o rewind do kernel): o atingido perde
 *   vida e fica tonto; sem vida, o tick `revive` o devolve ao começo (`transform`, efeito
 *   `teleport`);
 * - modo por vez com `passar`.
 *
 * Variantes: as três modalidades e a híbrida (cooperação → vez → ação competitiva).
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import type { World3dCollisionMapExport } from '../../../../world-3d/runtimeContract'
import { compileMultiplayerProject } from '../../../compiler'
import { WORLD_3D_SOLO_SOURCE } from './project'

export type World3dRulesVariant = 'cooperative' | 'turn-based' | 'competitive-action' | 'hybrid'

type Json = Record<string, unknown>
type Point = readonly [number, number]

/** Onde fica cada coisa no chão da arena (x, z); a altura sai do terreno publicado. */
export const WORLD_3D_LAYOUT = Object.freeze({
  avatars: {
    1: [-4, 0],
    2: [-2, -2],
    3: [3, 3],
    4: [0, -5],
  } as Readonly<Record<1 | 2 | 3 | 4, Point>>,
  crystals: [
    { id: 20, at: [-5, 2] as Point },
    { id: 21, at: [5, 0] as Point },
    { id: 22, at: [-1, 5] as Point },
  ],
  stones: [
    { id: 30, at: [-2, -5] as Point },
    { id: 31, at: [4, 6] as Point },
  ],
  finish: { id: 40, at: [12, 3] as Point },
  respawn: [0, 0] as Point,
  /** O avatar tem 1,8 m: a cápsula fica 0,9 m acima do chão. */
  avatarHalf: 0.9,
})

/** Índices de `kind` (ordem de `rules.entities`, antes das definições do mapa). */
export const WORLD_KIND = Object.freeze({ avatar: 0, crystal: 1, stone: 2, flag: 3, finish: 4 })
export const AVATAR_STATES = ['parado', 'tonto'] as const
export const WORLD_3D_REACTIONS = ['Acertou um aceno!'] as const

/** Altura do terreno publicado em (x, z), pelas mesmas amostras que o kernel recebe. */
export function groundAt(map: World3dCollisionMapExport, x: number, z: number): number {
  const { terrain } = map
  const fx = ((x + terrain.sizeX / 2) / terrain.sizeX) * (terrain.columns - 1)
  const fz = ((z + terrain.sizeZ / 2) / terrain.sizeZ) * (terrain.rows - 1)
  const c0 = Math.max(0, Math.min(terrain.columns - 2, Math.floor(fx)))
  const r0 = Math.max(0, Math.min(terrain.rows - 2, Math.floor(fz)))
  const u = fx - c0
  const v = fz - r0
  const h = (row: number, column: number) => terrain.heights[row * terrain.columns + column] ?? 0
  const top = h(r0, c0) * (1 - u) + h(r0, c0 + 1) * u
  const bottom = h(r0 + 1, c0) * (1 - u) + h(r0 + 1, c0 + 1) * u
  return top * (1 - v) + bottom * v
}

const lit = (value: unknown) => ({ kind: 'literal', value })
const arg = (argumentId: string) => ({ kind: 'argument', argumentId })
const iterated = (iteratorId: string) => ({ kind: 'iterated', iteratorId })
const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
const actor = { kind: 'actor', definitionId: 'avatar' }
const playerOf = (iteratorId: string) => ({ kind: 'player', source: 'iterator', iteratorId })
const avatarOf = (iteratorId: string) => ({
  kind: 'player',
  definitionId: 'avatar',
  player: playerOf(iteratorId),
})
const field = (target: unknown, fieldId: string) => ({ kind: 'entity-field', target, fieldId })
const bin = (op: string, left: unknown, right: unknown) => ({ kind: 'binary', op, left, right })
const at = (target: unknown, axis: number) => ({ kind: 'position', target, axis })

const body = (sensor: boolean, physics: Partial<Record<string, number>> = {}) => ({
  sensor,
  gravityScale: 0,
  friction: 0.8,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 1,
  jumpSpeed: 1,
  maxSpeed: 20,
  ...physics,
})

const definition = (
  id: string,
  owner: 'world' | 'player',
  bodyKind: string,
  controller: string,
  maxInstances: number,
  physics: Json,
  assetId: string,
  fields: Json[] = [],
) => ({
  id,
  owner,
  bodyKind,
  controller,
  maxInstances,
  fields,
  physics,
  colliders: [{ id: 'corpo', assetId, position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
})

/** As regras da partida, ainda como dados do projeto (antes de compilar e do mapa). */
export function world3dRules(variant: World3dRulesVariant, map: World3dCollisionMapExport): Json {
  const { avatars, crystals, stones, finish, respawn, avatarHalf } = WORLD_3D_LAYOUT
  const on = (point: Point, lift: number) =>
    [
      point[0],
      Math.round((groundAt(map, point[0], point[1]) + lift) * 1000) / 1000,
      point[1],
    ] as const
  const instance = (
    entityId: number,
    definitionId: string,
    position: readonly number[],
    ownerSlot: number | null = null,
    playerBinding = false,
  ) => ({
    entityId,
    generation: 1,
    definitionId,
    ownerSlot,
    position: [...position],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding,
  })
  const hybrid = variant === 'hybrid'
  const actionPhase = hybrid ? 'action' : 'play'
  const competitive = hybrid || variant === 'competitive-action'
  const turns = hybrid || variant === 'turn-based'
  const back = on(respawn, avatarHalf + 0.2)

  const actions: Json[] = [
    {
      id: 'move',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        { id: 'x', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        { id: 'z', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        { id: 'jump', valueType: { kind: 'boolean' } },
      ],
      condition: lit(true),
      effects: [
        { kind: 'control', target: actor, axes: [arg('x'), lit(0), arg('z')], jump: arg('jump') },
      ],
    },
    {
      // Ferramenta 1: tira a pedra solta perto do avatar (o mundo publicado não muda).
      id: 'quebrar',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'pedra',
          definitionId: 'stone',
          maxIterations: 6,
          body: [
            {
              kind: 'if',
              condition: bin('lte', { kind: 'distance', a: actor, b: iterated('pedra') }, lit(2.2)),
              onTrue: [
                { kind: 'despawn', target: iterated('pedra') },
                { kind: 'score', teamId: 'family', value: lit(1) },
              ],
              onFalse: [],
            },
          ],
        },
      ],
    },
    {
      // Ferramenta 2: finca uma bandeira onde o avatar está (até seis; a sétima é recusada).
      id: 'bandeira',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'spawn',
          definitionId: 'flag',
          owner: null,
          position: [
            at(actor, 0),
            bin('subtract', at(actor, 1), lit(avatarHalf - 0.8)),
            at(actor, 2),
          ],
          fields: [],
          bindPlayer: false,
        },
      ],
    },
    {
      id: 'coletar',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        {
          id: 'cristal',
          valueType: { kind: 'entity-ref', definitionId: 'crystal', ownership: 'any' },
        },
      ],
      condition: bin('lte', { kind: 'distance', a: actor, b: arg('cristal') }, lit(1.6)),
      effects: [
        { kind: 'despawn', target: arg('cristal') },
        { kind: 'objective', objectiveId: 'cristais', value: lit(1) },
        { kind: 'score', teamId: 'family', value: lit(1) },
      ],
    },
    {
      // Sem vida: volta ao começo com a vida cheia (o efeito `teleport` sai do kernel).
      id: 'revive',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'caido',
          maxIterations: 4,
          body: [
            {
              kind: 'if',
              condition: bin(
                'and',
                { kind: 'exists', target: avatarOf('caido') },
                bin('lte', field(avatarOf('caido'), 'vida'), lit(0)),
              ),
              onTrue: [
                { kind: 'transform', target: avatarOf('caido'), position: back.map(lit) },
                { kind: 'set-entity', target: avatarOf('caido'), fieldId: 'vida', value: lit(3) },
              ],
              onFalse: [],
            },
          ],
        },
      ],
    },
    {
      id: 'recover',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: bin('eq', bin('modulo', { kind: 'elapsed-ticks' }, lit(15)), lit(0)),
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'jogador',
          maxIterations: 4,
          body: [
            {
              kind: 'if',
              condition: { kind: 'exists', target: avatarOf('jogador') },
              onTrue: [
                {
                  kind: 'set-entity',
                  target: avatarOf('jogador'),
                  fieldId: 'estado',
                  value: lit({ kind: 'choice', id: 0 }),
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
              condition: { kind: 'exists', target: avatarOf('jogador') },
              onTrue: [
                {
                  kind: 'set-entity',
                  target: avatarOf('jogador'),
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
  if (competitive) {
    actions.push(
      {
        id: 'acenar',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [actionPhase],
        arguments: [],
        condition: lit(true),
        effects: [
          {
            kind: 'hitscan',
            actorDefinitionId: 'avatar',
            targetDefinitionId: 'avatar',
            iteratorId: 'atingido',
            direction: [lit(1), lit(0), lit(0)],
            maxDistance: 10,
            cooldownTicks: 15,
            onHit: [
              { kind: 'score', teamId: 'family', value: lit(1) },
              {
                kind: 'set-entity',
                target: iterated('atingido'),
                fieldId: 'vida',
                value: bin('subtract', field(iterated('atingido'), 'vida'), lit(1)),
              },
              {
                kind: 'set-entity',
                target: iterated('atingido'),
                fieldId: 'estado',
                value: lit({ kind: 'choice', id: 1 }),
              },
              { kind: 'reaction', choiceId: 0 },
            ],
          },
        ],
      },
      {
        // A chegada da corrida: quem encosta primeiro dá o resultado da partida.
        id: 'chegada',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [actionPhase],
        arguments: [],
        condition: { kind: 'unary', op: 'not', value: { kind: 'round-finished' } },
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
                  // Conferir de novo dentro da repetição: dois jogadores podem chegar juntos.
                  { kind: 'unary', op: 'not', value: { kind: 'round-finished' } },
                  bin(
                    'and',
                    { kind: 'exists', target: avatarOf('corredor') },
                    { kind: 'touching', a: avatarOf('corredor'), b: fixed(finish.id) },
                  ),
                ),
                onTrue: [{ kind: 'result', winner: playerOf('corredor') }],
                onFalse: [],
              },
            ],
          },
        ],
      },
    )
  }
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
    dimension: '3d',
    mode: hybrid ? 'competitive-action' : variant,
    enabledModes: hybrid ? ['cooperative', 'turn-based', 'competitive-action'] : [variant],
    phases,
    initialPhaseId: hybrid ? 'coop' : 'play',
    entities: [
      definition(
        'avatar',
        'player',
        'dynamic',
        'platformer',
        4,
        body(false, { gravityScale: 1, friction: 0, moveSpeed: 4, jumpSpeed: 6 }),
        'avatar-shape',
        [
          {
            id: 'vida',
            scope: 'public',
            valueType: { kind: 'number', minimum: 0, maximum: 3 },
            initialValue: 3,
          },
          {
            id: 'estado',
            scope: 'public',
            valueType: {
              kind: 'choice',
              options: AVATAR_STATES.map((label, id) => ({ id, label })),
            },
            initialValue: { kind: 'choice', id: 0 },
          },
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
      ),
      definition('crystal', 'world', 'static', 'none', 3, body(true), 'crystal-shape'),
      definition('stone', 'world', 'static', 'none', 6, body(false), 'stone-shape'),
      definition('flag', 'world', 'static', 'none', 6, body(true), 'flag-shape'),
      definition('finish', 'world', 'static', 'none', 1, body(true), 'finish-shape'),
    ],
    globals: [],
    teams: [{ id: 'family', players: [1, 2, 3, 4], initialScore: 0 }],
    objectives: [{ id: 'cristais', target: 3, initialProgress: 0 }],
    actions,
    initialState: {
      entities: [
        ...([1, 2, 3, 4] as const).map((slot) =>
          instance(slot, 'avatar', on(avatars[slot], avatarHalf + 0.05), slot, true),
        ),
        ...crystals.map((crystal) => instance(crystal.id, 'crystal', on(crystal.at, 0.6))),
        ...stones.map((stone) => instance(stone.id, 'stone', on(stone.at, 0.5))),
        instance(finish.id, 'finish', on(finish.at, 1.5)),
      ],
      globals: [],
    },
    assets: [
      { kind: 'capsule', id: 'avatar-shape', halfHeight: 0.55, radius: 0.35 },
      { kind: 'sphere', id: 'crystal-shape', radius: 0.4 },
      { kind: 'box', id: 'stone-shape', halfExtents: [0.6, 0.5, 0.6] },
      { kind: 'box', id: 'flag-shape', halfExtents: [0.1, 0.8, 0.1] },
      { kind: 'box', id: 'finish-shape', halfExtents: [1, 1.5, 1] },
    ],
  }
}

/** O `script.js` do projeto: regras declaradas e o mundo da criança. */
export function world3dProjectScript(
  variant: World3dRulesVariant,
  map: World3dCollisionMapExport,
  soloSource = WORLD_3D_SOLO_SOURCE,
): string {
  const checked = validateRules(world3dRules(variant, map))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
    ),
    soloSource,
  ].join('\n')
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/**
 * Compila a variante pelo compilador real (descritor de teste do Mundo 3D) e junta o mapa
 * publicado. Devolve as regras da partida (com o mapa), o mapa e a compilação sem o mapa.
 */
export async function compileWorld3dRules(
  variant: World3dRulesVariant,
  kernelHash: string,
  map: World3dCollisionMapExport,
  soloSource = WORLD_3D_SOLO_SOURCE,
) {
  const result = await compileMultiplayerProject(
    {
      project: {
        formatVersion: 3,
        id: `multiplayer-world3d-${variant}`,
        name: 'Floresta da família',
        createdAt: 1,
        updatedAt: 2,
        assets: [],
        ir: null,
        blocksState: null,
        installedExtensions: [
          { id: 'world-3d', version: '4.4.0', installedAt: 1 },
          { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
        ],
        programmingLanguage: 'javascript',
        kind: 'classic',
        mode: 'bridge',
        runtime: {
          profileId: 'javascript-web',
          releaseId: 'adapter-world3d-1',
          manifestSha256: 'a'.repeat(64),
        },
        files: {
          'index.html': '',
          'style.css': '',
          'script.js': world3dProjectScript(variant, map, soloSource),
        },
      },
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: {
        engineId: 'world-3d',
        language: 'javascript',
        engineVersion: '4.4.0',
        adapterVersion: '1.0.0',
        engineHash: 'd'.repeat(64),
        protocolVersion: 1,
      },
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser: JS_ONLY_PARSER, captureWorld3dCollisionMap: async () => map },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  if (!result.world3dMap) throw new Error('O compilador não devolveu o mapa publicado.')
  return {
    compiled: result,
    rules: result.rules,
    map: result.world3dMap,
  }
}
