/**
 * Contrato da apresentação por motor (MP-33; `00-contratos-e-decisoes.md` §7 e §7.1).
 *
 * Cada motor mostra a partida que o kernel decidiu e nada além disso: o adaptador traduz o estado
 * confirmado/previsto de UMA participação em réplicas locais e devolve a entrada do jogador. Não há
 * física, colisão nem regra no motor para o que é compartilhado.
 *
 * Reaproveita os tipos canônicos de `@sistemazero/core/multiplayer`:
 * - `EngineId`, `PlayerInput` e `PlayerSlot`;
 * - `KernelEffect` é a forma real do `ConfirmedEffect` do §3 (o alias abaixo não muda Core);
 * - o estado chega no formato de fio validado pelos parsers gerados.
 *
 * Fora daqui, de propósito: o `AdapterContext` completo do §7 (binding da sala, `HostBridge`,
 * `PredictionSession`, `assetResolver`) depende da ponte e do SDK das MP-21/22. O contexto local
 * abaixo tem só o que a apresentação precisa para o simulador e o harness; não é um substituto.
 */
import {
  type EngineId,
  type EntityStateView,
  type KernelEffect,
  type PlayerInput,
  type PlayerSlot,
  type PredictionRender,
  type PrivateState,
  type PublicState,
  parsePredictionRenderShape,
  parsePrivateStateShape,
  parsePublicStateShape,
  type SharedValue,
} from '@sistemazero/core/multiplayer'

export type Unsubscribe = () => void
/** O efeito confirmado do §3, na forma que o kernel e a previsão entregam. */
export type ConfirmedEffect = KernelEffect
export type RuntimeLifecycleEvent = 'stop' | 'restart' | 'dispose'

/** Referência local a uma réplica. Não atravessa rede; vale só na geração local em que nasceu. */
export interface LocalEntityHandle {
  readonly engineId: EngineId
  readonly localId: number
  /** Geração LOCAL do motor (sobe a cada restart/descarte), não a geração da entidade no kernel. */
  readonly generation: number
}

/** O que o kernel autoriza mostrar de uma entidade, em unidades canônicas (z = 0 no 2D). */
export interface AuthorizedEntityView {
  readonly entityId: number
  readonly ownerSlot: number | null
  readonly position: readonly [number, number, number]
  readonly rotation: readonly [number, number, number, number]
  readonly presentation: Readonly<Record<string, number | boolean>>
}

export interface EngineRuntimeBridge<E extends EngineId> {
  readonly engineId: E
  /** Engine-owned invariants checked before any confirmed-state reconciliation or effects. */
  validateState?(state: ParticipantState): void
  findBoundEntity(entityId: number): LocalEntityHandle | null
  createReplica(view: AuthorizedEntityView): LocalEntityHandle
  applyReplica(handle: LocalEntityHandle, view: AuthorizedEntityView): void
  removeReplica(handle: LocalEntityHandle): void
  presentEffect(effect: ConfirmedEffect): void
  subscribeInput(listener: (input: PlayerInput) => void): Unsubscribe
  subscribeLifecycle(listener: (event: RuntimeLifecycleEvent) => void): Unsubscribe
}

export type Game2dRuntimeBridge = EngineRuntimeBridge<'game-2d'>
export type Game2dAdvancedRuntimeBridge = EngineRuntimeBridge<'game-2d-advanced'>
export type Game3dRuntimeBridge = EngineRuntimeBridge<'game-3d'>
export type Game3dAdvancedRuntimeBridge = EngineRuntimeBridge<'game-3d-advanced'>
export type World3dRuntimeBridge = EngineRuntimeBridge<'world-3d'>
export type PythonTurtleBridge = EngineRuntimeBridge<'python-turtle'>
export type PythonPgzeroBridge = EngineRuntimeBridge<'python-pgzero'>
export type PythonPygameBridge = EngineRuntimeBridge<'python-pygame'>
export type PythonRaylib2dBridge = EngineRuntimeBridge<'python-raylib-2d'>
export type PythonRaylib3dBridge = EngineRuntimeBridge<'python-raylib-3d'>

/** Erro tipado da fronteira de apresentação. */
export type PresentationErrorCode =
  | 'STALE_HANDLE'
  | 'UNKNOWN_HANDLE'
  | 'ENTITY_ALREADY_BOUND'
  | 'ENGINE_MISMATCH'
  | 'PRESENTATION_INVALID'
  | 'STATE_INVALID'
  | 'DETACHED'

export class PresentationError extends Error {
  constructor(
    readonly code: PresentationErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'PresentationError'
  }
}

/**
 * Catálogo de apresentação: as únicas chaves que um motor recebe. Valores são número ou booleano,
 * nunca texto livre nem código. Escolhas viram o id numérico declarado nas regras.
 * - `kind`: índice da definição da entidade em `rules.entities` (a aparência vem do projeto);
 * - `owned`: a entidade é do jogador desta janela;
 * - `field.<id>`: campo público da entidade;
 * - `private.<id>`: campo do dono, só na janela do próprio dono.
 */
const FIELD_KEY = /^(field|private)\.[a-z][a-z0-9_-]*$/
export function isPresentationKey(key: string): boolean {
  return key === 'kind' || key === 'owned' || FIELD_KEY.test(key)
}

export function validatePresentation(
  presentation: Readonly<Record<string, unknown>>,
): Readonly<Record<string, number | boolean>> {
  for (const [key, value] of Object.entries(presentation)) {
    const scalar =
      typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))
    if (!isPresentationKey(key) || !scalar)
      throw new PresentationError(
        'PRESENTATION_INVALID',
        `Apresentação fora do catálogo: ${JSON.stringify(key)}.`,
      )
  }
  return presentation as Readonly<Record<string, number | boolean>>
}

const scalarOf = (value: SharedValue): number | boolean | null =>
  typeof value === 'number' || typeof value === 'boolean'
    ? value
    : value.kind === 'choice'
      ? value.id
      : null

/** A participação que o adaptador apresenta: o público mais o privado desta vaga. */
export interface ParticipantState {
  readonly publicState: PublicState
  readonly privateState: PrivateState
}

/**
 * Monta a vista autorizada de uma entidade para a janela de `viewer`. Os campos privados entram só
 * quando a entidade é dele e só os que vieram no próprio `privateState`.
 */
export function authorizedView(
  entity: EntityStateView,
  state: ParticipantState,
  definitionIndex: ReadonlyMap<string, number>,
): AuthorizedEntityView {
  const presentation: Record<string, number | boolean> = {
    kind: definitionIndex.get(entity.definitionId) ?? -1,
    owned: entity.ownerSlot === state.privateState.playerSlot,
  }
  for (const field of entity.fields) {
    const value = scalarOf(field.value)
    if (value !== null) presentation[`field.${field.fieldId}`] = value
  }
  if (entity.ownerSlot === state.privateState.playerSlot) {
    const own = state.privateState.entities.find(
      (item) => item.entityId === entity.entityId && item.generation === entity.generation,
    )
    for (const field of own?.fields ?? []) {
      const value = scalarOf(field.value)
      if (value !== null) presentation[`private.${field.fieldId}`] = value
    }
  }
  return {
    entityId: entity.entityId,
    ownerSlot: entity.ownerSlot,
    position: [entity.position[0], entity.position[1], entity.position[2]],
    rotation: [entity.rotation[0], entity.rotation[1], entity.rotation[2], entity.rotation[3]],
    presentation: validatePresentation(presentation),
  }
}

/** Unidades e eixos do motor, declarados pelo adaptador e convertidos na fronteira. */
export interface AdapterPresentationDescriptor {
  readonly engineId: EngineId
  readonly dimension: '2d' | '3d'
  /** Pixels (ou unidades do motor) por unidade do kernel. */
  readonly unitsPerKernelUnit: number
  /** O eixo vertical do motor: no canvas 2D, y cresce para baixo. */
  readonly verticalAxis: 'y-up' | 'y-down'
  /** Onde fica a origem do kernel na tela do motor. */
  readonly origin: 'stage-center' | 'world-origin'
}

/** O que o adaptador recebe ao entrar numa janela local (simulador ou harness). */
export interface LocalAdapterContext {
  readonly playerSlot: PlayerSlot
  /** O artefato de regras já validado pela sala. */
  readonly rules: unknown
}

/**
 * Interface `Adapter` do §7. `state` é o JSON UTF-8 de `{publicState, privateState}` da
 * participação; `render`, o JSON de `PredictionRender` (o mesmo que `sampleRender` devolve).
 */
export interface Adapter {
  readonly engineId: EngineId
  readonly descriptor: AdapterPresentationDescriptor
  attach(context: LocalAdapterContext): Promise<void>
  collectInput(tick: number): readonly PlayerInput[]
  applyConfirmed(state: Uint8Array, effects: readonly ConfirmedEffect[]): void
  applyPredicted(render: Uint8Array): void
  detach(): void
}

const decoder = new TextDecoder()
const encoder = new TextEncoder()

function parseJson(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(decoder.decode(bytes))
  } catch {
    throw new PresentationError('STATE_INVALID', 'Estado recebido não é JSON.')
  }
}

/** Lê e valida a participação com os parsers gerados de Core. */
export function decodeParticipantState(bytes: Uint8Array): ParticipantState {
  return readParticipantState(parseJson(bytes))
}

/** Same boundary for a validated SDK delivery, without serializing through author prototypes. */
export function readParticipantState(value: unknown): ParticipantState {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const publicState = parsePublicStateShape(record.publicState)
  const privateState = parsePrivateStateShape(record.privateState)
  if (!publicState.ok || !privateState.ok)
    throw new PresentationError('STATE_INVALID', 'Estado confirmado fora do formato do kernel.')
  const pub = publicState.value
  const own = privateState.value
  if (
    pub.tick !== own.tick ||
    pub.revision !== own.revision ||
    !pub.players.includes(own.playerSlot) ||
    pub.seatEpochs.find((seat) => seat.playerSlot === own.playerSlot)?.epoch !== own.seatEpoch ||
    own.entities.some((entity) => entity.ownerSlot !== own.playerSlot)
  )
    throw new PresentationError(
      'STATE_INVALID',
      'Estado público e privado de participações diferentes.',
    )
  return { publicState: publicState.value, privateState: privateState.value }
}

export function decodePredictionRender(bytes: Uint8Array): PredictionRender {
  const render = parsePredictionRenderShape(parseJson(bytes))
  if (!render.ok)
    throw new PresentationError('STATE_INVALID', 'Render previsto fora do formato do kernel.')
  return render.value
}

export function encodeParticipantState(state: ParticipantState): Uint8Array {
  return encoder.encode(
    JSON.stringify({ publicState: state.publicState, privateState: state.privateState }),
  )
}

export function encodePredictionRender(render: PredictionRender): Uint8Array {
  return encoder.encode(JSON.stringify(render))
}
