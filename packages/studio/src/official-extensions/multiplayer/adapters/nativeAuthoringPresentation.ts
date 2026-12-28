/**
 * Vínculo nativo comum aos motores JavaScript (Etapa 3, decisão de 06/12/2026: o personagem que
 * a criança cria vira o jogador em todos os motores). É a mesma composição do Jogo 2D
 * (`game2dAuthoringPresentation.ts`), separada do motor: cada motor entrega a sua porta nativa
 * privada (`bind`, `follow`, `reset`, `dispose`) e a conversão da vista confirmada em pose.
 *
 * As referências nativas da criança são capacidades locais de apresentação, nunca autoridade
 * sobre a entidade. A identidade é provada pela porta do motor (WeakMap de nascimento), e
 * nenhuma coleção daqui alcança um método de protótipo autoral.
 */
import type {
  EngineId,
  EntityStateView,
  PlayerSlot,
  RulesArtifact,
} from '@sistemazero/core/multiplayer'
import type { AuthoringPresentation } from '@sistemazero/multiplayer-client/authoring'
import {
  type AuthorizedEntityView,
  authorizedView,
  type EngineRuntimeBridge,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  type RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'

/** O vínculo que a porta do motor devolve para um objeto nativo. */
export interface NativeEntityBinding<Pose> {
  apply(pose: Pose): void
  release(): void
  retire(): void
}

/** A porta privada do motor (variante Multiplayer do runtime). */
export interface NativeEnginePort<Entity, Pose> {
  bind(entity: Entity, onClosed?: () => void): NativeEntityBinding<Pose>
  follow(binding: NativeEntityBinding<Pose>): () => void
  reset(): void
  dispose(): void
}

/** O lado do anfitrião que a composição envolve (a ponte de réplicas do motor). */
export interface NativeAuthoringBase<E extends EngineId> extends EngineRuntimeBridge<E> {
  restart(): void
  stop(): void
  resume(): void
  clear(): void
  dispose(): void
}

export interface NativeAuthoringOptions<E extends EngineId, Entity, Pose> {
  readonly engineId: E
  readonly base: NativeAuthoringBase<E>
  readonly native: NativeEnginePort<Entity, Pose>
  readonly rules: RulesArtifact
  readonly ownSlot: PlayerSlot
  /** A pose nativa da vista confirmada; `null` enquanto o palco ainda não existe. */
  readonly pose: (view: AuthorizedEntityView) => Pose | null
  /** Liga e desliga os controles de toque do anfitrião junto com os controles da partida. */
  readonly onControlsActive?: (active: boolean) => void
  /**
   * O próprio motor encerra os vínculos da execução anterior no começo do recomeço (a porta
   * nativa recebe o recomeço por um gancho) e só avisa `restart` DEPOIS de o programa da criança
   * rodar de novo, quando ela já pode ter ligado o personagem da execução nova (Jogo 3D e Jogo 3D
   * Avançado). Nesses motores, o aviso não retira os vínculos que sobraram: eles são da execução
   * nova e voltam a ser apresentados pela reconciliação. O `restart` pedido pela partida também não
   * reinicia a porta: quem solta é o motor, e só se ele de fato recomeçar.
   */
  readonly restartEndsNativeBindings?: boolean
  /**
   * A vaga controla o personagem dela sem o vínculo da criança: na aventura do Jogo 2D Avançado
   * (MP-35) o herói de cada vaga é o da aventura, desenhado pela ponte, e o projeto não tem um
   * personagem para ligar com `usePlayerControls`. As teclas valem desde o começo da partida.
   */
  readonly controlsWithoutBinding?: boolean
}

interface Association<Entity, Pose> {
  readonly entity: Entity
  readonly state: EntityStateView
  readonly handle: LocalEntityHandle
  readonly binding: NativeEntityBinding<Pose>
  view: AuthorizedEntityView
  claimed: boolean
  stopCamera: (() => void) | null
}

export function createNativeAuthoringPresentation<E extends EngineId, Entity extends object, Pose>(
  options: NativeAuthoringOptions<E, Entity, Pose>,
): {
  runtime: NativeAuthoringBase<E>
  presentation: AuthoringPresentation<Entity>
  start(): void
  prepareFrame(): void
} {
  const { base, engineId, ownSlot } = options
  const native = options.native
  const bind = native.bind.bind(native)
  const follow = native.follow.bind(native)
  const closeNative = native.dispose.bind(native)
  const resetNative = native.reset.bind(native)
  const poseOf = options.pose
  const definitions = new Map(options.rules.entities.map((entity, index) => [entity.id, index]))
  Object.defineProperty(definitions, 'get', { value: definitions.get.bind(definitions) })
  const byEntityObject = new WeakMap<Entity, Association<Entity, Pose>>()
  const byEntity = new Map<number, Association<Entity, Pose>>()
  const lifecycle = new Set<(event: RuntimeLifecycleEvent) => void>()
  // Nenhum receptor destas coleções pode alcançar um método de protótipo autoral: os valores
  // carregam a capacidade privada de pose. Itera pelo forEach capturado, nunca por iterador.
  const getObject = byEntityObject.get.bind(byEntityObject),
    putObject = byEntityObject.set.bind(byEntityObject)
  const hasObject = byEntityObject.has.bind(byEntityObject),
    deleteObject = byEntityObject.delete.bind(byEntityObject)
  const getEntity = byEntity.get.bind(byEntity),
    putEntity = byEntity.set.bind(byEntity)
  const hasEntity = byEntity.has.bind(byEntity),
    deleteEntity = byEntity.delete.bind(byEntity)
  const eachEntity = byEntity.forEach.bind(byEntity)
  const addLifecycle = lifecycle.add.bind(lifecycle),
    deleteLifecycle = lifecycle.delete.bind(lifecycle)
  const clearLifecycle = lifecycle.clear.bind(lifecycle),
    eachLifecycle = lifecycle.forEach.bind(lifecycle)
  let state: ParticipantState | null = null
  let nextId = -1
  let selected: Association<Entity, Pose> | null = null
  let disposed = false
  let paused = false
  let started = false
  const onControlsActive = options.onControlsActive
    ? options.onControlsActive.bind(undefined)
    : () => {}
  let surfaceActive = false
  const unbound = options.controlsWithoutBinding === true
  function syncControls() {
    const active = started && !paused && !disposed && (selected !== null || unbound)
    if (active === surfaceActive) return
    surfaceActive = active
    onControlsActive(active)
  }

  function unavailable(
    message = 'Use um personagem ligado à sua participação nesta partida.',
  ): never {
    throw new PresentationError('STALE_HANDLE', message)
  }
  function live() {
    if (disposed) unavailable('A apresentação desta execução já terminou.')
  }
  function stopControls() {
    selected = null
    syncControls()
    // O caminho de parada do adaptador cancela comandos e entradas contínuas juntos.
    base.stop()
    if (started && !paused) base.resume()
  }
  function forget(association: Association<Entity, Pose>) {
    if (getEntity(association.state.entityId) !== association) return
    deleteEntity(association.state.entityId)
    deleteObject(association.entity)
    association.stopCamera?.()
    association.stopCamera = null
    if (selected === association) stopControls()
  }
  function retire(association: Association<Entity, Pose>) {
    forget(association)
    association.binding.retire()
  }
  function resolve(entity: Entity, own: boolean) {
    live()
    // A busca no WeakMap nunca avalia campos autorais, nem num proxy ou num objeto parecido.
    const association = getObject(entity)
    if (!association || getEntity(association.state.entityId) !== association) unavailable()
    if (own && association.state.ownerSlot !== ownSlot) unavailable()
    return association
  }
  function nativeHandle(handle: LocalEntityHandle): Association<Entity, Pose> | null {
    let found: Association<Entity, Pose> | null = null
    eachEntity((association) => {
      if (association.handle === handle) found = association
    })
    return found
  }
  function place(association: Association<Entity, Pose>, view: AuthorizedEntityView) {
    association.view = view
    const pose = poseOf(view)
    if (pose !== null) association.binding.apply(pose)
  }
  function clearNative(clearState = true) {
    eachEntity(retire)
    if (clearState) state = null
  }
  base.stop()
  const restartEndsNativeBindings = options.restartEndsNativeBindings === true
  const stopLifecycle = base.subscribeLifecycle((event) => {
    if (event === 'restart' && restartEndsNativeBindings)
      // A ponte refez as réplicas: o vínculo da execução nova é reivindicado de novo pelo
      // `createReplica` da reconciliação, em vez de ser retirado.
      eachEntity((association) => {
        association.claimed = false
      })
    else if (event !== 'stop') clearNative(event !== 'restart')
    eachLifecycle((listener) => {
      listener(event)
    })
  })
  const runtime: NativeAuthoringBase<E> = {
    ...base,
    validateState(next: ParticipantState) {
      live()
      base.validateState?.(next)
      if (next.privateState.playerSlot !== ownSlot)
        unavailable('A confirmação pertence a outra participação.')
      // A projeção canônica do SDK chega aqui antes da reconciliação e das funções da criança.
      eachEntity((association) => {
        const previous = association.state
        let current: EntityStateView | undefined
        for (let i = 0; i < next.publicState.entities.length; i++) {
          const candidate = next.publicState.entities[i]
          if (candidate?.entityId === previous.entityId) {
            current = candidate
            break
          }
        }
        if (
          !current ||
          current.generation !== previous.generation ||
          current.definitionId !== previous.definitionId ||
          current.ownerSlot !== previous.ownerSlot ||
          !current.playerBinding
        )
          retire(association)
      })
      state = next
    },
    findBoundEntity(entityId: number) {
      live()
      const association = getEntity(entityId)
      return association?.claimed ? association.handle : base.findBoundEntity(entityId)
    },
    createReplica(view: AuthorizedEntityView) {
      live()
      const association = getEntity(view.entityId)
      if (!association) return base.createReplica(view)
      if (association.claimed)
        throw new PresentationError(
          'ENTITY_ALREADY_BOUND',
          'O personagem já tem uma apresentação nesta partida.',
        )
      place(association, view)
      association.claimed = true
      return association.handle
    },
    applyReplica(handle: LocalEntityHandle, view: AuthorizedEntityView) {
      live()
      const association = nativeHandle(handle)
      if (!association) {
        if (handle.localId < 0) unavailable()
        return base.applyReplica(handle, view)
      }
      if (view.entityId !== association.state.entityId) unavailable()
      place(association, view)
    },
    removeReplica(handle: LocalEntityHandle) {
      live()
      const association = nativeHandle(handle)
      if (association) retire(association)
      else if (handle.localId < 0) unavailable()
      else base.removeReplica(handle)
    },
    subscribeInput(listener) {
      return base.subscribeInput((input) => {
        if (!disposed && started && !paused && (selected || unbound)) listener(input)
      })
    },
    subscribeLifecycle(listener) {
      live()
      addLifecycle(listener)
      return () => {
        deleteLifecycle(listener)
      }
    },
    stop() {
      if (!disposed) {
        paused = true
        syncControls()
        base.stop()
      }
    },
    resume() {
      if (!disposed) {
        paused = false
        syncControls()
        if (started) base.resume()
      }
    },
    restart() {
      live()
      // Nos motores que encerram os vínculos no próprio recomeço, quem solta é o motor, e só se
      // ele de fato recomeçar (um pedido recusado, por exemplo durante o carregamento, não solta).
      if (!restartEndsNativeBindings) resetNative()
      base.restart()
    },
    clear() {
      live()
      clearNative()
      base.clear()
    },
    dispose() {
      if (disposed) return
      disposed = true
      syncControls()
      try {
        clearNative()
      } finally {
        try {
          base.dispose()
        } finally {
          stopLifecycle()
          clearLifecycle()
          closeNative()
        }
      }
    },
  }
  const presentation: AuthoringPresentation<Entity> = {
    bindPlayer(entity, slot) {
      live()
      const confirmed = state
      let found: EntityStateView | undefined
      let matches = 0
      if (confirmed)
        for (let i = 0; i < confirmed.publicState.entities.length; i++) {
          const candidate = confirmed.publicState.entities[i]
          if (candidate?.playerBinding && candidate.ownerSlot === slot) {
            found = candidate
            matches++
          }
        }
      if (!confirmed || !found || matches !== 1)
        unavailable(
          matches
            ? 'Há mais de um personagem de jogador nas regras. Confira o vínculo.'
            : 'A partida ainda não tem um personagem para este jogador.',
        )
      if (hasEntity(found.entityId) || hasObject(entity))
        unavailable('Este personagem ou jogador já tem um vínculo na partida.')
      let association: Association<Entity, Pose> | null = null
      const binding = bind(entity, () => {
        if (association) forget(association)
      })
      try {
        const handle: LocalEntityHandle = Object.freeze({
          engineId,
          localId: nextId--,
          generation: found.generation,
        })
        const view = authorizedView(found, confirmed, definitions)
        association = {
          entity,
          state: found,
          handle,
          binding,
          view,
          claimed: false,
          stopCamera: null,
        }
        // Uma pose nativa recusada preserva a réplica sintética que já funciona.
        place(association, view)
        // A identidade nativa vem antes de soltar a réplica sintética correspondente. Uma
        // associação não reivindicada fica fora da reconciliação até o createReplica.
        const previous = base.findBoundEntity(found.entityId)
        if (previous) base.removeReplica(previous)
        putObject(entity, association)
        putEntity(found.entityId, association)
      } catch (error) {
        if (association) forget(association)
        binding.release()
        throw error
      }
    },
    usePlayerControls(entity) {
      const association = resolve(entity, true)
      stopControls()
      selected = association
      syncControls()
    },
    followPlayer(entity) {
      const association = resolve(entity, true)
      const stop = follow(association.binding)
      association.stopCamera?.()
      association.stopCamera = stop
    },
    dispose: runtime.dispose,
  }
  return {
    runtime,
    presentation,
    prepareFrame() {
      if (!disposed) eachEntity((association) => place(association, association.view))
    },
    start() {
      live()
      started = true
      syncControls()
      if (!paused) base.resume()
    },
  }
}
