/**
 * As checagens do harness de adaptadores (MP-33): o que todo adaptador precisa cumprir, comparando
 * o estado que o kernel entregou a cada vaga com a apresentação observada no motor.
 *
 * A apresentação é observada por fora do adaptador: um gravador em volta da ponte real (o que o
 * adaptador pediu) e em volta da API real do runtime (os sprites que de fato existem). Nada aqui
 * acrescenta método de inspeção ao produto.
 */
import type {
  EngineId,
  EntityStateView,
  PlayerSlot,
  PredictionRender,
  SharedValue,
} from '@sistemazero/core/multiplayer'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type EngineRuntimeBridge,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
} from '../../src/official-extensions/multiplayer/adapter-runtime-contract'

export const CHECK_NAMES = [
  'adapter-registered',
  'target-supported',
  'adapter-errors',
  'entity-binding',
  'entity-generation',
  'ownership',
  'spawn-despawn',
  'transform',
  'unique-effect',
  'private-isolation',
  'stale-reference',
  'concurrent-collect',
  'invalid-turn',
  // Valores `choice` e `entity-ref` pelo canal de ações: o válido muda o estado em todas as
  // telas; o inválido (opção que não existe, geração ou definição erradas) é recusado sem mudar nada.
  'action-values',
  'collision-authority',
  'reconnect',
  'pause',
  'reset',
  'room-closed',
  'dispose',
  'input',
  'solo-intact',
  'deterministic-replay',
  'immutable-world-reset',
  // Jogo 2D Avançado (MP-35): a trajetória do herói no kernel com a aventura compilada é a da
  // campanha individual, com as mesmas fases e entradas (`controllerParity.ts`).
  'controller-parity',
  // Alvo `pro` (MP-44): o projeto Pro convertido de verdade, antes dos cenários.
  'pro-descriptor',
  'pro-altered-copy',
  'pro-native-port',
  'pro-rules',
  // Alvo `web-export` (MP-50): a cópia exportada, sem cenários (`webExportTarget.ts`).
  'export-manifest',
  'export-source',
  'export-copy',
  'export-offline',
  'export-popup-blocked',
  'export-no-secret',
  'export-pro',
  'export-python-refused',
  'checks-complete',
] as const

/** As checagens que só o alvo `pro` exerce. */
export const PRO_TARGET_CHECKS = [
  'pro-descriptor',
  'pro-altered-copy',
  'pro-native-port',
  'pro-rules',
] as const satisfies readonly (typeof CHECK_NAMES)[number][]
export type CheckName = (typeof CHECK_NAMES)[number]

export interface AdapterCheck {
  readonly name: CheckName
  readonly scenario: string
  readonly passed: boolean
  /** A primeira falha observada (o que esperava e o que viu), ou `null`. */
  readonly detail: string | null
}

/** Livro das checagens: uma entrada por (checagem, cenário); a primeira falha fica. */
export class CheckLedger {
  private readonly entries = new Map<string, AdapterCheck>()

  pass(name: CheckName, scenario: string) {
    const key = `${scenario}\u0000${name}`
    if (!this.entries.has(key))
      this.entries.set(key, { name, scenario, passed: true, detail: null })
  }

  fail(name: CheckName, scenario: string, detail: string) {
    const key = `${scenario}\u0000${name}`
    const current = this.entries.get(key)
    if (current && !current.passed) return
    this.entries.set(key, { name, scenario, passed: false, detail })
  }

  expect(name: CheckName, scenario: string, ok: boolean, detail: () => string) {
    if (ok) this.pass(name, scenario)
    else this.fail(name, scenario, detail())
  }

  list(): AdapterCheck[] {
    return [...this.entries.values()].sort(
      (a, b) =>
        a.scenario.localeCompare(b.scenario) ||
        CHECK_NAMES.indexOf(a.name) - CHECK_NAMES.indexOf(b.name),
    )
  }
}

/** Native presentation observed outside the adapter; angle is always radians. */
export interface NativeReplica {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly angle?: number
  /** Real 3D transforms; mandatory in a 3D driver, never inferred from a 2D angle. */
  readonly z?: number
  readonly quaternion?: readonly [number, number, number, number]
  readonly color?: string
  readonly opacity?: number
}
export interface PresentationObservation {
  /** Collision entities rendered by the immutable world, rather than duplicate replica meshes. */
  readonly publishedWorld?: { readonly entities: ReadonlySet<number>; intact(): boolean }
  liveReplicas(): readonly NativeReplica[]
  liveSprites(): readonly NativeReplica[]
  lastReplica(): NativeReplica | null
  destroyed(entity: unknown): boolean
}
export interface PresentationHost extends EngineRuntimeBridge<EngineId> {
  stop(): void
  resume(): void
  restart(): void | Promise<void>
  clear(): void
  dispose(): void
}

interface RecordedHandle {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  /** Geração da entidade no kernel quando a réplica nasceu. */
  readonly kernelGeneration: number
  readonly sprite: NativeReplica | null
}

/** O que uma vaga pediu à ponte, gravado na passagem. */
export class SeatRecord {
  readonly handles = new Map<number, RecordedHandle>()
  readonly views = new Map<number, AuthorizedEntityView>()
  presented: string[] = []
  presentedKinds: ConfirmedEffect['kind'][] = []
  subscriptions = 0
  calls = 0

  /** Troca de sala ou de adaptador: os handles anteriores deixam de valer. */
  clearHandles() {
    this.handles.clear()
    this.views.clear()
  }

  resetEffects() {
    this.presented = []
    this.presentedKinds = []
  }
}

/**
 * Embrulha a ponte real para gravar o que o adaptador pede. O adaptador recebe ESTA ponte; o que
 * acontece de fato no runtime é visto pela `RuntimeObservation`.
 */
export function recordingBridge(
  host: PresentationHost,
  record: SeatRecord,
  observed: PresentationObservation,
  currentState: () => ParticipantState | null,
): EngineRuntimeBridge<EngineId> {
  const validateState = host.validateState?.bind(host)
  const generationOf = (entityId: number) =>
    currentState()?.publicState.entities.find((entity) => entity.entityId === entityId)
      ?.generation ?? -1
  // A ponte limpa as réplicas no restart do jogo: o gravador acompanha antes do adaptador.
  host.subscribeLifecycle((event) => {
    if (event === 'restart') record.clearHandles()
  })
  return {
    engineId: host.engineId,
    ...(validateState ? { validateState } : {}),
    findBoundEntity(entityId) {
      record.calls++
      return host.findBoundEntity(entityId)
    },
    createReplica(view) {
      record.calls++
      const handle = host.createReplica(view)
      record.handles.set(handle.localId, {
        handle,
        entityId: view.entityId,
        kernelGeneration: generationOf(view.entityId),
        sprite: observed.publishedWorld?.entities.has(view.entityId)
          ? null
          : observed.lastReplica(),
      })
      record.views.set(view.entityId, view)
      return handle
    },
    applyReplica(handle, view) {
      record.calls++
      host.applyReplica(handle, view)
      record.views.set(view.entityId, view)
    },
    removeReplica(handle) {
      record.calls++
      host.removeReplica(handle)
      record.handles.delete(handle.localId)
    },
    presentEffect(effect) {
      record.calls++
      record.presented.push(effect.effectId)
      record.presentedKinds.push(effect.kind)
      host.presentEffect(effect)
    },
    subscribeInput(listener) {
      record.calls++
      const stop = host.subscribeInput(listener)
      record.subscriptions++
      let open = true
      return () => {
        if (open) record.subscriptions--
        open = false
        stop()
      }
    },
    subscribeLifecycle(listener) {
      record.calls++
      const stop = host.subscribeLifecycle(listener)
      record.subscriptions++
      let open = true
      return () => {
        if (open) record.subscriptions--
        open = false
        stop()
      }
    },
  }
}

const scalar = (value: SharedValue): number | boolean | null =>
  typeof value === 'number' || typeof value === 'boolean'
    ? value
    : value.kind === 'choice'
      ? value.id
      : null

const EPSILON = 1e-6

export interface SeatSnapshot {
  readonly slot: PlayerSlot
  readonly state: ParticipantState
  readonly render: PredictionRender | null
  readonly record: SeatRecord
  readonly host: PresentationHost
  readonly observed: PresentationObservation
  readonly stage: { width: number; height: number }
  readonly definitions: ReadonlyMap<string, number>
  readonly descriptor: AdapterPresentationDescriptor
  /** `false`: a tela não mostra o giro (a camada do Raylib 3D); a posição continua conferida. */
  readonly rotationPresented?: boolean
}

/**
 * Confere uma vaga depois de apresentar um tick: réplicas, gerações, dono, transformação, privado
 * e autoridade da colisão (a moeda só some quando o kernel decide).
 */
export function inspectSeat(seat: SeatSnapshot, ledger: CheckLedger, scenario: string) {
  const at = `vaga ${seat.slot}, tick ${seat.state.publicState.tick}`
  const entities = seat.state.publicState.entities.filter((entity) =>
    seat.definitions.has(entity.definitionId),
  )
  const byEntity = new Map<number, RecordedHandle[]>()
  for (const handle of seat.record.handles.values()) {
    const list = byEntity.get(handle.entityId) ?? []
    list.push(handle)
    byEntity.set(handle.entityId, list)
  }

  const liveReplicas = seat.observed.liveReplicas().length
  const world = seat.observed.publishedWorld
  const visualEntities = entities.filter((entity) => !world?.entities.has(entity.entityId))
  if (world)
    ledger.expect(
      'immutable-world-reset',
      scenario,
      world.intact(),
      () => `${at}: o mundo publicado foi alterado ou perdido`,
    )
  const unbound = entities.filter((entity) => byEntity.get(entity.entityId)?.length !== 1)
  const orphan = [...byEntity.keys()].filter(
    (entityId) => !entities.some((entity) => entity.entityId === entityId),
  )
  const mismatched = entities.filter(
    (entity) =>
      seat.host.findBoundEntity(entity.entityId)?.localId !==
      byEntity.get(entity.entityId)?.[0]?.handle.localId,
  )
  ledger.expect(
    'entity-binding',
    scenario,
    !unbound.length &&
      !orphan.length &&
      !mismatched.length &&
      liveReplicas === visualEntities.length,
    () =>
      `${at}: ${entities.length} entidades e ${liveReplicas} réplicas vivas; sem réplica única: ` +
      `${unbound.map((e) => e.entityId).join(',') || '-'}; réplicas sem entidade: ` +
      `${orphan.join(',') || '-'}; ligação divergente: ${mismatched.map((e) => e.entityId).join(',') || '-'}`,
  )

  for (const entity of entities) {
    const handle = byEntity.get(entity.entityId)?.[0]
    const view = seat.record.views.get(entity.entityId)
    if (!handle || !view) continue
    ledger.expect(
      'entity-generation',
      scenario,
      handle.kernelGeneration === entity.generation,
      () =>
        `${at}: entidade ${entity.entityId} está na geração ${entity.generation}, ` +
        `mas a réplica nasceu na ${handle.kernelGeneration}`,
    )
    ledger.expect(
      'ownership',
      scenario,
      view.ownerSlot === entity.ownerSlot &&
        view.presentation.owned === (entity.ownerSlot === seat.slot),
      () =>
        `${at}: entidade ${entity.entityId} do jogador ${entity.ownerSlot} apresentada como ` +
        `do ${view.ownerSlot} (owned=${String(view.presentation.owned)})`,
    )
    inspectTransform(seat, entity, handle, ledger, scenario, at)
    inspectPrivate(seat, entity, view, ledger, scenario, at)
    const taken = entity.fields.find((field) => field.fieldId === 'taken')
    if (taken && handle.sprite) {
      const expected = taken.value === true ? 0 : 1
      ledger.expect(
        'collision-authority',
        scenario,
        handle.sprite.opacity === expected,
        () =>
          `${at}: moeda ${entity.entityId} com taken=${String(taken.value)} no kernel e ` +
          `opacidade ${String(handle.sprite?.opacity)} na tela`,
      )
    }
  }
}

function inspectTransform(
  seat: SeatSnapshot,
  entity: EntityStateView,
  handle: RecordedHandle,
  ledger: CheckLedger,
  scenario: string,
  at: string,
) {
  const sprite = handle.sprite
  if (!sprite) return
  const predicted = seat.render?.entities.find(
    (item) => item.entityId === entity.entityId && item.generation === entity.generation,
  )
  const position = predicted?.position ?? entity.position
  const rotation = predicted?.rotation ?? entity.rotation
  if (seat.descriptor.dimension === '3d') {
    const scale = seat.descriptor.unitsPerKernelUnit
    const q = sprite.quaternion
    const matches =
      q !== undefined &&
      Math.min(
        Math.max(...q.map((value, axis) => Math.abs(value - rotation[axis]!))),
        Math.max(...q.map((value, axis) => Math.abs(value + rotation[axis]!))),
      ) < EPSILON
    // Sem giro na tela, nenhum giro pode aparecer: um quaternion ali seria inventado pela tela.
    const rotation3d = seat.rotationPresented === false ? q === undefined : matches
    ledger.expect(
      'transform',
      scenario,
      Math.abs(sprite.x - position[0] * scale) < EPSILON &&
        Math.abs(sprite.y - position[1] * scale) < EPSILON &&
        sprite.z !== undefined &&
        Math.abs(sprite.z - position[2] * scale) < EPSILON &&
        rotation3d,
      () => `${at}: entidade ${entity.entityId}, posição 3D ou quaternion diverge do kernel`,
    )
    return
  }
  // Conversão declarada no descritor do adaptador, recalculada aqui sem usar o código da ponte.
  const { unitsPerKernelUnit: scale, origin, verticalAxis } = seat.descriptor
  const flip = verticalAxis === 'y-down' ? -1 : 1
  const expectedX =
    (origin === 'stage-center' ? seat.stage.width / 2 : 0) + position[0] * scale - sprite.w / 2
  const expectedY =
    (origin === 'stage-center' ? seat.stage.height / 2 : 0) +
    flip * position[1] * scale -
    sprite.h / 2
  const expectedAngle = flip * 2 * Math.atan2(rotation[2], rotation[3])
  const full = 2 * Math.PI
  const turn = ((((sprite.angle ?? 0) - expectedAngle) % full) + full) % full
  const angleError = Math.min(turn, full - turn)
  // Sem giro na tela (o rumo da tartaruga é o caminho dela), nenhum ângulo pode ser declarado.
  const angleOk =
    seat.rotationPresented === false ? sprite.angle === undefined : angleError < EPSILON
  ledger.expect(
    'transform',
    scenario,
    Math.abs(sprite.x - expectedX) < EPSILON && Math.abs(sprite.y - expectedY) < EPSILON && angleOk,
    () =>
      `${at}: entidade ${entity.entityId} em (${sprite.x}, ${sprite.y}) px e ${sprite.angle} rad; ` +
      `o kernel ${predicted ? 'previu' : 'confirmou'} (${expectedX}, ${expectedY}) px e ` +
      `${expectedAngle} rad`,
  )
}

function inspectPrivate(
  seat: SeatSnapshot,
  entity: EntityStateView,
  view: AuthorizedEntityView,
  ledger: CheckLedger,
  scenario: string,
  at: string,
) {
  const shown = Object.entries(view.presentation).filter(([key]) => key.startsWith('private.'))
  if (entity.ownerSlot !== seat.slot) {
    ledger.expect(
      'private-isolation',
      scenario,
      shown.length === 0,
      () =>
        `${at}: a janela mostra ${shown.map(([k]) => k).join(',')} da entidade ` +
        `${entity.entityId}, que é do jogador ${entity.ownerSlot}`,
    )
    return
  }
  const own = seat.state.privateState.entities.find(
    (item) => item.entityId === entity.entityId && item.generation === entity.generation,
  )
  const expected = new Map<string, number | boolean>()
  for (const field of own?.fields ?? []) {
    const value = scalar(field.value)
    if (value !== null) expected.set(`private.${field.fieldId}`, value)
  }
  ledger.expect(
    'private-isolation',
    scenario,
    shown.length === expected.size && shown.every(([key, value]) => expected.get(key) === value),
    () =>
      `${at}: privado da própria entidade ${entity.entityId} difere do kernel ` +
      `(${JSON.stringify(Object.fromEntries(shown))} contra ${JSON.stringify(Object.fromEntries(expected))})`,
  )
}

/** Efeitos: nenhum apresentado duas vezes; ao fim do cenário, nenhum faltando. */
export function inspectEffects(
  slot: PlayerSlot,
  record: SeatRecord,
  seen: ReadonlySet<string>,
  ledger: CheckLedger,
  scenario: string,
  final: boolean,
) {
  const counts = new Map<string, number>()
  for (const id of record.presented) counts.set(id, (counts.get(id) ?? 0) + 1)
  const repeated = [...counts].filter(([, count]) => count > 1)
  ledger.expect(
    'unique-effect',
    scenario,
    repeated.length === 0,
    () =>
      `vaga ${slot}: efeitos apresentados mais de uma vez: ` +
      repeated
        .slice(0, 5)
        .map(([id, count]) => `${id}×${count}`)
        .join(', '),
  )
  if (!final) return
  const missing = [...seen].filter((id) => !counts.has(id))
  ledger.expect(
    'unique-effect',
    scenario,
    missing.length === 0,
    () => `vaga ${slot}: efeitos confirmados sem apresentação: ${missing.slice(0, 5).join(', ')}`,
  )
}

/** Uma chamada do adaptador: erro tipado de handle antigo vira `stale-reference`. */
export function guarded(ledger: CheckLedger, scenario: string, label: string, run: () => void) {
  try {
    run()
    return true
  } catch (error) {
    if (error instanceof PresentationError && error.code === 'STALE_HANDLE')
      ledger.fail('stale-reference', scenario, `${label}: ${error.message}`)
    else
      ledger.fail(
        'adapter-errors',
        scenario,
        `${label}: ${error instanceof Error ? error.message : String(error)}`,
      )
    return false
  }
}

/** Retrato estável da apresentação (para o hash de estado). */
export function presentationPicture(record: SeatRecord) {
  return [...record.handles.values()]
    .map((handle) => [
      handle.entityId,
      handle.kernelGeneration,
      Math.round((handle.sprite?.x ?? Number.NaN) * 1000) / 1000,
      Math.round((handle.sprite?.y ?? Number.NaN) * 1000) / 1000,
      handle.sprite?.opacity ?? null,
      handle.sprite?.color ?? null,
    ])
    .sort((a, b) => Number(a[0]) - Number(b[0]))
}
