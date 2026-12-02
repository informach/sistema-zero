/**
 * Adaptador do Jogo 2D Avançado (MP-35).
 *
 * Traduz o estado confirmado e previsto de UMA participação em réplicas da ponte do motor e devolve
 * a entrada do jogador. Não roda física, colisão, campanha nem regra: o herói pula, anda sobre a
 * plataforma e volta ao início porque o kernel decidiu; o motor só mostra.
 *
 * - reconcilia por `(entityId, generation)` do kernel: nova geração é outra réplica;
 * - efeitos confirmados são apresentados uma única vez por `effectId` enquanto estiver ligado;
 * - o kernel aplica a entrada só no tick em que ela chega e o canal de controle pode perder
 *   pacotes: depois da primeira tecla, o estado do andar (inclusive parado) é reenviado a cada
 *   tick, então uma soltura perdida na rede não deixa o herói deslizando (o pulo vale uma vez);
 * - um handle que a ponte invalidou (troca de execução sem aviso) é trocado por uma réplica nova;
 * - no restart da execução (avisado pela ponte), recria as réplicas do último estado confirmado;
 * - `detach` remove as réplicas e cancela as assinaturas.
 *
 * A lógica é parecida com a do adaptador do Jogo 2D (MP-34) e foi escrita aqui de propósito: a
 * base comum dos adaptadores 2D é uma necessidade registrada para a integração da MP-33.
 */
import type { PlayerInput, PlayerSlot } from '@sistemazero/core/multiplayer'
import {
  type Adapter,
  authorizedView,
  type ConfirmedEffect,
  decodeParticipantState,
  decodePredictionRender,
  type Game2dAdvancedRuntimeBridge,
  type LocalAdapterContext,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  type Unsubscribe,
} from '../adapter-runtime-contract'
import { GAME_2D_ADVANCED_PRESENTATION } from './game2dAdvancedPhysics'
import { game2dAdvancedControls } from './game2dAdvancedRuntimeBridge'

/** Quantos `effectId` o adaptador lembra; a sala reenvia no máximo os 50 mais recentes. */
const PRESENTED_EFFECT_MEMORY = 1024

const stale = (error: unknown) =>
  error instanceof PresentationError &&
  (error.code === 'STALE_HANDLE' || error.code === 'UNKNOWN_HANDLE')

interface Bound {
  readonly generation: number
  readonly handle: LocalEntityHandle
}

interface RulesShape {
  dimension?: unknown
  entities?: readonly { id?: unknown }[]
}

export function createGame2dAdvancedAdapter(runtime: Game2dAdvancedRuntimeBridge): Adapter {
  let attached = false
  let slot: PlayerSlot = 1
  let definitionIndex = new Map<string, number>()
  let movementAction: string | null = null
  const bound = new Map<number, Bound>()
  const presented = new Set<string>()
  let last: ParticipantState | null = null
  let queued: PlayerInput[] = []
  /** O estado do andar (x, inclusive 0), reenviado a cada tick depois da primeira tecla. */
  let walking: PlayerInput | null = null
  let seq = 0
  let subscriptions: Unsubscribe[] = []

  const ensureAttached = () => {
    if (!attached)
      throw new PresentationError('DETACHED', 'O adaptador do Jogo 2D Avançado não está ligado.')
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
        if (applyOrForget(current.handle, view)) continue
      } else if (current) removeOrForget(current.handle)
      bound.set(entity.entityId, {
        generation: entity.generation,
        handle: runtime.createReplica(view),
      })
    }
    for (const [entityId, current] of [...bound]) {
      if (seen.has(entityId)) continue
      removeOrForget(current.handle)
      bound.delete(entityId)
    }
  }

  /** Aplica; se a ponte já invalidou o handle, a réplica precisa nascer de novo. */
  function applyOrForget(
    handle: LocalEntityHandle,
    view: Parameters<typeof runtime.applyReplica>[1],
  ) {
    try {
      runtime.applyReplica(handle, view)
      return true
    } catch (error) {
      if (stale(error)) return false
      throw error
    }
  }

  function removeOrForget(handle: LocalEntityHandle) {
    try {
      runtime.removeReplica(handle)
    } catch (error) {
      if (!stale(error)) throw error
    }
  }

  function onInput(input: PlayerInput) {
    if (!attached) return
    if (input.action === movementAction) {
      // Andar segurado continua valendo nos ticks seguintes; soltar (x = 0) para.
      walking = { ...input, values: [input.values[0]!, 0] }
      // A sala aceita uma entrada por tick: no mesmo tick vale o andar mais novo, e um pulo pedido
      // nesse tick não se perde.
      const previous = queued.findIndex((item) => item.action === movementAction)
      if (previous >= 0) {
        const jump = queued[previous]!.values[1] === 1 || input.values[1] === 1
        queued[previous] = { ...input, values: [input.values[0]!, jump ? 1 : 0] }
        return
      }
    }
    queued.push(input)
  }

  function onLifecycle(event: 'stop' | 'restart' | 'dispose') {
    // Na pausa a ponte já soltou as teclas: a entrada zero fica na fila para o kernel parar o
    // herói quando a sala voltar.
    if (event === 'stop') return
    // Os handles morreram com a execução anterior (restart) ou com a ponte (dispose).
    bound.clear()
    if (event === 'restart' && last) reconcile(last)
    if (event === 'dispose') release()
  }

  function release() {
    for (const unsubscribe of subscriptions) unsubscribe()
    subscriptions = []
    queued = []
    walking = null
    attached = false
  }

  return {
    engineId: 'game-2d-advanced',
    descriptor: GAME_2D_ADVANCED_PRESENTATION,
    async attach(context: LocalAdapterContext) {
      if (attached) throw new PresentationError('DETACHED', 'O adaptador já está ligado.')
      const rules = (context.rules ?? {}) as RulesShape
      if (rules.dimension !== '2d' || !Array.isArray(rules.entities))
        throw new PresentationError('ENGINE_MISMATCH', 'O Jogo 2D Avançado só apresenta regras 2D.')
      definitionIndex = new Map(
        rules.entities.flatMap((entity, index) =>
          typeof entity.id === 'string' ? [[entity.id, index] as const] : [],
        ),
      )
      movementAction = game2dAdvancedControls(context.rules).movement?.action ?? null
      slot = context.playerSlot
      attached = true
      subscriptions = [runtime.subscribeInput(onInput), runtime.subscribeLifecycle(onLifecycle)]
    },
    collectInput(tick) {
      ensureAttached()
      const sending = queued
      queued = []
      if (walking && !sending.some((input) => input.action === movementAction))
        sending.push(walking)
      return sending.map((input) => ({ ...input, seq: ++seq, tick }))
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
