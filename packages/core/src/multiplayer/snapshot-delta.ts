import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import type {
  ConfirmedSnapshot,
  EntityStateView,
  KernelEffect,
  KernelOutcome,
} from './rule-bindings.generated'

/**
 * MP-58: o estado confirmado em deltas, como o contrato prevê (`deltaHz` 15 e
 * `referenceSnapshotHz` 1 em `MULTIPLAYER_LIMITS_V1`).
 *
 * A sala manda a cada pessoa, no ritmo das entregas, só o que mudou desde o último estado que ela
 * MANDOU àquela pessoa (o retrato ou o delta anterior), e o retrato inteiro uma vez por segundo, na
 * entrada e na volta. Quem recebe aplica o delta sobre o último estado que tem e chega ao MESMO
 * estado, byte a byte (`JSON.stringify` igual ao do retrato inteiro: as chaves na ordem de antes e
 * os números como vieram). Um delta que não casa com o estado de quem recebe (perdido, atrasado,
 * fora de ordem, de outra geração ou de antes da volta) é descartado inteiro, nunca aplicado pela
 * metade: o retrato de referência, no máximo um segundo depois, põe a tela em dia.
 *
 * O formato (o JSON que o teto de saída conta, `RoomOutputBudget`):
 *
 * - `b`: `[tick, revisão, rodada]` do estado público da BASE. O delta só vale sobre esse estado;
 * - `u` / `q`: as chaves do estado público / privado (fora `entities`) que mudaram, com o valor novo
 *   inteiro (sem a chave: igual à base);
 * - `e` / `k`: a lista de entidades do estado público / privado, na ordem nova (sem a chave: a mesma
 *   lista da base). Cada item é:
 *   - um número: a entidade da base com esse `entityId`, sem mudança nenhuma;
 *   - `{ "@": entityId, ...mudanças }`: a entidade da base (mesmo número, geração e modelo) com as
 *     partes que mudaram, pelas chaves curtas de `ENTITY_KEYS` (`p` posição, `r` rotação, `v`
 *     velocidade, `w` velocidade angular, `f` campos, `o` dono, `b` vínculo, `t` época do
 *     teletransporte), cada uma com o valor novo inteiro. Os vetores da física (`p`, `r`, `v`, `w`)
 *     podem ir em MAIÚSCULA (`P`, `R`, `V`, `W`): cada número é o decimal mais curto do número de
 *     32 bits que a física guarda (o kernel escreve o número de 64 bits que é exatamente esse de
 *     32), e quem recebe arredonda para 32 bits (`Math.fround`) e chega ao MESMO número. Só vai
 *     assim quando todos os números do vetor voltam exatos;
 *   - `{ "+": entityId, "g": geração, "d": modelo, ...todas as partes }`: a entidade inteira, nova,
 *     renascida (outra geração) ou de outro modelo, pelas chaves curtas e na ordem do kernel (quem
 *     recebe monta na ordem em que as chaves vieram);
 *   - a entidade como o kernel escreve (tem `entityId`): só se ela fugir do formato conhecido;
 * - `x` / `o`: os efeitos e os resultados deste tick (sem a chave: nenhum). Não são estado: vão
 *   inteiros, como no retrato.
 *
 * Função pura, sem dependências de serviço: a sala online, o SDK do navegador, a carga e a projeção
 * de saída usam este módulo; o pacote local Python tem a mesma conta (`sistemazero_multiplayer/delta.py`).
 */
export interface SnapshotDelta {
  readonly b: readonly [number, number, number]
  readonly u?: Readonly<Record<string, unknown>>
  readonly e?: readonly SnapshotDeltaEntity[]
  readonly q?: Readonly<Record<string, unknown>>
  readonly k?: readonly SnapshotDeltaEntity[]
  readonly x?: readonly KernelEffect[]
  readonly o?: readonly KernelOutcome[]
}

export type SnapshotDeltaEntity = number | Readonly<Record<string, unknown>>

/** Ticks entre dois retratos inteiros de referência (30 ticks a 30 Hz: um por segundo). */
export const REFERENCE_SNAPSHOT_TICKS = Math.max(
  1,
  Math.round(limits.authoritativeHz / limits.referenceSnapshotHz),
)

/** As partes de uma entidade que o delta pode mudar, com a chave curta de cada uma. */
export const ENTITY_KEYS = Object.freeze({
  position: 'p',
  rotation: 'r',
  velocity: 'v',
  angularVelocity: 'w',
  fields: 'f',
  ownerSlot: 'o',
  playerBinding: 'b',
  transformEpoch: 't',
} as const)

/** Os vetores da física: podem ir no número de 32 bits mais curto (chave em maiúscula). */
const VECTOR_KEYS = new Set(['position', 'rotation', 'velocity', 'angularVelocity'])

/** O que identifica a entidade: mudou um destes, ela vai inteira. */
const IDENTITY_KEYS = ['entityId', 'generation', 'definitionId'] as const
/** As chaves curtas da identidade, na entidade nova (`+` é o número). */
const IDENTITY_SHORT = new Map<string, string>([
  ['entityId', '+'],
  ['generation', 'g'],
  ['definitionId', 'd'],
])

const ENTITY_SHORT = new Map<string, string>(Object.entries(ENTITY_KEYS))
const ENTITY_LONG = new Map<string, string>([
  ...Object.entries(ENTITY_KEYS).map(([long, short]): [string, string] => [short, long]),
  ...[...IDENTITY_SHORT].map(([long, short]): [string, string] => [short, long]),
])
/** As chaves em maiúscula dos vetores em 32 bits. */
const SINGLE_LONG = new Map<string, string>(
  Object.entries(ENTITY_KEYS)
    .filter(([long]) => VECTOR_KEYS.has(long))
    .map(([long, short]) => [short.toUpperCase(), long]),
)
/** As chaves de uma entidade do contrato v1, na ordem do kernel. */
const ENTITY_SHAPE = new Set<string>([...IDENTITY_KEYS, ...ENTITY_SHORT.keys()])
/** As chaves do envelope: diferentes da base, vai o retrato inteiro. */
const ENVELOPE_KEYS = ['version', 'simulationId', 'processGeneration', 'kernelHash', 'rulesHash']

type Json = Record<string, unknown>

const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * O JSON de um valor do estado, guardado por objeto: a sala monta o estado público uma vez por tick
 * e entrega o MESMO objeto às quatro pessoas, então cada entidade é escrita uma vez por tick.
 */
const jsonCache = new WeakMap<object, string>()
function jsonOf(value: unknown): string {
  if (typeof value !== 'object' || value === null) return JSON.stringify(value)
  const cached = jsonCache.get(value)
  if (cached !== undefined) return cached
  const text = JSON.stringify(value)
  jsonCache.set(value, text)
  return text
}

/**
 * O mesmo valor no JSON (chaves na mesma ordem, os mesmos números), sem escrever o JSON: a sala
 * compara as partes de cada entidade a cada entrega. `-0` e `0` são iguais (o JSON escreve `0`).
 */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false
    for (let index = 0; index < a.length; index++) if (!sameValue(a[index], b[index])) return false
    return true
  }
  if (Array.isArray(b)) return false
  const left = Object.keys(a)
  const right = Object.keys(b)
  if (left.length !== right.length) return false
  for (let index = 0; index < left.length; index++) {
    const key = left[index]!
    if (key !== right[index] || !sameValue((a as Json)[key], (b as Json)[key])) return false
  }
  return true
}

function sameKeys(a: Json, b: Json): boolean {
  const left = Object.keys(a)
  const right = Object.keys(b)
  return left.length === right.length && left.every((key, index) => key === right[index])
}

/** A identidade da base que o delta exige: tick, revisão e rodada do estado público. */
function baseIdentity(snapshot: ConfirmedSnapshot): [number, number, number] {
  const state = snapshot.publicState
  return [state.tick, state.revision, state.round]
}

/**
 * O decimal mais curto (até 9 algarismos) que volta ao mesmo número de 32 bits, ou `null` quando o
 * número não é de 32 bits (o kernel calculou em 64, como o giro do 2D).
 */
function singleOf(value: number): number | null {
  if (Math.fround(value) !== value) return null
  if (Number.isInteger(value)) return value
  for (let digits = 6; digits <= 9; digits++) {
    const candidate = Number(value.toPrecision(digits))
    if (Math.fround(candidate) === value) return candidate
  }
  return null
}

/** O vetor no número de 32 bits mais curto, ou `null` quando algum número não volta exato. */
const singleCache = new WeakMap<object, readonly number[] | null>()
function singleVector(value: unknown): readonly number[] | null {
  if (!Array.isArray(value)) return null
  const cached = singleCache.get(value)
  if (cached !== undefined) return cached
  let result: number[] | null = []
  for (const item of value) {
    const single = typeof item === 'number' ? singleOf(item) : null
    if (single === null) {
      result = null
      break
    }
    result.push(single)
  }
  if (result && jsonOf(result).length >= jsonOf(value).length) result = null
  singleCache.set(value, result)
  return result
}

function entityKey(entity: EntityStateView): string {
  return `${entity.entityId}`
}

/** Uma parte da entidade pela chave curta (o vetor da física em 32 bits, quando volta exato). */
function putPart(item: Json, long: string, value: unknown) {
  const short = IDENTITY_SHORT.get(long) ?? ENTITY_SHORT.get(long)!
  const single = VECTOR_KEYS.has(long) ? singleVector(value) : null
  if (single) item[short.toUpperCase()] = single
  else item[short] = value
}

/** A entidade nova inteira pelas chaves curtas, na ordem do kernel. */
const compactCache = new WeakMap<object, Json>()
function compactEntity(record: Json): Json {
  const cached = compactCache.get(record)
  if (cached) return cached
  const item: Json = {}
  for (const [long, value] of Object.entries(record)) putPart(item, long, value)
  compactCache.set(record, item)
  return item
}

/** O item de uma entidade no delta, ou `null` quando a entidade foge do formato do contrato. */
function entityItem(
  base: EntityStateView | undefined,
  next: EntityStateView,
): SnapshotDeltaEntity | null {
  const record = next as unknown as Json
  const keys = Object.keys(record)
  for (const key of keys) if (!ENTITY_SHAPE.has(key)) return null
  // Uma entidade sem todas as partes do contrato vai como o kernel escreveu.
  const known = keys.length === ENTITY_SHAPE.size
  if (!base) return known ? compactEntity(record) : record
  const previous = base as unknown as Json
  if (!sameKeys(previous, record)) return known ? compactEntity(record) : record
  if (previous === record) return next.entityId
  for (const key of IDENTITY_KEYS)
    if (previous[key] !== record[key]) return known ? compactEntity(record) : record
  const partial: Json = { '@': next.entityId }
  let changed = false
  for (const long of ENTITY_SHORT.keys())
    if (!sameValue(previous[long], record[long])) {
      putPart(partial, long, record[long])
      changed = true
    }
  return changed ? partial : next.entityId
}

/**
 * A lista de entidades do delta, ou `undefined` quando é a mesma da base (as mesmas entidades, na
 * mesma ordem, sem mudança nenhuma). `null`: alguma entidade foge do formato (vai o retrato).
 */
function entityList(
  base: readonly EntityStateView[],
  next: readonly EntityStateView[],
): SnapshotDeltaEntity[] | undefined | null {
  const byId = new Map<string, EntityStateView>()
  for (const entity of base) byId.set(entityKey(entity), entity)
  if (byId.size !== base.length) return null
  const items: SnapshotDeltaEntity[] = []
  const seen = new Set<string>()
  let same = base.length === next.length
  for (let index = 0; index < next.length; index++) {
    const entity = next[index]!
    const key = entityKey(entity)
    if (seen.has(key)) return null
    seen.add(key)
    const item = entityItem(byId.get(key), entity)
    if (item === null) return null
    if (typeof item !== 'number' || base[index]?.entityId !== item) same = false
    items.push(item)
  }
  return same ? undefined : items
}

/** As chaves de um estado (fora `entities`) que mudaram. `null`: as chaves não são as mesmas. */
function changedScalars(base: Json, next: Json): Json | null {
  if (!sameKeys(base, next)) return null
  const changed: Json = {}
  for (const key of Object.keys(next)) {
    if (key === 'entities') continue
    if (!sameValue(base[key], next[key])) changed[key] = next[key]
  }
  return changed
}

type StatePart = readonly [Json, SnapshotDeltaEntity[] | undefined]

/**
 * A parte de um estado no delta (as chaves que mudaram e a lista de entidades), guardada pelo par
 * (base, seguinte): a sala monta o estado público uma vez por tick e entrega o MESMO objeto às
 * quatro pessoas, e quem recebeu a mesma entrega anterior tem a mesma base. A conta do público sai
 * uma vez por tick, não uma por pessoa.
 */
const partCache = /* @__PURE__ */ new WeakMap<object, WeakMap<object, StatePart | null>>()
function statePart(
  base: { readonly entities: readonly EntityStateView[] },
  next: { readonly entities: readonly EntityStateView[] },
): StatePart | null {
  let byBase = partCache.get(next)
  const cached = byBase?.get(base)
  if (cached !== undefined) return cached
  const scalars = changedScalars(base as unknown as Json, next as unknown as Json)
  const entities = scalars ? entityList(base.entities, next.entities) : null
  const part: StatePart | null = scalars && entities !== null ? [scalars, entities] : null
  if (!byBase) {
    byBase = new WeakMap()
    partCache.set(next, byBase)
  }
  byBase.set(base, part)
  return part
}

/**
 * O delta de `next` sobre `base`, ou `null` quando só o retrato inteiro serve: outro envelope
 * (geração, simulação, kernel ou regras), outra rodada, um tick que não anda para a frente ou um
 * estado fora do formato do contrato.
 */
export function encodeSnapshotDelta(
  base: ConfirmedSnapshot,
  next: ConfirmedSnapshot,
): SnapshotDelta | null {
  const envelopeBase = base as unknown as Json
  const envelopeNext = next as unknown as Json
  if (!sameKeys(envelopeBase, envelopeNext)) return null
  for (const key of ENVELOPE_KEYS) if (envelopeBase[key] !== envelopeNext[key]) return null
  if (
    next.publicState.round !== base.publicState.round ||
    next.publicState.tick <= base.publicState.tick ||
    next.privateState.playerSlot !== base.privateState.playerSlot
  )
    return null
  const publicPart = statePart(base.publicState, next.publicState)
  const privatePart = statePart(base.privateState, next.privateState)
  if (!publicPart || !privatePart) return null
  const [publicScalars, publicEntities] = publicPart
  const [privateScalars, privateEntities] = privatePart
  const delta: {
    -readonly [K in keyof SnapshotDelta]: SnapshotDelta[K]
  } = { b: baseIdentity(base) }
  if (Object.keys(publicScalars).length > 0) delta.u = publicScalars
  if (publicEntities) delta.e = publicEntities
  if (Object.keys(privateScalars).length > 0) delta.q = privateScalars
  if (privateEntities) delta.k = privateEntities
  if (next.effects.length > 0) delta.x = next.effects
  if (next.outcomes.length > 0) delta.o = next.outcomes
  return delta
}

const DELTA_KEYS = new Set(['b', 'u', 'e', 'q', 'k', 'x', 'o'])

/** As partes de um item pelas chaves curtas (o vetor em 32 bits volta pelo `Math.fround`). */
function partsOf(item: Json, skip: string | null): Map<string, unknown> | null {
  const parts = new Map<string, unknown>()
  for (const [short, value] of Object.entries(item)) {
    if (short === skip) continue
    const single = SINGLE_LONG.get(short)
    const long = single ?? ENTITY_LONG.get(short)
    if (!long || parts.has(long)) return null
    if (single) {
      if (!Array.isArray(value) || value.some((part) => typeof part !== 'number')) return null
      parts.set(
        long,
        value.map((part: number) => Math.fround(part)),
      )
    } else parts.set(long, value)
  }
  return parts
}

function applyEntities(base: readonly EntityStateView[], items: unknown): EntityStateView[] | null {
  if (!Array.isArray(items)) return null
  const byId = new Map<number, EntityStateView>()
  for (const entity of base) byId.set(entity.entityId, entity)
  const result: EntityStateView[] = []
  for (const item of items) {
    if (typeof item === 'number') {
      const entity = byId.get(item)
      if (!entity) return null
      result.push(entity)
      continue
    }
    if (!isRecord(item)) return null
    if ('@' in item) {
      const entity = typeof item['@'] === 'number' ? byId.get(item['@']) : undefined
      if (!entity) return null
      const changed = partsOf(item, '@')
      if (!changed || changed.size === 0) return null
      // As chaves na ordem da base (a do kernel): o JSON sai igual ao do retrato inteiro.
      const rebuilt: Json = {}
      for (const [key, value] of Object.entries(entity)) {
        if (IDENTITY_SHORT.has(key) && changed.has(key)) return null
        rebuilt[key] = changed.has(key) ? changed.get(key) : value
      }
      for (const key of changed.keys()) if (!(key in rebuilt)) return null
      result.push(rebuilt as unknown as EntityStateView)
      continue
    }
    if ('+' in item) {
      // A entidade nova: as chaves na ordem em que vieram (a do kernel).
      const parts = partsOf(item, null)
      if (!parts || parts.size !== ENTITY_SHAPE.size || typeof parts.get('entityId') !== 'number')
        return null
      result.push(Object.fromEntries(parts) as unknown as EntityStateView)
      continue
    }
    if (typeof item.entityId !== 'number') return null
    result.push(item as unknown as EntityStateView)
  }
  return result
}

function applyState<T extends { entities: readonly EntityStateView[] }>(
  base: T,
  scalars: unknown,
  entities: unknown,
): T | null {
  const record = base as unknown as Json
  if (scalars !== undefined) {
    if (!isRecord(scalars) || Object.keys(scalars).length === 0) return null
    for (const key of Object.keys(scalars)) if (key === 'entities' || !(key in record)) return null
  }
  const changed = (scalars ?? {}) as Json
  const list = entities === undefined ? base.entities : applyEntities(base.entities, entities)
  if (!list) return null
  const rebuilt: Json = {}
  for (const [key, value] of Object.entries(record))
    rebuilt[key] = key === 'entities' ? list : key in changed ? changed[key] : value
  return rebuilt as unknown as T
}

/**
 * Aplica o delta sobre o estado de quem recebe. `null` quando o delta não é desta base (perdido,
 * atrasado, fora de ordem, de outra rodada) ou foge do formato: quem recebe descarta e espera o
 * retrato de referência. Nunca aplica pela metade.
 */
export function applySnapshotDelta(
  base: ConfirmedSnapshot,
  delta: unknown,
): ConfirmedSnapshot | null {
  if (!isRecord(delta)) return null
  for (const key of Object.keys(delta)) if (!DELTA_KEYS.has(key)) return null
  const identity = delta.b
  const expected = baseIdentity(base)
  if (
    !Array.isArray(identity) ||
    identity.length !== 3 ||
    identity.some((value, index) => value !== expected[index])
  )
    return null
  if (delta.x !== undefined && (!Array.isArray(delta.x) || delta.x.length === 0)) return null
  if (delta.o !== undefined && (!Array.isArray(delta.o) || delta.o.length === 0)) return null
  const publicState = applyState(base.publicState, delta.u, delta.e)
  const privateState = applyState(base.privateState, delta.q, delta.k)
  if (!publicState || !privateState) return null
  if (publicState.tick <= base.publicState.tick) return null
  const rebuilt: Json = {}
  for (const [key, value] of Object.entries(base as unknown as Json)) {
    if (key === 'publicState') rebuilt[key] = publicState
    else if (key === 'privateState') rebuilt[key] = privateState
    else if (key === 'effects') rebuilt[key] = delta.x ?? []
    else if (key === 'outcomes') rebuilt[key] = delta.o ?? []
    else rebuilt[key] = value
  }
  return rebuilt as unknown as ConfirmedSnapshot
}

/** O que a sala manda a uma pessoa nesta entrega. */
export type SnapshotDelivery =
  | { readonly kind: 'full'; readonly body: ConfirmedSnapshot }
  | { readonly kind: 'delta'; readonly body: SnapshotDelta }

/**
 * O lado da sala, uma por pessoa (conexão): decide se a entrega vai inteira ou em delta e lembra a
 * base. A base só muda com `sent`, chamado depois que a entrega saiu de verdade: o teto de saída
 * pode segurar uma entrega (`skip`), e o delta seguinte continua sobre o que a pessoa já recebeu.
 */
export class SnapshotDeltaSender {
  #base: ConfirmedSnapshot | null = null
  #lastFullTick: number | null = null

  plan(snapshot: ConfirmedSnapshot): SnapshotDelivery {
    const base = this.#base
    const tick = snapshot.publicState.tick
    if (
      base &&
      this.#lastFullTick !== null &&
      tick - this.#lastFullTick < REFERENCE_SNAPSHOT_TICKS
    ) {
      const delta = encodeSnapshotDelta(base, snapshot)
      if (delta) return { kind: 'delta', body: delta }
    }
    return { kind: 'full', body: snapshot }
  }

  /** A entrega `plan` saiu: ela é a base do próximo delta. */
  sent(snapshot: ConfirmedSnapshot, delivery: SnapshotDelivery): void {
    this.#base = snapshot
    if (delivery.kind === 'full') this.#lastFullTick = snapshot.publicState.tick
  }

  /** Conexão nova, kernel retomado ou estado de que a pessoa não tem base: o próximo é inteiro. */
  reset(): void {
    this.#base = null
    this.#lastFullTick = null
  }
}

/**
 * O lado de quem recebe: o retrato inteiro vira a base; o delta, aplicado sobre ela, vira o estado
 * seguinte (e a base nova). O que não casa devolve `null` e não muda nada.
 */
export class SnapshotDeltaReceiver {
  #latest: ConfirmedSnapshot | null = null

  get latest(): ConfirmedSnapshot | null {
    return this.#latest
  }

  full(snapshot: ConfirmedSnapshot): ConfirmedSnapshot {
    this.#latest = snapshot
    return snapshot
  }

  delta(payload: unknown): ConfirmedSnapshot | null {
    const base = this.#latest
    if (!base) return null
    const next = applySnapshotDelta(base, payload)
    if (next) this.#latest = next
    return next
  }

  reset(): void {
    this.#latest = null
  }
}
