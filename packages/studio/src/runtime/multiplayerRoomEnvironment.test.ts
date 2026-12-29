import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { StudioMultiplayerRoomRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { pythonEnvironmentFixture } from '../state/fixtures/pythonEnvironment'
import { createMultiplayerRoomPythonRuntimeEnvironment } from './multiplayerRoomEnvironment'
import { preparePythonExecutionSnapshot } from './python/snapshot'

// MP-45 (contexto aprovado em 23/12/2026): o ambiente Python do jogo da sala de quem entra. A
// página manda só a sala e a geração; a decisão volta conferida (contexto, projeto, revisão,
// `subjectSha256`, só rodar e pausar, validade) antes de qualquer execução.

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'

async function setup() {
  const { project, environment: approved } = await pythonEnvironmentFixture('pro', [])
  const snapshot = await preparePythonExecutionSnapshot(project)
  let now = 100
  const calls: unknown[] = []
  const decision = StudioMultiplayerRoomRuntimeDecisionSchema.parse({
    version: 1,
    actor: null,
    context: { kind: 'multiplayer-room', roomId: ROOM, generation: 2 },
    projectId: project.id,
    revision: snapshot.revision,
    subjectSha256: await sha256Hex(canonicalJson(studioRuntimeSubject(project))),
    runtime: project.runtime,
    releaseStatus: 'active',
    operation: 'execute',
    capabilities: ['execute', 'pause'],
    grantedExtensionIds: [],
    catalog: approved.catalog,
    blockIds: [],
    curation: { pythonLevel: 3 },
    frame: {
      url: `https://runtime.test/v1/runtimes/${project.runtime.manifestSha256}/frame.html`,
      allowedOrigins: ['https://runtime.test'],
    },
    issuedAt: 1_000_000,
    expiresAt: 1_030_000,
  })
  let respond = async (): Promise<unknown> => decision
  const options = {
    project,
    roomId: ROOM,
    generation: 2,
    signal: new AbortController().signal,
    clock: () => now,
    request: async (input: unknown) => {
      calls.push(input)
      return respond()
    },
  }
  return {
    project,
    decision,
    calls,
    options,
    advance: (ms: number) => {
      now += ms
    },
    respond: (handler: typeof respond) => {
      respond = handler
    },
  }
}

test('pede só a sala e a geração, e concede só rodar e pausar, sem análise de código', async () => {
  const f = await setup()
  const environment = await createMultiplayerRoomPythonRuntimeEnvironment(f.options)
  expect(f.calls).toEqual([{ roomId: ROOM, generation: 2 }])
  expect(environment.createPythonLanguage).toBeUndefined()
  expect(environment.requestPythonAssistance).toBeUndefined()
  expect([...environment.access(f.project).grantedCapabilities].sort()).toEqual([
    'execute',
    'pause',
  ])
  await expect(
    environment.resolvePythonAnalysis(f.project, new AbortController().signal),
  ).rejects.toThrow('análise')
  await expect(
    environment.authorize?.({
      project: f.project,
      operation: 'analyze',
      revision: f.decision.revision,
      signal: new AbortController().signal,
    }),
  ).rejects.toThrow('somente jogar')
})

test('decisão de outra sala, de outra geração, com capacidade a mais ou vencida é recusada', async () => {
  const cases: ((d: Record<string, unknown>) => unknown)[] = [
    (d) => ({ ...d, context: { kind: 'multiplayer-room', roomId: ROOM, generation: 3 } }),
    (d) => ({
      ...d,
      context: { kind: 'multiplayer-room', roomId: crypto.randomUUID(), generation: 2 },
    }),
    (d) => ({ ...d, capabilities: ['execute', 'edit'] }),
    (d) => ({ ...d, expiresAt: (d.issuedAt as number) + 60_000 }),
    (d) => ({ ...d, actor: { userId: crypto.randomUUID(), accountId: crypto.randomUUID() } }),
    (d) => ({ ...d, subjectSha256: 'e'.repeat(64) }),
  ]
  for (const tamper of cases) {
    const f = await setup()
    f.respond(async () => tamper(f.decision as unknown as Record<string, unknown>))
    await expect(createMultiplayerRoomPythonRuntimeEnvironment(f.options)).rejects.toThrow()
  }
  // A decisão que chega depois de vencer (a resposta demorou mais que a validade) também não vale.
  const late = await setup()
  late.respond(async () => {
    late.advance(30_001)
    return late.decision
  })
  await expect(createMultiplayerRoomPythonRuntimeEnvironment(late.options)).rejects.toThrow()
})
