/**
 * Fixture do Jogo 2D Avançado no Multiplayer (MP-35): um projeto de plataforma com as regras
 * declaradas em `mp.rules.*`, compiladas pelo compilador real da MP-08. A física dos heróis e da
 * plataforma sai de `GAME_2D_ADVANCED_KERNEL_PHYSICS` (a fonte canônica `campaignPhysics.ts`).
 *
 * Mundo em tiles (1 unidade = 16 px), y para cima, chão no y = 0:
 * - heróis `platformer` (um por vaga) com `move(x, jump)`;
 * - plataforma móvel `kinematic` indo e voltando sobre a fase;
 * - chão e duas paredes `static`;
 * - moedas sensor com `collect(coin)` (a 20 fica entre os heróis 1 e 2: coleta concorrente);
 * - espinhos sensor: quem encosta volta ao ponto de partida (`transform`, efeito `teleport`);
 * - um campo privado do dono (`token`), revelado a cada 30 ticks.
 *
 * Só dados do projeto: quem interpreta tudo é o kernel.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import { type CompileResult, compileMultiplayerProject } from '../../../compiler'
import {
  CAMPAIGN_SIZES_PX,
  GAME_2D_ADVANCED_KERNEL_PHYSICS,
  GAME_2D_ADVANCED_PIXELS_PER_UNIT,
  type Game2dAdvancedKernelPhysics,
} from '../../game2dAdvancedPhysics'

export type AdvancedRulesVariant = 'cooperative' | 'turn-based' | 'competitive-action'

type Json = Record<string, unknown>

const PX = GAME_2D_ADVANCED_PIXELS_PER_UNIT
const half = (px: number) => px / PX / 2

export const ADVANCED_LAYOUT = Object.freeze({
  heroes: {
    1: [-9, 0.5],
    2: [-7, 0.5],
    3: [-4, 0.5],
    4: [3, 3.2],
  } as Readonly<Record<1 | 2 | 3 | 4, readonly [number, number]>>,
  platform: { id: 50, start: [3, 2.2] as const },
  coins: [
    { id: 20, at: [-8, 0.5] as const },
    { id: 21, at: [0, 3.2] as const },
    { id: 22, at: [5, 0.5] as const },
  ],
  hazard: { id: 60, at: [9, 0.5] as const },
  respawn: [-10, 1] as const,
  walls: { left: -12, right: 12 },
})

const lit = (value: unknown) => ({ kind: 'literal', value })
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
  position: readonly [number, number],
  ownerSlot: number | null = null,
) => ({
  entityId,
  generation: 1,
  definitionId,
  ownerSlot,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  fields: [],
  playerBinding: ownerSlot !== null,
})

/** As regras de plataforma, ainda como dados do projeto (antes de compilar). */
export function advancedRules(
  variant: AdvancedRulesVariant,
  physics: Game2dAdvancedKernelPhysics = GAME_2D_ADVANCED_KERNEL_PHYSICS,
): Json {
  const { heroes, platform, coins, hazard, respawn, walls } = ADVANCED_LAYOUT
  const range = physics.movingPlatform.range
  const actions: Json[] = [
    {
      id: 'move',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        { id: 'x', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        { id: 'jump', valueType: { kind: 'boolean' } },
      ],
      condition: lit(true),
      effects: [
        {
          kind: 'control',
          target: actor,
          axes: [{ kind: 'argument', argumentId: 'x' }, lit(0), lit(0)],
          jump: { kind: 'argument', argumentId: 'jump' },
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
        op: 'and',
        left: {
          kind: 'binary',
          op: 'eq',
          left: {
            kind: 'entity-field',
            target: { kind: 'argument', argumentId: 'coin' },
            fieldId: 'taken',
          },
          right: lit(false),
        },
        right: {
          kind: 'binary',
          op: 'lte',
          left: { kind: 'distance', a: actor, b: { kind: 'argument', argumentId: 'coin' } },
          right: lit(1.5),
        },
      },
      effects: [
        {
          kind: 'set-entity',
          target: { kind: 'argument', argumentId: 'coin' },
          fieldId: 'taken',
          value: lit(true),
        },
        { kind: 'objective', objectiveId: 'coins', value: lit(1) },
        { kind: 'score', teamId: 'family', value: lit(1) },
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
            left: lit(platform.start[0] + range),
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
                right: lit(platform.start[0] - range),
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
                  position: [lit(respawn[0]), lit(respawn[1]), lit(0)],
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

  const heroSize = CAMPAIGN_SIZES_PX.hero
  const platformSize = CAMPAIGN_SIZES_PX.movingPlatform
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '2d',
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
      {
        id: 'hero',
        owner: 'player',
        bodyKind: 'dynamic',
        controller: 'platformer',
        maxInstances: 4,
        fields: [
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
        // Sem atrito: anda na velocidade constante da campanha e para quando solta a tecla.
        physics: body(false, { ...physics.hero, friction: 0 }),
        colliders: collider('hero-shape'),
      },
      {
        id: 'platform',
        owner: 'world',
        bodyKind: 'kinematic',
        controller: 'top-down',
        maxInstances: 1,
        fields: [],
        // A carona vem do atrito (o kernel combina pela média): plataforma 2, herói 0.
        physics: body(false, {
          friction: 2,
          moveSpeed: physics.movingPlatform.speed,
          maxSpeed: physics.movingPlatform.speed * 2,
        }),
        colliders: collider('platform-shape'),
      },
      {
        id: 'coin',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 3,
        fields: [
          { id: 'taken', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
        ],
        physics: body(true),
        colliders: collider('coin-shape'),
      },
      {
        id: 'spikes',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: body(true),
        colliders: collider('spikes-shape'),
      },
      {
        id: 'ground',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: body(false, { friction: 0 }),
        colliders: collider('ground-shape'),
      },
      {
        id: 'wall',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 2,
        fields: [],
        physics: body(false, { friction: 0 }),
        colliders: collider('wall-shape'),
      },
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
        instance(100, 'ground', [0, -0.5]),
        instance(101, 'wall', [walls.left, 3]),
        instance(102, 'wall', [walls.right, 3]),
      ],
      globals: [],
    },
    assets: [
      { kind: 'box', id: 'hero-shape', halfExtents: [half(heroSize.w), half(heroSize.h), 0] },
      {
        kind: 'box',
        id: 'platform-shape',
        halfExtents: [half(platformSize.w), half(platformSize.h), 0],
      },
      { kind: 'sphere', id: 'coin-shape', radius: half(CAMPAIGN_SIZES_PX.coin.w) },
      { kind: 'box', id: 'spikes-shape', halfExtents: [0.5, 0.5, 0] },
      { kind: 'box', id: 'ground-shape', halfExtents: [15, 0.5, 0] },
      { kind: 'box', id: 'wall-shape', halfExtents: [0.5, 3, 0] },
    ],
  }
}

/**
 * A fábrica da parte individual do projeto: um cenário próprio desenhado pelo jogo (não é do
 * Multiplayer). No Estúdio o anfitrião a entrega a `runProject` (`GAME_2D_ADVANCED_LIFECYCLE`).
 */
export const ADVANCED_SOLO_FACTORY = `function () {
  var cenario = SZGameKit.createCharacter({ w: 48, h: 16, color: '#7c3aed' });
  SZGameKit.placeCharacter(cenario, 16, SZGameKit.height() - 32);
  window.cenario = cenario;
  SZGameKit.onDraw(function () { SZGameKit.drawCharacter(cenario); });
}`

/** O projeto individual como a criança o escreve: roda igual com e sem a ponte. */
export const ADVANCED_SOLO_SCRIPT = `SZGameKit.runProject(${ADVANCED_SOLO_FACTORY});
SZGameKit.start();`

/** O `script.js` do projeto: regras declaradas e a parte individual. */
export function advancedProjectScript(
  variant: AdvancedRulesVariant,
  physics?: Game2dAdvancedKernelPhysics,
): string {
  const checked = validateRules(advancedRules(variant, physics))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
    ),
    ADVANCED_SOLO_SCRIPT,
  ].join('\n')
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/** Compila a variante pelo compilador real (descritor de teste do motor avançado). */
export async function compileAdvancedRules(
  variant: AdvancedRulesVariant,
  kernelHash: string,
  physics?: Game2dAdvancedKernelPhysics,
): Promise<Extract<CompileResult, { ok: true }>> {
  const result = await compileMultiplayerProject(
    {
      project: {
        formatVersion: 3,
        id: `multiplayer-advanced-${variant}`,
        name: 'Plataforma da família',
        createdAt: 1,
        updatedAt: 2,
        assets: [],
        ir: null,
        blocksState: null,
        installedExtensions: [
          { id: 'game-2d-advanced', version: '1.0.0', installedAt: 1 },
          { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
        ],
        programmingLanguage: 'javascript',
        kind: 'classic',
        mode: 'bridge',
        runtime: {
          profileId: 'javascript-web',
          releaseId: 'adapter-advanced-1',
          manifestSha256: 'a'.repeat(64),
        },
        files: {
          'index.html': '<canvas></canvas>',
          'style.css': '',
          'script.js': advancedProjectScript(variant, physics),
        },
      },
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: {
        engineId: 'game-2d-advanced',
        language: 'javascript',
        engineVersion: '1.0.0',
        adapterVersion: '1.0.0',
        engineHash: 'b'.repeat(64),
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
