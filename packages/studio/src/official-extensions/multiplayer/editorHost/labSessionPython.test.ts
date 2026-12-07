import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { familyRules } from '../../../../tests/multiplayer/fixtures'
import type { PythonMultiplayerAdmission } from '../../../runtime/python/multiplayer/admission'
import type { LocalMultiplayerExecution } from '../bridge/localExecution'
import type { LocalRoomClient } from '../simulator/roomClient'
import type { RoomSnapshot } from '../simulator/roomProtocol'
import type { PlayerSlot } from '../simulator/types'
import { createLabSession, type LabPythonHost, type LabSessionDeps } from './labSession'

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

const REVISION = 'c'.repeat(64)

function turtleProject() {
  return {
    id: 'turtle-lab',
    kind: 'classic',
    programmingLanguage: 'python',
    runtime: { profileId: 'p', releaseId: 'r', manifestSha256: 'd'.repeat(64) },
    installedExtensions: [
      { id: 'python-turtle', version: '1.0.0' },
      { id: 'multiplayer', version: '1.0.0' },
    ],
    files: { 'main.py': 'import turtle\n' },
  }
}

type Run = (
  slot: PlayerSlot,
  admission: PythonMultiplayerAdmission,
  report: (error: unknown) => void,
) => void

function pythonHarness(options: { run?: Run; host?: boolean; supported?: boolean } = {}) {
  const log: string[] = []
  const live = new Set<FakeExecution>()
  let current: ReturnType<typeof turtleProject> | null = turtleProject()
  const listeners = new Set<() => void>()
  const presentations: string[] = []
  const reports = new Map<PlayerSlot, (error: unknown) => void>()
  const parsers: string[] = []
  const defaultRun: Run = (slot, admission, report) => {
    reports.set(slot, report)
    void (async () => {
      const prepared = await admission.prepare(
        { projectId: 'turtle-lab', revision: REVISION } as never,
        { revision: REVISION } as never,
        admission.signal,
      )
      presentations.push(prepared.presentation)
      prepared.execution.attach({} as never)
    })().catch(report)
  }
  const python: LabPythonHost = {
    supports: () => options.supported ?? true,
    async revision() {
      return REVISION
    },
    async parser(_project, revision) {
      parsers.push(`open ${revision.slice(0, 4)}`)
      return {
        parser: { parse: async () => ({}) as never },
        dispose: () => parsers.push('dispose'),
      }
    },
    mount(slot, admission, report) {
      log.push(`mount ${slot}`)
      ;(options.run ?? defaultRun)(slot, admission, report)
    },
  }
  let compiledWith: unknown = null
  const deps: LabSessionDeps = {
    factory: () => null,
    currentProject: () => current as never,
    subscribeProject(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    loadKernel: async () => ({ bytes: new Uint8Array([0, 97, 115, 109]), hash: 'k'.repeat(64) }),
    async compile(_project, _hash, _signal, _photo, parser) {
      compiledWith = parser
      log.push('compile')
      return { rules: rules(), declarationRules: { autor: true }, rulesHash: RULES_HASH }
    },
    openRoom: async () => {
      log.push('open')
      return fakeRoom(log, live)
    },
    createExecution: (async (o: { slot: PlayerSlot }) =>
      fakeExecution(o.slot, live)) as unknown as LabSessionDeps['createExecution'],
    async mount() {
      throw new Error('O Turtle não usa documentos da prévia.')
    },
    unmount() {
      log.push('unmount')
    },
    ...(options.host === false ? {} : { python }),
    parentOrigin: 'http://localhost',
    onChange: () => {},
  }
  return {
    session: createLabSession(deps),
    log,
    live,
    presentations,
    parsers,
    reports,
    compiledWith: () => compiledWith,
    edit(next: ReturnType<typeof turtleProject> | null) {
      current = next
      for (const listener of listeners) listener()
    },
  }
}

describe('laboratório do Multiplayer: Turtle nas quatro telas', () => {
  test('compila pelo analisador do projeto, abre a sala antes e monta as quatro execuções', async () => {
    const h = pythonHarness()
    await h.session.start()
    expect(h.session.state.problem).toBeNull()
    expect(h.session.state.phase).toBe('playing')
    expect(h.compiledWith()).not.toBeNull()
    // O quadro de análise fecha assim que as regras compilam.
    expect(h.parsers).toEqual(['open cccc', 'dispose'])
    expect(h.log).toEqual([
      'compile',
      'open',
      'join 1',
      'join 2',
      'join 3',
      'join 4',
      'start',
      'mount 1',
      'mount 2',
      'mount 3',
      'mount 4',
    ])
    expect(h.live.size).toBe(4)
    expect(h.presentations).toHaveLength(4)
    expect(JSON.parse(h.presentations[0]!).version).toBe(1)
    await h.session.stop()
    expect(h.session.state.phase).toBe('stopped')
    expect(h.live.size).toBe(0)
    expect(h.log.slice(-2)).toEqual(['unmount', 'dispose'])
  })

  test('uma tela que roda outra revisão do projeto não entra: a partida para e explica', async () => {
    const h = pythonHarness({
      run: (_slot, admission, report) => {
        void admission
          .prepare(
            { projectId: 'turtle-lab', revision: 'e'.repeat(64) } as never,
            { revision: 'e'.repeat(64) } as never,
            admission.signal,
          )
          .catch(() => report(new Error('Não foi possível preparar o canal Python.')))
      },
    })
    await h.session.start()
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.code).toBe('changed')
    expect(h.live.size).toBe(0)
  })

  test('o ambiente Python recusar a tela para a partida com a frase do Python e o motivo', async () => {
    const h = pythonHarness({
      run: (_slot, _admission, report) =>
        report(new Error('Atualize o ambiente Python para jogar esta partida com o Turtle.')),
    })
    await h.session.start()
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.code).toBe('python-screen')
    expect(h.session.state.problem?.detail).toContain('Jogador 1: Error: Atualize o ambiente')
    expect(h.log).toContain('dispose')
  })

  test('o programa de uma tela parar depois de entrar para a partida', async () => {
    const h = pythonHarness()
    await h.session.start()
    expect(h.session.state.phase).toBe('playing')
    h.reports.get(3)?.(new Error('NameError: name x is not defined'))
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.code).toBe('python-screen')
    expect(h.session.state.problem?.detail).toContain('Jogador 3')
    expect(h.live.size).toBe(0)
  })

  test('a tela que encerra porque o recomeço revogou a execução não derruba a partida nova', async () => {
    const h = pythonHarness()
    await h.session.start()
    const old = new Map(h.reports)
    await h.session.restart()
    expect(h.session.state.phase).toBe('playing')
    // O controlador antigo avisa depois: "Esta participação na partida foi encerrada."
    for (const report of old.values())
      report(new Error('Esta participação na partida foi encerrada.'))
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.phase).toBe('playing')
    expect(h.live.size).toBe(4)
  })

  test('mudar o código durante a partida encerra; recomeçar remonta as quatro execuções', async () => {
    const h = pythonHarness()
    await h.session.start()
    await h.session.restart()
    expect(h.session.state.phase).toBe('playing')
    expect(h.log.filter((line) => line.startsWith('mount'))).toHaveLength(8)
    expect(h.log.filter((line) => line === 'compile')).toHaveLength(1)
    expect(h.live.size).toBe(4)
    const edited = turtleProject()
    edited.files['main.py'] += '# mudou\n'
    h.edit(edited)
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.problem?.code).toBe('changed')
    expect(h.live.size).toBe(0)
  })

  test('a release Python sem o Multiplayer recusa antes de abrir sala ou quadro', async () => {
    const h = pythonHarness({ supported: false })
    await h.session.start()
    expect(h.session.state.problem?.code).toBe('python-runtime')
    expect(h.log).toEqual(['unmount'])
    expect(h.parsers).toEqual([])
  })

  test('sem as telas do Python no host, o Turtle diz por quê', async () => {
    const h = pythonHarness({ host: false })
    await h.session.start()
    expect(h.session.state.problem?.code).toBe('python')
    expect(h.log).not.toContain('open')
  })
})
