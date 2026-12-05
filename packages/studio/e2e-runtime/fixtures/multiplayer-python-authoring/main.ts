import { MULTIPLAYER_AUTHORING_VERSION, validateRules } from '@sistemazero/core/multiplayer'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { StudioRuntimeSelectionSchema } from '@sistemazero/core/studio/project-environment'
import { StudioPythonRuntimeFeaturesSchema } from '@sistemazero/core/studio/python-runtime-features'
import { z } from 'zod'
import { createLocalMultiplayerExecution } from '../../../src/official-extensions/multiplayer/bridge/localExecution'
import {
  createRoomClock,
  type RoomClock,
} from '../../../src/official-extensions/multiplayer/simulator/clock'
import {
  type LocalRoomClient,
  openLocalRoom,
} from '../../../src/official-extensions/multiplayer/simulator/roomClient'
import { PRIVATE_PYTHON_MULTIPLAYER } from '../../../src/runtime/python/multiplayer/admission'
import { createPythonRuntimeProvider } from '../../../src/runtime/python/provider'
import { preparePythonExecutionSnapshot } from '../../../src/runtime/python/snapshot'
import type { StudioRuntimeSession } from '../../../src/runtime/types'
import '../../../playground/styles.css'

const configuration = z.object({
  providerFrameURL: z.string().url(),
  runtime: StudioRuntimeSelectionSchema.extend({ features: StudioPythonRuntimeFeaturesSchema }),
})
const payload = z.object({
  source: z.string(),
  rules: z.unknown(),
  declarationRules: z.unknown(),
  presentation: z.string(),
})
const facts = z.object({
  slot: z.literal(1),
  players: z.literal(4),
  refusedForeign: z.boolean(),
  positions: z.record(z.string(), z.array(z.number()).length(2)),
})
function element(id: string) {
  const value = document.getElementById(id)
  if (!value) throw new Error(id)
  return value
}
const proof: {
  status: string
  error: string | null
  author: z.infer<typeof facts> | null
  room: unknown
  turtles: Record<string, readonly number[]>
} = { status: 'loading', error: null, author: null, room: null, turtles: {} }
let room: LocalRoomClient | undefined,
  clock: RoomClock | undefined,
  session: StudioRuntimeSession | undefined
let frame: HTMLIFrameElement | undefined
const scope = new AbortController()
function publish() {
  proof.room = room?.snapshot?.stats ?? null
  proof.turtles = Object.fromEntries(
    (room?.snapshot?.views[1]?.confirmed?.publicState.entities ?? [])
      .filter((entity) => entity.definitionId === 'tartaruga')
      .map((entity) => [String(entity.ownerSlot), entity.position]),
  )
  element('proof').textContent = JSON.stringify(proof)
}
function fail(error: unknown) {
  proof.status = 'failed'
  proof.error = String(error)
  clock?.stop()
  publish()
}
async function json(path: string): Promise<unknown> {
  const response = await fetch(path)
  if (!response.ok) throw new Error(path)
  return response.json()
}
const setup = Promise.all([
  json('/configuration'),
  json('/project.json'),
  json('/payload.json'),
  fetch('/kernel.wasm').then((r) => r.arrayBuffer()),
  fetch('/kernel.sha256').then((r) => r.text()),
]).then(([config, project, program, bytes, hash]) => {
  const cfg = configuration.parse(config),
    data = payload.parse(program),
    checked = validateRules(data.rules)
  if (!checked.ok) throw new Error('Rules refused')
  proof.status = 'ready'
  publish()
  return {
    cfg,
    data,
    skeleton: StudioProjectDocumentSchema.parse(project),
    rules: checked.value,
    kernel: { bytes: new Uint8Array(bytes), hash: hash.trim() },
  }
})
void setup.catch(fail)
let tail = ''
async function start() {
  if (room) throw new Error('Already started')
  proof.status = 'starting'
  publish()
  const { cfg, data, skeleton, rules, kernel } = await setup
  const project = StudioProjectDocumentSchema.parse({
    ...skeleton,
    installedExtensions: [
      ...skeleton.installedExtensions,
      {
        id: 'multiplayer',
        version: MULTIPLAYER_AUTHORING_VERSION,
        installedAt: skeleton.createdAt,
      },
    ],
    files: { 'main.py': data.source },
    assets: [],
  })
  if (project.programmingLanguage !== 'python') throw new Error('Expected Python source')
  room = await openLocalRoom({
    rules,
    kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    networkSeed: 1,
  })
  for (const slot of [1, 2, 3, 4]) await room.join(slot)
  await room.start()
  const local = room
  room.subscribe(publish)
  clock = createRoomClock({ step: (ticks) => local.step(ticks), onError: fail })
  clock.start()
  frame = document.createElement('iframe')
  frame.title = 'Tela do Jogador 1'
  frame.width = '1280'
  frame.height = '480'
  element('stage').replaceChildren(frame)
  const snapshot = await preparePythonExecutionSnapshot(project)
  const provider = createPythonRuntimeProvider({
    id: 'native-authoring-proof',
    allowedOrigins: [new URL(cfg.providerFrameURL).origin],
    async resolveFrame(selection) {
      if (selection.manifestSha256 !== cfg.runtime.manifestSha256)
        throw new Error('Unapproved distribution')
      return { url: cfg.providerFrameURL, runtimeManifestSha256: cfg.runtime.manifestSha256 }
    },
  })
  session = await provider.prepare({
    project,
    signal: scope.signal,
    frame,
    identity: {
      projectId: snapshot.projectId,
      revision: snapshot.revision,
      runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
      instanceId: 'authoring-1',
      runId: crypto.randomUUID(),
      writerEpoch: null,
    },
    [PRIVATE_PYTHON_MULTIPLAYER]: {
      signal: scope.signal,
      async prepare(saved, identity, signal) {
        if (saved.revision !== snapshot.revision || identity.revision !== saved.revision)
          throw new Error('Source changed')
        return {
          execution: await createLocalMultiplayerExecution({ room: local, slot: 1, rules, signal }),
          declarationRules: data.declarationRules,
          presentation: data.presentation,
        }
      },
    },
  })
  session.subscribe((event) => {
    if (event.type === 'failed') fail(event.message)
    if (event.type !== 'console') return
    tail += event.text
    let index = tail.indexOf('\n')
    while (index >= 0) {
      const line = tail.slice(0, index)
      tail = tail.slice(index + 1)
      if (line.startsWith('MP_FACTS ')) {
        proof.author = facts.parse(JSON.parse(line.slice(9)))
        proof.status = 'live'
        publish()
      }
      index = tail.indexOf('\n')
    }
  })
  await session.run()
}
async function stop() {
  clock?.stop()
  scope.abort()
  await session?.dispose()
  await room?.dispose()
  frame?.remove()
  proof.status = 'stopped'
  publish()
}
element('start').addEventListener('click', () => {
  void start().catch(fail)
})
element('confirm').addEventListener('click', () => {
  clock?.stop()
  proof.status = 'confirming'
  publish()
  void room?.step().then(() => {
    proof.status = 'confirmed'
    publish()
  }, fail)
})
element('stop').addEventListener('click', () => {
  void stop().catch(fail)
})
addEventListener(
  'pagehide',
  () => {
    void stop()
  },
  { once: true },
)
publish()
