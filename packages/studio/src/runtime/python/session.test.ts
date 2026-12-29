import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer'
import { StudioPythonDistributionSchema } from '@sistemazero/core/studio/python-runtime-distribution'
import {
  PYTHON_BACKGROUND_FOCUS_FEATURE,
  PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  PYTHON_PROJECT_SPRITE_FRAME_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { createSandboxBridge } from '@sistemazero/multiplayer-client/bridge'
import { authoringFixture } from '../../../../multiplayer-client/tests/support/authoring-fixture'
import type { LocalMultiplayerExecution } from '../../official-extensions/multiplayer/bridge/localExecution'
import { pythonEnvironmentFixture } from '../../state/fixtures/pythonEnvironment'
import type { StudioRuntimeSession } from '../types'
import type { PythonFrameCommand, PythonFrameInitialization } from './frameProtocol'
import type { PythonMultiplayerAdmission } from './multiplayer/admission'
import { PGZERO_EXTENSION } from './pgzero/contract'
import { PYGAME_EXTENSION } from './pygame/contract'
import {
  preparePythonFrameSession,
  pythonPgzeroPresentation,
  pythonTurtlePresentation,
} from './session'
import { preparePythonExecutionSnapshot } from './snapshot'
import { TURTLE_EXTENSION } from './turtle/contract'
import { pythonWebBytesSha256 } from './webFiles'

const originalCaches = Object.getOwnPropertyDescriptor(globalThis, 'caches')
const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup()
  mock.restore()
  if (originalCaches) Object.defineProperty(globalThis, 'caches', originalCaches)
  else Reflect.deleteProperty(globalThis, 'caches')
})
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
type FramePort = Pick<MessagePort, 'postMessage' | 'close'>
const isFramePort = (value: unknown): value is FramePort =>
  typeof value === 'object' &&
  value !== null &&
  'postMessage' in value &&
  typeof value.postMessage === 'function' &&
  'close' in value &&
  typeof value.close === 'function'

async function fixture(
  mission = false,
  background = false,
  supportsBackground = false,
  requirePintaScenes = false,
  turtle = false,
  pgzero = false,
  multiplayerRequest?: PythonMultiplayerAdmission,
  supportsMultiplayer = false,
  spriteFrames = false,
) {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  const original = environment.catalog.releases[0]
  if (!original?.manifest.python) throw new Error('Missing inert Python release')
  const bytes = new TextEncoder().encode('inert public bytes')
  const digest = await pythonWebBytesSha256(bytes)
  const distribution = StudioPythonDistributionSchema.parse({
    version: 1,
    pythonVersion: '3.14.2',
    pyodideVersion: '314.0.7',
    features: [
      ...(supportsBackground ? [PYTHON_BACKGROUND_FOCUS_FEATURE] : []),
      ...(spriteFrames ? [PYTHON_PROJECT_SPRITE_FRAME_FEATURE] : []),
      ...(supportsMultiplayer ? [PYTHON_MULTIPLAYER_TURTLE_FEATURE] : []),
    ],
    providedModules: [],
    previewHostAudioVersion: 1,
    files: [
      'frame.html',
      'frame.mjs',
      'worker.mjs',
      'pyodide.mjs',
      'pyodide.asm.mjs',
      'pyodide.asm.wasm',
      'python_stdlib.zip',
      'pyodide-lock.json',
      'LICENSE-pyodide.txt',
      'LICENSE-python.txt',
      'SOURCES.txt',
    ].map((path) => ({ path, bytes: bytes.length, sha256: digest })),
  })
  const release = await createStudioRuntimeRelease({
    ...original.manifest,
    python: { ...original.manifest.python, features: distribution.features },
    artifacts: distribution.files.map(({ path, sha256 }) => ({ path, sha256 })),
  })
  const snapshot = await preparePythonExecutionSnapshot(project)
  if (requirePintaScenes) snapshot.configuration.extensions = [PYGAME_EXTENSION]
  if (turtle) snapshot.configuration.extensions = [TURTLE_EXTENSION]
  if (pgzero) snapshot.configuration.extensions = [PGZERO_EXTENSION]
  if (multiplayerRequest)
    snapshot.configuration.extensions = [
      TURTLE_EXTENSION,
      { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
    ]
  snapshot.configuration.runtime = {
    profileId: release.profileId,
    releaseId: release.releaseId,
    manifestSha256: release.manifestSha256,
  }
  snapshot.configuration.python.dependencyLock.runtimeManifestSha256 = release.manifestSha256
  const identity = {
    projectId: snapshot.projectId,
    revision: snapshot.revision,
    instanceId: crypto.randomUUID(),
    runId: crypto.randomUUID(),
    writerEpoch: null,
    runtimeManifestSha256: release.manifestSha256,
  }
  const frame = document.createElement('iframe')
  // DOM navigation is the controlled boundary. Happy DOM deliberately disables
  // iframe loading; session, metadata validation and MessageChannels stay real.
  const child = window
  let source = 'about:blank'
  let closed!: () => void
  const closure = new Promise<void>((resolve) => {
    closed = resolve
  })
  Object.defineProperty(frame, 'isConnected', { value: true })
  Object.defineProperty(frame, 'contentWindow', { value: child })
  Object.defineProperty(frame, 'src', {
    get: () => source,
    set: (value: string) => {
      source = value
      if (value === 'about:blank') closed()
    },
  })
  const scope = new AbortController()
  const calls: { url: string; signal: AbortSignal | undefined }[] = []
  const transfers: { data: unknown; ports: FramePort[] }[] = []
  const transferErrors: Error[] = []
  let admitted!: () => void
  const admission = new Promise<void>((resolve) => {
    admitted = resolve
  })
  let opens = 0,
    settled = false
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: {
      async keys() {
        return []
      },
      async delete() {
        return false
      },
      async open() {
        opens++
        throw new Error('No byte cache should open during negotiation')
      },
    },
  })
  let complete!: (response: Response) => void
  let deny!: (reason: unknown) => void
  const response = new Promise<Response>((resolve, reject) => {
    complete = resolve
    deny = reject
  })
  spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
      async (url: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
        calls.push({ url: String(url), signal: init?.signal ?? undefined })
        return response
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  )
  spyOn(child, 'postMessage').mockImplementation((...args: unknown[]) => {
    const ports = args[2]
    if (!Array.isArray(ports) || !ports.every(isFramePort)) {
      const error = new Error('Expected transferred MessagePort capabilities')
      transferErrors.push(error)
      throw error
    }
    transfers.push({ data: args[0], ports })
    admitted()
  })
  const preparation = preparePythonFrameSession({
    ...(mission ? { mission: true } : {}),
    ...(requirePintaScenes ? { requirePintaScenes: true as const } : {}),
    ...(background ? { background: true as const } : {}),
    frame,
    frameURL: new URL(`https://runtime.test/v1/runtimes/${release.manifestSha256}/frame.html`),
    identity,
    snapshot,
    signal: scope.signal,
    ...(multiplayerRequest ? { multiplayer: multiplayerRequest } : {}),
  }).then(
    (session) => {
      settled = true
      return { session, error: undefined }
    },
    (error: unknown) => {
      settled = true
      return { session: undefined, error }
    },
  )
  cleanups.push(async () => {
    scope.abort()
    complete(Response.json({ release, distribution }))
    const outcome = await preparation
    await outcome.session?.dispose()
    await closure
    for (const transfer of transfers) for (const port of transfer.ports) port.close()
    frame.remove()
  })
  return {
    frame,
    scope,
    calls,
    transfers,
    preparation,
    duplicate: () =>
      preparePythonFrameSession({
        frame,
        frameURL: new URL(`https://runtime.test/v1/runtimes/${release.manifestSha256}/frame.html`),
        identity,
        snapshot,
        signal: scope.signal,
      }),
    admitted: () =>
      Promise.race([
        admission,
        preparation.then((outcome) => {
          throw new AggregateError(
            [...transferErrors, outcome.error],
            'Session ended before admission',
          )
        }),
      ]),
    opens: () => opens,
    settled: () => settled,
    complete: (value = Response.json({ release, distribution })) => complete(value),
    deny,
    hello(
      boot = true,
      origin = 'null',
      challenge = new URL(frame.src).hash.slice(1),
      source: Window | null = child,
    ) {
      window.dispatchEvent(
        new MessageEvent('message', {
          source,
          origin,
          data: {
            type: 'python-frame-ready',
            protocol: 1,
            challenge,
            ...(boot ? { bootResources: 1 } : {}),
          },
        }),
      )
    },
    async prepared(): Promise<StudioRuntimeSession> {
      const transfer = transfers[0]
      if (!transfer?.data || typeof transfer.data !== 'object' || !('challenge' in transfer.data))
        throw new Error('Missing admitted frame initialization')
      const channel = transfer.ports[0]
      if (!channel) throw new Error('Missing frame channel')
      const common = { protocol: 1, challenge: transfer.data.challenge, identity }
      channel.postMessage({
        ...common,
        sequence: 1,
        type: 'event',
        event: { type: 'state', state: 'ready' },
      })
      channel.postMessage({ ...common, sequence: 2, type: 'prepared' })
      const result = await preparation
      if (!result.session) throw result.error
      return result.session
    },
  }
}

test('a background Python frame does not delegate focus to its hidden document', async () => {
  const value = await fixture(false, true)
  expect(value.frame.allow).toBe("focus-without-user-activation 'none'")
})

test('a background Python run refuses an old verified release before admitting executable state', async () => {
  const value = await fixture(false, true)
  value.complete()
  value.hello()
  await expect(value.admitted()).rejects.toThrow('Session ended before admission')
  const result = await value.preparation
  expect(result.error).toBeInstanceOf(Error)
  expect((result.error as Error).message).toContain('Atualize o ambiente Python')
  expect(value.transfers).toHaveLength(0)
})

test('a capable verified release receives background presentation outside the learner snapshot', async () => {
  const value = await fixture(false, true, true)
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  expect(initialization.background).toBe(true)
  expect(initialization.snapshot).not.toHaveProperty('background')
  expect(value.frame.allow).toBe("focus-without-user-activation 'none'")
  const session = await value.prepared()
  await session.dispose()
})

test('mission reads use the authenticated generation and are rejected after disposal', async () => {
  const value = await fixture(true)
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  const remote = value.transfers[0]!.ports[0] as MessagePort
  expect(initialization.mission).toBe(true)
  let sequence = 2
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'mission-observe')
      emit({
        type: 'mission-result',
        requestId: command.requestId,
        result: { observation: { type: 'value', observed: { found: true, value: 8 } } },
      })
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  await session.run()
  if (!session.observePythonMission) throw new Error('Missing mission read capability')
  expect(await session.observePythonMission({ type: 'value', path: 'pontos' })).toEqual({
    observation: { type: 'value', observed: { found: true, value: 8 } },
  })
  await session.dispose()
  await expect(session.observePythonMission({ type: 'value', path: 'pontos' })).rejects.toThrow()
})

test('a tecla de Meus testes vai pelo canal da execução, e o quadro antigo só recusa o comando', async () => {
  const value = await fixture()
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  const remote = value.transfers[0]!.ports[0] as MessagePort
  let sequence = 2
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  const keys: { key: string; down: boolean }[] = []
  // O quadro novo conhece a tecla; o de antes dela responde como a qualquer comando desconhecido.
  let knowsKeys = true
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'key') {
      if (!knowsKeys) {
        emit({
          type: 'ack',
          commandId: command.commandId,
          ok: false,
          error: 'Comando de execução inválido.',
        })
        return
      }
      keys.push({ key: command.key, down: command.down })
    }
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  if (!session.pressKey) throw new Error('Missing key capability')
  await session.run()
  await session.pressKey('Enter', true)
  await session.pressKey('Enter', false)
  expect(keys).toEqual([
    { key: 'Enter', down: true },
    { key: 'Enter', down: false },
  ])
  knowsKeys = false
  await expect(session.pressKey('a', true)).rejects.toThrow('Comando de execução inválido.')
  // A recusa não derruba a execução: o programa segue respondendo.
  knowsKeys = true
  await session.pressKey('a', true)
  expect(keys.at(-1)).toEqual({ key: 'a', down: true })
  await session.dispose()
})

async function turtleChannel(turtle: boolean, pgzero = false) {
  const value = await fixture(false, false, false, false, turtle, pgzero)
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  const remote = value.transfers[0]!.ports[0] as MessagePort
  let sequence = 2
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  const batches: unknown[] = []
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'turtle-presentation') batches.push(command.batch)
    if (command.type === 'pgzero-presentation') batches.push(command.batch)
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  return { session, emit, batches }
}

const presentationBatch = {
  version: 1 as const,
  layer: 1,
  operations: [{ op: 'hud' as const, lines: ['Vez do Jogador 1'] }],
}

test('a partida Turtle vai pela porta desta execução e nada passa depois de parar', async () => {
  const { session, emit, batches } = await turtleChannel(true)
  const port = pythonTurtlePresentation(session)
  if (!port) throw new Error('Missing Turtle presentation port')
  expect(port.open).toBe(true)
  await session.run()
  await port.apply(presentationBatch)
  expect(batches).toEqual([presentationBatch])
  // Um lote inválido é recusado antes de sair da página.
  await expect(
    port.apply({ ...presentationBatch, operations: [{ op: 'pixels' }] } as never),
  ).rejects.toThrow('desconhecida')
  expect(batches).toHaveLength(1)
  const keys: [string, boolean][] = []
  port.subscribeKeys((key, down) => keys.push([key, down]))
  emit({ type: 'turtle-presentation-key', key: 'ArrowUp', down: true })
  await tick()
  expect(keys).toEqual([['ArrowUp', true]])
  await session.stop()
  expect(port.open).toBe(false)
  await expect(port.apply(presentationBatch)).rejects.toThrow('não recebe mais')
  expect(batches).toHaveLength(1)
  expect(keys).toHaveLength(1)
  expect(port.subscribeKeys(() => keys.push(['x', true]))).toBeFunction()
})

test('uma execução sem Turtle não tem porta da partida e recusa uma tecla de partida', async () => {
  const { session, emit } = await turtleChannel(false)
  expect(pythonTurtlePresentation(session)).toBeNull()
  const events: string[] = []
  session.subscribe((event) => events.push(event.type))
  emit({ type: 'turtle-presentation-key', key: 'ArrowUp', down: true })
  await tick()
  expect(events).toContain('failed')
})

const pgzeroBatch = {
  version: 1 as const,
  layer: 1,
  operations: [{ op: 'hud' as const, lines: ['Pontos da família: 1'] }],
}

test('a partida Pygame Zero vai pela porta desta execução e nada passa depois de parar', async () => {
  const { session, emit, batches } = await turtleChannel(false, true)
  expect(pythonTurtlePresentation(session)).toBeNull()
  const port = pythonPgzeroPresentation(session)
  if (!port) throw new Error('Missing Pygame Zero presentation port')
  expect(port.open).toBe(true)
  await session.run()
  await port.apply(pgzeroBatch)
  expect(batches).toEqual([pgzeroBatch])
  // Um lote inválido é recusado antes de sair da página.
  await expect(
    port.apply({ ...pgzeroBatch, operations: [{ op: 'stroke', id: 1 }] } as never),
  ).rejects.toThrow('desconhecida')
  expect(batches).toHaveLength(1)
  const inputs: unknown[] = []
  port.subscribeInput((input) => inputs.push(input))
  emit({ type: 'pgzero-presentation-input', input: { kind: 'key', key: 'ArrowUp', down: true } })
  emit({ type: 'pgzero-presentation-input', input: { kind: 'pointer', x: 3, y: -4, down: true } })
  await tick()
  expect(inputs).toEqual([
    { kind: 'key', key: 'ArrowUp', down: true },
    { kind: 'pointer', x: 3, y: -4, down: true },
  ])
  await session.stop()
  expect(port.open).toBe(false)
  await expect(port.apply(pgzeroBatch)).rejects.toThrow('não recebe mais')
  // A entrada de uma execução encerrada não chega mais à ponte.
  emit({ type: 'pgzero-presentation-input', input: { kind: 'key', key: 'ArrowUp', down: false } })
  await tick()
  expect(batches).toHaveLength(1)
  expect(inputs).toHaveLength(2)
  expect(port.subscribeInput(() => inputs.push('depois'))).toBeFunction()
})

test('o Turtle não recebe a partida Pygame Zero, e o contrário também não', async () => {
  const turtle = await turtleChannel(true)
  expect(pythonPgzeroPresentation(turtle.session)).toBeNull()
  const turtleEvents: string[] = []
  turtle.session.subscribe((event) => turtleEvents.push(event.type))
  turtle.emit({ type: 'pgzero-presentation-input', input: { kind: 'key', key: 'a', down: true } })
  await tick()
  expect(turtleEvents).toContain('failed')
  const pgzero = await turtleChannel(false, true)
  const events: string[] = []
  pgzero.session.subscribe((event) => events.push(event.type))
  pgzero.emit({ type: 'turtle-presentation-key', key: 'ArrowUp', down: true })
  await tick()
  expect(events).toContain('failed')
})

test('pausar e avançar 1 quadro: a sessão espera o quadro em que o programa parou', async () => {
  const value = await fixture()
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  const remote = value.transfers[0]!.ports[0] as MessagePort
  let sequence = 2
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  const commands: string[] = []
  let frame = 10
  // O Turtle (e o quadro anterior ao comando) recusa a pausa.
  let pausable = true
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'pause' || command.type === 'step') {
      if (!pausable) {
        emit({
          type: 'ack',
          commandId: command.commandId,
          ok: false,
          error: 'Este programa ainda não pausa pelo Estúdio.',
        })
        return
      }
      commands.push(command.type === 'pause' ? `pause:${command.on}` : 'step')
      emit({ type: 'ack', commandId: command.commandId, ok: true })
      // O programa para no próximo quadro pintado.
      if (command.type === 'step' || command.on) emit({ type: 'pause', held: true, frame: ++frame })
      return
    }
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  if (!session.pausePython || !session.stepPython) throw new Error('Missing pause capability')
  await session.run()
  expect(await session.pausePython(true)).toEqual({ frame: 11 })
  expect(await session.stepPython()).toEqual({ frame: 12 })
  expect(await session.pausePython(false)).toBeNull()
  expect(commands).toEqual(['pause:true', 'step', 'pause:false'])
  pausable = false
  await expect(session.pausePython(true)).rejects.toThrow(
    'Este programa ainda não pausa pelo Estúdio.',
  )
  await session.dispose()
})

test('routes audio over the authenticated session channel and correlates its response', async () => {
  const value = await fixture()
  value.complete()
  value.hello()
  await value.admitted()
  const transfer = value.transfers[0]!
  const initialization = transfer.data as PythonFrameInitialization
  const remote = transfer.ports[0] as MessagePort
  let sequence = 2
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  let received!: (value: Extract<PythonFrameCommand, { type: 'audio-response' }>) => void
  const response = new Promise<Extract<PythonFrameCommand, { type: 'audio-response' }>>(
    (resolve) => {
      received = resolve
    },
  )
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'audio-response') received(command)
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  await session.run()
  emit({
    type: 'audio-request',
    requestId: 'audio-1',
    request: '{"version":1,"op":"stop","id":null}',
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const result = await Promise.race([
      response,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Missing correlated audio response')), 1500)
      }),
    ])
    expect(result.requestId).toBe('audio-1')
    expect(JSON.parse(result.response)).toEqual({ version: 1, ok: true })
  } finally {
    clearTimeout(timer)
  }
})

test('prepares pinned public metadata in parallel but transfers nothing before a valid frame hello', async () => {
  const f = await fixture()
  await tick()
  expect(f.frame.allow).toBe('focus-without-user-activation')
  expect(f.frame.sandbox.value).toBe('allow-scripts allow-pointer-lock')
  expect(f.calls).toHaveLength(1)
  expect(f.calls[0]?.url).toContain('/v1/runtime-deployments/')
  expect(f.transfers).toEqual([])
  expect(f.opens()).toBe(0)
  expect(f.settled()).toBe(false)
  f.complete()
  await tick()
  expect(f.transfers).toEqual([])
  f.hello()
  await f.admitted()
  expect(f.transfers).toHaveLength(1)
  expect(f.transfers[0]?.ports).toHaveLength(2)
  expect(f.opens()).toBe(0)
  await f.prepared()
})

test('a hello without the current boot protocol is refused before any channel transfer', async () => {
  const f = await fixture()
  f.complete()
  f.hello(false)
  const result = await f.preparation
  expect(result.error).toMatchObject({ reasonCode: 'python-frame-failed' })
  expect(f.transfers).toEqual([])
  expect(f.opens()).toBe(0)
  expect(f.frame.src).toBe('about:blank')
})

test('metadata failure only fails a session after its valid hello negotiates boot resources', async () => {
  const f = await fixture()
  await tick()
  f.deny(new Error('Metadata offline'))
  await tick()
  expect(f.settled()).toBe(false)
  f.hello()
  const result = await f.preparation
  expect(result.error).toMatchObject({ reasonCode: 'python-frame-failed' })
  expect(f.transfers).toEqual([])
  expect(f.opens()).toBe(0)
  expect(f.frame.src).toBe('about:blank')
})

test('completed metadata never authorizes a forged origin, challenge or source', async () => {
  const f = await fixture()
  f.complete()
  f.hello(true, 'https://attacker.test')
  f.hello(true, 'null', '0'.repeat(64))
  f.hello(true, 'null', new URL(f.frame.src).hash.slice(1), null)
  await tick()
  expect(f.transfers).toEqual([])
  expect(f.settled()).toBe(false)
  f.hello()
  await f.admitted()
  await f.prepared()
})

for (const hello of [false, true]) {
  test(`withdrawal ${hello ? 'during' : 'before'} the hello retires late metadata without a channel or cache`, async () => {
    const f = await fixture()
    await tick()
    expect(f.calls).toHaveLength(1)
    if (hello) f.hello()
    f.scope.abort(new DOMException('Owner withdrew', 'AbortError'))
    expect((await f.preparation).error).toMatchObject({ name: 'AbortError' })
    let cancelled = 0
    f.complete(
      new Response(
        new ReadableStream({
          pull() {},
          cancel() {
            cancelled++
          },
        }),
      ),
    )
    await tick()
    expect(f.calls[0]?.signal?.aborted).toBe(true)
    expect(cancelled).toBe(1)
    expect(f.transfers).toEqual([])
    expect(f.opens()).toBe(0)
  })
}

test('an occupied iframe rejects another owner before starting another metadata request', async () => {
  const f = await fixture()
  await tick()
  await expect(f.duplicate()).rejects.toMatchObject({ reasonCode: 'frame-in-use' })
  expect(f.calls).toHaveLength(1)
  expect(f.transfers).toEqual([])
})

test('an admitted Pinta world never hands a snapshot to a release without its module', async () => {
  const probe = await fixture(false, false, false, true)
  probe.complete()
  probe.hello()
  const result = await probe.preparation
  expect(result.error).toMatchObject({
    message: 'Escolha um ambiente Python 2D que abra os cenários deste projeto.',
  })
  expect(probe.transfers).toEqual([])
  expect(probe.opens()).toBe(0)
})

test('project sprite poses keep their verified module address through the authenticated session', async () => {
  const value = await fixture(true, false, false, false, false, false, undefined, false, true)
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  const remote = value.transfers[0]!.ports[0] as MessagePort
  let sequence = 2
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  const address = {
    path: ['desenho'],
    modules: [{ name: '__main__', file: 'src/main.py', sha256: 'a'.repeat(64) }],
  }
  const pose = { x: 12, y: -4, frame: 3, generation: 1, errors: 0, paused: false }
  let responsePose: typeof pose | null = pose
  let changeAddress = false
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'mission-observe')
      emit({
        type: 'mission-result',
        requestId: command.requestId,
        result: {
          observation: {
            type: 'projectSprite',
            address: changeAddress ? { ...address, path: ['outro'] } : address,
            instances: [1],
            observed: { found: true, objectId: 7 },
          },
          pose: responsePose,
        },
      })
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  await session.run()
  if (!session.observePythonMission) throw new Error('Missing mission read capability')
  const probe = { type: 'projectSprite' as const, address }
  expect(await session.observePythonMission(probe)).toMatchObject({
    pose,
    observation: { address },
  })
  responsePose = null
  expect(await session.observePythonMission(probe)).toHaveProperty('pose', null)
  changeAddress = true
  await expect(session.observePythonMission(probe)).rejects.toThrow()
  await session.dispose()
})

test('an old verified SDK rejects project sprite frame reads before sending a probe and keeps ordinary reads usable', async () => {
  const value = await fixture(true)
  value.complete()
  value.hello()
  await value.admitted()
  const initialization = value.transfers[0]!.data as PythonFrameInitialization
  const remote = value.transfers[0]!.ports[0] as MessagePort
  let sequence = 2
  let probes = 0
  const emit = (body: Record<string, unknown>) =>
    remote.postMessage({
      ...body,
      protocol: 1,
      challenge: initialization.challenge,
      identity: initialization.identity,
      sequence: ++sequence,
    })
  remote.onmessage = (event: MessageEvent<PythonFrameCommand>) => {
    const command = event.data
    if (command.type === 'run') emit({ type: 'event', event: { type: 'state', state: 'running' } })
    if (command.type === 'mission-observe') {
      probes++
      emit({
        type: 'mission-result',
        requestId: command.requestId,
        result: { observation: { type: 'value', observed: { found: true, value: 8 } } },
      })
    }
    emit({ type: 'ack', commandId: command.commandId, ok: true })
  }
  remote.start()
  const session = await value.prepared()
  await session.run()
  if (!session.observePythonMission) throw new Error('Missing mission read capability')
  await expect(
    session.observePythonMission({
      type: 'projectSprite',
      address: {
        path: ['desenho'],
        modules: [{ name: '__main__', file: 'src/main.py', sha256: 'a'.repeat(64) }],
      },
    }),
  ).rejects.toThrow('ainda não confirma')
  expect(probes).toBe(0)
  expect(await session.observePythonMission({ type: 'value', path: 'pontos' })).toMatchObject({
    observation: { observed: { found: true, value: 8 } },
  })
  await session.dispose()
})

async function admissionFixture() {
  const kernel = await authoringFixture(),
    scope = new AbortController(),
    executionScope = new AbortController()
  let called = 0,
    attached = 0,
    ended = false
  let beforePrepare = async () => {}
  let finish: () => void = () => {}
  const closed = new Promise<'disposed'>((resolve) => {
    finish = () => resolve('disposed')
  })
  let host: Parameters<LocalMultiplayerExecution['attach']>[0] | undefined
  const execution: LocalMultiplayerExecution = {
    context: kernel.context,
    rules: kernel.rules,
    initial: kernel.initial,
    signal: executionScope.signal,
    sink: {
      sendInput() {},
      async sendAction() {},
      // Como a execução local: o fim da ponte (a tela soltou a partida) revoga a participação.
      async leave() {
        if (ended) return
        ended = true
        executionScope.abort()
        finish()
      },
    },
    closed,
    attach(bridge) {
      attached++
      host = bridge
      bridge.pushState(kernel.initial)
    },
    async close() {
      if (ended) return
      ended = true
      executionScope.abort()
      await host?.close()
      finish()
    },
  }
  const request: PythonMultiplayerAdmission = {
    signal: scope.signal,
    async prepare(snapshot, identity, _signal) {
      called++
      await beforePrepare()
      // This fixture can deliberately return after revocation, like a noncooperative transport.
      expect(identity.projectId).toBe(snapshot.projectId)
      expect(identity.revision).toBe(snapshot.revision)
      return {
        execution,
        declarationRules: kernel.rules,
        presentation: JSON.stringify({
          version: 1,
          appearance: kernel.rules.entities.map((entity) =>
            entity.id === 'hero'
              ? { role: 'turtle', size: 10, colorField: null }
              : { role: 'marker', shape: 'circle', size: 4, color: '#010203' },
          ),
          palette: ['#010203'],
          drawingBudget: 0,
          controls: { movement: null, buttons: [], keys: {} },
        }),
      }
    },
  }
  return {
    kernel,
    request,
    scope,
    called: () => called,
    attached: () => attached,
    ended: () => ended,
    waitClosed: () => closed,
    beforePrepare: (callback: () => Promise<void>) => {
      beforePrepare = callback
    },
    async close() {
      scope.abort()
      await execution.close()
      kernel.dispose()
    },
  }
}

test('an old verified runtime never invokes a Multiplayer admission factory or transfers its ports', async () => {
  const admission = await admissionFixture()
  try {
    const f = await fixture(false, false, false, false, false, false, admission.request, false)
    f.complete()
    f.hello()
    const result = await f.preparation
    expect(result.error).toBeInstanceOf(Error)
    expect(admission.called()).toBe(0)
    expect(f.transfers).toEqual([])
  } finally {
    await admission.close()
  }
})

test('a parent admission is invoked after the verified hello and adds exactly one separate room port', async () => {
  const admission = await admissionFixture()
  try {
    const f = await fixture(false, false, false, false, false, false, admission.request, true)
    f.complete()
    expect(admission.called()).toBe(0)
    f.hello()
    await f.admitted()
    expect(admission.called()).toBe(1)
    expect(admission.attached()).toBe(1)
    const transfer = f.transfers[0]
    if (!transfer) throw new Error('Missing frame admission')
    expect(transfer.ports).toHaveLength(3)
    const data: unknown = transfer.data
    expect(data).toHaveProperty('multiplayer.initialization.engineId', 'python-turtle')
    expect(data).not.toHaveProperty('snapshot.multiplayer')
    const session = await f.prepared()
    expect(pythonTurtlePresentation(session)).toBeNull() // Never two presentation owners.
    await session.dispose()
  } finally {
    await admission.close()
  }
})

test('o quadro que solta a partida antes da frase: a sessão falha com a frase do quadro, nunca com outra', async () => {
  // A perda do WebGL do Raylib: o quadro fecha a ponte da sala (release `disposed`) e manda o
  // `failed` com a frase pelo canal da execução, outra porta; o fechamento chega primeiro.
  const admission = await admissionFixture()
  try {
    const f = await fixture(false, false, false, false, false, false, admission.request, true)
    f.complete()
    f.hello()
    await f.admitted()
    const session = await f.prepared()
    const failures: string[] = []
    session.subscribe((event) => {
      if (event.type === 'failed') failures.push(event.message)
    })
    const transfer = f.transfers[0]
    const channel = transfer?.ports[0]
    const roomPort = transfer?.ports[2]
    if (!transfer?.data || typeof transfer.data !== 'object' || !('challenge' in transfer.data))
      throw new Error('Missing admitted frame initialization')
    if (!channel || !roomPort) throw new Error('Missing frame ports')
    const sandbox = await createSandboxBridge({
      port: roomPort as MessagePort,
      context: admission.kernel.context,
      rules: admission.kernel.rules,
    })
    sandbox.dispose()
    // A participação acabou pela soltura do quadro, e a frase ainda não chegou.
    expect(await admission.waitClosed()).toBe('disposed')
    await tick()
    expect(failures).toEqual([])
    const phrase = 'A placa de vídeo perdeu o desenho do jogo. Rode o jogo de novo.'
    channel.postMessage({
      protocol: 1,
      challenge: transfer.data.challenge,
      identity: session.identity,
      sequence: 3,
      type: 'event',
      event: { type: 'failed', code: 'runtime-unavailable', message: phrase },
    })
    while (failures.length === 0) await tick()
    expect(failures).toEqual([phrase])
  } finally {
    await admission.close()
  }
})

test('a room preparation returned after Stop is closed without transferring or attaching a capability', async () => {
  const admission = await admissionFixture(),
    entered = Promise.withResolvers<void>(),
    gate = Promise.withResolvers<void>()
  admission.beforePrepare(async () => {
    entered.resolve()
    await gate.promise
  })
  try {
    const f = await fixture(false, false, false, false, false, false, admission.request, true)
    f.complete()
    f.hello()
    await entered.promise
    f.scope.abort()
    gate.resolve()
    const result = await f.preparation
    expect(result.error).toBeInstanceOf(Error)
    // Observe the actual late callback, rather than sleeping for a guessed network delay.
    await admission.waitClosed()
    expect(admission.ended()).toBe(true)
    expect(admission.attached()).toBe(0)
    expect(f.transfers).toEqual([])
  } finally {
    gate.resolve()
    await admission.close()
  }
})
