import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { parseJourneyLevelsResponse } from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  InMemoryJourneyLevelsReader,
  InMemoryLessonEvidenceReader,
  LessonSetsContent,
  lessonSetsServices,
} from '../fakes/lesson-sets-in-memory'
import { buildApp } from '../helpers'

// Famílias e Escolas, lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`, 6.1 e
// 15.2): `POST /members/internal/journey-levels`, o posto guardado de cada perfil, só leitura e só
// para o `institutions`.

const TOKEN = 'internal-token-19-chars!!'
const PATH = '/members/internal/journey-levels'
const INSTITUTIONS = {
  'content-type': 'application/json',
  'x-internal-token': TOKEN,
  'x-consumer-id': 'institutions',
}

function setup() {
  const content = new LessonSetsContent()
  const reader = new InMemoryLessonEvidenceReader(content)
  const levels = new InMemoryJourneyLevelsReader()
  const logs: { message: string; context?: Record<string, unknown> }[] = []
  const logger: Logger = {
    debug: () => {},
    info: (message, context) => logs.push({ message, context }),
    warn: () => {},
    error: () => {},
  }
  const built = buildApp({
    internalToken: TOKEN,
    lessonSets: lessonSetsServices(content, reader, { logger, levels }),
  })
  return { app: built.app, levels, logs }
}

async function post(
  app: ReturnType<typeof setup>['app'],
  body: unknown,
  headers: Record<string, string> = INSTITUTIONS,
) {
  const res = await app.handle(
    new Request(`http://local${PATH}`, { method: 'POST', headers, body: JSON.stringify(body) }),
  )
  const text = await res.text()
  return { status: res.status, headers: res.headers, text, json: text ? JSON.parse(text) : null }
}

describe('POST /members/internal/journey-levels', () => {
  test('consumidor diferente de institutions: 403; sem o token interno: 401', async () => {
    const { app, levels } = setup()
    const body = { profileIds: [randomUUID()] }
    expect((await post(app, body, { ...INSTITUTIONS, 'x-consumer-id': 'funnel' })).status).toBe(403)
    const noConsumer: Record<string, string> = { ...INSTITUTIONS }
    delete noConsumer['x-consumer-id']
    expect((await post(app, body, noConsumer)).status).toBe(403)
    const noToken: Record<string, string> = { ...INSTITUTIONS }
    delete noToken['x-internal-token']
    expect((await post(app, body, noToken)).status).toBe(401)
    expect(levels.calls).toEqual([])
  })

  test('0, 61, repetidos ou uuid torto: 400 com a frase da régua', async () => {
    const { app, levels } = setup()
    const id = randomUUID()
    for (const body of [
      { profileIds: [] },
      { profileIds: Array.from({ length: 61 }, () => randomUUID()) },
      { profileIds: [id, id.toUpperCase()] },
      { profileIds: ['perfil'] },
      {},
    ]) {
      const res = await post(app, body)
      expect({ status: res.status, error: res.json?.error }).toEqual({
        status: 400,
        error: { code: 'LESSON_EVIDENCE_INVALID', message: 'Peça de 1 a 60 perfis.' },
      })
    }
    expect(levels.calls).toEqual([])
    // 60 passam.
    const atLimit = await post(app, { profileIds: Array.from({ length: 60 }, () => randomUUID()) })
    expect(atLimit.status).toBe(200)
  })

  test('na ordem pedida; perfil sem linha volta `null`; nada é gravado', async () => {
    const { app, levels, logs } = setup()
    const [ana, bia, caio] = [randomUUID(), randomUUID(), randomUUID()]
    levels.earned.set(ana, 'hacker')
    levels.earned.set(caio, 'noob')
    const before = new Map(levels.earned)
    const res = await post(app, { profileIds: [caio, bia, ana.toUpperCase()] })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.json).toEqual({
      levels: [
        { profileId: caio, level: 'noob' },
        { profileId: bia, level: null },
        { profileId: ana, level: 'hacker' },
      ],
    })
    // Só `profileId` e `level` em cada linha.
    for (const row of res.json.levels as Record<string, unknown>[])
      expect(Object.keys(row).sort()).toEqual(['level', 'profileId'])
    // O fio do `institutions` aceita a resposta.
    expect(parseJourneyLevelsResponse(res.json, [caio, bia, ana])).toEqual(res.json)
    // Só leitura: o posto guardado não muda.
    expect(levels.earned).toEqual(before)
    // O log leva só a contagem, nunca os ids.
    expect(logs.filter((line) => line.message === 'members.journey_levels.read')).toEqual([
      { message: 'members.journey_levels.read', context: { profiles: 3 } },
    ])
    expect(JSON.stringify(logs).includes(ana)).toBe(false)
  })

  test('sem o serviço montado: 424', async () => {
    const built = buildApp({ internalToken: TOKEN })
    const res = await built.app.handle(
      new Request(`http://local${PATH}`, {
        method: 'POST',
        headers: INSTITUTIONS,
        body: JSON.stringify({ profileIds: [randomUUID()] }),
      }),
    )
    expect(res.status).toBe(424)
  })
})
