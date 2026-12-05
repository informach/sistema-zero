/**
 * Fixture do Jogo 3D Avançado no Multiplayer (MP-37): uma arena com as regras declaradas em
 * `mp.rules.*`, compiladas pelo compilador real da MP-08 com o descritor `game-3d-advanced`.
 *
 * Mundo em blocos (1 unidade = 1 bloco do motor), y para cima, chão no y = 0:
 * - heróis `platformer` em cápsula (um por vaga), com `vida` (pública, 3), `estado` de
 *   apresentação (parado/atingido, a FSM autoritativa) e um campo privado do dono (`token`);
 * - PROJÉTIL: `fire` faz nascer uma bala `free-3d` na frente do herói; a cada tick as balas
 *   andam em +x; a que encosta num herói some, tira uma vida e marca "atingido" (reação 1). Sem
 *   vida, o herói é DESTRUÍDO e RECRIADO (`despawn` + `spawn` ligado ao mesmo jogador): a
 *   entidade volta com outra geração;
 * - ACERTO instantâneo (`zap`, só nas fases de ação competitiva): `hitscan` com o rewind do
 *   próprio kernel; o atingido perde vida (reação 0) e, sem vida, o tick `revive` o devolve ao
 *   ponto de partida (`transform`, efeito `teleport`) com a vida cheia;
 * - um carrinho `vehicle` que gira para onde anda (quaternion); quem chega perto o toma para si
 *   (`claim`: `bind-player` num tick, efeito `ownership`; começa com o Jogador 4);
 * - plataforma `kinematic` `free-3d`, moedas sensor com coleta concorrente (`collect`) e
 *   `restock`, espinhos (`transform`), chão e paredes;
 * - a cada 15 ticks quem estava "atingido" volta a "parado".
 *
 * Variantes: as três modalidades e a híbrida (cooperação → vez → ação competitiva). Só dados do
 * projeto: quem interpreta tudo é o kernel.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import { type CompileResult, compileMultiplayerProject } from '../../../compiler'
import { GAME_3D_ADVANCED_SOLO_SCRIPT } from './project'

export type Game3dAdvancedRulesVariant =
  | 'cooperative'
  | 'turn-based'
  | 'competitive-action'
  | 'hybrid'

type Json = Record<string, unknown>
type Point = readonly [number, number, number]

export const GAME_3D_ADVANCED_LAYOUT = Object.freeze({
  heroes: {
    1: [-4, 1, 0],
    2: [-2, 1, 0],
    3: [3, 1, 3],
    4: [0, 2.6, 6],
  } as Readonly<Record<1 | 2 | 3 | 4, Point>>,
  platform: { id: 50, start: [0, 1.5, 6] as Point, range: 3 },
  coins: [
    { id: 20, at: [-3, 0.75, 0] as Point },
    { id: 21, at: [5, 0.75, -2] as Point },
    { id: 22, at: [-6, 0.75, 4] as Point },
  ],
  restock: [5, 0.75, 3] as Point,
  hazard: { id: 60, at: [8, 0.5, 4] as Point },
  respawn: [-8, 1, 0] as Point,
  kart: { id: 80, at: [2, 0.5, -6] as Point },
  /** Bala nasce na frente (+x) e um pouco acima do centro do herói. */
  muzzle: [0.8, 0.2, 0] as Point,
  arena: 11,
})

/** Índices de `kind` (ordem de `rules.entities`). */
export const ADVANCED_KIND = Object.freeze({
  hero: 0,
  bullet: 1,
  kart: 2,
  platform: 3,
  coin: 4,
  spikes: 5,
  ground: 6,
  wall: 7,
})

/** Os estados de apresentação do herói, na ordem das opções do campo `estado`. */
export const HERO_STATES = ['parado', 'atingido'] as const

const lit = (value: unknown) => ({ kind: 'literal', value })
const arg = (argumentId: string) => ({ kind: 'argument', argumentId })
const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
const iterated = (iteratorId: string) => ({ kind: 'iterated', iteratorId })
const actor = { kind: 'actor', definitionId: 'hero' }
const playerOf = (iteratorId: string) => ({ kind: 'player', source: 'iterator', iteratorId })
const heroOf = (iteratorId: string) => ({
  kind: 'player',
  definitionId: 'hero',
  player: playerOf(iteratorId),
})
const field = (target: unknown, fieldId: string) => ({ kind: 'entity-field', target, fieldId })
const bin = (op: string, left: unknown, right: unknown) => ({ kind: 'binary', op, left, right })
const at = (target: unknown, axis: number) => ({ kind: 'position', target, axis })
const point = (p: Point) => p.map((value) => lit(value))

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

const instance = (
  entityId: number,
  definitionId: string,
  position: Point,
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
  colliders: [{ id: 'corpo', assetId, position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
})

/** Perde uma vida e fica "atingido"; a reação diz de onde veio o acerto. */
const hurt = (target: unknown, reaction: number, onEmpty: Json[]) => [
  {
    kind: 'set-entity',
    target,
    fieldId: 'vida',
    value: bin('subtract', field(target, 'vida'), lit(1)),
  },
  { kind: 'set-entity', target, fieldId: 'estado', value: lit({ kind: 'choice', id: 1 }) },
  { kind: 'reaction', choiceId: reaction },
  {
    kind: 'if',
    condition: bin('lte', field(target, 'vida'), lit(0)),
    onTrue: onEmpty,
    onFalse: [],
  },
]

/** As regras da arena, ainda como dados do projeto (antes de compilar). */
export function game3dAdvancedRules(variant: Game3dAdvancedRulesVariant): Json {
  const { heroes, platform, coins, restock, hazard, respawn, kart, muzzle, arena } =
    GAME_3D_ADVANCED_LAYOUT
  const hybrid = variant === 'hybrid'
  const actionPhase = hybrid ? 'action' : 'play'
  const competitive = hybrid || variant === 'competitive-action'
  const turns = hybrid || variant === 'turn-based'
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
      id: 'fire',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      // Com quatro balas no ar o nascer é recusado pelo teto da definição (maxInstances).
      condition: lit(true),
      effects: [
        {
          kind: 'spawn',
          definitionId: 'bullet',
          owner: null,
          position: [0, 1, 2].map((axis) => bin('add', at(actor, axis), lit(muzzle[axis]))),
          fields: [],
          bindPlayer: false,
        },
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
          position: point(restock),
          fields: [],
          bindPlayer: false,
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
      condition: bin('lte', { kind: 'distance', a: actor, b: arg('coin') }, lit(1.5)),
      effects: [
        { kind: 'despawn', target: arg('coin') },
        { kind: 'objective', objectiveId: 'coins', value: lit(1) },
        { kind: 'score', teamId: 'family', value: lit(1) },
      ],
    },
    {
      id: 'bullets',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'bala',
          definitionId: 'bullet',
          maxIterations: 4,
          body: [
            {
              kind: 'control',
              target: iterated('bala'),
              axes: [lit(1), lit(0), lit(0)],
              jump: lit(false),
            },
            {
              kind: 'if',
              condition: bin('lt', lit(arena), at(iterated('bala'), 0)),
              onTrue: [{ kind: 'despawn', target: iterated('bala') }],
              onFalse: [
                {
                  kind: 'for-players',
                  iteratorId: 'alvo',
                  maxIterations: 4,
                  body: [
                    {
                      kind: 'if',
                      condition: {
                        kind: 'binary',
                        op: 'and',
                        left: { kind: 'exists', target: iterated('bala') },
                        right: { kind: 'touching', a: iterated('bala'), b: heroOf('alvo') },
                      },
                      onTrue: [
                        { kind: 'despawn', target: iterated('bala') },
                        // Sem vida: o herói é destruído e recriado para o mesmo jogador.
                        ...hurt(heroOf('alvo'), 1, [
                          { kind: 'despawn', target: heroOf('alvo') },
                          {
                            kind: 'spawn',
                            definitionId: 'hero',
                            owner: playerOf('alvo'),
                            position: point(respawn),
                            fields: [],
                            bindPlayer: true,
                          },
                        ]),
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
    },
    {
      // Sem vida (o acerto instantâneo): volta ao ponto de partida com a vida cheia.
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
                { kind: 'exists', target: heroOf('caido') },
                bin('lte', field(heroOf('caido'), 'vida'), lit(0)),
              ),
              onTrue: [
                { kind: 'transform', target: heroOf('caido'), position: point(respawn) },
                { kind: 'set-entity', target: heroOf('caido'), fieldId: 'vida', value: lit(3) },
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
              condition: { kind: 'exists', target: heroOf('jogador') },
              onTrue: [
                {
                  kind: 'set-entity',
                  target: heroOf('jogador'),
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
      id: 'kart-drive',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'if',
          condition: bin('lt', bin('modulo', { kind: 'elapsed-ticks' }, lit(120)), lit(60)),
          onTrue: [
            {
              kind: 'control',
              target: fixed(kart.id),
              axes: [lit(1), lit(0), lit(0.4)],
              jump: lit(false),
            },
          ],
          onFalse: [
            {
              kind: 'control',
              target: fixed(kart.id),
              axes: [lit(-1), lit(0), lit(-0.4)],
              jump: lit(false),
            },
          ],
        },
      ],
    },
    {
      // Posse: quem chega perto do carrinho o toma para si (bind-player num tick, efeito
      // \`ownership\`); o próximo que chegar perto passa a ser o dono.
      id: 'claim',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-players',
          iteratorId: 'motorista',
          maxIterations: 4,
          body: [
            {
              kind: 'if',
              condition: bin(
                'and',
                { kind: 'exists', target: heroOf('motorista') },
                bin(
                  'lte',
                  { kind: 'distance', a: heroOf('motorista'), b: fixed(kart.id) },
                  lit(1.6),
                ),
              ),
              onTrue: [
                {
                  kind: 'bind-player',
                  player: playerOf('motorista'),
                  target: fixed(kart.id),
                  ownerPolicy: 'reset',
                },
              ],
              onFalse: [],
            },
          ],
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
          condition: bin('lt', lit(platform.start[0] + platform.range), at(fixed(platform.id), 0)),
          onTrue: [{ kind: 'set-global', fieldId: 'platform-direction', value: lit(-1) }],
          onFalse: [
            {
              kind: 'if',
              condition: bin(
                'lt',
                at(fixed(platform.id), 0),
                lit(platform.start[0] - platform.range),
              ),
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
              condition: { kind: 'touching', a: heroOf('jogador'), b: fixed(hazard.id) },
              onTrue: [{ kind: 'transform', target: heroOf('jogador'), position: point(respawn) }],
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
              condition: { kind: 'exists', target: heroOf('jogador') },
              onTrue: [
                {
                  kind: 'set-entity',
                  target: heroOf('jogador'),
                  fieldId: 'token',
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
      id: 'zap',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [actionPhase],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'hitscan',
          actorDefinitionId: 'hero',
          targetDefinitionId: 'hero',
          iteratorId: 'atingido',
          direction: [lit(1), lit(0), lit(0)],
          maxDistance: 10,
          cooldownTicks: 15,
          onHit: [
            { kind: 'score', teamId: 'family', value: lit(1) },
            // Numa ação de entrada só o próprio personagem pode ser movido: a volta ao ponto de
            // partida de quem ficou sem vida é do tick 'revive'.
            ...hurt(iterated('atingido'), 0, []),
          ],
        },
      ],
    })
  if (turns)
    actions.push({
      id: 'pass',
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
              options: HERO_STATES.map((label, id) => ({ id, label })),
            },
            initialValue: { kind: 'choice', id: 0 },
          },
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
        'bullet',
        'world',
        'kinematic',
        'free-3d',
        4,
        body(true, { moveSpeed: 8, maxSpeed: 8 }),
        'bullet-shape',
      ),
      definition(
        'kart',
        'player',
        'dynamic',
        'vehicle',
        1,
        body(false, { gravityScale: 1, friction: 0.4, moveSpeed: 3, maxSpeed: 4 }),
        'kart-shape',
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
        ...([1, 2, 3, 4] as const).map((slot) => instance(slot, 'hero', heroes[slot], slot, true)),
        // O carrinho começa com o Jogador 4 (definição de jogador precisa de dono).
        instance(kart.id, 'kart', kart.at, 4),
        instance(platform.id, 'platform', platform.start),
        ...coins.map((coin) => instance(coin.id, 'coin', coin.at)),
        instance(hazard.id, 'spikes', hazard.at),
        instance(100, 'ground', [0, -0.2, 0]),
        instance(101, 'wall', [-12.5, 2, 0]),
        instance(102, 'wall', [12.5, 2, 0]),
      ],
      globals: [],
    },
    assets: [
      { kind: 'capsule', id: 'hero-shape', halfHeight: 0.4, radius: 0.35 },
      { kind: 'sphere', id: 'bullet-shape', radius: 0.2 },
      { kind: 'box', id: 'kart-shape', halfExtents: [0.9, 0.3, 0.6] },
      { kind: 'box', id: 'platform-shape', halfExtents: [1.5, 0.15, 1.5] },
      { kind: 'sphere', id: 'coin-shape', radius: 0.4 },
      { kind: 'box', id: 'spikes-shape', halfExtents: [0.5, 0.5, 0.5] },
      { kind: 'box', id: 'ground-shape', halfExtents: [12, 0.2, 12] },
      { kind: 'box', id: 'wall-shape', halfExtents: [0.5, 2, 12] },
    ],
  }
}

/** O `script.js` do projeto: regras declaradas e a parte individual. */
export function game3dAdvancedProjectScript(
  variant: Game3dAdvancedRulesVariant,
  soloScript = GAME_3D_ADVANCED_SOLO_SCRIPT,
): string {
  const checked = validateRules(game3dAdvancedRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
    ),
    soloScript,
  ].join('\n')
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/**
 * Compila a variante pelo compilador real (descritor de teste do Jogo 3D Avançado). `soloScript`
 * troca a parte individual (moldes e modelos da criança), para provar que ela não muda as regras.
 */
export async function compileGame3dAdvancedRules(
  variant: Game3dAdvancedRulesVariant,
  kernelHash: string,
  soloScript = GAME_3D_ADVANCED_SOLO_SCRIPT,
): Promise<Extract<CompileResult, { ok: true }>> {
  const result = await compileMultiplayerProject(
    {
      project: {
        formatVersion: 3,
        id: `multiplayer-game3d-advanced-${variant}`,
        name: 'Arena 3D da família',
        createdAt: 1,
        updatedAt: 2,
        assets: [],
        ir: null,
        blocksState: null,
        installedExtensions: [
          { id: 'game-3d-advanced', version: '1.0.0', installedAt: 1 },
          { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
        ],
        programmingLanguage: 'javascript',
        kind: 'classic',
        mode: 'bridge',
        runtime: {
          profileId: 'javascript-web',
          releaseId: 'adapter-game3d-advanced-1',
          manifestSha256: 'a'.repeat(64),
        },
        files: {
          'index.html': '',
          'style.css': '',
          'script.js': game3dAdvancedProjectScript(variant, soloScript),
        },
      },
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: {
        engineId: 'game-3d-advanced',
        language: 'javascript',
        engineVersion: '1.0.0',
        adapterVersion: '1.0.0',
        engineHash: 'd'.repeat(64),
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
