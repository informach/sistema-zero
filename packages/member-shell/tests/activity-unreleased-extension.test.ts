import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

// Extensão ainda em construção (Multiplayer, decisão de 06/12/2026): o ponto de partida publicado
// de uma atividade que a declara não chega à criança; o que ela mesma salvou continua abrindo.
mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes } = await import('../src/routes/activity-player')

const student: SessionUser = {
  id: randomUUID(),
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}

function open(
  kind: 'material' | 'saved',
  installedExtensions: { id: string }[],
  assets: unknown[] = [],
) {
  const bytes = new TextEncoder().encode(
    JSON.stringify({ formatVersion: 2, name: 'Jogo', files: {}, installedExtensions, assets }),
  )
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  const source =
    kind === 'material'
      ? { kind, materialId: 'material-1', sha256, revision: 0 }
      : { kind, storageKey: 'attempts/x', sha256, revision: 3 }
  const routes = createActivityPlayerRoutes({
    session: { getSession: async () => student },
    storage: {
      read: async () => ({ bytes }),
      create: async (): Promise<never> => {
        throw new Error('Nada é gravado ao abrir.')
      },
    } as never,
    gateway: async () => ({ status: 200, body: source }) as never,
  })
  const attemptId = randomUUID(),
    stepId = randomUUID()
  return routes.project.GET(
    new Request(`https://kids.test/api/atividades/${attemptId}/projeto/${stepId}`),
    { params: Promise.resolve({ attemptId, stepId }) },
  )
}

const multiplayer = [{ id: 'game-2d' }, { id: 'multiplayer' }]

describe('atividade com extensão ainda em construção', () => {
  test('o ponto de partida publicado é recusado com a frase única', async () => {
    const response = await open('material', multiplayer)
    expect(response.status).toBe(409)
    const body = (await response.json()) as { error: { code: string; message: string } }
    expect(body.error.code).toBe('STUDIO_UNRELEASED_EXTENSION')
    expect(body.error.message).toContain('ainda está em construção')
  })

  test('o que a criança salvou e o ponto de partida sem a extensão abrem como antes', async () => {
    expect((await open('saved', multiplayer)).status).toBe(200)
    expect((await open('material', [{ id: 'game-2d' }])).status).toBe(200)
  })
})

describe('atividade com a voz gravada de uma criança (proteção do menor, C7b-a)', () => {
  const cena = [{ id: 'cena-viva' }]
  const fala = {
    id: 'fala-1',
    name: 'fala-1',
    kind: 'audio',
    dataUrl: 'data:audio/webm;base64,AAAA',
    capture: 'microphone',
  }

  test('o ponto de partida publicado com fala gravada é recusado com a frase neutra', async () => {
    const response = await open('material', cena, [fala])
    expect(response.status).toBe(409)
    const body = (await response.json()) as { error: { code: string; message: string } }
    expect(body.error).toEqual({
      code: 'STUDIO_RECORDED_VOICE',
      message: 'Este jogo não pode ser aberto aqui.',
    })
  })

  test('a Cena Viva sem fala abre; o que a própria criança salvou com a voz dela também', async () => {
    expect((await open('material', cena)).status).toBe(200)
    expect((await open('saved', cena, [fala])).status).toBe(200)
  })
})
