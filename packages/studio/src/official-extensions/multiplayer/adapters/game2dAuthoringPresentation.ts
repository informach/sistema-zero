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
  claimed: boolean
  stopCamera: (() => void) | null
}

export function createGame2dAuthoringPresentation(
  base: Game2dRuntimeHost,
  native: GameTwoDNativePresentation,
  options: Pick<Game2dBridgeOptions, 'api' | 'appearance'> & { readonly rules: RulesArtifact },
  ownSlot: PlayerSlot,
): {
  runtime: Game2dRuntimeHost
  presentation: AuthoringPresentation<GameTwoDSprite>
  start(): void
} {
  const bind = native.bind.bind(native)
  const follow = native.follow.bind(native)
  const closeNative = native.dispose.bind(native)
  const resetNative = native.reset.bind(native)
  const stageWidth = options.api.stageWidth.bind(options.api)
  const stageHeight = options.api.stageHeight.bind(options.api)
  const appearance = options.appearance.map((entry) => ({ ...entry }))
  const definitions = new Map(options.rules.entities.map((entity, index) => [entity.id, index]))
  const bySprite = new WeakMap<GameTwoDSprite, Association>()
  const byEntity = new Map<number, Association>()
  const lifecycle = new Set<(event: RuntimeLifecycleEvent) => void>()
  let state: ParticipantState | null = null
  let nextId = -1
  let selected: Association | null = null
  let disposed = false
  let paused = false
  let started = false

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
    // The adapter's stop path cancels discrete commands and continuous/pulse input together.
    base.stop()
    if (started && !paused) base.resume()
  }
  function forget(association: Association) {
    if (byEntity.get(association.entity.entityId) !== association) return
    byEntity.delete(association.entity.entityId)
    bySprite.delete(association.sprite)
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
    const association = bySprite.get(sprite)
    if (!association || byEntity.get(association.entity.entityId) !== association) unavailable()
    if (own && association.entity.ownerSlot !== ownSlot) unavailable()
    return association
  }
  function nativeHandle(handle: LocalEntityHandle) {
    for (const association of byEntity.values())
      if (association.handle === handle) return association
    return null
  }
  function place(association: Association, view: AuthorizedEntityView) {
    const kind = view.presentation.kind
    const size = typeof kind === 'number' ? appearance[kind] : undefined
    if (!size) unavailable('O personagem não tem uma aparência aprovada.')
    const position = game2dSpritePosition(
      GAME_2D_PRESENTATION,
      { width: stageWidth(), height: stageHeight() },
      size,
      view.position,
    )
    association.binding.apply({
      ...position,
      w: size.w,
      h: size.h,
      angle: game2dSpriteAngle(GAME_2D_PRESENTATION, view.rotation),
    })
  }
  function clearNative(clearState = true) {
    for (const association of [...byEntity.values()]) retire(association)
    if (clearState) state = null
  }
  base.stop()
  const stopLifecycle = base.subscribeLifecycle((event) => {
    if (event !== 'stop') clearNative(event !== 'restart')
    for (const listener of [...lifecycle]) listener(event)
  })
  const runtime: Game2dRuntimeHost = {
    ...base,
    validateState(next) {
      live()
      base.validateState?.(next)
      if (next.privateState.playerSlot !== ownSlot)
        unavailable('A confirmação pertence a outra participação.')
      // A canonical SDK projection reaches here before reconcile and before author callbacks.
      for (const association of [...byEntity.values()]) {
        const previous = association.entity
        const current = next.publicState.entities.find(
          (entity) => entity.entityId === previous.entityId,
        )
        if (
          !current ||
          current.generation !== previous.generation ||
          current.definitionId !== previous.definitionId ||
          current.ownerSlot !== previous.ownerSlot ||
          !current.playerBinding
        )
          retire(association)
      }
      state = next
    },
    findBoundEntity(entityId) {
      live()
      const association = byEntity.get(entityId)
      return association?.claimed ? association.handle : base.findBoundEntity(entityId)
    },
    createReplica(view) {
      live()
      const association = byEntity.get(view.entityId)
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
      lifecycle.add(listener)
      return () => {
        lifecycle.delete(listener)
      }
    },
    stop() {
      if (!disposed) {
        paused = true
        base.stop()
      }
    },
    resume() {
      if (!disposed) {
        paused = false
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
      try {
        clearNative()
      } finally {
        try {
          base.dispose()
        } finally {
          stopLifecycle()
          lifecycle.clear()
          closeNative()
        }
      }
    },
  }
  const presentation: AuthoringPresentation<GameTwoDSprite> = {
    bindPlayer(sprite, slot) {
      live()
      const confirmed = state
      const candidates =
        confirmed?.publicState.entities.filter(
          (entity) => entity.playerBinding && entity.ownerSlot === slot,
        ) ?? []
      const entity = candidates[0]
      if (!confirmed || !entity || candidates.length !== 1)
        unavailable(
          candidates.length
            ? 'Há mais de um personagem de jogador nas regras. Confira o vínculo.'
            : 'A partida ainda não tem um personagem para este jogador.',
        )
      if (byEntity.has(entity.entityId) || bySprite.has(sprite))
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
        association = { sprite, entity, handle, binding, claimed: false, stopCamera: null }
        // A refused native pose must preserve the working synthetic replica.
        place(association, authorizedView(entity, confirmed, definitions))
        // Establish the native identity before releasing the corresponding synthetic replica.
        // An unclaimed association remains invisible to adapter reconciliation until createReplica.
        const previous = base.findBoundEntity(entity.entityId)
        if (previous) base.removeReplica(previous)
        bySprite.set(sprite, association)
        byEntity.set(entity.entityId, association)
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
    start() {
      live()
      started = true
      if (!paused) base.resume()
    },
  }
}
