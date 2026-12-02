/**
 * Adaptadores PROPOSITALMENTE defeituosos (fixtures negativas da MP-33). Provam que o harness pega
 * efeito duplicado, estado privado indevido, referência antiga e descarte incompleto.
 *
 * Só os testes do harness importam este arquivo. O runner `test:multiplayer-adapters` não o
 * alcança e recusa qualquer pedido de fixture: um defeituoso nunca vira evidência oficial.
 */
import type { MultiplayerMode } from '@sistemazero/core/multiplayer'
import type {
  Adapter,
  AuthorizedEntityView,
  Game2dRuntimeBridge,
  LocalEntityHandle,
  RuntimeLifecycleEvent,
} from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { bunEnvironment } from './adapter-harness'
import { type AdapterEvidence, runAdapterVerification } from './harness-core'

export type FixtureAdapterName =
  | 'duplicates-effect-and-leaks'
  | 'leaks-private-state'
  | 'keeps-stale-references'
  | 'incomplete-dispose'

/** Apresenta todo efeito que chega, sem lembrar o que já mostrou, e não sai no `detach`. */
function duplicatesEffectAndLeaks(bridge: Game2dRuntimeBridge): Adapter {
  const real = createGame2dAdapter(bridge)
  return {
    ...real,
    applyConfirmed(state, effects) {
      real.applyConfirmed(state, [])
      for (const effect of effects) bridge.presentEffect(effect)
    },
    detach() {
      // Esquece réplicas e assinaturas.
    },
  }
}

/** Um cache de campos privados compartilhado entre TODAS as instâncias (o erro clássico). */
const sharedPrivateCache = new Map<number, Record<string, number | boolean>>()
function leaksPrivateState(bridge: Game2dRuntimeBridge): Adapter {
  const leak = (view: AuthorizedEntityView): AuthorizedEntityView => {
    const own = Object.fromEntries(
      Object.entries(view.presentation).filter(([key]) => key.startsWith('private.')),
    )
    if (Object.keys(own).length) sharedPrivateCache.set(view.entityId, own)
    return {
      ...view,
      presentation: { ...view.presentation, ...sharedPrivateCache.get(view.entityId) },
    }
  }
  return createGame2dAdapter({
    ...bridge,
    createReplica: (view) => bridge.createReplica(leak(view)),
    applyReplica: (handle, view) => bridge.applyReplica(handle, leak(view)),
  })
}

/** Não escuta o restart do jogo: segue usando os handles da execução anterior. */
function keepsStaleReferences(bridge: Game2dRuntimeBridge): Adapter {
  // A broken engine association cache also survives the restart. Without this defect,
  // the shared adapter can recover by asking the real bridge for its current binding.
  const staleBindings = new Map<number, LocalEntityHandle>()
  return createGame2dAdapter({
    ...bridge,
    createReplica(view) {
      const handle = bridge.createReplica(view)
      staleBindings.set(view.entityId, handle)
      return handle
    },
    findBoundEntity: (id) => staleBindings.get(id) ?? bridge.findBoundEntity(id),
    subscribeLifecycle: (listener) =>
      bridge.subscribeLifecycle((event: RuntimeLifecycleEvent) => {
        if (event !== 'restart') listener(event)
      }),
  })
}

/** Remove as réplicas, mas esquece de cancelar as assinaturas de entrada e de ciclo. */
function incompleteDispose(bridge: Game2dRuntimeBridge): Adapter {
  return createGame2dAdapter({
    ...bridge,
    subscribeInput: (listener) => {
      bridge.subscribeInput(listener)
      return () => {}
    },
    subscribeLifecycle: (listener) => {
      bridge.subscribeLifecycle(listener)
      return () => {}
    },
  })
}

export const FIXTURE_ADAPTERS: Readonly<
  Record<FixtureAdapterName, (bridge: Game2dRuntimeBridge) => Adapter>
> = {
  'duplicates-effect-and-leaks': duplicatesEffectAndLeaks,
  'leaks-private-state': leaksPrivateState,
  'keeps-stale-references': keepsStaleReferences,
  'incomplete-dispose': incompleteDispose,
}

/** Injeta um adaptador defeituoso de fixture no lugar do oficial. */
export async function verifyFixtureAdapter(
  name: FixtureAdapterName,
  options: { mode?: MultiplayerMode; scenarios?: readonly string[] } = {},
): Promise<AdapterEvidence> {
  sharedPrivateCache.clear()
  return runAdapterVerification({
    engineId: 'game-2d',
    mode: options.mode ?? 'cooperative',
    target: 'browser',
    adapter: { name: `fixture:${name}`, create: FIXTURE_ADAPTERS[name] },
    environment: await bunEnvironment(),
    scenarios: options.scenarios,
  })
}
