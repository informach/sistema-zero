/**
 * A ponte do Mundo 3D no kernel qualificado (MP-38, 28/12/2026).
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm entre o tabuleiro do kernel e a altura em que a pessoa
 * anda na ponte no jogo individual (a do chão do lote D).
 *
 * 1. O motor real (`createKitWindow`) com uma ponte sobre a água num chão com morros: a pessoa
 *    entra pela ponta e atravessa a ponte (tecla W); a cada quadro, a altura dela é a do tabuleiro
 *    (`heightAtDrive`). Primeiro se confere que a conta de `multiplayerBridge.ts` é a do motor
 *    nesses pontos (a menos de 1 mm: as pontas saem do chão da foto, ao milímetro).
 * 2. As sondas do kernel (esferas de 3 cm) soltas nesses pontos, com o mapa compilado da foto
 *    (chão em placas e a malha da ponte): do tick 4 ao 8 o centro de cada uma é comparado com o
 *    tabuleiro mais o raio na normal do declive.
 * 3. Um herói de plataforma do kernel (cápsula) entra pela ponta e anda pela ponte: os pés dele
 *    seguem o tabuleiro e ele não cai na água.
 */
import { describe, expect, test } from 'bun:test'
import { type KernelSeed, validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import { world3dBridgeDeck, world3dBridgeDeckHeight } from '../../world-3d/multiplayerBridge'
import { world3dPhotoMeasure } from '../../world-3d/multiplayerField'
import { type World3dMapPhoto, withWorld3dMap } from '../../world-3d/multiplayerMap'
import { world3dFieldHeight } from '../../world-3d/multiplayerTerrain'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createKitWindow } from './__fixtures__/world3d/kitWindow'

const TOLERANCE = 0.01
const PROBE_RADIUS = 0.03
const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
const BRIDGE = { x1: -12, z1: 3, x2: 12, z2: -2, w: 5 }
const SOURCE = `SZWorld3D.setup({ style: "floresta", world: 120 });
SZWorld3D.terrain(3, 6);
SZWorld3D.water(-0.5);
SZWorld3D.bridge(${BRIDGE.x1}, ${BRIDGE.z1}, ${BRIDGE.x2}, ${BRIDGE.z2}, ${BRIDGE.w});
SZWorld3D.person("#f97316", "bone");`

const physics = (gravityScale: number, extra: Record<string, unknown> = {}) => ({
  sensor: false,
  gravityScale,
  friction: 1,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 50,
  ...extra,
})

type Probe = { x: number; z: number; y: number }

function rules(
  probes: readonly Probe[],
  hero?: { x: number; y: number; z: number },
): Record<string, unknown> {
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '3d',
    mode: 'cooperative',
    enabledModes: ['cooperative'],
    phases: [
      {
        id: 'medida',
        mode: 'cooperative',
        turnDurationTicks: null,
        joinPolicy: 'lobby-only',
        nextPhaseId: null,
        transition: { kind: 'literal', value: false },
      },
    ],
    initialPhaseId: 'medida',
    entities: [
      {
        id: 'sonda',
        owner: 'world',
        bodyKind: 'dynamic',
        controller: 'none',
        maxInstances: Math.max(1, probes.length),
        fields: [],
        physics: physics(1),
        colliders: [
          { id: 'bola', assetId: 'sonda-bola', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        ],
      },
      {
        id: 'heroi',
        owner: 'player',
        bodyKind: 'dynamic',
        controller: 'platformer',
        maxInstances: 1,
        fields: [],
        physics: physics(1, { moveSpeed: 4, jumpSpeed: 6, friction: 0 }),
        colliders: [
          { id: 'corpo', assetId: 'heroi-corpo', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        ],
      },
    ],
    globals: [],
    teams: [],
    objectives: [],
    actions: [
      {
        id: 'andar',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [
          { id: 'x', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
          { id: 'z', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        ],
        condition: { kind: 'literal', value: true },
        effects: [
          {
            kind: 'control',
            target: { kind: 'actor', definitionId: 'heroi' },
            axes: [
              { kind: 'argument', argumentId: 'x' },
              { kind: 'literal', value: 0 },
              { kind: 'argument', argumentId: 'z' },
            ],
            jump: { kind: 'literal', value: false },
          },
        ],
      },
    ],
    initialState: {
      entities: [
        ...probes.map((probe, index) => ({
          entityId: index + 1,
          generation: 1,
          definitionId: 'sonda',
          ownerSlot: null,
          position: [probe.x, probe.y, probe.z],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: false,
        })),
        ...(hero
          ? [
              {
                entityId: 90,
                generation: 1,
                definitionId: 'heroi',
                ownerSlot: 1,
                position: [hero.x, hero.y, hero.z],
                rotation: [0, 0, 0, 1],
                fields: [],
                playerBinding: true,
              },
            ]
          : []),
      ],
      globals: [],
    },
    assets: [
      { kind: 'sphere', id: 'sonda-bola', radius: PROBE_RADIUS },
      { kind: 'capsule', id: 'heroi-corpo', radius: 0.3, halfHeight: 0.6 },
    ],
  }
}

async function simulation(compiled: unknown) {
  const kernel = await qualifiedKernel()
  const checked = validateRules(compiled)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  return createSimulation({
    rules: checked.value,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    seed: SEED,
    simulationId: 'a0000000-0000-4000-8000-0000000000b8',
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
}

/** O motor real: a foto com a medida e a pessoa atravessando a ponte. */
async function crossBridge() {
  const window = createKitWindow({ source: SOURCE })
  const measure = world3dPhotoMeasure(window.api)
  await window.run()
  await window.loaded()
  const exported = window.api.exportCollisionMap()
  if (!exported.ok) throw new Error(`O mundo não foi fotografado: ${exported.code}`)
  const photo = measure.finish(exported.map) as World3dMapPhoto
  const api = window.api as unknown as {
    personPlace(x: number, z: number, deg: number): void
    playerPos(axis: 'x' | 'y' | 'z'): number
  }
  const yaw = (Math.atan2(BRIDGE.x2 - BRIDGE.x1, BRIDGE.z2 - BRIDGE.z1) * 180) / Math.PI
  api.personPlace(BRIDGE.x1, BRIDGE.z1, yaw)
  window.key('w', 'keydown')
  const walked: Probe[] = []
  for (let frame = 0; frame < 600; frame++) {
    window.frame()
    walked.push({ x: api.playerPos('x'), y: api.playerPos('y'), z: api.playerPos('z') })
  }
  window.key('w', 'keyup')
  window.api.disposeAll()
  return { photo, walked }
}

describe('a ponte do Mundo 3D no kernel (MP-38, 1 cm)', () => {
  test('o tabuleiro do kernel é o da pessoa no jogo individual; o herói sobe pela ponta e atravessa', async () => {
    const { photo, walked } = await crossBridge()
    expect(photo.bridges).toHaveLength(1)
    const field = photo.field
    if (!field) throw new Error('Foto sem a grade do chão.')
    const groundAt = (x: number, z: number) =>
      world3dFieldHeight({ seg: field.seg, heights: field.heights }, photo.worldSize, x, z)
    const deck = world3dBridgeDeck(photo.bridges![0]!, groundAt)
    // 1. A conta da ponte é a do motor, nos pontos em que a pessoa andou sobre o tabuleiro.
    const onDeck = walked.filter((point) => {
      const height = world3dBridgeDeckHeight(deck, point.x, point.z)
      return height !== null && height > groundAt(point.x, point.z) + 0.05
    })
    expect(onDeck.length).toBeGreaterThan(60)
    let formula = 0
    for (const point of onDeck)
      formula = Math.max(
        formula,
        Math.abs(point.y - world3dBridgeDeckHeight(deck, point.x, point.z)!),
      )
    // As pontas saem do chão da foto (ao milímetro): a conta fica a menos de 1 mm do motor.
    console.log(JSON.stringify({ contaDaPonteContraOMotorM: Number(formula.toFixed(6)) }))
    expect(formula).toBeLessThan(0.001)
    // O mais alto do arco, acima da água.
    expect(Math.max(...onDeck.map((point) => point.y))).toBeGreaterThan(photo.waterLevel! + 1)

    // 2. Sondas do kernel nos pontos da travessia (no máximo 48 de cada vez).
    const step = Math.max(1, Math.floor(onDeck.length / 48))
    const probes = onDeck
      .filter((_, index) => index % step === 0)
      .slice(0, 48)
      .map((point) => ({ x: point.x, z: point.z, y: point.y + 0.01 + PROBE_RADIUS }))
    const merged = await withWorld3dMap(rules(probes), photo)
    if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
    expect(merged.rules.assets.some((asset) => asset.kind === 'packed-trimesh')).toBe(true)
    const game = await simulation(merged.rules)
    let worst = 0
    try {
      for (let tick = 1; tick <= 8; tick++) {
        game.stepFrame({ version: 1, tick, hostSlot: 1, inputs: [], commands: [], events: [] })
        if (tick < 4) continue
        for (const entity of game.state.entities) {
          if (entity.definitionId !== 'sonda') continue
          const [x, y, z] = entity.position
          const top = world3dBridgeDeckHeight(deck, x, z)
          if (top === null) throw new Error('A sonda saiu do tabuleiro.')
          // A esfera encosta no plano inclinado: o centro fica r·√(1 + declive²) acima.
          const e = 0.01
          const slope = Math.hypot(
            (world3dBridgeDeckHeight(deck, x + e, z)! - world3dBridgeDeckHeight(deck, x - e, z)!) /
              (2 * e),
            (world3dBridgeDeckHeight(deck, x, z + e)! - world3dBridgeDeckHeight(deck, x, z - e)!) /
              (2 * e),
          )
          worst = Math.max(worst, Math.abs(y - (top + PROBE_RADIUS * Math.sqrt(1 + slope * slope))))
        }
      }
    } finally {
      game.dispose()
    }
    console.log(
      JSON.stringify({
        ponte: 'arco-sobre-agua',
        sondas: probes.length,
        maxDiferencaM: Number(worst.toFixed(5)),
      }),
    )
    expect(worst).toBeLessThanOrEqual(TOLERANCE)

    // 3. O herói (cápsula de 1,8 m) nasce antes da ponta, entra por ela e anda até depois do meio.
    const dx = deck.x2 - deck.x1,
      dz = deck.z2 - deck.z1,
      length = Math.hypot(dx, dz)
    const ux = dx / length,
      uz = dz / length
    const start = { x: deck.x1 - ux * 1.5, z: deck.z1 - uz * 1.5 }
    const heroRules = await withWorld3dMap(
      rules([], { ...start, y: Math.max(groundAt(start.x, start.z), deck.y1) + 1.2 }),
      photo,
    )
    if (!heroRules.ok) throw new Error(JSON.stringify(heroRules.issues))
    const walk = await simulation(heroRules.rules)
    let feetWorst = 0
    try {
      for (let tick = 1; tick <= 240; tick++) {
        const input =
          tick > 20
            ? [
                {
                  playerSlot: 1 as const,
                  seatEpoch: 1,
                  seq: tick,
                  tick,
                  action: 'andar',
                  values: [ux, uz],
                },
              ]
            : []
        walk.stepFrame({ version: 1, tick, hostSlot: 1, inputs: input, commands: [], events: [] })
        const hero = walk.state.entities.find((entity) => entity.definitionId === 'heroi')!
        const [x, y, z] = hero.position
        const along = ((x - deck.x1) * ux + (z - deck.z1) * uz) / length
        if (along > 0.1 && along < 0.9) {
          const feet = y - 0.9
          feetWorst = Math.max(feetWorst, Math.abs(feet - world3dBridgeDeckHeight(deck, x, z)!))
        }
        if (tick === 240) {
          // Passou do meio da ponte e continua em cima dela (não caiu na água).
          expect(along).toBeGreaterThan(0.5)
          expect(y - 0.9).toBeGreaterThan(photo.waterLevel!)
        }
      }
    } finally {
      walk.dispose()
    }
    console.log(JSON.stringify({ heroiNaPonte: Number(feetWorst.toFixed(4)) }))
    expect(feetWorst).toBeLessThan(0.05)
  }, 120_000)
})
