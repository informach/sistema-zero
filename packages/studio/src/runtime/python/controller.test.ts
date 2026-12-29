import { expect, test } from 'bun:test'
import { pythonEnvironmentFixture } from '../../state/fixtures/pythonEnvironment'
import type { StudioRuntimeEnvironment } from '../environment'
import { createStudioRuntimeRegistry } from '../registry'
import type { StudioHostAudioPreference, StudioRuntimeEvent, StudioRuntimeSession } from '../types'
import { createPythonExecutionController } from './controller'
import {
  PRIVATE_PYTHON_MULTIPLAYER,
  type PythonMultiplayerAdmission,
} from './multiplayer/admission'
import { preparePythonExecutionSnapshot } from './snapshot'

async function fixture(kind: 'classic' | 'pro' = 'classic', background = false) {
  const { project, environment: original } = await pythonEnvironmentFixture(kind)
  let currentProject = project
  let revoked = false
  let frames = 0
  let runs = 0
  let inputs = 0
  let evaluations = 0
  let allowRepl = true
  let epoch = 1
  let muted = false
  let multiplayer: PythonMultiplayerAdmission | undefined
  const requests: (PythonMultiplayerAdmission | undefined)[] = []
  const audioPreferences: (StudioHostAudioPreference | undefined)[] = []
  const runMutes: boolean[] = []
  const backgroundRequests: (true | undefined)[] = []
  const sessions: StudioRuntimeSession[] = []
  const listeners = new Map<StudioRuntimeSession, Set<(event: StudioRuntimeEvent) => void>>()
  let beforePrepare = async () => {}
  const environment: StudioRuntimeEnvironment = {
    ...original,
    access: () => ({
      ...original.access(project),
      releaseStatus: revoked ? 'revoked' : 'active',
      hostOperations: [
        { capability: 'execute', state: 'available' },
        { capability: 'python-repl', state: 'available' },
      ],
      grantedCapabilities: allowRepl ? ['execute', 'python-repl'] : ['execute'],
    }),
    registry: createStudioRuntimeRegistry([
      {
        id: 'test-controller',
        profileId: project.runtime.profileId,
        programmingLanguage: 'python',
        kinds: ['classic', 'pro'],
        load: async () => ({
          id: 'test-controller',
          prepare: async (input) => {
            const { identity, hostAudio, pythonBackground } = input
            requests.push(input[PRIVATE_PYTHON_MULTIPLAYER])
            audioPreferences.push(hostAudio)
            backgroundRequests.push(pythonBackground)
            await beforePrepare()
            const callbacks = new Set<(event: StudioRuntimeEvent) => void>()
            const session: StudioRuntimeSession = {
              identity,
              playback: { kind: 'stop-only' },
              repl: {
                kind: 'python',
                evaluate: async () => {
                  evaluations++
                },
              },
              run: async () => {
                runMutes.push(hostAudio?.getMuted() ?? false)
                expect(revoked).toBe(false)
                runs++
                for (const callback of callbacks)
                  callback({ identity, sequence: 1, type: 'state', state: 'running' })
              },
              subscribe: (listener) => {
                callbacks.add(listener)
                return () => {
                  callbacks.delete(listener)
                }
              },
              stop: async () => {},
              dispose: async () => {
                callbacks.clear()
              },
              provideInput: async () => {
                inputs++
              },
            }
            sessions.push(session)
            listeners.set(session, callbacks)
            return session
          },
        }),
      },
    ]),
  }
  const controller = createPythonExecutionController({
    ...(background ? { background: true as const } : {}),
    instanceId: 'test',
    environment: () => environment,
    project: () => currentProject,
    canExecute: () => true,
    writerEpoch: () => epoch,
    audioMuted: () => muted,
    multiplayer: () => multiplayer,
    mountFrame: () => {
      frames++
      let removed = false
      return {
        frame: document.createElement('iframe'),
        release: () => {
          if (!removed) frames--
          removed = true
        },
      }
    },
  })
  return {
    project,
    environment,
    controller,
    sessions,
    audioPreferences,
    runMutes,
    backgroundRequests,
    requests,
    admit: (request: PythonMultiplayerAdmission) => {
      multiplayer = request
    },
    mute: (value: boolean) => {
      muted = value
      controller.syncAudioPreference()
    },
    listeners,
    runs: () => runs,
    inputs: () => inputs,
    evaluations: () => evaluations,
    denyRepl: () => {
      allowRepl = false
    },
    switchProject: () => {
      currentProject = { ...project, id: 'another-project' }
    },
    frames: () => frames,
    revoke: () => {
      revoked = true
    },
    epoch: () => {
      epoch++
    },
    sameSourceCopy: () => {
      currentProject = { ...currentProject }
    },
    changeSource: () => {
      currentProject = { ...project, name: 'Changed while preparing' }
    },
    beforePrepare: (callback: () => Promise<void>) => {
      beforePrepare = callback
    },
  }
}

for (const kind of ['classic', 'pro'] as const)
  for (const background of [false, true])
    test(`${kind}: background=${background} is host presentation and preserves the program revision`, async () => {
      const f = await fixture(kind, background)
      const before = await preparePythonExecutionSnapshot(f.project)
      try {
        await f.controller.run()
        expect(f.backgroundRequests).toEqual([background ? true : undefined])
        expect(f.sessions[0]?.identity.revision).toBe(before.revision)
        expect(f.project).not.toHaveProperty('pythonBackground')
        expect(f.runs()).toBe(1)
      } finally {
        await f.controller.dispose()
      }
    })

test('host audio preference follows pending prepare without restarting and retired capabilities cannot unmute', async () => {
  const f = await fixture()
  const entered = Promise.withResolvers<void>(),
    gate = Promise.withResolvers<void>()
  f.beforePrepare(async () => {
    entered.resolve()
    await gate.promise
  })
  const running = f.controller.run()
  await entered.promise
  f.mute(true)
  gate.resolve()
  await running
  expect(f.runMutes).toEqual([true])
  const preference = f.audioPreferences[0]
  expect(preference).toBeDefined()
  if (!preference) throw new Error('Host audio preference was not forwarded')
  const observed: boolean[] = []
  preference.subscribe(() => observed.push(preference.getMuted()))
  f.mute(false)
  f.mute(true)
  expect(observed).toEqual([false, true])
  expect(f.runs()).toBe(1)
  expect(f.frames()).toBe(1)
  await f.controller.stop()
  f.mute(false)
  expect(observed).toEqual([false, true])
  expect(() => preference.getMuted()).toThrow()
  await f.controller.dispose()
})

test('context disposal stops an existing run and prevents starting another in the revoked environment', async () => {
  const f = await fixture()
  const context = new AbortController()
  f.environment.signal = context.signal
  const original = JSON.stringify(f.project)
  await f.controller.run()
  expect(f.frames()).toBe(1)
  context.abort()
  expect(f.controller.getSnapshot().status).toBe('failed')
  await f.controller.stop()
  expect(f.frames()).toBe(0)
  expect(f.listeners.get(f.sessions[0]!)?.size).toBe(0)
  await expect(f.controller.run()).rejects.toThrow()
  expect(f.runs()).toBe(1)
  expect(JSON.stringify(f.project)).toBe(original)
  await f.controller.dispose()
})

test('revocation and Stop during ready prevent dispatch of the old run', async () => {
  for (const action of ['revoke', 'stop'] as const) {
    const f = await fixture()
    f.controller.subscribe(() => {
      if (f.controller.getSnapshot().status === 'ready') {
        if (action === 'revoke') f.revoke()
        else void f.controller.stop()
      }
    })
    await expect(f.controller.run()).rejects.toThrow()
    expect(f.runs()).toBe(0)
    await f.controller.dispose()
    expect(f.frames()).toBe(0)
  }
})

test('a restart during ready runs only the replacement generation', async () => {
  const f = await fixture()
  let restart: Promise<void> | undefined
  let started = false
  f.controller.subscribe(() => {
    if (!started && f.controller.getSnapshot().status === 'ready') {
      started = true
      restart = f.controller.run()
    }
  })
  await expect(f.controller.run()).rejects.toThrow()
  await restart
  expect(f.runs()).toBe(1)
  expect(f.controller.getSnapshot().identity?.runId).toBe(f.sessions[1]!.identity.runId)
  expect(f.frames()).toBe(1)
  await f.controller.dispose()
  expect(f.frames()).toBe(0)
})

test('late preparation after Stop or a source change cannot start a stale program', async () => {
  for (const action of ['stop', 'edit'] as const) {
    const f = await fixture()
    let release!: () => void
    let entered!: () => void
    const started = new Promise<void>((resolve) => {
      entered = resolve
    })
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    f.beforePrepare(async () => {
      entered()
      await gate
    })
    const run = f.controller.run()
    await started
    if (action === 'stop') await f.controller.stop()
    else f.changeSource()
    release()
    await expect(run).rejects.toThrow()
    expect(f.runs()).toBe(0)
    await f.controller.dispose()
    expect(f.frames()).toBe(0)
  }
})

test('writer epochs and fresh grants protect commands after a successful start', async () => {
  for (const action of ['epoch', 'revoke'] as const) {
    const f = await fixture()
    await f.controller.run()
    if (action === 'epoch') f.epoch()
    else f.revoke()
    await expect(f.controller.input('input', { kind: 'line', text: 'late' })).rejects.toThrow()
    expect(f.inputs()).toBe(0)
    await f.controller.dispose()
    expect(f.frames()).toBe(0)
  }
})

test('automatic and explicit cover requests share one capture, and Stop revokes both', async () => {
  const f = await fixture()
  await f.controller.run()
  let release!: () => void
  let captures = 0
  let captureStarted!: () => void
  const started = new Promise<void>((resolve) => {
    captureStarted = resolve
  })
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  f.sessions[0]!.captureSnapshot = async () => {
    captures++
    captureStarted()
    await gate
    return null
  }
  const first = f.controller.capture()
  const second = f.controller.capture()
  await started
  expect(captures).toBe(1)
  const results = Promise.allSettled([first, second])
  await f.controller.stop()
  release()
  expect((await results).map((result) => result.status)).toEqual(['rejected', 'rejected'])
  await f.controller.dispose()
})

test('REPL checks its own grant and current project independently of execute permission', async () => {
  for (const action of ['allowed', 'deny', 'switch', 'classic'] as const) {
    const f = await fixture(action === 'classic' ? 'classic' : 'pro')
    try {
      await f.controller.run()
      if (action === 'deny') f.denyRepl()
      if (action === 'switch') f.switchProject()
      if (action === 'allowed') {
        await f.controller.evaluate('command', '2 + 2')
        expect(f.evaluations()).toBe(1)
      } else {
        await expect(f.controller.evaluate('command', '2 + 2')).rejects.toThrow()
        expect(f.evaluations()).toBe(0)
      }
    } finally {
      await f.controller.dispose()
    }
  }
})

test('context authorization receives the real snapshot revision before a frame or run exists', async () => {
  const f = await fixture('pro')
  const snapshot = await preparePythonExecutionSnapshot(f.project)
  const operations: string[] = []
  f.environment.authorize = async ({ project, operation, revision, signal }) => {
    signal.throwIfAborted()
    expect(project).toBe(f.project)
    expect(revision).toBe(snapshot.revision)
    operations.push(operation)
    if (operations.length === 1) {
      expect(f.frames()).toBe(0)
      expect(f.runs()).toBe(0)
    }
  }
  await f.controller.run()
  await f.controller.input('input', { kind: 'line', text: 'ok' })
  await f.controller.evaluate('repl', '2 + 2')
  expect(operations).toEqual(['execute', 'execute', 'python-repl'])
  f.environment.authorize = async () => {
    throw new Error('Acesso revogado')
  }
  await expect(f.controller.evaluate('denied', '3 + 3')).rejects.toThrow('revogado')
  expect(f.evaluations()).toBe(1)
  await expect(f.controller.run()).rejects.toThrow('revogado')
  expect(f.runs()).toBe(1)
  expect(f.frames()).toBe(0)
  await f.controller.dispose()
})

test('a carga cancela quando a store troca o objeto do projeto, mesmo com a mesma fonte', async () => {
  // Reprodução do achado 6 do laboratório: `project()` lido da store e um objeto novo e igual
  // (blocksState, modo, atualização regional) no meio da carga.
  const f = await fixture()
  let entered!: () => void
  let release!: () => void
  const started = new Promise<void>((resolve) => {
    entered = resolve
  })
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  f.environment.authorize = async () => {
    entered()
    await pending
  }
  const run = f.controller.run()
  await started
  f.sameSourceCopy()
  release()
  await expect(run).rejects.toThrow()
  expect(f.runs()).toBe(0)
  await f.controller.dispose()
})

test('late authorization after Stop or editing cannot start the captured project', async () => {
  for (const action of ['stop', 'edit'] as const) {
    const f = await fixture()
    let entered!: () => void
    let release!: () => void
    const started = new Promise<void>((resolve) => {
      entered = resolve
    })
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    f.environment.authorize = async () => {
      entered()
      await pending
    }
    const run = f.controller.run()
    await started
    if (action === 'stop') await f.controller.stop()
    else f.changeSource()
    release()
    await expect(run).rejects.toThrow()
    expect(f.runs()).toBe(0)
    expect(f.frames()).toBe(0)
    await f.controller.dispose()
  }
})

test('a Multiplayer request is a revocable parent capability outside the source and snapshot', async () => {
  const f = await fixture(),
    scope = new AbortController()
  const request: PythonMultiplayerAdmission = {
    signal: scope.signal,
    async prepare() {
      throw new Error('Provider-only capability')
    },
  }
  const before = await preparePythonExecutionSnapshot(f.project)
  try {
    f.admit(request)
    await f.controller.run()
    expect(f.requests).toEqual([request])
    expect(f.sessions[0]?.identity.revision).toBe(before.revision)
    expect(f.project).not.toHaveProperty('multiplayer')
    scope.abort()
    expect(f.controller.getSnapshot().status).toBe('failed')
    await expect(f.controller.evaluate('late', '1')).rejects.toThrow()
    expect(f.evaluations()).toBe(0)
  } finally {
    await f.controller.dispose()
  }
})

test('revoking a Multiplayer request during provider preparation cannot start a late generation', async () => {
  const f = await fixture(),
    scope = new AbortController(),
    entered = Promise.withResolvers<void>(),
    pending = Promise.withResolvers<void>()
  f.admit({
    signal: scope.signal,
    async prepare() {
      throw new Error('Provider-only capability')
    },
  })
  f.beforePrepare(async () => {
    entered.resolve()
    await pending.promise
  })
  const run = f.controller.run()
  await entered.promise
  scope.abort()
  pending.resolve()
  await expect(run).rejects.toThrow()
  expect(f.runs()).toBe(0)
  expect(f.frames()).toBe(0)
  await f.controller.dispose()
})
