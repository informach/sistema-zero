/**
 * Adaptador do Jogo 2D (trecho da MP-34 usado pelo harness da MP-33).
 *
 * Traduz o estado confirmado e previsto de UMA participação em réplicas da ponte do motor e
 * devolve a entrada do jogador. Não roda física, colisão nem regra: a moeda some quando o kernel
 * diz `taken`, o herói fica onde o kernel (ou a previsão do kernel) o colocou.
 *
 * - reconcilia por `(entityId, generation)` do kernel: nova geração é outra réplica;
 * - efeitos confirmados são apresentados uma única vez por `effectId` enquanto estiver ligado
 *   (a sala reenviando a mesma janela de efeitos ou um snapshot duplicado não repete nada);
 * - no restart da execução (avisado pela ponte), recria as réplicas do último estado confirmado;
 * - `detach` remove as réplicas e cancela as assinaturas.
 */
import type { PlayerInput, PlayerSlot } from '@sistemazero/core/multiplayer'
import {
  type Adapter,
  type AdapterPresentationDescriptor,
  authorizedView,
  type ConfirmedEffect,
  decodeParticipantState,
  decodePredictionRender,
  type Game2dRuntimeBridge,
  type LocalAdapterContext,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  type Unsubscribe,
} from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'

export const GAME_2D_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'game-2d',
  dimension: '2d',
  unitsPerKernelUnit: 12,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})

/** Quantos `effectId` o adaptador lembra; a sala reenvia no máximo os 50 mais recentes. */
const PRESENTED_EFFECT_MEMORY = 1024

interface Bound {
  readonly generation: number
  readonly handle: LocalEntityHandle
}

interface RulesShape {
  dimension?: unknown
  entities?: readonly { id?: unknown }[]
}

export function createGame2dAdapter(runtime: Game2dRuntimeBridge): Adapter {
  let attached = false
  let slot: PlayerSlot = 1
  let definitionIndex = new Map<string, number>()
  const bound = new Map<number, Bound>()
  const presented = new Set<string>()
  let last: ParticipantState | null = null
  let queued: PlayerInput[] = []
  let seq = 0
  let movementAction: string | null = null
  let movementPulse: PlayerInput | null = null
  let subscriptions: Unsubscribe[] = []

  const ensureAttached = () => {
    if (!attached)
      throw new PresentationError('DETACHED', 'O adaptador do Jogo 2D não está ligado.')
  }

  function remember(effectId: string) {
    presented.add(effectId)
    if (presented.size > PRESENTED_EFFECT_MEMORY) {
      const oldest = presented.values().next().value
      if (oldest !== undefined) presented.delete(oldest)
    }
  }

  function reconcile(state: ParticipantState) {
    const seen = new Set<number>()
    for (const entity of state.publicState.entities) {
      if (!definitionIndex.has(entity.definitionId)) continue
      seen.add(entity.entityId)
      const view = authorizedView(entity, state, definitionIndex)
      const current = bound.get(entity.entityId)
      if (current && current.generation === entity.generation) {
        runtime.applyReplica(current.handle, view)
        continue
      }
      if (current) runtime.removeReplica(current.handle)
      bound.set(entity.entityId, {
        generation: entity.generation,
        handle: runtime.createReplica(view),
      })
    }
    for (const [entityId, current] of [...bound]) {
      if (seen.has(entityId)) continue
      runtime.removeReplica(current.handle)
      bound.delete(entityId)
    }
  }

  function onLifecycle(event: 'stop' | 'restart' | 'dispose') {
    // Na pausa a ponte já soltou as teclas: a entrada zero fica na fila para o kernel parar o
    // personagem quando a sala voltar (descartá-la deixaria o último movimento valendo).
    if (event === 'stop') {
      movementPulse = null
      return
    }
    // Os handles morreram com a execução anterior (restart) ou com a ponte (dispose).
    bound.clear()
    if (event === 'restart' && last) reconcile(last)
    if (event === 'dispose') release()
  }

  function release() {
    for (const unsubscribe of subscriptions) unsubscribe()
    subscriptions = []
    queued = []
    movementPulse = null
    attached = false
  }

  return {
    engineId: 'game-2d',
    descriptor: GAME_2D_PRESENTATION,
    async attach(context: LocalAdapterContext) {
      if (attached) throw new PresentationError('DETACHED', 'O adaptador já está ligado.')
      const rules = (context.rules ?? {}) as RulesShape
      if (rules.dimension !== '2d' || !Array.isArray(rules.entities))
        throw new PresentationError('ENGINE_MISMATCH', 'O Jogo 2D só apresenta regras 2D.')
      definitionIndex = new Map(
        rules.entities.flatMap((entity, index) =>
          typeof entity.id === 'string' ? [[entity.id, index] as const] : [],
        ),
      )
      slot = context.playerSlot
      movementAction = simulatorControls(context.rules).movement?.action ?? null
      attached = true
      try {
        subscriptions.push(
          runtime.subscribeInput((input) => {
            if (!attached) return
            if (input.action === movementAction && input.values.some((value) => value !== 0))
              movementPulse = input
            // Movimento contínuo: vale o mais recente; botões entram todos, na ordem.
            const movementIndex =
              input.action === movementAction
                ? queued.findIndex((pending) => pending.action === movementAction)
                : -1
            if (movementIndex >= 0) queued[movementIndex] = input
            else queued.push(input)
          }),
        )
        subscriptions.push(runtime.subscribeLifecycle(onLifecycle))
      } catch (error) {
        release()
        throw error
      }
    },
    collectInput(tick) {
      ensureAttached()
      const pending = queued
      queued = []
      const index = pending.findIndex((input) => input.action === movementAction)
      const latest = pending[index]
      if (latest && movementPulse && latest.values.every((value) => value === 0)) {
        // A complete press/release between ticks still gets one simulation tick.
        // The release remains queued for the next tick so velocity cannot stick.
        pending[index] = movementPulse
        queued.push(latest)
      }
      movementPulse = null
      const inputs = pending.map((input) => ({ ...input, seq: ++seq, tick }))
      return inputs
    },
    applyConfirmed(state, effects: readonly ConfirmedEffect[]) {
      ensureAttached()
      const decoded = decodeParticipantState(state)
      if (decoded.privateState.playerSlot !== slot)
        throw new PresentationError('STATE_INVALID', 'Estado de outra participação.')
      last = decoded
      reconcile(decoded)
      for (const effect of effects) {
        if (presented.has(effect.effectId)) continue
        if (effect.recipient !== null && effect.recipient !== slot) continue
        remember(effect.effectId)
        runtime.presentEffect(effect)
      }
    },
    applyPredicted(render) {
      ensureAttached()
      if (!last) return
      const decoded = decodePredictionRender(render)
      const byId = new Map(last.publicState.entities.map((entity) => [entity.entityId, entity]))
      for (const predicted of decoded.entities) {
        const entity = byId.get(predicted.entityId)
        const current = bound.get(predicted.entityId)
        if (!entity || !current || current.generation !== predicted.generation) continue
        const view = authorizedView(entity, last, definitionIndex)
        runtime.applyReplica(current.handle, {
          ...view,
          position: [predicted.position[0], predicted.position[1], predicted.position[2]],
          rotation: [
            predicted.rotation[0],
            predicted.rotation[1],
            predicted.rotation[2],
            predicted.rotation[3],
          ],
        })
      }
    },
    detach() {
      if (!attached) return
      for (const current of bound.values()) {
        try {
          runtime.removeReplica(current.handle)
        } catch (error) {
          // A ponte já descartada ou reiniciada não tem mais o que remover.
          if (!(error instanceof PresentationError)) throw error
        }
      }
      bound.clear()
      presented.clear()
      last = null
      release()
    },
  }
}
