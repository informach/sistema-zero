import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { familyProject, familyRules } from '../../../../tests/multiplayer/fixtures'
import type { PreviewDocumentFactory } from '../../../state/previewDocumentFactory'
import type { LocalMultiplayerExecution } from '../bridge/localExecution'
import type { LocalRoomClient } from '../simulator/roomClient'
import type { RoomSnapshot } from '../simulator/roomProtocol'
import type { PlayerSlot } from '../simulator/types'
import { LabProblem } from './labInputs'
import { createLabSession, type LabSessionDeps, type LabState } from './labSession'

const RULES_HASH = 'a'.repeat(64)
function rules(): RulesArtifact {
  const checked = validateRules(familyRules('cooperative', 'game-2d'))
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  return checked.value
}

/**
 * Uma sala de mentira que registra os pedidos, revoga as execuções no `reset` e recusa as trocas
 * de estado que a sala real recusa (`controller.ts`: pausar fora de `running`, continuar fora de
 * `paused`, passo durante a pausa).
 */
function fakeRoom(log: string[], live: Set<FakeExecution>) {
  const listeners = new Set<(snapshot: RoomSnapshot | null) => void>()
  let status: 'lobby' | 'running' | 'paused' = 'lobby'
  const tick = () => new Promise((resolve) => setTimeout(resolve, 1))
  const room = {
    snapshot: null,
    closed: false,
    subscribe(listener: (snapshot: RoomSnapshot | null) => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async join(slot: number) {
      log.push(`join ${slot}`)
    },
    async start() {
      log.push('start')
      status = 'running'
    },
    async step() {
      await tick()
      if (status === 'paused') throw new Error('PAUSED')
    },
    async pause() {
      await tick()
      if (status !== 'running') throw new Error('WRONG_STATUS pause')
      log.push('pause')
      status = 'paused'
    },
    async resume() {
      await tick()
      if (status !== 'paused') throw new Error('WRONG_STATUS resume')
      log.push('resume')
      status = 'running'
    },
    async reset() {
      log.push('reset')
      status = 'lobby'
      for (const execution of live) execution.revoke('replaced')
    },
    async dispose() {
      log.push('dispose')
      for (const execution of live) execution.revoke('disposed')
    },
  }
  return room as unknown as LocalRoomClient
}

type FakeExecution = LocalMultiplayerExecution & { revoke(reason: string): void; slot: PlayerSlot }
function fakeExecution(slot: PlayerSlot, live: Set<FakeExecution>, rulesHash = RULES_HASH) {
  const controller = new AbortController()
  let settle: (reason: string) => void = () => {}
  const closed = new Promise<string>((resolve) => {
    settle = resolve
  })
  const execution = {
    slot,
    context: { rulesHash, nonce: crypto.randomUUID() },
    signal: controller.signal,
    closed,
    attach() {},
    revoke(reason: string) {
      if (controller.signal.aborted) return
      controller.abort()
      live.delete(execution)
      settle(reason)
    },
    async close(reason = 'replaced') {
      execution.revoke(reason)
    },
  } as unknown as FakeExecution
  live.add(execution)
  return execution
}

function harness(overrides: Partial<LabSessionDeps> = {}) {
  const log: string[] = []
  const live = new Set<FakeExecution>()
  const project = familyProject('cooperative', 'game-2d')
  let current: typeof project | null = project
  const listeners = new Set<() => void>()
  const mounted: PlayerSlot[] = []
  const states: LabState[] = []
  let compilations = 0
  const factory: PreviewDocumentFactory = async (request) => {
    const preparation = request.multiplayer
    if (!preparation || !current) throw new Error('Sem preparação.')
    const prepared = await preparation.prepare(structuredClone(current), preparation.signal)
    return { document: '<p>jogo</p>', execution: prepared.execution }
  }
  const deps: LabSessionDeps = {
    factory: () => factory,
    currentProject: () => current,
    subscribeProject(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    loadKernel: async () => ({ bytes: new Uint8Array([0, 97, 115, 109]), hash: 'k'.repeat(64) }),
    async compile() {
      compilations++
      return { rules: rules(), declarationRules: { autor: true }, rulesHash: RULES_HASH }
    },
    openRoom: async () => {
      log.push('open')
      return fakeRoom(log, live)
    },
    createExecution: (async (options: { slot: PlayerSlot }) =>
      fakeExecution(options.slot, live)) as unknown as LabSessionDeps['createExecution'],
    async mount(slot) {
      mounted.push(slot)
    },
    unmount() {
      log.push('unmount')
    },
    parentOrigin: 'http://localhost',
    onChange: (state) => states.push(state),
    ...overrides,
  }
  const session = createLabSession(deps)
  return {
    session,
    deps,
    log,
    live,
    mounted,
    states,
    project,
    compilations: () => compilations,
    edit(next: typeof project | null) {
      current = next
      for (const listener of listeners) listener()
    },
  }
}

describe('laboratório do Multiplayer: sessão do editor', () => {
  test('abre a sala uma vez, com as quatro vagas, e monta os quatro documentos', async () => {
    const h = harness()
    await h.session.start()
    expect(h.session.state.phase).toBe('playing')
    expect(h.compilations()).toBe(1)
    expect(h.log).toEqual(['open', 'join 1', 'join 2', 'join 3', 'join 4', 'start'])
    expect(h.mounted).toEqual([1, 2, 3, 4])
    expect(h.live.size).toBe(4)
    await h.session.stop()
    expect(h.session.state.phase).toBe('stopped')
    expect(h.live.size).toBe(0)
    expect(h.log.slice(-2)).toEqual(['unmount', 'dispose'])
  })

  test('mudar o código durante a partida encerra tudo e explica', async () => {
    const h = harness()
    await h.session.start()
    const edited = structuredClone(h.project)
    edited.files['script.js'] += '\n// mudou'
    h.edit(edited)
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.code).toBe('changed')
    expect(h.live.size).toBe(0)
    expect(h.log).toContain('dispose')
  })

  test('mudar só a data não encerra; trocar de projeto encerra', async () => {
    const h = harness()
    await h.session.start()
    h.edit({ ...structuredClone(h.project), updatedAt: h.project.updatedAt + 5000 })
    await Bun.sleep(0)
    expect(h.session.state.phase).toBe('playing')
    h.edit({ ...structuredClone(h.project), id: 'outro-projeto' })
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.problem?.code).toBe('changed')
    expect(h.live.size).toBe(0)
  })

  test('recomeçar revoga pela sala, monta de novo e não recompila', async () => {
    const h = harness()
    await h.session.start()
    const before = [...h.live]
    await h.session.restart()
    expect(h.session.state.phase).toBe('playing')
    expect(h.compilations()).toBe(1)
    expect(h.log).toContain('reset')
    expect(before.every((run) => run.signal.aborted)).toBe(true)
    expect(h.mounted).toEqual([1, 2, 3, 4, 1, 2, 3, 4])
    expect(h.live.size).toBe(4)
    await h.session.stop()
  })

  test('pausar e continuar passam pela sala', async () => {
    const h = harness()
    await h.session.start()
    await h.session.pause()
    expect(h.session.state.phase).toBe('paused')
    await h.session.resume()
    expect(h.session.state.phase).toBe('playing')
    expect(h.log.filter((line) => line === 'pause' || line === 'resume')).toEqual([
      'pause',
      'resume',
    ])
    await h.session.stop()
  })

  test('regras com problema não abrem a sala', async () => {
    const h = harness({
      async compile() {
        throw new LabProblem('rules', 'Bloco de regra sem jogador.')
      },
    })
    await h.session.start()
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.code).toBe('rules')
    expect(h.log).not.toContain('open')
    expect(h.mounted).toEqual([])
  })

  test('projeto que não salvou e prévia ainda carregando dizem por quê', async () => {
    const unsaved = harness({ factory: () => async () => ({ unavailable: 'unsaved' }) })
    await unsaved.session.start()
    expect(unsaved.session.state.problem?.code).toBe('unsaved')
    const loading = harness({ factory: () => null })
    await loading.session.start()
    expect(loading.session.state.problem?.code).toBe('loading')
  })

  test('a prévia ainda carregando: o laboratório espera a fábrica pronta e segue', async () => {
    const listeners = new Set<() => void>()
    let ready = false
    let calls = 0
    const base = harness()
    const realFactory = base.deps.factory()
    if (!realFactory) throw new Error('Sem fábrica.')
    const h = harness({
      factory: () => async (request) => {
        calls++
        if (!ready) return { unavailable: 'loading' }
        return realFactory(request)
      },
      subscribeFactory(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
    })
    const started = h.session.start()
    await new Promise((resolve) => setTimeout(resolve, 5))
    expect(h.session.state.phase).toBe('preparing')
    expect(listeners.size).toBe(1)
    ready = true
    for (const listener of [...listeners]) listener()
    await started
    expect(h.session.state.phase).toBe('playing')
    expect(h.mounted).toEqual([1, 2, 3, 4])
    expect(calls).toBe(5)
    expect(listeners.size).toBe(0)
  })

  test('a espera pela prévia termina ao encerrar, sem ficar pendurada', async () => {
    const listeners = new Set<() => void>()
    const h = harness({
      factory: () => async () => ({ unavailable: 'loading' }),
      subscribeFactory(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
    })
    const started = h.session.start()
    await new Promise((resolve) => setTimeout(resolve, 5))
    await h.session.stop()
    await started
    expect(listeners.size).toBe(0)
    expect(h.mounted).toEqual([])
  })

  test('hash de regras divergente na sala é recusado', async () => {
    const live = new Set<FakeExecution>()
    const h = harness({
      createExecution: (async (options: { slot: PlayerSlot }) =>
        fakeExecution(options.slot, live, 'b'.repeat(64))) as never,
    })
    await h.session.start()
    expect(h.session.state.problem?.code).toBe('failed')
    expect(live.size).toBe(0)
    expect(h.log).toContain('dispose')
  })

  test('kernel recusado não abre a sala', async () => {
    const h = harness({
      loadKernel: async () => {
        throw new LabProblem('kernel', 'hash diferente')
      },
    })
    await h.session.start()
    expect(h.session.state.problem?.code).toBe('kernel')
    expect(h.log).not.toContain('open')
    expect(h.mounted).toEqual([])
  })

  test('fechar enquanto a sala abre descarta a sala quando ela chega', async () => {
    let release: () => void = () => {}
    const log: string[] = []
    const opened = new Promise<void>((resolve) => {
      release = resolve
    })
    const h = harness({
      openRoom: async () => {
        log.push('open')
        await opened
        return fakeRoom(log, new Set())
      },
    })
    const starting = h.session.start()
    while (!log.includes('open')) await Bun.sleep(1)
    await h.session.stop()
    expect(h.session.state.phase).toBe('stopped')
    release()
    await starting
    expect(log).toEqual(['open', 'dispose'])
    expect(h.mounted).toEqual([])
  })

  test('duplo clique em Pausar e Recomeçar no meio da pausa não derrubam a partida', async () => {
    const h = harness()
    await h.session.start()
    await Promise.all([h.session.pause(), h.session.pause(), h.session.restart()])
    expect(h.session.state.phase).toBe('paused')
    expect(h.log.filter((line) => line === 'pause')).toEqual(['pause'])
    await Promise.all([h.session.resume(), h.session.resume(), h.session.restart()])
    expect(h.session.state.phase).toBe('playing')
    expect(h.session.state.problem).toBeNull()
    await h.session.restart()
    expect(h.session.state.phase).toBe('playing')
    await h.session.stop()
  })

  test('recomeçar a partida pausada continua a sala antes de reiniciar', async () => {
    const h = harness()
    await h.session.start()
    await h.session.pause()
    await h.session.restart()
    expect(h.session.state.phase).toBe('playing')
    expect(h.session.state.problem).toBeNull()
    expect(h.log.filter((line) => ['pause', 'resume', 'reset'].includes(line))).toEqual([
      'pause',
      'resume',
      'reset',
    ])
    await h.session.stop()
  })
})

describe('laboratório do Multiplayer: uma tela que encerra sozinha (Etapa 3.2)', () => {
  test('a participação encerrada pela tela para a partida com o motivo, sem esperar', async () => {
    const h = harness()
    await h.session.start()
    expect(h.session.state.phase).toBe('playing')
    // A tela do Jogador 2 encerrou a própria participação (por exemplo, a cena 3D sem WebGL).
    const second = [...h.live].find((execution) => execution.slot === 2)
    second?.revoke('disposed')
    for (let i = 0; i < 20 && h.session.state.phase !== 'failed'; i++)
      await new Promise((resolve) => setTimeout(resolve, 5))
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.code).toBe('screen')
    expect(h.session.state.problem?.detail).toBe('Jogador 2: disposed')
    expect(h.live.size).toBe(0)
  })

  test('as revogações da própria partida (recomeçar e encerrar) não contam como tela parada', async () => {
    const h = harness()
    await h.session.start()
    await h.session.restart()
    expect(h.session.state.phase).toBe('playing')
    await h.session.stop()
    expect(h.session.state.phase).toBe('stopped')
    expect(h.session.state.problem).toBeNull()
  })
})
