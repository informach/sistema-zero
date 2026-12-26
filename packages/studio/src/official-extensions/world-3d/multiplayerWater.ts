/**
 * A ÁGUA do Mundo 3D no kernel, com a regra do jogo individual (lote D do passo 3, MP-38).
 *
 * No jogo individual, a pé (o passo da pessoa em `world-3d/runtime.ts`), a água não empurra nem
 * freia: a pessoa anda no fundo. Quando os pés ficam mais de 1,1 m abaixo do nível da água, ela é
 * resgatada: vai para 1,5 m adiante (em x e em z) do ponto de resgate, na altura do chão. O ponto
 * de resgate é a última fogueira em que ela encostou (a menos de 5 m, na horizontal); sem fogueira,
 * é o `lastSafe` da pessoa, que a pé fica no centro do mundo (só o carro o move, e na partida o
 * carro não anda). Não há nado, empuxo nem arrasto a pé (o arrasto da água rasa é do carro).
 *
 * Aqui isso vira uma regra de tick do kernel sobre cada corpo dos jogadores (as definições
 * dinâmicas de dono jogador): a fogueira tocada fica num campo público (`agua-fogueira`,
 * 0 = nenhuma) e o resgate é um `transform` para o ponto calculado na compilação, com a altura do
 * chão do motor (a grade medida da foto). A regra só entra quando o chão desce mais de 1,1 m
 * abaixo da água em algum lugar: antes disso nenhum resgate é possível e as regras ficam como
 * estavam (o mesmo hash).
 */
import type {
  CollisionAsset,
  EntityDefinition,
  RuleEffect,
  RuleExpression,
  SharedFieldDefinition,
} from '@sistemazero/core/multiplayer'
import type { World3dCampfireExport } from './multiplayerField'

/** Pés mais fundos que isto, abaixo do nível da água, resgatam (a pé, no jogo individual). */
export const WORLD_3D_WATER_RESCUE_DEPTH = 1.1
/** O resgate vai tanto adiante do ponto de resgate, em x e em z. */
export const WORLD_3D_WATER_RESCUE_OFFSET = 1.5
/** Encostar na fogueira: a menos de 5 m na horizontal (d² < 25). */
export const WORLD_3D_CAMPFIRE_REACH_SQUARED = 25
/** O nome reservado da água nas regras (ação e campo). */
export const WORLD_3D_WATER_PREFIX = 'agua-'
export const WORLD_3D_WATER_ACTION = 'agua-resgate'
export const WORLD_3D_WATER_FIELD = 'agua-fogueira'

/** A água que entra no kernel: o nível e os pontos de resgate (o primeiro é o sem fogueira). */
export interface World3dWaterPlan {
  readonly level: number
  readonly campfires: readonly World3dCampfireExport[]
  /** O chão de cada ponto de resgate: `[sem fogueira, fogueira 1, …]`, em (x, chão, z). */
  readonly rescue: readonly (readonly [number, number, number])[]
}

const lit = (value: number): RuleExpression => ({ kind: 'literal', value })
const bin = (
  op: 'add' | 'subtract' | 'multiply' | 'lt' | 'eq',
  left: RuleExpression,
  right: RuleExpression,
): RuleExpression => ({ kind: 'binary', op, left, right })
const BODY = 'agua-corpo'
const at = (axis: 0 | 1 | 2): RuleExpression => ({
  kind: 'position',
  target: { kind: 'iterated', iteratorId: BODY },
  axis,
})
const mm = (value: number) => Math.round(value * 1000) / 1000

/** Os pontos de resgate: 1,5 m adiante de cada ponto, com o chão do motor ali. */
export function world3dWaterPlan(
  level: number,
  campfires: readonly World3dCampfireExport[],
  groundAt: (x: number, z: number) => number,
): World3dWaterPlan {
  const origins: readonly (readonly [number, number])[] = [
    [0, 0],
    ...campfires.map((fire) => [fire.x, fire.z] as const),
  ]
  const rescue = origins.map(([x, z]) => {
    const rx = x + WORLD_3D_WATER_RESCUE_OFFSET
    const rz = z + WORLD_3D_WATER_RESCUE_OFFSET
    return [mm(rx), groundAt(rx, rz), mm(rz)] as const
  })
  return { level, campfires: campfires.map((fire) => ({ ...fire })), rescue }
}

/** Gira um vetor por um quaternion unitário. */
function rotate(q: readonly number[], v: readonly [number, number, number]) {
  const [x = 0, y = 0, z = 0, w = 1] = q
  const ix = w * v[0] + y * v[2] - z * v[1]
  const iy = w * v[1] + z * v[0] - x * v[2]
  const iz = w * v[2] + x * v[1] - y * v[0]
  const iw = -x * v[0] - y * v[1] - z * v[2]
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ] as const
}

/**
 * Quanto os pés ficam abaixo da posição da entidade: o ponto mais baixo dos colisores dela (a
 * posição do kernel é o centro do corpo; a do jogo individual, os pés). `null` sem colisor.
 */
export function world3dFootOffset(
  definition: EntityDefinition,
  assets: readonly CollisionAsset[],
): number | null {
  let lowest = Number.POSITIVE_INFINITY
  for (const collider of definition.colliders) {
    const asset = assets.find((item) => item.id === collider.assetId)
    if (!asset) continue
    const points: (readonly [number, number, number])[] = []
    let radius = 0
    if (asset.kind === 'sphere') {
      points.push([0, 0, 0])
      radius = asset.radius
    } else if (asset.kind === 'capsule') {
      points.push([0, asset.halfHeight, 0], [0, -asset.halfHeight, 0])
      radius = asset.radius
    } else if (asset.kind === 'box') {
      const [hx, hy, hz] = asset.halfExtents
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) for (const sz of [-1, 1]) points.push([sx * hx, sy * hy, sz * hz])
    } else if (asset.kind === 'convex') {
      for (const vertex of asset.vertices) points.push([vertex[0], vertex[1], vertex[2]])
    } else continue
    for (const point of points) {
      const y = rotate(collider.rotation, point)[1] + collider.position[1] - radius
      if (y < lowest) lowest = y
    }
  }
  return Number.isFinite(lowest) ? -lowest : null
}

/** As definições que a água resgata: os corpos dinâmicos dos jogadores (com colisor). */
export function world3dWaterBodies(
  entities: readonly EntityDefinition[],
  assets: readonly CollisionAsset[],
): { definition: EntityDefinition; foot: number }[] {
  const bodies: { definition: EntityDefinition; foot: number }[] = []
  for (const definition of entities) {
    if (definition.owner !== 'player' || definition.bodyKind !== 'dynamic') continue
    const foot = world3dFootOffset(definition, assets)
    if (foot !== null) bodies.push({ definition, foot })
  }
  return bodies
}

/**
 * O campo da fogueira tocada. É público: o resgate (um `transform`, que todos veem) depende dele, e
 * o kernel não deixa um campo escondido decidir um efeito público.
 */
export function world3dWaterField(campfires: number): SharedFieldDefinition {
  return {
    id: WORLD_3D_WATER_FIELD,
    scope: 'public',
    valueType: { kind: 'number', minimum: 0, maximum: campfires },
    initialValue: 0,
  }
}

/** A regra de tick do resgate, para cada definição de corpo dos jogadores. */
export function world3dWaterAction(
  plan: World3dWaterPlan,
  bodies: readonly { definition: EntityDefinition; foot: number }[],
) {
  const effects: RuleEffect[] = bodies.map(({ definition, foot }) => {
    const target = { kind: 'iterated', iteratorId: BODY } as const
    const touched: RuleEffect[] = plan.campfires.map((fire, index) => {
      const dx = bin('subtract', at(0), lit(fire.x))
      const dz = bin('subtract', at(2), lit(fire.z))
      return {
        kind: 'if',
        condition: bin(
          'lt',
          bin('add', bin('multiply', dx, dx), bin('multiply', dz, dz)),
          lit(WORLD_3D_CAMPFIRE_REACH_SQUARED),
        ),
        onTrue: [
          { kind: 'set-entity', target, fieldId: WORLD_3D_WATER_FIELD, value: lit(index + 1) },
        ],
        onFalse: [],
      }
    })
    const point = (index: number): RuleEffect => {
      const [x, ground, z] = plan.rescue[index]!
      return {
        kind: 'transform',
        target,
        position: [lit(x), lit(mm(ground + foot)), lit(z)],
      }
    }
    // A última fogueira tocada vence; sem nenhuma, o ponto do centro (índice 0).
    let rescue: RuleEffect = point(0)
    for (let index = plan.campfires.length; index >= 1; index--)
      rescue = {
        kind: 'if',
        condition: bin(
          'eq',
          { kind: 'entity-field', target, fieldId: WORLD_3D_WATER_FIELD },
          lit(index),
        ),
        onTrue: [point(index)],
        onFalse: [rescue],
      }
    return {
      kind: 'for-entities',
      iteratorId: BODY,
      definitionId: definition.id,
      maxIterations: definition.maxInstances,
      body: [
        ...touched,
        {
          kind: 'if',
          // Pés (centro - pé) mais de 1,1 m abaixo da água: centro < nível - 1,1 + pé.
          condition: bin('lt', at(1), lit(mm(plan.level - WORLD_3D_WATER_RESCUE_DEPTH + foot))),
          onTrue: [rescue],
          onFalse: [],
        },
      ],
    }
  })
  return {
    id: WORLD_3D_WATER_ACTION,
    trigger: 'tick' as const,
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    condition: { kind: 'literal', value: true } as RuleExpression,
    effects,
  }
}
