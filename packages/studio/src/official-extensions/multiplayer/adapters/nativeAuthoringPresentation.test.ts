import { describe, expect, test } from 'bun:test'
import type { RulesArtifact } from '@sistemazero/core/multiplayer'
import type {
  AuthorizedEntityView,
  LocalEntityHandle,
  ParticipantState,
  RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import {
  createNativeAuthoringPresentation,
  type NativeAuthoringBase,
  type NativeEnginePort,
} from './nativeAuthoringPresentation'

type Pose = { x: number }
interface Entity {
  name: string
}

const rules = {
  entities: [{ id: 'heroi' }, { id: 'estrela' }],
} as unknown as RulesArtifact

function entity(entityId: number, ownerSlot: 1 | 2 | null, generation = 1, x = entityId) {
  return {
    entityId,
    generation,
    definitionId: ownerSlot === null ? 'estrela' : 'heroi',
    ownerSlot,
    playerBinding: ownerSlot !== null,
    position: [x, 0, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
  }
}

function participant(entities: ReturnType<typeof entity>[], slot: 1 | 2 = 1) {
  return {
    publicState: { entities },
    privateState: { playerSlot: slot, entities: [] },
  } as unknown as ParticipantState
}

/** A ponte de réplicas e a porta do motor, de mentira, só para observar a composição. */
function setup(ownSlot: 1 | 2 = 1) {
  const log: string[] = []
  const replicas = new Map<number, LocalEntityHandle>()
  const lifecycle = new Set<(event: RuntimeLifecycleEvent) => void>()
  let nextLocal = 1
  const inputs = new Set<(input: unknown) => void>()
  const base: NativeAuthoringBase<'game-2d-advanced'> = {
    engineId: 'game-2d-advanced',
    findBoundEntity: (id) => replicas.get(id) ?? null,
    createReplica(view) {
      const handle = { engineId: 'game-2d-advanced' as const, localId: nextLocal++, generation: 1 }
      replicas.set(view.entityId, handle)
      log.push(`replica:${view.entityId}`)
      return handle
    },
    applyReplica: (_handle, view) => {
      log.push(`apply-replica:${view.entityId}`)
    },
    removeReplica(handle) {
      for (const [id, item] of replicas) if (item === handle) replicas.delete(id)
      log.push(`remove-replica:${handle.localId}`)
    },
    presentEffect() {},
    subscribeInput(listener) {
      inputs.add(listener as (input: unknown) => void)
      return () => inputs.delete(listener as (input: unknown) => void)
    },
    subscribeLifecycle(listener) {
      lifecycle.add(listener)
      return () => lifecycle.delete(listener)
    },
    restart: () => log.push('base-restart'),
    stop: () => log.push('base-stop'),
    resume: () => log.push('base-resume'),
    clear: () => log.push('base-clear'),
    dispose: () => log.push('base-dispose'),
  }
  const bound = new Map<Entity, { closed: () => void; poses: Pose[]; state: string }>()
  const native: NativeEnginePort<Entity, Pose> = {
    bind(target, onClosed) {
      if (bound.get(target)?.state === 'bound') throw new Error('já ligado')
      const record = { closed: onClosed ?? (() => {}), poses: [] as Pose[], state: 'bound' }
      bound.set(target, record)
      return {
        apply: (pose) => {
          if (record.state !== 'bound') throw new Error('vínculo encerrado')
          record.poses.push(pose)
        },
        release: () => {
          record.state = 'released'
          record.closed()
        },
        retire: () => {
          record.state = 'retired'
          record.closed()
        },
      }
    },
    follow: () => {
      log.push('follow')
      return () => log.push('unfollow')
    },
    reset: () => log.push('native-reset'),
    dispose: () => log.push('native-dispose'),
  }
  const controls: boolean[] = []
  const composed = createNativeAuthoringPresentation<'game-2d-advanced', Entity, Pose>({
    engineId: 'game-2d-advanced',
    base,
    native,
    rules,
    ownSlot,
    pose: (view: AuthorizedEntityView) => ({ x: view.position[0] }),
    onControlsActive: (active) => controls.push(active),
  })
  return {
    log,
    replicas,
    bound,
    composed,
    controls,
    emit: (event: RuntimeLifecycleEvent) => {
      for (const listener of lifecycle) listener(event)
    },
    input: (value: unknown) => {
      for (const listener of inputs) listener(value)
    },
  }
}

describe('vínculo nativo comum aos motores', () => {
  test('sem confirmação, com dois heróis ou repetido, o vínculo é recusado', () => {
    const { composed } = setup()
    const heroi = { name: 'heroi' }
    expect(() => composed.presentation.bindPlayer(heroi, 1)).toThrow(/ainda não tem/)
    composed.runtime.validateState?.(participant([entity(1, 1), entity(2, 1)]))
    expect(() => composed.presentation.bindPlayer(heroi, 1)).toThrow(/mais de um/)
    composed.runtime.validateState?.(participant([entity(1, 1), entity(2, null)]))
    composed.presentation.bindPlayer(heroi, 1)
    expect(() => composed.presentation.bindPlayer(heroi, 1)).toThrow(/já tem um vínculo/)
    expect(() => composed.presentation.bindPlayer({ name: 'outro' }, 1)).toThrow(
      /já tem um vínculo/,
    )
  })

  test('uma confirmação de outra participação é recusada', () => {
    const { composed } = setup(1)
    expect(() => composed.runtime.validateState?.(participant([entity(1, 1)], 2))).toThrow(
      /outra participação/,
    )
  })

  test('o vínculo troca a réplica sintética e recebe a pose confirmada', () => {
    const { composed, log, bound, replicas } = setup()
    composed.runtime.validateState?.(participant([entity(1, 1, 1, 5)]))
    const replica = composed.runtime.createReplica({
      entityId: 1,
      ownerSlot: 1,
      position: [5, 0, 0],
      rotation: [0, 0, 0, 1],
      presentation: { kind: 0, owned: true },
    })
    expect(replica.localId).toBeGreaterThan(0)
    const heroi = { name: 'heroi' }
    composed.presentation.bindPlayer(heroi, 1)
    expect(log).toContain(`remove-replica:${replica.localId}`)
    expect(replicas.has(1)).toBe(false)
    expect(bound.get(heroi)?.poses).toEqual([{ x: 5 }])
    // A reconciliação reivindica o vínculo nativo em vez de criar outra réplica.
    const handle = composed.runtime.createReplica({
      entityId: 1,
      ownerSlot: 1,
      position: [7, 0, 0],
      rotation: [0, 0, 0, 1],
      presentation: { kind: 0, owned: true },
    })
    expect(handle.localId).toBeLessThan(0)
    expect(composed.runtime.findBoundEntity(1)).toBe(handle)
    composed.prepareFrame()
    expect(bound.get(heroi)?.poses.at(-1)).toEqual({ x: 7 })
  })

  test('controles e câmera só para o próprio personagem vinculado', () => {
    const { composed, controls, log } = setup(1)
    composed.runtime.validateState?.(participant([entity(1, 1), entity(2, 2)]))
    const meu = { name: 'meu' }
    const dele = { name: 'dele' }
    expect(() => composed.presentation.usePlayerControls(meu)).toThrow()
    composed.presentation.bindPlayer(meu, 1)
    composed.presentation.bindPlayer(dele, 2)
    expect(() => composed.presentation.usePlayerControls(dele)).toThrow()
    expect(() => composed.presentation.followPlayer(dele)).toThrow()
    composed.presentation.usePlayerControls(meu)
    composed.presentation.followPlayer(meu)
    expect(log).toContain('follow')
    expect(controls).toEqual([])
    composed.start()
    expect(controls).toEqual([true])
  })

  test('a entrada só passa depois de começar, sem pausa e com controles escolhidos', () => {
    const { composed, input } = setup(1)
    const received: unknown[] = []
    composed.runtime.subscribeInput((value) => received.push(value))
    composed.runtime.validateState?.(participant([entity(1, 1)]))
    const meu = { name: 'meu' }
    composed.presentation.bindPlayer(meu, 1)
    input('antes')
    composed.presentation.usePlayerControls(meu)
    input('sem-comecar')
    composed.start()
    input('valendo')
    composed.runtime.stop()
    input('pausado')
    composed.runtime.resume()
    input('de-novo')
    expect(received).toEqual(['valendo', 'de-novo'])
  })

  test('troca de dono, nova geração ou sumiço retiram o vínculo', () => {
    const { composed, bound } = setup(1)
    composed.runtime.validateState?.(participant([entity(1, 1)]))
    const heroi = { name: 'heroi' }
    composed.presentation.bindPlayer(heroi, 1)
    composed.runtime.validateState?.(participant([entity(1, 1, 2)]))
    expect(bound.get(heroi)?.state).toBe('retired')
    expect(() => composed.presentation.usePlayerControls(heroi)).toThrow()
  })

  test('recomeço reinicia a porta; parada não; descarte encerra tudo uma vez', () => {
    const { composed, log, emit, bound } = setup(1)
    composed.runtime.validateState?.(participant([entity(1, 1)]))
    const heroi = { name: 'heroi' }
    composed.presentation.bindPlayer(heroi, 1)
    emit('stop')
    expect(bound.get(heroi)?.state).toBe('bound')
    composed.runtime.restart()
    expect(log).toContain('native-reset')
    expect(log).toContain('base-restart')
    emit('restart')
    expect(bound.get(heroi)?.state).toBe('retired')
    composed.runtime.dispose()
    composed.runtime.dispose()
    expect(log.filter((line) => line === 'native-dispose')).toHaveLength(1)
    expect(log.filter((line) => line === 'base-dispose')).toHaveLength(1)
    expect(() => composed.presentation.bindPlayer({ name: 'novo' }, 1)).toThrow(/terminou/)
  })
})
