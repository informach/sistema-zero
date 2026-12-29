import { expect, test } from 'bun:test'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { AuthorizeMultiplayerRoomRuntimeService } from '../../members/src/application/studio/authorize-multiplayer-room-runtime.service'
import { createStudioRuntimeHosts } from '../../members/src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../members/src/domain/studio/runtime-policy'
import { authoringFixture } from '../../members/tests/fakes/studio-authoring-policy'
import {
  authorizeMultiplayerRoomPython,
  MultiplayerRoomPythonError,
} from '../src/server/multiplayer-room-python'

// MP-45 (contexto do Core aprovado em 23/12/2026): o BFF lê o jogo DA SALA pela borda (só quem tem
// lugar) e atesta ao Members; confere a geração e a decisão inteira antes de devolver.

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'

async function setup() {
  const f = await authoringFixture('python', 'classic')
  const project = await prepareEditableStudioProject(f.project)
  if (project?.programmingLanguage !== 'python') throw new Error('Python fixture')
  const members = new AuthorizeMultiplayerRoomRuntimeService(
    await createStudioRuntimePolicy(
      f.configuration,
      createStudioRuntimeHosts(f.configuration.catalog, [
        { runtime: project.runtime, origin: 'https://runtime.test' },
      ]),
    ),
  )
  const asked: unknown[] = []
  const state = {
    artifact: {
      status: 200,
      body: { project, rules: {}, declarationRules: {}, generation: 2 },
    } as {
      status: number
      body: unknown
    },
    tamper: (decision: Record<string, unknown>) => decision,
  }
  const call = (generation = 2, now?: () => number) =>
    authorizeMultiplayerRoomPython({
      roomId: ROOM,
      generation,
      readArtifact: async () => state.artifact,
      members: {
        async authorizeMultiplayerRoomRuntime(input) {
          asked.push(input)
          return {
            status: 200,
            body: state.tamper(
              (await members.execute(input)) as unknown as Record<string, unknown>,
            ),
          }
        },
      },
      signal: new AbortController().signal,
      ...(now ? { now } : {}),
    })
  return { project, state, asked, call }
}

const refusal = async (promise: Promise<unknown>) => {
  try {
    await promise
  } catch (error) {
    if (error instanceof MultiplayerRoomPythonError) return [error.status, error.code]
    throw error
  }
  return null
}

test('quem não tem lugar é recusado: a recusa da sala segue, e o Members nem é perguntado', async () => {
  const f = await setup()
  f.state.artifact = { status: 403, body: { error: { code: 'SPACE_FORBIDDEN' } } }
  expect(await refusal(f.call())).toEqual([403, 'SPACE_FORBIDDEN'])
  f.state.artifact = { status: 404, body: { error: { code: 'INVITE_INVALID' } } }
  expect(await refusal(f.call())).toEqual([404, 'INVITE_INVALID'])
  f.state.artifact = { status: 502, body: null }
  expect(await refusal(f.call())).toEqual([503, 'SERVICE_UNAVAILABLE'])
  expect(f.asked).toEqual([])
})

test('sala de outra geração é recusada antes do Members', async () => {
  const f = await setup()
  expect(await refusal(f.call(3))).toEqual([409, 'STALE_GENERATION'])
  expect(f.asked).toEqual([])
})

test('capacidade fora de rodar e pausar, contexto, projeto, revisão ou subjectSha256 trocados são recusados', async () => {
  for (const tamper of [
    (d: Record<string, unknown>) => ({ ...d, capabilities: ['execute', 'edit'] }),
    (d: Record<string, unknown>) => ({ ...d, capabilities: ['pause'] }),
    (d: Record<string, unknown>) => ({
      ...d,
      context: { kind: 'multiplayer-room', roomId: ROOM, generation: 3 },
    }),
    (d: Record<string, unknown>) => ({ ...d, projectId: 'outro-projeto' }),
    (d: Record<string, unknown>) => ({ ...d, revision: 'd'.repeat(64) }),
    (d: Record<string, unknown>) => ({ ...d, subjectSha256: 'e'.repeat(64) }),
  ]) {
    const f = await setup()
    f.state.tamper = tamper
    const result = await refusal(f.call())
    expect(result?.[0]).toBe(502)
  }
})

test('decisão vencida (ou com validade acima de 30 s) é recusada', async () => {
  const f = await setup()
  expect(await refusal(f.call(2, () => Date.now() + 31_000))).toEqual([502, 'ROOM_RUNTIME_INVALID'])
  const g = await setup()
  g.state.tamper = (d) => ({ ...d, expiresAt: (d.issuedAt as number) + 60_000 })
  expect(await refusal(g.call())).toEqual([502, 'ROOM_RUNTIME_INVALID'])
})

test('o jogo Python da sala, na geração certa, recebe a decisão de rodar e pausar', async () => {
  const f = await setup()
  const decision = await f.call()
  expect(decision.context).toEqual({ kind: 'multiplayer-room', roomId: ROOM, generation: 2 })
  expect(decision.actor).toBeNull()
  expect(decision.capabilities.includes('execute')).toBe(true)
  expect(f.asked).toEqual([
    {
      context: { kind: 'multiplayer-room', roomId: ROOM, generation: 2 },
      subject: studioRuntimeSubject(f.project),
      operation: 'execute',
      revision: decision.revision,
    },
  ])
  // Um jogo que não é Python não pede o ambiente.
  const js = await setup()
  js.state.artifact = {
    status: 200,
    body: { project: { formatVersion: 1 }, generation: 2 },
  }
  expect((await refusal(js.call()))?.[0]).toBe(409)
})
