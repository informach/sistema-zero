/**
 * O CENÁRIO DO MOLDA na partida (MP-36, 28/12/2026): o chão e as paredes em que o jogo individual
 * anda viram corpos PARADOS do kernel.
 *
 * - Os triângulos saem do mesmo caminho da cena no jogo individual (`lerColisaoDaCena`, do motor
 *   dos cenários: os arquivos de colisão com as mesmas matrizes, montados pelo mesmo
 *   `MundoDoTeste`), em metros, e vão em malhas empacotadas (`packed-trimesh`) de até
 *   `maxTrimeshTriangles` triângulos e `maxTrimeshVertices` vértices, arredondados ao milímetro.
 * - O relevo em campo (mundos grandes) vai em placas de heightfield empacotado de até 64 × 64
 *   células, com a MESMA diagonal do campo (de (x1, z0) a (x0, z1), a do heightfield do kernel,
 *   medida no lote D). Placa com buraco vai como malha, só com as células que têm chão.
 * - O que não cabe no orçamento da partida (triângulos, placas, colisores, entidades e bytes) é
 *   recusado com o lugar mais carregado do cenário e o que mudar no Molda.
 *
 * As definições do cenário têm o prefixo reservado `cenario-molda-`: a apresentação não as desenha
 * (quem desenha o cenário é o próprio jogo, com o módulo das cenas), e uma regra da criança com esse
 * prefixo é recusada.
 */
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import {
  type CollisionAsset,
  type EntityDefinition,
  type EntityInstance,
  encodePackedMillimetres,
  encodePackedTrimesh,
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1 as limits,
  type MultiplayerSourceLocation,
  type PackedTrimesh,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type { ProjectAsset } from '../../core/projectAssets'
import { pacoteDeCena3D } from '../../core/scene3d/referencias'
import { isMoldaSceneDefinition, MOLDA_SCENE_PREFIX } from './moldaSceneIds'

export { isMoldaSceneDefinition, MOLDA_SCENE_PREFIX }
/** Células do campo por lado de uma placa (65 amostras, o teto do heightfield do kernel). */
export const MOLDA_SCENE_PLATE_CELLS = 64
/** O tamanho do quadro em que a recusa conta os triângulos (o mesmo quadro do Mundo 3D). */
export const MOLDA_SCENE_CELL = 80

/** O relevo em campo, como o motor dos cenários o entrega. */
export interface MoldaSceneField {
  readonly origem: { readonly x: number; readonly z: number }
  readonly passo: number
  readonly colunas: number
  readonly linhas: number
  readonly alturas: ArrayLike<number>
  readonly buracos?: ArrayLike<number>
}

/** A colisão lida da cena: os triângulos (nove números cada, em metros) e o campo. */
export interface MoldaSceneCollision {
  readonly triangulos: ArrayLike<number>
  readonly campo: MoldaSceneField | null
}

/** Uma placa de heightfield: as alturas coluna por coluna (x), cada coluna ao longo de z. */
export interface MoldaScenePlate {
  readonly rows: number
  readonly columns: number
  readonly scale: readonly [number, number, number]
  readonly position: readonly [number, number, number]
  readonly millimetres: string
}

export interface MoldaScenePieces {
  readonly meshes: readonly PackedTrimesh[]
  readonly plates: readonly MoldaScenePlate[]
  /** Triângulos que o cenário leva ao kernel (malhas), para a frase da recusa. */
  readonly triangles: number
}

export type MoldaSceneIssueCode =
  | 'SCENE_MISSING'
  | 'SCENE_INVALID'
  | 'SCENE_RESERVED'
  | 'SCENE_BUDGET_EXCEEDED'

export interface MoldaSceneIssue {
  readonly code: MoldaSceneIssueCode
  readonly message: string
}

export type MoldaSceneResult =
  | {
      readonly ok: true
      readonly rules: RulesArtifact
      /** O que o cenário pôs nas regras (hash, malhas, placas, triângulos). */
      readonly scene: {
        readonly hash: string
        readonly meshes: number
        readonly plates: number
        readonly triangles: number
      }
    }
  | { readonly ok: false; readonly issue: MoldaSceneIssue }

const mm = (value: number) => Math.round(value * 1000) / 1000

const PHYSICS = Object.freeze({
  sensor: false,
  gravityScale: 0,
  friction: 0.8,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 1,
})

/** Os triângulos de um campo nas células `[c0, c0 + w) × [r0, r0 + h)` com chão. */
function fieldTriangles(field: MoldaSceneField, c0: number, r0: number, w: number, h: number) {
  const out: number[] = []
  const width = field.colunas + 1
  for (let row = r0; row < r0 + h; row++)
    for (let col = c0; col < c0 + w; col++) {
      if (field.buracos && field.buracos[row * field.colunas + col] === 1) continue
      const i = row * width + col
      const x0 = field.origem.x + col * field.passo,
        z0 = field.origem.z + row * field.passo,
        x1 = x0 + field.passo,
        z1 = z0 + field.passo
      const hA = field.alturas[i]!,
        hB = field.alturas[i + 1]!,
        hC = field.alturas[i + width]!,
        hD = field.alturas[i + width + 1]!
      // Os dois triângulos do campo (`trianguloDoCampo`): [a, c, b] e [b, c, d].
      out.push(x0, hA, z0, x0, hC, z1, x1, hB, z0)
      out.push(x1, hB, z0, x0, hC, z1, x1, hD, z1)
    }
  return out
}

/** Reparte os triângulos em malhas que cabem num asset (os vértices contados ao milímetro). */
function splitMeshes(triangles: ArrayLike<number>): PackedTrimesh[] {
  const meshes: PackedTrimesh[] = []
  let chunk: number[] = []
  let keys = new Set<string>()
  const flush = () => {
    const packed = chunk.length ? encodePackedTrimesh(chunk) : null
    if (packed) meshes.push(packed)
    chunk = []
    keys = new Set()
  }
  for (let t = 0; t < triangles.length; t += 9) {
    const fresh: string[] = []
    for (let v = 0; v < 3; v++) {
      const key = `${Math.round(triangles[t + v * 3]! * 1000)},${Math.round(triangles[t + v * 3 + 1]! * 1000)},${Math.round(triangles[t + v * 3 + 2]! * 1000)}`
      if (!keys.has(key) && !fresh.includes(key)) fresh.push(key)
    }
    if (
      chunk.length / 9 + 1 > limits.maxTrimeshTriangles ||
      keys.size + fresh.length > limits.maxTrimeshVertices
    )
      flush()
    for (let v = 0; v < 3; v++)
      keys.add(
        `${Math.round(triangles[t + v * 3]! * 1000)},${Math.round(triangles[t + v * 3 + 1]! * 1000)},${Math.round(triangles[t + v * 3 + 2]! * 1000)}`,
      )
    for (let k = 0; k < 9; k++) chunk.push(triangles[t + k]!)
  }
  flush()
  return meshes
}

/**
 * As peças do kernel para a colisão de uma cena: as malhas (os triângulos das colisões e as placas
 * do campo com buraco) e as placas de heightfield (o campo sem buraco). Puro e determinístico.
 */
export function moldaScenePieces(collision: MoldaSceneCollision): MoldaScenePieces {
  const loose: number[] = Array.from(collision.triangulos)
  const plates: MoldaScenePlate[] = []
  const field = collision.campo
  if (field) {
    const size = MOLDA_SCENE_PLATE_CELLS
    for (let r0 = 0; r0 < field.linhas; r0 += size)
      for (let c0 = 0; c0 < field.colunas; c0 += size) {
        const w = Math.min(size, field.colunas - c0),
          h = Math.min(size, field.linhas - r0)
        let holes = false
        if (field.buracos)
          for (let row = r0; row < r0 + h && !holes; row++)
            for (let col = c0; col < c0 + w; col++)
              if (field.buracos[row * field.colunas + col] === 1) {
                holes = true
                break
              }
        if (holes) {
          loose.push(...fieldTriangles(field, c0, r0, w, h))
          continue
        }
        const heights: number[] = []
        for (let col = c0; col <= c0 + w; col++)
          for (let row = r0; row <= r0 + h; row++)
            heights.push(field.alturas[row * (field.colunas + 1) + col]!)
        plates.push({
          // As linhas do heightfield do kernel vão ao longo de z e as colunas ao longo de x.
          rows: h + 1,
          columns: w + 1,
          scale: [mm(w * field.passo), 1, mm(h * field.passo)],
          position: [
            mm(field.origem.x + (c0 + w / 2) * field.passo),
            0,
            mm(field.origem.z + (r0 + h / 2) * field.passo),
          ],
          millimetres: encodePackedMillimetres(heights),
        })
      }
  }
  const meshes = splitMeshes(loose)
  return {
    meshes,
    plates,
    triangles: meshes.reduce((sum, mesh) => sum + mesh.triangleCount, 0),
  }
}

/** O quadro de 80 m com mais triângulos do cenário (para a recusa dizer onde simplificar). */
export function densestMoldaSceneCell(
  triangles: ArrayLike<number>,
): { x: number; z: number } | null {
  const counts = new Map<string, { column: number; row: number; count: number }>()
  for (let t = 0; t < triangles.length; t += 9) {
    const x = (triangles[t]! + triangles[t + 3]! + triangles[t + 6]!) / 3
    const z = (triangles[t + 2]! + triangles[t + 5]! + triangles[t + 8]!) / 3
    const column = Math.floor(x / MOLDA_SCENE_CELL),
      row = Math.floor(z / MOLDA_SCENE_CELL),
      key = `${column}:${row}`
    const slot = counts.get(key) ?? { column, row, count: 0 }
    slot.count++
    counts.set(key, slot)
  }
  let best: { column: number; row: number; count: number } | null = null
  for (const slot of counts.values())
    if (
      !best ||
      slot.count > best.count ||
      (slot.count === best.count &&
        (slot.row < best.row || (slot.row === best.row && slot.column < best.column)))
    )
      best = slot
  return best
    ? {
        x: Math.round((best.column + 0.5) * MOLDA_SCENE_CELL),
        z: Math.round((best.row + 0.5) * MOLDA_SCENE_CELL),
      }
    : null
}

/** Uma chamada de cenário do código, como o compilador a guarda (`EngineCall`). */
export interface MoldaSceneCall {
  readonly method: string
  readonly value: unknown
  readonly location: MultiplayerSourceLocation
}

/** O que trocar no lugar do cenário, nos motores 3D em que ele ainda não entra na partida. */
const MOLDA_SCENE_SWAP: Readonly<Record<string, string>> = Object.freeze({
  'world-3d': 'o terreno do próprio Mundo 3D (os blocos de terreno, água e natureza)',
  'game-3d-advanced': 'o chão e as plataformas do próprio Jogo 3D Avançado',
})

/** Os motores em que o cenário do Molda entra na partida, com a colisão no kernel. */
const MOLDA_SCENE_ENGINES: ReadonlySet<string> = new Set(['game-3d'])

/**
 * O cenário que a partida abre, entre as chamadas de cenário do código (`loadScene` e
 * `sceneStart`): o único `loadScene` com o nome fixo do cenário, `null` quando não há cenário (um
 * `sceneStart` sozinho não tem cenário, como no jogo individual), ou a recusa com o lugar.
 */
export function moldaSceneOf(
  engineId: string,
  scene: readonly MoldaSceneCall[],
):
  | { readonly call: MoldaSceneCall | null }
  | { readonly refusal: string; readonly location: MultiplayerSourceLocation } {
  if (!scene.length) return { call: null }
  const swap = MOLDA_SCENE_SWAP[engineId]
  if (swap) {
    const call = scene[0]!
    const named = typeof call.value === 'string' ? ` "${call.value}"` : ''
    return {
      refusal: `Este projeto usa o cenário do Molda${named} (bloco ${call.method} no trecho indicado), que ainda não entra na partida com quatro jogadores neste motor (por enquanto, só no Jogo 3D). Para jogar junto, troque o cenário por ${swap}. Seu projeto foi preservado.`,
      location: call.location,
    }
  }
  if (!MOLDA_SCENE_ENGINES.has(engineId)) return { call: null }
  const loads = scene.filter((item) => item.method === 'loadScene')
  if (!loads.length) return { call: null }
  for (const call of loads)
    if (typeof call.value !== 'string')
      return {
        refusal:
          'Para jogar junto, o bloco de cenário precisa do cenário escolhido na lista (um nome fixo), igual para todos os jogadores. Seu projeto foi preservado.',
        location: call.location,
      }
  const other = loads.find((call) => call.value !== loads[0]!.value)
  if (other)
    return {
      refusal: `Para jogar junto, use um cenário do Molda só: este bloco troca "${String(loads[0]!.value)}" por "${String(other.value)}" durante o jogo, e na partida o chão é o mesmo para todos do começo ao fim. Seu projeto foi preservado.`,
      location: other.location,
    }
  return { call: loads[0]! }
}

const sceneName = (name: string | null) => (name ? ` "${name}"` : '')

function budgetIssue(
  name: string | null,
  collision: MoldaSceneCollision,
  pieces: MoldaScenePieces,
): MoldaSceneIssue {
  const place = densestMoldaSceneCell(collision.triangulos)
  const where = place ? ` A parte com mais detalhe fica perto de x ${place.x}, z ${place.z}.` : ''
  return {
    code: 'SCENE_BUDGET_EXCEEDED',
    message: `O cenário do Molda${sceneName(name)} tem detalhe demais para jogar junto: ${pieces.triangles} triângulos de colisão${pieces.plates.length ? ` e ${pieces.plates.length} placas de relevo` : ''} não cabem na partida com quatro jogadores.${where} No Molda, troque a colisão dos objetos pequenos por caixa ou tire a colisão deles, ou use um cenário menor. Seu projeto foi preservado.`,
  }
}

/**
 * As regras com a colisão do cenário: as definições do cenário entram DEPOIS das das regras, com
 * ids depois do maior id do estado inicial (como o mapa do Mundo 3D), e o resultado passa pelo
 * validador do Core. `collision` é o que `readMoldaSceneCollision` leu da cena.
 */
export async function withMoldaSceneCollision(
  rules: RulesArtifact,
  collision: MoldaSceneCollision,
  name: string | null,
): Promise<MoldaSceneResult> {
  if (rules.dimension !== '3d')
    return {
      ok: false,
      issue: { code: 'SCENE_INVALID', message: 'O cenário do Molda só entra em regras 3D.' },
    }
  if (rules.entities.some((definition) => isMoldaSceneDefinition(definition.id)))
    return {
      ok: false,
      issue: {
        code: 'SCENE_RESERVED',
        message: `Estas regras usam um nome reservado ao cenário (${MOLDA_SCENE_PREFIX}). Troque o nome da coisa que começa com ${MOLDA_SCENE_PREFIX} e compile de novo.`,
      },
    }
  const pieces = moldaScenePieces(collision)
  const colliders = pieces.meshes.length + pieces.plates.length
  if (!colliders)
    return {
      ok: false,
      issue: {
        code: 'SCENE_INVALID',
        message: `O cenário do Molda${sceneName(name)} não tem chão nem paredes para a partida. No Molda, ponha colisão no terreno ou nos objetos em que os jogadores andam. Seu projeto foi preservado.`,
      },
    }
  const cost = estimateRuleCost(rules)
  const definitions = Math.ceil(colliders / limits.maxTemplateColliders)
  const geometry =
    pieces.meshes.reduce(
      (sum, mesh) =>
        sum +
        limits.trimeshGeometryBaseBytes +
        mesh.vertexCount * limits.trimeshGeometryVertexBytes +
        mesh.triangleCount * limits.trimeshGeometryTriangleBytes,
      0,
    ) +
    pieces.plates.reduce(
      (sum, plate) =>
        sum +
        limits.heightfieldGeometryBaseBytes +
        plate.rows * plate.columns * limits.heightfieldGeometrySampleBytes,
      0,
    )
  if (
    cost.maxColliders + colliders > limits.maxColliders ||
    cost.maxEntities + definitions > limits.maxEntities ||
    cost.collisionGeometryBytes + geometry > limits.maxCollisionGeometryBytes
  )
    return { ok: false, issue: budgetIssue(name, collision, pieces) }
  const hash = await sha256Hex(
    canonicalJson({
      version: 1,
      meshes: pieces.meshes,
      plates: pieces.plates,
    }),
  )
  const prefix = `${MOLDA_SCENE_PREFIX}${hash.slice(0, 16)}`
  const assets: CollisionAsset[] = [
    ...pieces.meshes.map(
      (mesh, index): CollisionAsset => ({
        kind: 'packed-trimesh',
        id: `${prefix}-malha-${index}`,
        ...mesh,
      }),
    ),
    ...pieces.plates.map(
      (plate, index): CollisionAsset => ({
        kind: 'packed-heightfield',
        id: `${prefix}-placa-${index}`,
        rows: plate.rows,
        columns: plate.columns,
        scale: [...plate.scale],
        millimetres: plate.millimetres,
      }),
    ),
  ]
  const attachments = [
    ...pieces.meshes.map((_, index) => ({
      assetId: `${prefix}-malha-${index}`,
      position: [0, 0, 0] as [number, number, number],
    })),
    ...pieces.plates.map((plate, index) => ({
      assetId: `${prefix}-placa-${index}`,
      position: [...plate.position] as [number, number, number],
    })),
  ]
  const entities: EntityDefinition[] = []
  for (let start = 0; start < attachments.length; start += limits.maxTemplateColliders)
    entities.push({
      id: `${prefix}-${entities.length}`,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: 1,
      fields: [],
      colliders: attachments.slice(start, start + limits.maxTemplateColliders).map((a, i) => ({
        id: `collider-${String(i).padStart(2, '0')}`,
        assetId: a.assetId,
        position: a.position,
        rotation: [0, 0, 0, 1],
      })),
      physics: { ...PHYSICS },
    })
  const first =
    rules.initialState.entities.reduce((max, entity) => Math.max(max, entity.entityId), 0) + 1
  const instances: EntityInstance[] = entities.map((definition, index) => ({
    entityId: first + index,
    generation: 1,
    definitionId: definition.id,
    ownerSlot: null,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: false,
  }))
  const merged = {
    ...rules,
    entities: [...rules.entities, ...entities],
    assets: [...rules.assets, ...assets],
    initialState: {
      ...rules.initialState,
      entities: [...rules.initialState.entities, ...instances],
    },
  }
  const checked = validateRules(JSON.parse(JSON.stringify(merged)))
  if (!checked.ok)
    return checked.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
      ? { ok: false, issue: budgetIssue(name, collision, pieces) }
      : {
          ok: false,
          issue: {
            code: 'SCENE_INVALID',
            message: `A colisão do cenário do Molda${sceneName(name)} não pôde entrar na partida. Abra o cenário no Molda e traga-o de novo. Seu projeto foi preservado.`,
          },
        }
  return {
    ok: true,
    rules: checked.value,
    scene: {
      hash,
      meshes: pieces.meshes.length,
      plates: pieces.plates.length,
      triangles: pieces.triangles,
    },
  }
}

/**
 * Lê a colisão da cena `sceneId` entre os materiais do projeto: o mesmo pacote que o jogo
 * individual abre (`pacoteDeCena3D`) e o mesmo caminho dos triângulos (`lerColisaoDaCena`).
 */
export async function readMoldaSceneCollision(
  assets: unknown,
  sceneId: string,
  signal: AbortSignal,
): Promise<
  { ok: true; collision: MoldaSceneCollision; name: string } | { ok: false; issue: MoldaSceneIssue }
> {
  const list = Array.isArray(assets) ? (assets as ProjectAsset[]) : []
  const asset = list.find((item) => item?.id === sceneId)
  if (asset?.kind !== 'scene3d')
    return {
      ok: false,
      issue: {
        code: 'SCENE_MISSING',
        message: `O cenário do Molda "${sceneId}" não está neste projeto. Traga o cenário do Molda de novo ou escolha outro no bloco. Seu projeto foi preservado.`,
      },
    }
  let pacote: ReturnType<typeof pacoteDeCena3D>
  try {
    pacote = pacoteDeCena3D(asset, list)
  } catch {
    return {
      ok: false,
      issue: {
        code: 'SCENE_INVALID',
        message: `O cenário do Molda "${asset.name}" não pôde ser lido. Traga o cenário do Molda de novo. Seu projeto foi preservado.`,
      },
    }
  }
  const { lerColisaoDaCena } = await import('@sistemazero/molda-cenarios-motor/colisao')
  signal.throwIfAborted()
  try {
    const read = await lerColisaoDaCena(pacote, signal)
    return {
      ok: true,
      collision: { triangulos: read.triangulos, campo: read.campo },
      name: asset.name,
    }
  } catch (error) {
    signal.throwIfAborted()
    const tooMany = error instanceof Error && /triângulos demais/.test(error.message)
    return {
      ok: false,
      issue: tooMany
        ? {
            code: 'SCENE_BUDGET_EXCEEDED',
            message: `O cenário do Molda "${asset.name}" tem detalhe demais para jogar junto: mais de 100 mil triângulos de colisão. No Molda, troque a colisão dos objetos pequenos por caixa ou tire a colisão deles, ou use um cenário menor. Seu projeto foi preservado.`,
          }
        : {
            code: 'SCENE_INVALID',
            message: `O cenário do Molda "${asset.name}" não pôde ser lido. Traga o cenário do Molda de novo. Seu projeto foi preservado.`,
          },
    }
  }
}
