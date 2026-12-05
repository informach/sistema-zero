/** Native author references are local presentation capabilities, never entity authority. */
import type { EntityStateView, PlayerSlot, RulesArtifact } from '@sistemazero/core/multiplayer'
import type { AuthoringPresentation } from '@sistemazero/multiplayer-client/authoring'
import type {
  GameTwoDNativePresentation,
  GameTwoDNativeSpriteBinding,
  GameTwoDSprite,
} from '../../game-2d/runtimeContract'
import {
  type AuthorizedEntityView,
  authorizedView,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  type RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import { GAME_2D_PRESENTATION } from './game2d'
import {
  type Game2dBridgeOptions,
  type Game2dRuntimeHost,
  game2dSpriteAngle,
  game2dSpritePosition,
} from './game2dRuntimeBridge'

interface Association {
  readonly sprite: GameTwoDSprite
  readonly entity: EntityStateView
  readonly handle: LocalEntityHandle
  readonly binding: GameTwoDNativeSpriteBinding
  view: AuthorizedEntityView
  claimed: boolean
  stopCamera: (() => void) | null
}

export function createGame2dAuthoringPresentation(
  base: Game2dRuntimeHost,
  native: GameTwoDNativePresentation,
  options: Pick<Game2dBridgeOptions, 'api' | 'appearance' | 'presentation' | 'onControlsActive'> & {
    readonly rules: RulesArtifact
  },
  ownSlot: PlayerSlot,
): {
  runtime: Game2dRuntimeHost
  presentation: AuthoringPresentation<GameTwoDSprite>
  start(): void
  prepareFrame(): void
} {
  const bind = native.bind.bind(native)
  const follow = native.follow.bind(native)
  const closeNative = native.dispose.bind(native)
  const resetNative = native.reset.bind(native)
  const stageWidth = options.api.stageWidth.bind(options.api)
  const stageHeight = options.api.stageHeight.bind(options.api)
  const readStage = options.presentation?.stageSize.bind(options.presentation)
  const appearance = options.appearance.map((entry) => ({ ...entry }))
  const definitions = new Map(options.rules.entities.map((entity, index) => [entity.id, index]))
  Object.defineProperty(definitions, 'get', { value: definitions.get.bind(definitions) })
  const bySprite = new WeakMap<GameTwoDSprite, Association>()
  const byEntity = new Map<number, Association>()
  const lifecycle = new Set<(event: RuntimeLifecycleEvent) => void>()
  // None of these collection receivers may reach an authored prototype method: their values
  // include the private native pose capability. Iterate via captured forEach, not a mutable
  // iterator prototype, and never pass an association through an authored array method.
  const getSprite = bySprite.get.bind(bySprite),
    putSprite = bySprite.set.bind(bySprite)
  const hasSprite = bySprite.has.bind(bySprite),
    deleteSprite = bySprite.delete.bind(bySprite)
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
  let selected: Association | null = null
  let disposed = false
  let paused = false
  let started = false
  const onControlsActive = options.onControlsActive
    ? options.onControlsActive.bind(undefined)
    : () => {}
  let surfaceActive = false
  function syncControls() {
    const active = started && !paused && !disposed && selected !== null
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
    // The adapter's stop path cancels discrete commands and continuous/pulse input together.
    base.stop()
    if (started && !paused) base.resume()
  }
  function forget(association: Association) {
    if (getEntity(association.entity.entityId) !== association) return
    deleteEntity(association.entity.entityId)
    deleteSprite(association.sprite)
    association.stopCamera?.()
    association.stopCamera = null
    if (selected === association) stopControls()
  }
  function retire(association: Association) {
    forget(association)
    association.binding.retire()
  }
  function resolve(sprite: GameTwoDSprite, own: boolean) {
    live()
    // WeakMap lookup never evaluates author fields, including on a proxy or lookalike.
    const association = getSprite(sprite)
    if (!association || getEntity(association.entity.entityId) !== association) unavailable()
    if (own && association.entity.ownerSlot !== ownSlot) unavailable()
    return association
  }
  function nativeHandle(handle: LocalEntityHandle): Association | null {
    let found: Association | null = null
    eachEntity((association) => {
      if (association.handle === handle) found = association
    })
    return found
  }
  function place(association: Association, view: AuthorizedEntityView) {
    const kind = view.presentation.kind
    const size = typeof kind === 'number' ? appearance[kind] : undefined
    if (!size) unavailable('O personagem não tem uma aparência aprovada.')
    association.view = view
    const stage = readStage ? readStage() : { width: stageWidth(), height: stageHeight() }
    if (!stage) return
    const position = game2dSpritePosition(GAME_2D_PRESENTATION, stage, size, view.position)
    association.binding.apply({
      ...position,
      w: size.w,
      h: size.h,
      angle: game2dSpriteAngle(GAME_2D_PRESENTATION, view.rotation),
    })
  }
  function clearNative(clearState = true) {
    eachEntity(retire)
    if (clearState) state = null
  }
  base.stop()
  const stopLifecycle = base.subscribeLifecycle((event) => {
    if (event !== 'stop') clearNative(event !== 'restart')
    eachLifecycle((listener) => {
      listener(event)
    })
  })
  const runtime: Game2dRuntimeHost = {
    ...base,
    validateState(next) {
      live()
      base.validateState?.(next)
      if (next.privateState.playerSlot !== ownSlot)
        unavailable('A confirmação pertence a outra participação.')
      // A canonical SDK projection reaches here before reconcile and before author callbacks.
      eachEntity((association) => {
        const previous = association.entity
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
    findBoundEntity(entityId) {
      live()
      const association = getEntity(entityId)
      return association?.claimed ? association.handle : base.findBoundEntity(entityId)
    },
    createReplica(view) {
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
    applyReplica(handle, view) {
      live()
      const association = nativeHandle(handle)
      if (!association) {
        if (handle.localId < 0) unavailable()
        return base.applyReplica(handle, view)
      }
      if (view.entityId !== association.entity.entityId) unavailable()
      place(association, view)
    },
    removeReplica(handle) {
      live()
      const association = nativeHandle(handle)
      if (association) retire(association)
      else if (handle.localId < 0) unavailable()
      else base.removeReplica(handle)
    },
    subscribeInput(listener) {
      return base.subscribeInput((input) => {
        if (!disposed && started && !paused && selected) listener(input)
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
      resetNative()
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
  const presentation: AuthoringPresentation<GameTwoDSprite> = {
    bindPlayer(sprite, slot) {
      live()
      const confirmed = state
      let entity: EntityStateView | undefined
      let matches = 0
      if (confirmed)
        for (let i = 0; i < confirmed.publicState.entities.length; i++) {
          const candidate = confirmed.publicState.entities[i]
          if (candidate?.playerBinding && candidate.ownerSlot === slot) {
            entity = candidate
            matches++
          }
        }
      if (!confirmed || !entity || matches !== 1)
        unavailable(
          matches
            ? 'Há mais de um personagem de jogador nas regras. Confira o vínculo.'
            : 'A partida ainda não tem um personagem para este jogador.',
        )
      if (hasEntity(entity.entityId) || hasSprite(sprite))
        unavailable('Este personagem ou jogador já tem um vínculo na partida.')
      let association: Association | null = null
      const binding = bind(sprite, () => {
        if (association) forget(association)
      })
      try {
        const handle: LocalEntityHandle = Object.freeze({
          engineId: 'game-2d',
          localId: nextId--,
          generation: entity.generation,
        })
        association = {
          sprite,
          entity,
          handle,
          binding,
          view: authorizedView(entity, confirmed, definitions),
          claimed: false,
          stopCamera: null,
        }
        // A refused native pose must preserve the working synthetic replica.
        place(association, authorizedView(entity, confirmed, definitions))
        // Establish the native identity before releasing the corresponding synthetic replica.
        // An unclaimed association remains invisible to adapter reconciliation until createReplica.
        const previous = base.findBoundEntity(entity.entityId)
        if (previous) base.removeReplica(previous)
        putSprite(sprite, association)
        putEntity(entity.entityId, association)
      } catch (error) {
        if (association) forget(association)
        binding.release()
        throw error
      }
    },
    usePlayerControls(sprite) {
      const association = resolve(sprite, true)
      stopControls()
      selected = association
      syncControls()
    },
    followPlayer(sprite) {
      const association = resolve(sprite, true)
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
