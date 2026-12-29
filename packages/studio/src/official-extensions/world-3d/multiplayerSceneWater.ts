/**
 * A ÁGUA e a QUEDA do cenário do Molda no Mundo 3D, no kernel (MP-38, 29/12/2026).
 *
 * No jogo individual, com o cenário aberto, o passo da pessoa (`world-3d/runtime.ts`) chama
 * `importedSafety` (`runtimeScene.ts`) a cada quadro:
 *
 * - a água do cenário é a consulta `importedScene.agua.nivel(x, z)` (`AguasDoTeste` do motor dos
 *   cenários): o nível mais alto entre as águas que cobrem o ponto (o mar em todo lugar, o lago e a
 *   represa dentro do contorno e fora das ilhas, o rio nos triângulos da lâmina dele, com o nível
 *   de cada vértice). Águas escondidas, sem nado e cachoeiras não contam;
 * - quando os pés ficam mais de 1,2 m abaixo desse nível, ou caem 100 m abaixo do chão mais baixo do
 *   cenário (`sceneFloorLimit`), a pessoa volta para o ponto de resgate: a última fogueira tocada
 *   (a menos de 5 m) ou, sem ela, o último lugar seco em que ela estava apoiada (`lastSafe`, que o
 *   cenário atualiza a cada quadro em que ela não está no ar nem com os pés abaixo da água);
 * - na volta, os pés ficam no chão do cenário naquele ponto.
 *
 * Aqui isso vira uma regra de tick do kernel sobre cada corpo dos jogadores, com campos públicos
 * (o resgate é um `transform`, que todos veem; o kernel não deixa um campo escondido decidir um
 * efeito público):
 *
 * - `agua-molhada`/`agua-afunda`: refeitos a cada tick (0), viram 1 quando o corpo está com os pés
 *   abaixo de alguma água (molhado) ou mais de 1,2 m abaixo dela (afunda);
 * - o lago e a represa usam a MESMA regra do motor (par e ímpar das bordas cruzadas por um raio em
 *   +x, `pontoNoPoligono`), em pedaços de até oito bordas por expressão (o teto de profundidade das
 *   expressões é 16) que trocam a paridade num campo; o rio, os triângulos da lâmina com o nível de
 *   cada um (o plano dos três vértices); o mar, o nível em todo lugar. Cada água só é conferida
 *   quando os pés estão abaixo do nível mais alto dela (barato para quem está no seco);
 * - `agua-seguro-x/y/z`: o último lugar seco em que o corpo estava apoiado. O kernel não expõe o
 *   "no chão" do motor nas regras; o que vale aqui é o corpo encostado no chão do mapa (o cenário e
 *   as pontes). Começa no centro do mundo, no chão do motor ali (o `lastSafe` inicial do motor);
 * - `agua-fogueira`: a última fogueira tocada (0 = nenhuma), como no lote D.
 *
 * Diferenças declaradas (medidas em `world3dSceneWaterKernel.test.ts`): o "apoiado" é o contato com
 * o chão do mapa (uma parede do cenário também conta); a água do motor só existe onde o terreno
 * fica abaixo do nível (`volume` da consulta), e aqui a coluna de água vale em todo o contorno (só
 * difere para quem está debaixo do terreno, num túnel sob a água); o ponto da fogueira volta com os
 * pés na altura do chão do centro do motor ali (`groundHeight`), sem a pegada de nove raios.
 */

import type {
  EntityDefinition,
  EntityTarget,
  RuleEffect,
  RuleExpression,
  SharedFieldDefinition,
} from '@sistemazero/core/multiplayer'
// Só o TIPO da água do Molda: a lâmina do rio chega pronta do leitor da cena (o motor dos cenários
// roda no Worker do editor e no serviço de salas, fora do pacote do editor).
import type { AguaDeCenario } from '@sistemazero/molda-cenarios-core/v2'
import {
  WORLD_3D_CAMPFIRE_REACH_SQUARED,
  WORLD_3D_WATER_ACTION,
  WORLD_3D_WATER_FIELD,
} from './multiplayerWater'

/** Pés mais fundos que isto, abaixo do nível da água do cenário, resgatam (`importedSafety`). */
export const WORLD_3D_SCENE_RESCUE_DEPTH = 1.2
/** A queda: 100 m abaixo do chão mais baixo do cenário (`sceneFloorLimit`). */
export const WORLD_3D_SCENE_FLOOR_DROP = 100
/** Bordas de um lago por expressão (a profundidade da expressão cabe nos 16 do contrato). */
const EDGES_PER_CHUNK = 8

export const WORLD_3D_SCENE_WET = 'agua-molhada'
export const WORLD_3D_SCENE_SINK = 'agua-afunda'
export const WORLD_3D_SCENE_PARITY = 'agua-paridade'
export const WORLD_3D_SCENE_ISLAND_PARITY = 'agua-paridade-ilha'
export const WORLD_3D_SCENE_ON_ISLAND = 'agua-na-ilha'
export const WORLD_3D_SCENE_SAFE = ['agua-seguro-x', 'agua-seguro-y', 'agua-seguro-z'] as const

type XZ = readonly [number, number]

/** Um lago (ou represa): o contorno e as ilhas no mundo, o nível. */
export interface World3dSceneLake {
  readonly kind: 'lake'
  readonly level: number
  readonly outline: readonly XZ[]
  readonly islands: readonly (readonly XZ[])[]
  /** A caixa do contorno (x0, z0, x1, z1). */
  readonly box: readonly [number, number, number, number]
}

/** Um triângulo da lâmina de um rio, com o nível de cada vértice. */
export interface World3dSceneRiverTriangle {
  readonly kind: 'river'
  /** Os três vértices: (x, nível, z). */
  readonly points: readonly (readonly [number, number, number])[]
}

export interface World3dSceneWaterPlan {
  /** O maior nível dos mares do cenário, ou `null` sem mar. */
  readonly sea: number | null
  readonly lakes: readonly World3dSceneLake[]
  readonly rivers: readonly World3dSceneRiverTriangle[]
  /** A altura abaixo da qual quem cai é resgatado, ou `null` num cenário sem colisão. */
  readonly floor: number | null
  /** As fogueiras e o chão do motor em cada uma. */
  readonly campfires: readonly { readonly x: number; readonly z: number; readonly ground: number }[]
  /** O `lastSafe` inicial: o centro do mundo no chão do motor. */
  readonly origin: readonly [number, number, number]
}

const mm = (value: number) => Math.round(value * 1000) / 1000
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/**
 * As águas que o jogo individual consulta, no mundo: o mesmo filtro do `AguasDoTeste` e as mesmas
 * contas do `prepararConsultaDaAgua` (o contorno girado e escalado; os triângulos da lâmina do rio).
 */
export function world3dSceneWaterPlan(input: {
  readonly aguas: readonly unknown[]
  /** As lâminas dos rios do leitor (`prepararConsultaDaAgua(...).superficie`). */
  readonly laminas: readonly {
    readonly id: string
    readonly posicoes: readonly number[]
    readonly indices: readonly number[]
  }[]
  readonly limiteInferior: number | null
  readonly campfires: readonly { readonly x: number; readonly z: number; readonly ground: number }[]
  readonly originGround: number
}): World3dSceneWaterPlan {
  let sea: number | null = null
  const lakes: World3dSceneLake[] = []
  const rivers: World3dSceneRiverTriangle[] = []
  for (const raw of input.aguas) {
    const agua = raw as AguaDeCenario
    if (agua.oculto || agua.nado === false || agua.tipo === 'cachoeira') continue
    if (agua.tipo === 'mar') {
      sea = sea === null ? agua.nivel : Math.max(sea, agua.nivel)
      continue
    }
    if (agua.tipo === 'lago' || agua.tipo === 'represa') {
      const cos = Math.cos(agua.giro),
        sin = Math.sin(agua.giro)
      const world = (p: { x: number; z: number }): XZ => [
        agua.centro.x + (p.x * cos + p.z * sin) * agua.escala,
        agua.centro.z + (-p.x * sin + p.z * cos) * agua.escala,
      ]
      const outline = agua.contorno.map(world)
      let x0 = Number.POSITIVE_INFINITY,
        z0 = Number.POSITIVE_INFINITY,
        x1 = Number.NEGATIVE_INFINITY,
        z1 = Number.NEGATIVE_INFINITY
      for (const [x, z] of outline) {
        x0 = Math.min(x0, x)
        z0 = Math.min(z0, z)
        x1 = Math.max(x1, x)
        z1 = Math.max(z1, z)
      }
      lakes.push({
        kind: 'lake',
        level: agua.nivel,
        outline,
        islands: (agua.ilhas ?? []).map((ilha) => ilha.map(world)),
        box: [x0, z0, x1, z1],
      })
      continue
    }
    if (agua.tipo === 'rio') {
      const superficie = input.laminas.find((lamina) => lamina.id === agua.id)
      if (!superficie) continue
      const v = superficie.posicoes,
        indices = superficie.indices
      for (let i = 0; i < indices.length; i += 3) {
        const points = [0, 1, 2].map((corner) => {
          const at = indices[i + corner]! * 3
          return [v[at]!, v[at + 1]!, v[at + 2]!] as const
        })
        rivers.push({ kind: 'river', points })
      }
    }
  }
  return {
    sea,
    lakes,
    rivers,
    floor: finite(input.limiteInferior) ? input.limiteInferior - WORLD_3D_SCENE_FLOOR_DROP : null,
    campfires: input.campfires.map((fire) => ({ ...fire })),
    origin: [0, input.originGround, 0],
  }
}

// ---- As expressões ----

const BODY = 'agua-corpo'
const self: EntityTarget = { kind: 'iterated', iteratorId: BODY }
const lit = (value: number | boolean): RuleExpression => ({ kind: 'literal', value })
type Op = 'add' | 'subtract' | 'multiply' | 'lt' | 'lte' | 'eq' | 'and' | 'or'
const bin = (op: Op, left: RuleExpression, right: RuleExpression): RuleExpression => ({
  kind: 'binary',
  op,
  left,
  right,
})
const not = (value: RuleExpression): RuleExpression => ({ kind: 'unary', op: 'not', value })
const at = (axis: 0 | 1 | 2): RuleExpression => ({ kind: 'position', target: self, axis })
const field = (fieldId: string): RuleExpression => ({ kind: 'entity-field', target: self, fieldId })
const set = (fieldId: string, value: RuleExpression): RuleEffect => ({
  kind: 'set-entity',
  target: self,
  fieldId,
  value,
})
const when = (
  condition: RuleExpression,
  onTrue: RuleEffect[],
  onFalse: RuleEffect[] = [],
): RuleEffect => ({ kind: 'if', condition, onTrue, onFalse })

/** E/OU em árvore equilibrada (a profundidade cresce com o log da quantidade). */
function balanced(op: 'and' | 'or', items: readonly RuleExpression[]): RuleExpression {
  if (items.length === 1) return items[0]!
  const half = Math.ceil(items.length / 2)
  return bin(op, balanced(op, items.slice(0, half)), balanced(op, items.slice(half)))
}
/** OU-exclusivo em árvore equilibrada: `a ≠ b`. */
function xorAll(items: readonly RuleExpression[]): RuleExpression {
  if (items.length === 1) return items[0]!
  const half = Math.ceil(items.length / 2)
  return not(bin('eq', xorAll(items.slice(0, half)), xorAll(items.slice(half))))
}

/** `a·x + b·z + c`, sem termos nulos. */
function linear(a: number, b: number, c: number): RuleExpression {
  const terms: RuleExpression[] = []
  if (a !== 0) terms.push(bin('multiply', lit(a), at(0)))
  if (b !== 0) terms.push(bin('multiply', lit(b), at(2)))
  if (!terms.length) return lit(c)
  const sum = terms.length === 2 ? bin('add', terms[0]!, terms[1]!) : terms[0]!
  return c === 0 ? sum : bin('add', sum, lit(c))
}

/**
 * A borda (a, b) é cruzada pelo raio em +x a partir do ponto (a mesma conta do
 * `pontoNoPoligono`): `(a.z > z) ≠ (b.z > z)` e `x < a.x + (z − a.z)·(b.x − a.x)/(b.z − a.z)`.
 * Uma borda horizontal nunca é cruzada (o primeiro termo é falso).
 */
function crossed(a: XZ, b: XZ): RuleExpression | null {
  const dz = b[1] - a[1]
  if (dz === 0) return null
  const k = (b[0] - a[0]) / dz
  return bin(
    'and',
    not(bin('eq', bin('lt', at(2), lit(a[1])), bin('lt', at(2), lit(b[1])))),
    bin('lt', at(0), linear(0, k, a[0] - k * a[1])),
  )
}

/** Os efeitos que trocam a paridade do campo pelas bordas do anel (oito por expressão). */
function parityEffects(ring: readonly XZ[], fieldId: string): RuleEffect[] {
  const edges: RuleExpression[] = []
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const edge = crossed(ring[j]!, ring[i]!)
    if (edge) edges.push(edge)
  }
  const effects: RuleEffect[] = [set(fieldId, lit(0))]
  for (let start = 0; start < edges.length; start += EDGES_PER_CHUNK)
    effects.push(
      when(xorAll(edges.slice(start, start + EDGES_PER_CHUNK)), [
        set(fieldId, bin('subtract', lit(1), field(fieldId))),
      ]),
    )
  return effects
}

/** Os pés (centro − pé) abaixo de `level − depth`: o centro abaixo de `level − depth + pé`. */
const below = (level: RuleExpression, depth: number, foot: number): RuleExpression =>
  bin('lt', at(1), bin('add', level, lit(mm(foot - depth))))

const wet = () => set(WORLD_3D_SCENE_WET, lit(1))
const sink = () => set(WORLD_3D_SCENE_SINK, lit(1))

/** O que a água de um ponto faz: molha com os pés abaixo do nível, afunda 1,2 m abaixo dele. */
function waterAt(level: RuleExpression, foot: number): RuleEffect[] {
  return [
    when(below(level, 0, foot), [
      wet(),
      when(below(level, WORLD_3D_SCENE_RESCUE_DEPTH, foot), [sink()]),
    ]),
  ]
}

function lakeEffects(lake: World3dSceneLake, foot: number): RuleEffect[] {
  const [x0, z0, x1, z1] = lake.box
  const inBox = balanced('and', [
    bin('lte', lit(mm(x0)), at(0)),
    bin('lte', at(0), lit(mm(x1))),
    bin('lte', lit(mm(z0)), at(2)),
    bin('lte', at(2), lit(mm(z1))),
  ])
  const islands: RuleEffect[] = lake.islands.length
    ? [
        set(WORLD_3D_SCENE_ON_ISLAND, lit(0)),
        ...lake.islands.flatMap((island) => [
          ...parityEffects(island, WORLD_3D_SCENE_ISLAND_PARITY),
          when(bin('eq', field(WORLD_3D_SCENE_ISLAND_PARITY), lit(1)), [
            set(WORLD_3D_SCENE_ON_ISLAND, lit(1)),
          ]),
        ]),
      ]
    : []
  const inside = lake.islands.length
    ? bin(
        'and',
        bin('eq', field(WORLD_3D_SCENE_PARITY), lit(1)),
        bin('eq', field(WORLD_3D_SCENE_ON_ISLAND), lit(0)),
      )
    : bin('eq', field(WORLD_3D_SCENE_PARITY), lit(1))
  return [
    // Só quem está com os pés abaixo do nível, dentro da caixa do contorno, confere as bordas.
    when(bin('and', below(lit(lake.level), 0, foot), inBox), [
      ...parityEffects(lake.outline, WORLD_3D_SCENE_PARITY),
      ...islands,
      when(inside, waterAt(lit(lake.level), foot)),
    ]),
  ]
}

/** O plano do nível do triângulo do rio: `nível = a·x + b·z + c`. */
function riverPlane(points: World3dSceneRiverTriangle['points']) {
  const [p, q, r] = points as [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ]
  const ux = q[0] - p[0],
    uy = q[1] - p[1],
    uz = q[2] - p[2],
    vx = r[0] - p[0],
    vy = r[1] - p[1],
    vz = r[2] - p[2]
  // A normal (u × v); o triângulo tem área no chão (o motor pula os degenerados).
  const nx = uy * vz - uz * vy,
    ny = uz * vx - ux * vz,
    nz = ux * vy - uy * vx
  if (Math.abs(ny) < 1e-12) return null
  const a = -nx / ny,
    b = -nz / ny
  return { a, b, c: p[1] - a * p[0] - b * p[2] }
}

function riverEffects(triangle: World3dSceneRiverTriangle, foot: number): RuleEffect[] {
  const plane = riverPlane(triangle.points)
  if (!plane) return []
  const [p, q, r] = triangle.points as [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ]
  // A orientação do triângulo no chão: o lado de dentro de cada borda.
  const area = (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0])
  if (area === 0) return []
  const sign = area > 0 ? 1 : -1
  // Dentro (com as bordas): sign·((b − a) × (P − a)) ≥ 0 para as três bordas.
  const side = (a: typeof p, b: typeof p): RuleExpression => {
    const ex = b[0] - a[0],
      ez = b[2] - a[2]
    // (ex, ez) × (x − a.x, z − a.z) = ex·(z − a.z) − ez·(x − a.x)
    return bin('lte', lit(0), linear(-ez * sign, ex * sign, (ez * a[0] - ex * a[2]) * sign))
  }
  const top = Math.max(p[1], q[1], r[1])
  return [
    when(
      bin('and', below(lit(top), 0, foot), balanced('and', [side(p, q), side(q, r), side(r, p)])),
      [...waterAt(linear(plane.a, plane.b, plane.c), foot)],
    ),
  ]
}

/**
 * Os campos que a regra põe num corpo dos jogadores. `foot` é quanto os pés ficam abaixo do centro
 * do corpo (`world3dFootOffset`): o lugar seguro guarda o CENTRO, e o inicial é o centro do mundo
 * com os pés no chão do motor.
 */
export function world3dSceneWaterFields(
  plan: World3dSceneWaterPlan,
  foot: number,
): SharedFieldDefinition[] {
  const flag = (id: string): SharedFieldDefinition => ({
    id,
    scope: 'public',
    valueType: { kind: 'number', minimum: 0, maximum: 1 },
    initialValue: 0,
  })
  const coordinate = (id: string, initialValue: number): SharedFieldDefinition => ({
    id,
    scope: 'public',
    valueType: { kind: 'number', minimum: -1_000_000, maximum: 1_000_000 },
    initialValue: mm(initialValue),
  })
  const islands = plan.lakes.some((lake) => lake.islands.length > 0)
  return [
    flag(WORLD_3D_SCENE_WET),
    flag(WORLD_3D_SCENE_SINK),
    ...(plan.lakes.length ? [flag(WORLD_3D_SCENE_PARITY)] : []),
    ...(islands ? [flag(WORLD_3D_SCENE_ISLAND_PARITY), flag(WORLD_3D_SCENE_ON_ISLAND)] : []),
    ...(plan.campfires.length
      ? [
          {
            id: WORLD_3D_WATER_FIELD,
            scope: 'public' as const,
            valueType: { kind: 'number' as const, minimum: 0, maximum: plan.campfires.length },
            initialValue: 0,
          },
        ]
      : []),
    coordinate(WORLD_3D_SCENE_SAFE[0], plan.origin[0]),
    coordinate(WORLD_3D_SCENE_SAFE[1], plan.origin[1] + foot),
    coordinate(WORLD_3D_SCENE_SAFE[2], plan.origin[2]),
  ]
}

/**
 * A regra de tick do resgate do cenário, para cada definição de corpo dos jogadores. `ground` são
 * as instâncias paradas do chão do mapa (o cenário e as pontes): encostar numa delas é estar
 * apoiado.
 */
export function world3dSceneWaterAction(
  plan: World3dSceneWaterPlan,
  bodies: readonly { readonly definition: EntityDefinition; readonly foot: number }[],
  ground: readonly { readonly entityId: number; readonly generation: number }[],
) {
  const effects: RuleEffect[] = bodies.map(({ definition, foot }) => {
    const touched: RuleEffect[] = plan.campfires.map((fire, index) => {
      const dx = bin('subtract', at(0), lit(fire.x))
      const dz = bin('subtract', at(2), lit(fire.z))
      return when(
        bin(
          'lt',
          bin('add', bin('multiply', dx, dx), bin('multiply', dz, dz)),
          lit(WORLD_3D_CAMPFIRE_REACH_SQUARED),
        ),
        [set(WORLD_3D_WATER_FIELD, lit(index + 1))],
      )
    })
    // Sem fogueira: o último lugar seco e apoiado (o centro do corpo, guardado nos campos).
    let rescue: RuleEffect = {
      kind: 'transform',
      target: self,
      position: [
        field(WORLD_3D_SCENE_SAFE[0]),
        field(WORLD_3D_SCENE_SAFE[1]),
        field(WORLD_3D_SCENE_SAFE[2]),
      ],
    }
    // A última fogueira tocada vence: o ponto dela, com os pés no chão do motor ali.
    for (let index = plan.campfires.length; index >= 1; index--) {
      const fire = plan.campfires[index - 1]!
      rescue = when(
        bin('eq', field(WORLD_3D_WATER_FIELD), lit(index)),
        [
          {
            kind: 'transform',
            target: self,
            position: [lit(mm(fire.x)), lit(mm(fire.ground + foot)), lit(mm(fire.z))],
          },
        ],
        [rescue],
      )
    }
    const supported = ground.length
      ? balanced(
          'or',
          ground.map(
            (instance): RuleExpression => ({
              kind: 'touching',
              a: self,
              b: { kind: 'fixed', entityId: instance.entityId, generation: instance.generation },
            }),
          ),
        )
      : lit(false)
    return {
      kind: 'for-entities',
      iteratorId: BODY,
      definitionId: definition.id,
      maxIterations: definition.maxInstances,
      body: [
        ...touched,
        set(WORLD_3D_SCENE_WET, lit(0)),
        set(WORLD_3D_SCENE_SINK, lit(0)),
        ...(plan.sea === null ? [] : waterAt(lit(plan.sea), foot)),
        ...plan.lakes.flatMap((lake) => lakeEffects(lake, foot)),
        ...plan.rivers.flatMap((triangle) => riverEffects(triangle, foot)),
        ...(plan.floor === null ? [] : [when(below(lit(plan.floor), 0, foot), [sink()])]),
        when(
          bin('eq', field(WORLD_3D_SCENE_SINK), lit(1)),
          [rescue],
          [
            when(bin('and', bin('eq', field(WORLD_3D_SCENE_WET), lit(0)), supported), [
              set(WORLD_3D_SCENE_SAFE[0], at(0)),
              set(WORLD_3D_SCENE_SAFE[1], at(1)),
              set(WORLD_3D_SCENE_SAFE[2], at(2)),
            ]),
          ],
        ),
      ],
    } satisfies RuleEffect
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
