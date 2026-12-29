import { expect, test } from 'bun:test'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import { STUDIO_PRO_PLATFORM_FILES } from '@sistemazero/core/studio/pro-engine-copies'
import { proProject } from '../../studio/tests/multiplayer/proTarget'
import {
  buildMultiplayerRoomProGame,
  MultiplayerRoomProError,
} from '../src/server/multiplayer-room-pro'

// MP-50: o BFF lê o jogo DA SALA pela borda (só quem tem lugar), monta a projeção das cópias (nunca
// a do navegador) e a compila; devolve o artefato e a impressão da revisão projetada.

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const ARTIFACT = {
  id: 'a'.repeat(64),
  url: 'https://runtime.test/v1/artifacts/a/index.html',
  sha256: 'b'.repeat(64),
  expiresAt: Date.now() + 3_600_000,
}

async function setup(engine: 'game-2d' | 'game-3d' = 'game-2d') {
  const project = await proProject('cooperative', engine)
  const built: Array<{ project: { tree?: Record<string, unknown> }; templateId: string }> = []
  const state = {
    artifact: {
      status: 200,
      body: { project, rules: {}, declarationRules: {}, generation: 2 },
    } as { status: number; body: unknown },
  }
  const call = (generation = 2) =>
    buildMultiplayerRoomProGame({
      roomId: ROOM,
      generation,
      readArtifact: async () => state.artifact,
      async build(projected, templateId) {
        built.push({ project: projected, templateId })
        return { artifact: ARTIFACT }
      },
      signal: new AbortController().signal,
    })
  return { project, state, built, call }
}

async function refusal(promise: Promise<unknown>) {
  try {
    await promise
  } catch (error) {
    if (error instanceof MultiplayerRoomProError) return { status: error.status, code: error.code }
    throw error
  }
  throw new Error('Esperava a recusa.')
}

test('compila a projeção da sala, com o carregador aceito fora do orçamento', async () => {
  const { project, built, call } = await setup()
  const reply = await call()
  expect(reply.artifact).toEqual(ARTIFACT)
  expect(reply.revision).toMatch(/^[a-f0-9]{64}$/)
  expect(built).toHaveLength(1)
  const tree = built[0]?.project.tree as Record<string, { kind: string; content: string }>
  const engine = tree['public/sz-ext/game-2d.js']?.content ?? ''
  expect(engine).toContain('__szInstallMultiplayer')
  expect(tree['public/sz-ext/multiplayer.js']?.content).toBe('')
  // O carregador fica fora do orçamento do autor no BFF e no studio-runtime (o Core).
  expect(STUDIO_PRO_PLATFORM_FILES['public/sz-ext/game-2d.js']).toContain(
    sha256Hex(new TextEncoder().encode(engine)),
  )
  // A árvore da sala não muda.
  const original = project.tree['public/sz-ext/game-2d.js']
  expect(original?.kind === 'file' && original.content.includes('__szInstallMultiplayer')).toBe(
    false,
  )
  // A mesma revisão dá a mesma impressão (a página confere a dela).
  expect((await call()).revision).toBe(reply.revision)
})

test('outra geração, sala recusada pela borda, jogo que não é Pro e cópia alterada', async () => {
  const { state, call, project, built } = await setup()
  expect(await refusal(call(3))).toEqual({ status: 409, code: 'STALE_GENERATION' })
  state.artifact = { status: 403, body: { error: { code: 'NOT_IN_ROOM' } } }
  expect(await refusal(call())).toEqual({ status: 403, code: 'NOT_IN_ROOM' })
  state.artifact = { status: 502, body: null }
  expect(await refusal(call())).toEqual({ status: 503, code: 'SERVICE_UNAVAILABLE' })
  state.artifact = {
    status: 200,
    body: { project: { ...project, kind: 'classic', tree: undefined }, generation: 2 },
  }
  expect(await refusal(call())).toEqual({ status: 409, code: 'ROOM_GAME_NOT_PRO' })
  const copy = project.tree['public/sz-ext/game-2d.js']
  if (copy?.kind !== 'file') throw new Error('Sem a cópia do motor.')
  state.artifact = {
    status: 200,
    body: {
      project: {
        ...project,
        tree: {
          ...project.tree,
          'public/sz-ext/game-2d.js': { kind: 'file', content: `${copy.content};` },
        },
      },
      generation: 2,
    },
  }
  expect(await refusal(call())).toEqual({ status: 409, code: 'PRO_COPIES' })
  expect(built).toHaveLength(0)
})

test('cancelar durante a leitura ou o build não entrega um artefato tardio', async () => {
  const { state } = await setup()
  for (const at of ['read', 'build']) {
    const controller = new AbortController()
    let builds = 0
    const abort = () => controller.abort(new Error('Sala fechada'))
    await expect(
      buildMultiplayerRoomProGame({
        roomId: ROOM,
        generation: 2,
        signal: controller.signal,
        readArtifact: async () => {
          if (at === 'read') abort()
          return state.artifact
        },
        build: async () => {
          builds++
          abort()
          return { artifact: ARTIFACT }
        },
      }),
    ).rejects.toThrow('Sala fechada')
    expect(builds).toBe(at === 'read' ? 0 : 1)
  }
})
