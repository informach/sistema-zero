import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { familyRules } from '../../../../tests/multiplayer/fixtures'
import type { PythonMultiplayerAdmission } from '../../../runtime/python/multiplayer/admission'
import { readPgzeroFramePresentation } from '../../../runtime/python/multiplayer/pgzeroFramePresentation'
import { readTurtleFramePresentation } from '../../../runtime/python/multiplayer/turtleFramePresentation'
import { pgzeroRules } from '../adapters/__fixtures__/pgzero/rules'
import type { LocalMultiplayerExecution } from '../bridge/localExecution'
import type { LocalRoomClient } from '../simulator/roomClient'
import type { RoomSnapshot } from '../simulator/roomProtocol'
import type { PlayerSlot } from '../simulator/types'
import { createLabSession, type LabPythonHost, type LabSessionDeps } from './labSession'

const RULES_HASH = 'a'.repeat(64)
function rules(engine: 'python-turtle' | 'python-pgzero' = 'python-turtle'): RulesArtifact {
  const checked = validateRules(
    engine === 'python-pgzero' ? pgzeroRules('cooperative') : familyRules('cooperative', 'game-2d'),
  )
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  return checked.value
}

/**
 * Uma sala de mentira que registra os pedidos, revoga as execuções no `reset` e recusa as trocas
 * de estado que a sala real recusa (`controller.ts`: pausar fora de `running`, continuar fora de
 * `paused`, passo durante a pausa).
 */
function fakeRoom(log: string[], live: Set<FakeExecution>, onReset: () => void = () => {}) {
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
      // As telas antigas avisam o fim ainda dentro do reset, antes de o recomeço seguir.
      onReset()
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
    // Como a execução local: o fim da ponte (a tela soltou a partida) revoga a participação.
    sink: {
      sendInput() {},
      async sendAction() {},
      async leave(reason: string) {
        execution.revoke(reason)
      },
    },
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

function turtleProject(engine: 'python-turtle' | 'python-pgzero' = 'python-turtle') {
  return {
    id: 'turtle-lab',
    kind: 'classic',
    programmingLanguage: 'python',
    runtime: { profileId: 'p', releaseId: 'r', manifestSha256: 'd'.repeat(64) },
    installedExtensions: [
      { id: engine, version: '1.0.0' },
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

function pythonHarness(
  options: {
    run?: Run
    host?: boolean
    supported?: boolean
    engine?: 'python-turtle' | 'python-pgzero'
    revision?: () => Promise<string>
    onReset?: (reports: Map<PlayerSlot, (error: unknown) => void>) => void
  } = {},
) {
  const log: string[] = []
  const live = new Set<FakeExecution>()
  const engine = options.engine ?? 'python-turtle'
  let current: ReturnType<typeof turtleProject> | null = turtleProject(engine)
  const asked: string[] = []
  const listeners = new Set<() => void>()
  const presentations: string[] = []
  const reports = new Map<PlayerSlot, (error: unknown) => void>()
  const parsers: string[] = []
  const mountedProjects: unknown[] = []
  let compiledProject: unknown = null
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
    supports: (_project, engineId) => {
      asked.push(engineId)
      return options.supported ?? true
    },
    async revision() {
      return options.revision ? options.revision() : REVISION
    },
    async parser(_project, revision) {
      parsers.push(`open ${revision.slice(0, 4)}`)
      return {
        parser: { parse: async () => ({}) as never },
        dispose: () => parsers.push('dispose'),
      }
    },
    mount(slot, admission, report, project) {
      log.push(`mount ${slot}`)
      mountedProjects.push(project)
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
    async compile(project, _hash, _signal, _photo, parser) {
      compiledWith = parser
      compiledProject = project
      log.push('compile')
      return { rules: rules(engine), declarationRules: { autor: true }, rulesHash: RULES_HASH }
    },
    openRoom: async () => {
      log.push('open')
      return fakeRoom(log, live, () => {
        const old = new Map(reports)
        options.onReset?.(old)
      })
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
    asked,
    parsers,
    reports,
    compiledWith: () => compiledWith,
    compiledProject: () => compiledProject,
    mountedProjects,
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

  test('a tela que solta a partida antes da frase: a frase da tela é o motivo, não o fechamento', async () => {
    // A perda do WebGL do Raylib: a tela fecha a ponte (`disposed`) e manda a frase pelo canal da
    // execução, outra porta; o fechamento chega primeiro e não pode virar o motivo.
    const screens = new Map<PlayerSlot, LocalMultiplayerExecution>()
    const reports = new Map<PlayerSlot, (error: unknown) => void>()
    const h = pythonHarness({
      run: (slot, admission, report) => {
        reports.set(slot, report)
        void (async () => {
          const prepared = await admission.prepare(
            { projectId: 'turtle-lab', revision: REVISION } as never,
            { revision: REVISION } as never,
            admission.signal,
          )
          screens.set(slot, prepared.execution)
          prepared.execution.attach({} as never)
        })().catch(report)
      },
    })
    await h.session.start()
    expect(h.session.state.phase).toBe('playing')
    await screens.get(1)!.sink.leave('disposed', new AbortController().signal)
    await Bun.sleep(0)
    await Bun.sleep(0)
    reports.get(1)!(new Error('A placa de vídeo perdeu o desenho do jogo. Rode o jogo de novo.'))
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.detail).toBe(
      'Jogador 1: Error: A placa de vídeo perdeu o desenho do jogo. Rode o jogo de novo.',
    )
  })

  test('a execução revogada deste lado com `disposed` ainda para a partida com o motivo', async () => {
    const screens = new Map<PlayerSlot, LocalMultiplayerExecution>()
    const h = pythonHarness({
      run: (slot, admission, report) => {
        void (async () => {
          const prepared = await admission.prepare(
            { projectId: 'turtle-lab', revision: REVISION } as never,
            { revision: REVISION } as never,
            admission.signal,
          )
          screens.set(slot, prepared.execution)
          prepared.execution.attach({} as never)
        })().catch(report)
      },
    })
    await h.session.start()
    // A execução aborta antes de a ponte acabar (o acesso ao ambiente mudou, a sessão parou).
    await screens.get(2)!.close('disposed')
    await screens.get(2)!.sink.leave('disposed', new AbortController().signal)
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.phase).toBe('failed')
    expect(h.session.state.problem?.detail).toBe('Jogador 2: disposed')
  })

  test('a tela que encerra porque o recomeço revogou a execução não derruba a partida nova', async () => {
    // O controlador antigo avisa "Esta participação na partida foi encerrada" ainda dentro do
    // reset da sala, com as execuções antigas na lista: só a revogação pela sala as separa.
    const h = pythonHarness({
      onReset: (old) => {
        for (const report of old.values())
          report(new Error('Esta participação na partida foi encerrada.'))
      },
    })
    await h.session.start()
    await h.session.restart()
    await Bun.sleep(0)
    await Bun.sleep(0)
    expect(h.session.state.problem).toBeNull()
    expect(h.session.state.phase).toBe('playing')
    expect(h.live.size).toBe(4)
  })

  test('a frase clara da execução sobre o projeto é a causa, sem o prefixo do erro', async () => {
    const reason =
      'As alterações dos blocos ainda não foram aplicadas ao código. Aguarde e tente de novo.'
    const h = pythonHarness({
      revision: async () => {
        throw new Error(reason)
      },
    })
    await h.session.start()
    expect(h.session.state.problem?.code).toBe('python-project')
    expect(h.session.state.problem?.params).toEqual({ reason })
    expect(h.log).not.toContain('open')
  })

  test('as quatro telas executam o objeto compilado, mesmo se a store trocar por um igual', async () => {
    const h = pythonHarness()
    const start = h.session.start()
    // A store troca o objeto sem mudar a fonte (blocksState, modo, atualização regional).
    h.edit(turtleProject())
    await start
    expect(h.session.state.phase).toBe('playing')
    expect(h.mountedProjects).toHaveLength(4)
    for (const project of h.mountedProjects) expect(project).toBe(h.compiledProject())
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
    expect(h.session.state.problem?.code).toBe('python-editor')
    expect(h.log).not.toContain('open')
  })
})

describe('laboratório do Multiplayer: Pygame Zero nas quatro telas', () => {
  test('pergunta pela release do Pygame Zero e, sem a execução protegida dele, recusa antes da sala', async () => {
    const h = pythonHarness({ engine: 'python-pgzero', supported: false })
    await h.session.start()
    expect(h.asked).toEqual(['python-pgzero'])
    expect(h.session.state.problem?.code).toBe('python-runtime')
    expect(h.log).toEqual(['unmount'])
    expect(h.parsers).toEqual([])
  })

  test('com a release que abre o Pygame Zero, cada tela recebe a apresentação do Pygame Zero', async () => {
    const h = pythonHarness({ engine: 'python-pgzero' })
    await h.session.start()
    expect(h.session.state.problem).toBeNull()
    expect(h.session.state.phase).toBe('playing')
    expect(h.asked).toEqual(['python-pgzero'])
    expect(h.presentations).toHaveLength(4)
    const compiled = rules('python-pgzero')
    for (const presentation of h.presentations) {
      const read = readPgzeroFramePresentation(presentation, compiled)
      expect(read.appearance.map((item) => item.role)).toEqual(['player', 'item', 'item'])
      // A apresentação do Turtle não serve ao quadro do Pygame Zero.
      expect(() => readTurtleFramePresentation(presentation, compiled)).toThrow()
    }
    await h.session.stop()
    expect(h.live.size).toBe(0)
  })

  test('o Turtle continua perguntando pela própria release e recebendo a própria apresentação', async () => {
    const h = pythonHarness()
    await h.session.start()
    expect(h.asked).toEqual(['python-turtle'])
    expect(() => readTurtleFramePresentation(h.presentations[0], rules())).not.toThrow()
    await h.session.stop()
  })
})
