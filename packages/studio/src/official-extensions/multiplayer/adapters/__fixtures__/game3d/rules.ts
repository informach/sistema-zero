/**
 * Fixture do Jogo 3D no Multiplayer (MP-36): um parque 3D com as regras declaradas em
 * `mp.rules.*`, compiladas pelo compilador real da MP-08 com o descritor `game-3d`.
 *
 * Mundo em blocos (1 unidade = 1 bloco do motor), y para cima, chão no y = 0:
 * - heróis `platformer` em cápsula (um por vaga) com `move(x, z, pulo)`;
 * - plataforma `kinematic` `free-3d` indo e voltando no eixo x (o herói 4 nasce em cima dela);
 * - rampa `static` convexa, girada 30° no eixo y, e uma bola `dynamic` sem controlador que rola
 *   por ela: é a física do kernel que gira a bola (quaternion de verdade);
 * - moedas sensor com `collect(moeda)`, que some a moeda (`despawn`); a 20 fica entre os heróis 1
 *   e 2 (coleta concorrente) e `restock` devolve uma moeda nova (outra geração);
 * - espinhos sensor: quem encosta volta ao ponto de partida (`transform`, efeito `teleport`);
 * - um campo privado do dono (`token`), revelado a cada 30 ticks;
 * - chão e duas paredes.
 *
 * Só dados do projeto: quem interpreta tudo é o kernel. O tamanho que cada réplica mostra sai
 * destes colliders (`game3dReplicaShapes`), nunca do modelo GLB.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import { type CompileResult, compileMultiplayerProject } from '../../../compiler'
import { GAME_3D_SOLO_SCRIPT } from './project'

export type Game3dRulesVariant = 'cooperative' | 'turn-based' | 'competitive-action'

type Json = Record<string, unknown>
type Point = readonly [number, number, number]

const yaw = (degrees: number) => {
  const half = (degrees * Math.PI) / 360
  return [0, Math.sin(half), 0, Math.cos(half)] as const
}

export const GAME_3D_LAYOUT = Object.freeze({
  heroes: {
    1: [-3, 1, 0],
    2: [-1.5, 1, 0],
    3: [3, 1, 3],
    4: [0, 2.6, 6],
  } as Readonly<Record<1 | 2 | 3 | 4, Point>>,
  platform: { id: 50, start: [0, 1.5, 6] as Point, range: 3 },
  coins: [
    { id: 20, at: [-2.25, 0.75, 0] as Point },
    { id: 21, at: [5, 0.75, -3] as Point },
    { id: 22, at: [-6, 0.75, 3] as Point },
  ],
  restock: [5, 0.75, 3] as Point,
  hazard: { id: 60, at: [6, 0.5, 0] as Point },
  respawn: [-8, 1, 0] as Point,
  ramp: { id: 71, at: [-7, 0, -6] as Point, rotation: yaw(30) },
  ball: { id: 70, at: [-5.7, 2.6, -6.75] as Point },
  walls: { left: -12.5, right: 12.5 },
})

const lit = (value: unknown) => ({ kind: 'literal', value })
const arg = (argumentId: string) => ({ kind: 'argument', argumentId })
const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
const actor = { kind: 'actor', definitionId: 'hero' }
const iterated = { kind: 'player', source: 'iterator', iteratorId: 'jogador' }
const heroOf = { kind: 'player', definitionId: 'hero', player: iterated }

const body = (
  sensor: boolean,
  physics: Partial<Record<string, number>> = {},
): Record<string, number | boolean> => ({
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

const collider = (assetId: string) => [
  { id: 'corpo', assetId, position: [0, 0, 0], rotation: [0, 0, 0, 1] },
]

const instance = (
  entityId: number,
  definitionId: string,
  position: Point,
  ownerSlot: number | null = null,
  rotation: readonly number[] = [0, 0, 0, 1],
) => ({
  entityId,
  generation: 1,
  definitionId,
  ownerSlot,
  position: [...position],
  rotation: [...rotation],
  fields: [],
  playerBinding: ownerSlot !== null,
})

const definition = (
  id: string,
  owner: 'world' | 'player',
  bodyKind: string,
  controller: string,
  maxInstances: number,
  physics: Record<string, number | boolean>,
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
  colliders: collider(assetId),
})

/** As regras do parque, ainda como dados do projeto (antes de compilar). */
export function game3dRules(variant: Game3dRulesVariant): Json {
  const { heroes, platform, coins, restock, hazard, respawn, ramp, ball, walls } = GAME_3D_LAYOUT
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
        {
          kind: 'control',
          target: actor,
          axes: [arg('x'), lit(0), arg('z')],
          jump: arg('jump'),
        },
      ],
    },
    {
      id: 'collect',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        { id: 'coin', valueType: { kind: 'entity-ref', definitionId: 'coin', ownership: 'any' } },
      ],
      condition: {
        kind: 'binary',
        op: 'lte',
        left: { kind: 'distance', a: actor, b: arg('coin') },
        right: lit(1.5),
      },
      effects: [
        { kind: 'despawn', target: arg('coin') },
        { kind: 'objective', objectiveId: 'coins', value: lit(1) },
        { kind: 'score', teamId: 'family', value: lit(1) },
      ],
    },
    {
      id: 'restock',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'spawn',
          definitionId: 'coin',
          owner: null,
          position: restock.map((value) => lit(value)),
          fields: [],
          bindPlayer: false,
        },
      ],
    },
    {
      id: 'platform-movement',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'if',
          condition: {
            kind: 'binary',
            op: 'lt',
            left: lit(platform.start[0] + platform.range),
            right: { kind: 'position', target: fixed(platform.id), axis: 0 },
          },
          onTrue: [{ kind: 'set-global', fieldId: 'platform-direction', value: lit(-1) }],
          onFalse: [
            {
              kind: 'if',
              condition: {
                kind: 'binary',
                op: 'lt',
                left: { kind: 'position', target: fixed(platform.id), axis: 0 },
                right: lit(platform.start[0] - platform.range),
              },
              onTrue: [{ kind: 'set-global', fieldId: 'platform-direction', value: lit(1) }],
              onFalse: [],
            },
          ],
        },
        {
          kind: 'control',
          target: fixed(platform.id),
          axes: [{ kind: 'global', fieldId: 'platform-direction' }, lit(0), lit(0)],
          jump: lit(false),
        },
      ],
    },
    {
      id: 'hazard',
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
              condition: { kind: 'touching', a: heroOf, b: fixed(hazard.id) },
              onTrue: [
                {
                  kind: 'transform',
                  target: heroOf,
                  position: respawn.map((value) => lit(value)),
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
      condition: {
        kind: 'binary',
        op: 'eq',
        left: { kind: 'binary', op: 'modulo', left: { kind: 'elapsed-ticks' }, right: lit(30) },
        right: lit(0),
      },
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'jogador',
          maxIterations: 4,
          body: [
            {
              kind: 'set-entity',
              target: heroOf,
              fieldId: 'token',
              value: {
                kind: 'reveal',
                value: { kind: 'choose', stream: 'private', choices: [0, 1, 2, 3] },
              },
            },
          ],
        },
      ],
    },
  ]
  if (variant === 'turn-based')
    actions.push({
      id: 'pass',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: ['play'],
      arguments: [],
      condition: lit(true),
      effects: [{ kind: 'turn', player: lit({ kind: 'player-ref', slot: 2 }) }],
    })

  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '3d',
    mode: variant,
    enabledModes: [variant],
    phases: [
      {
        id: 'play',
        mode: variant,
        turnDurationTicks: variant === 'turn-based' ? 90 : null,
        joinPolicy: 'safe-checkpoint',
        nextPhaseId: null,
        transition: lit(false),
      },
    ],
    initialPhaseId: 'play',
    entities: [
      definition(
        'hero',
        'player',
        'dynamic',
        'platformer',
        4,
        // Sem atrito: anda na velocidade do controle e para quando a entrada zera.
        body(false, { gravityScale: 1, friction: 0, moveSpeed: 4, jumpSpeed: 6 }),
        'hero-shape',
        [
          {
            id: 'token',
            scope: 'owner',
            valueType: {
              kind: 'choice',
              options: [0, 1, 2, 3].map((id) => ({ id, label: `Ficha ${id + 1}` })),
            },
            initialValue: { kind: 'choice', id: 0 },
          },
        ],
      ),
      definition(
        'platform',
        'world',
        'kinematic',
        'free-3d',
        1,
        body(false, { friction: 2, moveSpeed: 2, maxSpeed: 4 }),
        'platform-shape',
      ),
      definition('coin', 'world', 'static', 'none', 4, body(true), 'coin-shape'),
      definition('spikes', 'world', 'static', 'none', 1, body(true), 'spikes-shape'),
      definition(
        'ground',
        'world',
        'static',
        'none',
        1,
        body(false, { friction: 0 }),
        'ground-shape',
      ),
      definition('wall', 'world', 'static', 'none', 2, body(false, { friction: 0 }), 'wall-shape'),
      definition(
        'ball',
        'world',
        'dynamic',
        'none',
        1,
        body(false, { gravityScale: 1, friction: 0.8 }),
        'ball-shape',
      ),
      definition('ramp', 'world', 'static', 'none', 1, body(false), 'ramp-shape'),
    ],
    globals: [
      {
        id: 'platform-direction',
        scope: 'public',
        valueType: { kind: 'number', minimum: -1, maximum: 1 },
        initialValue: 1,
      },
    ],
    teams: [{ id: 'family', players: [1, 2, 3, 4], initialScore: 0 }],
    objectives: [{ id: 'coins', target: 3, initialProgress: 0 }],
    actions,
    initialState: {
      entities: [
        ...([1, 2, 3, 4] as const).map((slot) => instance(slot, 'hero', heroes[slot], slot)),
        instance(platform.id, 'platform', platform.start),
        ...coins.map((coin) => instance(coin.id, 'coin', coin.at)),
        instance(hazard.id, 'spikes', hazard.at),
        instance(100, 'ground', [0, -0.2, 0]),
        instance(101, 'wall', [walls.left, 2, 0]),
        instance(102, 'wall', [walls.right, 2, 0]),
        instance(ball.id, 'ball', ball.at),
        instance(ramp.id, 'ramp', ramp.at, null, ramp.rotation),
      ],
      globals: [],
    },
    assets: [
      { kind: 'capsule', id: 'hero-shape', halfHeight: 0.4, radius: 0.35 },
      { kind: 'box', id: 'platform-shape', halfExtents: [1.5, 0.15, 1.5] },
      { kind: 'sphere', id: 'coin-shape', radius: 0.4 },
      { kind: 'box', id: 'spikes-shape', halfExtents: [0.5, 0.5, 0.5] },
      { kind: 'box', id: 'ground-shape', halfExtents: [12, 0.2, 12] },
      { kind: 'box', id: 'wall-shape', halfExtents: [0.5, 2, 12] },
      { kind: 'sphere', id: 'ball-shape', radius: 0.4 },
      {
        kind: 'convex',
        id: 'ramp-shape',
        vertices: [
          [-2, 0, -2],
          [2, 0, -2],
          [-2, 0, 2],
          [2, 0, 2],
          [-2, 0.1, -2],
          [2, 1.6, -2],
          [-2, 0.1, 2],
          [2, 1.6, 2],
        ],
      },
    ],
  }
}

/** O `script.js` do projeto: regras declaradas e a parte individual. */
export function game3dProjectScript(variant: Game3dRulesVariant): string {
  return [game3dRulesScript(variant), GAME_3D_SOLO_SCRIPT].join('\n')
}

/** Para cenas próprias, sem criar e destruir outra cena no mesmo canvas antes delas. */
export function game3dRulesScript(variant: Game3dRulesVariant): string {
  const checked = validateRules(game3dRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
    ),
  ].join('\n')
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/** Compila a variante pelo compilador real (descritor de teste do Jogo 3D). */
export async function compileGame3dRules(
  variant: Game3dRulesVariant,
  kernelHash: string,
): Promise<Extract<CompileResult, { ok: true }>> {
  const result = await compileMultiplayerProject(
    {
      project: {
        formatVersion: 3,
        id: `multiplayer-game3d-${variant}`,
        name: 'Parque 3D da família',
        createdAt: 1,
        updatedAt: 2,
        assets: [],
        ir: null,
        blocksState: null,
        installedExtensions: [
          { id: 'game-3d', version: '1.0.0', installedAt: 1 },
          { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
        ],
        programmingLanguage: 'javascript',
        kind: 'classic',
        mode: 'bridge',
        runtime: {
          profileId: 'javascript-web',
          releaseId: 'adapter-game3d-1',
          manifestSha256: 'a'.repeat(64),
        },
        files: {
          'index.html': '<canvas id="palco" width="480" height="270"></canvas>',
          'style.css': '',
          'script.js': game3dProjectScript(variant),
        },
      },
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: {
        engineId: 'game-3d',
        language: 'javascript',
        engineVersion: '1.0.0',
        adapterVersion: '1.0.0',
        engineHash: 'c'.repeat(64),
        protocolVersion: 1,
      },
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser: JS_ONLY_PARSER },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return result
}
